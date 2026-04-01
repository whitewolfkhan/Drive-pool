import { google, drive_v3 } from 'googleapis';
import type { DriveFile } from '@/types';

// Create Drive client
function createDriveClient(accessToken: string, refreshToken: string): drive_v3.Drive {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  return google.drive({ version: 'v3', auth: oauth2Client });
}

// Get storage quota
export async function getStorageQuota(
  accessToken: string,
  refreshToken: string
): Promise<{
  limit: bigint;
  usage: bigint;
  usageInDrive: bigint;
}> {
  const drive = createDriveClient(accessToken, refreshToken);

  const { data } = await drive.about.get({
    fields: 'storageQuota',
  });

  const quota = data.storageQuota;

  return {
    limit: BigInt(quota?.limit || 0),
    usage: BigInt(quota?.usage || 0),
    usageInDrive: BigInt(quota?.usageInDrive || 0),
  };
}

// List files
export async function listFiles(
  accessToken: string,
  refreshToken: string,
  options: {
    pageToken?: string;
    pageSize?: number;
    orderBy?: string;
    query?: string;
    folderId?: string;
  } = {}
): Promise<{
  files: DriveFile[];
  nextPageToken?: string;
}> {
  const drive = createDriveClient(accessToken, refreshToken);

  const pageSize = options.pageSize || 100;
  let query = "trashed = false";

  if (options.folderId !== undefined) {
    query += ` and '${options.folderId || 'root'}' in parents`;
  }

  if (options.query) {
    query += ` and name contains '${options.query.replace(/'/g, "\\'")}'`;
  }

  const orderBy = options.orderBy || 'modifiedTime desc';

  const { data } = await drive.files.list({
    pageSize,
    pageToken: options.pageToken,
    orderBy,
    q: query,
    fields: 'nextPageToken, files(id, name, mimeType, size, webViewLink, thumbnailLink, iconLink, parents, modifiedTime, createdTime, trashed)',
  });

  const files: DriveFile[] = (data.files || []).map((file) => ({
    id: file.id || '',
    googleFileId: file.id || '',
    name: file.name || '',
    mimeType: file.mimeType || '',
    size: file.size ? BigInt(file.size) : null,
    webViewLink: file.webViewLink || null,
    thumbnailLink: file.thumbnailLink || null,
    iconLink: file.iconLink || null,
    parentId: file.parents?.[0] || null,
    accountId: '', // Will be set by caller
    trashed: file.trashed || false,
    isFolder: file.mimeType === 'application/vnd.google-apps.folder',
    modifiedTime: file.modifiedTime ? new Date(file.modifiedTime) : null,
    createdTime: file.createdTime ? new Date(file.createdTime) : null,
  }));

  return {
    files,
    nextPageToken: data.nextPageToken || undefined,
  };
}

// Delete file (move to trash)
export async function deleteFile(
  accessToken: string,
  refreshToken: string,
  fileId: string
): Promise<{ success: boolean; message: string }> {
  const drive = createDriveClient(accessToken, refreshToken);
  
  try {
    await drive.files.update({
      fileId,
      requestBody: { trashed: true },
    });
    return { success: true, message: 'File moved to trash' };
  } catch (error: unknown) {
    const err = error as { code?: number; message?: string };
    if (err.code === 403) {
      // Permission denied - user doesn't own the file
      return { 
        success: false, 
        message: 'You do not have permission to delete this file. It may be shared with you but not owned by you.' 
      };
    }
    throw error;
  }
}

// Restore file from trash
export async function restoreFile(
  accessToken: string,
  refreshToken: string,
  fileId: string
): Promise<void> {
  const drive = createDriveClient(accessToken, refreshToken);
  await drive.files.update({
    fileId,
    requestBody: { trashed: false },
  });
}

// Remove shared file from view (not delete)
export async function removeFromView(
  accessToken: string,
  refreshToken: string,
  fileId: string
): Promise<void> {
  const drive = createDriveClient(accessToken, refreshToken);
  
  // This removes a shared file from your view without deleting it
  await drive.files.update({
    fileId,
    requestBody: { trashed: true },
  });
}

// Permanently delete file
export async function permanentlyDeleteFile(
  accessToken: string,
  refreshToken: string,
  fileId: string
): Promise<void> {
  const drive = createDriveClient(accessToken, refreshToken);
  await drive.files.delete({ fileId });
}

