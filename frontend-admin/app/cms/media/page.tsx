'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  Plus,
  Search,
  Upload,
  Image as ImageIcon,
  Video,
  FileText,
  Trash2,
  Eye,
  Download,
  Filter,
  ChevronLeft,
  ChevronRight,
  File,
} from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useAuth } from '../../../src/context/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError, getApiBaseUrl } from '../../../src/lib/api';

interface MediaAsset {
  id: string;
  title: string;
  filename: string;
  url: string;
  mimetype: string;
  sizeBytes: number;
  description?: string;
  tags?: string;
  createdAt: string;
  mediaType: {
    id: string;
    name: string;
  };
}

interface PaginatedResponse {
  data: MediaAsset[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export default function MediaPage() {
  const { hasPermission } = useAuth();
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(24);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');

  const [previewMedia, setPreviewMedia] = useState<MediaAsset | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const canUpload = hasPermission('media:upload');
  const canDelete = hasPermission('media:delete');

  useEffect(() => {
    fetchMedia();
  }, [page, appliedSearch]);

  const fetchMedia = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(appliedSearch && { search: appliedSearch }),
      });

      const data = await apiFetch<PaginatedResponse>(`/api/v1/media?${params.toString()}`);
      setMedia(data.data);
      setTotal(data.meta.total);
      setTotalPages(data.meta.totalPages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setAppliedSearch(search);
    setPage(1);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    
    // Validate file size (50MB)
    if (file.size > 50 * 1024 * 1024) {
      alert('File too large. Maximum size: 50MB');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', file.name);

      await apiFetch('/api/v1/media/upload', {
        method: 'POST',
        body: formData,
      });

      fetchMedia();
      
      // Reset input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}"?`)) return;

    try {
      await apiFetch(`/api/v1/media/${id}`, {
        method: 'DELETE',
      });
      fetchMedia();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : t('app.errorGeneric'));
    }
  };

  const openPreview = (item: MediaAsset) => {
    setPreviewMedia(item);
    setPreviewOpen(true);
  };

  const getMediaIcon = (type: string) => {
    switch (type) {
      case 'image':
        return <ImageIcon className="w-5 h-5 text-blue-600" />;
      case 'video':
        return <Video className="w-5 h-5 text-purple-600" />;
      default:
        return <File className="w-5 h-5 text-slate-600" />;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getMediaUrl = (item: MediaAsset) => {
    if (item.url && item.url.startsWith('http')) {
      return item.url;
    }
    return `${getApiBaseUrl()}${item.url}`;
  };

  return (
    <CmsShell requiredPermission="media:read">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Media Library</h1>
            <p className="text-sm text-slate-600 mt-1">
              Manage images, videos, and other media assets
            </p>
          </div>
          {canUpload && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold transition"
              >
                <Upload className="w-4 h-4" />
                {uploading ? 'Uploading...' : 'Upload Media'}
              </button>
            </div>
          )}
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Search media by title or filename..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={handleSearch}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
            >
              {t('app.search')}
            </button>
          </div>
        </div>

        {/* Grid */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          {loading ? (
            <div className="text-center py-12 text-slate-500 text-sm">{t('app.loading')}</div>
          ) : media.length === 0 ? (
            <div className="text-center py-12">
              <ImageIcon className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">{t('app.noData')}</p>
              {canUpload && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
                >
                  Upload Your First Media
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {media.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-lg overflow-hidden hover:shadow-md transition group"
                  >
                    <div
                      className="aspect-square bg-slate-100 relative cursor-pointer overflow-hidden"
                      onClick={() => openPreview(item)}
                    >
                      {item.mediaType.name === 'image' ? (
                        <img
                          src={getMediaUrl(item)}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : item.mediaType.name === 'video' ? (
                        <div className="w-full h-full flex items-center justify-center bg-slate-200">
                          <Video className="w-12 h-12 text-slate-400" />
                        </div>
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-slate-200">
                          <File className="w-12 h-12 text-slate-400" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/50 transition flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <Eye className="w-8 h-8 text-white" />
                      </div>
                    </div>
                    <div className="p-3 space-y-2">
                      <div className="flex items-start gap-2">
                        {getMediaIcon(item.mediaType.name)}
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-medium text-slate-900 truncate" title={item.title}>
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-500">{formatFileSize(item.sizeBytes)}</p>
                        </div>
                      </div>
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(item.id, item.title)}
                          className="w-full flex items-center justify-center gap-1.5 px-2 py-1.5 rounded border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 transition"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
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

      {/* Preview Modal */}
      {previewOpen && previewMedia && (
        <div
          className="fixed inset-0 bg-slate-900/90 flex items-center justify-center p-4 z-50"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-slate-900">{previewMedia.title}</h2>
                  <p className="text-sm text-slate-600 mt-1">{previewMedia.filename}</p>
                </div>
                <button
                  onClick={() => setPreviewOpen(false)}
                  className="p-2 rounded-lg hover:bg-slate-100 text-slate-600"
                >
                  ×
                </button>
              </div>

              {previewMedia.mediaType.name === 'image' ? (
                <img
                  src={getMediaUrl(previewMedia)}
                  alt={previewMedia.title}
                  className="w-full rounded-lg"
                />
              ) : previewMedia.mediaType.name === 'video' ? (
                <video
                  src={getMediaUrl(previewMedia)}
                  controls
                  className="w-full rounded-lg bg-black"
                />
              ) : (
                <div className="p-12 bg-slate-100 rounded-lg text-center">
                  <File className="w-16 h-16 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-600">Preview not available</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-slate-500">Type</div>
                  <div className="font-medium text-slate-900">{previewMedia.mediaType.name}</div>
                </div>
                <div>
                  <div className="text-slate-500">Size</div>
                  <div className="font-medium text-slate-900">
                    {formatFileSize(previewMedia.sizeBytes)}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">MIME Type</div>
                  <div className="font-medium text-slate-900 font-mono text-xs">
                    {previewMedia.mimetype}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Uploaded</div>
                  <div className="font-medium text-slate-900">
                    {new Date(previewMedia.createdAt).toLocaleDateString('id-ID')}
                  </div>
                </div>
              </div>

              {previewMedia.description && (
                <div>
                  <div className="text-sm text-slate-500 mb-1">Description</div>
                  <div className="text-sm text-slate-900">{previewMedia.description}</div>
                </div>
              )}

              {previewMedia.tags && (
                <div>
                  <div className="text-sm text-slate-500 mb-2">Tags</div>
                  <div className="flex flex-wrap gap-2">
                    {previewMedia.tags.split(',').map((tag, i) => (
                      <span
                        key={i}
                        className="px-2 py-1 rounded bg-blue-100 text-blue-700 text-xs font-medium"
                      >
                        {tag.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <a
                  href={getMediaUrl(previewMedia)}
                  download={previewMedia.filename}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
                >
                  <Download className="w-4 h-4" />
                  Download
                </a>
                {canDelete && (
                  <button
                    onClick={() => {
                      setPreviewOpen(false);
                      handleDelete(previewMedia.id, previewMedia.title);
                    }}
                    className="px-4 py-2.5 rounded-lg border border-red-300 text-red-700 text-sm font-medium hover:bg-red-50 transition"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </CmsShell>
  );
}
