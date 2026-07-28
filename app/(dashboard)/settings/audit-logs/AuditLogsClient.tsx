"use client";

import { Fragment, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, ChevronDown, ChevronUp, FileJson, FileSpreadsheet } from 'lucide-react';
import { PermissionGate } from '@/components/auth/PermissionGate';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { format } from 'date-fns';

interface AuditLogsClientProps {
  initialLogs: any[];
  currentRange: string;
  currentSearch: string;
  currentSeverity: string;
}

export function AuditLogsClient({ initialLogs, currentRange, currentSearch, currentSeverity }: AuditLogsClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState(currentSearch);
  const [severityFilter, setSeverityFilter] = useState(currentSeverity);
  const [rangeFilter, setRangeFilter] = useState(currentRange);

  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const rowsPerPageOptions = [10, 15, 20, 25, 30, 50, 100];

  const toggleRow = (id: string) => {
    const newSet = new Set(expandedRows);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setExpandedRows(newSet);
  };

  const applyFilters = (newRange?: string, newSearch?: string, newSeverity?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    
    if (newRange !== undefined) params.set('range', newRange);
    else params.set('range', rangeFilter);
    
    if (newSearch !== undefined) {
      if (newSearch) params.set('search', newSearch);
      else params.delete('search');
    } else {
      if (search) params.set('search', search);
      else params.delete('search');
    }
    
    if (newSeverity !== undefined) {
      if (newSeverity !== 'all') params.set('severity', newSeverity);
      else params.delete('severity');
    } else {
      if (severityFilter !== 'all') params.set('severity', severityFilter);
      else params.delete('severity');
    }

    router.push(`?${params.toString()}`);
  };

  const handleExportJSON = () => {
    // OCSF-like Mapping
    const ocsfLogs = initialLogs.map(log => ({
      activity_id: log.audit_log_id,
      category_name: "Application Activity",
      class_name: "Entity Management",
      time: new Date(log.timestamp).getTime(),
      severity_id: log.severity === 'critical' ? 5 : log.severity === 'warning' ? 3 : 1,
      severity: log.severity,
      status: log.status,
      actor: {
        user: {
          uuid: log.actor_id,
          email_addr: log.actor_email
        }
      },
      action: log.action,
      unmapped: {
        resource_type: log.resource_type,
        resource_id: log.resource_id,
        old_values: log.old_values,
        new_values: log.new_values,
        metadata: log.metadata,
        ip_address: log.ip_address,
        user_agent: log.user_agent
      }
    }));
    
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(ocsfLogs, null, 2))}`;
    const link = document.createElement('a');
    link.href = jsonString;
    link.download = `audit-logs-ocsf-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const handleExportCSV = () => {
    if (initialLogs.length === 0) return;
    const headers = ['timestamp', 'actor_email', 'action', 'resource_type', 'resource_id', 'severity', 'status', 'ip_address'];
    const csvRows = [headers.join(',')];
    
    for (const log of initialLogs) {
      const values = headers.map(header => {
        const val = log[header] || '';
        const escaped = ('' + val).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    }
    
    const csvString = `data:text/csv;charset=utf-8,${encodeURIComponent(csvRows.join('\n'))}`;
    const link = document.createElement('a');
    link.href = csvString;
    link.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  // Prepare Chart Data
  const severityData = [
    { name: 'Info', value: initialLogs.filter(l => l.severity === 'info').length, color: '#3b82f6' },
    { name: 'Warning', value: initialLogs.filter(l => l.severity === 'warning').length, color: '#eab308' },
    { name: 'Critical', value: initialLogs.filter(l => l.severity === 'critical').length, color: '#ef4444' },
  ].filter(d => d.value > 0);

  // Group by hour or day depending on range
  const isHourly = ['15m', '1h', '24h'].includes(rangeFilter);
  const activityMap: Record<string, number> = {};
  
  initialLogs.forEach(log => {
    const d = new Date(log.timestamp);
    const key = isHourly ? format(d, 'HH:00') : format(d, 'MMM dd');
    activityMap[key] = (activityMap[key] || 0) + 1;
  });
  
  const activityData = Object.entries(activityMap)
    .map(([time, count]) => ({ time, count }))
    .reverse(); // Reverse because initialLogs is descending, we want ascending for chart

  // Pagination Logic
  const totalItems = initialLogs.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const paginatedLogs = initialLogs.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  return (
    <div className="space-y-6">
      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center gap-4 flex-1 w-full">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by email, action, resource, metadata..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') applyFilters(undefined, search, undefined);
              }}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          
          <select 
            value={severityFilter}
            onChange={(e) => {
              setSeverityFilter(e.target.value);
              applyFilters(undefined, undefined, e.target.value);
            }}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="all">All Severities</option>
            <option value="info">Info</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
          
          <select 
            value={rangeFilter}
            onChange={(e) => {
              setRangeFilter(e.target.value);
              applyFilters(e.target.value, undefined, undefined);
            }}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="15m">Last 15 Minutes</option>
            <option value="1h">Last 1 Hour</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>

        <PermissionGate action="audit:Export" resource="arn:pbac-template:audit:exports">
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportJSON}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-medium transition-colors border border-indigo-200 whitespace-nowrap"
            >
              <FileJson className="h-4 w-4" />
              OCSF JSON
            </button>
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 px-4 py-2 bg-green-50 text-green-700 hover:bg-green-100 rounded-lg font-medium transition-colors border border-green-200 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-4 w-4" />
              CSV
            </button>
          </div>
        </PermissionGate>
      </div>

      {/* Analytics Charts */}
      {initialLogs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-medium text-gray-500 mb-4">Activity Over Time</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData}>
                  <XAxis dataKey="time" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                  <RechartsTooltip 
                    cursor={{fill: 'transparent'}}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)' }}
                  />
                  <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-sm font-medium text-gray-500 mb-4">Event Severity</h3>
            <div className="h-64 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-4 mt-2">
              {severityData.map((s, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-gray-600">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                  {s.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-500 font-medium border-b border-gray-200">
              <tr>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Actor</th>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">Resource</th>
                <th className="px-6 py-4">Status / Severity</th>
                <th className="px-6 py-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedLogs.map((log) => (
                <Fragment key={log.audit_log_id}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-gray-500">
                      {new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'medium' }).format(new Date(log.timestamp))}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{log.actor_email || 'System'}</div>
                      <div className="text-xs text-gray-400">{log.ip_address}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-semibold text-gray-700">{log.action}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-gray-900">{log.resource_type}</div>
                      <div className="text-xs font-mono text-gray-500 truncate max-w-[150px]">{log.resource_id}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col gap-1 items-start">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${getSeverityColor(log.severity)}`}>
                          {log.severity.toUpperCase()}
                        </span>
                        {log.status === 'failure' && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-200">
                            FAILED
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => toggleRow(log.audit_log_id)}
                        className="text-gray-400 hover:text-indigo-600 transition-colors"
                      >
                        {expandedRows.has(log.audit_log_id) ? <ChevronUp className="h-5 w-5 ml-auto" /> : <ChevronDown className="h-5 w-5 ml-auto" />}
                      </button>
                    </td>
                  </tr>
                  
                  {/* Expanded JSON Diff Row */}
                  {expandedRows.has(log.audit_log_id) && (
                    <tr className="bg-gray-50/50">
                      <td colSpan={6} className="px-6 py-4 border-t border-gray-100">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {log.old_values && (
                            <div>
                              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Previous State</h4>
                              <pre className="bg-white p-4 rounded-lg border border-gray-200 text-xs font-mono overflow-auto max-h-[300px] shadow-inner text-red-700">
                                {JSON.stringify(log.old_values, null, 2)}
                              </pre>
                            </div>
                          )}
                          {log.new_values && (
                            <div>
                              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">New State</h4>
                              <pre className="bg-white p-4 rounded-lg border border-gray-200 text-xs font-mono overflow-auto max-h-[300px] shadow-inner text-green-700">
                                {JSON.stringify(log.new_values, null, 2)}
                              </pre>
                            </div>
                          )}
                          {log.metadata && (
                            <div className="col-span-full">
                              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Metadata Context</h4>
                              <pre className="bg-white p-4 rounded-lg border border-gray-200 text-xs font-mono overflow-auto max-h-[150px] shadow-inner text-gray-700">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
              
              {initialLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No audit logs found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {initialLogs.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl gap-4">
            <div className="flex items-center text-sm text-gray-500">
              <span className="mr-2">Show</span>
              <select
                value={rowsPerPage}
                onChange={(e) => {
                  setRowsPerPage(Number(e.target.value));
                  setPage(1);
                }}
                className="border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
              >
                {rowsPerPageOptions.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <span className="ml-2">rows per page</span>
            </div>

            <div className="flex items-center space-x-2">
              <div className="text-sm text-gray-500 mr-2 flex items-center space-x-2">
                <span>Page</span>
                <select
                  value={page}
                  onChange={(e) => setPage(Number(e.target.value))}
                  className="border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                >
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
                <span>of {totalPages} ({totalItems} total)</span>
              </div>
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 border border-gray-300 rounded bg-white text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages || totalPages === 0}
                className="px-3 py-1 border border-gray-300 rounded bg-white text-gray-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
