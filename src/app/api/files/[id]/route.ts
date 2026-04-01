import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decrypt } from '@/lib/google/encryption';
import {
  deleteFile,
  restoreFile,
  permanentlyDeleteFile,
  renameFile,
  moveFile,
} from '@/lib/google/drive';
import { refreshAccessToken } from '@/lib/google/auth';
import { encrypt } from '@/lib/google/encryption';
import { serializeFile } from '@/types';

async function ensureValidToken(account: {
  id: string;
  accessToken: string;
  refreshToken: string;
  tokenExpiry: Date;
}) {
  let accessToken = decrypt(account.accessToken);
  const refreshToken = decrypt(account.refreshToken);

  if (new Date() >= new Date(account.tokenExpiry)) {
    const newTokens = await refreshAccessToken(refreshToken);
    accessToken = newTokens.accessToken;

    await db.account.update({
      where: { id: account.id },
      data: {
        accessToken: encrypt(newTokens.accessToken),
        tokenExpiry: new Date(newTokens.expiryDate),
      },
    });
  }

  return { accessToken, refreshToken };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const file = await db.file.findUnique({
      where: { id },
      include: { account: true },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    return NextResponse.json({ file: serializeFile(file) });
  } catch (error) {
    console.error('Error fetching file:', error);
    return NextResponse.json(
      { error: 'Failed to fetch file' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { action, name, parentId } = body;

    const file = await db.file.findUnique({
      where: { id },
      include: { account: true },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const { accessToken, refreshToken } = await ensureValidToken(file.account);

    let updatedFile;

    switch (action) {
      case 'rename':
        if (!name) {
          return NextResponse.json(
            { error: 'Name is required for rename action' },
            { status: 400 }
          );
        }
        updatedFile = await renameFile(
          accessToken,
          refreshToken,
          file.googleFileId,
          name
        );
        break;

      case 'move':
        if (!parentId) {
          return NextResponse.json(
            { error: 'Parent ID is required for move action' },
            { status: 400 }
          );
        }
        updatedFile = await moveFile(
          accessToken,
          refreshToken,
          file.googleFileId,
          parentId
        );
        break;

      case 'trash':
        await deleteFile(accessToken, refreshToken, file.googleFileId);
        await db.file.update({
          where: { id },
          data: { trashed: true },
        });
        return NextResponse.json({ success: true, trashed: true });

      case 'restore':
        await restoreFile(accessToken, refreshToken, file.googleFileId);
        await db.file.update({
          where: { id },
          data: { trashed: false },
        });
        return NextResponse.json({ success: true, trashed: false });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    // Update file in database
    const dbFile = await db.file.update({
      where: { id },
      data: {
        name: updatedFile.name,
        parentId: updatedFile.parentId,
        modifiedTime: updatedFile.modifiedTime,
      },
    });

    return NextResponse.json({ file: serializeFile(dbFile) });
  } catch (error) {
    console.error('Error updating file:', error);
    return NextResponse.json(
      { error: 'Failed to update file' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const searchParams = request.nextUrl.searchParams;
    const permanent = searchParams.get('permanent') === 'true';

    const file = await db.file.findUnique({
      where: { id },
      include: { account: true },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    const { accessToken, refreshToken } = await ensureValidToken(file.account);

    if (permanent) {
      await permanentlyDeleteFile(accessToken, refreshToken, file.googleFileId);
      await db.file.delete({ where: { id } });
    } else {
      const result = await deleteFile(accessToken, refreshToken, file.googleFileId);
      
      if (!result.success) {
        return NextResponse.json(
          { error: result.message },
          { status: 403 }
        );
      }
      
      await db.file.update({
        where: { id },
        data: { trashed: true },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}