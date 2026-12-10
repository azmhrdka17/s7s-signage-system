'use client';

import React, { useEffect, useState } from 'react';
import {
  Clock,
  Cloud,
  Timer,
  Users,
  Type,
  Eye,
  Copy,
  FileJson,
  ChevronRight,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { CmsShell } from '../../../src/components/CmsShell';
import { useAuth } from '../../../src/context/AuthContext';
import { useI18n } from '../../../src/i18n/I18nContext';
import { apiFetch, ApiError } from '../../../src/lib/api';

interface WidgetType {
  id: string;
  name: string;
  configSchema: {
    type: string;
    properties: Record<string, any>;
    required?: string[];
  };
  createdAt: string;
}

interface WidgetConfig {
  [key: string]: any;
}

export default function WidgetsPage() {
  const { hasPermission } = useAuth();
  const { t } = useI18n();

  const [widgetTypes, setWidgetTypes] = useState<WidgetType[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWidget, setSelectedWidget] = useState<WidgetType | null>(null);
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [currentConfig, setCurrentConfig] = useState<WidgetConfig>({});
  const [configJson, setConfigJson] = useState('');
  const [jsonError, setJsonError] = useState('');

  useEffect(() => {
    fetchWidgetTypes();
  }, []);

  async function fetchWidgetTypes() {
    try {
      setLoading(true);
      const types = await apiFetch<WidgetType[]>('/api/v1/media/types/all');
      // Filter widget types (exclude image, video, document)
      const widgets = types.filter((t) => !['image', 'video', 'document'].includes(t.name));
      setWidgetTypes(widgets);
    } catch (err) {
      console.error('Failed to fetch widget types:', err);
    } finally {
      setLoading(false);
    }
  }

  function openConfigModal(widget: WidgetType) {
    setSelectedWidget(widget);
    
    // Build default config from schema
    const defaults: WidgetConfig = {};
    if (widget.configSchema?.properties) {
      Object.entries(widget.configSchema.properties).forEach(([key, prop]: [string, any]) => {
        if (prop.default !== undefined) {
          defaults[key] = prop.default;
        } else if (prop.type === 'string') {
          defaults[key] = '';
        } else if (prop.type === 'number') {
          defaults[key] = prop.minimum || 0;
        } else if (prop.type === 'boolean') {
          defaults[key] = false;
        }
      });
    }
    
    setCurrentConfig(defaults);
    setConfigJson(JSON.stringify(defaults, null, 2));
    setJsonError('');
    setShowConfigModal(true);
  }

  function handleConfigChange(key: string, value: any) {
    const updated = { ...currentConfig, [key]: value };
    setCurrentConfig(updated);
    setConfigJson(JSON.stringify(updated, null, 2));
  }

  function handleJsonChange(json: string) {
    setConfigJson(json);
    try {
      const parsed = JSON.parse(json);
      setCurrentConfig(parsed);
      setJsonError('');
    } catch (err) {
      setJsonError('Invalid JSON syntax');
    }
  }

  function copyJsonToClipboard() {
    navigator.clipboard.writeText(configJson);
    alert('Configuration JSON copied to clipboard!');
  }

  function getWidgetIcon(name: string) {
    switch (name) {
      case 'datetime':
        return <Clock className="w-8 h-8 text-blue-500" />;
      case 'weather':
        return <Cloud className="w-8 h-8 text-sky-500" />;
      case 'countdown':
        return <Timer className="w-8 h-8 text-orange-500" />;
      case 'queue_widget':
        return <Users className="w-8 h-8 text-purple-500" />;
      case 'running_text':
        return <Type className="w-8 h-8 text-green-500" />;
      default:
        return <FileJson className="w-8 h-8 text-gray-500" />;
    }
  }

  function getWidgetDescription(name: string): string {
    switch (name) {
      case 'datetime':
        return 'Display current date and time with customizable format and timezone';
      case 'weather':
        return 'Show weather information for a specific location with auto-refresh';
      case 'countdown':
        return 'Countdown timer to a target date/time with custom title';
      case 'queue_widget':
        return 'Real-time queue display with TTS announcement support';
      case 'running_text':
        return 'Scrolling text ticker with adjustable speed and styling';
      default:
        return 'Custom widget with configurable parameters';
    }
  }

  function renderConfigField(key: string, schema: any) {
    const value = currentConfig[key];
    const isRequired = selectedWidget?.configSchema?.required?.includes(key);

    if (schema.type === 'boolean') {
      return (
        <div key={key} className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id={`config-${key}`}
              checked={value || false}
              onChange={(e) => handleConfigChange(key, e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
            />
            <label htmlFor={`config-${key}`} className="text-sm font-medium text-gray-700">
              {key}
              {isRequired && <span className="text-red-500 ml-1">*</span>}
            </label>
          </div>
          {schema.description && (
            <p className="text-xs text-gray-500 ml-6">{schema.description}</p>
          )}
        </div>
      );
    }

    if (schema.enum) {
      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            {key}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
          </label>
          <select
            value={value || schema.default || ''}
            onChange={(e) => handleConfigChange(key, e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            {schema.enum.map((option: string) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {schema.description && <p className="text-xs text-gray-500">{schema.description}</p>}
        </div>
      );
    }

    if (schema.type === 'number') {
      return (
        <div key={key} className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            {key}
            {isRequired && <span className="text-red-500 ml-1">*</span>}
          </label>
          <input
            type="number"
            value={value ?? schema.default ?? 0}
            onChange={(e) => handleConfigChange(key, parseFloat(e.target.value) || 0)}
            min={schema.minimum}
            max={schema.maximum}
            step={schema.type === 'number' ? 'any' : undefined}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
          {(schema.minimum !== undefined || schema.maximum !== undefined) && (
            <p className="text-xs text-gray-500">
              Range: {schema.minimum ?? '−∞'} to {schema.maximum ?? '∞'}
            </p>
          )}
          {schema.description && <p className="text-xs text-gray-500">{schema.description}</p>}
        </div>
      );
    }

    // Default: string
    return (
      <div key={key} className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">
          {key}
          {isRequired && <span className="text-red-500 ml-1">*</span>}
        </label>
        <input
          type="text"
          value={value || ''}
          onChange={(e) => handleConfigChange(key, e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          placeholder={schema.default || ''}
        />
        {schema.description && <p className="text-xs text-gray-500">{schema.description}</p>}
      </div>
    );
  }

  return (
    <CmsShell requiredPermission="layout:read">
      <div className="p-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Widget Configuration</h1>
          <p className="text-gray-600 mt-1">
            Configure widget types and generate JSON configs for layout zones
          </p>
        </div>

        {/* Info Banner */}
        <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-r-lg">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-semibold mb-1">How to Use Widgets</p>
              <ol className="list-decimal ml-4 space-y-1">
                <li>Select a widget type below to open the configuration builder</li>
                <li>Fill in the required parameters using the form or JSON editor</li>
                <li>Copy the generated JSON configuration</li>
                <li>Go to <strong>Layouts → Edit Zone</strong> and paste the config in the widgetConfig field</li>
                <li>Select the matching widgetType and save</li>
              </ol>
            </div>
          </div>
        </div>

        {/* Widget Types Grid */}
        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading widget types...</div>
        ) : widgetTypes.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No widget types found. Run database seed to create default widgets.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {widgetTypes.map((widget) => (
              <div
                key={widget.id}
                className="bg-white border border-gray-200 rounded-xl p-6 hover:border-blue-300 hover:shadow-lg transition cursor-pointer"
                onClick={() => openConfigModal(widget)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    {getWidgetIcon(widget.name)}
                  </div>
                  <ChevronRight className="w-5 h-5 text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2 capitalize">
                  {widget.name.replace(/_/g, ' ')}
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  {getWidgetDescription(widget.name)}
                </p>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <FileJson className="w-4 h-4" />
                  <span>
                    {Object.keys(widget.configSchema?.properties || {}).length} parameters
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Configuration Modal */}
      {showConfigModal && selectedWidget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl my-8">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-2 bg-gray-50 rounded-lg">
                  {getWidgetIcon(selectedWidget.name)}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 capitalize">
                    {selectedWidget.name.replace(/_/g, ' ')} Configuration
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {getWidgetDescription(selectedWidget.name)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowConfigModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg text-gray-500"
              >
                ✕
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Form Builder */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <FileJson className="w-5 h-5 text-blue-600" />
                    Configuration Builder
                  </h3>
                  
                  {selectedWidget.configSchema?.properties ? (
                    <div className="space-y-4">
                      {Object.entries(selectedWidget.configSchema.properties).map(
                        ([key, schema]) => renderConfigField(key, schema)
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500">No configuration parameters available.</p>
                  )}
                </div>

                {/* JSON Preview */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                      <FileJson className="w-5 h-5 text-green-600" />
                      JSON Configuration
                    </h3>
                    <button
                      onClick={copyJsonToClipboard}
                      className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition"
                    >
                      <Copy className="w-4 h-4" />
                      Copy
                    </button>
                  </div>

                  <div className="space-y-2">
                    <textarea
                      value={configJson}
                      onChange={(e) => handleJsonChange(e.target.value)}
                      rows={16}
                      className={`w-full px-3 py-2 border rounded-lg font-mono text-sm focus:ring-2 focus:ring-blue-500 ${
                        jsonError ? 'border-red-500' : 'border-gray-300'
                      }`}
                      placeholder="{}"
                    />
                    {jsonError && (
                      <p className="text-sm text-red-600 flex items-center gap-1">
                        <span>⚠</span> {jsonError}
                      </p>
                    )}
                    {!jsonError && (
                      <p className="text-sm text-green-600 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        Valid JSON
                      </p>
                    )}
                  </div>

                  {/* Usage Instructions */}
                  <div className="p-4 bg-gray-50 rounded-lg text-sm text-gray-700 space-y-2">
                    <p className="font-semibold">Usage Instructions:</p>
                    <ol className="list-decimal ml-4 space-y-1">
                      <li>Copy the JSON configuration above</li>
                      <li>Go to <strong>Layouts → Edit Layout → Zone Editor</strong></li>
                      <li>
                        Set <code className="px-1 bg-gray-200 rounded">widgetType</code> to:{' '}
                        <code className="px-1 bg-blue-100 text-blue-800 rounded">
                          {selectedWidget.name}
                        </code>
                      </li>
                      <li>Paste JSON into <code className="px-1 bg-gray-200 rounded">widgetConfig</code></li>
                      <li>Save and publish layout</li>
                    </ol>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowConfigModal(false)}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </CmsShell>
  );
}
