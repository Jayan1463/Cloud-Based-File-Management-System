/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileItem } from '../types';
import { Folder, FileText, Image, Users, Lock, ChevronRight, HelpCircle, ArrowRight, Star, MoreVertical, Eye, Edit, Trash2, CloudCheck, CloudLightning, Sparkles, AlertCircle, RefreshCw } from 'lucide-react';

interface FileDriveProps {
  files: FileItem[];
  currentPath: string;
  onNavigatePath: (path: string) => void;
  selectedFile: FileItem | null;
  onSelectFile: (file: FileItem | null) => void;
  onDeleteFile: (fileId: string) => void;
  onRestoreFile: (fileId: string) => void;
  onPurgePermanently: (fileId: string) => void;
  onToggleSelectiveSync: (fileId: string) => void;
  onOpenEditor: (file: FileItem) => void;
  currentTab: string; // 'home' | 'files' | 'shared' | 'recycle-bin'
  searchQuery: string;
  aiSearchResults: any[] | null;
  aiSearchSummary: string | null;
}

export default function FileDrive({
  files,
  currentPath,
  onNavigatePath,
  selectedFile,
  onSelectFile,
  onDeleteFile,
  onRestoreFile,
  onPurgePermanently,
  onToggleSelectiveSync,
  onOpenEditor,
  currentTab,
  searchQuery,
  aiSearchResults,
  aiSearchSummary
}: FileDriveProps) {
  const [sortField, setSortField] = useState<'name' | 'modified' | 'bytes'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // Filter files based on current tab and path
  const getFilteredFiles = () => {
    // If we have AI search results active, bypass path filter
    if (searchQuery && aiSearchResults) {
      const matchIds = aiSearchResults.map(r => r.id);
      return files.filter(f => matchIds.includes(f.id) && !f.isDeleted);
    }

    // Standard Tab Filters
    switch (currentTab) {
      case 'recycle-bin':
        return files.filter(f => f.isDeleted);
      case 'shared':
        return files.filter(f => (f.sharing === 'Shared' || f.sharing === 'Public' || f.sharing === 'Team') && !f.isDeleted);
      case 'home':
        // Show all recent files (modified in 2026 or doc-1/doc-2)
        return files.filter(f => !f.isDeleted && f.type !== 'folder').slice(0, 5);
      case 'files':
      default:
        // Filter by folder path
        return files.filter(f => f.path === currentPath && !f.isDeleted && !f.isVault);
    }
  };

  const filteredFiles = getFilteredFiles();

  // Sorting
  const sortedFiles = [...filteredFiles].sort((a, b) => {
    // Folders always go first
    if (a.type === 'folder' && b.type !== 'folder') return -1;
    if (a.type !== 'folder' && b.type === 'folder') return 1;

    let valA: any = a[sortField];
    let valB: any = b[sortField];

    if (sortField === 'name') {
      valA = a.name.toLowerCase();
      valB = b.name.toLowerCase();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  const toggleSort = (field: 'name' | 'modified' | 'bytes') => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getFileIcon = (file: FileItem) => {
    if (file.type === 'folder') {
      return <Folder className="w-5 h-5 text-amber-500 fill-amber-500/10" />;
    } else if (file.type === 'image') {
      return <Image className="w-5 h-5 text-sky-400" />;
    } else {
      // word doc, sh scripts, config json
      const ext = file.extension || 'txt';
      if (ext === 'docx') {
        return <FileText className="w-5 h-5 text-blue-500" />;
      } else if (ext === 'json' || ext === 'sh') {
        return <FileText className="w-5 h-5 text-emerald-500" />;
      } else {
        return <FileText className="w-5 h-5 text-gray-400" />;
      }
    }
  };

  const renderBreadcrumbs = () => {
    if (currentTab !== 'files') return null;
    
    const parts = currentPath.split('/').filter(p => p);
    return (
      <div className="flex items-center gap-1.5 text-xs text-gray-500 font-medium mb-4">
        <button onClick={() => onNavigatePath('/')} className="hover:text-white transition-colors">
          My files
        </button>
        {parts.map((part, idx) => {
          const pathString = '/' + parts.slice(0, idx + 1).join('/');
          return (
            <React.Fragment key={idx}>
              <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
              <button onClick={() => onNavigatePath(pathString)} className="hover:text-white transition-colors truncate max-w-[120px]">
                {part}
              </button>
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex-1 bg-[#111115] text-gray-300 flex flex-col h-full select-none overflow-y-auto">
      
      {/* File Drive Contents wrapper */}
      <div className="p-6 flex-1 flex flex-col">
        {/* Header Heading */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold text-gray-100 tracking-tight">
            {currentTab === 'recycle-bin' ? 'Recycle bin' :
             currentTab === 'shared' ? 'Shared files' :
             currentTab === 'home' ? 'Home Activity' :
             currentPath === '/' ? 'My files' : currentPath.split('/').pop()}
          </h2>
          
          <div className="flex items-center gap-4 text-xs">
            <button
              onClick={() => toggleSort('name')}
              className="text-gray-500 hover:text-white transition-colors font-medium flex items-center gap-0.5"
            >
              Sort {sortField === 'name' ? (sortOrder === 'asc' ? '↑' : '↓') : ''}
            </button>
            <span className="text-gray-700">|</span>
            <span className="text-gray-500 font-mono text-[10px]">
              Files On-Demand Activated
            </span>
          </div>
        </div>

        {/* Render path breadcrumbs */}
        {renderBreadcrumbs()}

        {/* AI Intelligent Semantic Search Result feedback (Feature 11 & 16) */}
        {searchQuery && (
          <div className="mb-5 bg-[#171520] border border-purple-500/20 rounded-2xl p-4 space-y-2">
            <div className="flex items-center gap-2 text-purple-400 font-bold text-xs">
              <Sparkles className="w-4 h-4 animate-pulse" />
              <span>Gemini Semantic Search Results</span>
            </div>
            {aiSearchSummary && (
              <p className="text-xs text-gray-300 leading-normal font-sans italic">{aiSearchSummary}</p>
            )}
            <div className="text-[10px] text-purple-300/60 font-mono">
              Query: "{searchQuery}" • showing relevant semantic matches from DB
            </div>
          </div>
        )}

        {/* Empty States */}
        {sortedFiles.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-12 border border-dashed border-[#232328] rounded-2xl my-4">
            <Folder className="w-12 h-12 text-gray-600 mb-4" />
            <h3 className="text-sm font-bold text-gray-200">No items found</h3>
            <p className="text-xs text-gray-500 max-w-[280px] mt-1.5 leading-relaxed">
              This directory or query filter is empty. Register sync daemons or upload logs to populate telemetry documents.
            </p>
          </div>
        ) : (
          /* Main files Table */
          <div className="bg-[#16161a] border border-[#232328] rounded-2xl overflow-hidden shadow-lg">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#232328] bg-[#0c0c0e] text-gray-500 font-semibold select-none">
                  <th className="p-3.5 pl-4">Name</th>
                  <th className="p-3.5">Modified</th>
                  <th className="p-3.5">File size</th>
                  <th className="p-3.5">Sharing status</th>
                  <th className="p-3.5 text-right pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232328]/50">
                {sortedFiles.map((file) => {
                  const isSelected = selectedFile?.id === file.id;
                  
                  // Extract semantic relevance if search is active
                  const searchItem = searchQuery && aiSearchResults?.find(r => r.id === file.id);
                  const relevance = searchItem?.relevance || null;
                  const snippet = searchItem?.snippet || null;

                  return (
                    <tr
                      key={file.id}
                      onClick={() => onSelectFile(isSelected ? null : file)}
                      className={`hover:bg-[#1f1f26] cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#1e1e24]' : ''
                      }`}
                    >
                      {/* Name cell */}
                      <td className="p-3 pl-4">
                        <div className="flex items-center gap-3">
                          {getFileIcon(file)}
                          <div className="max-w-[200px] sm:max-w-[300px] truncate">
                            <span
                              onClick={(e) => {
                                if (file.type === 'folder') {
                                  e.stopPropagation();
                                  onNavigatePath(currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`);
                                  onSelectFile(null);
                                } else if (file.type === 'document' || file.type === 'config' || file.type === 'log') {
                                  e.stopPropagation();
                                  onOpenEditor(file);
                                }
                              }}
                              className="font-semibold text-gray-200 hover:text-[#60a5fa] hover:underline"
                            >
                              {file.name}
                            </span>
                            
                            {/* Semantic search match description snippet */}
                            {relevance && (
                              <div className="text-[10px] text-purple-400 font-mono mt-1 flex items-center gap-1">
                                <Sparkles className="w-3 h-3 shrink-0" />
                                <span>Match Relevance: {relevance}</span>
                              </div>
                            )}
                            {snippet && (
                              <div className="text-[10px] text-gray-500 italic truncate font-sans mt-0.5">
                                "{snippet}"
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Date cell */}
                      <td className="p-3 text-gray-400 font-medium">
                        {file.modified}
                      </td>

                      {/* Size cell */}
                      <td className="p-3 text-gray-500 font-mono">
                        {file.size}
                      </td>

                      {/* Sharing status cell */}
                      <td className="p-3">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          file.sharing === 'Private' ? 'bg-[#1e293b] text-[#60a5fa] border-[#3b82f6]/20' :
                          file.sharing === 'Team' ? 'bg-indigo-950/20 text-indigo-400 border-indigo-500/10' :
                          'bg-emerald-950/20 text-emerald-400 border-emerald-500/10'
                        }`}>
                          {file.sharing === 'Private' ? <Lock className="w-2.5 h-2.5" /> : <Users className="w-2.5 h-2.5" />}
                          <span>{file.sharing}</span>
                        </span>
                      </td>

                      {/* Actions cell */}
                      <td className="p-3 text-right pr-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          {/* Files On-Demand Sync toggle */}
                          {file.type === 'folder' && (
                            <button
                              onClick={() => onToggleSelectiveSync(file.id)}
                              className="p-1 hover:bg-[#25252d] text-gray-500 hover:text-white rounded transition-colors"
                              title={file.isSelectiveSync ? "Synced locally (Selective Sync active)" : "Files On-Demand (Cloud-only)"}
                            >
                              {file.isSelectiveSync ? (
                                <CloudCheck className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <CloudLightning className="w-3.5 h-3.5 text-sky-400" />
                              )}
                            </button>
                          )}

                          {currentTab === 'recycle-bin' ? (
                            <>
                              <button
                                onClick={() => onRestoreFile(file.id)}
                                className="px-2 py-1 bg-blue-950/30 text-blue-400 hover:bg-blue-900 border border-blue-500/10 rounded font-semibold text-[10px]"
                                title="Restore to original folder"
                              >
                                Restore
                              </button>
                              <button
                                onClick={() => onPurgePermanently(file.id)}
                                className="p-1 text-gray-600 hover:text-red-400 transition-colors"
                                title="Purge permanently"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              {(file.type === 'document' || file.type === 'config' || file.type === 'log') && (
                                <button
                                  onClick={() => onOpenEditor(file)}
                                  className="p-1 hover:bg-[#25252d] text-gray-400 hover:text-[#60a5fa] rounded transition-colors"
                                  title="Edit cooperatively"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => onDeleteFile(file.id)}
                                className="p-1 hover:bg-red-950/20 text-gray-500 hover:text-red-400 rounded transition-colors"
                                title="Send to Recycle Bin"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recycle Bin Diagnostic (Feature 10) */}
      {currentTab === 'recycle-bin' && sortedFiles.length > 0 && (
        <div className="mx-6 mb-6 p-4 bg-red-950/10 border border-red-500/20 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-xs">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <div>
              <div className="font-bold text-gray-200">Second-Stage Recycle Bin Active</div>
              <div className="text-gray-500 mt-0.5">Corporate SLA provides a 93-day recovery window for database snapshots.</div>
            </div>
          </div>
          <button
            onClick={() => sortedFiles.forEach(f => onPurgePermanently(f.id))}
            className="px-3 py-1.5 bg-red-900 hover:bg-red-800 text-white rounded-lg text-xs font-bold transition-all"
          >
            Empty Recycle Bin
          </button>
        </div>
      )}
    </div>
  );
}
