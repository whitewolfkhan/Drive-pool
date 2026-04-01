// import { NextRequest, NextResponse } from 'next/server';
// import { db } from '@/lib/db';

// export async function GET(request: NextRequest) {
//   try {
//     const searchParams = request.nextUrl.searchParams;
//     const search = searchParams.get('search') || '';
//     const accountId = searchParams.get('accountId') || '';
//     const sortBy = searchParams.get('sortBy') || 'modifiedTime';
//     const sortOrder = searchParams.get('sortOrder') || 'desc';

//     // Build where clause
//     // eslint-disable-next-line @typescript-eslint/no-explicit-any
//     const whereClause: any = {
//       trashed: false,
//     };

//     if (accountId) {
//       whereClause.accountId = accountId;
//     }

//     if (search) {
//       // SQLite is case-insensitive by default for LIKE
//       whereClause.name = {
//         contains: search,
//       };
//     }

//     const dbFiles = await db.file.findMany({
//       where: whereClause,
//       include: {
//         account: {
//           select: {
//             email: true,
//             name: true,
//             picture: true,
//           },
//         },
//       },
//       orderBy: { [sortBy]: sortOrder },
//     });

//     // Serialize files
//     const files = dbFiles.map((file) => ({
//       id: file.id,
//       googleFileId: file.googleFileId,
//       name: file.name,
//       mimeType: file.mimeType,
//       size: file.size ? Number(file.size) : null,
//       webViewLink: file.webViewLink,
//       thumbnailLink: file.thumbnailLink,
//       iconLink: file.iconLink,
//       parentId: file.parentId,
//       accountId: file.accountId,
//       accountEmail: file.account.email,
//       accountName: file.account.name,
//       accountPicture: file.account.picture,
//       trashed: file.trashed,
//       isFolder: file.isFolder,
//       modifiedTime: file.modifiedTime?.toISOString() || null,
//       createdTime: file.createdTime?.toISOString() || null,
//     }));

//     return NextResponse.json({
//       files,
//       total: files.length,
//     });
//   } catch (error) {
//     console.error('Error fetching files:', error);
//     return NextResponse.json(
//       { error: 'Failed to fetch files', files: [] },
//       { status: 500 }
//     );
//   }
// }





// import { NextRequest, NextResponse } from 'next/server';
// import { db } from '@/lib/db';
// import { serializeFile } from '@/types';

// // Get all files from all accounts
// export async function GET(request: NextRequest) {
//   try {
//     const searchParams = request.nextUrl.searchParams;
//     const search = searchParams.get('search') || '';
//     const accountId = searchParams.get('accountId') || '';
//     const folderId = searchParams.get('folderId');
//     const sortBy = searchParams.get('sortBy') || 'modifiedTime';
//     const sortOrder = searchParams.get('sortOrder') || 'desc';

//     // Get all active accounts
//     const accounts = await db.account.findMany({
//       where: { status: 'active' },
//     });

//     if (accounts.length === 0) {
//       return NextResponse.json({ files: [], total: 0 });
//     }

//     // If accountId is specified, only get that account's files
//     const targetAccountIds = accountId
//       ? [accountId]
//       : accounts.map((a) => a.id);

//     // Build where clause
//     const whereClause: {
//       trashed: boolean;
//       accountId: { in: string[] };
//       name?: { contains: string };
//       parentId?: string | null;
//     } = {
//       trashed: false,
//       accountId: { in: targetAccountIds },
//     };

//     // Filter by folder
//     if (folderId) {
//       whereClause.parentId = folderId;
//     } else if (folderId === null && searchParams.has('folderId')) {
//       // Explicitly requesting root files (folderId was passed as empty/null)
//       whereClause.parentId = null;
//     }

//     if (search) {
//       whereClause.name = {
//         contains: search,
//       };
//     }

//     const dbFiles = await db.file.findMany({
//       where: whereClause,
//       include: {
//         account: {
//           select: {
//             email: true,
//             name: true,
//             picture: true,
//           },
//         },
//       },
//       orderBy: { [sortBy]: sortOrder },
//     });

