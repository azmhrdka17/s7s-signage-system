'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Tv,
  Power,
  Copy,
  CheckCheck,
  AlertCircle,
  CheckCircle2,
  MonitorPlay,
  MapPin,
  Layers,
} from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useAuth } from '../../../src/context/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';

interface Screen {
  id: string;
  name: string;
  code?: string;
  groupName?: string;
  location?: string;
  status: string;
  lastSeen?: string;
  createdAt: string;
  activeLayout?: {
    id: string;
    name: string;
    status: string;
  };
}

interface Layout {
  id: string;
  name: string;
  status: string;
}

export default function ScreensPage() {
  const { hasPermission } = useAuth();
  const { t } = useI18n();

  const [screens, setScreens] = useState<Screen[]>([]);
  const [layouts, setLayouts] = useState<Layout[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'pairing'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    groupName: '',
    location: '',
    activeLayoutId: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [pairingCode, setPairingCode] = useState('');
  const [pairingExpiry, setPairingExpiry] = useState<Date | null>(null);
  const [token, setToken] = useState('');
  const [copied, setCopied] = useState(false);

  const canCreate = hasPermission('screen:create') || hasPermission('screen:manage');
  const canUpdate = hasPermission('screen:update') || hasPermission('screen:manage');
  const canDelete = hasPermission('screen:delete') || hasPermission('screen:manage');

  useEffect(() => {
    fetchScreens();
    fetchLayouts();
  }, []);

  const fetchScreens = async () => {
    setLoading(true);
    try {
      const response = await apiFetch<{ data: Screen[]; meta?: any } | Screen[]>('/api/v1/screens');
      console.log('🔍 Screens API Response:', response);
      
      // Handle both formats: {data: [...]} or directly [...]
      const screensData = Array.isArray(response) ? response : (response as any).data;
      
      console.log('🔍 Screens data:', screensData);
      console.log('🔍 Is array?:', Array.isArray(screensData));
      setScreens(Array.isArray(screensData) ? screensData : []);
      console.log('✅ Screens set!', screensData?.length, 'screens');
    } catch (err) {
      console.error('❌ Fetch screens error:', err);
      setScreens([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchLayouts = async () => {
    try {
      const response = await apiFetch<{ data: Layout[]; meta?: any }>('/api/v1/layouts?limit=100&publishedOnly=true');
      setLayouts(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const openCreateModal = () => {
    setModalMode('create');
    setEditingId(null);
    setFormData({
      name: '',
      code: '',
      groupName: '',
      location: '',
      activeLayoutId: '',
    });
    setError('');
    setToken('');
    setModalOpen(true);
  };

  const openEditModal = (screen: Screen) => {
    setModalMode('edit');
    setEditingId(screen.id);
    setFormData({
      name: screen.name,
      code: screen.code || '',
      groupName: screen.groupName || '',
      location: screen.location || '',
      activeLayoutId: screen.activeLayout?.id || '',
    });
    setError('');
    setToken('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (modalMode === 'create') {
        // Filter out empty activeLayoutId
        const payload: any = { ...formData };
        if (!payload.activeLayoutId) {
          delete payload.activeLayoutId;
        }
        
        const response = await apiFetch<{ screen: any; token: string }>('/api/v1/screens', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setToken(response.token); // Show token once
        fetchScreens();
      } else if (editingId) {
        // Filter out empty activeLayoutId
        const payload: any = { ...formData };
        if (!payload.activeLayoutId) {
          delete payload.activeLayoutId;
        }
        
        await apiFetch(`/api/v1/screens/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setModalOpen(false);
        fetchScreens();
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGeneratePairingCode = async () => {
    setModalMode('pairing');
    setError('');
    setSubmitting(true);

    try {
      const data = await apiFetch<{ code: string; expiresAt: string }>('/api/v1/screens/pairing-code', {
        method: 'POST',
      });
      setPairingCode(data.code);
      setPairingExpiry(new Date(data.expiresAt));
      setModalOpen(true);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete screen "${name}"?`)) return;

    try {
      await apiFetch(`/api/v1/screens/${id}`, { method: 'DELETE' });
      fetchScreens();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredScreens = screens.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.code?.toLowerCase().includes(search.toLowerCase()) ||
      s.groupName?.toLowerCase().includes(search.toLowerCase()) ||
      s.location?.toLowerCase().includes(search.toLowerCase()),
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-emerald-100 text-emerald-700';
      case 'warning':
        return 'bg-orange-100 text-orange-700';
      case 'offline':
        return 'bg-red-100 text-red-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <CheckCircle2 className="w-3 h-3" />;
      case 'warning':
        return <AlertCircle className="w-3 h-3" />;
      case 'offline':
        return <Power className="w-3 h-3" />;
      default:
        return null;
    }
  };

  return (
    <CmsShell requiredPermission="screen:read">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Screen Management</h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage digital signage screens and pairing codes
            </p>
          </div>
          {canCreate && (
            <div className="flex gap-2">
              <button
                onClick={handleGeneratePairingCode}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-blue-600 text-blue-600 text-sm font-semibold hover:bg-blue-50 transition"
              >
                <MonitorPlay className="w-4 h-4" />
                Generate Pairing Code
              </button>
              <button
                onClick={openCreateModal}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
              >
                <Plus className="w-4 h-4" />
                Add Screen
              </button>
            </div>
          )}
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search screens by name, code, group, or location..."
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Grid */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">{t('app.loading')}</div>
          ) : filteredScreens.length === 0 ? (
            <div className="text-center py-12">
              <Tv className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">{t('app.noData')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredScreens.map((screen) => (
                <div
                  key={screen.id}
                  className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Tv className="w-4 h-4 text-blue-600 shrink-0" />
                        <h3 className="font-semibold text-slate-900 truncate">{screen.name}</h3>
                      </div>
                      {screen.code && (
                        <p className="text-xs text-slate-500 mt-1 font-mono">{screen.code}</p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium flex items-center gap-1 ${getStatusColor(
                        screen.status,
                      )}`}
                    >
                      {getStatusIcon(screen.status)}
                      {screen.status}
                    </span>
                  </div>

                  {(screen.groupName || screen.location) && (
                    <div className="space-y-1">
                      {screen.groupName && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <Layers className="w-3.5 h-3.5 shrink-0" />
                          <span>{screen.groupName}</span>
                        </div>
                      )}
                      {screen.location && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-600">
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{screen.location}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {screen.activeLayout ? (
                    <div className="text-xs text-slate-700 bg-slate-50 rounded-lg p-2">
                      <div className="font-medium">Active Layout:</div>
                      <div className="truncate mt-0.5">{screen.activeLayout.name}</div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500 italic">No layout assigned</div>
                  )}

                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    {canUpdate && (
                      <button
                        onClick={() => openEditModal(screen)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        onClick={() => handleDelete(screen.id, screen.name)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 transition"
                        title="Delete Screen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && modalMode !== 'pairing' && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                {modalMode === 'create' ? 'Add Screen' : 'Edit Screen'}
              </h2>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              {token && modalMode === 'create' && (
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 space-y-2">
                  <div className="text-sm font-semibold text-emerald-900">
                    Screen Created! Token (save this):
                  </div>
                  <div className="flex items-center gap-2 p-3 bg-white rounded border border-emerald-300">
                    <code className="flex-1 text-xs font-mono text-slate-900 break-all select-all">
                      {token}
                    </code>
                    <button
                      onClick={() => copyToClipboard(token)}
                      className="p-2 rounded hover:bg-slate-100"
                    >
                      {copied ? (
                        <CheckCheck className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4 text-slate-600" />
                      )}
                    </button>
                  </div>
                  <div className="text-xs text-emerald-700">
                    This token is shown once. Copy it now and configure it in the player.
                  </div>
                  <button
                    onClick={() => setModalOpen(false)}
                    className="w-full mt-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
                  >
                    Close
                  </button>
                </div>
              )}

              {!token && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Code</label>
                    <input
                      type="text"
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      placeholder="SCREEN-001"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Group Name
                    </label>
                    <input
                      type="text"
                      value={formData.groupName}
                      onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
                      placeholder="Lobby, Floor 2, etc."
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      placeholder="Building A, Room 101"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Active Layout
                    </label>
                    <select
                      value={formData.activeLayoutId}
                      onChange={(e) => setFormData({ ...formData, activeLayoutId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">None</option>
                      {layouts.map((layout) => (
                        <option key={layout.id} value={layout.id}>
                          {layout.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 transition"
                    >
                      {t('app.cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold transition"
                    >
                      {submitting ? t('app.loading') : t('app.save')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Pairing Code Modal */}
      {modalOpen && modalMode === 'pairing' && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-900">Pairing Code Generated</h2>
            <p className="text-sm text-slate-600">
              Enter this code on the player screen to pair it:
            </p>

            <div className="flex items-center justify-center p-6 bg-slate-100 rounded-lg border-2 border-slate-300">
              <code className="text-4xl font-bold font-mono text-blue-600 tracking-widest select-all">
                {pairingCode}
              </code>
            </div>

            {pairingExpiry && (
              <div className="text-xs text-slate-500 text-center">
                Expires at: {pairingExpiry.toLocaleTimeString('id-ID')}
              </div>
            )}

            <button
              onClick={() => {
                setModalOpen(false);
                setPairingCode('');
              }}
              className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </CmsShell>
  );
}
