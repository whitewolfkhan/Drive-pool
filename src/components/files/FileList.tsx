'use client';

import { useMemo } from 'react';
import { FileItem } from './FileItem';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ArrowUpDown, ChevronDown, FileX } from 'lucide-react';
import type { SerializedFile } from '@/types';

interface FileListProps {
  files?: SerializedFile[];
  viewMode: 'list' | 'grid';
  sortBy: 'name' | 'modifiedTime' | 'size';
  sortOrder: 'asc' | 'desc';
  selectedFiles: string[];
  onSort: (field: 'name' | 'modifiedTime' | 'size') => void;
  onSelectFile: (id: string, selected: boolean) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onOpenFile: (file: SerializedFile) => void;
  onRenameFile: (file: SerializedFile) => void;
  onDeleteFile: (file: SerializedFile) => void;
  onRestoreFile?: (file: SerializedFile) => void;
  onMoveFile?: (file: SerializedFile) => void;
  showMoveOption?: boolean;
  isLoading?: boolean;
}

export function FileList({
  files = [],
  viewMode,
  sortBy,
  sortOrder,
  selectedFiles,
  onSort,
  onSelectFile,
  onSelectAll,
  onClearSelection,
  onOpenFile,
  onRenameFile,
  onDeleteFile,
  onRestoreFile,
  onMoveFile,
  showMoveOption = false,
  isLoading = false,
}: FileListProps) {
  const allSelected = files.length > 0 && selectedFiles.length === files.length;
  const someSelected = selectedFiles.length > 0;

  const sortedFiles = useMemo(() => {
    const sorted = [...files];
    sorted.sort((a, b) => {
      // Folders first
      if (a.isFolder && !b.isFolder) return -1;
      if (!a.isFolder && b.isFolder) return 1;

      let comparison = 0;
      switch (sortBy) {
        case 'name':
          comparison = a.name.localeCompare(b.name);
          break;
        case 'modifiedTime':
          comparison =
            new Date(a.modifiedTime || 0).getTime() -
            new Date(b.modifiedTime || 0).getTime();
          break;
        case 'size':
          comparison = (a.size || 0) - (b.size || 0);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
    return sorted;
  }, [files, sortBy, sortOrder]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="relative">
          <div className="h-14 w-14 rounded-full border-4 border-muted border-t-primary animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-8 w-8 rounded-full bg-background" />
          </div>
        </div>
        <p className="mt-6 text-sm text-muted-foreground animate-pulse">Loading files...</p>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <div className="relative mb-6">
          <div className="absolute inset-0 bg-muted blur-2xl rounded-full scale-150" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-muted border border-border/50">
            <FileX className="h-12 w-12 text-muted-foreground/50" />
          </div>
        </div>
        <h3 className="text-xl font-semibold mb-2">No files found</h3>
        <p className="text-muted-foreground text-center max-w-md mb-8 leading-relaxed">
          Connect a Google Drive account and sync to see your files here, or try a different search term.
        </p>
        {someSelected && (
          <Button variant="outline" onClick={onClearSelection} className="rounded-xl">
            Clear Selection
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 px-4 py-3.5 bg-muted/40 rounded-2xl border border-border/30">
        <div className="flex items-center gap-3">
          <Checkbox
            checked={allSelected}
            onCheckedChange={(checked) =>
              checked ? onSelectAll() : onClearSelection()
            }
            className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
          />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2.5 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                <ArrowUpDown className="h-4 w-4" />
                <span className="hidden sm:inline font-medium">Sort</span>
                <ChevronDown className="h-3.5 w-3.5 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 rounded-xl">
              <DropdownMenuItem
                onClick={() => onSort('name')}
                className="justify-between rounded-lg"
              >
                <span>Name</span>
                {sortBy === 'name' && (
                  <span className="text-xs text-muted-foreground font-medium">
                    {sortOrder === 'asc' ? 'A-Z' : 'Z-A'}
                  </span>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onSort('modifiedTime')}
                className="justify-between rounded-lg"
              >
                <span>Modified</span>
                {sortBy === 'modifiedTime' && (
                  <span className="text-xs text-muted-foreground font-medium">
                    {sortOrder === 'asc' ? 'Oldest' : 'Newest'}
                  </span>
                )}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onSort('size')}
                className="justify-between rounded-lg"
              >
                <span>Size</span>
                {sortBy === 'size' && (
                  <span className="text-xs text-muted-foreground font-medium">
                    {sortOrder === 'asc' ? 'Smallest' : 'Largest'}
                  </span>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* File Count & Selection Info */}
        <div className="flex-1 flex items-center justify-end gap-2">
          {someSelected ? (
            <div className="flex items-center gap-3">
              <span className="text-sm">
                <span className="font-semibold text-primary">{selectedFiles.length}</span>
                <span className="text-muted-foreground"> selected</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClearSelection}
                className="h-8 rounded-xl"
              >
                Clear
              </Button>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{files.length}</span>
              {' '}file{files.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
      </div>

      {/* File Grid/List */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {sortedFiles.map((file) => (
            <FileItem
              key={file.id}
              file={file}
              viewMode="grid"
              isSelected={selectedFiles.includes(file.id)}
              onSelect={(selected) => onSelectFile(file.id, selected)}
              onOpen={() => onOpenFile(file)}
              onRename={() => onRenameFile(file)}
              onDelete={() => onDeleteFile(file)}
              onRestore={onRestoreFile ? () => onRestoreFile(file) : undefined}
              onMove={onMoveFile ? () => onMoveFile(file) : undefined}
              showMoveOption={showMoveOption}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {/* List Header */}
          <div className="hidden sm:grid grid-cols-[1fr_100px_140px_56px] gap-4 px-5 py-2.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30 rounded-xl">
            <span>Name</span>
            <span className="text-right">Size</span>
            <span>Modified</span>
            <span></span>
          </div>

          {/* File Items */}
          <div className="space-y-1">
            {sortedFiles.map((file) => (
              <FileItem
                key={file.id}
                file={file}
                viewMode="list"
                isSelected={selectedFiles.includes(file.id)}
                onSelect={(selected) => onSelectFile(file.id, selected)}
                onOpen={() => onOpenFile(file)}
                onRename={() => onRenameFile(file)}
                onDelete={() => onDeleteFile(file)}
                onRestore={onRestoreFile ? () => onRestoreFile(file) : undefined}
                onMove={onMoveFile ? () => onMoveFile(file) : undefined}
                showMoveOption={showMoveOption}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
