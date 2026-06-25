/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { FileItem, CommentItem } from '../types';
import { Save, ArrowLeft, Users, MessageSquare, Send, Sparkles, AlertCircle, FileCode, CheckCircle, HelpCircle } from 'lucide-react';

interface DocumentEditorProps {
  file: FileItem;
  onSave: (fileId: string, updatedContent: string, commitNote?: string) => void;
  onClose: () => void;
  onAddComment: (fileId: string, commentText: string) => void;
}

export default function DocumentEditor({
  file,
  onSave,
  onClose,
  onAddComment
}: DocumentEditorProps) {
  const [content, setContent] = useState(file.content || '');
  const [saveStatus, setSaveStatus] = useState<'Saved' | 'Saving' | 'Unsaved'>('Saved');
  const [commentText, setCommentText] = useState('');
  const [activeUsers, setActiveUsers] = useState<{ name: string; color: string; cursorLine: number; typing: boolean }[]>([
    { name: 'Sarah Jenkins', color: 'bg-indigo-500', cursorLine: 1, typing: false },
    { name: 'David Miller', color: 'bg-amber-500', cursorLine: 3, typing: false }
  ]);

  // AI assistant state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiResult, setAiResult] = useState('');
  const [generatingAI, setGeneratingAI] = useState(false);

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-save logic (Feature 4)
  useEffect(() => {
    if (content !== (file.content || '')) {
      setSaveStatus('Unsaved');
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
      
      saveTimeoutRef.current = setTimeout(() => {
        setSaveStatus('Saving');
        setTimeout(() => {
          onSave(file.id, content, 'Auto-saved session backup');
          setSaveStatus('Saved');
        }, 1000);
      }, 2500); // Trigger auto-save 2.5 seconds after keystroke pause
    }
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [content, file.id, onSave]);

  // Simulate real-time cooperative typing (Feature 4)
  useEffect(() => {
    const userInterval = setInterval(() => {
      setActiveUsers(users => 
        users.map(user => {
          const typing = Math.random() > 0.6;
          return {
            ...user,
            typing,
            cursorLine: Math.floor(Math.random() * 5) + 1
          };
        })
      );
    }, 4000);

    return () => clearInterval(userInterval);
  }, []);

  const handleManualSave = () => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    setSaveStatus('Saving');
    setTimeout(() => {
      onSave(file.id, content, 'Manual revision checkpoint saved by user');
      setSaveStatus('Saved');
    }, 800);
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (commentText.trim()) {
      onAddComment(file.id, commentText.trim());
      setCommentText('');
    }
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setGeneratingAI(true);
    setAiResult('');
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt, context: `File: ${file.name}. Current content: ${content}` }),
      });
      const data = await res.json();
      setAiResult(data.generated || 'No output produced.');
    } catch {
      setAiResult('Error generating content. AI server offline.');
    } finally {
      setGeneratingAI(false);
    }
  };

  const insertAICodeAtEnd = () => {
    if (aiResult) {
      setContent(prev => prev + '\n\n' + aiResult);
      setAiResult('');
      setAiPrompt('');
    }
  };

  return (
    <div className="flex-1 bg-[#0c0c0e] flex flex-col h-[calc(100vh-3.5rem)] text-gray-200 overflow-hidden">
      {/* Editor Header */}
      <div className="h-14 border-b border-[#232328] bg-[#111114] px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onClose} className="p-1.5 hover:bg-[#1c1c22] rounded-lg text-gray-400 hover:text-white transition-colors cursor-pointer">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-gray-100">{file.name}</h2>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                saveStatus === 'Saved' ? 'bg-emerald-500/10 text-emerald-400' :
                saveStatus === 'Saving' ? 'bg-blue-500/10 text-blue-400 animate-pulse' :
                'bg-amber-500/10 text-amber-400'
              }`}>
                {saveStatus}
              </span>
            </div>
            <div className="text-[10px] text-gray-500 font-mono mt-0.5">Authoring Channel: #co-sync-node</div>
          </div>
        </div>

        {/* Co-Authors Indicator */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-[#16161a] border border-[#232328] px-3 py-1 rounded-full text-xs text-gray-400">
            <Users className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-semibold text-gray-200">{activeUsers.length + 1} Editors online</span>
            <div className="flex -space-x-1.5 ml-1">
              <div className="w-5 h-5 rounded-full bg-[#3b82f6] border border-[#16161a] text-[9px] flex items-center justify-center font-bold text-white">MM</div>
              <div className="w-5 h-5 rounded-full bg-indigo-500 border border-[#16161a] text-[9px] flex items-center justify-center font-bold text-white">SJ</div>
              <div className="w-5 h-5 rounded-full bg-amber-500 border border-[#16161a] text-[9px] flex items-center justify-center font-bold text-white">DM</div>
            </div>
          </div>

          <button
            onClick={handleManualSave}
            disabled={saveStatus === 'Saving'}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#005a9e] hover:bg-[#106ebe] text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Revision</span>
          </button>
        </div>
      </div>

      {/* Main Workspace split */}
      <div className="flex-1 flex overflow-hidden">
        {/* Real-time typing indicators in left margin */}
        <div className="hidden lg:flex w-44 bg-[#0c0c0e] border-r border-[#232328] p-3 flex-col gap-2.5 text-xs text-gray-500">
          <div className="font-semibold text-gray-400 uppercase tracking-wider text-[9px]">Live Activity</div>
          <div className="space-y-2">
            <div className="p-2 bg-[#111115] border border-[#232328] rounded-lg">
              <span className="font-bold text-gray-300">Mrithyunjayan M</span>
              <div className="text-[10px] text-emerald-400 font-mono mt-0.5">● Editing now</div>
            </div>
            {activeUsers.map(user => (
              <div key={user.name} className="p-2 bg-[#111115] border border-[#232328] rounded-lg opacity-85">
                <span className="font-bold text-gray-300">{user.name}</span>
                <div className={`text-[10px] mt-0.5 font-mono ${user.typing ? 'text-amber-400' : 'text-gray-500'}`}>
                  {user.typing ? '✎ typing configurations...' : '💤 idling'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Text Area workspace */}
        <div className="flex-1 flex flex-col p-6 bg-[#111115] overflow-y-auto">
          <div className="max-w-3xl w-full mx-auto bg-[#16161a] border border-[#232328] rounded-2xl shadow-xl flex-1 flex flex-col min-h-[500px]">
            {/* Tiny Toolbar */}
            <div className="px-4 py-2 bg-[#0c0c0e] border-b border-[#232328] rounded-t-2xl flex items-center gap-3 text-xs text-gray-400 font-mono">
              <span className="font-semibold text-gray-300 uppercase text-[9px]">File Editor</span>
              <span className="text-gray-600">|</span>
              <span>Encrypted with AES-256</span>
              <span className="text-gray-600">|</span>
              <span>Lines: {content.split('\n').length}</span>
            </div>

            {/* Editing Field */}
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Start drafting or synchronizing backup configurations..."
              className="flex-1 w-full bg-[#16161a] rounded-b-2xl p-6 text-sm text-gray-300 placeholder-gray-600 border-none outline-none focus:ring-0 leading-relaxed font-mono resize-none"
            />
          </div>
        </div>

        {/* Comments & AI split Sidebar */}
        <div className="w-80 bg-[#111115] border-l border-[#232328] flex flex-col h-full overflow-hidden">
          {/* Tabs: AI Copilot vs Comments */}
          <div className="flex border-b border-[#232328] bg-[#0c0c0e] text-xs font-semibold">
            <div className="flex-1 text-center py-3 border-r border-[#232328] text-purple-400 flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Copilot</span>
            </div>
          </div>

          {/* AI Sidebar Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">Ask AI Co-Author</label>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g., 'Write a python script to parse memory alerts' or 'rewrite the objectives section more professionally'"
                className="w-full h-24 bg-[#16161a] border border-[#232328] rounded-xl p-2.5 text-xs text-gray-200 placeholder-gray-600 focus:outline-none focus:border-purple-500/50"
              />
              <button
                onClick={handleAIGenerate}
                disabled={generatingAI || !aiPrompt.trim()}
                className="w-full py-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{generatingAI ? 'Generating code...' : 'Ask AI'}</span>
              </button>
            </div>

            {aiResult && (
              <div className="p-3 bg-[#16161a] border border-purple-500/20 rounded-xl space-y-2">
                <div className="text-[10px] font-bold text-purple-400 flex items-center gap-1">
                  <FileCode className="w-3.5 h-3.5" />
                  AI Suggested Content
                </div>
                <pre className="text-[10px] text-gray-300 font-mono bg-[#0c0c0e] p-2 rounded-lg overflow-x-auto whitespace-pre-wrap max-h-48">
                  {aiResult}
                </pre>
                <button
                  onClick={insertAICodeAtEnd}
                  className="w-full py-1 bg-purple-900/40 hover:bg-purple-900/80 border border-purple-500/20 hover:border-purple-500/50 text-purple-200 rounded text-[10px] font-bold transition-all cursor-pointer"
                >
                  Append Code to Document
                </button>
              </div>
            )}

            {/* Comments block (Feature 4) */}
            <div className="border-t border-[#232328] pt-4">
              <div className="font-semibold text-gray-300 text-xs mb-3 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-blue-400" />
                Discussion Comments
              </div>

              {/* List Comments */}
              <div className="space-y-2 max-h-44 overflow-y-auto mb-3">
                {(!file.comments || file.comments.length === 0) ? (
                  <div className="text-[10px] text-gray-500 italic p-2 text-center bg-[#16161a] rounded-lg">
                    No active comments on this revision checkout. Type below to start thread.
                  </div>
                ) : (
                  file.comments.map(c => (
                    <div key={c.id} className="p-2 bg-[#16161a] border border-[#232328] rounded-xl text-[10px]">
                      <div className="flex items-center justify-between font-bold text-gray-200 mb-1">
                        <div className="flex items-center gap-1">
                          <div className="w-4 h-4 rounded-full bg-slate-700 flex items-center justify-center text-[8px]">{c.avatar}</div>
                          <span>{c.user}</span>
                        </div>
                        <span className="text-[8px] text-gray-500 font-mono">{c.timestamp.split(' ').slice(2).join(' ')}</span>
                      </div>
                      <p className="text-gray-400 leading-normal">{c.text}</p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Comment */}
              <form onSubmit={handlePostComment} className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Post comments to team..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1 bg-[#16161a] border border-[#232328] rounded-lg px-2 py-1.5 text-[11px] text-gray-200 focus:outline-none focus:border-[#3b82f6]"
                />
                <button
                  type="submit"
                  className="p-1.5 bg-[#005a9e] hover:bg-[#106ebe] text-white rounded-lg transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
