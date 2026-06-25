/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ServerInstance, AlertNotification } from '../types';
import { Activity, Cpu, HardDrive, RefreshCw, AlertTriangle, ShieldCheck, Play, Settings, Bell, CheckCircle2, Terminal, RefreshCcw } from 'lucide-react';

interface ServerMonitorProps {
  servers: ServerInstance[];
  alerts: AlertNotification[];
  onTriggerManualBackup: (serverId: string) => Promise<void>;
  onTriggerRansomwareRollback: (serverId: string) => void;
  onClearAlert: (alertId: string) => void;
  onUpdateThresholds: (cpu: number, mem: number) => void;
}

export default function ServerMonitor({
  servers,
  alerts,
  onTriggerManualBackup,
  onTriggerRansomwareRollback,
  onClearAlert,
  onUpdateThresholds
}: ServerMonitorProps) {
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [rollbackSuccessId, setRollbackSuccessId] = useState<string | null>(null);

  // Alert Threshold configs
  const [cpuThresh, setCpuThresh] = useState(85);
  const [memThresh, setMemThresh] = useState(90);

  // Telemetry stream logs
  const [telemetryLogs, setTelemetryLogs] = useState<string[]>([
    `[${new Date().toLocaleTimeString()}] INFO: OmniDrive Sync agent active. Port 3000 mapping valid.`,
    `[${new Date().toLocaleTimeString()}] HEARTBEAT: prod-web-01 reporting clean sync logs.`,
    `[${new Date().toLocaleTimeString()}] SUCCESS: postgres-db-01 backup completed in 1.4s.`
  ]);

  // Simulate real-time metrics changing slightly (monitoring CPU, Memory, Disk)
  const [localServers, setLocalServers] = useState<ServerInstance[]>(servers);

  useEffect(() => {
    const metricsInterval = setInterval(() => {
      setLocalServers(prev => 
        prev.map(srv => {
          if (srv.status === 'Offline') return srv;
          
          // Slightly vary CPU and memory to simulate active monitoring
          const cpuDelta = Math.floor(Math.random() * 9) - 4; // -4 to +4
          const memDelta = Math.floor(Math.random() * 5) - 2; // -2 to +2
          
          const nextCpu = Math.max(10, Math.min(98, srv.cpu + cpuDelta));
          const nextMem = Math.max(20, Math.min(95, srv.memory + memDelta));

          // Rotate history
          const nextCpuHist = [...srv.cpuHistory.slice(1), nextCpu];
          const nextMemHist = [...srv.memoryHistory.slice(1), nextMem];

          return {
            ...srv,
            cpu: nextCpu,
            memory: nextMem,
            cpuHistory: nextCpuHist,
            memoryHistory: nextMemHist,
            status: nextCpu > cpuThresh ? 'Alert' : 'Online'
          };
        })
      );

      // Randomly append a clean heartbeat log
      const randomSrv = servers[Math.floor(Math.random() * servers.length)].name;
      setTelemetryLogs(prev => [
        `[${new Date().toLocaleTimeString()}] TELEMETRY: Heartbeat received from ${randomSrv}. System load nominal.`,
        ...prev.slice(0, 10)
      ]);

    }, 3000);

    return () => clearInterval(metricsInterval);
  }, [servers, cpuThresh]);

  const handleManualBackupClick = async (serverId: string, serverName: string) => {
    setSyncingId(serverId);
    
    setTelemetryLogs(prev => [
      `[${new Date().toLocaleTimeString()}] ACTION: Triggered manual cloud sync backup for ${serverName}...`,
      ...prev
    ]);

    await onTriggerManualBackup(serverId);
    
    setTelemetryLogs(prev => [
      `[${new Date().toLocaleTimeString()}] SUCCESS: Manual snapshot sync completed for ${serverName}. Added to Attachments.`,
      ...prev
    ]);
    setSyncingId(null);
  };

  const handleRollbackClick = (serverId: string, serverName: string) => {
    onTriggerRansomwareRollback(serverId);
    setRollbackSuccessId(serverId);
    
    setTelemetryLogs(prev => [
      `[${new Date().toLocaleTimeString()}] WARNING: Triggered automated ransomware snapshots rollback for ${serverName}!`,
      `[${new Date().toLocaleTimeString()}] SUCCESS: System state rolled back successfully. Decryption keys injected.`,
      ...prev
    ]);

    setTimeout(() => {
      setRollbackSuccessId(null);
    }, 4000);
  };

  const handleApplyThresholds = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateThresholds(cpuThresh, memThresh);
    setTelemetryLogs(prev => [
      `[${new Date().toLocaleTimeString()}] POLICY: Alert thresholds updated (CPU: ${cpuThresh}%, Memory: ${memThresh}%).`,
      ...prev
    ]);
  };

  return (
    <div className="flex-1 bg-[#0c0c0e] p-6 flex flex-col h-[calc(100vh-3.5rem)] text-gray-200 overflow-y-auto select-none">
      <div className="max-w-5xl w-full mx-auto space-y-6">
        
        {/* Header Title */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#232328] pb-5">
          <div>
            <h2 className="text-base font-bold text-gray-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-blue-400" />
              Instance Telemetry & Sync Monitor
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Provides real-time telemetry (CPU, Memory, Disk) tracking and background daemon synchronization loops across multiple servers.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className="font-mono text-gray-400 font-bold">Real-Time Sync Channel Active</span>
          </div>
        </div>

        {/* Server Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {localServers.map((srv) => (
            <div
              key={srv.id}
              className={`bg-[#16161a] border rounded-2xl p-5 shadow-lg space-y-4 transition-all duration-300 ${
                srv.status === 'Alert' ? 'border-red-500/30 ring-1 ring-red-500/10' :
                srv.status === 'Offline' ? 'border-gray-800 opacity-60' :
                'border-[#232328]'
              }`}
            >
              {/* Card Header */}
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-gray-100 text-sm">{srv.name}</span>
                    <span className="text-[10px] font-mono text-gray-500">{srv.ip}</span>
                  </div>
                  <div className="text-[10px] text-gray-500 mt-0.5">Region: {srv.region} | OS: {srv.os}</div>
                </div>

                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  srv.status === 'Online' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                  srv.status === 'Alert' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                  'bg-gray-800 text-gray-400 border border-gray-700'
                }`}>
                  {srv.status}
                </span>
              </div>

              {/* Progress Gauges */}
              <div className="grid grid-cols-3 gap-3">
                {/* CPU usage */}
                <div className="bg-[#0c0c0e] p-3 rounded-xl border border-[#232328]/40">
                  <div className="flex items-center gap-1 text-[10px] text-gray-500 uppercase font-bold mb-1">
                    <Cpu className="w-3.5 h-3.5 text-blue-400" />
                    <span>CPU</span>
                  </div>
                  <div className="text-sm font-bold text-gray-200 font-mono">
                    {srv.status === 'Offline' ? '0%' : `${srv.cpu}%`}
                  </div>
                  <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        srv.cpu > cpuThresh ? 'bg-red-500' : 'bg-blue-500'
                      }`}
                      style={{ width: `${srv.status === 'Offline' ? 0 : srv.cpu}%` }}
                    />
                  </div>
                </div>

                {/* Memory usage */}
                <div className="bg-[#0c0c0e] p-3 rounded-xl border border-[#232328]/40">
                  <div className="flex items-center gap-1 text-[10px] text-gray-500 uppercase font-bold mb-1">
                    <Cpu className="w-3.5 h-3.5 text-purple-400" />
                    <span>Memory</span>
                  </div>
                  <div className="text-sm font-bold text-gray-200 font-mono">
                    {srv.status === 'Offline' ? '0%' : `${srv.memory}%`}
                  </div>
                  <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden mt-1.5">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        srv.memory > memThresh ? 'bg-red-500' : 'bg-purple-500'
                      }`}
                      style={{ width: `${srv.status === 'Offline' ? 0 : srv.memory}%` }}
                    />
                  </div>
                </div>

                {/* Disk usage */}
                <div className="bg-[#0c0c0e] p-3 rounded-xl border border-[#232328]/40">
                  <div className="flex items-center gap-1 text-[10px] text-gray-500 uppercase font-bold mb-1">
                    <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Disk</span>
                  </div>
                  <div className="text-sm font-bold text-gray-200 font-mono">
                    {srv.status === 'Offline' ? '0%' : `${srv.disk}%`}
                  </div>
                  <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden mt-1.5">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all"
                      style={{ width: `${srv.status === 'Offline' ? 0 : srv.disk}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Action buttons (Feature 6 & 10) */}
              <div className="flex items-center justify-between pt-2 border-t border-[#232328]/50">
                <div className="text-[10px] text-gray-500 font-mono">
                  Sync agent: {srv.syncAgentVersion} | Backed: {srv.lastBackupTime}
                </div>

                {srv.status !== 'Offline' && (
                  <div className="flex gap-2">
                    {/* Ransomware Snap Rollback */}
                    {srv.status === 'Alert' && (
                      <button
                        onClick={() => handleRollbackClick(srv.id, srv.name)}
                        disabled={rollbackSuccessId === srv.id}
                        className="px-2.5 py-1.5 bg-red-950/40 hover:bg-red-900 border border-red-500/20 text-red-400 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                        title="Mass recovery from ransomware patterns"
                      >
                        <RefreshCcw className="w-3 h-3" />
                        <span>{rollbackSuccessId === srv.id ? 'Rolled back!' : 'Ransomware Rollback'}</span>
                      </button>
                    )}

                    {/* Manual Sync */}
                    <button
                      onClick={() => handleManualBackupClick(srv.id, srv.name)}
                      disabled={syncingId === srv.id}
                      className="px-2.5 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#232328] text-gray-200 hover:text-white rounded-lg text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                    >
                      <RefreshCw className={`w-3 h-3 ${syncingId === srv.id ? 'animate-spin' : ''}`} />
                      <span>{syncingId === srv.id ? 'Syncing...' : 'Backup Sync'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Configurations Policy & Live Logs split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          
          {/* Policy Configurations Threshold settings (Feature 14) */}
          <div className="lg:col-span-1 bg-[#16161a] border border-[#232328] rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-gray-200 flex items-center gap-1.5 border-b border-[#232328] pb-3">
              <Settings className="w-4 h-4 text-blue-400" />
              Alert Notification Policy
            </h3>

            <form onSubmit={handleApplyThresholds} className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between text-gray-500 uppercase font-bold text-[10px] mb-1">
                  <span>CPU Load warning Trigger</span>
                  <span className="font-mono text-gray-300">{cpuThresh}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={95}
                  value={cpuThresh}
                  onChange={(e) => setCpuThresh(Number(e.target.value))}
                  className="w-full accent-[#3b82f6] cursor-pointer bg-gray-800 h-1 rounded"
                />
              </div>

              <div>
                <div className="flex justify-between text-gray-500 uppercase font-bold text-[10px] mb-1">
                  <span>Memory overhead Trigger</span>
                  <span className="font-mono text-gray-300">{memThresh}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={95}
                  value={memThresh}
                  onChange={(e) => setMemThresh(Number(e.target.value))}
                  className="w-full accent-[#3b82f6] cursor-pointer bg-gray-800 h-1 rounded"
                />
              </div>

              <div className="bg-[#0c0c0e] p-3 rounded-xl text-gray-500 text-[10px] leading-relaxed">
                💡 Policy rule: Heartbeat telemetry checks exceed thresholds for more than 3 consecutive scans triggers critical notifications on the header bar.
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-blue-950/40 hover:bg-blue-900 border border-blue-500/20 text-[#60a5fa] font-bold rounded-lg transition-colors cursor-pointer"
              >
                Apply Threshold Policies
              </button>
            </form>
          </div>

          {/* Real-time Ticker streams */}
          <div className="lg:col-span-2 bg-[#16161a] border border-[#232328] rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-200 flex items-center gap-1.5 border-b border-[#232328] pb-3 mb-3">
                <Terminal className="w-4.5 h-4.5 text-purple-400" />
                Sync Daemon Live Log Stream
              </h3>

              <div className="space-y-2 max-h-52 overflow-y-auto font-mono text-[11px] text-gray-400">
                {telemetryLogs.map((log, idx) => (
                  <div key={idx} className="p-2 bg-[#0c0c0e] rounded border border-[#232328]/30 break-all leading-relaxed">
                    {log}
                  </div>
                ))}
              </div>
            </div>

            <div className="text-[10px] text-gray-500 font-sans italic mt-2">
              Syncing daemons listening on TCP port 3000 mapping endpoint. Security certificates active.
            </div>
          </div>

        </div>

        {/* Current Active Incident Alarms (Feature 7 & 10) */}
        {alerts.length > 0 && (
          <div className="bg-[#16161a] border border-[#232328] rounded-2xl p-5 space-y-3.5">
            <h3 className="text-sm font-bold text-gray-200 flex items-center gap-2 border-b border-[#232328] pb-3">
              <Bell className="w-4.5 h-4.5 text-red-500" />
              Active System Incidents ({alerts.length})
            </h3>

            <div className="space-y-2 text-xs">
              {alerts.map((al) => (
                <div
                  key={al.id}
                  className="p-3 bg-red-950/10 border border-red-500/20 rounded-xl flex items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-4.5 h-4.5 text-red-500 shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-100">{al.serverName}</span>
                        <span className="text-[10px] uppercase px-1.5 py-0.2 rounded font-mono bg-[#232328] text-gray-400">
                          {al.metric} Incident
                        </span>
                      </div>
                      <p className="text-gray-400 mt-1 leading-normal">{al.message}</p>
                      <div className="text-[10px] text-gray-500 mt-1 font-mono">Dispatched at {al.timestamp}</div>
                    </div>
                  </div>

                  <button
                    onClick={() => onClearAlert(al.id)}
                    className="px-2.5 py-1 bg-red-950/40 hover:bg-red-900 text-red-400 border border-red-500/20 font-bold rounded"
                  >
                    Acknowledge
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
