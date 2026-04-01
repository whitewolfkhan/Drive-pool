import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decrypt } from '@/lib/google/encryption';
import { listFiles, getStorageQuota } from '@/lib/google/drive';
import { refreshAccessToken } from '@/lib/google/auth';
import { encrypt } from '@/lib/google/encryption';
import { serializeFile } from '@/types';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const { fullSync = false } = body;

    const account = await db.account.findUnique({
      where: { id },
    });

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      );
    }

    // Check if token needs refresh
    let accessToken = decrypt(account.accessToken);
    const refreshToken = decrypt(account.refreshToken);

    if (new Date() >= new Date(account.tokenExpiry)) {
      try {
        const newTokens = await refreshAccessToken(refreshToken);
        accessToken = newTokens.accessToken;

        await db.account.update({
          where: { id },
          data: {
            accessToken: encrypt(newTokens.accessToken),
            tokenExpiry: new Date(newTokens.expiryDate),
          },
        });
      } catch (error) {
        console.error('Token refresh failed:', error);
        await db.account.update({
          where: { id },
          data: { status: 'error' },
        });
        return NextResponse.json(
          { error: 'Token refresh failed. Please reconnect the account.' },
          { status: 401 }
        );
      }
    }

    // Sync files
    let allFiles: Awaited<ReturnType<typeof listFiles>>['files'] = [];
    let nextPageToken: string | undefined;
    let filesProcessed = 0;

    do {
      const result = await listFiles(accessToken, refreshToken, {
        pageToken: nextPageToken,
        pageSize: 100,
      });

      allFiles = [...allFiles, ...result.files];
      nextPageToken = result.nextPageToken;
      filesProcessed += result.files.length;

      if (!fullSync) break;
    } while (nextPageToken);

    // Clear existing files for this account if full sync
    if (fullSync) {
      await db.file.deleteMany({
        where: { accountId: id },
      });
    }

    // Save files to database
    const fileRecords = allFiles.map((file) => ({
      googleFileId: file.googleFileId,
      name: file.name,
      mimeType: file.mimeType,
      size: file.size,
      webViewLink: file.webViewLink,
      thumbnailLink: file.thumbnailLink,
      iconLink: file.iconLink,
      parentId: file.parentId,
      accountId: id,
      trashed: file.trashed,
      isFolder: file.isFolder,
      modifiedTime: file.modifiedTime,
      createdTime: file.createdTime,
    }));

    // Upsert files
    for (const file of fileRecords) {
      await db.file.upsert({
        where: { googleFileId: file.googleFileId },
        create: file,
        update: file,
      });
    }

    // Update storage quota
    const storage = await getStorageQuota(accessToken, refreshToken);
    await db.account.update({
      where: { id },
      data: {
        storageLimit: storage.limit,
        storageUsage: storage.usage,
        driveUsage: storage.usageInDrive,
        status: 'active',
      },
    });

    // Return updated files
    const dbFiles = await db.file.findMany({
      where: { accountId: id, trashed: false },
      orderBy: { modifiedTime: 'desc' },
    });

    return NextResponse.json({
      success: true,
      filesProcessed,
      files: dbFiles.map(serializeFile),
    });
  } catch (error) {
    console.error('Sync error:', error);
    return NextResponse.json(
      { error: 'Failed to sync files' },
      { status: 500 }
    );
  }
}