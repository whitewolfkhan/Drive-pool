'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  File,
  Folder,
  Image,
  FileVideo,
  FileAudio,
  FileText,
  FileSpreadsheet,
  HardDrive,
  TrendingUp,
  Clock,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import type { SerializedAccount } from '@/types';

interface AnalyticsDashboardProps {
  accounts: SerializedAccount[];
  onRefresh: () => void;
}

interface FileTypeData {
  type: string;
  count: number;
  size: number;
}

interface FileInfo {
  id: string;
  googleFileId: string;
  name: string;
  size: number;
  mimeType: string;
  modifiedTime?: string | null;
  accountEmail: string;
  accountName?: string;
}

interface AccountStorage {
  id: string;
  email: string;
  name?: string;
  storageLimit: number;
  storageUsage: number;
  available: number;
  usagePercentage: number;
  fileCount: number;
  folderCount: number;
}

interface MonthlyStat {
  month: string;
  count: number;
  size: number;
}

interface AnalyticsData {
  fileTypeDistribution: FileTypeData[];
  largestFiles: FileInfo[];
  oldestFiles: FileInfo[];
  recentFiles: FileInfo[];
  storageByAccount: AccountStorage[];
  monthlyStats: MonthlyStat[];
  totalStats: {
    totalFiles: number;
    totalFolders: number;
    totalSize: number;
    accountCount: number;
    totalStorageLimit: number;
    totalStorageUsage: number;
  };
}

const fileTypeIcons: Record<string, React.ReactNode> = {
  folder: <Folder className="h-4 w-4 text-amber-500" />,
  image: <Image className="h-4 w-4 text-green-500" />,
  video: <FileVideo className="h-4 w-4 text-purple-500" />,
  audio: <FileAudio className="h-4 w-4 text-pink-500" />,
  document: <FileText className="h-4 w-4 text-blue-500" />,
  pdf: <FileText className="h-4 w-4 text-red-500" />,
  spreadsheet: <FileSpreadsheet className="h-4 w-4 text-emerald-500" />,
  other: <File className="h-4 w-4 text-gray-500" />,
};

const fileTypeColors: Record<string, string> = {
  folder: 'bg-amber-500',
  image: 'bg-green-500',
  video: 'bg-purple-500',
  audio: 'bg-pink-500',
  document: 'bg-blue-500',
  pdf: 'bg-red-500',
  spreadsheet: 'bg-emerald-500',
  other: 'bg-gray-500',
};

