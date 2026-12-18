import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

function validateEnv() {
  const required = ['SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD', 'SEED_ADMIN_NAME'];
  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    console.error('Missing required environment variables for seeding:', missing.join(', '));
    process.exit(1);
  }
}

const PERMISSIONS = [
  // Users
  { name: 'user:read', category: 'user', description: 'View users' },
  { name: 'user:create', category: 'user', description: 'Create users' },
  { name: 'user:update', category: 'user', description: 'Update users and status' },
  { name: 'user:delete', category: 'user', description: 'Delete users' },
  { name: 'user:reset_password', category: 'user', description: 'Reset user passwords' },

  // Roles
  { name: 'role:read', category: 'role', description: 'View roles and permissions' },
  { name: 'role:create', category: 'role', description: 'Create roles' },
  { name: 'role:update', category: 'role', description: 'Update roles and assign permissions' },
  { name: 'role:delete', category: 'role', description: 'Delete roles' },

  // Media
  { name: 'media:read', category: 'media', description: 'View media library' },
  { name: 'media:upload', category: 'media', description: 'Upload media files' },
  { name: 'media:update', category: 'media', description: 'Update media metadata/folders/tags' },
  { name: 'media:delete', category: 'media', description: 'Delete media files' },

  // Layouts
  { name: 'layout:read', category: 'layout', description: 'View layouts and templates' },
  { name: 'layout:create', category: 'layout', description: 'Create or clone layouts' },
  { name: 'layout:update', category: 'layout', description: 'Update layouts and zones' },
  { name: 'layout:delete', category: 'layout', description: 'Delete layouts' },
  { name: 'layout:publish', category: 'layout', description: 'Publish layouts to screens' },

  // Playlists
  { name: 'playlist:read', category: 'playlist', description: 'View playlists' },
  { name: 'playlist:manage', category: 'playlist', description: 'Create, update, delete playlists' },
  { name: 'playlist:approve', category: 'playlist', description: 'Approve or reject playlists' },

  // Screens
  { name: 'screen:read', category: 'screen', description: 'View screens' },
  { name: 'screen:create', category: 'screen', description: 'Create screens and generate pairing codes' },
  { name: 'screen:update', category: 'screen', description: 'Update screen details' },
  { name: 'screen:delete', category: 'screen', description: 'Delete screens' },
  { name: 'screen:manage', category: 'screen', description: 'Pair, assign layouts, configure screens' },

  // Advertising & Scheduling
  { name: 'advertiser:read', category: 'advertiser', description: 'View advertisers' },
  { name: 'advertiser:manage', category: 'advertiser', description: 'Manage advertisers' },
  { name: 'campaign:read', category: 'campaign', description: 'View ad campaigns and schedules' },
  { name: 'campaign:manage', category: 'campaign', description: 'Create and edit ad campaigns' },
  { name: 'campaign:approve', category: 'campaign', description: 'Approve or reject ad campaigns' },

  // Reports
  { name: 'report:read', category: 'report', description: 'View proof of play & ad reports' },
  { name: 'report:export', category: 'report', description: 'Export CSV/PDF reports' },

  // Monitoring & Alerts
  { name: 'monitoring:read', category: 'monitoring', description: 'View live monitoring dashboard' },
  { name: 'monitoring:command', category: 'monitoring', description: 'Send remote commands to screens' },
  { name: 'alert:manage', category: 'alert', description: 'Configure offline alert rules' },

  // System & Audit
  { name: 'audit:read', category: 'audit', description: 'View audit logs' },
  { name: 'settings:manage', category: 'settings', description: 'Manage tenant settings' },
];

