'use client';

import { SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbLink } from '@/components/ui/breadcrumb';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import { 
  Search, Grid, List, RefreshCw, Upload, FolderOpen, ChevronLeft, Home,
  Filter, File, Folder, Image, FileText, FileVideo, FileAudio, FileSpreadsheet,
  FileIcon
} from 'lucide-react';
import type { FileTypeFilter } from '@/stores/files';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  viewMode: 'list' | 'grid';
  onViewModeChange: (mode: 'list' | 'grid') => void;
  onRefresh: () => void;
  onUpload?: () => void;
  isRefreshing?: boolean;
  currentPath?: string;
  folderPath?: { id: string | null; name: string }[];
  onNavigateBack?: () => void;
  onNavigateToFolder?: (folderId: string | null) => void;
  fileCount?: number;
  fileTypeFilter: FileTypeFilter;
  onFileTypeFilterChange: (filter: FileTypeFilter) => void;
}

const fileTypeOptions: { value: FileTypeFilter; label: string; icon: React.ReactNode }[] = [
  { value: 'all', label: 'All Files', icon: <File className="h-4 w-4" /> },
  { value: 'folder', label: 'Folders', icon: <Folder className="h-4 w-4" /> },
  { value: 'image', label: 'Images', icon: <Image className="h-4 w-4" /> },
  { value: 'video', label: 'Videos', icon: <FileVideo className="h-4 w-4" /> },
  { value: 'audio', label: 'Audio', icon: <FileAudio className="h-4 w-4" /> },
  { value: 'document', label: 'Documents', icon: <FileText className="h-4 w-4" /> },
  { value: 'pdf', label: 'PDFs', icon: <FileText className="h-4 w-4" /> },
  { value: 'spreadsheet', label: 'Spreadsheets', icon: <FileSpreadsheet className="h-4 w-4" /> },
  { value: 'other', label: 'Other', icon: <FileIcon className="h-4 w-4" /> },
];

export function Header({
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  onRefresh,
  onUpload,
  isRefreshing = false,
  currentPath = 'All Files',
  folderPath = [],
  onNavigateBack,
  onNavigateToFolder,
  fileCount = 0,
  fileTypeFilter,
  onFileTypeFilterChange,
}: HeaderProps) {
  const currentFilter = fileTypeOptions.find(f => f.value === fileTypeFilter);

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 bg-background/80 backdrop-blur-xl px-4 md:px-6 overflow-hidden">
      {/* Left Section */}
      <div className="flex items-center gap-2 shrink-0 min-w-0 max-w-[45%]">
        <SidebarTrigger className="h-9 w-9 rounded-xl hover:bg-muted transition-colors shrink-0" />
        
        <div className="w-px h-6 bg-border shrink-0" />
        
        <div className="flex items-center gap-2 min-w-0 overflow-hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 shrink-0">
            <FolderOpen className="h-4 w-4 text-primary" />
          </div>
          
          {/* Breadcrumb Navigation */}
          <Breadcrumb className="min-w-0 overflow-hidden">
            <BreadcrumbList className="flex flex-nowrap items-center gap-1 overflow-hidden">
              {/* Back Button */}
              {folderPath.length > 0 && onNavigateBack && (
                <BreadcrumbItem className="shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onNavigateBack}
                    className="h-7 px-2 gap-1 rounded-lg"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden sm:inline">Back</span>
                  </Button>
                </BreadcrumbItem>
              )}
              
              {/* Root */}
              <BreadcrumbItem className="shrink-0">
                {folderPath.length === 0 ? (
                  <BreadcrumbPage className="text-sm font-semibold whitespace-nowrap">
                    {currentPath}
                  </BreadcrumbPage>
                ) : onNavigateToFolder ? (
                  <BreadcrumbLink 
                    onClick={() => onNavigateToFolder(null)}
                    className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                  >
                    <Home className="h-4 w-4" />
                  </BreadcrumbLink>
                ) : null}
              </BreadcrumbItem>
              
              {/* Folder Path */}
              {folderPath.map((folder, index) => (
                <div key={folder.id || 'root'} className="flex items-center gap-1 min-w-0">
                  <BreadcrumbSeparator className="shrink-0" />
                  <BreadcrumbItem className="min-w-0">
                    {index === folderPath.length - 1 ? (
                      <BreadcrumbPage className="text-sm font-semibold truncate max-w-[120px]">
                        {folder.name}
                      </BreadcrumbPage>
                    ) : onNavigateToFolder ? (
                      <BreadcrumbLink 
                        onClick={() => onNavigateToFolder(folder.id)}
                        className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-primary transition-colors truncate max-w-[80px]"
                      >
                        {folder.name}
                      </BreadcrumbLink>
                    ) : null}
                  </BreadcrumbItem>
                </div>
              ))}
            </BreadcrumbList>
          </Breadcrumb>
        </div>
        
        {fileCount > 0 && (
          <Badge 
            variant="secondary" 
            className="rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted/60 shrink-0 hidden md:flex"
          >
            {fileCount}
          </Badge>
        )}
      </div>

      {/* Center - Search */}
      <div className="flex-1 min-w-0 max-w-xl mx-auto">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
          <Input
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 h-9 bg-muted/40 border-0 focus-visible:ring-2 focus-visible:ring-primary/30 rounded-xl placeholder:text-muted-foreground/60"
          />
        </div>
      </div>

      {/* Right - Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* File Type Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button 
              variant="outline" 
              size="sm"
              className="gap-2 rounded-xl hidden sm:flex"
            >
              <Filter className="h-4 w-4" />
              <span className="hidden md:inline">{currentFilter?.label}</span>
              {fileTypeFilter !== 'all' && (
                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                  1
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 rounded-xl">
            <DropdownMenuLabel>Filter by Type</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {fileTypeOptions.map((option) => (
              <DropdownMenuItem
                key={option.value}
                onClick={() => onFileTypeFilterChange(option.value)}
                className={`gap-2.5 rounded-lg ${fileTypeFilter === option.value ? 'bg-primary/10 text-primary' : ''}`}
              >
                {option.icon}
                {option.label}
                {fileTypeFilter === option.value && (
                  <span className="ml-auto text-xs">✓</span>
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {onUpload && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onUpload}
            className="gap-2 rounded-xl shadow-sm hover:shadow-md hover:bg-primary/5 transition-all hidden sm:flex"
          >
            <Upload className="h-4 w-4" />
            <span className="hidden md:inline">Upload</span>
          </Button>
        )}
        
        <div className="w-px h-6 bg-border hidden sm:block" />
        
        <Button
          variant="ghost"
          size="icon"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="h-9 w-9 rounded-xl hover:bg-muted transition-colors"
          title="Refresh"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        </Button>
        
        <div className="flex items-center rounded-xl border border-border/50 p-1 bg-muted/30">
          <Button
            variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => onViewModeChange('grid')}
            className="h-8 w-8 rounded-lg"
            title="Grid view"
          >
            <Grid className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => onViewModeChange('list')}
            className="h-8 w-8 rounded-lg"
            title="List view"
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
