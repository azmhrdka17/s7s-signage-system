'use client';

import React, { useEffect, useState } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  Server,
  Eye,
  X,
  FileJson,
  Clock,
  MapPin,
  Tag,
  RefreshCw,
} from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';

interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress?: string;
  changes?: any;
  userId?: string;
  tenantId?: string;
}

interface PaginatedResponse {
  data: AuditLog[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function AuditLogsPage() {
  const { t } = useI18n();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(50);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [filters, setFilters] = useState({
    actor: '',
    action: '',
    resource: '',
    dateFrom: '',
    dateTo: '',
  });

  const [appliedFilters, setAppliedFilters] = useState(filters);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    fetchLogs();
  }, [page, appliedFilters]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(appliedFilters.actor && { actor: appliedFilters.actor }),
        ...(appliedFilters.action && { action: appliedFilters.action }),
        ...(appliedFilters.resource && { resource: appliedFilters.resource }),
        ...(appliedFilters.dateFrom && { dateFrom: appliedFilters.dateFrom }),
        ...(appliedFilters.dateTo && { dateTo: appliedFilters.dateTo }),
      });

      const data = await apiFetch<PaginatedResponse>(`/api/v1/audit-logs?${params.toString()}`);
      setLogs(data.data);
      setTotal(data.meta.total);
      setTotalPages(data.meta.totalPages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    setAppliedFilters(filters);
    setPage(1);
  };

  const resetFilters = () => {
    const empty = {
      actor: '',
      action: '',
      resource: '',
      dateFrom: '',
      dateTo: '',
    };
    setFilters(empty);
    setAppliedFilters(empty);
    setPage(1);
  };

  const formatChanges = (changes: any) => {
    if (!changes) return '-';
    try {
      const parsed = typeof changes === 'string' ? JSON.parse(changes) : changes;
      return JSON.stringify(parsed, null, 2);
    } catch {
      return String(changes);
    }
  };

  const openDetailModal = (log: AuditLog) => {
    setSelectedLog(log);
    setShowDetailModal(true);
  };

  const getActionColor = (action: string): string => {
    const actionLower = action.toLowerCase();
    if (actionLower.includes('create')) return 'bg-green-100 text-green-700';
    if (actionLower.includes('update')) return 'bg-blue-100 text-blue-700';
    if (actionLower.includes('delete')) return 'bg-red-100 text-red-700';
    if (actionLower.includes('login')) return 'bg-purple-100 text-purple-700';
    if (actionLower.includes('logout')) return 'bg-gray-100 text-gray-700';
    return 'bg-cyan-100 text-cyan-700';
  };

  return (
    <CmsShell requiredPermission="audit:read">
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <History className="w-8 h-8 text-blue-600" />
              {t('audit.title')}
            </h1>
            <p className="text-gray-600 mt-1">{t('audit.subtitle')}</p>
          </div>
          <button
            onClick={fetchLogs}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Stats Banner */}
        <div className="bg-blue-50 border-l-4 border-blue-500 rounded-r-lg p-4">
          <p className="text-sm text-blue-800">
            <strong>{total.toLocaleString()}</strong> audit log entries recorded
            {appliedFilters.dateFrom && appliedFilters.dateTo && (
              <> from <strong>{appliedFilters.dateFrom}</strong> to <strong>{appliedFilters.dateTo}</strong></>
            )}
          </p>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center gap-2 text-gray-700">
            <Filter className="w-5 h-5" />
            <span className="text-sm font-semibold">{t('app.filter')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('audit.actor')}
              </label>
              <input
                type="text"
                value={filters.actor}
                onChange={(e) => setFilters({ ...filters, actor: e.target.value })}
                placeholder="Search by user email..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('audit.action')}
              </label>
              <select
                value={filters.action}
                onChange={(e) => setFilters({ ...filters, action: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Actions</option>
                <option value="CREATE">CREATE</option>
                <option value="UPDATE">UPDATE</option>
                <option value="DELETE">DELETE</option>
                <option value="LOGIN">LOGIN</option>
                <option value="LOGOUT">LOGOUT</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('audit.resource')}
              </label>
              <select
                value={filters.resource}
                onChange={(e) => setFilters({ ...filters, resource: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Resources</option>
                <option value="User">User</option>
                <option value="Role">Role</option>
                <option value="Layout">Layout</option>
                <option value="Screen">Screen</option>
                <option value="Media">Media</option>
                <option value="Playlist">Playlist</option>
                <option value="Setting">Setting</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('audit.dateFrom')}
              </label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('audit.dateTo')}
              </label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={applyFilters}
              className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
            >
              {t('app.filter')}
            </button>
            <button
              onClick={resetFilters}
              className="px-6 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition"
            >
              {t('app.reset')}
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="text-center py-16 text-gray-500">
              <RefreshCw className="w-8 h-8 mx-auto mb-3 animate-spin text-blue-600" />
              {t('app.loading')}
            </div>
          ) : logs.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <History className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              {t('app.noData')}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="text-left py-3 px-6 font-semibold text-gray-700 uppercase text-xs">
                        {t('audit.timestamp')}
                      </th>
                      <th className="text-left py-3 px-6 font-semibold text-gray-700 uppercase text-xs">
                        {t('audit.actor')}
                      </th>
                      <th className="text-left py-3 px-6 font-semibold text-gray-700 uppercase text-xs">
                        {t('audit.action')}
                      </th>
                      <th className="text-left py-3 px-6 font-semibold text-gray-700 uppercase text-xs">
                        {t('audit.resource')}
                      </th>
                      <th className="text-left py-3 px-6 font-semibold text-gray-700 uppercase text-xs">
                        {t('audit.target')}
                      </th>
                      <th className="text-left py-3 px-6 font-semibold text-gray-700 uppercase text-xs">
                        {t('audit.ip')}
                      </th>
                      <th className="text-right py-3 px-6 font-semibold text-gray-700 uppercase text-xs">
                        {t('app.actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50 transition">
                        <td className="py-4 px-6 text-gray-700 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span className="text-sm">
                              {new Date(log.timestamp).toLocaleString('id-ID', {
                                dateStyle: 'short',
                                timeStyle: 'medium',
                              })}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            {log.actor === 'SYSTEM' ? (
                              <>
                                <Server className="w-4 h-4 text-gray-400 shrink-0" />
                                <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-700 font-medium">
                                  {t('audit.systemActor')}
                                </span>
                              </>
                            ) : (
                              <>
                                <User className="w-4 h-4 text-blue-500 shrink-0" />
                                <span className="text-sm text-gray-900 font-medium">{log.actor}</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${getActionColor(log.action)}`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <Tag className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-900 font-medium">{log.resource}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-xs text-gray-600 font-mono bg-gray-50 px-2 py-1 rounded truncate max-w-xs inline-block">
                            {log.resourceId || '-'}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            {log.ipAddress || '-'}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => openDetailModal(log)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition inline-flex items-center gap-1 text-sm"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                            Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
                <div className="text-sm text-gray-600">
                  {t('app.page')} <strong>{page}</strong> {t('app.of')} <strong>{totalPages}</strong>
                  {' '}({total.toLocaleString()} total entries)
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                    className="p-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={page >= totalPages}
                    className="p-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {showDetailModal && selectedLog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <FileJson className="w-6 h-6 text-blue-600" />
                Audit Log Details
              </h2>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Info Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    Timestamp
                  </label>
                  <div className="flex items-center gap-2 text-sm text-gray-900">
                    <Clock className="w-4 h-4 text-gray-400" />
                    {new Date(selectedLog.timestamp).toLocaleString('en-US', {
                      dateStyle: 'long',
                      timeStyle: 'long',
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    Actor
                  </label>
                  <div className="flex items-center gap-2 text-sm text-gray-900">
                    {selectedLog.actor === 'SYSTEM' ? (
                      <>
                        <Server className="w-4 h-4 text-gray-400" />
                        <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">
                          SYSTEM
                        </span>
                      </>
                    ) : (
                      <>
                        <User className="w-4 h-4 text-blue-500" />
                        <span className="font-medium">{selectedLog.actor}</span>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    Action
                  </label>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getActionColor(selectedLog.action)}`}>
                    {selectedLog.action}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    Resource
                  </label>
                  <div className="flex items-center gap-2 text-sm text-gray-900">
                    <Tag className="w-4 h-4 text-gray-400" />
                    <span className="font-medium">{selectedLog.resource}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    Resource ID
                  </label>
                  <div className="text-xs text-gray-700 font-mono bg-gray-50 px-2 py-1 rounded break-all">
                    {selectedLog.resourceId || 'N/A'}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">
                    IP Address
                  </label>
                  <div className="flex items-center gap-2 text-sm text-gray-900">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    {selectedLog.ipAddress || 'N/A'}
                  </div>
                </div>
              </div>

              {/* Changes/Details */}
              {selectedLog.changes && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">
                    Change Details (JSON)
                  </label>
                  <pre className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs font-mono overflow-x-auto max-h-96">
                    {formatChanges(selectedLog.changes)}
                  </pre>
                </div>
              )}

              {/* Additional Info */}
              {(selectedLog.userId || selectedLog.tenantId) && (
                <div className="pt-4 border-t border-gray-200">
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-3">
                    Additional Information
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedLog.userId && (
                      <div className="text-xs">
                        <span className="text-gray-500">User ID:</span>{' '}
                        <span className="font-mono text-gray-700">{selectedLog.userId}</span>
                      </div>
                    )}
                    {selectedLog.tenantId && (
                      <div className="text-xs">
                        <span className="text-gray-500">Tenant ID:</span>{' '}
                        <span className="font-mono text-gray-700">{selectedLog.tenantId}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </CmsShell>
  );
}
