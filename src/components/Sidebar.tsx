/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Home, Folder, Users, Trash2, Shield, LayoutDashboard, Terminal, FolderPlus, FileText, Upload, Diamond, Plus } from 'lucide-react';
import { UserAccount } from '../types';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  user: UserAccount;
  onCreateFolder: (name: string) => void;
  onCreateFile: (name: string, content: string, type: 'folder' | 'document' | 'image' | 'config' | 'log') => void;
}

export default function Sidebar({
  currentTab,
  setCurrentTab,
  user,
  onCreateFolder,
  onCreateFile
}: SidebarProps) {
  const [showCreateDropdown, setShowCreateDropdown] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Storage calculations
  const storageLimitGB = (user.storageLimit / (1024 * 1024 * 1024)).toFixed(1);
  const storageUsedGB = (user.storageUsed / (1024 * 1024 * 1024)).toFixed(1);
  const storagePercentage = ((user.storageUsed / user.storageLimit) * 100).toFixed(0);

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFolderName.trim()) {
      onCreateFolder(newFolderName.trim());
      setNewFolderName('');
      setShowFolderModal(false);
    }
  };

  const createQuickFile = (name: string, type: 'document' | 'config' | 'log') => {
    let baseContent = '';
    if (type === 'document') {
      baseContent = `## New Document: ${name}\nCreated: ${new Date().toLocaleDateString()}\n\nStart typing your content here...`;
    } else if (type === 'config') {
      baseContent = `{\n  "name": "${name}",\n  "status": "active",\n  "version": "1.0.0"\n}`;
    } else {
      baseContent = `[${new Date().toISOString()}] INFO: New system sync log initialized for node backups.`;
    }
    onCreateFile(name, baseContent, type);
    setShowCreateDropdown(false);
  };

  return (
    <aside className="w-64 bg-[#0c0c0e] border-r border-[#232328] flex flex-col justify-between h-[calc(100vh-3.5rem)] text-gray-300 select-none">
      <div className="p-4 flex-1 overflow-y-auto">
        {/* User Greeting */}
        <div className="mb-4">
          <div className="text-[11px] text-gray-500 font-semibold tracking-wider uppercase">Active Account</div>
          <div className="text-sm font-bold text-gray-100 truncate mt-0.5">{user.name}</div>
        </div>

        {/* Create or Upload Button */}
        <div className="relative mb-6">
          <button
            onClick={() => setShowCreateDropdown(!showCreateDropdown)}
            className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-[#005a9e] hover:bg-[#106ebe] active:bg-[#004b87] text-white rounded-full font-medium text-sm transition-all shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create or upload</span>
          </button>

          {showCreateDropdown && (
            <div className="absolute left-0 mt-2 w-full bg-[#16161a] border border-[#232328] rounded-xl shadow-xl py-1.5 z-40 text-xs text-left">
              <button
                onClick={() => {
                  setShowFolderModal(true);
                  setShowCreateDropdown(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all"
              >
                <FolderPlus className="w-4 h-4 text-[#e8a32a]" />
                <span>New folder</span>
              </button>
              
              <button
                onClick={() => createQuickFile('Untitled Document.docx', 'document')}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all"
              >
                <FileText className="w-4 h-4 text-blue-500" />
                <span>Word Document (.docx)</span>
              </button>

              <button
                onClick={() => createQuickFile('server_config.json', 'config')}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all"
              >
                <FileText className="w-4 h-4 text-emerald-500" />
                <span>JSON Config (.json)</span>
              </button>

              <button
                onClick={() => createQuickFile('daemon_backup.log', 'log')}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all"
              >
                <FileText className="w-4 h-4 text-indigo-400" />
                <span>Log File (.log)</span>
              </button>

              <div className="h-px bg-[#232328] my-1" />

              <div className="relative">
                <label className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all cursor-pointer">
                  <Upload className="w-4 h-4 text-purple-400" />
                  <span>Upload Simulated File</span>
                  <input
                    type="file"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const file = e.target.files[0];
                        // Simulate reading file
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          const text = (event.target?.result as string) || `Simulated backup logs or image bytes of ${file.name}`;
                          const isImg = file.type.startsWith('image/');
                          onCreateFile(file.name, text, isImg ? 'image' : 'document');
                        };
                        reader.readAsText(file);
                        setShowCreateDropdown(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Navigation */}
        <div className="space-y-1 mb-6">
          <button
            onClick={() => setCurrentTab('home')}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
              currentTab === 'home'
                ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
            }`}
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </button>

          <button
            onClick={() => setCurrentTab('files')}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
              currentTab === 'files'
                ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
            }`}
          >
            <Folder className="w-4 h-4" />
            <span>My files</span>
          </button>

          <button
            onClick={() => setCurrentTab('shared')}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
              currentTab === 'shared'
                ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Shared</span>
          </button>

          <button
            onClick={() => setCurrentTab('recycle-bin')}
            className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
              currentTab === 'recycle-bin'
                ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
            }`}
          >
            <Trash2 className="w-4 h-4" />
            <span>Recycle bin</span>
          </button>
        </div>

        {/* Browse Files By Section */}
        <div className="mb-4">
          <div className="text-[10px] text-gray-500 font-bold px-3 tracking-wider uppercase mb-2">Browse files by</div>
          
          <div className="space-y-1">
            {/* Server Nodes (Telemetry Monitor) */}
            <button
              onClick={() => setCurrentTab('servers')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
                currentTab === 'servers'
                  ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                  : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-blue-400" />
              <span>Server Nodes Telemetry</span>
              <span className="absolute right-3 w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
            </button>

            {/* Personal Vault */}
            <button
              onClick={() => setCurrentTab('vault')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
                currentTab === 'vault'
                  ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                  : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4 text-[#e8a32a]" />
              <span>Personal Vault</span>
            </button>

            {/* Admin Center */}
            <button
              onClick={() => setCurrentTab('admin')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
                currentTab === 'admin'
                  ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                  : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
              }`}
            >
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>Admin Center</span>
            </button>

            {/* Developer Console */}
            <button
              onClick={() => setCurrentTab('developer')}
              className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold rounded-lg transition-all relative ${
                currentTab === 'developer'
                  ? 'bg-[#1c1c22] text-white border-l-2 border-[#005a9e]'
                  : 'text-gray-400 hover:bg-[#16161a] hover:text-white'
              }`}
            >
              <Terminal className="w-4 h-4 text-purple-400" />
              <span>Developer & Graph API</span>
            </button>
          </div>
        </div>
      </div>

      {/* Storage and Upgrade Block */}
      <div className="p-4 border-t border-[#232328] bg-[#0c0c0e]">
        {/* Promotion */}
        <div className="bg-[#16161a] border border-[#232328] rounded-xl p-3 mb-4 text-xs text-gray-400">
          <p className="font-semibold text-gray-200 flex items-center gap-1.5 mb-1">
            <Diamond className="w-4 h-4 text-[#3b82f6]" />
            Get secure storage
          </p>
          <p className="text-[11px] leading-relaxed mb-2.5">Get 1 TB of cloud file storage for server backups.</p>
          <button
            onClick={() => setCurrentTab('admin')}
            className="w-full py-1.5 px-3 bg-[#1e293b] hover:bg-[#334155] text-[#60a5fa] font-semibold rounded-lg text-center transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Diamond className="w-3.5 h-3.5" />
            <span>Buy storage</span>
          </button>
        </div>

        {/* Capacity Bar */}
        <div>
          <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
            <span>Storage Capacity</span>
            <span className="font-semibold text-gray-200">{storagePercentage}% Used</span>
          </div>
          <div className="w-full bg-[#1e1e24] h-1.5 rounded-full overflow-hidden mb-1.5">
            <div
              className="bg-[#3b82f6] h-full rounded-full transition-all duration-500"
              style={{ width: `${storagePercentage}%` }}
            />
          </div>
          <div className="text-[10px] text-gray-500 font-mono">
            {storageUsedGB} GB used of {storageLimitGB} GB
          </div>
        </div>
      </div>

      {/* Folder Creation Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#16161a] border border-[#232328] rounded-2xl max-w-sm w-full overflow-hidden text-sm">
            <form onSubmit={handleCreateFolderSubmit}>
              <div className="p-5">
                <h3 className="text-base font-bold text-gray-100 mb-4">Create New Folder</h3>
                <input
                  type="text"
                  required
                  placeholder="Enter folder name..."
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full bg-[#202026] border border-[#2c2c36] rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#3b82f6]"
                  autoFocus
                />
              </div>
              <div className="bg-[#0c0c0e] px-5 py-3 flex justify-end gap-2 border-t border-[#232328]">
                <button
                  type="button"
                  onClick={() => setShowFolderModal(false)}
                  className="px-3.5 py-1.5 hover:bg-[#1c1c22] text-gray-400 hover:text-white rounded-lg transition-colors text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-[#005a9e] hover:bg-[#106ebe] text-white rounded-lg transition-colors text-xs font-semibold cursor-pointer"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </aside>
  );
}
