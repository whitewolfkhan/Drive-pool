import { create } from 'zustand';
import type { SerializedAccount, AccountStorage } from '@/types';

interface AccountsState {
  accounts: SerializedAccount[];
  isLoading: boolean;
  error: string | null;
  
  setAccounts: (accounts: SerializedAccount[]) => void;
  addAccount: (account: SerializedAccount) => void;
  removeAccount: (id: string) => void;
  updateAccount: (id: string, updates: Partial<SerializedAccount>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  getStorageInfo: () => AccountStorage[];
  getTotalStorage: () => { total: number; used: number; available: number };
}

export const useAccountsStore = create<AccountsState>((set, get) => ({
  accounts: [],
  isLoading: false,
  error: null,

  setAccounts: (accounts) => set({ accounts }),
  addAccount: (account) => set((state) => ({
    accounts: [...state.accounts, account]
  })),
  removeAccount: (id) => set((state) => ({
    accounts: state.accounts.filter((a) => a.id !== id)
  })),
  updateAccount: (id, updates) => set((state) => ({
    accounts: state.accounts.map((a) =>
      a.id === id ? { ...a, ...updates } : a
    )
  })),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  
  getStorageInfo: () => {
    const { accounts } = get();
    return accounts.map((account) => ({
      id: account.id,
      email: account.email,
      name: account.name,
      picture: account.picture,
      limit: account.storageLimit,
      usage: account.storageUsage,
      driveUsage: account.driveUsage,
      percentage: account.storageLimit > 0 
        ? Math.round((account.storageUsage / account.storageLimit) * 100) 
        : 0,
      status: account.status,
    }));
  },
  
  getTotalStorage: () => {
    const { accounts } = get();
    const total = accounts.reduce((sum, a) => sum + a.storageLimit, 0);
    const used = accounts.reduce((sum, a) => sum + a.storageUsage, 0);
    return { total, used, available: total - used };
  },
}));