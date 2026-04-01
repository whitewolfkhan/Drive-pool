'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowRight, HardDrive, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import type { SerializedAccount, SerializedFile } from '@/types';

interface MoveFileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: SerializedFile | null;
  accounts: SerializedAccount[];
  sourceAccountId: string;
  onMoveComplete: () => void;
}

export function MoveFileDialog({
  open,
  onOpenChange,
  file,
  accounts,
  sourceAccountId,
  onMoveComplete,
}: MoveFileDialogProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [isMoving, setIsMoving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'moving' | 'success' | 'error'>('idle');
  const [error, setError] = useState<string>('');

  // Filter out the source account
  const targetAccounts = accounts.filter(a => a.id !== sourceAccountId);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getAvailableSpace = (account: SerializedAccount) => {
    return account.storageLimit - account.storageUsage;
  };

  const handleMove = async () => {
    if (!file || !selectedAccountId) return;

    setIsMoving(true);
    setStatus('moving');
    setProgress(0);
    setError('');

    try {
      // Simulate progress for download phase
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 45) return prev;
          return prev + 5;
        });
      }, 100);

      // Call API to move file
      const response = await fetch('/api/files/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileId: file.id,
          targetAccountId: selectedAccountId,
        }),
      });

      clearInterval(progressInterval);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to move file');
      }

      setProgress(100);
      setStatus('success');

      setTimeout(() => {
        onMoveComplete();
        onOpenChange(false);
        resetState();
      }, 1500);

    } catch (err) {
      setStatus('error');
      setError((err as Error).message);
    } finally {
      setIsMoving(false);
    }
  };

  const resetState = () => {
    setSelectedAccountId('');
    setProgress(0);
    setStatus('idle');
    setError('');
  };

  const handleClose = () => {
    if (!isMoving) {
      onOpenChange(false);
      resetState();
    }
  };

  if (!file) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Move File</DialogTitle>
          <DialogDescription>
            Move this file to another connected Google Drive account
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 mt-4">
          {/* File Info */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 shrink-0">
              <HardDrive className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{file.name}</p>
              <p className="text-sm text-muted-foreground">
                {file.isFolder ? 'Folder' : formatBytes(file.size || 0)}
              </p>
            </div>
          </div>

          {status === 'idle' && (
            <>
              {/* Target Account Selection */}
              <div className="space-y-3">
                <label className="text-sm font-medium">Move to Account</label>
                <div className="space-y-2">
                  {targetAccounts.map((account) => {
                    const availableSpace = getAvailableSpace(account);
                    const canFit = !file.size || availableSpace >= file.size;
                    const isSelected = selectedAccountId === account.id;

                    return (
                      <div
                        key={account.id}
                        onClick={() => canFit && setSelectedAccountId(account.id)}
                        className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-primary bg-primary/5'
                            : canFit
                            ? 'border-border/50 hover:border-primary/30'
                            : 'border-border/30 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        <Avatar className="h-10 w-10">
                          <AvatarImage src={account.picture || ''} />
                          <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-white">
                            {account.email[0].toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {account.name || account.email.split('@')[0]}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatBytes(availableSpace)} available
                          </p>
                        </div>
                        {!canFit && (
                          <span className="text-xs text-destructive">Not enough space</span>
                        )}
                        {isSelected && (
                          <CheckCircle className="h-5 w-5 text-primary" />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Warning */}
              <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <p className="text-sm">
                  The file will be copied to the target account and then deleted from the source account.
                </p>
              </div>
            </>
          )}

          {/* Progress */}
          {status === 'moving' && (
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="font-medium">Moving file...</span>
              </div>
              <Progress value={progress} className="h-2" />
              <p className="text-center text-sm text-muted-foreground">
                {progress < 50 ? 'Downloading from source...' : 'Uploading to target...'}
              </p>
            </div>
          )}

          {/* Success */}
          {status === 'success' && (
            <div className="flex flex-col items-center justify-center py-6 gap-3">
              <CheckCircle className="h-12 w-12 text-green-500" />
              <p className="font-medium text-lg">File moved successfully!</p>
            </div>
          )}

          {/* Error */}
          {status === 'error' && (
            <div className="flex flex-col items-center justify-center py-6 gap-3">
              <AlertCircle className="h-12 w-12 text-destructive" />
              <p className="font-medium text-lg">Failed to move file</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          )}

          {/* Actions */}
          {status === 'idle' && (
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button
                onClick={handleMove}
                disabled={!selectedAccountId || isMoving}
                className="gap-2"
              >
                <ArrowRight className="h-4 w-4" />
                Move File
              </Button>
            </div>
          )}

          {status === 'error' && (
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={handleClose}>
                Close
              </Button>
              <Button onClick={handleMove}>
                Try Again
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}