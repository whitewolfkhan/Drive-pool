'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, RotateCcw, Clock, User, Loader2, FileText } from 'lucide-react';
import type { SerializedFile } from '@/types';

interface FileVersion {
  id: string;
  modifiedTime: string | null;
  size?: number;
  modifiedBy?: string;
  originalFilename?: string;
}

interface FileVersionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  file: SerializedFile | null;
  onRestore: () => void;
}

export function FileVersionsDialog({
  open,
  onOpenChange,
  file,
  onRestore,
}: FileVersionsDialogProps) {
  const [versions, setVersions] = useState<FileVersion[]>([]);
  const [isGoogleDoc, setIsGoogleDoc] = useState(false);
  const [loading, setLoading] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  useEffect(() => {
    if (open && file) {
      fetchVersions();
    }
  }, [open, file]);

  const fetchVersions = async () => {
    if (!file) return;
    setLoading(true);

    try {
      const response = await fetch(`/api/files/${file.id}/versions`);
      const data = await response.json();
      setVersions(data.versions || []);
      setIsGoogleDoc(data.isGoogleDoc);
    } catch (error) {
      console.error('Failed to fetch versions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (revisionId: string) => {
    if (!file) return;
    setRestoringId(revisionId);

    try {
      const response = await fetch(`/api/files/${file.id}/versions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revisionId }),
      });

      if (response.ok) {
        onRestore();
        onOpenChange(false);
      }
    } catch (error) {
      console.error('Failed to restore version:', error);
    } finally {
      setRestoringId(null);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return '--';
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return '--';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!file) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <History className="h-5 w-5" />
            File Version History
          </DialogTitle>
          <DialogDescription className="truncate">
            {file.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {isGoogleDoc && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <FileText className="h-4 w-4" />
              <span className="text-sm">Google Docs file - versions are auto-saved</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : versions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <History className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No version history available</p>
            </div>
          ) : (
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-2">
                {versions.map((version, index) => (
                  <div
                    key={version.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border transition-colors ${
                      index === 0
                        ? 'bg-primary/5 border-primary/20'
                        : 'bg-muted/30 border-border/50 hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          {formatDate(version.modifiedTime)}
                        </span>
                        {index === 0 && (
                          <Badge variant="secondary" className="text-xs">
                            Current
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        {version.modifiedBy && (
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span>{version.modifiedBy}</span>
                          </div>
                        )}
                        {version.size !== undefined && (
                          <span>{formatBytes(version.size)}</span>
                        )}
                      </div>
                    </div>

                    {index !== 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRestore(version.id)}
                        disabled={restoringId !== null}
                        className="shrink-0 rounded-lg"
                      >
                        {restoringId === version.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <RotateCcw className="h-4 w-4 mr-2" />
                            Restore
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}