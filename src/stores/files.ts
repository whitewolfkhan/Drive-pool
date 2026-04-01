import { create } from 'zustand';
import type { SerializedFile } from '@/types';

export type FileTypeFilter = 'all' | 'folder' | 'image' | 'video' | 'audio' | 'document' | 'pdf' | 'spreadsheet' | 'other';

interface FilesState {
  files: SerializedFile[];
  currentFolderId: string | null;
  currentFolderName: string;
  folderPath: { id: string | null; name: string }[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  sortBy: 'name' | 'modifiedTime' | 'size';
  sortOrder: 'asc' | 'desc';
  filterAccount: string | null;
  fileTypeFilter: FileTypeFilter;
  selectedFiles: string[];
  viewMode: 'list' | 'grid';

  setFiles: (files: SerializedFile[]) => void;
  addFile: (file: SerializedFile) => void;
  removeFile: (id: string) => void;
  updateFile: (id: string, updates: Partial<SerializedFile>) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSearchQuery: (query: string) => void;
  setSortBy: (sortBy: 'name' | 'modifiedTime' | 'size') => void;
  setSortOrder: (order: 'asc' | 'desc') => void;
  toggleSort: (field: 'name' | 'modifiedTime' | 'size') => void;
  selectFile: (id: string) => void;
  deselectFile: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  setViewMode: (mode: 'list' | 'grid') => void;
  setCurrentFolder: (folderId: string | null, folderName?: string) => void;
  navigateToFolder: (folderId: string | null, folderName: string) => void;
  navigateBack: () => void;
  resetFolderNavigation: () => void;
  setFileTypeFilter: (filter: FileTypeFilter) => void;
}

export const useFilesStore = create<FilesState>((set) => ({
  files: [],
  currentFolderId: null,
  currentFolderName: 'All Files',
  folderPath: [],
  isLoading: false,
  error: null,
  searchQuery: '',
  sortBy: 'modifiedTime',
  sortOrder: 'desc',
  filterAccount: null,
  fileTypeFilter: 'all',
  selectedFiles: [],
  viewMode: 'list',

  setFiles: (files) => set({ files }),
  addFile: (file) => set((state) => ({ files: [...state.files, file] })),
  removeFile: (id) => set((state) => ({
    files: state.files.filter((f) => f.id !== id),
    selectedFiles: state.selectedFiles.filter((fid) => fid !== id),
  })),
  updateFile: (id, updates) => set((state) => ({
    files: state.files.map((f) => f.id === id ? { ...f, ...updates } : f),
  })),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  setSortBy: (sortBy) => set({ sortBy }),
  setSortOrder: (sortOrder) => set({ sortOrder }),

  toggleSort: (field) => set((state) => ({
    sortBy: field,
    sortOrder: state.sortBy === field && state.sortOrder === 'asc' ? 'desc' : 'asc',
  })),

  selectFile: (id) => set((state) => ({
    selectedFiles: [...new Set([...state.selectedFiles, id])],
  })),

  deselectFile: (id) => set((state) => ({
    selectedFiles: state.selectedFiles.filter((fid) => fid !== id),
  })),

  selectAll: () => set((state) => ({
    selectedFiles: state.files.map((f) => f.id),
  })),

  clearSelection: () => set({ selectedFiles: [] }),
  setViewMode: (viewMode) => set({ viewMode }),

  setCurrentFolder: (folderId, folderName = 'All Files') => set({
    currentFolderId: folderId,
    currentFolderName: folderName,
  }),

  navigateToFolder: (folderId, folderName) => set((state) => ({
    currentFolderId: folderId,
    currentFolderName: folderName,
    folderPath: [...state.folderPath, { id: folderId, name: folderName }],
    selectedFiles: [],
  })),

  navigateBack: () => set((state) => {
    const newPath = [...state.folderPath];
    newPath.pop();
    const lastFolder = newPath[newPath.length - 1];
    return {
      folderPath: newPath,
      currentFolderId: lastFolder?.id || null,
      currentFolderName: lastFolder?.name || 'All Files',
      selectedFiles: [],
    };
  }),

  resetFolderNavigation: () => set({
    currentFolderId: null,
    currentFolderName: 'All Files',
    folderPath: [],
    selectedFiles: [],
  }),

  setFileTypeFilter: (fileTypeFilter) => set({ fileTypeFilter, selectedFiles: [] }),
}));
