-- S7S Digital Signage System - Seed Admin User
-- Creates: Default tenant, Super Admin user, Admin role, and all permissions

-- 1. Insert Default Tenant
INSERT INTO tenants (id, name, slug, is_active, default_locale, timezone, created_at, updated_at)
VALUES (
    'default',
    'Default Organization',
    'default',
    true,
    'id',
    'Asia/Jakarta',
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (id) DO NOTHING;

-- 2. Insert Super Admin User
-- Password: ChangeMeNow123! (hashed with bcrypt)
INSERT INTO users (id, tenant_id, email, password_hash, name, is_active, locale, must_change_password, created_at, updated_at)
VALUES (
    'admin-user-id',
    'default',
    'admin@s7s.local',
    '$2b$10$rKJ5h3LhF4qE8vZ9pY3zXOYw.6QJ0E5xK3dN8mP7hR2jL9fT6nS8G',
    'Super Admin',
    true,
    'id',
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT (email) DO NOTHING;

-- 3. Insert Admin Role
INSERT INTO roles (id, tenant_id, name, description, is_system, is_active, created_at, updated_at)
VALUES (
    'admin-role-id',
    'default',
    'Super Admin',
    'Full system access',
    true,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
)
ON CONFLICT DO NOTHING;

-- 4. Insert All Permissions
INSERT INTO permissions (id, name, category, description, created_at) VALUES
('perm-user-read', 'user:read', 'user', 'View users', CURRENT_TIMESTAMP),
('perm-user-write', 'user:write', 'user', 'Create/update users', CURRENT_TIMESTAMP),
('perm-user-delete', 'user:delete', 'user', 'Delete users', CURRENT_TIMESTAMP),
('perm-role-read', 'role:read', 'role', 'View roles', CURRENT_TIMESTAMP),
('perm-role-write', 'role:write', 'role', 'Create/update roles', CURRENT_TIMESTAMP),
('perm-role-delete', 'role:delete', 'role', 'Delete roles', CURRENT_TIMESTAMP),
('perm-media-read', 'media:read', 'media', 'View media', CURRENT_TIMESTAMP),
('perm-media-write', 'media:write', 'media', 'Upload/update media', CURRENT_TIMESTAMP),
('perm-media-delete', 'media:delete', 'media', 'Delete media', CURRENT_TIMESTAMP),
('perm-layout-read', 'layout:read', 'layout', 'View layouts', CURRENT_TIMESTAMP),
('perm-layout-write', 'layout:write', 'layout', 'Create/update layouts', CURRENT_TIMESTAMP),
('perm-layout-delete', 'layout:delete', 'layout', 'Delete layouts', CURRENT_TIMESTAMP),
('perm-layout-publish', 'layout:publish', 'layout', 'Publish layouts', CURRENT_TIMESTAMP),
('perm-screen-read', 'screen:read', 'screen', 'View screens', CURRENT_TIMESTAMP),
('perm-screen-write', 'screen:write', 'screen', 'Create/update screens', CURRENT_TIMESTAMP),
('perm-screen-delete', 'screen:delete', 'screen', 'Delete screens', CURRENT_TIMESTAMP),
('perm-playlist-read', 'playlist:read', 'playlist', 'View playlists', CURRENT_TIMESTAMP),
('perm-playlist-write', 'playlist:write', 'playlist', 'Create/update playlists', CURRENT_TIMESTAMP),
('perm-playlist-delete', 'playlist:delete', 'playlist', 'Delete playlists', CURRENT_TIMESTAMP),
('perm-audit-read', 'audit:read', 'audit', 'View audit logs', CURRENT_TIMESTAMP),
('perm-settings-read', 'settings:read', 'settings', 'View settings', CURRENT_TIMESTAMP),
('perm-settings-write', 'settings:write', 'settings', 'Update settings', CURRENT_TIMESTAMP)
ON CONFLICT (name) DO NOTHING;

-- 5. Assign Admin Role to Super Admin User
INSERT INTO user_roles (user_id, role_id, created_at)
VALUES (
    'admin-user-id',
    'admin-role-id',
    CURRENT_TIMESTAMP
)
ON CONFLICT DO NOTHING;

-- 6. Assign All Permissions to Admin Role
INSERT INTO role_permissions (role_id, permission_id, created_at)
SELECT 
    'admin-role-id',
    id,
    CURRENT_TIMESTAMP
FROM permissions
ON CONFLICT DO NOTHING;

-- Verification Query (optional - run to check)
-- SELECT u.email, u.name, r.name as role, COUNT(p.id) as permission_count
-- FROM users u
-- JOIN user_roles ur ON u.id = ur.user_id
-- JOIN roles r ON ur.role_id = r.id
-- JOIN role_permissions rp ON r.id = rp.role_id
-- JOIN permissions p ON rp.permission_id = p.id
-- WHERE u.email = 'admin@s7s.local'
-- GROUP BY u.email, u.name, r.name;
