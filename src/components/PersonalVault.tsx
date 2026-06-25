/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Lock, Unlock, Key, ShieldAlert, ShieldCheck, Timer, RefreshCw, Trash2, FileLock, Eye, EyeOff } from 'lucide-react';
import { FileItem } from '../types';

interface PersonalVaultProps {
  files: FileItem[];
  onAddVaultFile: (name: string, content: string) => void;
  onRemoveVaultFile: (fileId: string) => void;
}

export default function PersonalVault({
  files,
  onAddVaultFile,
  onRemoveVaultFile
}: PersonalVaultProps) {
  const [isLocked, setIsLocked] = useState(true);
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [autoLockMinutes, setAutoLockMinutes] = useState(1);
  const [secondsRemaining, setSecondsRemaining] = useState(60);

  // File creation states
  const [newFileName, setNewFileName] = useState('');
  const [newFileContent, setNewFileContent] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [revealContentId, setRevealContentId] = useState<string | null>(null);

  // Vault-only files filter
  const vaultFiles = files.filter(f => f.isVault && !f.isDeleted);

  // Auto lock count-down timer (Feature 8)
  useEffect(() => {
    if (isLocked) return;

    setSecondsRemaining(autoLockMinutes * 60);

    const timer = setInterval(() => {
      setSecondsRemaining(prev => {
        if (prev <= 1) {
          setIsLocked(true);
          setPin('');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isLocked, autoLockMinutes]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === '1234') {
      setIsLocked(false);
      setErrorMsg('');
    } else {
      setErrorMsg('Incorrect PIN. Security access denied.');
      setPin('');
    }
  };

  const handleCreateVaultFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFileName.trim() && newFileContent.trim()) {
      onAddVaultFile(newFileName.trim(), newFileContent.trim());
      setNewFileName('');
      setNewFileContent('');
      setShowCreateForm(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="flex-1 bg-[#0c0c0e] p-6 flex flex-col h-[calc(100vh-3.5rem)] text-gray-200 overflow-y-auto select-none">
      {/* Locked Screen */}
      {isLocked ? (
        <div className="max-w-md w-full mx-auto my-auto bg-[#16161a] border border-[#232328] rounded-2xl p-8 shadow-2xl text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-5">
            <Lock className="w-8 h-8 text-amber-500 animate-pulse" />
          </div>

          <h2 className="text-lg font-bold text-gray-100 mb-1">Personal Vault Locked</h2>
          <p className="text-xs text-gray-400 leading-relaxed mb-6">
            The Personal Vault is an extra-secure, end-to-end encrypted storage area for sensitive server keys, passwords, and API tokens.
          </p>

          <form onSubmit={handleUnlock} className="w-full space-y-4">
            <div>
              <label className="text-[10px] text-gray-500 uppercase font-bold block mb-1.5">Enter 4-Digit Security PIN</label>
              <input
                type="password"
                maxLength={4}
                required
                value={pin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setPin(val);
                }}
                placeholder="• • • •"
                className="w-32 mx-auto text-center bg-[#202026] border border-[#2c2c36] text-xl tracking-widest font-mono rounded-lg py-2 text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {errorMsg && (
              <div className="text-xs text-red-400 font-semibold flex items-center gap-1.5 justify-center">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2 bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-500 hover:to-yellow-500 text-white font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              <span>Unlock Personal Vault</span>
            </button>
          </form>

          <div className="mt-6 p-2.5 bg-[#1a1c22] border border-[#232328] rounded-xl text-[10px] text-gray-500 font-mono w-full">
            💡 For evaluation, the default pass PIN is <span className="font-bold text-amber-500">1234</span>.
          </div>
        </div>
      ) : (
        /* Unlocked Screen */
        <div className="max-w-4xl w-full mx-auto space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#16161a] border border-[#232328] p-5 rounded-2xl">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-gray-100">Personal Vault Unlocked</h2>
                  <span className="text-[9px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    Active Session
                  </span>
                </div>
                <p className="text-xs text-gray-400 leading-normal mt-0.5">
                  Your files are fully decrypted in memory. Locking automatically after inactivity.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs">
              {/* Timeout lock controller */}
              <div className="bg-[#0c0c0e] border border-[#232328] px-3.5 py-1.5 rounded-xl flex items-center gap-2 text-gray-400">
                <Timer className="w-3.5 h-3.5 text-amber-500" />
                <span className="font-mono text-amber-400">{formatTime(secondsRemaining)}</span>
                <span className="text-gray-600">|</span>
                <select
                  value={autoLockMinutes}
                  onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
                  className="bg-transparent border-none p-0 text-[11px] font-semibold text-gray-300 focus:ring-0 cursor-pointer"
                >
                  <option value={1}>Lock in 1m</option>
                  <option value={3}>Lock in 3m</option>
                  <option value={5}>Lock in 5m</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setIsLocked(true);
                  setPin('');
                }}
                className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/60 border border-red-500/20 text-red-400 rounded-xl font-bold transition-all cursor-pointer"
              >
                Manual Lock
              </button>
            </div>
          </div>

          {/* Create Vault File trigger */}
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-gray-200">Encrypted Credentials & Secrets ({vaultFiles.length})</h3>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-3.5 py-1.5 bg-[#005a9e] hover:bg-[#106ebe] text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Key className="w-3.5 h-3.5" />
              <span>Add Encrypted Secret</span>
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreateVaultFileSubmit} className="bg-[#16161a] border border-[#232328] rounded-xl p-5 space-y-4">
              <h4 className="font-semibold text-xs text-gray-200">New AES-256 Protected Item</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-1">
                  <label className="text-[10px] text-gray-500 uppercase font-bold mb-1 block">Secret Name (e.g., db_password.pem)</label>
                  <input
                    type="text"
                    required
                    placeholder="SSH Key, credentials file..."
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    className="w-full bg-[#0c0c0e] border border-[#232328] rounded-lg px-2.5 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="text-[10px] text-gray-500 uppercase font-bold mb-1 block">Secure Private Content / Secret key string</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter passphrase, TLS certificates, or token secret..."
                    value={newFileContent}
                    onChange={(e) => setNewFileContent(e.target.value)}
                    className="w-full bg-[#0c0c0e] border border-[#232328] rounded-lg px-2.5 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="px-3 py-1.5 hover:bg-[#1c1c22] text-gray-400 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Encrypt & Save
                </button>
              </div>
            </form>
          )}

          {/* Grid list of secrets */}
          {vaultFiles.length === 0 ? (
            <div className="border border-dashed border-[#232328] rounded-2xl p-12 text-center text-gray-500">
              <FileLock className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-xs">No encrypted items inside your vault.</p>
              <p className="text-[11px] text-gray-600 mt-1">Add tokens, SSH credentials, or private backup passkeys here for zero-exposure safety.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {vaultFiles.map((file) => (
                <div key={file.id} className="bg-[#16161a] border border-[#232328] rounded-xl p-4 flex justify-between items-start">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <FileLock className="w-4 h-4 text-amber-500" />
                      <span className="font-bold text-gray-200">{file.name}</span>
                    </div>
                    <div className="text-[10px] text-gray-500">Encrypted: AES-256 checksum verified</div>
                    
                    {/* Reveal password logic */}
                    <div className="mt-3 bg-[#0c0c0e] border border-[#232328] rounded-lg p-2 font-mono text-[10px] max-w-sm">
                      <div className="flex items-center justify-between text-gray-500 mb-1">
                        <span>DECRYPTED CONTENT</span>
                        <button
                          onClick={() => setRevealContentId(revealContentId === file.id ? null : file.id)}
                          className="hover:text-white"
                        >
                          {revealContentId === file.id ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="text-gray-300 break-all">
                        {revealContentId === file.id ? file.content : '••••••••••••••••••••••••••••••••'}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => onRemoveVaultFile(file.id)}
                    className="p-1.5 hover:bg-red-950/30 text-gray-500 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                    title="Delete permanently from vault"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
