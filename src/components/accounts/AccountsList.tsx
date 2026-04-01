'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Plus, RefreshCw, Cloud, Folder, Zap, Shield, Users, ArrowRight } from 'lucide-react';
import { ConnectButton } from './ConnectButton';
import type { SerializedAccount } from '@/types';

interface AccountsListProps {
  accounts: SerializedAccount[];
  onConnect: () => void;
  onSync: (accountId: string) => void;
  onSelect: (accountId: string) => void;
  syncingId?: string | null;
}

export function AccountsList({
  accounts,
  onConnect,
  onSync,
  onSelect,
  syncingId,
}: AccountsListProps) {
  const formatBytes = (bytes: number) => {
    if (bytes <= 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const totalStorage = accounts.reduce((sum, a) => sum + a.storageLimit, 0);
  const usedStorage = accounts.reduce((sum, a) => sum + a.storageUsage, 0);
  const usagePercentage = totalStorage > 0 ? Math.min((usedStorage / totalStorage) * 100, 100) : 0;

  if (accounts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 px-4">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full scale-150" />
          <div className="relative flex h-28 w-28 items-center justify-center rounded-3xl gradient-primary shadow-glow">
            <Cloud className="h-14 w-14 text-white" />
          </div>
          <div className="absolute -bottom-2 -right-2 flex h-10 w-10 items-center justify-center rounded-full bg-green-500 shadow-lg ring-4 ring-background">
            <Plus className="h-5 w-5 text-white" />
          </div>
        </div>
        <h3 className="text-3xl font-bold mb-3 text-center tracking-tight">
          Welcome to <span className="text-gradient">Drive Pool</span>
        </h3>
        <p className="text-muted-foreground text-center mb-10 max-w-lg text-lg leading-relaxed">
          Connect your Google Drive accounts to create a unified storage pool.
          Manage all your files in one place and bypass the 15GB limit.
        </p>

        <ConnectButton onConnect={onConnect} showInstructions />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mt-16 max-w-3xl">
          <div className="flex items-start gap-4 p-5 rounded-2xl bg-muted/40 border border-border/50 hover:border-primary/30 transition-colors group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 shrink-0 group-hover:bg-primary/20 transition-colors">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold">Smart Storage</p>
              <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                Auto-distribute files across accounts for optimal space usage
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-5 rounded-2xl bg-muted/40 border border-border/50 hover:border-green-500/30 transition-colors group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-500/10 shrink-0 group-hover:bg-green-500/20 transition-colors">
              <Shield className="h-5 w-5 text-green-500" />
            </div>
            <div>
              <p className="font-semibold">Secure & Private</p>
              <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                All data stays on your local machine, fully encrypted
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4 p-5 rounded-2xl bg-muted/40 border border-border/50 hover:border-purple-500/30 transition-colors group">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10 shrink-0 group-hover:bg-purple-500/20 transition-colors">
              <Users className="h-5 w-5 text-purple-500" />
            </div>
            <div>
              <p className="font-semibold">Multi-Account</p>
              <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                Pool multiple Google accounts for maximum storage
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Connected Accounts</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {accounts.length} account{accounts.length !== 1 ? 's' : ''} • {formatBytes(totalStorage)} total pool
          </p>
        </div>
        <ConnectButton onConnect={onConnect} variant="outline" size="sm" />
      </div>

      {/* Storage Overview Card */}
      <Card className="bg-gradient-to-r from-primary/5 via-transparent to-purple-500/5 border-primary/10 shadow-sm">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-2xl" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary shadow-lg">
                  <Folder className="h-7 w-7 text-white" />
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">Total Pooled Storage</p>
                <p className="text-3xl font-bold tracking-tight">
                  {formatBytes(usedStorage)}
                  <span className="text-lg font-normal text-muted-foreground ml-2">of {formatBytes(totalStorage)}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 lg:gap-8">
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider">Available</p>
                  <p className="text-xl font-semibold text-green-600 dark:text-green-400">
                    {formatBytes(Math.max(0, totalStorage - usedStorage))}
                  </p>
                </div>
                <div className="w-32">
                  <Progress value={usagePercentage} className="h-3 rounded-full" />
                  <p className="text-xs text-muted-foreground mt-1.5 text-center">
                    {usagePercentage.toFixed(1)}% used
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Accounts Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {accounts.map((account) => {
          const percentage = account.storageLimit > 0
            ? Math.min((account.storageUsage / account.storageLimit) * 100, 100)
            : 0;
          const freeBytes = Math.max(0, account.storageLimit - account.storageUsage);
          const isSyncing = syncingId === account.id;

          return (
            <Card
              key={account.id}
              className="cursor-pointer hover:border-primary/30 hover:shadow-lg transition-all duration-300 group border-border/50"
              onClick={() => onSelect(account.id)}
            >
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <Avatar className="h-12 w-12 ring-2 ring-background shadow-md group-hover:ring-primary/20 transition-all">
                    <AvatarImage src={account.picture || ''} />
                    <AvatarFallback className="text-lg font-medium bg-gradient-to-br from-primary to-primary/80 text-white">
                      {account.email[0].toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold truncate">
                        {account.name || account.email.split('@')[0]}
                      </p>
                      {account.status !== 'active' && (
                        <Badge variant="destructive" className="text-[10px] shrink-0 px-2">
                          Error
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-0.5">
                      {account.email}
                    </p>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {formatBytes(account.storageUsage)} used
                    </span>
                    <span className="font-semibold">{percentage.toFixed(0)}%</span>
                  </div>
                  <Progress value={percentage} className="h-2 rounded-full" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{formatBytes(account.storageLimit)} total</span>
                    <span className={`font-medium ${freeBytes === 0 ? 'text-red-500 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                      {freeBytes === 0 ? 'Full' : `${formatBytes(freeBytes)} free`}
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-border/50 flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSync(account.id);
                    }}
                    disabled={isSyncing}
                    className="gap-2 rounded-xl"
                  >
                    <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    {isSyncing ? 'Syncing...' : 'Sync'}
                  </Button>

                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground group-hover:text-primary transition-colors">
                    <span>View files</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {/* Add Account Card */}
        <Card
          className="cursor-pointer border-2 border-dashed border-border/50 hover:border-primary/40 hover:bg-primary/5 transition-all duration-300 group"
          onClick={onConnect}
        >
          <CardContent className="p-5 flex flex-col items-center justify-center h-full min-h-[220px]">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted group-hover:bg-primary/10 transition-colors mb-4">
              <Plus className="h-8 w-8 text-muted-foreground group-hover:text-primary transition-colors" />
            </div>
            <p className="font-semibold text-lg">Add Account</p>
            <p className="text-sm text-muted-foreground mt-1.5">
              Connect another Google Drive
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
