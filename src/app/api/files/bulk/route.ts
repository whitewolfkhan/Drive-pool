import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decrypt, encrypt } from '@/lib/google/encryption';
import { refreshAccessToken } from '@/lib/google/auth';

// Bulk operations on files
export async function POST(request: NextRequest) {
  try {
    const { action, fileIds, targetAccountId } = await request.json();

    if (!action || !fileIds || !Array.isArray(fileIds) || fileIds.length === 0) {
      return NextResponse.json(
        { error: 'action and fileIds are required' },
        { status: 400 }
      );
    }

    // Get all files
    const files = await db.file.findMany({
      where: { id: { in: fileIds } },
      include: { account: true },
    });

    if (files.length === 0) {
      return NextResponse.json({ error: 'No files found' }, { status: 404 });
    }

    const results: { fileId: string; success: boolean; error?: string }[] = [];

    switch (action) {
      case 'delete':
        for (const file of files) {
          try {
            let accessToken = decrypt(file.account.accessToken);
            if (new Date() >= file.account.tokenExpiry) {
              const tokens = await refreshAccessToken(decrypt(file.account.refreshToken));
              accessToken = tokens.accessToken;
            }

            const response = await fetch(
              `https://www.googleapis.com/drive/v3/files/${file.googleFileId}`,
              {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${accessToken}` },
              }
            );

            if (response.ok || response.status === 404) {
              // Delete from database
              await db.file.delete({ where: { id: file.id } });
              
              // Update account storage
              if (file.size) {
                await db.account.update({
                  where: { id: file.accountId },
                  data: { storageUsage: { decrement: file.size } },
                });
              }
              
              results.push({ fileId: file.id, success: true });
            } else {
              results.push({ fileId: file.id, success: false, error: 'Failed to delete' });
            }
          } catch (error) {
            results.push({ fileId: file.id, success: false, error: (error as Error).message });
          }
        }
        break;

      case 'move':
        if (!targetAccountId) {
          return NextResponse.json(
            { error: 'targetAccountId is required for move operation' },
            { status: 400 }
          );
        }

        const targetAccount = await db.account.findUnique({
          where: { id: targetAccountId },
        });

        if (!targetAccount) {
          return NextResponse.json(
            { error: 'Target account not found' },
            { status: 404 }
          );
        }

        for (const file of files) {
          if (file.isFolder) {
            results.push({ fileId: file.id, success: false, error: 'Cannot move folders' });
            continue;
          }

          try {
            // Get access tokens
            let sourceAccessToken = decrypt(file.account.accessToken);
            if (new Date() >= file.account.tokenExpiry) {
              const tokens = await refreshAccessToken(decrypt(file.account.refreshToken));
              sourceAccessToken = tokens.accessToken;
            }

            let targetAccessToken = decrypt(targetAccount.accessToken);
            if (new Date() >= targetAccount.tokenExpiry) {
              const tokens = await refreshAccessToken(decrypt(targetAccount.refreshToken));
              targetAccessToken = tokens.accessToken;
            }

            // Download file
            const downloadResponse = await fetch(
              `https://www.googleapis.com/drive/v3/files/${file.googleFileId}?alt=media`,
              { headers: { Authorization: `Bearer ${sourceAccessToken}` } }
            );

            if (!downloadResponse.ok) {
              results.push({ fileId: file.id, success: false, error: 'Failed to download' });
              continue;
            }

            const fileBuffer = await downloadResponse.arrayBuffer();

            // Upload to target
            const formData = new FormData();
            formData.append('metadata', new Blob([JSON.stringify({ name: file.name })], { type: 'application/json' }));
            formData.append('file', new Blob([fileBuffer], { type: file.mimeType }), file.name);

            const uploadResponse = await fetch(
              'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
              {
                method: 'POST',
                headers: { Authorization: `Bearer ${targetAccessToken}` },
                body: formData,
              }
            );

            if (!uploadResponse.ok) {
              results.push({ fileId: file.id, success: false, error: 'Failed to upload' });
              continue;
            }

            const uploadedFile = await uploadResponse.json();

            // Delete from source
            await fetch(
              `https://www.googleapis.com/drive/v3/files/${file.googleFileId}`,
              { method: 'DELETE', headers: { Authorization: `Bearer ${sourceAccessToken}` } }
            );

            // Update database
            await db.file.create({
              data: {
                googleFileId: uploadedFile.id,
                name: file.name,
                mimeType: file.mimeType,
                size: file.size,
                accountId: targetAccountId,
                modifiedTime: new Date(),
                createdTime: new Date(),
              },
            });

            await db.file.delete({ where: { id: file.id } });

            // Update storage
            if (file.size) {
              await db.account.update({
                where: { id: file.accountId },
                data: { storageUsage: { decrement: file.size } },
              });
              await db.account.update({
                where: { id: targetAccountId },
                data: { storageUsage: { increment: file.size } },
              });
            }

            results.push({ fileId: file.id, success: true });
          } catch (error) {
            results.push({ fileId: file.id, success: false, error: (error as Error).message });
          }
        }
        break;

      case 'download':
        // Return download URLs for all files
        const downloadUrls: { fileId: string; name: string; url: string }[] = [];
        
        for (const file of files) {
          try {
            let accessToken = decrypt(file.account.accessToken);
            if (new Date() >= file.account.tokenExpiry) {
              const tokens = await refreshAccessToken(decrypt(file.account.refreshToken));
              accessToken = tokens.accessToken;
            }

            // Get file metadata with download URL
            const response = await fetch(
              `https://www.googleapis.com/drive/v3/files/${file.googleFileId}?fields=webContentLink`,
              { headers: { Authorization: `Bearer ${accessToken}` } }
            );

            if (response.ok) {
              const data = await response.json();
              downloadUrls.push({
                fileId: file.id,
                name: file.name,
                url: data.webContentLink || `https://drive.google.com/uc?id=${file.googleFileId}&export=download`,
              });
              results.push({ fileId: file.id, success: true });
            } else {
              results.push({ fileId: file.id, success: false, error: 'Failed to get download URL' });
            }
          } catch (error) {
            results.push({ fileId: file.id, success: false, error: (error as Error).message });
          }
        }

        return NextResponse.json({ results, downloadUrls });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error('Bulk operation error:', error);
    return NextResponse.json(
      { error: 'Failed to perform bulk operation' },
      { status: 500 }
    );
  }
}