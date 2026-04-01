import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForTokens, getUserInfo } from '@/lib/google/auth';
import { getStorageQuota } from '@/lib/google/drive';
import { encrypt } from '@/lib/google/encryption';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(
        new URL(`/?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    if (!code) {
      return NextResponse.redirect(
        new URL('/?error=no_code', request.url)
      );
    }

    // Exchange code for tokens
    const tokens = await exchangeCodeForTokens(code);

    // Get user info
    const userInfo = await getUserInfo(tokens.accessToken, tokens.refreshToken);

    // Get storage quota
    const storage = await getStorageQuota(tokens.accessToken, tokens.refreshToken);

    // Check if account already exists
    const existingAccount = await db.account.findUnique({
      where: { googleId: userInfo.id },
    });

    let account;

    if (existingAccount) {
      // Update existing account
      account = await db.account.update({
        where: { googleId: userInfo.id },
        data: {
          accessToken: encrypt(tokens.accessToken),
          refreshToken: encrypt(tokens.refreshToken),
          tokenExpiry: new Date(tokens.expiryDate),
          storageLimit: storage.limit,
          storageUsage: storage.usage,
          driveUsage: storage.usageInDrive,
          status: 'active',
          name: userInfo.name,
          picture: userInfo.picture,
        },
      });
    } else {
      // Create new account
      account = await db.account.create({
        data: {
          googleId: userInfo.id,
          email: userInfo.email,
          name: userInfo.name,
          picture: userInfo.picture,
          accessToken: encrypt(tokens.accessToken),
          refreshToken: encrypt(tokens.refreshToken),
          tokenExpiry: new Date(tokens.expiryDate),
          storageLimit: storage.limit,
          storageUsage: storage.usage,
          driveUsage: storage.usageInDrive,
          status: 'active',
        },
      });
    }

    // Redirect to home with success
    return NextResponse.redirect(
      new URL('/?connected=true', request.url)
    );
  } catch (error) {
    console.error('OAuth callback error:', error);
    return NextResponse.redirect(
      new URL(`/?error=${encodeURIComponent('Failed to connect account')}`, request.url)
    );
  }
}