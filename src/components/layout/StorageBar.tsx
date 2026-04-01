'use client';

import { Database, Server, Cloud } from 'lucide-react';

interface StorageBarProps {
  total: number;
  used: number;
  available: number;
  accountCount: number;
}

export function StorageBar({ total, used, available, accountCount }: StorageBarProps) {
  const percentage = total > 0 ? (used / total) * 100 : 0;

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getProgressGradient = () => {
    if (percentage >= 90) return 'from-red-500 to-red-400';
    if (percentage >= 70) return 'from-amber-500 to-amber-400';
    return 'from-primary to-primary/70';
  };

  return (
    <footer className="bg-muted/30 backdrop-blur-sm">
      <div className="flex items-center gap-6 px-6 py-3.5">
        {/* Storage Icon */}
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-lg rounded-xl" />
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Database className="h-5 w-5 text-primary" />
            </div>
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-medium text-muted-foreground">Pooled Storage</p>
            <p className="text-sm font-semibold tracking-tight">
              {formatBytes(used)} <span className="font-normal text-muted-foreground">/ {formatBytes(total)}</span>
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="flex-1 max-w-md">
          <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
            <div 
              className={`absolute top-0 left-0 h-full rounded-full bg-gradient-to-r ${getProgressGradient()} transition-all duration-500`}
              style={{ width: `${Math.min(percentage, 100)}%` }}
            />
            {percentage > 0 && percentage < 100 && (
              <div 
                className="absolute top-0 h-full w-full bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"
                style={{ width: `${percentage}%` }}
              />
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="hidden md:flex items-center gap-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-green-500/10">
              <Server className="h-3.5 w-3.5 text-green-500" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Available</p>
              <p className="text-sm font-semibold text-green-600 dark:text-green-400">
                {formatBytes(available)}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
              <Cloud className="h-3.5 w-3.5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Accounts</p>
              <p className="text-sm font-semibold">{accountCount}</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
