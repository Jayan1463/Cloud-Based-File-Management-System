/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type * as React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDownUp,
  Bell,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock3,
  Cloud,
  Copy,
  Download,
  Eye,
  FileCog,
  FileText,
  Filter,
  Folder,
  FolderPlus,
  GripVertical,
  HardDrive,
  History,
  Home,
  Image,
  LayoutGrid,
  Link,
  List,
  Lock,
  MessageSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  UploadCloud,
  UserCircle,
  UserCog,
  Users,
  X
} from 'lucide-react';

import {
  currentUser,
  initialAlerts,
  initialAuditLogs,
  initialFiles,
  initialServers,
  initialWebhooks
} from './mockData';
import {
  AlertNotification,
  AuditLog,
  CommentItem,
  DeveloperWebhook,
  DeviceItem,
  FileItem,
  ServerInstance,
  UserAccount
} from './types';

type ViewId =
  | 'home'
  | 'files'
  | 'shared'
  | 'favorites'
  | 'recent'
  | 'trash'
  | 'team'
  | 'projects'
  | 'vault'
  | 'storage'
  | 'settings'
  | 'admin';

type ExplorerView = 'grid' | 'list';
type SortField = 'name' | 'modified' | 'bytes' | 'owner';
type FilterKind = 'all' | 'folders' | 'documents' | 'images' | 'shared';
type ShareRole = 'Viewer' | 'Commenter' | 'Editor' | 'Owner';

interface UploadJob {
  id: string;
  name: string;
  size: string;
  progress: number;
  status: 'uploading' | 'paused' | 'complete' | 'cancelled';
}

const navigationItems: Array<{ id: ViewId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Dashboard', icon: Home },
  { id: 'files', label: 'My Files', icon: Folder },
  { id: 'shared', label: 'Shared', icon: Users },
  { id: 'favorites', label: 'Favorites', icon: Star },
  { id: 'recent', label: 'Recent', icon: Clock3 },
  { id: 'trash', label: 'Trash', icon: Trash2 },
  { id: 'team', label: 'Team Spaces', icon: Building2 },
  { id: 'projects', label: 'Projects', icon: LayoutGrid },
  { id: 'vault', label: 'Vault', icon: ShieldCheck },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'settings', label: 'Settings', icon: Settings }
];

const roleOptions: ShareRole[] = ['Viewer', 'Commenter', 'Editor', 'Owner'];

function formatBytes(bytes: number) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function parseModified(value: string) {
  if (value === 'Just now') return Date.now();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();
}

function fileKind(file: FileItem) {
  if (file.type === 'folder') return 'Folder';
  if (file.type === 'image') return 'Image';
  if (file.extension === 'json') return 'JSON';
  if (file.extension === 'sh') return 'Script';
  if (file.extension === 'log') return 'Log';
  if (file.extension === 'docx') return 'Document';
  return file.extension?.toUpperCase() || 'File';
}

function getCategory(file: FileItem) {
  if (file.type === 'folder') return 'Folders';
  if (file.type === 'image') return 'Images';
  if (file.type === 'document') return 'Documents';
  if (file.type === 'config') return 'Configs';
  if (file.type === 'log') return 'Logs';
  return 'Other';
}

function getIconForFile(file: FileItem, className = 'h-5 w-5') {
  if (file.type === 'folder') return <Folder className={`${className} text-amber-500`} />;
  if (file.type === 'image') return <Image className={`${className} text-emerald-600`} />;
  if (file.type === 'config') return <FileCog className={`${className} text-slate-600`} />;
  return <FileText className={`${className} text-blue-600`} />;
}

function combinePath(currentPath: string, folderName: string) {
  return currentPath === '/' ? `/${folderName}` : `${currentPath}/${folderName}`;
}

function isTextFile(file: FileItem) {
  return file.type === 'document' || file.type === 'config' || file.type === 'log';
}

