'use client';

import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  Power,
  PowerOff,
  KeyRound,
  Search,
  AlertCircle,
  CheckCircle2,
  Copy,
  CheckCheck,
} from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useAuth } from '../../../src/context/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';

interface User {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  locale?: string;
  createdAt: string;
  roles: Array<{ 
    userId: string;
    roleId: string;
    createdAt: string;
    role: { 
      id: string; 
      name: string;
      description?: string;
      isSystem?: boolean;
      isActive?: boolean;
    } 
  }>;
}

interface Role {
  id: string;
  name: string;
}

export default function UsersPage() {
  const { hasPermission } = useAuth();
  const { t } = useI18n();

  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    password: '',
    roleIds: [] as string[],
    mustChangePassword: true,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [tempPassword, setTempPassword] = useState('');
  const [tempPasswordModalOpen, setTempPasswordModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const canCreate = hasPermission('user:create');
  const canUpdate = hasPermission('user:update');
  const canDelete = hasPermission('user:delete');
  const canResetPassword = hasPermission('user:reset_password');

  useEffect(() => {
    fetchUsers();
    fetchRoles();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await apiFetch<{ data: User[]; meta?: any }>('/api/v1/users');
      setUsers(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await apiFetch<Role[] | { data: Role[]; meta?: any }>('/api/v1/roles');
      // Backend might return array directly OR {data: [], meta: {}}
      const rolesData = Array.isArray(response) ? response : response.data;
      setRoles(rolesData || []);
    } catch (err) {
      console.error(err);
    }
  };

  const openCreateModal = () => {
    setModalMode('create');
    setEditingId(null);
    setFormData({
      email: '',
      name: '',
      password: '',
      roleIds: [],
      mustChangePassword: true,
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (user: User) => {
    setModalMode('edit');
    setEditingId(user.id);
    setFormData({
      email: user.email,
      name: user.name,
      password: '',
      roleIds: user.roles.map((r) => r.role.id), // Fix: access nested role.id
      mustChangePassword: false,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (modalMode === 'create') {
        await apiFetch('/api/v1/users', {
          method: 'POST',
          body: JSON.stringify(formData),
        });
      } else if (editingId) {
        const { password, ...updateData } = formData;
        await apiFetch(`/api/v1/users/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(updateData),
        });
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (id: string, currentStatus: boolean) => {
    try {
      await apiFetch(`/api/v1/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      fetchUsers();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const handleResetPassword = async (id: string, name: string) => {
    if (!confirm(t('users.resetPassword') + ` untuk ${name}?`)) return;

    try {
      const data = await apiFetch<{ temporaryPassword: string }>(`/api/v1/users/${id}/reset-password`, {
        method: 'POST',
      });
      setTempPassword(data.temporaryPassword);
      setTempPasswordModalOpen(true);
      fetchUsers();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(t('users.deleteConfirm', { name }))) return;

    try {
      await apiFetch(`/api/v1/users/${id}`, { method: 'DELETE' });
      fetchUsers();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(tempPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const filteredUsers = users.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && u.isActive) ||
      (statusFilter === 'inactive' && !u.isActive);
    return matchSearch && matchStatus;
  });

  return (
    <CmsShell requiredPermission="user:read">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t('users.title')}</h1>
            <p className="text-sm text-slate-600 mt-1">{t('users.subtitle')}</p>
          </div>
          {canCreate && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              {t('users.addUser')}
            </button>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('app.search')}
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-2">
              {(['all', 'active', 'inactive'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    statusFilter === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t(`app.${status}`)}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">{t('app.loading')}</div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">{t('app.noData')}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-3 font-semibold text-slate-700">
                      {t('users.name')}
                    </th>
                    <th className="text-left py-3 px-3 font-semibold text-slate-700">
                      {t('users.email')}
                    </th>
                    <th className="text-left py-3 px-3 font-semibold text-slate-700">
                      {t('users.roles')}
                    </th>
                    <th className="text-center py-3 px-3 font-semibold text-slate-700">
                      {t('app.status')}
                    </th>
                    <th className="text-center py-3 px-3 font-semibold text-slate-700">
                      {t('app.actions')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="py-3 px-3">
                        <div className="font-medium text-slate-900">{user.name}</div>
                        <div className="text-xs text-slate-500">
                          {new Date(user.createdAt).toLocaleDateString('id-ID')}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{user.email}</td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {user.roles.map((userRole) => (
                            <span
                              key={userRole.roleId}
                              className="text-xs px-2 py-0.5 rounded bg-blue-100 text-blue-700"
                            >
                              {userRole.role.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {user.isActive ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="w-3 h-3" />
                            {t('app.active')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-red-100 text-red-700">
                            <AlertCircle className="w-3 h-3" />
                            {t('app.inactive')}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1">
                          {canUpdate && (
                            <button
                              onClick={() => openEditModal(user)}
                              className="p-1.5 rounded hover:bg-slate-200 text-slate-600 hover:text-blue-600"
                              title={t('app.edit')}
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                          )}
                          {canUpdate && (
                            <button
                              onClick={() => handleToggleActive(user.id, user.isActive)}
                              className={`p-1.5 rounded hover:bg-slate-200 ${
                                user.isActive ? 'text-red-600' : 'text-emerald-600'
                              }`}
                              title={user.isActive ? t('users.deactivate') : t('users.activate')}
                            >
                              {user.isActive ? (
                                <PowerOff className="w-4 h-4" />
                              ) : (
                                <Power className="w-4 h-4" />
                              )}
                            </button>
                          )}
                          {canResetPassword && (
                            <button
                              onClick={() => handleResetPassword(user.id, user.name)}
                              className="p-1.5 rounded hover:bg-slate-200 text-slate-600 hover:text-orange-600"
                              title={t('users.resetPassword')}
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(user.id, user.name)}
                              className="p-1.5 rounded hover:bg-slate-200 text-slate-600 hover:text-red-600"
                              title={t('app.delete')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="p-6 space-y-4">
              <h2 className="text-xl font-bold text-slate-900">
                {modalMode === 'create' ? t('users.addUser') : t('users.editUser')}
              </h2>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('users.name')}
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
                    {t('users.email')}
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {modalMode === 'create' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      {t('users.password')}
                    </label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t('users.roles')}
                  </label>
                  <div className="space-y-2 max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-3">
                    {roles.map((role) => (
                      <label key={role.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.roleIds.includes(role.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setFormData({ ...formData, roleIds: [...formData.roleIds, role.id] });
                            } else {
                              setFormData({
                                ...formData,
                                roleIds: formData.roleIds.filter((id) => id !== role.id),
                              });
                            }
                          }}
                          className="rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-sm text-slate-700">{role.name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {modalMode === 'create' && (
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.mustChangePassword}
                      onChange={(e) =>
                        setFormData({ ...formData, mustChangePassword: e.target.checked })
                      }
                      className="rounded text-blue-600 focus:ring-2 focus:ring-blue-500"
                    />
                    <span className="text-sm text-slate-700">{t('users.mustChangePassword')}</span>
                  </label>
                )}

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

      {/* Temporary Password Modal */}
      {tempPasswordModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-900">{t('users.tempPasswordTitle')}</h2>
            <p className="text-sm text-slate-600">{t('users.tempPasswordDesc')}</p>

            <div className="flex items-center gap-2 p-3 bg-slate-100 rounded-lg border border-slate-300">
              <code className="flex-1 text-sm font-mono text-slate-900 select-all">
                {tempPassword}
              </code>
              <button
                onClick={copyToClipboard}
                className="p-2 rounded hover:bg-slate-200 text-slate-600"
                title="Copy"
              >
                {copied ? (
                  <CheckCheck className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            <button
              onClick={() => setTempPasswordModalOpen(false)}
              className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
            >
              {t('app.close')}
            </button>
          </div>
        </div>
      )}
    </CmsShell>
  );
}