// Rename file
export async function renameFile(
  accessToken: string,
  refreshToken: string,
  fileId: string,
  newName: string
): Promise<DriveFile> {
  const drive = createDriveClient(accessToken, refreshToken);

  const { data } = await drive.files.update({
    fileId,
    requestBody: { name: newName },
    fields: 'id, name, mimeType, size, webViewLink, thumbnailLink, iconLink, parents, modifiedTime, createdTime, trashed',
  });

  return {
    id: data.id || '',
    googleFileId: data.id || '',
    name: data.name || '',
    mimeType: data.mimeType || '',
    size: data.size ? BigInt(data.size) : null,
    webViewLink: data.webViewLink || null,
    thumbnailLink: data.thumbnailLink || null,
    iconLink: data.iconLink || null,
    parentId: data.parents?.[0] || null,
    accountId: '',
    trashed: data.trashed || false,
    isFolder: data.mimeType === 'application/vnd.google-apps.folder',
    modifiedTime: data.modifiedTime ? new Date(data.modifiedTime) : null,
    createdTime: data.createdTime ? new Date(data.createdTime) : null,
  };
}

// Move file to different folder
export async function moveFile(
  accessToken: string,
  refreshToken: string,
  fileId: string,
  newParentId: string
): Promise<DriveFile> {
  const drive = createDriveClient(accessToken, refreshToken);

  // First get current parents
  const { data: file } = await drive.files.get({
    fileId,
    fields: 'parents',
  });

  const previousParents = file.parents?.join(',') || '';

  const { data } = await drive.files.update({
    fileId,
    addParents: newParentId,
    removeParents: previousParents,
    fields: 'id, name, mimeType, size, webViewLink, thumbnailLink, iconLink, parents, modifiedTime, createdTime, trashed',
  });

  return {
    id: data.id || '',
    googleFileId: data.id || '',
    name: data.name || '',
    mimeType: data.mimeType || '',
    size: data.size ? BigInt(data.size) : null,
    webViewLink: data.webViewLink || null,
    thumbnailLink: data.thumbnailLink || null,
    iconLink: data.iconLink || null,
    parentId: data.parents?.[0] || null,
    accountId: '',
    trashed: data.trashed || false,
    isFolder: data.mimeType === 'application/vnd.google-apps.folder',
    modifiedTime: data.modifiedTime ? new Date(data.modifiedTime) : null,
    createdTime: data.createdTime ? new Date(data.createdTime) : null,
  };
}

// Create folder
export async function createFolder(
  accessToken: string,
  refreshToken: string,
  name: string,
  parentId?: string
): Promise<DriveFile> {
  const drive = createDriveClient(accessToken, refreshToken);

  const { data } = await drive.files.create({
    requestBody: {
      name,
      mimeType: 'application/vnd.google-apps.folder',
      parents: parentId ? [parentId] : undefined,
    },
    fields: 'id, name, mimeType, size, webViewLink, thumbnailLink, iconLink, parents, modifiedTime, createdTime, trashed',
  });

  return {
    id: data.id || '',
    googleFileId: data.id || '',
    name: data.name || '',
    mimeType: data.mimeType || '',
    size: data.size ? BigInt(data.size) : null,
    webViewLink: data.webViewLink || null,
    thumbnailLink: data.thumbnailLink || null,
    iconLink: data.iconLink || null,
    parentId: data.parents?.[0] || null,
    accountId: '',
    trashed: data.trashed || false,
    isFolder: true,
    modifiedTime: data.modifiedTime ? new Date(data.modifiedTime) : null,
    createdTime: data.createdTime ? new Date(data.createdTime) : null,
  };
}

// Copy file
export async function copyFile(
  accessToken: string,
  refreshToken: string,
  fileId: string,
  newName?: string,
  targetFolderId?: string
): Promise<DriveFile> {
  const drive = createDriveClient(accessToken, refreshToken);

  const { data } = await drive.files.copy({
    fileId,
    requestBody: {
      name: newName,
      parents: targetFolderId ? [targetFolderId] : undefined,
    },
    fields: 'id, name, mimeType, size, webViewLink, thumbnailLink, iconLink, parents, modifiedTime, createdTime, trashed',
  });

  return {
    id: data.id || '',
    googleFileId: data.id || '',
    name: data.name || '',
    mimeType: data.mimeType || '',
    size: data.size ? BigInt(data.size) : null,
    webViewLink: data.webViewLink || null,
    thumbnailLink: data.thumbnailLink || null,
    iconLink: data.iconLink || null,
    parentId: data.parents?.[0] || null,
    accountId: '',
    trashed: data.trashed || false,
    isFolder: data.mimeType === 'application/vnd.google-apps.folder',
    modifiedTime: data.modifiedTime ? new Date(data.modifiedTime) : null,
    createdTime: data.createdTime ? new Date(data.createdTime) : null,
  };
}