const ROLES = [
  {
    name: 'Super Admin',
    description: 'Akses penuh seluruh fitur dalam tenant',
    isSystem: true,
    permissions: PERMISSIONS.map((p) => p.name),
  },
  {
    name: 'SPV',
    description: 'Semua akses Editor + kelola jadwal iklan, approve konten, kelola user, dan lihat laporan',
    isSystem: true,
    permissions: [
      'media:read',
      'media:upload',
      'media:update',
      'media:delete',
      'layout:read',
      'layout:create',
      'layout:update',
      'layout:delete',
      'layout:publish',
      'playlist:read',
      'playlist:manage',
      'playlist:approve',
      'screen:read',
      'screen:manage',
      'user:read',
      'user:create',
      'user:update',
      'user:reset_password',
      'role:read',
      'advertiser:read',
      'advertiser:manage',
      'campaign:read',
      'campaign:manage',
      'campaign:approve',
      'report:read',
      'report:export',
      'monitoring:read',
      'monitoring:command',
      'audit:read',
    ],
  },
  {
    name: 'Editor',
    description: 'Membuat dan mengubah layout, playlist, dan media',
    isSystem: true,
    permissions: [
      'media:read',
      'media:upload',
      'media:update',
      'media:delete',
      'layout:read',
      'layout:create',
      'layout:update',
      'layout:delete',
      'layout:publish',
      'playlist:read',
      'playlist:manage',
      'screen:read',
      'screen:manage',
    ],
  },
  {
    name: 'Pemantau',
    description: 'Hanya lihat dashboard monitoring dan status layar (read-only)',
    isSystem: true,
    permissions: ['monitoring:read', 'screen:read'],
  },
];

const MEDIA_TYPES = [
  { name: 'image', configSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'video', configSchema: { type: 'object', properties: {}, additionalProperties: false } },
  {
    name: 'pdf',
    configSchema: {
      type: 'object',
      properties: {
        pageDurationSec: { type: 'number', minimum: 1, maximum: 300, default: 10 },
      },
    },
  },
  {
    name: 'web',
    configSchema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        refreshIntervalSec: { type: 'number', minimum: 0, default: 0 },
      },
      required: ['url'],
    },
  },
  {
    name: 'running_text',
    configSchema: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        speed: { type: 'number', minimum: 1, maximum: 100, default: 50 },
        direction: { type: 'string', enum: ['left', 'right'], default: 'left' },
        fontSize: { type: 'number', minimum: 12, maximum: 96, default: 28 },
        fontFamily: { type: 'string', default: 'Inter, sans-serif' },
        color: { type: 'string', default: '#FFFFFF' },
        backgroundColor: { type: 'string', default: '#0F172A' },
      },
      required: ['text'],
    },
  },
  {
    name: 'datetime',
    configSchema: {
      type: 'object',
      properties: {
        format: { type: 'string', default: 'EEEE, dd MMMM yyyy HH:mm:ss' },
        timezone: { type: 'string', default: 'Asia/Jakarta' },
        fontSize: { type: 'number', minimum: 12, maximum: 96, default: 32 },
        color: { type: 'string', default: '#FFFFFF' },
        backgroundColor: { type: 'string', default: '#0F172A' },
      },
    },
  },
  {
    name: 'rss',
    configSchema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        itemCount: { type: 'number', minimum: 1, maximum: 20, default: 5 },
        refreshIntervalSec: { type: 'number', minimum: 60, default: 300 },
      },
      required: ['url'],
    },
  },
  {
    name: 'html_text',
    configSchema: {
      type: 'object',
      properties: {
        html: { type: 'string' },
        backgroundColor: { type: 'string', default: '#FFFFFF' },
        color: { type: 'string', default: '#111827' },
      },
      required: ['html'],
    },
  },
  {
    name: 'weather',
    configSchema: {
      type: 'object',
      properties: {
        location: { type: 'string', default: 'Jakarta' },
        latitude: { type: 'number', default: -6.2088 },
        longitude: { type: 'number', default: 106.8456 },
        unit: { type: 'string', enum: ['C', 'F'], default: 'C' },
        refreshIntervalSec: { type: 'number', minimum: 300, default: 900 },
      },
    },
  },
  {
    name: 'countdown',
    configSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        targetIso: { type: 'string' },
        completedText: { type: 'string', default: 'Event Started' },
      },
      required: ['title', 'targetIso'],
    },
  },
  {
    name: 'queue_widget',
    configSchema: {
      type: 'object',
      properties: {
        clientId: { type: 'string', default: 'DEFAULT' },
        slots: { type: 'number', minimum: 1, maximum: 10, default: 5 },
        ttsEnabled: { type: 'boolean', default: true },
        ttsLang: { type: 'string', default: 'id-ID' },
        backgroundColor: { type: 'string', default: '#720808' },
        highlightColor: { type: 'string', default: '#FFD700' },
        textColor: { type: 'string', default: '#FFFFFF' },
      },
    },
  },
];

