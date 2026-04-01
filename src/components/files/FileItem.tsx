'use client';

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  File,
  Folder,
  Image,
  FileText,
  FileVideo,
  FileAudio,
  FileSpreadsheet,
  MoreVertical,
  ExternalLink,
  Pencil,
  Trash2,
  RotateCcw,
  ChevronRight,
  ArrowRightLeft,
} from 'lucide-react';
import type { SerializedFile } from '@/types';

interface FileItemProps {
  file: SerializedFile;
  viewMode: 'list' | 'grid';
  isSelected: boolean;
  onSelect: (selected: boolean) => void;
  onOpen: () => void;
  onRename: () => void;
  onDelete: () => void;
  onRestore?: () => void;
  onMove?: () => void;
  showMoveOption?: boolean;
}

const getFileIcon = (mimeType: string) => {
  if (mimeType === 'application/vnd.google-apps.folder') {
    return { icon: Folder, color: 'text-amber-500', bg: 'bg-gradient-to-br from-amber-500/20 to-amber-500/10' };
  }
  if (mimeType.startsWith('image/')) {
    return { icon: Image, color: 'text-green-500', bg: 'bg-gradient-to-br from-green-500/20 to-green-500/10' };
  }
  if (mimeType.startsWith('video/')) {
    return { icon: FileVideo, color: 'text-purple-500', bg: 'bg-gradient-to-br from-purple-500/20 to-purple-500/10' };
  }
  if (mimeType.startsWith('audio/')) {
    return { icon: FileAudio, color: 'text-pink-500', bg: 'bg-gradient-to-br from-pink-500/20 to-pink-500/10' };
  }
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) {
    return { icon: FileSpreadsheet, color: 'text-emerald-500', bg: 'bg-gradient-to-br from-emerald-500/20 to-emerald-500/10' };
  }
  if (mimeType.includes('pdf') || mimeType.includes('document') || mimeType.includes('word')) {
    return { icon: FileText, color: 'text-blue-500', bg: 'bg-gradient-to-br from-blue-500/20 to-blue-500/10' };
  }
  return { icon: File, color: 'text-gray-500', bg: 'bg-gradient-to-br from-gray-500/20 to-gray-500/10' };
};

const formatBytes = (bytes: number | null) => {
  if (!bytes) return '--';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

const formatDate = (date: string | null) => {
  if (!date) return '--';
  const d = new Date(date);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
};

export function FileItem({
  file,
  viewMode,
  isSelected,
  onSelect,
  onOpen,
  onRename,
  onDelete,
  onRestore,
  onMove,
  showMoveOption = false,
}: FileItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { icon: Icon, color, bg } = getFileIcon(file.mimeType);

  const ActionsMenu = () => (
    <DropdownMenuContent align="end" className="w-52 rounded-xl">
      {file.isFolder && (
        <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onOpen(); }} className="rounded-lg gap-2.5">
          <ChevronRight className="h-4 w-4" />
          Open Folder
        </DropdownMenuItem>
      )}
      {file.webViewLink && !file.isFolder && (
        <DropdownMenuItem
          onClick={(e) => {
            e.stopPropagation();
            if (file.webViewLink) window.open(file.webViewLink, '_blank');
          }}
          className="rounded-lg gap-2.5"
        >
          <ExternalLink className="h-4 w-4" />
          Open in Drive
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      {showMoveOption && onMove && !file.isFolder && (
        <DropdownMenuItem
          onClick={(e) => { e.stopPropagation(); onMove(); }}
          className="rounded-lg gap-2.5"
        >
          <ArrowRightLeft className="h-4 w-4" />
          Move to Another Drive
        </DropdownMenuItem>
      )}
      <DropdownMenuItem
        onClick={(e) => { e.stopPropagation(); onRename(); }}
        className="rounded-lg gap-2.5"
      >
        <Pencil className="h-4 w-4" />
        Rename
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      {file.trashed ? (
        <DropdownMenuItem
          onClick={(e) => { e.stopPropagation(); onRestore?.(); }}
          className="rounded-lg gap-2.5"
        >
          <RotateCcw className="h-4 w-4" />
          Restore
        </DropdownMenuItem>
      ) : (
        <DropdownMenuItem
          className="text-destructive focus:text-destructive rounded-lg gap-2.5"
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
        >
          <Trash2 className="h-4 w-4" />
          Delete
        </DropdownMenuItem>
      )}
    </DropdownMenuContent>
  );

  if (viewMode === 'grid') {
    return (
      <Card
        className={`file-card cursor-pointer border-border/50 ${
          isSelected 
            ? 'border-primary/50 ring-2 ring-primary/20 bg-primary/5' 
            : 'hover:border-primary/30'
        }`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onOpen}
      >
        <CardContent className="p-4">
          {/* Top Row */}
          <div className="flex items-start justify-between mb-4">
            <Checkbox
              checked={isSelected}
              onCheckedChange={(checked) => onSelect(!!checked)}
              onClick={(e) => e.stopPropagation()}
              className={`transition-all duration-200 data-[state=checked]:bg-primary data-[state=checked]:border-primary ${
                isHovered || isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
              }`}
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-xl hover:bg-muted transition-all"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <ActionsMenu />
            </DropdownMenu>
          </div>

          {/* Icon */}
          <div className="flex justify-center mb-5">
            <div className={`flex h-16 w-16 items-center justify-center rounded-2xl ${bg}`}>
              <Icon className={`h-8 w-8 ${color}`} />
            </div>
          </div>

          {/* File Info */}
          <div className="text-center">
            <p className="font-medium text-sm truncate mb-1.5" title={file.name}>
              {file.name}
            </p>
            <p className="text-xs text-muted-foreground">
              {file.isFolder ? 'Folder' : formatBytes(file.size)}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // List View
  return (
    <div
      className={`flex items-center gap-4 px-5 py-3.5 rounded-xl cursor-pointer transition-all duration-150 border border-transparent ${
        isSelected 
          ? 'bg-primary/5 border-primary/20' 
          : 'hover:bg-muted/60 hover:border-border/30'
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onOpen}
    >
      {/* Checkbox */}
      <Checkbox
        checked={isSelected}
        onCheckedChange={(checked) => onSelect(!!checked)}
        onClick={(e) => e.stopPropagation()}
        className={`transition-all duration-200 data-[state=checked]:bg-primary data-[state=checked]:border-primary ${
          isHovered || isSelected ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
        }`}
      />

      {/* Icon */}
      <div className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 ${bg}`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>

      {/* File Info */}
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{file.name}</p>
        <p className="text-sm text-muted-foreground truncate">
          {file.accountEmail || 'Unknown account'}
        </p>
      </div>

      {/* Size */}
      <div className="hidden sm:block w-20 text-sm text-muted-foreground text-right shrink-0">
        {file.isFolder ? '--' : formatBytes(file.size)}
      </div>

      {/* Date */}
      <div className="hidden md:block w-28 text-sm text-muted-foreground shrink-0">
        {formatDate(file.modifiedTime)}
      </div>

      {/* Actions */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl hover:bg-muted transition-all shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <ActionsMenu />
      </DropdownMenu>
    </div>
  );
}
