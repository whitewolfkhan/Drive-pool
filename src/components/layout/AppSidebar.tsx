'use client';

import { Button } from '@/components/ui/button';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Plus,
  Folder,
  RefreshCw,
  LogOut,
  ChevronDown,
  Cloud,
  HardDrive,
} from 'lucide-react';
import { useAccountsStore } from '@/stores/accounts';

interface AppSidebarProps {
  onAddAccount: () => void;
  onSyncAccount: (accountId: string) => void;
  onSelectAccount: (accountId: string | null) => void;
  selectedAccountId: string | null;
}

export function AppSidebar({
  onAddAccount,
  onSyncAccount,
  onSelectAccount,
  selectedAccountId,
}: AppSidebarProps) {
  const { accounts, setAccounts, getStorageInfo, getTotalStorage } = useAccountsStore();
  const storageInfo = getStorageInfo();
  const totalStorage = getTotalStorage();

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDisconnect = async (accountId: string) => {
    try {
      await fetch(`/api/accounts/${accountId}`, { method: 'DELETE' });
      setAccounts(accounts.filter((a) => a.id !== accountId));
      if (selectedAccountId === accountId) {
        onSelectAccount(null);
      }
    } catch (error) {
      console.error('Failed to disconnect account:', error);
    }
  };

  const usagePercentage = totalStorage.total > 0 
    ? (totalStorage.used / totalStorage.total) * 100 
    : 0;

  return (
    <Sidebar className="w-72">
      {/* Header */}
      <SidebarHeader className="border-b border-border/50 p-5">
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/30 blur-xl rounded-2xl" />
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl gradient-primary shadow-lg">
              <Cloud className="h-6 w-6 text-white" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold tracking-tight">Drive Pool</h1>
            <p className="text-xs text-muted-foreground truncate">
              {accounts.length} account{accounts.length !== 1 ? 's' : ''} connected
            </p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 overflow-y-auto scrollbar-thin">
        {/* Storage Section */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider px-3 mb-3">
            Storage Pool
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="space-y-4 rounded-xl bg-gradient-to-br from-muted/80 to-muted/40 p-4 border border-border/50">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <HardDrive className="h-4 w-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">Total Storage</p>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(totalStorage.used)} of {formatBytes(totalStorage.total)}
                  </p>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div 
                    className="h-full rounded-full gradient-primary transition-all duration-500"
                    style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">
                    {usagePercentage.toFixed(1)}% used
                  </span>
                  <span className="font-medium text-green-600 dark:text-green-400">
                    {formatBytes(totalStorage.available)} free
                  </span>
                </div>
              </div>
            </div>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Accounts Section */}
        <SidebarGroup className="mt-6">
          <SidebarGroupLabel className="text-[11px] font-semibold text-muted-foreground/70 uppercase tracking-wider px-3 mb-3 flex items-center justify-between">
            <span>Accounts</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 rounded-full hover:bg-primary/10 hover:text-primary transition-colors"
              onClick={onAddAccount}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {/* All Files option */}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={selectedAccountId === null}
                  onClick={() => onSelectAccount(null)}
                  className="rounded-xl px-3.5 py-2.5 h-auto hover:bg-muted/80 transition-colors"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                    <Folder className="h-4 w-4 text-primary" />
                  </div>
                  <span className="font-medium">All Files</span>
                </SidebarMenuButton>
              </SidebarMenuItem>

              {accounts.map((account) => {
                const storage = storageInfo.find((s) => s.id === account.id);
                return (
                  <SidebarMenuItem key={account.id}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                          isActive={selectedAccountId === account.id}
                          className="w-full rounded-xl px-3.5 py-2.5 h-auto hover:bg-muted/80 transition-colors"
                        >
                          <Avatar className="h-8 w-8 ring-2 ring-background shadow-sm">
                            <AvatarImage src={account.picture || ''} />
                            <AvatarFallback className="text-xs font-medium bg-gradient-to-br from-primary to-primary/80 text-white">
                              {account.email[0].toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0 text-left">
                            <p className="text-sm font-medium truncate">
                              {account.name || account.email.split('@')[0]}
                            </p>
                            <p className="text-[11px] text-muted-foreground truncate">
                              {storage && `${formatBytes(storage.usage)} / ${formatBytes(storage.limit)}`}
                            </p>
                          </div>
                          <ChevronDown className="h-4 w-4 opacity-40 transition-opacity group-data-[state=open]:rotate-180 shrink-0" />
                        </SidebarMenuButton>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent 
                        align="start" 
                        className="w-60 rounded-xl shadow-xl border-border/50"
                        sideOffset={8}
                      >
                        <div className="px-3 py-2.5 border-b border-border/50">
                          <p className="text-sm font-medium truncate">{account.email}</p>
                        </div>
                        {storage && (
                          <div className="px-3 py-3 border-b border-border/50">
                            <div className="flex justify-between text-xs mb-2">
                              <span className="text-muted-foreground">Storage</span>
                              <span className="font-medium">{storage.percentage}%</span>
                            </div>
                            <Progress 
                              value={storage.percentage} 
                              className="h-1.5 rounded-full"
                            />
                            <div className="flex justify-between text-[11px] text-muted-foreground mt-2">
                              <span>{formatBytes(storage.usage)} used</span>
                              <span>{formatBytes(storage.limit - storage.usage)} free</span>
                            </div>
                          </div>
                        )}
                        <div className="p-1.5">
                          <DropdownMenuItem 
                            onClick={() => onSelectAccount(account.id)}
                            className="rounded-lg gap-2.5"
                          >
                            <Folder className="h-4 w-4" />
                            View Files
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => onSyncAccount(account.id)}
                            className="rounded-lg gap-2.5"
                          >
                            <RefreshCw className="h-4 w-4" />
                            Sync Files
                          </DropdownMenuItem>
                        </div>
                        <DropdownMenuSeparator className="my-1" />
                        <div className="p-1.5">
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive rounded-lg gap-2.5"
                            onClick={() => handleDisconnect(account.id)}
                          >
                            <LogOut className="h-4 w-4" />
                            Disconnect
                          </DropdownMenuItem>
                        </div>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      {/* Footer */}
      <SidebarFooter className="border-t border-border/50 p-4">
        <Button 
          variant="outline" 
          className="w-full rounded-xl shadow-sm hover:shadow-md hover:bg-primary/5 hover:border-primary/30 transition-all gap-2" 
          onClick={onAddAccount}
        >
          <Plus className="h-4 w-4" />
          Add Account
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
