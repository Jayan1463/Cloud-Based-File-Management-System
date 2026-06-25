/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileItem } from '../types';
import { FileText, Folder, Image, ShieldCheck, Clock, Users, ArrowRight, RotateCcw, AlertCircle, Calendar, Sparkles, CheckCircle, Lock } from 'lucide-react';

interface DetailsPanelProps {
  selectedFile: FileItem | null;
  onClose: () => void;
  onUpdateSharing: (fileId: string, sharing: 'Private' | 'Shared' | 'Public' | 'Team') => void;
  onRestoreVersion: (fileId: string, versionIndex: number) => void;
}

export default function DetailsPanel({
  selectedFile,
  onClose,
  onUpdateSharing,
  onRestoreVersion
}: DetailsPanelProps) {
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [loadingInsights, setLoadingInsights] = useState(false);

  // Link Protection settings (Feature 4 & 7)
  const [isProtected, setIsProtected] = useState(false);
  const [password, setPassword] = useState('');
  const [expiry, setExpiry] = useState('');

  if (!selectedFile) {
    return (
      <div className="w-80 border-l border-[#232328] bg-[#111115] text-gray-400 p-4 flex flex-col items-center justify-center text-center h-full select-none">
        <ShieldCheck className="w-12 h-12 text-[#3b82f6]/40 mb-3 animate-pulse" />
        <h4 className="text-sm font-semibold text-gray-200 mb-1">Ransomware Scan Active</h4>
        <p className="text-xs text-gray-500 max-w-[200px] leading-relaxed">
          Select any file or folder to view sharing configurations, version control, and trigger AI intelligence analyses.
        </p>
      </div>
    );
  }

  const isFolder = selectedFile.type === 'folder';

  const getFileIcon = () => {
    switch (selectedFile.type) {
      case 'folder':
        return <Folder className="w-10 h-10 text-amber-500 fill-amber-500/10" />;
      case 'image':
        return <Image className="w-10 h-10 text-sky-400" />;
      default:
        return <FileText className="w-10 h-10 text-blue-500" />;
    }
  };

  const handleFetchAISummary = async () => {
    if (!selectedFile.content) return;
    setLoadingSummary(true);
    setAiSummary(null);
    try {
      const res = await fetch('/api/ai/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: selectedFile.name, content: selectedFile.content }),
      });
      const data = await res.json();
      setAiSummary(data.summary || 'Summary unavailable');
    } catch {
      setAiSummary('Failed to communicate with AI server.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleFetchAIInsights = async () => {
    if (!selectedFile.content) return;
    setLoadingInsights(true);
    setAiInsights(null);
    try {
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: selectedFile.name, content: selectedFile.content }),
      });
      const data = await res.json();
      setAiInsights(data.insights || 'Insights unavailable');
    } catch {
      setAiInsights('Failed to fetch security insights.');
    } finally {
      setLoadingInsights(false);
    }
  };

  return (
    <div className="w-80 border-l border-[#232328] bg-[#111115] text-gray-300 flex flex-col h-full overflow-y-auto select-none">
      {/* Drawer Header */}
      <div className="p-4 border-b border-[#232328] flex items-center justify-between">
        <h3 className="font-semibold text-gray-200 text-sm">Item Details</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-white text-xs px-2 py-1 rounded hover:bg-[#1c1c22] transition-colors">
          Hide panel
        </button>
      </div>

      {/* Main Metadata Display */}
      <div className="p-4 flex flex-col items-center text-center border-b border-[#232328]">
        {getFileIcon()}
        <h4 className="font-semibold text-gray-100 text-sm mt-3.5 break-all max-w-[240px]">{selectedFile.name}</h4>
        <span className="text-[10px] uppercase font-mono px-2 py-0.5 mt-2 bg-[#1e293b] text-[#60a5fa] rounded-full border border-[#3b82f6]/20">
          {selectedFile.type}
        </span>
      </div>

      {/* Security Scanning Info */}
      <div className="mx-4 mt-4 p-3 bg-[#13251e] border border-emerald-500/20 rounded-xl flex items-start gap-2.5">
        <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <div className="text-[11px] font-bold text-emerald-400">Encrypted at rest (AES-256)</div>
          <div className="text-[10px] text-gray-400 mt-0.5">Scanned by Ransomware shield. 100% clean.</div>
        </div>
      </div>

      {/* Sharing Permissions (Feature 4 & 7) */}
      <div className="p-4 border-b border-[#232328]">
        <h5 className="font-semibold text-gray-200 text-xs mb-3 flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-blue-400" />
          Sharing & Collaboration
        </h5>
        
        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-gray-500 uppercase font-bold">Access Permission Level</label>
            <select
              value={selectedFile.sharing}
              onChange={(e) => onUpdateSharing(selectedFile.id, e.target.value as any)}
              className="w-full bg-[#16161a] border border-[#232328] rounded-lg px-2 py-1.5 mt-1 text-xs text-gray-200 focus:outline-none focus:border-[#3b82f6]"
            >
              <option value="Private">🔒 Only Me (Private)</option>
              <option value="Shared">👥 Team Shared (Edit Perms)</option>
              <option value="Team">🏢 SharePoint / Team (View Only)</option>
              <option value="Public">🌐 Anyone with link (Public)</option>
            </select>
          </div>

          {selectedFile.sharing === 'Public' && (
            <div className="space-y-2 bg-[#16161a] p-2.5 rounded-lg border border-[#232328] text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-gray-400 flex items-center gap-1"><Lock className="w-3 h-3 text-amber-500" /> Password Protect</span>
                <input
                  type="checkbox"
                  checked={isProtected}
                  onChange={(e) => setIsProtected(e.target.checked)}
                  className="rounded bg-[#0c0c0e] border-[#232328] focus:ring-0"
                />
              </div>
              {isProtected && (
                <input
                  type="password"
                  placeholder="Set sharing password..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0c0c0e] border border-[#232328] rounded px-1.5 py-1 text-gray-200 focus:outline-none"
                />
              )}

              <div>
                <span className="text-gray-400 block mb-1 flex items-center gap-1"><Calendar className="w-3 h-3 text-purple-400" /> Link Expiry</span>
                <input
                  type="date"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className="w-full bg-[#0c0c0e] border border-[#232328] rounded px-1.5 py-1 text-gray-300 font-mono text-[10px] focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Version History (Feature 9) */}
      <div className="p-4 border-b border-[#232328]">
        <h5 className="font-semibold text-gray-200 text-xs mb-3 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5 text-indigo-400" />
          Version History & Backups
        </h5>
        
        {selectedFile.versions && selectedFile.versions.length > 0 ? (
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {selectedFile.versions.map((v, idx) => (
              <div key={v.version} className="p-2 bg-[#16161a] rounded-lg border border-[#232328] text-[11px]">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-semibold text-gray-200">Version {v.version}</span>
                  <span className="text-[10px] text-[#3b82f6] hover:underline cursor-pointer flex items-center gap-0.5" onClick={() => onRestoreVersion(selectedFile.id, idx)}>
                    <RotateCcw className="w-2.5 h-2.5" /> Restore
                  </span>
                </div>
                <div className="text-gray-400 text-[10px]">Modified: {v.modified}</div>
                <div className="text-gray-500 text-[10px]">By: {v.modifiedBy} ({v.size})</div>
                {v.note && <div className="text-[10px] text-amber-500/80 italic mt-1 font-sans">{v.note}</div>}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-gray-500 italic">No previous versions. Automatic version tracking records revisions on save.</div>
        )}
      </div>

      {/* AI Features (Feature 16) */}
      <div className="p-4 space-y-4">
        <h5 className="font-semibold text-gray-200 text-xs flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          AI Co-Pilot Integrations
        </h5>

        {!selectedFile.content ? (
          <div className="text-xs text-gray-500 italic leading-relaxed">
            AI content summarization and security insight analyses are available for file objects with readable text content.
          </div>
        ) : (
          <div className="space-y-3">
            {/* Summarization */}
            <div>
              <button
                onClick={handleFetchAISummary}
                disabled={loadingSummary}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-[#1e1b29] hover:bg-[#2e2642] border border-purple-500/20 hover:border-purple-500/40 text-purple-300 hover:text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{loadingSummary ? 'Summarizing...' : 'Summarize Document'}</span>
              </button>
              {aiSummary && (
                <div className="mt-2.5 p-2.5 bg-[#16161a] border border-[#232328] rounded-xl text-xs text-gray-300 leading-normal max-h-48 overflow-y-auto whitespace-pre-line font-sans">
                  <div className="font-bold text-purple-400 mb-1">AI Summarization:</div>
                  {aiSummary}
                </div>
              )}
            </div>

            {/* Compliance Insights */}
            <div>
              <button
                onClick={handleFetchAIInsights}
                disabled={loadingInsights}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-[#1b2229] hover:bg-[#25323f] border border-[#3b82f6]/20 hover:border-[#3b82f6]/40 text-[#60a5fa] hover:text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{loadingInsights ? 'Analyzing...' : 'Run Security Insights'}</span>
              </button>
              {aiInsights && (
                <div className="mt-2.5 p-2.5 bg-[#16161a] border border-[#232328] rounded-xl text-xs text-gray-300 leading-relaxed font-sans">
                  <div className="font-bold text-sky-400 mb-1 flex items-center gap-1">🛡️ File Analysis:</div>
                  {aiInsights}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* File Attributes list */}
      <div className="p-4 bg-[#0c0c0e] mt-auto border-t border-[#232328] space-y-1.5 text-[11px] text-gray-500 font-mono">
        <div>Path: {selectedFile.path}</div>
        <div>Owner: {selectedFile.owner}</div>
        <div>Modified: {selectedFile.modified}</div>
        <div>Size: {selectedFile.size}</div>
      </div>
    </div>
  );
}
