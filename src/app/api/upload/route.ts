import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decrypt, encrypt } from '@/lib/google/encryption';
import { refreshAccessToken } from '@/lib/google/auth';

// Upload file to Google Drive
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const accountId = formData.get('accountId') as string;
    const parentId = formData.get('parentId') as string | null;

    if (!file || !accountId) {
      return NextResponse.json(
        { error: 'File and accountId are required' },
        { status: 400 }
      );
    }

    // Get account
    const account = await db.account.findUnique({
      where: { id: accountId },
    });

    if (!account) {
      return NextResponse.json({ error: 'Account not found' }, { status: 404 });
    }

    // Check if token needs refresh
    let accessToken = decrypt(account.accessToken);
    if (new Date() >= account.tokenExpiry) {
      const tokens = await refreshAccessToken(decrypt(account.refreshToken));
      accessToken = tokens.accessToken;
      await db.account.update({
        where: { id: accountId },
        data: {
          accessToken: encrypt(tokens.accessToken),
          tokenExpiry: new Date(tokens.expiryDate),
        },
      });
    }

    // Upload to Google Drive
    const fileBuffer = await file.arrayBuffer();
    
    // Create file metadata
    const metadata: {
      name: string;
      parents?: string[];
    } = {
      name: file.name,
    };
    
    if (parentId) {
      metadata.parents = [parentId];
    }

    // Upload using multipart upload
    const uploadResponse = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: createMultipartBody(metadata, fileBuffer, file.type),
      }
    );

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error('Upload error:', errorText);
      return NextResponse.json(
        { error: 'Failed to upload file to Google Drive' },
        { status: 500 }
      );
    }

    const uploadedFile = await uploadResponse.json();

    // Save file to database
    await db.file.create({
      data: {
        googleFileId: uploadedFile.id,
        name: file.name,
        mimeType: file.type,
        size: BigInt(file.size),
        accountId: accountId,
        parentId: parentId || null,
        webViewLink: uploadedFile.webViewLink,
        modifiedTime: new Date(),
        createdTime: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      file: uploadedFile,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload file' },
      { status: 500 }
    );
  }
}

// Helper function to create multipart body
function createMultipartBody(
  metadata: { name: string; parents?: string[] },
  fileBuffer: ArrayBuffer,
  mimeType: string
): FormData {
  const formData = new FormData();
  
  // Create metadata blob
  const metadataBlob = new Blob(
    [JSON.stringify(metadata)],
    { type: 'application/json' }
  );
  
  // Create file blob
  const fileBlob = new Blob([fileBuffer], { type: mimeType });
  
  formData.append('metadata', metadataBlob, 'metadata.json');
  formData.append('file', fileBlob, metadata.name);
  
  return formData;
}