const GLOBAL_SETTINGS = [
  { key: 'app.name', value: JSON.stringify('S7S Digital Signage'), description: 'Application display name' },
  { key: 'locale.default', value: JSON.stringify('id'), description: 'Default UI locale (id | en)' },
  { key: 'player.heartbeat_interval_sec', value: JSON.stringify(30), description: 'Player heartbeat interval in seconds' },
  { key: 'player.warning_threshold_sec', value: JSON.stringify(60), description: 'Seconds without heartbeat before Warning' },
  { key: 'player.offline_threshold_sec', value: JSON.stringify(120), description: 'Seconds without heartbeat before Offline' },
  { key: 'pairing.code_expiry_sec', value: JSON.stringify(600), description: 'Pairing code expiration in seconds' },
  { key: 'media.max_file_size_mb', value: JSON.stringify(100), description: 'Maximum upload file size in MB' },
  { key: 'alert.offline_minutes', value: JSON.stringify(5), description: 'Minutes offline before triggering alert' },
];

async function upsertSetting(
  key: string,
  value: string,
  scope: 'global' | 'tenant',
  tenantId: string | null,
  description?: string,
) {
  const existing = await prisma.setting.findFirst({
    where: { scope, tenantId, key },
  });
  if (existing) {
    await prisma.setting.update({
      where: { id: existing.id },
      data: { value, description: description ?? existing.description },
    });
  } else {
    await prisma.setting.create({
      data: { key, value, scope, tenantId, description },
    });
  }
}