//     // Serialize files
//     const files = dbFiles.map((file) => ({
//       ...serializeFile(file),
//       accountEmail: file.account.email,
//     }));

//     return NextResponse.json({
//       files,
//       total: files.length,
//     });
//   } catch (error) {
//     console.error('Error fetching files:', error);
//     return NextResponse.json(
//       { error: 'Failed to fetch files' },
//       { status: 500 }
//     );
//   }
// }





import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { serializeFile } from '@/types';

// Get all files from all accounts
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search') || '';
    const accountId = searchParams.get('accountId') || '';
    const folderId = searchParams.get('folderId');
    const sortBy = searchParams.get('sortBy') || 'modifiedTime';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const fileType = searchParams.get('fileType') || 'all';

    // Get all active accounts
    const accounts = await db.account.findMany({
      where: { status: 'active' },
    });

    if (accounts.length === 0) {
      return NextResponse.json({ files: [], total: 0 });
    }

    // If accountId is specified, only get that account's files
    const targetAccountIds = accountId
      ? [accountId]
      : accounts.map((a) => a.id);

    // Build where clause
    const whereClause: {
      trashed: boolean;
      accountId: { in: string[] };
      name?: { contains: string };
      parentId?: string | null;
      mimeType?: { startsWith: string } | { in: string[] };
      isFolder?: boolean;
    } = {
      trashed: false,
      accountId: { in: targetAccountIds },
    };

    // Filter by folder
    if (folderId) {
      whereClause.parentId = folderId;
    } else if (folderId === null && searchParams.has('folderId')) {
      // Explicitly requesting root files (folderId was passed as empty/null)
      whereClause.parentId = null;
    }

    // Filter by file type
    if (fileType !== 'all') {
      switch (fileType) {
        case 'folder':
          whereClause.isFolder = true;
          break;
        case 'image':
          whereClause.mimeType = { startsWith: 'image/' };
          break;
        case 'video':
          whereClause.mimeType = { startsWith: 'video/' };
          break;
        case 'audio':
          whereClause.mimeType = { startsWith: 'audio/' };
          break;
        case 'document':
          whereClause.mimeType = { in: [
            'application/vnd.google-apps.document',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain',
            'text/rtf',
            'application/rtf',
          ]};
          break;
        case 'pdf':
          whereClause.mimeType = { in: [
            'application/pdf',
            'application/x-pdf',
          ]};
          break;
        case 'spreadsheet':
          whereClause.mimeType = { in: [
            'application/vnd.google-apps.spreadsheet',
            'application/vnd.ms-excel',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/csv',
          ]};
          break;
        case 'other':
          // Get all files that are NOT folders, images, videos, audio, documents, pdfs, or spreadsheets
          whereClause.isFolder = false;
          break;
      }
    }

    if (search) {
      whereClause.name = {
        contains: search,
      };
    }

    const dbFiles = await db.file.findMany({
      where: whereClause,
      include: {
        account: {
          select: {
            email: true,
            name: true,
            picture: true,
          },
        },
      },
      orderBy: { [sortBy]: sortOrder },
    });

    // Filter "other" files in code since Prisma doesn't support complex NOT conditions easily
    let files = dbFiles.map((file) => ({
      ...serializeFile(file),
      accountEmail: file.account.email,
    }));

    // Additional filtering for "other" type
    if (fileType === 'other') {
      const knownTypes = [
        'image/', 'video/', 'audio/',
        'application/vnd.google-apps.document',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain',
        'text/rtf',
        'application/rtf',
        'application/pdf',
        'application/x-pdf',
        'application/vnd.google-apps.spreadsheet',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv',
      ];
      
      files = files.filter((file) => {
        if (file.isFolder) return false;
        return !knownTypes.some(type => 
          file.mimeType.startsWith(type) || file.mimeType === type
        );
      });
    }

    return NextResponse.json({
      files,
      total: files.length,
    });
  } catch (error) {
    console.error('Error fetching files:', error);
    return NextResponse.json(
      { error: 'Failed to fetch files' },
      { status: 500 }
    );
  }
}