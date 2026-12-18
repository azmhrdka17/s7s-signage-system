'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Users,
  Shield,
  CheckSquare,
  Square,
  AlertCircle,
} from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useAuth } from '../../../src/context/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';

interface Role {
  id: string;
  name: string;
  description?: string;
  isSystemRole: boolean;
  _count?: {
    users: number;
    permissions: number;
  };
}

interface Permission {
  id: string;
  name: string;
  description?: string;
  category?: string;
}

export default function RolesPage() {
  const { hasPermission } = useAuth();
  const { t } = useI18n();

  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissionIds: [] as string[],
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canCreate = hasPermission('role:create');
  const canUpdate = hasPermission('role:update');
  const canDelete = hasPermission('role:delete');

  useEffect(() => {
    fetchRoles();
    fetchPermissions();
  }, []);

  const fetchRoles = async () => {
    setLoading(true);
    try {
      const response = await apiFetch<Role[] | { data: Role[]; meta?: any }>('/api/v1/roles');
      // Backend might return array directly OR {data: [], meta: {}}
      const rolesData = Array.isArray(response) ? response : response.data;
      setRoles(rolesData || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPermissions = async () => {
    try {
      // Backend doesn't have /api/v1/permissions endpoint
      // Get all permissions from roles instead
      const response = await apiFetch<Role[] | { data: Role[]; meta?: any }>('/api/v1/roles');
      
      // Backend might return array directly OR {data: [], meta: {}}
      const roles = Array.isArray(response) ? response : (response.data || []);
      
      // Safety check: ensure roles is array
      if (!Array.isArray(roles) || roles.length === 0) {
        console.error('Invalid roles response:', response);
        return;
      }
      
      // Fetch each role detail to get permissions
      const allPermissions: Permission[] = [];
      const permissionIds = new Set<string>();
      
      for (const role of roles.slice(0, 3)) { // Fetch from first 3 roles to get most permissions
        try {
          const detail = await apiFetch<{ permissions: Permission[] }>(`/api/v1/roles/${role.id}`);
          if (detail.permissions && Array.isArray(detail.permissions)) {
            detail.permissions.forEach(p => {
              if (!permissionIds.has(p.id)) {
                permissionIds.add(p.id);
                allPermissions.push(p);
              }
            });
          }
        } catch (err) {
          console.error(`Failed to fetch role ${role.id}:`, err);
        }
      }
      
      setPermissions(allPermissions);
    } catch (err) {
      console.error('fetchPermissions error:', err);
    }
  };

  const openCreateModal = () => {
    setModalMode('create');
    setEditingId(null);
    setFormData({
      name: '',
      description: '',
      permissionIds: [],
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = async (role: Role) => {
    setModalMode('edit');
    setEditingId(role.id);
    setError('');

    try {
      const detail = await apiFetch<{ permissions: Permission[] }>(`/api/v1/roles/${role.id}`);
      setFormData({
        name: role.name,
        description: role.description || '',
        permissionIds: detail.permissions.map((p) => p.id),
      });
      setModalOpen(true);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (modalMode === 'create') {
        await apiFetch('/api/v1/roles', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      } else if (editingId) {
        await apiFetch(`/api/v1/roles/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(formData),
        });
      }
      setModalOpen(false);
      fetchRoles();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(t('roles.deleteConfirm', { name }))) return;

    try {
      await apiFetch(`/api/v1/roles/${id}`, { method: 'DELETE' });
      fetchRoles();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const togglePermission = (permId: string) => {
    if (formData.permissionIds.includes(permId)) {
      setFormData({
        ...formData,
        permissionIds: formData.permissionIds.filter((id) => id !== permId),
      });
    } else {
      setFormData({
        ...formData,
        permissionIds: [...formData.permissionIds, permId],
      });
    }
  };

  const toggleCategory = (category: string) => {
    const categoryPerms = permissions.filter((p) => p.category === category).map((p) => p.id);
    const allSelected = categoryPerms.every((id) => formData.permissionIds.includes(id));

    if (allSelected) {
      setFormData({
        ...formData,
        permissionIds: formData.permissionIds.filter((id) => !categoryPerms.includes(id)),
      });
    } else {
      const newIds = [...formData.permissionIds];
      categoryPerms.forEach((id) => {
        if (!newIds.includes(id)) newIds.push(id);
      });
      setFormData({ ...formData, permissionIds: newIds });
    }
  };

  const permsByCategory = permissions.reduce<Record<string, Permission[]>>((acc, perm) => {
    const cat = perm.category || 'Other';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(perm);
    return acc;
  }, {});

  return (
    <CmsShell requiredPermission="role:read">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('roles.title')}</h1>
            <p className="text-sm text-slate-600 mt-1">{t('roles.subtitle')}</p>
          </div>
          {canCreate && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              {t('roles.addRole')}
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">{t('app.loading')}</div>
          ) : roles.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">{t('app.noData')}</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roles.map((role) => (
                <div
                  key={role.id}
                  className="border border-slate-200 rounded-xl p-4 hover:shadow-md transition space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-blue-600 shrink-0" />
                        <h3 className="font-semibold text-slate-900 truncate">{role.name}</h3>
                      </div>
                      {role.description && (
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {role.description}
                        </p>
                      )}
                    </div>
                    {role.isSystemRole && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                        {t('roles.systemRole')}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-600">
                    <div className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      <span>
                        {role._count?.users || 0} {t('roles.usersCount')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Shield className="w-3.5 h-3.5" />
                      <span>
                        {role._count?.permissions || 0} {t('roles.permissionsCount')}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-100">
                    {canUpdate && (
                      <button
                        onClick={() => openEditModal(role)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        {t('app.edit')}
                      </button>
                    )}
                    {canDelete && !role.isSystemRole && (
                      <button
                        onClick={() => handleDelete(role.id, role.name)}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 transition"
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
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-8">
            <div className="p-6 space-y-4 max-h-[85vh] overflow-y-auto">
              <h2 className="text-xl font-bold text-slate-900">
                {modalMode === 'create' ? t('roles.addRole') : t('roles.editRole')}
              </h2>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('roles.name')}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('roles.description')}
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={2}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="block text-sm font-medium text-slate-700">
                      {t('roles.permissionMatrix')}
                    </label>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, permissionIds: permissions.map((p) => p.id) })}
                        className="px-2 py-1 rounded bg-blue-100 text-blue-700 hover:bg-blue-200"
                      >
                        {t('roles.selectAll')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, permissionIds: [] })}
                        className="px-2 py-1 rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
                      >
                        {t('roles.clearAll')}
                      </button>
                    </div>
                  </div>

                  <div className="border border-slate-200 rounded-lg max-h-80 overflow-y-auto">
                    {Object.entries(permsByCategory).map(([category, perms]) => {
                      const allChecked = perms.every((p) => formData.permissionIds.includes(p.id));
                      const someChecked = perms.some((p) => formData.permissionIds.includes(p.id));

                      return (
                        <div key={category} className="border-b border-slate-100 last:border-0">
                          <button
                            type="button"
                            onClick={() => toggleCategory(category)}
                            className="w-full flex items-center gap-2 px-4 py-2.5 bg-slate-50 hover:bg-slate-100 transition text-left"
                          >
                            {allChecked ? (
                              <CheckSquare className="w-4 h-4 text-blue-600" />
                            ) : someChecked ? (
                              <Square className="w-4 h-4 text-blue-400 fill-blue-100" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                            <span className="text-sm font-semibold text-slate-700">{category}</span>
                            <span className="text-xs text-slate-500">({perms.length})</span>
                          </button>
                          <div className="p-3 space-y-2">
                            {perms.map((perm) => (
                              <label
                                key={perm.id}
                                className="flex items-start gap-2 cursor-pointer hover:bg-slate-50 p-2 rounded"
                              >
                                <input
                                  type="checkbox"
                                  checked={formData.permissionIds.includes(perm.id)}
                                  onChange={() => togglePermission(perm.id)}
                                  className="mt-0.5 rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm font-medium text-slate-900">
                                    {perm.name}
                                  </div>
                                  {perm.description && (
                                    <div className="text-xs text-slate-600 mt-0.5">
                                      {perm.description}
                                    </div>
                                  )}
                                </div>
                              </label>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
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
            </div>
          </div>
        </div>
      )}
    </CmsShell>
  );
}
