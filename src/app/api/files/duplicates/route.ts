import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import crypto from 'crypto';

// Find duplicate files across accounts
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const accountId = searchParams.get('accountId');

    // Build where clause
    const whereClause: { trashed: boolean; accountId?: string; isFolder: boolean } = {
      trashed: false,
      isFolder: false,
    };

    if (accountId) {
      whereClause.accountId = accountId;
    }

    // Get all files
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

    // Group files by name and size (potential duplicates)
    const duplicateGroups: Map<string, typeof files> = new Map();
    
    files.forEach(file => {
      if (!file.size) return;
      
      // Create a key based on name and size
      const key = `${file.name.toLowerCase()}_${file.size.toString()}`;
      
      if (!duplicateGroups.has(key)) {
        duplicateGroups.set(key, []);
      }
      duplicateGroups.get(key)!.push(file);
    });

    // Filter to only groups with duplicates
    const duplicates = Array.from(duplicateGroups.entries())
      .filter(([_, files]) => files.length > 1)
      .map(([key, files]) => {
        const totalSize = files.reduce((sum, f) => sum + Number(f.size || 0), 0);
        const wastedSpace = totalSize - Number(files[0].size || 0);
        
        return {
          key,
          name: files[0].name,
          size: Number(files[0].size || 0),
          count: files.length,
          wastedSpace,
          files: files.map(f => ({
            id: f.id,
            googleFileId: f.googleFileId,
            name: f.name,
            size: Number(f.size || 0),
            mimeType: f.mimeType,
            modifiedTime: f.modifiedTime?.toISOString() || null,
            account: {
              id: f.account.id,
              email: f.account.email,
              name: f.account.name,
            },
          })),
        };
      })
      .sort((a, b) => b.wastedSpace - a.wastedSpace);

    // Calculate summary
    const summary = {
      totalDuplicates: duplicates.length,
      totalDuplicateFiles: duplicates.reduce((sum, d) => sum + d.count, 0),
      totalWastedSpace: duplicates.reduce((sum, d) => sum + d.wastedSpace, 0),
    };

    return NextResponse.json({
      duplicates,
      summary,
    });
  } catch (error) {
    console.error('Error finding duplicates:', error);
    return NextResponse.json(
      { error: 'Failed to find duplicates' },
      { status: 500 }
    );
  }
}