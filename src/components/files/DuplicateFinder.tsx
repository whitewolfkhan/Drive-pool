'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertTriangle, Trash2, ChevronDown, ChevronRight, Copy, Loader2 } from 'lucide-react';

interface DuplicateGroup {
  key: string;
  name: string;
  size: number;
  count: number;
  wastedSpace: number;
  files: {
    id: string;
    googleFileId: string;
    name: string;
    size: number;
    mimeType: string;
    modifiedTime: string | null;
    account: {
      id: string;
      email: string;
      name?: string;
    };
  }[];
}

interface DuplicateFinderProps {
  onRefresh: () => void;
}

export function DuplicateFinder({ onRefresh }: DuplicateFinderProps) {
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([]);
  const [summary, setSummary] = useState({ totalDuplicates: 0, totalDuplicateFiles: 0, totalWastedSpace: 0 });
  const [loading, setLoading] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchDuplicates();
  }, []);

  const fetchDuplicates = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/files/duplicates');
      const data = await response.json();
      setDuplicates(data.duplicates);
      setSummary(data.summary);
    } catch (error) {
      console.error('Failed to fetch duplicates:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (date: string | null) => {
    if (!date) return '--';
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const toggleGroup = (key: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(key)) {
      newExpanded.delete(key);
    } else {
      newExpanded.add(key);
    }
    setExpandedGroups(newExpanded);
  };

  const toggleFile = (fileId: string) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(fileId)) {
      newSelected.delete(fileId);
    } else {
      newSelected.add(fileId);
    }
    setSelectedFiles(newSelected);
  };

  const selectAllButFirst = (group: DuplicateGroup) => {
    const filesToSelect = group.files.slice(1).map(f => f.id);
    const newSelected = new Set(selectedFiles);
    filesToSelect.forEach(id => newSelected.add(id));
    setSelectedFiles(newSelected);
  };

  const handleDeleteSelected = async () => {
    if (selectedFiles.size === 0) return;

    setDeleting(true);
    try {
      const response = await fetch('/api/files/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete',
          fileIds: Array.from(selectedFiles),
        }),
      });

      const data = await response.json();
      const successCount = data.results.filter((r: { success: boolean }) => r.success).length;

      setSelectedFiles(new Set());
      await fetchDuplicates();
      onRefresh();
    } catch (error) {
      console.error('Failed to delete files:', error);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-10 w-10 rounded-full border-4 border-muted border-t-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Duplicate File Finder</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Find and manage duplicate files across all your accounts
          </p>
        </div>
        <Button variant="outline" onClick={fetchDuplicates} className="rounded-xl">
          Scan Again
        </Button>
      </div>

      {/* Summary Card */}
      <Card className="rounded-2xl bg-gradient-to-r from-amber-500/5 to-orange-500/5 border-amber-500/20">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10">
              <Copy className="h-6 w-6 text-amber-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Found {summary.totalDuplicateFiles} duplicate files in {summary.totalDuplicates} groups</p>
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
                {formatBytes(summary.totalWastedSpace)} wasted space
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Files Actions */}
      {selectedFiles.size > 0 && (
        <div className="flex items-center gap-4 p-4 rounded-xl bg-muted/50">
          <span className="text-sm">
            <span className="font-semibold text-primary">{selectedFiles.size}</span> files selected
          </span>
          <Button variant="outline" onClick={() => setSelectedFiles(new Set())} className="rounded-xl">
            Clear
          </Button>
          <Button
            variant="destructive"
            onClick={handleDeleteSelected}
            disabled={deleting}
            className="rounded-xl gap-2"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
            Delete Selected
          </Button>
        </div>
      )}

      {/* Duplicate Groups */}
      <div className="space-y-3">
        {duplicates.length === 0 ? (
          <Card className="rounded-2xl">
            <CardContent className="p-8 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500/10 mx-auto mb-4">
                <Copy className="h-8 w-8 text-green-500" />
              </div>
              <h3 className="text-lg font-semibold mb-2">No Duplicates Found</h3>
              <p className="text-muted-foreground">
                Great! All your files are unique across accounts.
              </p>
            </CardContent>
          </Card>
        ) : (
          duplicates.map((group) => (
            <Card key={group.key} className="rounded-2xl overflow-hidden">
              <div
                className="flex items-center gap-4 p-4 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => toggleGroup(group.key)}
              >
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                  {expandedGroups.has(group.key) ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{group.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {group.count} copies • {formatBytes(group.size)} each
                  </p>
                </div>
                <Badge variant="destructive" className="shrink-0">
                  {formatBytes(group.wastedSpace)} wasted
                </Badge>
              </div>

              {expandedGroups.has(group.key) && (
                <div className="border-t">
                  <div className="flex items-center justify-between px-4 py-2 bg-muted/30">
                    <span className="text-xs text-muted-foreground">
                      {group.files.length} copies found
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => selectAllButFirst(group)}
                      className="text-xs h-7"
                    >
                      Select all but first
                    </Button>
                  </div>
                  <div className="divide-y">
                    {group.files.map((file, index) => (
                      <div
                        key={file.id}
                        className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30 transition-colors"
                      >
                        <Checkbox
                          checked={selectedFiles.has(file.id)}
                          onCheckedChange={() => toggleFile(file.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium truncate">{file.name}</p>
                            {index === 0 && (
                              <Badge variant="outline" className="text-xs">
                                Original
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {file.account.email} • {formatDate(file.modifiedTime)}
                          </p>
                        </div>
                        <span className="text-sm text-muted-foreground shrink-0">
                          {formatBytes(file.size)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  );
}