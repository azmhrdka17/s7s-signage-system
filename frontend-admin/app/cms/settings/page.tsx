'use client';

import React, { useEffect, useState } from 'react';
import { Settings as SettingsIcon, Save, RefreshCcw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';

interface Setting {
  id: string;
  scope: string;
  key: string;
  value: string;
  description?: string;
}

export default function SettingsPage() {
  const { t } = useI18n();

  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editedValues, setEditedValues] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const items = await apiFetch<Array<{key: string; value: string; scope: string; description?: string}>>('/api/v1/settings');
      // Backend uses 'key', frontend uses 'id'
      const data = items.map(item => ({
        ...item,
        id: item.key
      }));
      setSettings(data);
      const initial: Record<string, string> = {};
      data.forEach((s) => {
        initial[s.id] = s.value;
      });
      setEditedValues(initial);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const updates = settings
        .filter((s) => editedValues[s.id] !== s.value)
        .map((s) => ({
          key: s.key,
          value: editedValues[s.id],
        }));

      if (updates.length === 0) {
        setSuccess(t('settings.saved'));
        setSaving(false);
        return;
      }

      await apiFetch('/api/v1/settings/bulk', {
        method: 'PUT',
        body: JSON.stringify({ items: updates }),
      });

      setSuccess(t('settings.saved'));
      fetchSettings();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = settings.some((s) => editedValues[s.id] !== s.value);

  const settingsByScope = settings.reduce<Record<string, Setting[]>>((acc, setting) => {
    if (!acc[setting.scope]) acc[setting.scope] = [];
    acc[setting.scope].push(setting);
    return acc;
  }, {});

  return (
    <CmsShell requiredPermission="settings:manage">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('settings.title')}</h1>
            <p className="text-sm text-slate-600 mt-1">{t('settings.subtitle')}</p>
          </div>
          <button
            onClick={handleSave}
            disabled={!hasChanges || saving}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold transition"
          >
            <Save className="w-4 h-4" />
            {saving ? t('app.loading') : t('app.save')}
          </button>
        </div>

        {error && (
          <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{success}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            {t('app.loading')}
          </div>
        ) : settings.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
            {t('app.noData')}
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(settingsByScope).map(([scope, scopeSettings]) => (
              <div key={scope} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 border-b border-slate-200 px-5 py-3">
                  <div className="flex items-center gap-2">
                    <SettingsIcon className="w-4 h-4 text-slate-600" />
                    <h2 className="font-semibold text-slate-900">{scope}</h2>
                    <span className="text-xs text-slate-500">({scopeSettings.length})</span>
                  </div>
                </div>

                <div className="p-5 space-y-4">
                  {scopeSettings.map((setting) => (
                    <div key={setting.id} className="space-y-2">
                      <label className="block">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-medium text-slate-700">{setting.key}</span>
                          {editedValues[setting.id] !== setting.value && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 font-medium">
                              Modified
                            </span>
                          )}
                        </div>
                        {setting.description && (
                          <p className="text-xs text-slate-600 mb-2">{setting.description}</p>
                        )}
                        <input
                          type="text"
                          value={editedValues[setting.id] || ''}
                          onChange={(e) =>
                            setEditedValues({ ...editedValues, [setting.id]: e.target.value })
                          }
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CmsShell>
  );
}
