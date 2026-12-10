/**
 * TASK-1-04: PrismaService Unit Test
 * 
 * Tests soft delete behavior for User, MediaAsset, Layout models
 * 
 * @author AI Assistant
 * @date 2024-11-19
 */

import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from './prisma.service';

describe('PrismaService - Soft Delete Extension', () => {
  let prismaService: PrismaService;

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PrismaService],
    }).compile();

    prismaService = module.get<PrismaService>(PrismaService);
    await prismaService.$connect();
  });

  afterAll(async () => {
    // Cleanup test data
    await prismaService.user.deleteMany({
      where: {
        email: { startsWith: 'test-soft-delete-' },
      },
    });
    await prismaService.$disconnect();
  });

  describe('User Soft Delete', () => {
    let testUserId: string;
    const testEmail = `test-soft-delete-${Date.now()}@example.com`;

    beforeEach(async () => {
      // Create test user
      const user = await prismaService.user.create({
        data: {
          email: testEmail,
          passwordHash: 'hashed',
          name: 'Test User',
          tenantId: 'DEFAULT',
          mustChangePassword: false,
        },
      });
      testUserId = user.id;
    });

    it('should auto-filter deleted records in findMany', async () => {
      // Soft delete user
      await prismaService.user.delete({
        where: { id: testUserId },
      });

      // Query without include_deleted should not find user
      const users = await prismaService.user.findMany({
        where: { email: testEmail },
      });

      expect(users).toHaveLength(0);
    });

    it('should include deleted records when include_deleted=true', async () => {
      // Soft delete user
      await prismaService.user.delete({
        where: { id: testUserId },
      });

      // Query with include_deleted should find user
      const users = await (prismaService.user as any).findMany({
        where: { email: testEmail },
        include_deleted: true,
      });

      expect(users).toHaveLength(1);
      expect(users[0].deletedAt).toBeTruthy();
    });

    it('should transform delete to soft delete (update deleted_at)', async () => {
      // Soft delete
      const deleted = await prismaService.user.delete({
        where: { id: testUserId },
      });

      expect(deleted.deletedAt).toBeTruthy();
      expect(deleted.deletedAt).toBeInstanceOf(Date);

      // User should still exist in database
      const user = await (prismaService.user as any).findUnique({
        where: { id: testUserId },
        include_deleted: true,
      });

      expect(user).toBeTruthy();
      expect(user.deletedAt).toBeTruthy();
    });

    it('should restore soft-deleted record', async () => {
      // Soft delete
      await prismaService.user.delete({
        where: { id: testUserId },
      });

      // Verify deleted
      let user = await prismaService.user.findUnique({
        where: { id: testUserId },
      });
      expect(user).toBeNull();

      // Restore
      await prismaService.restore('user', testUserId);

      // Verify restored
      user = await prismaService.user.findUnique({
        where: { id: testUserId },
      });
      expect(user).toBeTruthy();
      expect(user?.deletedAt).toBeNull();
    });

    it('should hard delete permanently', async () => {
      // Soft delete first
      await prismaService.user.delete({
        where: { id: testUserId },
      });

      // Hard delete
      await prismaService.hardDelete('user', testUserId);

      // User should not exist even with include_deleted
      const user = await (prismaService.user as any).findUnique({
        where: { id: testUserId },
        include_deleted: true,
      });

      expect(user).toBeNull();
    });

    it('should handle findUnique with soft delete filter', async () => {
      // Soft delete
      await prismaService.user.delete({
        where: { id: testUserId },
      });

      // findUnique should return null for deleted record
      const user = await prismaService.user.findUnique({
        where: { id: testUserId },
      });

      expect(user).toBeNull();
    });

    it('should handle findFirst with soft delete filter', async () => {
      // Soft delete
      await prismaService.user.delete({
        where: { id: testUserId },
      });

      // findFirst should return null for deleted record
      const user = await prismaService.user.findFirst({
        where: { email: testEmail },
      });

      expect(user).toBeNull();
    });
  });

  describe('MediaAsset Soft Delete', () => {
    let testMediaId: string;

    beforeEach(async () => {
      // Get image media type
      const imageType = await prismaService.mediaType.findFirst({
        where: { name: 'image' },
      });

      const media = await prismaService.mediaAsset.create({
        data: {
          title: 'Test Image',
          filename: 'test.jpg',
          storageKey: 'test/test.jpg',
          url: '/uploads/test/test.jpg',
          mediaTypeId: imageType.id,
          mimetype: 'image/jpeg',
          sizeBytes: 1024,
          tenantId: 'DEFAULT',
          uploadedBy: 'test-user',
        },
      });
      testMediaId = media.id;
    });

    afterEach(async () => {
      // Cleanup
      try {
        await prismaService.hardDelete('mediaAsset', testMediaId);
      } catch (e) {
        // May already be deleted
      }
    });

    it('should soft delete media asset', async () => {
      await prismaService.mediaAsset.delete({
        where: { id: testMediaId },
      });

      const media = await prismaService.mediaAsset.findUnique({
        where: { id: testMediaId },
      });

      expect(media).toBeNull();

      // Should exist with include_deleted
      const deletedMedia = await (prismaService.mediaAsset as any).findUnique({
        where: { id: testMediaId },
        include_deleted: true,
      });

      expect(deletedMedia).toBeTruthy();
      expect(deletedMedia.deletedAt).toBeTruthy();
    });
  });

  describe('Layout Soft Delete', () => {
    let testLayoutId: string;

    beforeEach(async () => {
      const layout = await prismaService.layout.create({
        data: {
          name: `Test Layout ${Date.now()}`,
          tenantId: 'DEFAULT',
          status: 'draft',
          resolutionWidth: 1920,
          resolutionHeight: 1080,
          orientation: 'landscape',
        },
      });
      testLayoutId = layout.id;
    });

    afterEach(async () => {
      try {
        await prismaService.hardDelete('layout', testLayoutId);
      } catch (e) {
        // May already be deleted
      }
    });

    it('should soft delete layout', async () => {
      await prismaService.layout.delete({
        where: { id: testLayoutId },
      });

      const layout = await prismaService.layout.findUnique({
        where: { id: testLayoutId },
      });

      expect(layout).toBeNull();

      // Should exist with include_deleted
      const deletedLayout = await (prismaService.layout as any).findUnique({
        where: { id: testLayoutId },
        include_deleted: true,
      });

      expect(deletedLayout).toBeTruthy();
      expect(deletedLayout.deletedAt).toBeTruthy();
    });
  });

  describe('Email Uniqueness Limitation', () => {
    it('should document soft delete email uniqueness limitation', async () => {
      // This test documents the known limitation:
      // Email is globally unique, so soft-deleted users block email reuse
      
      const email = `test-limitation-${Date.now()}@example.com`;

      // Create user
      const user1 = await prismaService.user.create({
        data: {
          email,
          passwordHash: 'hashed',
          name: 'User 1',
          tenantId: 'DEFAULT',
          mustChangePassword: false,
        },
      });

      // Soft delete
      await prismaService.user.delete({
        where: { id: user1.id },
      });

      // Attempt to create new user with same email
      await expect(
        prismaService.user.create({
          data: {
            email,
            passwordHash: 'hashed',
            name: 'User 2',
            tenantId: 'DEFAULT',
            mustChangePassword: false,
          },
        }),
      ).rejects.toThrow(); // Unique constraint violation

      // Cleanup
      await prismaService.hardDelete('user', user1.id);

      // Note: This limitation is acceptable for MVP
      // Workaround: Hard delete user if email needs to be reused
    });
  });
});

/**
 * TEST SUMMARY:
 * 
 * ✅ User soft delete:
 *    - findMany auto-filters deleted records
 *    - include_deleted bypasses filter
 *    - delete transforms to update deleted_at
 *    - restore() sets deleted_at = null
 *    - hardDelete() permanently removes record
 * 
 * ✅ MediaAsset soft delete:
 *    - Same behavior as User
 * 
 * ✅ Layout soft delete:
 *    - Same behavior as User
 * 
 * ⚠️  Known Limitation:
 *    - Email uniqueness blocks soft-deleted user email reuse
 *    - Workaround: Hard delete if email needs reuse
 *    - Acceptable for MVP
 */
