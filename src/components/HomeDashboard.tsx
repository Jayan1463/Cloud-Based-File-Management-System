/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { UserAccount, FileItem, ServerInstance, AlertNotification, AuditLog, DeviceItem } from '../types';
import { HardDrive, ShieldCheck, Monitor, Activity, FileText, Bell, Sparkles, ChevronRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';

interface HomeDashboardProps {
  user: UserAccount;
  files: FileItem[];
  servers: ServerInstance[];
  alerts: AlertNotification[];
  auditLogs: AuditLog[];
  devices: DeviceItem[];
  onNavigateTab: (tab: string) => void;
  onOpenEditor: (file: FileItem) => void;
}

export default function HomeDashboard({
  user,
  files,
  servers,
  alerts,
  auditLogs,
  devices,
  onNavigateTab,
  onOpenEditor
}: HomeDashboardProps) {
  // Frequently modified files
  const recentFiles = files.filter(f => !f.isDeleted && f.type !== 'folder').slice(0, 4);

  // Storage calculation
  const storageLimitGB = (user.storageLimit / (1024 * 1024 * 1024)).toFixed(0);
  const storageUsedGB = (user.storageUsed / (1024 * 1024 * 1024)).toFixed(2);
  const storagePercent = ((user.storageUsed / user.storageLimit) * 100).toFixed(0);

  // Quick stats
  const onlineServersCount = servers.filter(s => s.status === 'Online' || s.status === 'Alert').length;

  return (
    <div className="flex-1 bg-[#111115] p-6 text-gray-300 flex flex-col h-full overflow-y-auto select-none">
      <div className="max-w-5xl w-full mx-auto space-y-6">
        
        {/* Dashboard Hero Header */}
        <div className="bg-[#16161a] border border-[#232328] p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-lg font-bold text-gray-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              Welcome to OmniDrive DevPortal
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Consolidated workspace managing Microsoft Graph drives, real-time telemetry pipelines, and backup synchronization nodes.
            </p>
          </div>
          <button
            onClick={() => onNavigateTab('servers')}
            className="px-4 py-2 bg-[#005a9e] hover:bg-[#106ebe] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>View Server Monitors</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          
          {/* Storage Meter Block */}
          <div className="bg-[#16161a] border border-[#232328] p-5 rounded-2xl flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider flex items-center gap-1">
                <HardDrive className="w-3.5 h-3.5 text-blue-400" />
                Cloud Disk Capacity
              </span>
              <h3 className="text-base font-bold text-gray-200 mt-1">{storagePercent}% Utilized</h3>
              <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                Using {storageUsedGB} GB of {storageLimitGB} GB total corporate limit allocated to account.
              </p>
            </div>

            <div className="space-y-2 mt-4">
              <div className="w-full bg-[#0c0c0e] h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full" style={{ width: `${storagePercent}%` }} />
              </div>
              <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                <span>0.00 GB</span>
                <span>{storageLimitGB} GB Max</span>
              </div>
            </div>
          </div>

          {/* Incidents Warning Alert block */}
          <div className={`border p-5 rounded-2xl flex flex-col justify-between transition-colors ${
            alerts.length > 0
              ? 'bg-red-950/15 border-red-500/30'
              : 'bg-[#16161a] border-[#232328]'
          }`}>
            <div className="space-y-1">
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider flex items-center gap-1">
                <Bell className={`w-3.5 h-3.5 ${alerts.length > 0 ? 'text-red-400 animate-bounce' : 'text-gray-400'}`} />
                Security & Telemetry
              </span>
              <h3 className="text-base font-bold text-gray-200 mt-1">
                {alerts.length > 0 ? `${alerts.length} Active Incidents` : 'Telemetry Nominal'}
              </h3>
              <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                {alerts.length > 0
                  ? 'Instance overhead exceeds warning bounds. High CPU or memory usage requires immediate manual backup sync.'
                  : 'Ransomware scanning running. All synchronization certificates validated. 0 quarantine incidents.'}
              </p>
            </div>

            <div className="mt-4">
              {alerts.length > 0 ? (
                <button
                  onClick={() => onNavigateTab('servers')}
                  className="w-full py-1.5 bg-red-900 hover:bg-red-800 text-white rounded-lg text-xs font-bold transition-all text-center block"
                >
                  Remediate Incidents
                </button>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-bold">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Ransomware Shield Active</span>
                </div>
              )}
            </div>
          </div>

          {/* Sync Daemon active counts */}
          <div className="bg-[#16161a] border border-[#232328] p-5 rounded-2xl flex flex-col justify-between">
            <div className="space-y-1">
              <span className="text-[10px] text-gray-500 uppercase font-bold tracking-wider flex items-center gap-1">
                <Monitor className="w-3.5 h-3.5 text-purple-400" />
                Synchronization Daemons
              </span>
              <h3 className="text-base font-bold text-gray-200 mt-1">{devices.length} Registered Nodes</h3>
              <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">
                Active daemon agents synchronizing background system telemetry folders on local networks.
              </p>
            </div>

            <div className="space-y-1 mt-3">
              {devices.slice(0, 2).map(dev => (
                <div key={dev.id} className="flex justify-between items-center bg-[#0c0c0e] px-2.5 py-1 rounded-lg border border-[#232328]/50 text-[10px] font-mono">
                  <span className="text-gray-300 truncate max-w-[120px]">{dev.name}</span>
                  <span className="text-emerald-400 font-bold">{dev.syncStatus}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Dual Split content list */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Recent Files Quick Link (Feature 5) */}
          <div className="bg-[#16161a] border border-[#232328] rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-[#232328]/80 pb-3">
              <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-blue-400" />
                Frequently Visited Files & Documents
              </h3>
              <button onClick={() => onNavigateTab('files')} className="text-[11px] text-blue-400 hover:underline">
                See all files
              </button>
            </div>

            <div className="space-y-2">
              {recentFiles.map(file => (
                <div
                  key={file.id}
                  onClick={() => onOpenEditor(file)}
                  className="p-3 bg-[#0c0c0e] border border-[#232328]/40 hover:border-blue-500/20 rounded-xl flex items-center justify-between cursor-pointer group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="w-4 h-4 text-gray-400 group-hover:text-blue-400 transition-colors" />
                    <div>
                      <div className="font-bold text-gray-200 text-xs truncate max-w-[200px]">{file.name}</div>
                      <div className="text-[10px] text-gray-500 mt-0.5">Size: {file.size} | Modified: {file.modified}</div>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-gray-600 group-hover:text-white transition-colors" />
                </div>
              ))}
            </div>
          </div>

          {/* Heartbeat Tickers log */}
          <div className="bg-[#16161a] border border-[#232328] rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-[#232328]/80 pb-3">
              <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2">
                <Activity className="w-4.5 h-4.5 text-purple-400" />
                Recent System Security Actions
              </h3>
              <button onClick={() => onNavigateTab('admin')} className="text-[11px] text-purple-400 hover:underline">
                Security Admin
              </button>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto font-mono text-[10px] text-gray-500">
              {auditLogs.slice(0, 4).map(log => (
                <div key={log.id} className="p-2.5 bg-[#0c0c0e] rounded-xl border border-[#232328]/30">
                  <div className="flex justify-between font-semibold text-[9px] mb-1">
                    <span className="text-[#3b82f6]">[{log.user}]</span>
                    <span>{log.timestamp.split(' ').slice(2).join(' ')}</span>
                  </div>
                  <p className="text-gray-400 leading-normal">{log.action}: {log.details}</p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
