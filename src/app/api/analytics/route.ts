import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Get storage analytics
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const accountId = searchParams.get('accountId');

    // Build where clause
    const whereClause: { trashed: boolean; accountId?: string } = {
      trashed: false,
    };

    if (accountId) {
      whereClause.accountId = accountId;
    }

    // Get all files with account info
    const files = await db.file.findMany({
      where: whereClause,
      include: {
        account: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    // Get all accounts
    const accounts = await db.account.findMany({
      where: { status: 'active' },
      select: {
        id: true,
        email: true,
        name: true,
        storageLimit: true,
        storageUsage: true,
      },
    });

    // Calculate file type distribution
    const fileTypeDistribution: Record<string, { count: number; size: bigint }> = {};
    
    files.forEach(file => {
      let category = 'other';
      
      if (file.isFolder) {
        category = 'folder';
      } else if (file.mimeType.startsWith('image/')) {
        category = 'image';
      } else if (file.mimeType.startsWith('video/')) {
        category = 'video';
      } else if (file.mimeType.startsWith('audio/')) {
        category = 'audio';
      } else if (file.mimeType.includes('pdf')) {
        category = 'pdf';
      } else if (
        file.mimeType.includes('document') ||
        file.mimeType.includes('word') ||
        file.mimeType === 'application/vnd.google-apps.document'
      ) {
        category = 'document';
      } else if (
        file.mimeType.includes('spreadsheet') ||
        file.mimeType.includes('excel') ||
        file.mimeType === 'application/vnd.google-apps.spreadsheet'
      ) {
        category = 'spreadsheet';
      }
      
      if (!fileTypeDistribution[category]) {
        fileTypeDistribution[category] = { count: 0, size: BigInt(0) };
      }
      fileTypeDistribution[category].count++;
      if (file.size) {
        fileTypeDistribution[category].size += file.size;
      }
    });

    // Get largest files
    const largestFiles = [...files]
      .filter(f => !f.isFolder && f.size)
      .sort((a, b) => Number((b.size || BigInt(0)) - (a.size || BigInt(0))))
      .slice(0, 10)
      .map(f => ({
        id: f.id,
        googleFileId: f.googleFileId,
        name: f.name,
        size: Number(f.size || 0),
        mimeType: f.mimeType,
        accountEmail: f.account.email,
        accountName: f.account.name,
      }));

    // Get oldest files
    const oldestFiles = [...files]
      .filter(f => !f.isFolder && f.modifiedTime)
      .sort((a, b) => {
        const aTime = a.modifiedTime ? new Date(a.modifiedTime).getTime() : 0;
        const bTime = b.modifiedTime ? new Date(b.modifiedTime).getTime() : 0;
        return aTime - bTime;
      })
      .slice(0, 10)
      .map(f => ({
        id: f.id,
        googleFileId: f.googleFileId,
        name: f.name,
        size: Number(f.size || 0),
        mimeType: f.mimeType,
        modifiedTime: f.modifiedTime?.toISOString() || null,
        accountEmail: f.account.email,
        accountName: f.account.name,
      }));

    // Get recently modified files
    const recentFiles = [...files]
      .filter(f => !f.isFolder && f.modifiedTime)
      .sort((a, b) => {
        const aTime = a.modifiedTime ? new Date(a.modifiedTime).getTime() : 0;
        const bTime = b.modifiedTime ? new Date(b.modifiedTime).getTime() : 0;
        return bTime - aTime;
      })
      .slice(0, 10)
      .map(f => ({
        id: f.id,
        googleFileId: f.googleFileId,
        name: f.name,
        size: Number(f.size || 0),
        mimeType: f.mimeType,
        modifiedTime: f.modifiedTime?.toISOString() || null,
        accountEmail: f.account.email,
        accountName: f.account.name,
      }));

    // Calculate storage per account
    const storageByAccount = accounts.map(account => {
      const accountFiles = files.filter(f => f.accountId === account.id);
      const fileCount = accountFiles.length;
      const folderCount = accountFiles.filter(f => f.isFolder).length;
      
      return {
        id: account.id,
        email: account.email,
        name: account.name,
        storageLimit: Number(account.storageLimit),
        storageUsage: Number(account.storageUsage),
        fileCount,
        folderCount,
        available: Number(account.storageLimit) - Number(account.storageUsage),
        usagePercentage: account.storageLimit > 0 
          ? (Number(account.storageUsage) / Number(account.storageLimit)) * 100 
          : 0,
      };
    });

    // Calculate files per month (last 12 months)
    const now = new Date();
    const monthlyStats: { month: string; count: number; size: number }[] = [];
    
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthStart = date.getTime();
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59).getTime();
      
      const monthFiles = files.filter(f => {
        const created = f.createdTime ? new Date(f.createdTime).getTime() : 0;
        return created >= monthStart && created <= monthEnd;
      });
      
      const monthSize = monthFiles.reduce((sum, f) => sum + Number(f.size || 0), 0);
      
      monthlyStats.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        count: monthFiles.length,
        size: monthSize,
      });
    }

    // Total stats
    const totalStats = {
      totalFiles: files.filter(f => !f.isFolder).length,
      totalFolders: files.filter(f => f.isFolder).length,
      totalSize: files.reduce((sum, f) => sum + Number(f.size || 0), 0),
      accountCount: accounts.length,
      totalStorageLimit: accounts.reduce((sum, a) => sum + Number(a.storageLimit), 0),
      totalStorageUsage: accounts.reduce((sum, a) => sum + Number(a.storageUsage), 0),
    };

    return NextResponse.json({
      fileTypeDistribution: Object.entries(fileTypeDistribution).map(([type, data]) => ({
        type,
        count: data.count,
        size: Number(data.size),
      })),
      largestFiles,
      oldestFiles,
      recentFiles,
      storageByAccount,
      monthlyStats,
      totalStats,
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}