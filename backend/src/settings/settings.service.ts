import { Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditEntityType, AuditService } from '../audit/audit.service';

@Injectable()
export class SettingsService implements OnModuleInit {
  private settingsCache = new Map<string, Map<string, any>>();

  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async onModuleInit() {
    try {
      await this.loadTenantSettings('DEFAULT');
    } catch (error) {
      console.error('[SettingsService] Failed to preload DEFAULT settings:', error);
    }
  }

  private parseSettingValue(raw: string): any {
    try {
      return JSON.parse(raw);
    } catch {
      return raw;
    }
  }

  private async loadTenantSettings(tenantId: string): Promise<void> {
    const [globalSettings, tenantSettings] = await Promise.all([
      this.prisma.setting.findMany({ where: { scope: 'global' } }),
      this.prisma.setting.findMany({ where: { scope: 'tenant', tenantId } }),
    ]);

    const cache = new Map<string, any>();
    for (const s of globalSettings) {
      cache.set(s.key, this.parseSettingValue(s.value));
    }
    for (const s of tenantSettings) {
      cache.set(s.key, this.parseSettingValue(s.value));
    }

    this.settingsCache.set(tenantId, cache);
  }

  async get<T = any>(key: string, tenantId: string, defaultValue?: T): Promise<T> {
    if (!this.settingsCache.has(tenantId)) {
      await this.loadTenantSettings(tenantId);
    }

    const cache = this.settingsCache.get(tenantId);
    return (cache?.has(key) ? cache.get(key) : defaultValue) as T;
  }

  async getAll(tenantId: string): Promise<Record<string, any>> {
    if (!this.settingsCache.has(tenantId)) {
      await this.loadTenantSettings(tenantId);
    }

    const cache = this.settingsCache.get(tenantId);
    if (!cache) return {};

    const result: Record<string, any> = {};
    cache.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  async getDetailed(tenantId: string) {
    const [globalSettings, tenantSettings] = await Promise.all([
      this.prisma.setting.findMany({ where: { scope: 'global' }, orderBy: { key: 'asc' } }),
      this.prisma.setting.findMany({ where: { scope: 'tenant', tenantId }, orderBy: { key: 'asc' } }),
    ]);

    const merged = new Map<string, { key: string; value: any; scope: string; description: string | null }>();
    for (const s of globalSettings) {
      merged.set(s.key, {
        key: s.key,
        value: this.parseSettingValue(s.value),
        scope: 'global',
        description: s.description,
      });
    }
    for (const s of tenantSettings) {
      merged.set(s.key, {
        key: s.key,
        value: this.parseSettingValue(s.value),
        scope: 'tenant',
        description: s.description ?? merged.get(s.key)?.description ?? null,
      });
    }

    return Array.from(merged.values());
  }

  async upsertTenantSetting(
    tenantId: string,
    key: string,
    value: any,
    actorUserId?: string,
    description?: string,
  ) {
    const serialized = JSON.stringify(value);
    const existing = await this.prisma.setting.findFirst({
      where: { scope: 'tenant', tenantId, key },
    });

    const saved = existing
      ? await this.prisma.setting.update({
          where: { id: existing.id },
          data: { value: serialized, ...(description !== undefined && { description }) },
        })
      : await this.prisma.setting.create({
          data: {
            key,
            value: serialized,
            scope: 'tenant',
            tenantId,
            description: description ?? null,
          },
        });

    await this.reload(tenantId);

    if (actorUserId) {
      await this.auditService.logUpdate(
        actorUserId,
        tenantId,
        AuditEntityType.SETTING,
        saved.id,
        { key, value },
        key,
      );
    }

    return {
      key: saved.key,
      value: this.parseSettingValue(saved.value),
      scope: saved.scope,
      description: saved.description,
    };
  }

  async reload(tenantId: string): Promise<void> {
    this.settingsCache.delete(tenantId);
    await this.loadTenantSettings(tenantId);
  }
}
