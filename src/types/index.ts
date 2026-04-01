export interface GoogleAccount {
  id: string;
  googleId: string;
  email: string;
  name: string | null;
  picture: string | null;
  storageLimit: bigint;
  storageUsage: bigint;
  driveUsage: bigint;
  status: string;
  tokenExpiry: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface DriveFile {
  id: string;
  googleFileId: string;
  name: string;
  mimeType: string;
  size: bigint | null;
  webViewLink: string | null;
  thumbnailLink: string | null;
  iconLink: string | null;
  parentId: string | null;
  accountId: string;
  trashed: boolean;
  isFolder: boolean;
  modifiedTime: Date | null;
  createdTime: Date | null;
  account?: GoogleAccount;
}

export interface UploadSession {
  id: string;
  accountId: string;
  fileName: string;
  fileSize: bigint;
  mimeType: string;
  uploadUrl: string | null;
  bytesUploaded: bigint;
  status: 'pending' | 'uploading' | 'completed' | 'failed';
  error?: string | null;
}

export interface StorageInfo {
  totalLimit: number;
  totalUsage: number;
  availableSpace: number;
  accounts: AccountStorage[];
}

export interface AccountStorage {
  id: string;
  email: string;
  name: string | null;
  picture: string | null;
  limit: number;
  usage: number;
  driveUsage: number;
  percentage: number;
  status: string;
}

// Frontend types (serialized versions)
export interface SerializedAccount {
  id: string;
  googleId: string;
  email: string;
  name: string | null;
  picture: string | null;
  storageLimit: number;
  storageUsage: number;
  driveUsage: number;
  status: string;
  tokenExpiry: string;
  createdAt: string;
  updatedAt: string;
}

export interface SerializedFile {
  id: string;
  googleFileId: string;
  name: string;
  mimeType: string;
  size: number | null;
  webViewLink: string | null;
  thumbnailLink: string | null;
  iconLink: string | null;
  parentId: string | null;
  accountId: string;
  accountEmail?: string;
  trashed: boolean;
  isFolder: boolean;
  modifiedTime: string | null;
  createdTime: string | null;
}

export interface DbFileWithAccount {
  id: string;
  googleFileId: string;
  name: string;
  mimeType: string;
  size: bigint | null;
  webViewLink: string | null;
  thumbnailLink: string | null;
  iconLink: string | null;
  parentId: string | null;
  accountId: string;
  trashed: boolean;
  isFolder: boolean;
  modifiedTime: Date | null;
  createdTime: Date | null;
  createdAt: Date;
  updatedAt: Date;
  account: {
    email: string;
    name: string | null;
    picture: string | null;
  };
}

// Helper functions for serialization
export function serializeAccount(account: GoogleAccount): SerializedAccount {
  return {
    ...account,
    storageLimit: Number(account.storageLimit),
    storageUsage: Number(account.storageUsage),
    driveUsage: Number(account.driveUsage),
    tokenExpiry: account.tokenExpiry.toISOString(),
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
  };
}

export function serializeFile(file: DriveFile | DbFileWithAccount): SerializedFile {
  return {
    id: file.id,
    googleFileId: file.googleFileId,
    name: file.name,
    mimeType: file.mimeType,
    size: file.size ? Number(file.size) : null,
    webViewLink: file.webViewLink || null,
    thumbnailLink: file.thumbnailLink || null,
    iconLink: file.iconLink || null,
    parentId: file.parentId || null,
    accountId: file.accountId,
    trashed: file.trashed,
    isFolder: file.isFolder,
    modifiedTime: file.modifiedTime?.toISOString() || null,
    createdTime: file.createdTime?.toISOString() || null,
  };
}