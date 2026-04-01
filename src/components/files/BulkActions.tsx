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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Trash2, ArrowRightLeft, Download, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import type { SerializedAccount, SerializedFile } from '@/types';

interface BulkActionsProps {
  selectedFiles: SerializedFile[];
  accounts: SerializedAccount[];
  currentAccountId: string | null;
  onClearSelection: () => void;
  onComplete: () => void;
}

export function BulkActions({
  selectedFiles,
  accounts,
  currentAccountId,
  onClearSelection,
  onComplete,
}: BulkActionsProps) {
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showDownloadDialog, setShowDownloadDialog] = useState(false);
  const [targetAccountId, setTargetAccountId] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{ success: number; failed: number } | null>(null);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const totalSize = selectedFiles.reduce((sum, f) => sum + (f.size || 0), 0);
  const targetAccounts = accounts.filter(a => a.id !== currentAccountId);

  const handleDelete = async () => {
    setIsProcessing(true);
    setProgress(0);
    setResults(null);

    try {
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/files/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          fileIds: selectedFiles.map(f => f.id),
        }),
      });

      clearInterval(progressInterval);
      const data = await response.json();

      setProgress(100);
      setResults({
        success: data.results.filter((r: { success: boolean }) => r.success).length,
        failed: data.results.filter((r: { success: boolean }) => !r.success).length,
      });

      setTimeout(() => {
        setShowDeleteDialog(false);
        onClearSelection();
        onComplete();
        resetState();
      }, 2000);
    } catch (error) {
      console.error('Bulk delete error:', error);
      setResults({ success: 0, failed: selectedFiles.length });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMove = async () => {
    if (!targetAccountId) return;

    setIsProcessing(true);
    setProgress(0);
    setResults(null);

    try {
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 5, 90));
      }, 200);

      const response = await fetch('/api/files/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'move',
          fileIds: selectedFiles.map(f => f.id),
          targetAccountId,
        }),
      });

      clearInterval(progressInterval);
      const data = await response.json();

      setProgress(100);
      setResults({
        success: data.results.filter((r: { success: boolean }) => r.success).length,
        failed: data.results.filter((r: { success: boolean }) => !r.success).length,
      });

      setTimeout(() => {
        setShowMoveDialog(false);
        onClearSelection();
        onComplete();
        resetState();
      }, 2000);
    } catch (error) {
      console.error('Bulk move error:', error);
      setResults({ success: 0, failed: selectedFiles.length });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownload = async () => {
    setIsProcessing(true);
    setProgress(0);
    setResults(null);

    try {
      const response = await fetch('/api/files/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'download',
          fileIds: selectedFiles.map(f => f.id),
        }),
      });

      const data = await response.json();

      // Open download links
      if (data.downloadUrls) {
        data.downloadUrls.forEach((item: { url: string }) => {
          window.open(item.url, '_blank');
        });
      }

      setResults({
        success: data.results.filter((r: { success: boolean }) => r.success).length,
        failed: data.results.filter((r: { success: boolean }) => !r.success).length,
      });

      setProgress(100);

      setTimeout(() => {
        setShowDownloadDialog(false);
        resetState();
      }, 2000);
    } catch (error) {
      console.error('Bulk download error:', error);
      setResults({ success: 0, failed: selectedFiles.length });
    } finally {
      setIsProcessing(false);
    }
  };

  const resetState = () => {
    setProgress(0);
    setResults(null);
    setTargetAccountId('');
  };

  return (
    <>
      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowDownloadDialog(true)}
          className="rounded-xl gap-2"
        >
          <Download className="h-4 w-4" />
          Download
        </Button>

        {targetAccounts.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowMoveDialog(true)}
            className="rounded-xl gap-2"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Move
          </Button>
        )}

        <Button
          variant="destructive"
          size="sm"
          onClick={() => setShowDeleteDialog(true)}
          className="rounded-xl gap-2"
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
      </div>

      {/* Delete Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl">Delete Files</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedFiles.length} files?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-destructive/10 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <p className="text-sm">This action cannot be undone.</p>
            </div>

            <div className="p-3 rounded-xl bg-muted/50">
              <p className="text-sm">
                <span className="font-semibold">{selectedFiles.length}</span> files
              </p>
              <p className="text-xs text-muted-foreground">
                Total size: {formatBytes(totalSize)}
              </p>
            </div>

            {isProcessing && (
              <div className="space-y-2">
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-center text-muted-foreground">
                  Processing... {progress}%
                </p>
              </div>
            )}

            {results && (
              <div className="flex items-center justify-center gap-4 py-4">
                <div className="text-center">
                  <CheckCircle className="h-6 w-6 text-green-500 mx-auto" />
                  <p className="text-sm font-medium mt-1">{results.success} deleted</p>
                </div>
                {results.failed > 0 && (
                  <div className="text-center">
                    <AlertCircle className="h-6 w-6 text-destructive mx-auto" />
                    <p className="text-sm font-medium mt-1">{results.failed} failed</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => { setShowDeleteDialog(false); resetState(); }}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDelete}
                disabled={isProcessing}
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Delete'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Move Dialog */}
      <Dialog open={showMoveDialog} onOpenChange={setShowMoveDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl">Move Files</DialogTitle>
            <DialogDescription>
              Move {selectedFiles.length} files to another account
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Target Account</label>
              {targetAccounts.map(account => {
                const availableSpace = account.storageLimit - account.storageUsage;
                const canFit = availableSpace >= totalSize;
                const isSelected = targetAccountId === account.id;

                return (
                  <div
                    key={account.id}
                    onClick={() => canFit && setTargetAccountId(account.id)}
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
                      <p className="font-medium truncate">{account.name || account.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(availableSpace)} available
                      </p>
                    </div>
                    {!canFit && (
                      <span className="text-xs text-destructive">Not enough space</span>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-3 rounded-xl bg-muted/50">
              <p className="text-sm">
                <span className="font-semibold">{selectedFiles.length}</span> files
              </p>
              <p className="text-xs text-muted-foreground">
                Total size: {formatBytes(totalSize)}
              </p>
            </div>

            {isProcessing && (
              <div className="space-y-2">
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-center text-muted-foreground">
                  Processing... {progress}%
                </p>
              </div>
            )}

            {results && (
              <div className="flex items-center justify-center gap-4 py-4">
                <div className="text-center">
                  <CheckCircle className="h-6 w-6 text-green-500 mx-auto" />
                  <p className="text-sm font-medium mt-1">{results.success} moved</p>
                </div>
                {results.failed > 0 && (
                  <div className="text-center">
                    <AlertCircle className="h-6 w-6 text-destructive mx-auto" />
                    <p className="text-sm font-medium mt-1">{results.failed} failed</p>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => { setShowMoveDialog(false); resetState(); }}
                disabled={isProcessing}
              >
                Cancel
              </Button>
              <Button
                onClick={handleMove}
                disabled={!targetAccountId || isProcessing}
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Move Files'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Download Dialog */}
      <Dialog open={showDownloadDialog} onOpenChange={setShowDownloadDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl">Download Files</DialogTitle>
            <DialogDescription>
              Download links will open in new tabs
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-4">
            <div className="p-3 rounded-xl bg-muted/50">
              <p className="text-sm">
                <span className="font-semibold">{selectedFiles.length}</span> files selected
              </p>
              <p className="text-xs text-muted-foreground">
                Total size: {formatBytes(totalSize)}
              </p>
            </div>

            {isProcessing && (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            )}

            {results && (
              <div className="text-center py-4">
                <CheckCircle className="h-8 w-8 text-green-500 mx-auto" />
                <p className="text-sm font-medium mt-2">Download links opened</p>
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => { setShowDownloadDialog(false); resetState(); }}>
                Close
              </Button>
              <Button onClick={handleDownload} disabled={isProcessing}>
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Download'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}