export default function App() {
  const [currentTab, setCurrentTab] = useState<ViewId>('home');
  const [currentPath, setCurrentPath] = useState('/');
  const [files, setFiles] = useState<FileItem[]>(initialFiles);
  const [servers, setServers] = useState<ServerInstance[]>(initialServers);
  const [alerts, setAlerts] = useState<AlertNotification[]>(initialAlerts);
  const [webhooks, setWebhooks] = useState<DeveloperWebhook[]>(initialWebhooks);
  const [devices, setDevices] = useState<DeviceItem[]>(currentUser.activeDevices);
  const [user, setUser] = useState<UserAccount>(currentUser);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(initialAuditLogs);

  const [searchQuery, setSearchQuery] = useState('');
  const [aiSearchResults, setAiSearchResults] = useState<any[] | null>(null);
  const [aiSearchSummary, setAiSearchSummary] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [viewMode, setViewMode] = useState<ExplorerView>('list');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(
    new Set(['doc-1', 'doc-2', 'pic-3', 'f-documents'])
  );
  const [activeEditorFile, setActiveEditorFile] = useState<FileItem | null>(null);
  const [contextMenu, setContextMenu] = useState<{ file: FileItem; x: number; y: number } | null>(null);
  const [shareFile, setShareFile] = useState<FileItem | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadJobs, setUploadJobs] = useState<UploadJob[]>([]);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [nameColumnWidth, setNameColumnWidth] = useState(360);
  const [vaultName, setVaultName] = useState('');
  const [vaultContent, setVaultContent] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newWebhookName, setNewWebhookName] = useState('');
  const [newWebhookUrl, setNewWebhookUrl] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeFiles = useMemo(() => files.filter(file => !file.isDeleted && !file.isVault), [files]);
  const vaultFiles = useMemo(() => files.filter(file => file.isVault && !file.isDeleted), [files]);
  const deletedFiles = useMemo(() => files.filter(file => file.isDeleted), [files]);
  const storagePercent = Math.min(100, Math.round((user.storageUsed / user.storageLimit) * 100));
  const usedStorage = formatBytes(user.storageUsed);
  const limitStorage = formatBytes(user.storageLimit);

  useEffect(() => {
    if (!selectedFile) return;
    const refreshed = files.find(file => file.id === selectedFile.id) || null;
    setSelectedFile(refreshed);
  }, [files, selectedFile?.id]);

  useEffect(() => {
    const closeTransient = () => {
      setContextMenu(null);
      setProfileOpen(false);
      setNotificationsOpen(false);
    };
    window.addEventListener('click', closeTransient);
    return () => window.removeEventListener('click', closeTransient);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setUploadJobs(prev =>
        prev.map(job => {
          if (job.status !== 'uploading') return job;
          const nextProgress = Math.min(100, job.progress + 12);
          return {
            ...job,
            progress: nextProgress,
            status: nextProgress >= 100 ? 'complete' : 'uploading'
          };
        })
      );
    }, 500);

    return () => window.clearInterval(timer);
  }, []);

  const addAudit = (action: string, details: string, status: AuditLog['status'] = 'Success') => {
    const audit: AuditLog = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: `${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
      user: user.name,
      action,
      details,
      status,
      ipAddress: '127.0.0.1'
    };
    setAuditLogs(prev => [audit, ...prev]);
  };

  const handleAISearch = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setAiSearchResults(null);
      setAiSearchSummary(null);
      return;
    }

    setSearchLoading(true);
    try {
      const response = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      const data = await response.json();
      setAiSearchResults(data.results || []);
      setAiSearchSummary(data.summary || null);
      setCurrentTab('files');
      addAudit('SEARCH_COMPLETED', `Searched workspace for "${query}"`);
    } catch {
      const fallbackResults = activeFiles
        .filter(file =>
          `${file.name} ${file.owner} ${file.content || ''} ${(file.tags || []).join(' ')}`
            .toLowerCase()
            .includes(query.toLowerCase())
        )
        .map(file => ({
          id: file.id,
          relevance: 'Local match',
          snippet: file.content?.slice(0, 120) || file.name
        }));
      setAiSearchResults(fallbackResults);
      setAiSearchSummary('Showing local matches while the AI search service is unavailable.');
      setCurrentTab('files');
    } finally {
      setSearchLoading(false);
    }
  };

  const handleCreateFile = (
    name: string,
    content: string,
    type: 'folder' | 'document' | 'image' | 'config' | 'log'
  ) => {
    const extension = type === 'folder' ? undefined : name.split('.').pop() || 'txt';
    const newFile: FileItem = {
      id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      path: currentPath,
      type,
      extension,
      size: type === 'folder' ? '0 items' : formatBytes(new Blob([content]).size),
      bytes: type === 'folder' ? 0 : new Blob([content]).size,
      modified: 'Just now',
      owner: user.name,
      sharing: 'Private',
      content,
      versions: [],
      comments: []
    };

    setFiles(prev => [...prev, newFile]);
    addAudit(type === 'folder' ? 'FOLDER_CREATED' : 'FILE_CREATED', `Created "${name}" in ${currentPath}`);
  };

  const handleCreateFolderSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!folderName.trim()) return;
    handleCreateFile(folderName.trim(), '', 'folder');
    setFolderName('');
    setCreateFolderOpen(false);
  };

  const handleQuickDocument = () => {
    handleCreateFile(
      'Untitled Document.docx',
      `## Untitled Document\nCreated: ${new Date().toLocaleDateString()}\n\nStart writing here...`,
      'document'
    );
  };

  const handleDeleteFile = (fileId: string) => {
    const target = files.find(file => file.id === fileId);
    setFiles(prev => prev.map(file => (file.id === fileId ? { ...file, isDeleted: true } : file)));
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.delete(fileId);
      return next;
    });
    if (selectedFile?.id === fileId) setSelectedFile(null);
    if (target) addAudit('FILE_MOVED_TO_TRASH', `Moved "${target.name}" to Trash`, 'Warning');
  };

  const handleRestoreFile = (fileId: string) => {
    const target = files.find(file => file.id === fileId);
    setFiles(prev => prev.map(file => (file.id === fileId ? { ...file, isDeleted: false } : file)));
    if (target) addAudit('FILE_RESTORED', `Restored "${target.name}" from Trash`);
  };

  const handlePurgePermanently = (fileId: string) => {
    const target = files.find(file => file.id === fileId);
    setFiles(prev => prev.filter(file => file.id !== fileId));
    if (selectedFile?.id === fileId) setSelectedFile(null);
    if (target) addAudit('FILE_PURGED', `Permanently deleted "${target.name}"`, 'Warning');
  };

  const handleToggleSelectiveSync = (fileId: string) => {
    setFiles(prev =>
      prev.map(file => (file.id === fileId ? { ...file, isSelectiveSync: !file.isSelectiveSync } : file))
    );
  };

  const handleUpdateSharing = (fileId: string, sharing: 'Private' | 'Shared' | 'Public' | 'Team') => {
    setFiles(prev => prev.map(file => (file.id === fileId ? { ...file, sharing } : file)));
    const target = files.find(file => file.id === fileId);
    if (target) addAudit('SHARING_UPDATED', `Updated "${target.name}" access to ${sharing}`);
  };

  const handleSaveDocument = (fileId: string, updatedContent: string, commitNote?: string) => {
    setFiles(prev =>
      prev.map(file => {
        if (file.id !== fileId) return file;
        const currentVersionNumber = file.versions?.length ? Math.max(...file.versions.map(v => v.version)) : 1;
        const newVersion = {
          version: currentVersionNumber + 1,
          modified: `${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`,
          modifiedBy: user.name,
          size: formatBytes(new Blob([updatedContent]).size),
          content: file.content || '',
          note: commitNote || 'Saved revision'
        };

        return {
          ...file,
          content: updatedContent,
          size: formatBytes(new Blob([updatedContent]).size),
          bytes: new Blob([updatedContent]).size,
          modified: 'Just now',
          versions: file.versions ? [newVersion, ...file.versions] : [newVersion]
        };
      })
    );
    addAudit('REVISION_SAVED', `Saved a new revision for ${fileId}`);
  };

  const handleRestoreVersion = (fileId: string, versionIndex: number) => {
    const fileItem = files.find(file => file.id === fileId);
    const targetVersion = fileItem?.versions?.[versionIndex];
    if (!targetVersion) return;
    handleSaveDocument(fileId, targetVersion.content, `Restored Version ${targetVersion.version}`);
  };

  const handleAddComment = (fileId: string, commentText: string) => {
    const newComment: CommentItem = {
      id: `c-${Date.now()}`,
      user: user.name,
      avatar: initials(user.name),
      text: commentText,
      timestamp: 'Just now'
    };

    setFiles(prev =>
      prev.map(file =>
        file.id === fileId ? { ...file, comments: file.comments ? [...file.comments, newComment] : [newComment] } : file
      )
    );
    addAudit('COMMENT_ADDED', `Commented on ${files.find(file => file.id === fileId)?.name || 'a file'}`);
  };

  const handleAddVaultFile = (event: React.FormEvent) => {
    event.preventDefault();
    if (!vaultName.trim() || !vaultContent.trim()) return;
    const newFile: FileItem = {
      id: `vault-${Date.now()}`,
      name: vaultName.trim(),
      path: '/Vault',
      type: 'config',
      extension: vaultName.includes('.') ? vaultName.split('.').pop() : 'txt',
      size: formatBytes(new Blob([vaultContent]).size),
      bytes: new Blob([vaultContent]).size,
      modified: 'Just now',
      owner: user.name,
      sharing: 'Private',
      content: vaultContent,
      isVault: true,
      versions: [],
      comments: []
    };
    setFiles(prev => [...prev, newFile]);
    setVaultName('');
    setVaultContent('');
    addAudit('VAULT_ITEM_ADDED', `Stored "${newFile.name}" in Vault`);
  };

  const handleRemoveVaultFile = (fileId: string) => {
    const target = files.find(file => file.id === fileId);
    setFiles(prev => prev.filter(file => file.id !== fileId));
    if (target) addAudit('VAULT_ITEM_REMOVED', `Removed "${target.name}" from Vault`, 'Warning');
  };

  const handleToggleMFA = () => {
    setUser(prev => ({ ...prev, mfaEnabled: !prev.mfaEnabled }));
    addAudit('MFA_POLICY_UPDATED', `MFA is now ${user.mfaEnabled ? 'disabled' : 'enabled'}`, 'Warning');
  };

  const handleAddUser = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newUserEmail.trim()) return;
    addAudit('USER_INVITED', `Invited ${newUserEmail.trim()} as a workspace member`);
    setNewUserEmail('');
  };

  const handleRemoveDevice = (deviceId: string) => {
    const target = devices.find(device => device.id === deviceId);
    setDevices(prev => prev.filter(device => device.id !== deviceId));
    if (target) addAudit('DEVICE_REMOVED', `Removed ${target.name} from trusted devices`, 'Warning');
  };

  const handleAddWebhook = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newWebhookName.trim() || !newWebhookUrl.trim()) return;
    const webhook: DeveloperWebhook = {
      id: `wh-${Date.now()}`,
      name: newWebhookName.trim(),
      url: newWebhookUrl.trim(),
      events: ['file.created', 'file.shared'],
      status: 'Active',
      secret: `whsec_${Math.random().toString(36).slice(2, 12)}`
    };
    setWebhooks(prev => [webhook, ...prev]);
    setNewWebhookName('');
    setNewWebhookUrl('');
    addAudit('WEBHOOK_CREATED', `Created webhook "${webhook.name}"`);
  };

  const handleRemoveWebhook = (id: string) => {
    setWebhooks(prev => prev.filter(webhook => webhook.id !== id));
    addAudit('WEBHOOK_REMOVED', 'Removed a developer webhook', 'Warning');
  };

  const handleTriggerManualBackup = (serverId: string) => {
    const targetServer = servers.find(server => server.id === serverId);
    if (!targetServer) return;
    handleCreateFile(
      `${targetServer.name}_system_snapshot.log`,
      `System snapshot for ${targetServer.name}\nCreated: ${new Date().toUTCString()}\nRegion: ${targetServer.region}`,
      'log'
    );
    setServers(prev =>
      prev.map(server => (server.id === serverId ? { ...server, lastBackupTime: 'Just now' } : server))
    );
    setAlerts(prev => prev.filter(alert => alert.serverId !== serverId));
  };

  const handleTriggerRansomwareRollback = (serverId: string) => {
    const targetServer = servers.find(server => server.id === serverId);
    if (!targetServer) return;
    setServers(prev =>
      prev.map(server => (server.id === serverId ? { ...server, status: 'Online', cpu: 45, memory: 52 } : server))
    );
    setAlerts(prev => prev.filter(alert => alert.serverId !== serverId));
    addAudit('SYSTEM_RECOVERY_RUN', `Completed recovery workflow for ${targetServer.name}`);
  };

  const handleClearAlert = (alertId: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  };

  const handleFilesSelected = (incomingFiles: FileList | File[]) => {
    const selected = Array.from(incomingFiles);
    if (!selected.length) return;

    selected.forEach(file => {
      const jobId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setUploadJobs(prev => [
        {
          id: jobId,
          name: file.name,
          size: formatBytes(file.size),
          progress: 8,
          status: 'uploading'
        },
        ...prev
      ]);

      const reader = new FileReader();
      reader.onload = event => {
        const content = (event.target?.result as string) || `Uploaded file placeholder for ${file.name}`;
        const type = file.type.startsWith('image/') ? 'image' : 'document';
        handleCreateFile(file.name, content, type);
      };
      reader.onerror = () => {
        handleCreateFile(file.name, `Uploaded file placeholder for ${file.name}`, 'document');
      };
      if (file.type.startsWith('text/') || /\.(docx|json|log|sh|txt|md)$/i.test(file.name)) {
        reader.readAsText(file);
      } else {
        reader.readAsDataURL(file);
      }
    });

    setUploadOpen(true);
  };

  const displayedFiles = useMemo(() => {
    let list: FileItem[] = [];

    if (searchQuery && aiSearchResults) {
      const ids = new Set(aiSearchResults.map(result => result.id));
      list = activeFiles.filter(file => ids.has(file.id));
    } else {
      switch (currentTab) {
        case 'shared':
          list = activeFiles.filter(file => file.sharing !== 'Private');
          break;
        case 'favorites':
          list = activeFiles.filter(file => favoriteIds.has(file.id));
          break;
        case 'recent':
          list = activeFiles.filter(file => file.type !== 'folder');
          break;
        case 'trash':
          list = deletedFiles;
          break;
        case 'team':
          list = activeFiles.filter(file => file.sharing === 'Team' || file.sharing === 'Shared');
          break;
        case 'projects':
          list = activeFiles.filter(file => file.path === '/' && (file.type === 'folder' || file.sharing === 'Team'));
          break;
        case 'files':
        default:
          list = activeFiles.filter(file => file.path === currentPath);
      }
    }

    if (searchQuery && !aiSearchResults) {
      const query = searchQuery.toLowerCase();
      list = list.filter(file =>
        `${file.name} ${file.owner} ${file.content || ''} ${(file.tags || []).join(' ')}`
          .toLowerCase()
          .includes(query)
      );
    }

    if (filterKind !== 'all') {
      list = list.filter(file => {
        if (filterKind === 'folders') return file.type === 'folder';
        if (filterKind === 'documents') return file.type === 'document' || file.type === 'config' || file.type === 'log';
        if (filterKind === 'images') return file.type === 'image';
        if (filterKind === 'shared') return file.sharing !== 'Private';
        return true;
      });
    }

    return [...list].sort((a, b) => {
      if (a.type === 'folder' && b.type !== 'folder') return -1;
      if (a.type !== 'folder' && b.type === 'folder') return 1;

      let result = 0;
      if (sortField === 'name') result = a.name.localeCompare(b.name);
      if (sortField === 'owner') result = a.owner.localeCompare(b.owner);
      if (sortField === 'bytes') result = a.bytes - b.bytes;
      if (sortField === 'modified') result = parseModified(a.modified) - parseModified(b.modified);
      return sortOrder === 'asc' ? result : -result;
    });
  }, [
    activeFiles,
    aiSearchResults,
    currentPath,
    currentTab,
    deletedFiles,
    favoriteIds,
    filterKind,
    searchQuery,
    sortField,
    sortOrder
  ]);

  const recentFiles = useMemo(
    () =>
      [...activeFiles]
        .filter(file => file.type !== 'folder')
        .sort((a, b) => parseModified(b.modified) - parseModified(a.modified))
        .slice(0, 6),
    [activeFiles]
  );

  const sharedFiles = useMemo(() => activeFiles.filter(file => file.sharing !== 'Private').slice(0, 5), [activeFiles]);
  const favoriteFiles = useMemo(() => activeFiles.filter(file => favoriteIds.has(file.id)).slice(0, 5), [activeFiles, favoriteIds]);
  const quickFolders = useMemo(() => activeFiles.filter(file => file.type === 'folder' && file.path === '/').slice(0, 5), [activeFiles]);
  const largestFiles = useMemo(() => [...activeFiles].sort((a, b) => b.bytes - a.bytes).slice(0, 5), [activeFiles]);

  const categoryStats = useMemo(() => {
    const totals = new Map<string, number>();
    activeFiles.forEach(file => {
      const category = getCategory(file);
      totals.set(category, (totals.get(category) || 0) + file.bytes);
    });
    return Array.from(totals.entries())
      .map(([category, bytes]) => ({ category, bytes }))
      .sort((a, b) => b.bytes - a.bytes);
  }, [activeFiles]);

  const fileNotifications = auditLogs
    .filter(log => !/CPU|Memory|ALERT|daemon|heartbeat/i.test(`${log.action} ${log.details}`))
    .slice(0, 5);

  const toggleFavorite = (fileId: string) => {
    setFavoriteIds(prev => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const toggleSelected = (fileId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const openFile = (file: FileItem) => {
    setContextMenu(null);
    if (file.type === 'folder') {
      setCurrentTab('files');
      setCurrentPath(combinePath(file.path, file.name));
      setSelectedFile(null);
      return;
    }
    if (isTextFile(file)) {
      setActiveEditorFile(file);
      return;
    }
    setSelectedFile(file);
    setDetailsOpen(true);
  };

  const onDropFiles = (event: React.DragEvent) => {
    event.preventDefault();
    setDragActive(false);
    if (event.dataTransfer.files.length) handleFilesSelected(event.dataTransfer.files);
  };

  const startColumnResize = (event: React.MouseEvent) => {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = nameColumnWidth;

    const onMove = (moveEvent: MouseEvent) => {
      setNameColumnWidth(Math.max(260, Math.min(560, startWidth + moveEvent.clientX - startX)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const renderTopBar = () => (
    <header className="sticky top-0 z-40 border-b border-[#EAEAEA] bg-white/95 px-4 py-3 backdrop-blur-xl lg:px-6">
      <div className="flex items-center gap-3">
        <button
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={() => setSidebarCollapsed(prev => !prev)}
          className="rounded-xl border border-[#EAEAEA] bg-white p-2 text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {sidebarCollapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
        </button>

        <button
          onClick={() => setCurrentTab('home')}
          className="flex min-w-fit items-center gap-2 rounded-xl px-2 py-1.5 text-left focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            <Cloud className="h-5 w-5" />
          </span>
          <span className="hidden sm:block">
            <span className="block text-sm font-semibold text-slate-950">OmniDrive</span>
            <span className="block text-xs text-slate-500">Enterprise Files</span>
          </span>
        </button>

        <form
          onSubmit={event => {
            event.preventDefault();
            handleAISearch(searchQuery);
          }}
          className="relative mx-1 flex-1"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchQuery}
            onChange={event => {
              setSearchQuery(event.target.value);
              if (!event.target.value) {
                setAiSearchResults(null);
                setAiSearchSummary(null);
              }
            }}
            aria-label="Global file search"
            placeholder="Search files, folders, owners, or content"
            className="h-11 w-full rounded-2xl border border-[#EAEAEA] bg-[#FAFAFA] pl-10 pr-24 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
          />
          <button
            type="submit"
            disabled={searchLoading}
            className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-blue-600 shadow-sm ring-1 ring-[#EAEAEA] transition hover:bg-blue-50 disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{searchLoading ? 'Searching' : 'Search'}</span>
          </button>
        </form>

        <div className="hidden items-center gap-2 md:flex">
          <button
            onClick={() => setUploadOpen(true)}
            className="flex h-11 items-center gap-2 rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <UploadCloud className="h-4 w-4" />
            Upload
          </button>
          <button
            onClick={() => setCreateFolderOpen(true)}
            className="flex h-11 items-center gap-2 rounded-2xl border border-[#EAEAEA] bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <FolderPlus className="h-4 w-4" />
            Folder
          </button>
        </div>

        <div className="hidden min-w-36 rounded-2xl border border-[#EAEAEA] bg-white px-3 py-2 shadow-sm xl:block">
          <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
            <span>Storage</span>
            <span className="font-semibold text-slate-700">{storagePercent}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-blue-600" style={{ width: `${storagePercent}%` }} />
          </div>
        </div>

        <div className="relative">
          <button
            aria-label="Notifications"
            onClick={event => {
              event.stopPropagation();
              setNotificationsOpen(prev => !prev);
              setProfileOpen(false);
            }}
            className="relative rounded-xl border border-[#EAEAEA] bg-white p-2.5 text-slate-600 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <Bell className="h-5 w-5" />
            {fileNotifications.length > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />
            )}
          </button>
          {notificationsOpen && (
            <div
              onClick={event => event.stopPropagation()}
              className="absolute right-0 mt-3 w-80 overflow-hidden rounded-2xl border border-[#EAEAEA] bg-white shadow-xl"
            >
              <div className="border-b border-[#EAEAEA] px-4 py-3">
                <p className="text-sm font-semibold text-slate-950">Notifications</p>
                <p className="text-xs text-slate-500">File activity and collaboration updates</p>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {fileNotifications.map(log => (
                  <div key={log.id} className="border-b border-[#F2F2F2] px-4 py-3 last:border-b-0">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Activity className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800">{log.action.replaceAll('_', ' ')}</p>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{log.details}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={event => {
              event.stopPropagation();
              setProfileOpen(prev => !prev);
              setNotificationsOpen(false);
            }}
            className="flex items-center gap-2 rounded-2xl border border-[#EAEAEA] bg-white px-2.5 py-2 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-slate-900 text-xs font-semibold text-white">
              {initials(user.name)}
            </span>
            <ChevronDown className="hidden h-4 w-4 text-slate-500 sm:block" />
          </button>
          {profileOpen && (
            <div
              onClick={event => event.stopPropagation()}
              className="absolute right-0 mt-3 w-72 overflow-hidden rounded-2xl border border-[#EAEAEA] bg-white shadow-xl"
            >
              <div className="px-4 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-sm font-semibold text-white">
                    {initials(user.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-950">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <button onClick={() => setCurrentTab('settings')} className="rounded-xl border border-[#EAEAEA] px-3 py-2 text-slate-700 hover:bg-slate-50">
                    Settings
                  </button>
                  <button onClick={() => setCurrentTab('storage')} className="rounded-xl border border-[#EAEAEA] px-3 py-2 text-slate-700 hover:bg-slate-50">
                    Storage
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );

  const renderSidebar = () => (
    <aside
      className={`hidden shrink-0 border-r border-[#EAEAEA] bg-white transition-all duration-200 lg:flex lg:flex-col ${
        sidebarCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navigationItems.map(item => {
          const Icon = item.icon;
          const active = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setCurrentTab(item.id);
                setSelectedIds(new Set());
                if (item.id !== 'files') setCurrentPath('/');
              }}
              aria-label={item.label}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              } ${sidebarCollapsed ? 'justify-center' : ''}`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          );
        })}

        {user.role === 'Admin' && (
          <button
            onClick={() => setCurrentTab('admin')}
            aria-label="Admin"
            className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
              currentTab === 'admin' ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
            } ${sidebarCollapsed ? 'justify-center' : ''}`}
          >
            <UserCog className="h-5 w-5 shrink-0" />
            {!sidebarCollapsed && <span>Admin</span>}
          </button>
        )}
      </nav>
    </aside>
  );

  const renderMobileNav = () => (
    <div className="border-b border-[#EAEAEA] bg-white px-3 py-2 lg:hidden">
      <div className="flex gap-2 overflow-x-auto">
        {navigationItems.slice(0, 8).map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`flex min-w-fit items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
                currentTab === item.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderBreadcrumbs = () => {
    const parts = currentPath.split('/').filter(Boolean);
    return (
      <div className="flex flex-wrap items-center gap-1 text-sm text-slate-500">
        <button onClick={() => setCurrentPath('/')} className="rounded-lg px-1.5 py-1 font-medium text-slate-700 hover:bg-slate-100">
          My Files
        </button>
        {parts.map((part, index) => {
          const path = `/${parts.slice(0, index + 1).join('/')}`;
          return (
            <span key={path} className="flex items-center gap-1">
              <ChevronRight className="h-4 w-4 text-slate-300" />
              <button onClick={() => setCurrentPath(path)} className="rounded-lg px-1.5 py-1 hover:bg-slate-100">
                {part}
              </button>
            </span>
          );
        })}
      </div>
    );
  };

  const explorerTitleMap: Partial<Record<ViewId, string>> = {
    files: currentPath === '/' ? 'My Files' : currentPath.split('/').pop() || 'My Files',
    shared: 'Shared With Me',
    favorites: 'Favorites',
    recent: 'Recent',
    trash: 'Trash',
    team: 'Team Spaces',
    projects: 'Projects'
  };
  const explorerTitle = explorerTitleMap[currentTab] || 'My Files';

  const renderExplorerHeader = () => (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          {currentTab === 'files' && renderBreadcrumbs()}
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">{explorerTitle}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {displayedFiles.length} items
            {selectedIds.size ? `, ${selectedIds.size} selected` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-2xl border border-[#EAEAEA] bg-white p-1 shadow-sm">
            <button
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`rounded-xl p-2 ${viewMode === 'list' ? 'bg-slate-100 text-slate-950' : 'text-slate-500 hover:text-slate-950'}`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`rounded-xl p-2 ${viewMode === 'grid' ? 'bg-slate-100 text-slate-950' : 'text-slate-500 hover:text-slate-950'}`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          <label className="flex h-10 items-center gap-2 rounded-2xl border border-[#EAEAEA] bg-white px-3 text-sm text-slate-600 shadow-sm">
            <Filter className="h-4 w-4" />
            <select
              value={filterKind}
              onChange={event => setFilterKind(event.target.value as FilterKind)}
              className="bg-transparent text-sm outline-none"
              aria-label="Filter files"
            >
              <option value="all">All items</option>
              <option value="folders">Folders</option>
              <option value="documents">Documents</option>
              <option value="images">Images</option>
              <option value="shared">Shared</option>
            </select>
          </label>

          <button
            onClick={() => setDetailsOpen(prev => !prev)}
            className="flex h-10 items-center gap-2 rounded-2xl border border-[#EAEAEA] bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Details
          </button>
        </div>
      </div>

      {searchQuery && aiSearchSummary && (
        <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Search results for "{searchQuery}"</p>
              <p className="mt-0.5 text-blue-800">{aiSearchSummary}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderFileBadge = (file: FileItem) => (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
        file.sharing === 'Private'
          ? 'bg-slate-100 text-slate-600'
          : file.sharing === 'Team'
            ? 'bg-blue-50 text-blue-700'
            : 'bg-emerald-50 text-emerald-700'
      }`}
    >
      {file.sharing === 'Private' ? <Lock className="h-3 w-3" /> : <Users className="h-3 w-3" />}
      {file.sharing}
    </span>
  );

  const renderGridExplorer = () => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {displayedFiles.map(file => {
        const selected = selectedIds.has(file.id);
        return (
          <article
            key={file.id}
            draggable
            onClick={() => {
              setSelectedFile(file);
              setDetailsOpen(true);
            }}
            onDoubleClick={() => openFile(file)}
            onContextMenu={event => {
              event.preventDefault();
              setContextMenu({ file, x: event.clientX, y: event.clientY });
            }}
            className={`group rounded-2xl border bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md ${
              selected ? 'border-blue-400 ring-4 ring-blue-100' : 'border-[#EAEAEA]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={event => {
                    event.stopPropagation();
                    toggleSelected(file.id);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50">
                  {getIconForFile(file, 'h-6 w-6')}
                </span>
              </label>

              <button
                aria-label={`More actions for ${file.name}`}
                onClick={event => {
                  event.stopPropagation();
                  setContextMenu({ file, x: event.clientX, y: event.clientY });
                }}
                className="rounded-xl p-2 text-slate-400 opacity-0 transition hover:bg-slate-100 hover:text-slate-700 group-hover:opacity-100"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={event => {
                event.stopPropagation();
                openFile(file);
              }}
              className="mt-5 block w-full text-left"
            >
              <h3 className="truncate text-sm font-semibold text-slate-950">{file.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{fileKind(file)} • {file.size}</p>
            </button>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {renderFileBadge(file)}
              <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
                v{Math.max(1, file.versions?.length || 1)}
              </span>
              {favoriteIds.has(file.id) && (
                <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">Favorite</span>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#F2F2F2] pt-3 text-xs text-slate-500">
              <span>{file.owner}</span>
              <span>{file.modified}</span>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderListExplorer = () => (
    <div className="overflow-hidden rounded-2xl border border-[#EAEAEA] bg-white shadow-sm">
      <div
        className="grid items-center border-b border-[#EAEAEA] bg-[#FAFAFA] px-4 py-3 text-xs font-semibold text-slate-500"
        style={{ gridTemplateColumns: `44px minmax(220px, ${nameColumnWidth}px) 1fr 110px 150px 130px 90px 44px` }}
      >
        <span />
        <button onClick={() => toggleSort('name')} className="flex items-center gap-2 text-left hover:text-slate-950">
          Name <ArrowDownUp className="h-3.5 w-3.5" />
        </button>
        <button onClick={() => toggleSort('owner')} className="hidden text-left hover:text-slate-950 md:block">
          Owner
        </button>
        <button onClick={() => toggleSort('bytes')} className="hidden text-left hover:text-slate-950 lg:block">
          Size
        </button>
        <button onClick={() => toggleSort('modified')} className="hidden text-left hover:text-slate-950 lg:block">
          Modified
        </button>
        <span className="hidden lg:block">Sharing</span>
        <span className="hidden xl:block">Version</span>
        <span className="text-right">Actions</span>
      </div>

      <div className="divide-y divide-[#F2F2F2]">
        {displayedFiles.map(file => {
          const selected = selectedIds.has(file.id);
          return (
            <div
              key={file.id}
              onClick={() => {
                setSelectedFile(file);
                setDetailsOpen(true);
              }}
              onDoubleClick={() => openFile(file)}
              onContextMenu={event => {
                event.preventDefault();
                setContextMenu({ file, x: event.clientX, y: event.clientY });
              }}
              className={`group grid min-w-[920px] items-center px-4 py-3 text-sm transition hover:bg-slate-50 ${
                selected ? 'bg-blue-50/70' : 'bg-white'
              }`}
              style={{ gridTemplateColumns: `44px minmax(220px, ${nameColumnWidth}px) 1fr 110px 150px 130px 90px 44px` }}
            >
              <input
                aria-label={`Select ${file.name}`}
                type="checkbox"
                checked={selected}
                onChange={event => {
                  event.stopPropagation();
                  toggleSelected(file.id);
                }}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />

              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50">
                  {getIconForFile(file)}
                </span>
                <button
                  onClick={event => {
                    event.stopPropagation();
                    openFile(file);
                  }}
                  className="min-w-0 text-left"
                >
                  <span className="block truncate font-semibold text-slate-900">{file.name}</span>
                  <span className="block truncate text-xs text-slate-500">{fileKind(file)} • {file.path}</span>
                </button>
                <button
                  aria-label="Resize name column"
                  onMouseDown={startColumnResize}
                  className="ml-auto hidden cursor-col-resize rounded p-1 text-slate-300 hover:text-slate-600 lg:block"
                >
                  <GripVertical className="h-4 w-4" />
                </button>
              </div>

              <span className="hidden truncate text-slate-600 md:block">{file.owner}</span>
              <span className="hidden text-slate-500 lg:block">{file.size}</span>
              <span className="hidden text-slate-500 lg:block">{file.modified}</span>
              <span className="hidden lg:block">{renderFileBadge(file)}</span>
              <span className="hidden text-slate-500 xl:block">{Math.max(1, file.versions?.length || 1)} versions</span>
              <button
                aria-label={`Actions for ${file.name}`}
                onClick={event => {
                  event.stopPropagation();
                  setContextMenu({ file, x: event.clientX, y: event.clientY });
                }}
                className="justify-self-end rounded-xl p-2 text-slate-400 transition hover:bg-white hover:text-slate-700 hover:shadow-sm"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderEmptyExplorer = () => (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-500">
        <Folder className="h-7 w-7" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-slate-950">No items found</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">Try a different filter, upload files, or create a new folder in this workspace.</p>
      <div className="mt-5 flex justify-center gap-2">
        <button onClick={() => setUploadOpen(true)} className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
          Upload files
        </button>
        <button onClick={() => setCreateFolderOpen(true)} className="rounded-2xl border border-[#EAEAEA] px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Create folder
        </button>
      </div>
    </div>
  );

  const renderExplorerPage = () => (
    <main
      onDragEnter={() => setDragActive(true)}
      onDragOver={event => event.preventDefault()}
      onDragLeave={event => {
        if (event.currentTarget === event.target) setDragActive(false);
      }}
      onDrop={onDropFiles}
      className="relative flex min-h-full flex-1 overflow-hidden"
    >
      <section className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          {renderExplorerHeader()}
          <div className="overflow-x-auto">
            {displayedFiles.length === 0 ? renderEmptyExplorer() : viewMode === 'grid' ? renderGridExplorer() : renderListExplorer()}
          </div>
        </div>
      </section>
      {detailsOpen && <DetailsPanel />}
      {dragActive && (
        <div className="pointer-events-none absolute inset-6 z-30 flex items-center justify-center rounded-3xl border-2 border-dashed border-blue-300 bg-blue-50/80">
          <div className="rounded-3xl bg-white px-8 py-6 text-center shadow-xl">
            <UploadCloud className="mx-auto h-9 w-9 text-blue-600" />
            <p className="mt-3 text-base font-semibold text-slate-950">Drop files to upload</p>
            <p className="mt-1 text-sm text-slate-500">They will be added to the current folder queue.</p>
          </div>
        </div>
      )}
    </main>
  );

  const HomeSection = ({
    title,
    action,
    children
  }: {
    title: string;
    action?: React.ReactNode;
    children: React.ReactNode;
  }) => (
    <section className="rounded-3xl border border-[#EAEAEA] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-950">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );

  const renderMiniFileList = (items: FileItem[]) => (
    <div className="space-y-2">
      {items.map(file => (
        <button
          key={file.id}
          onClick={() => {
            setSelectedFile(file);
            setDetailsOpen(true);
            if (isTextFile(file)) setActiveEditorFile(file);
          }}
          className="flex w-full items-center gap-3 rounded-2xl border border-transparent px-2 py-2 text-left transition hover:border-[#EAEAEA] hover:bg-slate-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50">
            {getIconForFile(file)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-slate-900">{file.name}</span>
            <span className="block truncate text-xs text-slate-500">{file.modified} • {file.size}</span>
          </span>
          {file.sharing !== 'Private' && <Users className="h-4 w-4 text-emerald-600" />}
        </button>
      ))}
    </div>
  );

  const renderHomePage = () => (
    <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-700">Good to see you, {user.name.split(' ')[0]}</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-950">Your business file workspace</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Access recent documents, team folders, shared files, and storage insights from one clean workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setUploadOpen(true)} className="flex h-11 items-center gap-2 rounded-2xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
              <UploadCloud className="h-4 w-4" />
              Quick Upload
            </button>
            <button onClick={() => setCreateFolderOpen(true)} className="flex h-11 items-center gap-2 rounded-2xl border border-[#EAEAEA] bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
              <FolderPlus className="h-4 w-4" />
              Create Folder
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Recent files', value: recentFiles.length, icon: Clock3, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Shared items', value: sharedFiles.length, icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Favorites', value: favoriteFiles.length, icon: Star, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Storage used', value: `${storagePercent}%`, icon: HardDrive, color: 'text-slate-700', bg: 'bg-slate-100' }
          ].map(item => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="rounded-3xl border border-[#EAEAEA] bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.bg} ${item.color}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-2xl font-semibold text-slate-950">{item.value}</span>
                </div>
                <p className="mt-4 text-sm font-medium text-slate-600">{item.label}</p>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <HomeSection
            title="Recent Files"
            action={<button onClick={() => setCurrentTab('recent')} className="text-sm font-semibold text-blue-600">View all</button>}
          >
            {renderMiniFileList(recentFiles.slice(0, 5))}
          </HomeSection>

          <HomeSection title="Storage Usage" action={<button onClick={() => setCurrentTab('storage')} className="text-sm font-semibold text-blue-600">Manage</button>}>
            <div className="flex items-center gap-5">
              <div
                className="grid h-28 w-28 shrink-0 place-items-center rounded-full"
                style={{ background: `conic-gradient(#2563eb ${storagePercent * 3.6}deg, #eef2f7 0deg)` }}
              >
                <div className="grid h-20 w-20 place-items-center rounded-full bg-white text-center">
                  <span className="text-xl font-semibold text-slate-950">{storagePercent}%</span>
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-950">{usedStorage} used</p>
                <p className="mt-1 text-sm text-slate-500">of {limitStorage} available on your current workspace plan.</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${storagePercent}%` }} />
                </div>
              </div>
            </div>
          </HomeSection>
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <HomeSection title="Quick Access">
            <div className="grid gap-3 sm:grid-cols-2">
              {quickFolders.map(folder => (
                <button
                  key={folder.id}
                  onClick={() => {
                    setCurrentTab('files');
                    setCurrentPath(combinePath(folder.path, folder.name));
                  }}
                  className="flex items-center gap-3 rounded-2xl border border-[#EAEAEA] p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/40"
                >
                  <Folder className="h-5 w-5 text-amber-500" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">{folder.name}</span>
                    <span className="block text-xs text-slate-500">{folder.size}</span>
                  </span>
                </button>
              ))}
            </div>
          </HomeSection>

          <HomeSection title="Favorites">
            {renderMiniFileList(favoriteFiles)}
          </HomeSection>

          <HomeSection title="Shared With Me">
            {renderMiniFileList(sharedFiles)}
          </HomeSection>
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <HomeSection title="Pinned Projects">
            <div className="space-y-3">
              {['Product Launch', 'Finance Workspace', 'Research Archive'].map((name, index) => (
                <button key={name} onClick={() => setCurrentTab('projects')} className="flex w-full items-center justify-between rounded-2xl border border-[#EAEAEA] px-4 py-3 text-left hover:bg-slate-50">
                  <span>
                    <span className="block text-sm font-semibold text-slate-950">{name}</span>
                    <span className="text-xs text-slate-500">{index + 3} collaborators</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </HomeSection>

          <HomeSection title="Recent Uploads">
            {uploadJobs.length ? (
              <div className="space-y-3">
                {uploadJobs.slice(0, 4).map(job => (
                  <div key={job.id} className="rounded-2xl border border-[#EAEAEA] px-3 py-3">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate font-semibold text-slate-900">{job.name}</span>
                      <span className="text-xs text-slate-500">{job.progress}%</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${job.progress}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Uploads you start will appear here with progress.</p>
            )}
          </HomeSection>

          <HomeSection title="Suggested Files">
            {renderMiniFileList([...favoriteFiles, ...recentFiles].slice(0, 4))}
          </HomeSection>
        </div>

        <HomeSection title="Recent Activity">
          <div className="grid gap-3 md:grid-cols-2">
            {fileNotifications.slice(0, 6).map(log => (
              <div key={log.id} className="rounded-2xl border border-[#EAEAEA] p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-600">
                    <Activity className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{log.action.replaceAll('_', ' ')}</p>
                    <p className="mt-1 text-sm text-slate-500">{log.details}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </HomeSection>
      </div>
    </main>
  );

  const DetailsPanel = () => {
    const [commentText, setCommentText] = useState('');
    const [panelTab, setPanelTab] = useState<'info' | 'versions' | 'permissions' | 'activity' | 'comments'>('info');

    if (!selectedFile) {
      return (
        <aside className="hidden w-80 shrink-0 border-l border-[#EAEAEA] bg-white p-5 xl:block">
          <div className="flex h-full flex-col items-center justify-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-500">
              <Eye className="h-7 w-7" />
            </span>
            <h3 className="mt-4 text-sm font-semibold text-slate-950">Select an item</h3>
            <p className="mt-2 text-sm text-slate-500">Preview, permissions, versions, comments, and activity will appear here.</p>
          </div>
        </aside>
      );
    }

    const activity = auditLogs.filter(log => log.details.toLowerCase().includes(selectedFile.name.toLowerCase())).slice(0, 5);

    return (
      <aside className="hidden w-96 shrink-0 border-l border-[#EAEAEA] bg-white xl:flex xl:flex-col">
        <div className="flex items-center justify-between border-b border-[#EAEAEA] px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-950">Details</h2>
            <p className="text-xs text-slate-500">Preview and collaboration</p>
          </div>
          <button onClick={() => setDetailsOpen(false)} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label="Close details panel">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5">
          <div className="rounded-3xl border border-[#EAEAEA] bg-[#FAFAFA] p-5 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-sm">
              {getIconForFile(selectedFile, 'h-8 w-8')}
            </span>
            <h3 className="mt-4 break-words text-base font-semibold text-slate-950">{selectedFile.name}</h3>
            <p className="mt-1 text-sm text-slate-500">{fileKind(selectedFile)} • {selectedFile.size}</p>
          </div>

          <div className="mt-5 grid grid-cols-5 rounded-2xl border border-[#EAEAEA] bg-white p-1 text-xs font-semibold text-slate-500">
            {[
              ['info', 'Info'],
              ['versions', 'Versions'],
              ['permissions', 'Access'],
              ['activity', 'Activity'],
              ['comments', 'Notes']
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setPanelTab(id as typeof panelTab)}
                className={`rounded-xl px-2 py-2 ${panelTab === id ? 'bg-slate-100 text-slate-950' : 'hover:text-slate-900'}`}
              >
                {label}
              </button>
            ))}
          </div>

          {panelTab === 'info' && (
            <div className="mt-5 space-y-3">
              {[
                ['Owner', selectedFile.owner],
                ['Location', selectedFile.path],
                ['Modified', selectedFile.modified],
                ['Sharing', selectedFile.sharing],
                ['Versions', `${Math.max(1, selectedFile.versions?.length || 1)} saved`]
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between rounded-2xl border border-[#EAEAEA] px-4 py-3 text-sm">
                  <span className="text-slate-500">{label}</span>
                  <span className="max-w-40 truncate font-medium text-slate-900">{value}</span>
                </div>
              ))}
            </div>
          )}

          {panelTab === 'versions' && (
            <div className="mt-5 space-y-3">
              {selectedFile.versions?.length ? (
                selectedFile.versions.map((version, index) => (
                  <div key={`${version.version}-${index}`} className="rounded-2xl border border-[#EAEAEA] p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-950">Version {version.version}</p>
                      <button onClick={() => handleRestoreVersion(selectedFile.id, index)} className="flex items-center gap-1 text-xs font-semibold text-blue-600">
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restore
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{version.modified} by {version.modifiedBy}</p>
                    {version.note && <p className="mt-2 text-xs text-slate-600">{version.note}</p>}
                  </div>
                ))
              ) : (
                <p className="rounded-2xl border border-[#EAEAEA] p-4 text-sm text-slate-500">No previous versions yet. Saving the document creates version history.</p>
              )}
            </div>
          )}

          {panelTab === 'permissions' && (
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-semibold text-slate-950">
                Access level
                <select
                  value={selectedFile.sharing}
                  onChange={event => handleUpdateSharing(selectedFile.id, event.target.value as FileItem['sharing'])}
                  className="mt-2 h-11 w-full rounded-2xl border border-[#EAEAEA] bg-white px-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                >
                  <option value="Private">Private</option>
                  <option value="Shared">Shared</option>
                  <option value="Team">Team</option>
                  <option value="Public">Public link</option>
                </select>
              </label>
              <button onClick={() => setShareFile(selectedFile)} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700">
                <Share2 className="h-4 w-4" />
                Share item
              </button>
            </div>
          )}

          {panelTab === 'activity' && (
            <div className="mt-5 space-y-3">
              {(activity.length ? activity : fileNotifications.slice(0, 4)).map(log => (
                <div key={log.id} className="rounded-2xl border border-[#EAEAEA] p-4">
                  <p className="text-sm font-semibold text-slate-950">{log.action.replaceAll('_', ' ')}</p>
                  <p className="mt-1 text-xs text-slate-500">{log.details}</p>
                  <p className="mt-2 text-xs text-slate-400">{log.timestamp}</p>
                </div>
              ))}
            </div>
          )}

          {panelTab === 'comments' && (
            <div className="mt-5 space-y-4">
              <div className="space-y-3">
                {selectedFile.comments?.length ? (
                  selectedFile.comments.map(comment => (
                    <div key={comment.id} className="rounded-2xl border border-[#EAEAEA] p-4">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                          {comment.avatar}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-950">{comment.user}</p>
                          <p className="text-xs text-slate-500">{comment.timestamp}</p>
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-slate-600">{comment.text}</p>
                    </div>
                  ))
                ) : (
                  <p className="rounded-2xl border border-[#EAEAEA] p-4 text-sm text-slate-500">No comments yet.</p>
                )}
              </div>
              <form
                onSubmit={event => {
                  event.preventDefault();
                  if (!commentText.trim()) return;
                  handleAddComment(selectedFile.id, commentText.trim());
                  setCommentText('');
                }}
                className="space-y-2"
              >
                <textarea
                  value={commentText}
                  onChange={event => setCommentText(event.target.value)}
                  placeholder="Add a comment"
                  className="h-24 w-full rounded-2xl border border-[#EAEAEA] p-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
                <button className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">Post comment</button>
              </form>
            </div>
          )}
        </div>
      </aside>
    );
  };

  const renderStoragePage = () => {
    const recycleBytes = deletedFiles.reduce((sum, file) => sum + file.bytes, 0);
    const versionCount = activeFiles.reduce((sum, file) => sum + (file.versions?.length || 0), 0);

    return (
      <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div>
            <h1 className="text-3xl font-semibold text-slate-950">Storage Analytics</h1>
            <p className="mt-2 text-sm text-slate-500">Understand storage use, cleanup opportunities, version history, and recycle bin impact.</p>
          </div>

          <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
            <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
              <div className="flex flex-col items-center text-center">
                <div
                  className="grid h-52 w-52 place-items-center rounded-full"
                  style={{ background: `conic-gradient(#2563eb ${storagePercent * 3.6}deg, #10b981 ${Math.max(storagePercent, 0) * 3.6}deg ${Math.min(360, storagePercent * 3.6 + 52)}deg, #f1f5f9 0deg)` }}
                >
                  <div className="grid h-36 w-36 place-items-center rounded-full bg-white shadow-sm">
                    <div>
                      <p className="text-4xl font-semibold text-slate-950">{storagePercent}%</p>
                      <p className="mt-1 text-sm text-slate-500">used</p>
                    </div>
                  </div>
                </div>
                <h2 className="mt-6 text-lg font-semibold text-slate-950">{usedStorage} of {limitStorage}</h2>
                <p className="mt-2 text-sm text-slate-500">Workspace storage remains within the current plan limit.</p>
              </div>
            </section>

            <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-950">Storage by Category</h2>
              <div className="mt-5 space-y-4">
                {categoryStats.map(stat => {
                  const pct = user.storageUsed ? Math.max(4, Math.round((stat.bytes / user.storageUsed) * 100)) : 0;
                  return (
                    <div key={stat.category}>
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="font-medium text-slate-700">{stat.category}</span>
                        <span className="text-slate-500">{formatBytes(stat.bytes)}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-blue-600" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <HomeSection title="Largest Files">
              {renderMiniFileList(largestFiles)}
            </HomeSection>

            <HomeSection title="Cleanup Suggestions">
              <div className="space-y-3 text-sm">
                <div className="rounded-2xl border border-[#EAEAEA] p-4">
                  <p className="font-semibold text-slate-950">Review large media files</p>
                  <p className="mt-1 text-slate-500">Images account for {formatBytes(categoryStats.find(stat => stat.category === 'Images')?.bytes || 0)}.</p>
                </div>
                <div className="rounded-2xl border border-[#EAEAEA] p-4">
                  <p className="font-semibold text-slate-950">Empty trash regularly</p>
                  <p className="mt-1 text-slate-500">Trash currently contains {formatBytes(recycleBytes)}.</p>
                </div>
              </div>
            </HomeSection>

            <HomeSection title="Recycle Bin & Versions">
              <div className="space-y-3">
                <div className="rounded-2xl border border-[#EAEAEA] p-4">
                  <p className="text-sm font-semibold text-slate-950">Recycle Bin Usage</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-950">{formatBytes(recycleBytes)}</p>
                  <p className="mt-1 text-sm text-slate-500">{deletedFiles.length} deleted items retained</p>
                </div>
                <div className="rounded-2xl border border-[#EAEAEA] p-4">
                  <p className="text-sm font-semibold text-slate-950">Version Usage</p>
                  <p className="mt-1 text-2xl font-semibold text-slate-950">{versionCount}</p>
                  <p className="mt-1 text-sm text-slate-500">saved document revisions</p>
                </div>
              </div>
            </HomeSection>
          </div>
        </div>
      </main>
    );
  };

  const renderVaultPage = () => (
    <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-slate-950">Vault</h1>
          <p className="mt-2 text-sm text-slate-500">A protected workspace for sensitive business files, credentials, and private records.</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Add Secure Item</h2>
            <form onSubmit={handleAddVaultFile} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Name
                <input
                  value={vaultName}
                  onChange={event => setVaultName(event.target.value)}
                  placeholder="credential-notes.txt"
                  className="mt-2 h-11 w-full rounded-2xl border border-[#EAEAEA] px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Contents
                <textarea
                  value={vaultContent}
                  onChange={event => setVaultContent(event.target.value)}
                  placeholder="Paste sensitive notes here"
                  className="mt-2 h-36 w-full rounded-2xl border border-[#EAEAEA] p-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </label>
              <button className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800">
                Save to Vault
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Vault Items</h2>
            <div className="mt-5 space-y-3">
              {vaultFiles.length ? (
                vaultFiles.map(file => (
                  <div key={file.id} className="flex items-center justify-between gap-4 rounded-2xl border border-[#EAEAEA] p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        <ShieldCheck className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-950">{file.name}</p>
                        <p className="text-xs text-slate-500">{file.size} • private</p>
                      </div>
                    </div>
                    <button onClick={() => handleRemoveVaultFile(file.id)} className="rounded-xl p-2 text-red-600 hover:bg-red-50" aria-label={`Remove ${file.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">No vault items yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );

  const renderSettingsPage = () => (
    <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-slate-950">Settings</h1>
          <p className="mt-2 text-sm text-slate-500">Manage account preferences, security, devices, and workspace defaults.</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Profile</h2>
            <div className="mt-5 flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-900 text-lg font-semibold text-white">
                {initials(user.name)}
              </span>
              <div>
                <p className="text-base font-semibold text-slate-950">{user.name}</p>
                <p className="text-sm text-slate-500">{user.email}</p>
                <p className="mt-2 inline-flex rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">{user.role}</p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-950">Multi-Factor Authentication</h2>
                <p className="mt-2 text-sm text-slate-500">Require a second verification step for this workspace account.</p>
              </div>
              <button
                onClick={handleToggleMFA}
                className={`relative h-7 w-12 rounded-full transition ${user.mfaEnabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
                aria-label="Toggle MFA"
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${user.mfaEnabled ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
          </section>
        </div>

        <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-950">Trusted Devices</h2>
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            {devices.map(device => (
              <div key={device.id} className="rounded-2xl border border-[#EAEAEA] p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-950">{device.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{device.os} • {device.lastActive}</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">{device.syncStatus}</span>
                </div>
                <button onClick={() => handleRemoveDevice(device.id)} className="mt-4 text-sm font-semibold text-red-600 hover:text-red-700">
                  Remove
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );

  const renderAdminPage = () => (
    <main className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-3xl font-semibold text-slate-950">Admin</h1>
          <p className="mt-2 text-sm text-slate-500">Role-based workspace administration, system operations, users, webhooks, and audit history.</p>
        </div>

        <div className="grid gap-6 xl:grid-cols-3">
          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Invite User</h2>
            <form onSubmit={handleAddUser} className="mt-5 space-y-3">
              <input
                value={newUserEmail}
                onChange={event => setNewUserEmail(event.target.value)}
                placeholder="name@company.com"
                className="h-11 w-full rounded-2xl border border-[#EAEAEA] px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
              <button className="rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Send invite</button>
            </form>
          </section>

          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm xl:col-span-2">
            <h2 className="text-base font-semibold text-slate-950">System Operations</h2>
            <p className="mt-1 text-sm text-slate-500">Infrastructure monitoring is intentionally isolated from the file homepage.</p>
            <div className="mt-5 grid gap-3 lg:grid-cols-2">
              {servers.map(server => (
                <div key={server.id} className="rounded-2xl border border-[#EAEAEA] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">{server.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{server.region} • last backup {server.lastBackupTime}</p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        server.status === 'Online'
                          ? 'bg-emerald-50 text-emerald-700'
                          : server.status === 'Alert'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {server.status}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs text-slate-500">
                    <span>CPU {server.cpu}%</span>
                    <span>Memory {server.memory}%</span>
                    <span>Disk {server.disk}%</span>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={() => handleTriggerManualBackup(server.id)} className="rounded-xl border border-[#EAEAEA] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      Create snapshot
                    </button>
                    <button onClick={() => handleTriggerRansomwareRollback(server.id)} className="rounded-xl border border-[#EAEAEA] px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                      Run recovery
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Webhooks</h2>
            <form onSubmit={handleAddWebhook} className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <input value={newWebhookName} onChange={event => setNewWebhookName(event.target.value)} placeholder="Webhook name" className="h-11 rounded-2xl border border-[#EAEAEA] px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              <input value={newWebhookUrl} onChange={event => setNewWebhookUrl(event.target.value)} placeholder="https://example.com/hook" className="h-11 rounded-2xl border border-[#EAEAEA] px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
              <button className="rounded-2xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800">Add</button>
            </form>
            <div className="mt-5 space-y-3">
              {webhooks.map(webhook => (
                <div key={webhook.id} className="flex items-center justify-between gap-4 rounded-2xl border border-[#EAEAEA] p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-950">{webhook.name}</p>
                    <p className="truncate text-xs text-slate-500">{webhook.url}</p>
                  </div>
                  <button onClick={() => handleRemoveWebhook(webhook.id)} className="rounded-xl p-2 text-red-600 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-[#EAEAEA] bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Audit History</h2>
            <div className="mt-5 max-h-[430px] space-y-3 overflow-y-auto pr-1">
              {auditLogs.slice(0, 12).map(log => (
                <div key={log.id} className="rounded-2xl border border-[#EAEAEA] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-950">{log.action.replaceAll('_', ' ')}</p>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        log.status === 'Success'
                          ? 'bg-emerald-50 text-emerald-700'
                          : log.status === 'Warning'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{log.details}</p>
                  <p className="mt-2 text-xs text-slate-400">{log.timestamp}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {alerts.length > 0 && (
          <section className="rounded-3xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-base font-semibold text-amber-950">System Notices</h2>
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
              {alerts.map(alert => (
                <div key={alert.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="text-sm font-semibold text-slate-950">{alert.serverName}</p>
                  <p className="mt-1 text-sm text-slate-600">{alert.message}</p>
                  <button onClick={() => handleClearAlert(alert.id)} className="mt-3 text-sm font-semibold text-amber-700">Dismiss</button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );

  const renderContextMenu = () => {
    if (!contextMenu) return null;
    const file = contextMenu.file;
    return (
      <div
        className="fixed z-50 w-56 overflow-hidden rounded-2xl border border-[#EAEAEA] bg-white py-1.5 shadow-2xl"
        style={{ left: contextMenu.x, top: contextMenu.y }}
        onClick={event => event.stopPropagation()}
      >
        <button onClick={() => openFile(file)} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
          <Eye className="h-4 w-4" /> Open preview
        </button>
        <button onClick={() => setShareFile(file)} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
          <Share2 className="h-4 w-4" /> Share
        </button>
        <button onClick={() => toggleFavorite(file.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
          <Star className="h-4 w-4" /> {favoriteIds.has(file.id) ? 'Remove favorite' : 'Add favorite'}
        </button>
        <button onClick={() => handleToggleSelectiveSync(file.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
          <Download className="h-4 w-4" /> {file.isSelectiveSync ? 'Cloud only' : 'Keep offline'}
        </button>
        <div className="my-1 border-t border-[#F2F2F2]" />
        {currentTab === 'trash' || file.isDeleted ? (
          <>
            <button onClick={() => handleRestoreFile(file.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
              <RotateCcw className="h-4 w-4" /> Restore
            </button>
            <button onClick={() => handlePurgePermanently(file.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50">
              <Trash2 className="h-4 w-4" /> Delete permanently
            </button>
          </>
        ) : (
          <button onClick={() => handleDeleteFile(file.id)} className="flex w-full items-center gap-3 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50">
            <Trash2 className="h-4 w-4" /> Move to trash
          </button>
        )}
      </div>
    );
  };

  const ShareDialog = () => {
    const [inviteEmail, setInviteEmail] = useState('');
    const [role, setRole] = useState<ShareRole>('Viewer');
    const [expiration, setExpiration] = useState('');
    const [passwordEnabled, setPasswordEnabled] = useState(false);
    const [copied, setCopied] = useState(false);

    if (!shareFile) return null;

    const applyShare = () => {
      handleUpdateSharing(shareFile.id, role === 'Owner' ? 'Team' : 'Shared');
      setShareFile(null);
    };

    const copyLink = async () => {
      await navigator.clipboard?.writeText(`https://omnidrive.example/files/${shareFile.id}`);
      setCopied(true);
    };

    return (
      <Modal title="Share" subtitle={shareFile.name} onClose={() => setShareFile(null)}>
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#EAEAEA] bg-[#FAFAFA] p-4">
            <label className="text-sm font-semibold text-slate-950">
              Invite users
              <input
                value={inviteEmail}
                onChange={event => setInviteEmail(event.target.value)}
                placeholder="name@company.com"
                className="mt-2 h-11 w-full rounded-2xl border border-[#EAEAEA] bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </label>
            <label className="mt-4 block text-sm font-semibold text-slate-950">
              Role
              <select
                value={role}
                onChange={event => setRole(event.target.value as ShareRole)}
                className="mt-2 h-11 w-full rounded-2xl border border-[#EAEAEA] bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              >
                {roleOptions.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="rounded-2xl border border-[#EAEAEA] p-4 text-sm font-semibold text-slate-950">
              <span className="flex items-center gap-2"><Calendar className="h-4 w-4 text-slate-500" /> Expiration date</span>
              <input
                type="date"
                value={expiration}
                onChange={event => setExpiration(event.target.value)}
                className="mt-3 h-10 w-full rounded-xl border border-[#EAEAEA] px-3 text-sm outline-none focus:border-blue-500"
              />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-[#EAEAEA] p-4 text-sm font-semibold text-slate-950">
              <span className="flex items-center gap-2"><Lock className="h-4 w-4 text-slate-500" /> Password</span>
              <input
                type="checkbox"
                checked={passwordEnabled}
                onChange={event => setPasswordEnabled(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>
          </div>

          <div className="rounded-2xl border border-[#EAEAEA] p-4">
            <p className="text-sm font-semibold text-slate-950">Link access</p>
            <div className="mt-3 flex items-center gap-2 rounded-2xl bg-slate-50 p-2">
              <Link className="h-4 w-4 shrink-0 text-slate-500" />
              <span className="min-w-0 flex-1 truncate text-sm text-slate-500">omnidrive.example/files/{shareFile.id}</span>
              <button onClick={copyLink} className="rounded-xl bg-white px-3 py-2 text-xs font-semibold text-blue-600 shadow-sm">
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setShareFile(null)} className="rounded-2xl border border-[#EAEAEA] px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button onClick={applyShare} className="rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Share
            </button>
          </div>
        </div>
      </Modal>
    );
  };

  const UploadModal = () => {
    if (!uploadOpen) return null;

    return (
      <Modal title="Upload Files" subtitle="Drag files, add folders, and manage the upload queue." onClose={() => setUploadOpen(false)}>
        <div className="space-y-5">
          <div
            onDragOver={event => event.preventDefault()}
            onDrop={event => {
              event.preventDefault();
              if (event.dataTransfer.files.length) handleFilesSelected(event.dataTransfer.files);
            }}
            className="rounded-3xl border-2 border-dashed border-slate-300 bg-[#FAFAFA] px-6 py-10 text-center"
          >
            <UploadCloud className="mx-auto h-10 w-10 text-blue-600" />
            <p className="mt-3 text-base font-semibold text-slate-950">Drop files here</p>
            <p className="mt-1 text-sm text-slate-500">Documents, images, folders, and business assets are supported.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button onClick={() => fileInputRef.current?.click()} className="rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                Browse files
              </button>
              <button onClick={() => fileInputRef.current?.click()} className="rounded-2xl border border-[#EAEAEA] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                Folder upload
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={event => {
                if (event.target.files) handleFilesSelected(event.target.files);
                event.currentTarget.value = '';
              }}
            />
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-950">Queue</h3>
              {uploadJobs.length > 0 && (
                <button onClick={() => setUploadJobs([])} className="text-sm font-semibold text-slate-500 hover:text-slate-900">
                  Clear completed
                </button>
              )}
            </div>
            <div className="max-h-72 space-y-3 overflow-y-auto">
              {uploadJobs.length ? (
                uploadJobs.map(job => (
                  <div key={job.id} className="rounded-2xl border border-[#EAEAEA] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-950">{job.name}</p>
                        <p className="text-xs text-slate-500">{job.size} • {job.status}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        {job.status === 'paused' ? (
                          <button onClick={() => setUploadJobs(prev => prev.map(item => item.id === job.id ? { ...item, status: 'uploading' } : item))} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Resume upload">
                            <Play className="h-4 w-4" />
                          </button>
                        ) : (
                          <button onClick={() => setUploadJobs(prev => prev.map(item => item.id === job.id ? { ...item, status: 'paused' } : item))} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Pause upload">
                            <Pause className="h-4 w-4" />
                          </button>
                        )}
                        <button onClick={() => setUploadJobs(prev => prev.filter(item => item.id !== job.id))} className="rounded-xl p-2 text-red-600 hover:bg-red-50" aria-label="Cancel upload">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${job.status === 'complete' ? 'bg-emerald-500' : 'bg-blue-600'}`} style={{ width: `${job.progress}%` }} />
                    </div>
                  </div>
                ))
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No uploads in queue.</p>
              )}
            </div>
          </div>
        </div>
      </Modal>
    );
  };

  const CreateFolderModal = () => {
    if (!createFolderOpen) return null;

    return (
      <Modal title="Create Folder" subtitle={`Location: ${currentPath}`} onClose={() => setCreateFolderOpen(false)}>
        <form onSubmit={handleCreateFolderSubmit} className="space-y-5">
          <label className="block text-sm font-semibold text-slate-950">
            Folder name
            <input
              value={folderName}
              onChange={event => setFolderName(event.target.value)}
              autoFocus
              placeholder="New workspace folder"
              className="mt-2 h-11 w-full rounded-2xl border border-[#EAEAEA] px-3 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateFolderOpen(false)} className="rounded-2xl border border-[#EAEAEA] px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </button>
            <button className="rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Create
            </button>
          </div>
        </form>
      </Modal>
    );
  };

  const Modal = ({
    title,
    subtitle,
    onClose,
    children
  }: {
    title: string;
    subtitle?: string;
    onClose: () => void;
    children: React.ReactNode;
  }) => (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl border border-[#EAEAEA] bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#EAEAEA] px-6 py-5">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
            {subtitle && <p className="mt-1 truncate text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button onClick={onClose} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label={`Close ${title}`}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[calc(90vh-90px)] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );

  const EnterpriseEditor = () => {
    const [content, setContent] = useState(activeEditorFile?.content || '');
    const [commentText, setCommentText] = useState('');
    const [saveStatus, setSaveStatus] = useState<'Saved' | 'Unsaved' | 'Saving'>('Saved');
    const [aiPrompt, setAiPrompt] = useState('');
    const [aiResult, setAiResult] = useState('');
    const [generating, setGenerating] = useState(false);

    if (!activeEditorFile) return null;

    const save = () => {
      setSaveStatus('Saving');
      window.setTimeout(() => {
        handleSaveDocument(activeEditorFile.id, content, 'Manual revision saved');
        setSaveStatus('Saved');
      }, 500);
    };

    const generate = async () => {
      if (!aiPrompt.trim()) return;
      setGenerating(true);
      setAiResult('');
      try {
        const response = await fetch('/api/ai/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: aiPrompt, context: content })
        });
        const data = await response.json();
        setAiResult(data.generated || 'No output produced.');
      } catch {
        setAiResult('AI generation is unavailable right now.');
      } finally {
        setGenerating(false);
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#FAFAFA]">
        <header className="flex items-center justify-between border-b border-[#EAEAEA] bg-white px-4 py-3 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setActiveEditorFile(null)} className="rounded-xl p-2 text-slate-600 hover:bg-slate-100" aria-label="Back to files">
              <ChevronRight className="h-5 w-5 rotate-180" />
            </button>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-950">{activeEditorFile.name}</h1>
              <p className="text-xs text-slate-500">Collaborative editor • {saveStatus}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden items-center -space-x-2 sm:flex">
              {['MM', 'SJ', 'DM'].map(label => (
                <span key={label} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-xs font-semibold text-white">
                  {label}
                </span>
              ))}
            </div>
            <button onClick={save} className="rounded-2xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Save Revision
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <main className="flex-1 overflow-y-auto p-4 lg:p-8">
            <div className="mx-auto max-w-4xl rounded-3xl border border-[#EAEAEA] bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-[#EAEAEA] px-5 py-3 text-sm text-slate-500">
                <span>Document body</span>
                <span>{content.split('\n').length} lines</span>
              </div>
              <textarea
                value={content}
                onChange={event => {
                  setContent(event.target.value);
                  setSaveStatus('Unsaved');
                }}
                className="min-h-[65vh] w-full resize-none rounded-b-3xl p-6 text-sm leading-7 text-slate-800 outline-none"
                placeholder="Start writing..."
              />
            </div>
          </main>

          <aside className="hidden w-96 shrink-0 overflow-y-auto border-l border-[#EAEAEA] bg-white p-5 xl:block">
            <section className="rounded-3xl border border-[#EAEAEA] p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <Sparkles className="h-4 w-4 text-blue-600" />
                Writing Assistant
              </h2>
              <textarea
                value={aiPrompt}
                onChange={event => setAiPrompt(event.target.value)}
                placeholder="Ask for a summary, rewrite, checklist, or draft..."
                className="mt-3 h-24 w-full rounded-2xl border border-[#EAEAEA] p-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
              <button onClick={generate} disabled={generating} className="mt-3 w-full rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {generating ? 'Generating...' : 'Ask Assistant'}
              </button>
              {aiResult && (
                <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-sm text-slate-700">
                  <p className="whitespace-pre-wrap">{aiResult}</p>
                  <button onClick={() => setContent(prev => `${prev}\n\n${aiResult}`)} className="mt-3 text-sm font-semibold text-blue-600">
                    Insert into document
                  </button>
                </div>
              )}
            </section>

            <section className="mt-5 rounded-3xl border border-[#EAEAEA] p-4">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                <MessageSquare className="h-4 w-4 text-slate-600" />
                Comments
              </h2>
              <div className="mt-3 space-y-3">
                {activeEditorFile.comments?.map(comment => (
                  <div key={comment.id} className="rounded-2xl bg-slate-50 p-3">
                    <p className="text-sm font-semibold text-slate-950">{comment.user}</p>
                    <p className="mt-1 text-sm text-slate-600">{comment.text}</p>
                  </div>
                ))}
              </div>
              <form
                onSubmit={event => {
                  event.preventDefault();
                  if (!commentText.trim()) return;
                  handleAddComment(activeEditorFile.id, commentText.trim());
                  setCommentText('');
                }}
                className="mt-4 flex gap-2"
              >
                <input
                  value={commentText}
                  onChange={event => setCommentText(event.target.value)}
                  placeholder="Add comment"
                  className="min-w-0 flex-1 rounded-2xl border border-[#EAEAEA] px-3 text-sm outline-none focus:border-blue-500"
                />
                <button className="rounded-2xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white">Post</button>
              </form>
            </section>
          </aside>
        </div>
      </div>
    );
  };

  const renderCurrentView = () => {
    if (currentTab === 'home') return renderHomePage();
    if (currentTab === 'storage') return renderStoragePage();
    if (currentTab === 'vault') return renderVaultPage();
    if (currentTab === 'settings') return renderSettingsPage();
    if (currentTab === 'admin') return renderAdminPage();
    return renderExplorerPage();
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans text-slate-900">
      {renderTopBar()}
      {renderMobileNav()}
      <div className="flex h-[calc(100vh-69px)] overflow-hidden">
        {renderSidebar()}
        {renderCurrentView()}
      </div>

      <div className="fixed bottom-4 right-4 z-30 flex gap-2 md:hidden">
        <button onClick={() => setUploadOpen(true)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg" aria-label="Upload">
          <UploadCloud className="h-5 w-5" />
        </button>
        <button onClick={() => setCreateFolderOpen(true)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg" aria-label="Create folder">
          <FolderPlus className="h-5 w-5" />
        </button>
      </div>

      {renderContextMenu()}
      <ShareDialog />
      <UploadModal />
      <CreateFolderModal />
      <EnterpriseEditor />

      <button
        onClick={handleQuickDocument}
        className="sr-only"
        aria-label="Create quick document"
      >
        Create quick document
      </button>
    </div>
  );
}
