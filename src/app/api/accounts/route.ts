import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { serializeAccount } from '@/types';

export async function GET() {
  try {
    const accounts = await db.account.findMany({
      orderBy: { createdAt: 'desc' },
    });

    const serializedAccounts = accounts.map(serializeAccount);

    return NextResponse.json({ accounts: serializedAccounts });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch accounts' },
      { status: 500 }
    );
  }
}