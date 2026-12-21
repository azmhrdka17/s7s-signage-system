'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Save,
  ArrowLeft,
  Plus,
  Edit2,
  Trash2,
  Eye,
  Upload,
  Layers,
  Move,
  AlertCircle,
  CheckCircle2,
  Settings as SettingsIcon,
} from 'lucide-react';
import { CmsShell } from '../../../../../src/components/CmsShell';
import { useAuth } from '../../../../../src/context/AuthContext';
import { useI18n } from '../../../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../../../src/lib/api';
import Link from 'next/link';

interface Layout {
  id: string;
  name: string;
  status: string;
  resolutionWidth: number;
  resolutionHeight: number;
  orientation: string;
  zones: Zone[];
}

interface Zone {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  shape: string;
  borderRadius: number;
  widgetType?: string;
  widgetConfig?: any;
  playlistId?: string;
  zoneConfig?: any;
}

interface Playlist {
  id: string;
  name: string;
}

export default function LayoutEditorPage() {
  const params = useParams();
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { t } = useI18n();

  const layoutId = params.id as string;

  const [layout, setLayout] = useState<Layout | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const [zoneForm, setZoneForm] = useState({
    name: '',
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    zIndex: 0,
    shape: 'rect',
    borderRadius: 0,
    backgroundColor: '#000000',
    mode: 'empty' as 'empty' | 'playlist' | 'widget',
    playlistId: '',
    widgetType: '',
    widgetConfig: {} as any,
  });
  const [error, setError] = useState('');

  const canUpdate = hasPermission('layout:update');
  const canPublish = hasPermission('layout:publish');

  useEffect(() => {
    fetchLayout();
    fetchPlaylists();
  }, [layoutId]);

  const fetchLayout = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Layout>(`/api/v1/layouts/${layoutId}`);
      setLayout(data);
    } catch (err) {
      console.error(err);
      alert('Layout not found');
      router.push('/cms/layouts');
    } finally {
      setLoading(false);
    }
  };

  const fetchPlaylists = async () => {
    try {
      const data = await apiFetch<{ data: Playlist[] }>('/api/v1/playlists?limit=100');
      setPlaylists(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const openCreateZone = () => {
    setModalMode('create');
    setEditingZone(null);
    setZoneForm({
      name: `Zone ${(layout?.zones.length || 0) + 1}`,
      x: 0,
      y: 0,
      width: 50,
      height: 50,
      zIndex: layout?.zones.length || 0,
      shape: 'rect',
      borderRadius: 0,
      backgroundColor: '#000000',
      mode: 'empty',
      playlistId: '',
      widgetType: '',
      widgetConfig: {},
    });
    setError('');
    setModalOpen(true);
  };

  const openEditZone = (zone: Zone) => {
    setModalMode('edit');
    setEditingZone(zone);
    
    let mode: 'empty' | 'playlist' | 'widget' = 'empty';
    if (zone.playlistId) mode = 'playlist';
    else if (zone.widgetType) mode = 'widget';

    setZoneForm({
      name: zone.name,
      x: zone.x,
      y: zone.y,
      width: zone.width,
      height: zone.height,
      zIndex: zone.zIndex,
      shape: zone.shape || 'rect',
      borderRadius: zone.borderRadius || 0,
      backgroundColor: zone.zoneConfig?.backgroundColor || '#000000',
      mode,
      playlistId: zone.playlistId || '',
      widgetType: zone.widgetType || '',
      widgetConfig: zone.widgetConfig || {},
    });
    setError('');
    setModalOpen(true);
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const zoneData = {
        name: zoneForm.name,
        x: zoneForm.x,
        y: zoneForm.y,
        width: zoneForm.width,
        height: zoneForm.height,
        zIndex: zoneForm.zIndex,
        shape: zoneForm.shape,
        borderRadius: zoneForm.borderRadius,
        zoneConfig: {
          backgroundColor: zoneForm.backgroundColor,
          border: 'none',
          opacity: 1,
        },
        ...(zoneForm.mode === 'playlist' && { playlistId: zoneForm.playlistId }),
        ...(zoneForm.mode === 'widget' && { 
          widgetType: zoneForm.widgetType, 
          widgetConfig: zoneForm.widgetConfig || {} 
        }),
      };

      if (modalMode === 'create') {
        await apiFetch(`/api/v1/layouts/${layoutId}/zones`, {
          method: 'POST',
          body: JSON.stringify(zoneData),
        });
      } else if (editingZone) {
        await apiFetch(`/api/v1/layouts/${layoutId}/zones/${editingZone.id}`, {
          method: 'PUT',
          body: JSON.stringify(zoneData),
        });
      }

      setModalOpen(false);
      fetchLayout();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteZone = async (zoneId: string, name: string) => {
    if (!confirm(`Delete zone "${name}"?`)) return;

    try {
      await apiFetch(`/api/v1/layouts/${layoutId}/zones/${zoneId}`, {
        method: 'DELETE',
      });
      fetchLayout();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const handlePublish = async () => {
    if (!confirm('Publish this layout? It will create a snapshot and notify active screens.')) return;

    setPublishing(true);
    try {
      await apiFetch(`/api/v1/layouts/${layoutId}/publish`, {
        method: 'POST',
      });
      alert('Layout published successfully!');
      fetchLayout();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setPublishing(false);
    }
  };

  if (loading || !layout) {
    return (
      <CmsShell requiredPermission="layout:read">
        <div className="text-center py-12 text-slate-500 text-sm">{t('app.loading')}</div>
      </CmsShell>
    );
  }

  const sortedZones = [...layout.zones].sort((a, b) => a.zIndex - b.zIndex);

  return (
    <CmsShell requiredPermission="layout:read">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/cms/layouts"
              className="p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{layout.name}</h1>
              <p className="text-sm text-slate-600 mt-1">
                {layout.resolutionWidth}x{layout.resolutionHeight} ({layout.orientation})
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {layout.status === 'published' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 text-sm font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Published
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-sm font-medium">
                <AlertCircle className="w-4 h-4" />
                Draft
              </span>
            )}
            {canPublish && (
              <button
                onClick={handlePublish}
                disabled={publishing || layout.zones.length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold transition"
              >
                <Upload className="w-4 h-4" />
                {publishing ? 'Publishing...' : 'Publish'}
              </button>
            )}
          </div>
        </div>

        {/* Canvas Preview */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Layout Preview</h2>
            {canUpdate && (
              <button
                onClick={openCreateZone}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
              >
                <Plus className="w-4 h-4" />
                Add Zone
              </button>
            )}
          </div>

          <div className="bg-slate-900 rounded-lg p-4 overflow-auto">
            <div
              className="relative bg-slate-800 mx-auto"
              style={{
                width: `${Math.min(layout.resolutionWidth * 0.5, 960)}px`,
                height: `${Math.min(layout.resolutionHeight * 0.5, 540)}px`,
              }}
            >
              {sortedZones.map((zone) => {
                const scale = 0.5; // 50% scale for preview
                const bgColor = zone.zoneConfig?.backgroundColor || '#000000';
                
                return (
                  <div
                    key={zone.id}
                    className="absolute border-2 border-dashed border-blue-400 hover:border-blue-500 cursor-pointer transition"
                    style={{
                      left: `${zone.x}%`,
                      top: `${zone.y}%`,
                      width: `${zone.width}%`,
                      height: `${zone.height}%`,
                      zIndex: zone.zIndex,
                      backgroundColor: `${bgColor}40`, // Add transparency
                      borderRadius: zone.shape === 'circle' ? '50%' : `${zone.borderRadius}px`,
                    }}
                    onClick={() => openEditZone(zone)}
                    title={zone.name}
                  >
                    <div className="absolute top-1 left-1 px-2 py-0.5 bg-blue-600 text-white text-xs rounded font-medium">
                      {zone.name}
                    </div>
                  </div>
                );
              })}

              {layout.zones.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-sm">
                  No zones yet. Click "Add Zone" to create one.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Zone List */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">
            Zones ({layout.zones.length})
          </h2>

          {layout.zones.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">{t('app.noData')}</div>
          ) : (
            <div className="space-y-2">
              {sortedZones.map((zone) => (
                <div
                  key={zone.id}
                  className="flex items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-slate-400" />
                        <span className="font-semibold text-slate-900">{zone.name}</span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-mono">
                        z:{zone.zIndex}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1 space-x-3">
                      <span>Position: {zone.x}%, {zone.y}%</span>
                      <span>Size: {zone.width}% × {zone.height}%</span>
                      <span>Shape: {zone.shape}</span>
                      {zone.playlistId && (
                        <span className="text-blue-600 font-medium">📋 Playlist</span>
                      )}
                      {zone.widgetType && (
                        <span className="text-purple-600 font-medium">🔧 {zone.widgetType}</span>
                      )}
                    </div>
                  </div>
                  {canUpdate && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => openEditZone(zone)}
                        className="p-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteZone(zone.id, zone.name)}
                        className="p-2 rounded-lg border border-red-300 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Zone Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                {modalMode === 'create' ? 'Add Zone' : 'Edit Zone'}
              </h2>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSaveZone} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Zone Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={zoneForm.name}
                    onChange={(e) => setZoneForm({ ...zoneForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      X Position (%)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      step={0.1}
                      value={zoneForm.x}
                      onChange={(e) => setZoneForm({ ...zoneForm, x: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Y Position (%)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={100}
                      step={0.1}
                      value={zoneForm.y}
                      onChange={(e) => setZoneForm({ ...zoneForm, y: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Width (%)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      step={0.1}
                      value={zoneForm.width}
                      onChange={(e) => setZoneForm({ ...zoneForm, width: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Height (%)
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      max={100}
                      step={0.1}
                      value={zoneForm.height}
                      onChange={(e) => setZoneForm({ ...zoneForm, height: parseFloat(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Z-Index (Layer)
                    </label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={zoneForm.zIndex}
                      onChange={(e) => setZoneForm({ ...zoneForm, zIndex: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Shape</label>
                    <select
                      value={zoneForm.shape}
                      onChange={(e) => setZoneForm({ ...zoneForm, shape: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                      <option value="rect">Rectangle</option>
                      <option value="rounded">Rounded</option>
                      <option value="circle">Circle</option>
                    </select>
                  </div>
                </div>

                {zoneForm.shape === 'rounded' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Border Radius (px)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={zoneForm.borderRadius}
                      onChange={(e) => setZoneForm({ ...zoneForm, borderRadius: parseInt(e.target.value) })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Background Color
                  </label>
                  <input
                    type="color"
                    value={zoneForm.backgroundColor}
                    onChange={(e) => setZoneForm({ ...zoneForm, backgroundColor: e.target.value })}
                    className="w-full h-10 rounded-lg border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Content Mode
                  </label>
                  <div className="flex gap-2">
                    {(['empty', 'playlist', 'widget'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setZoneForm({ ...zoneForm, mode })}
                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition ${
                          zoneForm.mode === mode
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {mode.charAt(0).toUpperCase() + mode.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {zoneForm.mode === 'playlist' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Select Playlist
                    </label>
                    <select
                      value={zoneForm.playlistId}
                      onChange={(e) => setZoneForm({ ...zoneForm, playlistId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    >
                      <option value="">None</option>
                      {playlists.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {zoneForm.mode === 'widget' && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        Widget Type
                      </label>
                      <select
                        value={zoneForm.widgetType}
                        onChange={(e) => setZoneForm({ ...zoneForm, widgetType: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      >
                        <option value="">None</option>
                        <option value="running_text">Running Text</option>
                        <option value="datetime">Date & Time</option>
                        <option value="queue">Queue Box (Single)</option>
                        <option value="queue_widget">Queue Display (Multiple)</option>
                        <option value="weather">Weather</option>
                        <option value="countdown">Countdown</option>
                      </select>
                    </div>

                    {/* Widget Config Forms */}
                    {zoneForm.widgetType === 'running_text' && (
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Text
                        </label>
                        <input
                          type="text"
                          value={(zoneForm.widgetConfig as any)?.text || ''}
                          onChange={(e) => setZoneForm({
                            ...zoneForm,
                            widgetConfig: { text: e.target.value }
                          })}
                          placeholder="Enter running text..."
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                      </div>
                    )}

                    {zoneForm.widgetType === 'queue' && (
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Slot Number
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={(zoneForm.widgetConfig as any)?.slotNumber || 1}
                          onChange={(e) => setZoneForm({
                            ...zoneForm,
                            widgetConfig: { slotNumber: parseInt(e.target.value) || 1 }
                          })}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                      </div>
                    )}

                    {zoneForm.widgetType === 'queue_widget' && (
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">
                          Number of Slots
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="10"
                          value={(zoneForm.widgetConfig as any)?.slots || 5}
                          onChange={(e) => setZoneForm({
                            ...zoneForm,
                            widgetConfig: {
                              ...(zoneForm.widgetConfig || {}),
                              slots: parseInt(e.target.value) || 5
                            }
                          })}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                        />
                      </div>
                    )}
                  </>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold"
                  >
                    {saving ? 'Saving...' : 'Save Zone'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </CmsShell>
  );
}
