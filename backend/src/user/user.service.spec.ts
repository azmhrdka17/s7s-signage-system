import { BadRequestException, ConflictException } from '@nestjs/common';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let prisma: any;
  let auditService: any;

  beforeEach(() => {
    prisma = {
      user: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
        findMany: jest.fn(),
      },
      role: { findMany: jest.fn() },
      refreshToken: { deleteMany: jest.fn() },
    };
    auditService = {
      logCreate: jest.fn().mockResolvedValue(undefined),
      logUpdate: jest.fn().mockResolvedValue(undefined),
      logDelete: jest.fn().mockResolvedValue(undefined),
      auditLog: jest.fn().mockResolvedValue(undefined),
    };
    service = new UserService(prisma, auditService);
  });

  it('prevents creating user with duplicate email', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing', deletedAt: null });

    await expect(
      service.create(
        {
          email: 'dup@example.com',
          password: 'Password123!',
          name: 'Dup',
        },
        'DEFAULT',
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents self-deactivation', async () => {
    await expect(
      service.toggleStatus('user-1', false, 'DEFAULT', 'user-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('revokes refresh tokens when user is deactivated', async () => {
    prisma.user.findFirst.mockResolvedValue({
      id: 'user-2',
      email: 'u2@example.com',
      isActive: true,
    });
    prisma.user.update.mockResolvedValue({
      id: 'user-2',
      email: 'u2@example.com',
      isActive: false,
      passwordHash: 'secret',
      roles: [],
    });

    const res = await service.toggleStatus('user-2', false, 'DEFAULT', 'admin-1');
    expect(res.isActive).toBe(false);
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({
      where: { userId: 'user-2' },
    });
    expect(auditService.auditLog).toHaveBeenCalled();
  });
});
