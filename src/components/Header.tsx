/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Cloud, Search, Grid, Bell, Settings, ArrowUpRight, Sparkles, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { AlertNotification, UserAccount } from '../types';

interface HeaderProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  user: UserAccount;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  alerts: AlertNotification[];
  onMarkAlertAsRead: (alertId: string) => void;
  onClearAllAlerts: () => void;
  onTriggerAISearch: () => void;
  aiSearching: boolean;
}

export default function Header({
  currentTab,
  setCurrentTab,
  user,
  searchQuery,
  setSearchQuery,
  alerts,
  onMarkAlertAsRead,
  onClearAllAlerts,
  onTriggerAISearch,
  aiSearching
}: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const unreadAlerts = alerts.filter(a => !a.isRead);

  return (
    <header className="h-14 border-b border-[#232328] bg-[#0c0c0e] px-4 flex items-center justify-between text-white select-none relative z-50">
      {/* Left: Branding */}
      <div className="flex items-center gap-3">
        <button className="p-2 hover:bg-[#1c1c22] rounded-md text-gray-400 hover:text-white transition-colors">
          <Grid className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentTab('home')}>
          <Cloud className="w-6 h-6 text-[#3b82f6] fill-[#3b82f6]/10" />
          <span className="font-semibold tracking-tight text-md">OmniDrive</span>
          <span className="text-[10px] bg-[#1e293b] text-[#3b82f6] border border-[#3b82f6]/20 px-1.5 py-0.2 rounded font-mono uppercase">
            Ops Sync
          </span>
        </div>

        {/* Middle Toggle: Photos vs Files */}
        <div className="hidden md:flex bg-[#16161a] border border-[#232328] p-0.5 rounded-full ml-6">
          <button
            onClick={() => setCurrentTab('photos')}
            className={`px-4 py-1 text-xs font-medium rounded-full transition-all ${
              currentTab === 'photos'
                ? 'bg-[#2a2a32] text-white shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Photos
          </button>
          <button
            onClick={() => setCurrentTab('files')}
            className={`px-4 py-1 text-xs font-medium rounded-full transition-all ${
              currentTab === 'files' || currentTab === 'home'
                ? 'bg-[#2a2a32] text-white shadow'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Files
          </button>
        </div>
      </div>

      {/* Middle: Search Box */}
      <div className="flex-1 max-w-xl mx-4">
        <div className="relative flex items-center">
          <Search className="absolute left-3 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onTriggerAISearch();
            }}
            placeholder="Search file names, contents or server configs..."
            className="w-full bg-[#16161a] border border-[#232328] rounded-lg pl-9 pr-12 py-1.5 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6] transition-all"
          />
          <button
            onClick={onTriggerAISearch}
            disabled={aiSearching}
            className={`absolute right-1.5 p-1 rounded hover:bg-[#25252d] text-[#3b82f6] hover:text-[#60a5fa] transition-colors flex items-center gap-1 text-[11px] font-mono ${
              aiSearching ? 'animate-pulse text-purple-400' : ''
            }`}
            title="Search using Gemini AI semantics"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI</span>
          </button>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowUpgradeModal(true)}
          className="hidden lg:flex items-center gap-1 px-3 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#3b82f6]/30 text-[#60a5fa] rounded-full text-xs font-medium transition-colors cursor-pointer"
        >
          <span>Upgrade Storage</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>

        {/* Notifications Button */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowSettings(false);
            }}
            className="p-2 hover:bg-[#16161a] rounded-lg text-gray-400 hover:text-white transition-colors relative"
          >
            <Bell className="w-5 h-5" />
            {unreadAlerts.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-[#0c0c0e]" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-[#16161a] border border-[#232328] rounded-xl shadow-xl z-50 text-xs overflow-hidden">
              <div className="p-3 border-b border-[#232328] flex items-center justify-between">
                <span className="font-semibold text-gray-200">System Performance Alerts</span>
                {alerts.length > 0 && (
                  <button onClick={onClearAllAlerts} className="text-gray-500 hover:text-red-400 transition-colors">
                    Clear all
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {alerts.length === 0 ? (
                  <div className="p-4 text-center text-gray-500 flex flex-col items-center gap-2">
                    <CheckCircle className="w-8 h-8 text-emerald-500" />
                    <span>All server instances and sync channels healthy!</span>
                  </div>
                ) : (
                  alerts.map((alert) => (
                    <div
                      key={alert.id}
                      onClick={() => onMarkAlertAsRead(alert.id)}
                      className={`p-3 border-b border-[#232328] hover:bg-[#1e1e24] cursor-pointer transition-colors flex gap-2.5 ${
                        !alert.isRead ? 'bg-[#1a1c22]' : ''
                      }`}
                    >
                      <div className="mt-0.5">
                        {alert.severity === 'Critical' ? (
                          <AlertTriangle className="w-4 h-4 text-red-500" />
                        ) : alert.severity === 'Warning' ? (
                          <AlertTriangle className="w-4 h-4 text-amber-500" />
                        ) : (
                          <Info className="w-4 h-4 text-blue-400" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-semibold text-gray-200">{alert.serverName}</span>
                          <span className="text-[10px] text-gray-500">{alert.timestamp.split(' ').slice(1).join(' ')}</span>
                        </div>
                        <p className="text-gray-400 leading-normal">{alert.message}</p>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-[10px] px-1 bg-[#232328] text-gray-400 rounded">
                            {alert.metric}: {alert.value}
                          </span>
                          {!alert.isRead && (
                            <span className="text-[10px] text-[#3b82f6] font-medium">Mark read</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-2.5 border-t border-[#232328] bg-[#0c0c0e] text-center">
                <button
                  onClick={() => {
                    setCurrentTab('servers');
                    setShowNotifications(false);
                  }}
                  className="text-[#3b82f6] hover:underline font-medium"
                >
                  View Server Telemetry Console
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Settings Gear */}
        <div className="relative">
          <button
            onClick={() => {
              setShowSettings(!showSettings);
              setShowNotifications(false);
            }}
            className="p-2 hover:bg-[#16161a] rounded-lg text-gray-400 hover:text-white transition-colors"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* Settings Dropdown */}
          {showSettings && (
            <div className="absolute right-0 mt-2 w-56 bg-[#16161a] border border-[#232328] rounded-xl shadow-xl z-50 text-xs py-1.5">
              <div className="px-3 py-2 border-b border-[#232328] font-semibold text-gray-200">
                System Configurations
              </div>
              <button
                onClick={() => {
                  setCurrentTab('admin');
                  setShowSettings(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all flex items-center justify-between"
              >
                <span>Admin Settings & MFA</span>
                <span className="text-[9px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1 rounded">Active</span>
              </button>
              <button
                onClick={() => {
                  setCurrentTab('developer');
                  setShowSettings(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all"
              >
                Developer API Credentials
              </button>
              <button
                onClick={() => {
                  setCurrentTab('vault');
                  setShowSettings(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-[#25252d] text-gray-300 hover:text-white transition-all"
              >
                Secure Personal Vault (PIN)
              </button>
              <div className="h-px bg-[#232328] my-1" />
              <div className="px-3 py-2 text-gray-500 text-[10px]">
                OmniDrive OpsSync v2.4.1
              </div>
            </div>
          )}
        </div>

        {/* User Avatar */}
        <div
          onClick={() => setCurrentTab('admin')}
          className="w-8 h-8 rounded-full bg-[#3b82f6] text-white flex items-center justify-center font-bold text-xs cursor-pointer ring-2 ring-transparent hover:ring-[#3b82f6]/50 transition-all ml-1"
          title={`${user.name} (${user.role})`}
        >
          MM
        </div>
      </div>

      {/* Storage Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#16161a] border border-[#232328] rounded-2xl max-w-md w-full overflow-hidden text-sm">
            <div className="p-6">
              <h3 className="text-lg font-bold text-gray-100 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                Select Storage Plan
              </h3>
              <p className="text-gray-400 mt-2 leading-relaxed">
                Unlock high-capacity secure syncing, automatic ransomware detection rollback, second-stage recycle bin recovery, and enterprise compliance reporting.
              </p>
              
              <div className="mt-4 space-y-3">
                <div className="p-3 bg-[#1e293b]/30 border border-[#3b82f6]/30 rounded-xl flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-gray-200">Basic Free Tier</div>
                    <div className="text-xs text-gray-400">Standard sync, file version limits</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-100">5 GB</div>
                    <div className="text-[10px] text-emerald-400">Current Plan</div>
                  </div>
                </div>

                <div className="p-3 bg-[#1f1e24] border border-[#232328] rounded-xl flex justify-between items-center hover:border-amber-500/30 cursor-pointer transition-colors">
                  <div>
                    <div className="font-semibold text-gray-200">Microsoft 365 Personal</div>
                    <div className="text-xs text-gray-400">1 TB storage, Advanced security, MFA</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-100">$6.99/mo</div>
                    <div className="text-[10px] text-[#3b82f6]">Upgrade</div>
                  </div>
                </div>

                <div className="p-3 bg-[#1f1e24] border border-[#232328] rounded-xl flex justify-between items-center hover:border-purple-500/30 cursor-pointer transition-colors">
                  <div>
                    <div className="font-semibold text-gray-200">M365 Business Premium</div>
                    <div className="text-xs text-gray-400">5 TB storage, SharePoint, Full Audits</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-gray-100">$22.00/mo</div>
                    <div className="text-[10px] text-purple-400">Upgrade</div>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-[#0c0c0e] px-6 py-4 flex justify-end gap-2 border-t border-[#232328]">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="px-4 py-2 hover:bg-[#1c1c22] border border-[#232328] text-gray-400 hover:text-white rounded-lg transition-colors text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
