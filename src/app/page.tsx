'use client';

import { useState, useEffect, useCallback } from 'react';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/AppSidebar';
import { Header } from '@/components/layout/Header';
import { StorageBar } from '@/components/layout/StorageBar';
import { AccountsList } from '@/components/accounts/AccountsList';
import { FileList } from '@/components/files/FileList';
import { ConnectButton } from '@/components/accounts/ConnectButton';
import { UploadDialog } from '@/components/files/UploadDialog';
import { MoveFileDialog } from '@/components/files/MoveFileDialog';
import { AnalyticsDashboard } from '@/components/dashboard/AnalyticsDashboard';
import { DuplicateFinder } from '@/components/files/DuplicateFinder';
import { BulkActions } from '@/components/files/BulkActions';
import { FileVersionsDialog } from '@/components/files/FileVersionsDialog';
import { useAccountsStore } from '@/stores/accounts';
import { useFilesStore, FileTypeFilter } from '@/stores/files';
import type { SerializedFile } from '@/types';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from "@/components/ui/button";
import { BarChart3, Copy, FolderOpen } from 'lucide-react';

export default function HomePage() {
  const { accounts, setAccounts, getTotalStorage } = useAccountsStore();

  const {
    files, setFiles, removeFile,
    selectedFiles, selectFile, deselectFile, selectAll, clearSelection,
    sortBy, sortOrder, toggleSort,
    viewMode, setViewMode,
    searchQuery, setSearchQuery,
    isLoading, setLoading,
    currentFolderId, folderPath,
    navigateToFolder, navigateBack,
    resetFolderNavigation, setCurrentFolder,
    fileTypeFilter, setFileTypeFilter,
  } = useFilesStore();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);
  const [syncingAccountId, setSyncingAccountId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [showMoveDialog, setShowMoveDialog] = useState(false);
  const [fileToMove, setFileToMove] = useState<SerializedFile | null>(null);
  const [showVersionsDialog, setShowVersionsDialog] = useState(false);
  const [fileForVersions, setFileForVersions] = useState<SerializedFile | null>(null);
  const [activeTab, setActiveTab] = useState('files');

  const totalStorage = getTotalStorage();

  const fetchAccounts = useCallback(async () => {
    try {
      const response = await fetch('/api/accounts');
      const data = await response.json();
      setAccounts(data.accounts || []);
    } catch (error) {
      console.error('Failed to fetch accounts:', error);
      toast.error('Failed to fetch accounts');
    }
  }, [setAccounts]);

  const fetchFiles = useCallback(async (
    accountId?: string | null,
    search?: string,
    folderId?: string | null,
    fileType?: FileTypeFilter
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (accountId) params.set('accountId', accountId);
      if (search) params.set('search', search);
      if (folderId !== undefined) params.set('folderId', folderId || '');
      if (fileType && fileType !== 'all') params.set('fileType', fileType);

      const response = await fetch(`/api/files?${params.toString()}`);
      const data = await response.json();
      setFiles(data.files || []);
    } catch (error) {
      console.error('Failed to fetch files:', error);
      toast.error('Failed to fetch files');
      setFiles([]);
    } finally {
      setLoading(false);
    }
  }, [setFiles, setLoading]);

  const handleSync = useCallback(async (accountId: string) => {
    setSyncingAccountId(accountId);
    try {
      const response = await fetch(`/api/accounts/${accountId}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullSync: true }),
      });
      const data = await response.json();
      if (data.success) {
        toast.success(`Synced ${data.filesProcessed || 0} files`);
        await fetchAccounts();
        await fetchFiles(selectedAccountId, searchQuery, currentFolderId, fileTypeFilter);
      } else {
        throw new Error(data.error);
      }
    } catch (error) {
      console.error('Sync failed:', error);
      toast.error('Failed to sync account');
    } finally {
      setSyncingAccountId(null);
    }
  }, [fetchAccounts, fetchFiles, selectedAccountId, searchQuery, currentFolderId, fileTypeFilter]);

  const handleConnect = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/url');
      const data = await response.json();
      if (data.authUrl) window.location.href = data.authUrl;
    } catch (error) {
      console.error('Failed to get auth URL:', error);
      toast.error('Failed to connect account');
    }
  }, []);

  const handleDeleteFile = useCallback(async (file: SerializedFile) => {
    try {
      const response = await fetch(`/api/files/${file.id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.error || 'Failed to delete file');
        return;
      }
      removeFile(file.id);
      toast.success('File deleted');
    } catch (error) {
      console.error('Failed to delete file:', error);
      toast.error('Failed to delete file');
    }
  }, [removeFile]);

  const handleOpenFile = useCallback((file: SerializedFile) => {
    if (file.isFolder) {
      navigateToFolder(file.googleFileId, file.name);
      fetchFiles(selectedAccountId, '', file.googleFileId, fileTypeFilter);
    } else if (file.webViewLink) {
      window.open(file.webViewLink, '_blank');
    }
  }, [navigateToFolder, fetchFiles, selectedAccountId, fileTypeFilter]);

  const handleRenameFile = useCallback(async (file: SerializedFile) => {
    const newName = prompt('Enter new name:', file.name);
    if (!newName || newName === file.name) return;
    try {
      const response = await fetch(`/api/files/${file.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'rename', name: newName }),
      });
      const data = await response.json();
      if (data.file) {
        await fetchFiles(selectedAccountId, searchQuery, currentFolderId, fileTypeFilter);
        toast.success('File renamed');
      }
    } catch (error) {
      console.error('Failed to rename file:', error);
      toast.error('Failed to rename file');
    }
  }, [fetchFiles, selectedAccountId, searchQuery, currentFolderId, fileTypeFilter]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchAccounts();
    await fetchFiles(selectedAccountId, searchQuery, currentFolderId, fileTypeFilter);
    setIsRefreshing(false);
  }, [fetchAccounts, fetchFiles, selectedAccountId, searchQuery, currentFolderId, fileTypeFilter]);

  const handleSelectFile = useCallback((id: string, selected: boolean) => {
    if (selected) selectFile(id);
    else deselectFile(id);
  }, [selectFile, deselectFile]);

  const handleNavigateBack = useCallback(() => {
    const prevState = useFilesStore.getState();
    navigateBack();
    const newPath = prevState.folderPath.slice(0, -1);
    const lastFolder = newPath[newPath.length - 1];
    fetchFiles(selectedAccountId, '', lastFolder?.id || null, fileTypeFilter);
  }, [navigateBack, fetchFiles, selectedAccountId, fileTypeFilter]);

  const handleNavigateToFolder = useCallback((folderId: string | null) => {
    const folderIndex = folderPath.findIndex(f => f.id === folderId);
    if (folderId === null) {
      resetFolderNavigation();
      fetchFiles(selectedAccountId, '', null, fileTypeFilter);
    } else if (folderIndex >= 0) {
      const newPath = folderPath.slice(0, folderIndex + 1);
      useFilesStore.setState({
        folderPath: newPath,
        currentFolderId: folderId,
        currentFolderName: folderPath[folderIndex].name,
      });
      fetchFiles(selectedAccountId, '', folderId, fileTypeFilter);
    }
  }, [folderPath, resetFolderNavigation, fetchFiles, selectedAccountId, fileTypeFilter]);

  const handleSelectAccount = useCallback((id: string | null) => {
    setSelectedAccountId(id);
    resetFolderNavigation();
    setFileTypeFilter('all');
    setActiveTab('files');
    fetchFiles(id, '', null, 'all');
  }, [resetFolderNavigation, setFileTypeFilter, fetchFiles]);

  const handleFileTypeFilterChange = useCallback((filter: FileTypeFilter) => {
    setFileTypeFilter(filter);
    fetchFiles(selectedAccountId, searchQuery, currentFolderId, filter);
  }, [setFileTypeFilter, fetchFiles, selectedAccountId, searchQuery, currentFolderId]);

  const handleMoveFile = useCallback((file: SerializedFile) => {
    setFileToMove(file);
    setShowMoveDialog(true);
  }, []);

  const handleMoveComplete = useCallback(async () => {
    toast.success('File moved successfully!');
    await fetchAccounts();
    await fetchFiles(selectedAccountId, searchQuery, currentFolderId, fileTypeFilter);
    setFileToMove(null);
  }, [fetchAccounts, fetchFiles, selectedAccountId, searchQuery, currentFolderId, fileTypeFilter]);

  const handleBulkActionComplete = useCallback(async () => {
    await fetchAccounts();
    await fetchFiles(selectedAccountId, searchQuery, currentFolderId, fileTypeFilter);
  }, [fetchAccounts, fetchFiles, selectedAccountId, searchQuery, currentFolderId, fileTypeFilter]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  useEffect(() => {
    if (accounts.length > 0) {
      fetchFiles(selectedAccountId, '', null, fileTypeFilter);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccountId, accounts.length, fetchFiles]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('connected') === 'true') {
      toast.success('Account connected successfully!');
      window.history.replaceState({}, '', '/');
      fetchAccounts();
    }
    if (params.get('error')) {
      toast.error(params.get('error') || 'Connection failed');
      window.history.replaceState({}, '', '/');
    }
  }, [fetchAccounts]);

  // Suppress unused variable warning
  void setCurrentFolder;

  const selectedFilesList = files.filter(f => selectedFiles.includes(f.id));
  const someSelected = selectedFiles.length > 0;
  const showTabs = accounts.length > 0 && !!selectedAccountId;

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar
          onAddAccount={handleConnect}
          onSyncAccount={handleSync}
          onSelectAccount={handleSelectAccount}
          selectedAccountId={selectedAccountId}
        />

        <SidebarInset className="flex flex-col flex-1 min-w-0">
          {/* Top Navbar */}
          <Header
            searchQuery={searchQuery}
            onSearchChange={(query) => {
              setSearchQuery(query);
              fetchFiles(selectedAccountId, query, currentFolderId, fileTypeFilter);
            }}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            onRefresh={handleRefresh}
            onUpload={() => setShowUploadDialog(true)}
            isRefreshing={isRefreshing}
            currentPath={selectedAccountId ? 'Account Files' : 'All Files'}
            folderPath={folderPath}
            onNavigateBack={folderPath.length > 0 ? handleNavigateBack : undefined}
            onNavigateToFolder={handleNavigateToFolder}
            fileCount={files.length}
            fileTypeFilter={fileTypeFilter}
            onFileTypeFilterChange={handleFileTypeFilterChange}
          />

          {/* Sub-header: Tabs bar — shown only when an account is selected */}
          {showTabs && (
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="flex flex-col flex-1 min-h-0"
            >
              <div className="shrink-0 bg-background/90 backdrop-blur-sm px-6">
                <TabsList className="h-auto bg-transparent p-0 gap-0 rounded-none border-b border-border/30 w-full justify-start">
                  <TabsTrigger
                    value="files"
                    className="h-11 rounded-none border-b-2 border-transparent px-4 gap-2 text-sm font-medium text-muted-foreground
                               data-[state=active]:border-primary data-[state=active]:text-primary
                               data-[state=active]:bg-transparent data-[state=active]:shadow-none
                               hover:text-foreground transition-colors"
                  >
                    <FolderOpen className="h-4 w-4" />
                    Files
                  </TabsTrigger>
                  <TabsTrigger
                    value="analytics"
                    className="h-11 rounded-none border-b-2 border-transparent px-4 gap-2 text-sm font-medium text-muted-foreground
                               data-[state=active]:border-primary data-[state=active]:text-primary
                               data-[state=active]:bg-transparent data-[state=active]:shadow-none
                               hover:text-foreground transition-colors"
                  >
                    <BarChart3 className="h-4 w-4" />
                    Analytics
                  </TabsTrigger>
                  <TabsTrigger
                    value="duplicates"
                    className="h-11 rounded-none border-b-2 border-transparent px-4 gap-2 text-sm font-medium text-muted-foreground
                               data-[state=active]:border-primary data-[state=active]:text-primary
                               data-[state=active]:bg-transparent data-[state=active]:shadow-none
                               hover:text-foreground transition-colors"
                  >
                    <Copy className="h-4 w-4" />
                    Duplicates
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Scrollable Tab Content */}
              <div className="flex-1 overflow-auto">
                <TabsContent value="files" className="mt-0 p-6 lg:p-8">
                  <div className="max-w-7xl mx-auto space-y-4">
                    {someSelected && (
                      <div className="flex items-center justify-between p-4 rounded-xl bg-primary/5 border border-primary/20">
                        <span className="text-sm">
                          <span className="font-semibold text-primary">{selectedFiles.length}</span> files selected
                        </span>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm" onClick={clearSelection} className="rounded-xl">
                            Clear Selection
                          </Button>
                          <BulkActions
                            selectedFiles={selectedFilesList}
                            accounts={accounts}
                            currentAccountId={selectedAccountId}
                            onClearSelection={clearSelection}
                            onComplete={handleBulkActionComplete}
                          />
                        </div>
                      </div>
                    )}
                    <FileList
                      files={files}
                      viewMode={viewMode}
                      sortBy={sortBy}
                      sortOrder={sortOrder}
                      selectedFiles={selectedFiles}
                      onSort={toggleSort}
                      onSelectFile={handleSelectFile}
                      onSelectAll={selectAll}
                      onClearSelection={clearSelection}
                      onOpenFile={handleOpenFile}
                      onRenameFile={handleRenameFile}
                      onDeleteFile={handleDeleteFile}
                      onMoveFile={handleMoveFile}
                      showMoveOption={accounts.length > 1}
                      isLoading={isLoading}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="analytics" className="mt-0 p-6 lg:p-8">
                  <div className="max-w-7xl mx-auto">
                    <AnalyticsDashboard accounts={accounts} onRefresh={handleRefresh} />
                  </div>
                </TabsContent>

                <TabsContent value="duplicates" className="mt-0 p-6 lg:p-8">
                  <div className="max-w-7xl mx-auto">
                    <DuplicateFinder onRefresh={handleRefresh} />
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          )}

          {/* No account selected — show welcome / accounts list */}
          {!showTabs && (
            <main className="flex-1 overflow-auto">
              {accounts.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full px-4 py-16">
                  <div className="text-center max-w-lg">
                    <div className="relative inline-flex mb-8">
                      <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full scale-150" />
                      <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl gradient-primary shadow-glow">
                        <svg className="h-12 w-12 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
                        </svg>
                      </div>
                    </div>
                    <h2 className="text-3xl font-bold mb-4 tracking-tight">
                      Welcome to <span className="text-gradient">Drive Pool</span>
                    </h2>
                    <p className="text-muted-foreground mb-8 text-lg leading-relaxed">
                      Connect your Google Drive accounts to manage all your files in one place.
                      Pool storage across multiple accounts and bypass the 15GB limit.
                    </p>
                    <ConnectButton onConnect={handleConnect} showInstructions />
                  </div>
                </div>
              ) : (
                <div className="p-6 lg:p-8">
                  <div className="max-w-7xl mx-auto">
                    <AccountsList
                      accounts={accounts}
                      onConnect={handleConnect}
                      onSync={handleSync}
                      onSelect={(id) => handleSelectAccount(id)}
                      syncingId={syncingAccountId}
                    />
                  </div>
                </div>
              )}
            </main>
          )}

          {/* Storage Bar */}
          <StorageBar
            total={totalStorage.total}
            used={totalStorage.used}
            available={totalStorage.available}
            accountCount={accounts.length}
          />
        </SidebarInset>
      </div>

      <UploadDialog
        open={showUploadDialog}
        onOpenChange={setShowUploadDialog}
        accounts={accounts}
        currentFolderId={currentFolderId}
        selectedAccountId={selectedAccountId}
        onUploadComplete={() => {
          fetchFiles(selectedAccountId, searchQuery, currentFolderId, fileTypeFilter);
          fetchAccounts();
        }}
      />

      <MoveFileDialog
        open={showMoveDialog}
        onOpenChange={setShowMoveDialog}
        file={fileToMove}
        accounts={accounts}
        sourceAccountId={selectedAccountId || ''}
        onMoveComplete={handleMoveComplete}
      />

      <FileVersionsDialog
        open={showVersionsDialog}
        onOpenChange={setShowVersionsDialog}
        file={fileForVersions}
        onRestore={() => {
          fetchFiles(selectedAccountId, searchQuery, currentFolderId, fileTypeFilter);
        }}
      />
    </SidebarProvider>
  );
}
