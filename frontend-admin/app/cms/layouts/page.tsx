'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Filter,
  Copy,
  Edit2,
  Trash2,
  Tv,
  Layout as LayoutIcon,
  Monitor,
  CheckCircle2,
  FileText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useAuth } from '../../../src/context/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';
import Link from 'next/link';

interface Layout {
  id: string;
  name: string;
  status: string;
  resolutionWidth: number;
  resolutionHeight: number;
  orientation: string;
  isTemplate: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    zones: number;
    screensActive: number;
  };
}

interface PaginatedResponse {
  data: Layout[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export default function LayoutsPage() {
  const { hasPermission } = useAuth();
  const { t } = useI18n();

  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [filters, setFilters] = useState({
    search: '',
    orientation: 'all',
    status: 'all',
    templateOnly: false,
  });

  const [appliedFilters, setAppliedFilters] = useState(filters);

  const canCreate = hasPermission('layout:create');
  const canUpdate = hasPermission('layout:update');
  const canDelete = hasPermission('layout:delete');

  useEffect(() => {
    fetchLayouts();
  }, [page, appliedFilters]);

  const fetchLayouts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(appliedFilters.search && { search: appliedFilters.search }),
      });

      const data = await apiFetch<PaginatedResponse>(`/api/v1/layouts?${params.toString()}`);
      
      // Filter client-side for orientation, status, template
      let filtered = data.data;
      
      if (appliedFilters.orientation !== 'all') {
        filtered = filtered.filter((l) => l.orientation === appliedFilters.orientation);
      }
      
      if (appliedFilters.status !== 'all') {
        filtered = filtered.filter((l) => l.status === appliedFilters.status);
      }
      
      if (appliedFilters.templateOnly) {
        filtered = filtered.filter((l) => l.isTemplate);
      }

      setLayouts(filtered);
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
      search: '',
      orientation: 'all',
      status: 'all',
      templateOnly: false,
    };
    setFilters(empty);
    setAppliedFilters(empty);
    setPage(1);
  };

  const handleClone = async (id: string, name: string) => {
    if (!canCreate) return;

    try {
      await apiFetch(`/api/v1/layouts/${id}/duplicate`, {
        method: 'POST',
      });
      fetchLayouts();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!canDelete) return;
    if (!confirm(`Delete layout "${name}"?`)) return;

    try {
      await apiFetch(`/api/v1/layouts/${id}`, {
        method: 'DELETE',
      });
      fetchLayouts();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  return (
    <CmsShell requiredPermission="layout:read">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Layout Management</h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage layouts, templates, and screen configurations
            </p>
          </div>
          {canCreate && (
            <Link
              href="/cms/layouts/new"
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              New Layout
            </Link>
          )}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex items-center gap-2 text-slate-700">
            <Filter className="w-4 h-4" />
            <span className="text-sm font-semibold">{t('app.filter')}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {t('app.search')}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                  placeholder="Search layouts..."
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Orientation
              </label>
              <select
                value={filters.orientation}
                onChange={(e) => setFilters({ ...filters, orientation: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All</option>
                <option value="landscape">Landscape</option>
                <option value="portrait">Portrait</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Status
              </label>
              <select
                value={filters.status}
                onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={filters.templateOnly}
                  onChange={(e) => setFilters({ ...filters, templateOnly: e.target.checked })}
                  className="rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-700">Templates Only</span>
              </label>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={applyFilters}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              {t('app.filter')}
            </button>
            <button
              onClick={resetFilters}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
            >
              {t('app.reset')}
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">{t('app.loading')}</div>
          ) : layouts.length === 0 ? (
            <div className="text-center py-12">
              <LayoutIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">{t('app.noData')}</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {layouts.map((layout) => (
                  <div
                    key={layout.id}
                    className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {layout.orientation === 'landscape' ? (
                            <Monitor className="w-4 h-4 text-blue-600 shrink-0" />
                          ) : (
                            <Tv className="w-4 h-4 text-purple-600 shrink-0 rotate-90" />
                          )}
                          <h3 className="font-semibold text-slate-900 truncate">{layout.name}</h3>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {layout.resolutionWidth}x{layout.resolutionHeight}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        {layout.isTemplate && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 font-medium">
                            Template
                          </span>
                        )}
                        {layout.status === 'published' ? (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Published
                          </span>
                        ) : (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium flex items-center gap-1">
                            <FileText className="w-3 h-3" />
                            Draft
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <div className="flex items-center gap-1">
                        <LayoutIcon className="w-3.5 h-3.5" />
                        <span>{layout._count.zones} zones</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Tv className="w-3.5 h-3.5" />
                        <span>{layout._count.screensActive} screens</span>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      {canUpdate && (
                        <Link
                          href={`/cms/layouts/${layout.id}/editor`}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </Link>
                      )}
                      {canCreate && (
                        <button
                          onClick={() => handleClone(layout.id, layout.name)}
                          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-blue-300 text-blue-700 text-sm font-medium hover:bg-blue-50 transition"
                          title="Clone Layout"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {canDelete && !layout.isTemplate && (
                        <button
                          onClick={() => handleDelete(layout.id, layout.name)}
                          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 transition"
                          title="Delete Layout"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-200">
                  <div className="text-sm text-slate-600">
                    {t('app.page')} {page} {t('app.of')} {totalPages} ({total} total)
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setPage(page - 1)}
                      disabled={page === 1}
                      className="p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setPage(page + 1)}
                      disabled={page >= totalPages}
                      className="p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </CmsShell>
  );
}