export function AnalyticsDashboard({ accounts, onRefresh }: AnalyticsDashboardProps) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (selectedAccountId !== 'all') {
        params.set('accountId', selectedAccountId);
      }

      const response = await fetch(`/api/analytics?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }
      const analyticsData: AnalyticsData = await response.json();
      setData(analyticsData);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
      setError('Failed to load analytics data. Please try again.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [selectedAccountId]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (date: string | null | undefined) => {
    if (!date) return '--';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-10 w-10 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10">
          <AlertTriangle className="h-7 w-7 text-destructive" />
        </div>
        <div className="text-center">
          <p className="font-semibold text-lg">Failed to load analytics</p>
          <p className="text-sm text-muted-foreground mt-1">
            {error || 'Something went wrong. Please try again.'}
          </p>
        </div>
        <Button variant="outline" onClick={fetchAnalytics} className="rounded-xl gap-2">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      </div>
    );
  }

  const totalUsagePercentage = data.totalStats.totalStorageLimit > 0
    ? (data.totalStats.totalStorageUsage / data.totalStats.totalStorageLimit) * 100
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Storage Analytics</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Overview of your storage usage and file distribution
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
            <SelectTrigger className="w-[180px] rounded-xl">
              <SelectValue placeholder="Select account" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts</SelectItem>
              {accounts.map(account => (
                <SelectItem key={account.id} value={account.id}>
                  {account.name || account.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={fetchAnalytics} className="rounded-xl gap-2">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/10">
                <HardDrive className="h-5 w-5 text-blue-500" />
              </div>
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">Total Storage</p>
                <p className="text-2xl font-bold leading-tight">
                  {formatBytes(data.totalStats.totalStorageUsage)}
                  <span className="text-sm font-normal text-muted-foreground ml-1">
                    / {formatBytes(data.totalStats.totalStorageLimit)}
                  </span>
                </p>
              </div>
            </div>
            <Progress value={totalUsagePercentage} className="h-2 mt-4" />
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-500/10">
                <File className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Files</p>
                <p className="text-2xl font-bold">{data.totalStats.totalFiles.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10">
                <Folder className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Folders</p>
                <p className="text-2xl font-bold">{data.totalStats.totalFolders.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10">
                <TrendingUp className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Available Space</p>
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  {formatBytes(data.totalStats.totalStorageLimit - data.totalStats.totalStorageUsage)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* File Type Distribution & Storage by Account */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* File Type Distribution */}
        <Card className="rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">File Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {data.fileTypeDistribution.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No files found</p>
            ) : (
              <div className="space-y-4">
                {data.fileTypeDistribution.map((type) => {
                  const totalSize = data.fileTypeDistribution.reduce((sum, t) => sum + t.size, 0);
                  const percentage = totalSize > 0 ? (type.size / totalSize) * 100 : 0;
                  
                  return (
                    <div key={type.type} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {fileTypeIcons[type.type] || fileTypeIcons.other}
                          <span className="font-medium capitalize">{type.type}</span>
                          <Badge variant="secondary" className="text-xs">
                            {type.count} files
                          </Badge>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {formatBytes(type.size)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full ${fileTypeColors[type.type] || 'bg-gray-500'}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Storage by Account */}
        <Card className="rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Storage by Account</CardTitle>
          </CardHeader>
          <CardContent>
            {data.storageByAccount.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No accounts found</p>
            ) : (
              <div className="space-y-4">
                {data.storageByAccount.map((account) => (
                  <div key={account.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center text-white text-xs font-medium shrink-0">
                          {account.email[0].toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{account.name || account.email}</p>
                          <p className="text-xs text-muted-foreground">
                            {account.fileCount} files, {account.folderCount} folders
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-medium">{formatBytes(account.storageUsage)}</p>
                        <p className="text-xs text-muted-foreground">{account.usagePercentage.toFixed(1)}%</p>
                      </div>
                    </div>
                    <Progress value={account.usagePercentage} className="h-2" />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Largest & Oldest Files */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Largest Files */}
        <Card className="rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <HardDrive className="h-5 w-5" />
              Largest Files
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.largestFiles.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No files found</p>
            ) : (
              <div className="space-y-3">
                {data.largestFiles.map((file, index) => (
                  <div key={file.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <span className="text-xs font-medium text-muted-foreground w-5 shrink-0">{index + 1}</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                      {fileTypeIcons[
                        file.mimeType.startsWith('image/') ? 'image' : 
                        file.mimeType.startsWith('video/') ? 'video' : 
                        file.mimeType.includes('pdf') ? 'pdf' : 'other'
                      ]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{file.accountEmail}</p>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {formatBytes(file.size)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Oldest Files */}
        <Card className="rounded-2xl">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Oldest Files
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.oldestFiles.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No files found</p>
            ) : (
              <div className="space-y-3">
                {data.oldestFiles.map((file, index) => (
                  <div key={file.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
                    <span className="text-xs font-medium text-muted-foreground w-5 shrink-0">{index + 1}</span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted shrink-0">
                      <File className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{file.accountEmail}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-medium">{formatDate(file.modifiedTime)}</p>
                      <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Monthly Upload Trend */}
      <Card className="rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Upload Activity (Last 12 Months)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 h-40">
            {data.monthlyStats.map((stat, index) => {
              const maxSize = Math.max(...data.monthlyStats.map(s => s.size));
              const height = maxSize > 0 ? (stat.size / maxSize) * 100 : 0;
              
              return (
                <div key={index} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-full flex flex-col items-center justify-end h-32">
                    <div
                      className="w-full max-w-[40px] rounded-t-lg bg-gradient-to-t from-primary to-primary/60 transition-all hover:from-primary/80 hover:to-primary/40"
                      style={{ height: `${Math.max(height, 2)}%` }}
                      title={`${stat.count} files, ${formatBytes(stat.size)}`}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{stat.month}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