async function main() {
  validateEnv();

  const tenantId = process.env.SEED_DEFAULT_TENANT_ID || 'DEFAULT';
  const tenantName = process.env.SEED_DEFAULT_TENANT_NAME || 'Default Organization';
  const tenantSlug = process.env.SEED_DEFAULT_TENANT_SLUG || 'default';

  const tenant = await prisma.tenant.upsert({
    where: { id: tenantId },
    update: { name: tenantName, slug: tenantSlug },
    create: {
      id: tenantId,
      name: tenantName,
      slug: tenantSlug,
      isActive: true,
      defaultLocale: 'id',
      timezone: 'Asia/Jakarta',
    },
  });

  const createdPermissions = [];
  for (const perm of PERMISSIONS) {
    const p = await prisma.permission.upsert({
      where: { name: perm.name },
      update: { category: perm.category, description: perm.description },
      create: perm,
    });
    createdPermissions.push(p);
  }

  const createdRoles = [];
  for (const roleData of ROLES) {
    const { permissions: rolePermNames, ...roleInfo } = roleData;
    const role = await prisma.role.upsert({
      where: {
        name_tenantId: {
          name: roleInfo.name,
          tenantId: tenant.id,
        },
      },
      update: { description: roleInfo.description, isSystem: roleInfo.isSystem },
      create: {
        ...roleInfo,
        tenantId: tenant.id,
        isActive: true,
      },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    for (const permName of rolePermNames) {
      const perm = createdPermissions.find((p) => p.name === permName);
      if (perm) {
        await prisma.rolePermission.create({
          data: { roleId: role.id, permissionId: perm.id },
        });
      }
    }
    createdRoles.push(role);
  }

  const rounds = Math.max(8, Number(process.env.BCRYPT_ROUNDS) || 10);
  const adminEmail = process.env.SEED_ADMIN_EMAIL!;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD!;
  const adminName = process.env.SEED_ADMIN_NAME!;

  const adminHash = await bcrypt.hash(adminPassword, rounds);
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { isActive: true },
    create: {
      email: adminEmail,
      passwordHash: adminHash,
      name: adminName,
      tenantId: tenant.id,
      isActive: true,
      locale: 'id',
      mustChangePassword: false,
    },
  });

  const superAdminRole = createdRoles.find((r) => r.name === 'Super Admin')!;
  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: adminUser.id,
        roleId: superAdminRole.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: superAdminRole.id,
    },
  });

  // Optional demo accounts for SPV, Editor, Pemantau if SEED_DEMO_USERS === 'true'
  if (process.env.SEED_DEMO_USERS === 'true') {
    const demoUsers = [
      { email: 'spv@s7s.local', name: 'Supervisor Demo', roleName: 'SPV' },
      { email: 'editor@s7s.local', name: 'Editor Demo', roleName: 'Editor' },
      { email: 'pemantau@s7s.local', name: 'Pemantau Demo', roleName: 'Pemantau' },
    ];
    const demoPass = process.env.SEED_DEMO_PASSWORD || adminPassword;
    const demoHash = await bcrypt.hash(demoPass, rounds);

    for (const demo of demoUsers) {
      const u = await prisma.user.upsert({
        where: { email: demo.email },
        update: {},
        create: {
          email: demo.email,
          passwordHash: demoHash,
          name: demo.name,
          tenantId: tenant.id,
          isActive: true,
          locale: 'id',
          mustChangePassword: false,
        },
      });
      const r = createdRoles.find((role) => role.name === demo.roleName);
      if (r) {
        await prisma.userRole.upsert({
          where: { userId_roleId: { userId: u.id, roleId: r.id } },
          update: {},
          create: { userId: u.id, roleId: r.id },
        });
      }
    }
  }

  for (const mediaType of MEDIA_TYPES) {
    await prisma.mediaType.upsert({
      where: { name: mediaType.name },
      update: { configSchema: mediaType.configSchema },
      create: mediaType,
    });
  }

  // TASK-2-11: Seed Template Layouts
  console.log('Creating template layouts...');

  // Template 1: Fullscreen Single (1920x1080)
  // Check if exists first
  let template1 = await prisma.layout.findFirst({
    where: {
      name: '[Template] Fullscreen Single',
      tenantId: tenant.id,
    },
  });

  if (!template1) {
    template1 = await prisma.layout.create({
      data: {
        name: '[Template] Fullscreen Single',
        tenantId: tenant.id,
        isTemplate: true,
        status: 'draft',
        resolutionWidth: 1920,
        resolutionHeight: 1080,
        orientation: 'landscape',
        createdBy: adminUser.id,
        updatedBy: adminUser.id,
      },
    });
  }

  // Add single fullscreen zone (100% coverage)
  await prisma.layoutZone.deleteMany({ where: { layoutId: template1.id } });
  await prisma.layoutZone.create({
    data: {
      layoutId: template1.id,
      name: 'Main Content',
      x: 0.0, // percentage (0-100)
      y: 0.0,
      width: 100.0,
      height: 100.0,
      zIndex: 0,
      shape: 'rect',
      borderRadius: 0,
      zoneConfig: {
        backgroundColor: '#000000',
        border: 'none',
        opacity: 1,
      },
      // Empty - admin will assign playlist or widget
      widgetType: null,
      widgetConfig: null,
      playlistId: null,
    },
  });

  console.log('✅ Template 1: Fullscreen Single created');

  // Template 2: L-Shape Queue + Video (1920x1080)
  let template2 = await prisma.layout.findFirst({
    where: {
      name: '[Template] L-Shape Queue + Video',
      tenantId: tenant.id,
    },
  });

  if (!template2) {
    template2 = await prisma.layout.create({
      data: {
        name: '[Template] L-Shape Queue + Video',
        tenantId: tenant.id,
        isTemplate: true,
        status: 'draft',
        resolutionWidth: 1920,
        resolutionHeight: 1080,
        orientation: 'landscape',
        createdBy: adminUser.id,
        updatedBy: adminUser.id,
      },
    });
  }

  // Add zones for L-shape layout (using percentages)
  await prisma.layoutZone.deleteMany({ where: { layoutId: template2.id } });

  // Zone 1: Main Video/Media (top-left, 66.67% width, 66.67% height)
  await prisma.layoutZone.create({
    data: {
      layoutId: template2.id,
      name: 'Main Video',
      x: 0.0,
      y: 0.0,
      width: 66.67, // ~1280px of 1920px
      height: 66.67, // ~720px of 1080px
      zIndex: 0,
      shape: 'rect',
      borderRadius: 0,
      zoneConfig: {
        backgroundColor: '#000000',
        border: 'none',
        opacity: 1,
      },
      // Empty - admin will assign playlist
      widgetType: null,
      widgetConfig: null,
      playlistId: null,
    },
  });

  // Zone 2: Running Text (bottom, full width, 11.11% height)
  await prisma.layoutZone.create({
    data: {
      layoutId: template2.id,
      name: 'Running Text',
      x: 0.0,
      y: 66.67,
      width: 100.0,
      height: 11.11, // ~120px of 1080px
      zIndex: 1,
      shape: 'rect',
      borderRadius: 0,
      zoneConfig: {
        backgroundColor: '#0F172A',
        border: 'none',
        opacity: 1,
      },
      widgetType: 'running_text',
      widgetConfig: {
        text: 'Selamat datang di Digital Signage System',
        speed: 50,
        direction: 'left',
        fontSize: 48,
        fontFamily: 'Inter, sans-serif',
        color: '#FFFFFF',
        backgroundColor: '#0F172A',
      },
      playlistId: null,
    },
  });

  // Zone 3: Date/Time (top-right, 33.33% width, 16.67% height)
  await prisma.layoutZone.create({
    data: {
      layoutId: template2.id,
      name: 'Date Time',
      x: 66.67, // Right side
      y: 0.0,
      width: 33.33, // ~640px of 1920px
      height: 16.67, // ~180px of 1080px
      zIndex: 1,
      shape: 'rect',
      borderRadius: 0,
      zoneConfig: {
        backgroundColor: '#1E293B',
        border: 'none',
        opacity: 1,
      },
      widgetType: 'datetime',
      widgetConfig: {
        format: 'EEEE, dd MMMM yyyy\nHH:mm:ss',
        timezone: 'Asia/Jakarta',
        fontSize: 32,
        color: '#FFFFFF',
        backgroundColor: '#1E293B',
      },
      playlistId: null,
    },
  });

  // Zone 4: Queue Widget (right side, 33.33% width, 50% height)
  await prisma.layoutZone.create({
    data: {
      layoutId: template2.id,
      name: 'Queue Display',
      x: 66.67,
      y: 16.67,
      width: 33.33, // ~640px of 1920px
      height: 50.0, // ~540px of 1080px
      zIndex: 1,
      shape: 'rect',
      borderRadius: 0,
      zoneConfig: {
        backgroundColor: '#720808',
        border: 'none',
        opacity: 1,
      },
      widgetType: 'queue_widget',
      widgetConfig: {
        clientId: 'DEFAULT',
        slots: 5,
        ttsEnabled: true,
        ttsLang: 'id-ID',
        backgroundColor: '#720808',
        highlightColor: '#FFD700',
        textColor: '#FFFFFF',
      },
      playlistId: null,
    },
  });

  // Zone 5: Logo/Branding (bottom-right)
  await prisma.layoutZone.create({
    data: {
      layoutId: template2.id,
      name: 'Logo Area',
      x: 1280,
      y: 840,
      width: 640,
      height: 240,
      zIndex: 2,
      zoneConfig: {
        backgroundColor: '#FFFFFF',
        border: 'none',
        opacity: 1,
      },
      // Empty - admin can add logo/branding
      widgetType: null,
      widgetConfig: null,
      playlistId: null,
    },
  });

  console.log('✅ Template 2: L-Shape Queue + Video created');
  console.log('✅ Template layouts seeded successfully');

  for (const setting of GLOBAL_SETTINGS) {
    await upsertSetting(setting.key, setting.value, 'global', null, setting.description);
  }

  console.log(`Seed complete: Tenant=${tenant.id}, Permissions=${createdPermissions.length}, Roles=${createdRoles.length}`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
