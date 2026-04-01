import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import type { Account } from '@prisma/client';

export async function GET() {
  try {
    const accounts: Account[] = await db.account.findMany({
      where: { status: 'active' },
    });

    const totalLimit = accounts.reduce(
      (sum: number, a: Account) => sum + Number(a.storageLimit),
      0
    );
    const totalUsage = accounts.reduce(
      (sum: number, a: Account) => sum + Number(a.storageUsage),
      0
    );

    const accountStorage = accounts.map((account: Account) => ({
      id: account.id,
      email: account.email,
      name: account.name,
      picture: account.picture,
      limit: Number(account.storageLimit),
      usage: Number(account.storageUsage),
      driveUsage: Number(account.driveUsage),
      percentage:
        Number(account.storageLimit) > 0
          ? Math.round(
              (Number(account.storageUsage) / Number(account.storageLimit)) *
                100
            )
          : 0,
      status: account.status,
    }));

    return NextResponse.json({
      total: {
        limit: totalLimit,
        usage: totalUsage,
        available: totalLimit - totalUsage,
      },
      accounts: accountStorage,
      accountCount: accounts.length,
    });
  } catch (error) {
    console.error('Error fetching storage info:', error);
    return NextResponse.json(
      { error: 'Failed to fetch storage info' },
      { status: 500 }
    );
  }
}