"use strict";
/**
 * TASK-1-03: Seed Database (Minimal Production)
 *
 * Seeds:
 * - 1 tenant (DEFAULT)
 * - 23 explicit permissions (no wildcards)
 * - 4 roles (Super Admin, Supervisor, Editor, Monitor)
 * - 1 Super Admin user (from env vars, must_change_password=true)
 * - 5 media types (image, video, running_text, datetime, queue_widget)
 * - Role-permission assignments
 *
 * @author AI Assistant
 * @date 2024-11-19
 */
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
Object.defineProperty(exports, "__esModule", { value: true });
var client_1 = require("@prisma/client");
var bcrypt = __importStar(require("bcrypt"));
var prisma = new client_1.PrismaClient();
// Validate required environment variables
function validateEnv() {
    var required = ['SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD', 'SEED_ADMIN_NAME'];
    var missing = required.filter(function (key) { return !process.env[key]; });
    if (missing.length > 0) {
        console.error('❌ Missing required environment variables for seeding:');
        missing.forEach(function (key) { return console.error("   - ".concat(key)); });
        console.error('\n💡 Add to .env file:');
        console.error('   SEED_ADMIN_EMAIL=admin@example.com');
        console.error('   SEED_ADMIN_PASSWORD=ChangeMeNow123!');
        console.error('   SEED_ADMIN_NAME=Super Admin');
        process.exit(1);
    }
}
// 23 Explicit Permissions (REQ-RBAC-001: No wildcards)
var PERMISSIONS = [
    // User Management (5)
    { name: 'user:read', description: 'View users' },
    { name: 'user:create', description: 'Create users' },
    { name: 'user:update', description: 'Update users' },
    { name: 'user:delete', description: 'Delete users' },
    { name: 'user:reset_password', description: 'Reset user passwords' },
    // Role Management (4)
    { name: 'role:read', description: 'View roles' },
    { name: 'role:create', description: 'Create roles' },
    { name: 'role:update', description: 'Update roles and assign permissions' },
    { name: 'role:delete', description: 'Delete roles' },
    // Media Management (4)
    { name: 'media:read', description: 'View media library' },
    { name: 'media:upload', description: 'Upload media files' },
    { name: 'media:update', description: 'Update media metadata' },
    { name: 'media:delete', description: 'Delete media files' },
    // Layout Management (5)
    { name: 'layout:read', description: 'View layouts' },
    { name: 'layout:create', description: 'Create layouts' },
    { name: 'layout:update', description: 'Update layouts and zones' },
    { name: 'layout:delete', description: 'Delete layouts' },
    { name: 'layout:publish', description: 'Publish layouts to screens' },
    // Playlist Management (2)
    { name: 'playlist:read', description: 'View playlists' },
    { name: 'playlist:manage', description: 'Create, update, delete playlists' },
    // Screen Management (2)
    { name: 'screen:read', description: 'View screens' },
    { name: 'screen:manage', description: 'Pair, assign layouts, control screens' },
    // System (1)
    { name: 'audit:read', description: 'View audit logs' },
];
// 4 System Roles with permission assignments
var ROLES = [
    {
        name: 'Super Admin',
        description: 'Full system access',
        isSystem: true,
        permissions: PERMISSIONS.map(function (p) { return p.name; }), // All permissions
    },
    {
        name: 'Supervisor',
        description: 'Can manage users, roles, and view all content',
        isSystem: true,
        permissions: [
            'user:read',
            'user:create',
            'user:update',
            'user:reset_password',
            'role:read',
            'media:read',
            'layout:read',
            'playlist:read',
            'screen:read',
            'audit:read',
        ],
    },
    {
        name: 'Editor',
        description: 'Can manage layouts, media, playlists, and screens',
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
        name: 'Monitor',
        description: 'Read-only access to all content',
        isSystem: true,
        permissions: [
            'user:read',
            'role:read',
            'media:read',
            'layout:read',
            'playlist:read',
            'screen:read',
            'audit:read',
        ],
    },
];
// 5 Media Types
var MEDIA_TYPES = [
    {
        name: 'image',
        configSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
        },
    },
    {
        name: 'video',
        configSchema: {
            type: 'object',
            properties: {},
            additionalProperties: false,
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
                fontSize: { type: 'number', minimum: 12, maximum: 72, default: 24 },
                color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', default: '#FFFFFF' },
                backgroundColor: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', default: '#000000' },
            },
            required: ['text'],
            additionalProperties: false,
        },
    },
    {
        name: 'datetime',
        configSchema: {
            type: 'object',
            properties: {
                format: { type: 'string', default: 'dddd, DD MMMM YYYY HH:mm:ss' },
                timezone: { type: 'string', default: 'Asia/Jakarta' },
                fontSize: { type: 'number', minimum: 12, maximum: 72, default: 36 },
                color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', default: '#FFFFFF' },
                backgroundColor: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', default: '#000000' },
            },
            additionalProperties: false,
        },
    },
    {
        name: 'queue_widget',
        configSchema: {
            type: 'object',
            properties: {
                slots: { type: 'number', minimum: 1, maximum: 5, default: 3 },
                fontSize: { type: 'number', minimum: 12, maximum: 72, default: 48 },
                color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', default: '#FFFFFF' },
                backgroundColor: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', default: '#1E40AF' },
                highlightColor: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$', default: '#FCD34D' },
                ttsEnabled: { type: 'boolean', default: true },
                ttsVoice: { type: 'string', default: 'id-ID-Standard-A' },
            },
            additionalProperties: false,
        },
    },
];
// Global Settings
var SETTINGS = [
    { key: 'app.name', value: JSON.stringify('S7S Digital Signage'), scope: 'global' },
    { key: 'app.version', value: JSON.stringify('1.0.0'), scope: 'global' },
    { key: 'player.heartbeat_interval_sec', value: JSON.stringify(30), scope: 'global' },
    { key: 'player.offline_threshold_sec', value: JSON.stringify(90), scope: 'global' },
    { key: 'pairing.code_expiry_sec', value: JSON.stringify(600), scope: 'global' },
    { key: 'media.max_file_size_mb', value: JSON.stringify(100), scope: 'global' },
    { key: 'media.allowed_image_types', value: JSON.stringify(['image/jpeg', 'image/png', 'image/webp']), scope: 'global' },
    { key: 'media.allowed_video_types', value: JSON.stringify(['video/mp4', 'video/webm']), scope: 'global' },
];
function main() {
    return __awaiter(this, void 0, void 0, function () {
        var tenant, createdPermissions, _i, PERMISSIONS_1, perm, permission, createdRoles, _a, ROLES_1, roleData, rolePermissions, roleInfo, role, _loop_1, _b, rolePermissions_1, permName, adminEmail, adminPassword, adminName, passwordHash, adminUser, superAdminRole, _c, MEDIA_TYPES_1, mediaType, _d, SETTINGS_1, setting;
        return __generator(this, function (_e) {
            switch (_e.label) {
                case 0:
                    console.log('🌱 Starting database seed...\n');
                    // Validate environment variables
                    validateEnv();
                    // 1. Create DEFAULT tenant
                    console.log('📦 Creating DEFAULT tenant...');
                    return [4 /*yield*/, prisma.tenant.upsert({
                            where: { id: 'DEFAULT' },
                            update: {},
                            create: {
                                id: 'DEFAULT',
                                name: 'Default Organization',
                                apiKeyHash: null, // No API key by default
                            },
                        })];
                case 1:
                    tenant = _e.sent();
                    console.log("\u2705 Tenant created: ".concat(tenant.id, "\n"));
                    // 2. Create 23 permissions
                    console.log('🔐 Creating 23 permissions...');
                    createdPermissions = [];
                    _i = 0, PERMISSIONS_1 = PERMISSIONS;
                    _e.label = 2;
                case 2:
                    if (!(_i < PERMISSIONS_1.length)) return [3 /*break*/, 5];
                    perm = PERMISSIONS_1[_i];
                    return [4 /*yield*/, prisma.permission.upsert({
                            where: { name: perm.name },
                            update: {},
                            create: perm,
                        })];
                case 3:
                    permission = _e.sent();
                    createdPermissions.push(permission);
                    _e.label = 4;
                case 4:
                    _i++;
                    return [3 /*break*/, 2];
                case 5:
                    console.log("\u2705 ".concat(createdPermissions.length, " permissions created\n"));
                    // 3. Create 4 roles with permission assignments
                    console.log('👥 Creating 4 system roles...');
                    createdRoles = [];
                    _a = 0, ROLES_1 = ROLES;
                    _e.label = 6;
                case 6:
                    if (!(_a < ROLES_1.length)) return [3 /*break*/, 13];
                    roleData = ROLES_1[_a];
                    rolePermissions = roleData.permissions, roleInfo = __rest(roleData, ["permissions"]);
                    return [4 /*yield*/, prisma.role.upsert({
                            where: {
                                name_tenantId: {
                                    name: roleInfo.name,
                                    tenantId: tenant.id,
                                },
                            },
                            update: {},
                            create: __assign(__assign({}, roleInfo), { tenantId: tenant.id }),
                        })];
                case 7:
                    role = _e.sent();
                    _loop_1 = function (permName) {
                        var permission;
                        return __generator(this, function (_f) {
                            switch (_f.label) {
                                case 0:
                                    permission = createdPermissions.find(function (p) { return p.name === permName; });
                                    if (!permission) return [3 /*break*/, 2];
                                    return [4 /*yield*/, prisma.rolePermission.upsert({
                                            where: {
                                                roleId_permissionId: {
                                                    roleId: role.id,
                                                    permissionId: permission.id,
                                                },
                                            },
                                            update: {},
                                            create: {
                                                roleId: role.id,
                                                permissionId: permission.id,
                                            },
                                        })];
                                case 1:
                                    _f.sent();
                                    _f.label = 2;
                                case 2: return [2 /*return*/];
                            }
                        });
                    };
                    _b = 0, rolePermissions_1 = rolePermissions;
                    _e.label = 8;
                case 8:
                    if (!(_b < rolePermissions_1.length)) return [3 /*break*/, 11];
                    permName = rolePermissions_1[_b];
                    return [5 /*yield**/, _loop_1(permName)];
                case 9:
                    _e.sent();
                    _e.label = 10;
                case 10:
                    _b++;
                    return [3 /*break*/, 8];
                case 11:
                    console.log("  \u2705 ".concat(role.name, " (").concat(rolePermissions.length, " permissions)"));
                    createdRoles.push(role);
                    _e.label = 12;
                case 12:
                    _a++;
                    return [3 /*break*/, 6];
                case 13:
                    console.log('');
                    // 4. Create Super Admin user (from env vars)
                    console.log('👤 Creating Super Admin user...');
                    adminEmail = process.env.SEED_ADMIN_EMAIL;
                    adminPassword = process.env.SEED_ADMIN_PASSWORD;
                    adminName = process.env.SEED_ADMIN_NAME;
                    return [4 /*yield*/, bcrypt.hash(adminPassword, 10)];
                case 14:
                    passwordHash = _e.sent();
                    return [4 /*yield*/, prisma.user.upsert({
                            where: { email: adminEmail },
                            update: {},
                            create: {
                                email: adminEmail,
                                passwordHash: passwordHash,
                                name: adminName,
                                tenantId: tenant.id,
                                mustChangePassword: true, // Force password change on first login
                            },
                        })];
                case 15:
                    adminUser = _e.sent();
                    superAdminRole = createdRoles.find(function (r) { return r.name === 'Super Admin'; });
                    return [4 /*yield*/, prisma.userRole.upsert({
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
                        })];
                case 16:
                    _e.sent();
                    console.log("\u2705 Super Admin: ".concat(adminUser.email));
                    console.log("   \u26A0\uFE0F  Must change password on first login\n");
                    // 5. Create 5 media types
                    console.log('🎨 Creating 5 media types...');
                    _c = 0, MEDIA_TYPES_1 = MEDIA_TYPES;
                    _e.label = 17;
                case 17:
                    if (!(_c < MEDIA_TYPES_1.length)) return [3 /*break*/, 20];
                    mediaType = MEDIA_TYPES_1[_c];
                    return [4 /*yield*/, prisma.mediaType.upsert({
                            where: { name: mediaType.name },
                            update: {},
                            create: mediaType,
                        })];
                case 18:
                    _e.sent();
                    console.log("  \u2705 ".concat(mediaType.name));
                    _e.label = 19;
                case 19:
                    _c++;
                    return [3 /*break*/, 17];
                case 20:
                    console.log('');
                    // 6. Create global settings
                    console.log('⚙️  Creating global settings...');
                    _d = 0, SETTINGS_1 = SETTINGS;
                    _e.label = 21;
                case 21:
                    if (!(_d < SETTINGS_1.length)) return [3 /*break*/, 24];
                    setting = SETTINGS_1[_d];
                    return [4 /*yield*/, prisma.setting.upsert({
                            where: { key: setting.key },
                            update: {},
                            create: __assign(__assign({}, setting), { tenantId: null }),
                        })];
                case 22:
                    _e.sent();
                    _e.label = 23;
                case 23:
                    _d++;
                    return [3 /*break*/, 21];
                case 24:
                    console.log("\u2705 ".concat(SETTINGS.length, " settings created\n"));
                    console.log('🎉 Seed completed successfully!\n');
                    console.log('📋 Summary:');
                    console.log("   - 1 Tenant (DEFAULT)");
                    console.log("   - 23 Permissions (explicit, no wildcards)");
                    console.log("   - 4 Roles (Super Admin, Supervisor, Editor, Monitor)");
                    console.log("   - 1 Super Admin user (must change password)");
                    console.log("   - 5 Media types (image, video, running_text, datetime, queue_widget)");
                    console.log("   - ".concat(SETTINGS.length, " Global settings"));
                    console.log('');
                    console.log('🔑 Admin credentials:');
                    console.log("   Email: ".concat(adminEmail));
                    console.log("   Password: (from SEED_ADMIN_PASSWORD env var)");
                    console.log("   Must change password: YES");
                    console.log('');
                    return [2 /*return*/];
            }
        });
    });
}
main()
    .catch(function (e) {
    console.error('❌ Seed failed:', e);
    process.exit(1);
})
    .finally(function () { return __awaiter(void 0, void 0, void 0, function () {
    return __generator(this, function (_a) {
        switch (_a.label) {
            case 0: return [4 /*yield*/, prisma.$disconnect()];
            case 1:
                _a.sent();
                return [2 /*return*/];
        }
    });
}); });
