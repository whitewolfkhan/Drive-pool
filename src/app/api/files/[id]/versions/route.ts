import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { decrypt } from '@/lib/google/encryption';
import { refreshAccessToken } from '@/lib/google/auth';

// Get file versions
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

    // Check if it's a Google Docs/Sheets/Slides file
    const isGoogleDoc = file.mimeType.includes('google-apps');
    
    if (!isGoogleDoc) {
      // For regular files, get revision history
      let accessToken = decrypt(file.account.accessToken);
      if (new Date() >= file.account.tokenExpiry) {
        const tokens = await refreshAccessToken(decrypt(file.account.refreshToken));
        accessToken = tokens.accessToken;
      }

      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${file.googleFileId}/revisions?fields=revisions(id,kind,mimeType,modifiedTime,size,originalFilename,lastModifyingUser)&pageSize=100`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (!response.ok) {
        return NextResponse.json({ versions: [], isGoogleDoc: false });
      }

      const data = await response.json();
      
      const versions = (data.revisions || []).map((rev: {
        id: string;
        modifiedTime?: string;
        size?: number;
        lastModifyingUser?: { displayName?: string; emailAddress?: string };
        originalFilename?: string;
      }) => ({
        id: rev.id,
        modifiedTime: rev.modifiedTime || null,
        size: rev.size || 0,
        modifiedBy: rev.lastModifyingUser?.displayName || rev.lastModifyingUser?.emailAddress || 'Unknown',
        originalFilename: rev.originalFilename || file.name,
      }));

      return NextResponse.json({ versions, isGoogleDoc: false });
    }

    // For Google Docs, get revision history
    let accessToken = decrypt(file.account.accessToken);
    if (new Date() >= file.account.tokenExpiry) {
      const tokens = await refreshAccessToken(decrypt(file.account.refreshToken));
      accessToken = tokens.accessToken;
    }

    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${file.googleFileId}/revisions?fields=revisions(id,kind,modifiedTime,lastModifyingUser)&pageSize=100`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!response.ok) {
      return NextResponse.json({ versions: [], isGoogleDoc: true });
    }

    const data = await response.json();
    
    const versions = (data.revisions || []).map((rev: {
      id: string;
      modifiedTime?: string;
      lastModifyingUser?: { displayName?: string; emailAddress?: string };
    }) => ({
      id: rev.id,
      modifiedTime: rev.modifiedTime || null,
      modifiedBy: rev.lastModifyingUser?.displayName || rev.lastModifyingUser?.emailAddress || 'Unknown',
    }));

    return NextResponse.json({ versions, isGoogleDoc: true, fileId: file.googleFileId });
  } catch (error) {
    console.error('Error fetching versions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch versions' },
      { status: 500 }
    );
  }
}

// Restore a specific version
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { revisionId } = await request.json();

    if (!revisionId) {
      return NextResponse.json({ error: 'revisionId is required' }, { status: 400 });
    }

    const file = await db.file.findUnique({
      where: { id },
      include: { account: true },
    });

    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    let accessToken = decrypt(file.account.accessToken);
    if (new Date() >= file.account.tokenExpiry) {
      const tokens = await refreshAccessToken(decrypt(file.account.refreshToken));
      accessToken = tokens.accessToken;
    }

    // For Google Docs, we need to use the Drive API to promote a revision
    const isGoogleDoc = file.mimeType.includes('google-apps');

    if (isGoogleDoc) {
      // Restore Google Doc version by creating a copy of that revision
      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${file.googleFileId}/revisions/${revisionId}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Restore error:', errorText);
        return NextResponse.json(
          { error: 'Failed to restore version' },
          { status: 500 }
        );
      }

      return NextResponse.json({ success: true });
    } else {
      // For regular files, download the specific revision and re-upload
      const downloadResponse = await fetch(
        `https://www.googleapis.com/drive/v3/files/${file.googleFileId}/revisions/${revisionId}?alt=media`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (!downloadResponse.ok) {
        return NextResponse.json(
          { error: 'Failed to download revision' },
          { status: 500 }
        );
      }

      const fileBuffer = await downloadResponse.arrayBuffer();

      // Upload as new version
      const formData = new FormData();
      formData.append('metadata', new Blob([JSON.stringify({ name: file.name })], { type: 'application/json' }));
      formData.append('file', new Blob([fileBuffer], { type: file.mimeType }), file.name);

      const uploadResponse = await fetch(
        `https://www.googleapis.com/upload/drive/v3/files/${file.googleFileId}?uploadType=multipart`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${accessToken}` },
          body: formData,
        }
      );

      if (!uploadResponse.ok) {
        return NextResponse.json(
          { error: 'Failed to restore version' },
          { status: 500 }
        );
      }

      return NextResponse.json({ success: true });
    }
  } catch (error) {
    console.error('Restore version error:', error);
    return NextResponse.json(
      { error: 'Failed to restore version' },
      { status: 500 }
    );
  }
}