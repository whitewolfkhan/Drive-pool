import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decrypt, encrypt } from '@/lib/google/encryption';
import { refreshAccessToken } from '@/lib/google/auth';

// Move file from one account to another
export async function POST(request: NextRequest) {
  try {
    const { fileId, targetAccountId } = await request.json();

    if (!fileId || !targetAccountId) {
      return NextResponse.json(
        { error: 'fileId and targetAccountId are required' },
        { status: 400 }
      );
    }

    // Get the file with source account
    const file = await db.file.findUnique({
      where: { id: fileId },
      include: { account: true },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Get target account
    const targetAccount = await db.account.findUnique({
      where: { id: targetAccountId },
    });

    if (!targetAccount) {
      return NextResponse.json({ error: 'Target account not found' }, { status: 404 });
    }

    // Check if target account has enough space
    const availableSpace = targetAccount.storageLimit - targetAccount.storageUsage;
    if (file.size && availableSpace < file.size) {
      return NextResponse.json(
        { error: 'Target account does not have enough storage space' },
        { status: 400 }
      );
    }

    // Get fresh access tokens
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

    // Download file from source account
    const downloadResponse = await fetch(
      `https://www.googleapis.com/drive/v3/files/${file.googleFileId}?alt=media`,
      {
        headers: {
          Authorization: `Bearer ${sourceAccessToken}`,
        },
      }
    );

    if (!downloadResponse.ok) {
      const errorText = await downloadResponse.text();
      console.error('Download error:', errorText);
      
      // If file is a folder or Google Docs file, we need to export it
      if (file.mimeType.includes('google-apps')) {
        return NextResponse.json(
          { error: 'Google Docs/Sheets/Slides files need to be exported first. Please download manually and re-upload.' },
          { status: 400 }
        );
      }
      
      return NextResponse.json(
        { error: 'Failed to download file from source account' },
        { status: 500 }
      );
    }

    const fileBuffer = await downloadResponse.arrayBuffer();

    // Upload file to target account
    const metadata = {
      name: file.name,
      parents: [], // Root folder
    };

    const formData = new FormData();
    const metadataBlob = new Blob([JSON.stringify(metadata)], { type: 'application/json' });
    const fileBlob = new Blob([fileBuffer], { type: file.mimeType });
    
    formData.append('metadata', metadataBlob, 'metadata.json');
    formData.append('file', fileBlob, file.name);

    const uploadResponse = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${targetAccessToken}`,
        },
        body: formData,
      }
    );

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error('Upload error:', errorText);
      return NextResponse.json(
        { error: 'Failed to upload file to target account' },
        { status: 500 }
      );
    }

    const uploadedFile = await uploadResponse.json();

    // Delete file from source account
    const deleteResponse = await fetch(
      `https://www.googleapis.com/drive/v3/files/${file.googleFileId}`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${sourceAccessToken}`,
        },
      }
    );

    // Even if delete fails, we still moved the file successfully
    const deleteSuccess = deleteResponse.ok;

    // Update database - create new file record for target account
    await db.file.create({
      data: {
        googleFileId: uploadedFile.id,
        name: file.name,
        mimeType: file.mimeType,
        size: file.size,
        accountId: targetAccountId,
        webViewLink: uploadedFile.webViewLink,
        modifiedTime: new Date(),
        createdTime: new Date(),
      },
    });

    // Delete old file record
    await db.file.delete({
      where: { id: fileId },
    });

    // Update storage usage for both accounts
    // Target account - add usage
    await db.account.update({
      where: { id: targetAccountId },
      data: {
        storageUsage: { increment: file.size || BigInt(0) },
      },
    });

    // Source account - subtract usage
    await db.account.update({
      where: { id: file.accountId },
      data: {
        storageUsage: { decrement: file.size || BigInt(0) },
      },
    });

    return NextResponse.json({
      success: true,
      newFileId: uploadedFile.id,
      deletedFromSource: deleteSuccess,
    });
  } catch (error) {
    console.error('Move file error:', error);
    return NextResponse.json(
      { error: 'Failed to move file' },
      { status: 500 }
    );
  }
}