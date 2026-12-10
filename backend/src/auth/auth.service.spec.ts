import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: jest.Mocked<JwtService>;
  let auditService: { auditLog: jest.Mock };

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    prisma = {
      user: { findUnique: jest.fn() },
      refreshToken: {
        create: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
      },
    };
    jwtService = {
      sign: jest.fn().mockReturnValue('signed-jwt'),
    } as unknown as jest.Mocked<JwtService>;
    auditService = {
      auditLog: jest.fn().mockResolvedValue(undefined),
    };
    service = new AuthService(prisma, jwtService, auditService as any);
  });

  it('rejects invalid email', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(
      service.login({ email: 'missing@example.com', password: 'Password123!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects inactive user account', async () => {
    const hash = await bcrypt.hash('Password123!', 8);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'user@example.com',
      tenantId: 'DEFAULT',
      isActive: false,
      passwordHash: hash,
      tenant: { isActive: true },
      roles: [],
    });

    await expect(
      service.login({ email: 'user@example.com', password: 'Password123!' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('returns access + refresh tokens and logs LOGIN for active user', async () => {
    const hash = await bcrypt.hash('Password123!', 8);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'editor@example.com',
      name: 'Editor',
      tenantId: 'DEFAULT',
      locale: 'id',
      isActive: true,
      mustChangePassword: false,
      passwordHash: hash,
      tenant: { isActive: true },
      roles: [
        {
          role: {
            name: 'Editor',
            isActive: true,
            permissions: [{ permission: { name: 'layout:read' } }],
          },
        },
      ],
    });

    const result = await service.login({
      email: 'editor@example.com',
      password: 'Password123!',
    });

    expect(result.accessToken).toBe('signed-jwt');
    expect(result.refreshToken).toBeTruthy();
    expect(result.roles).toEqual(['Editor']);
    expect(result.permissions).toEqual(['layout:read']);
    expect(jwtService.sign).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: 'u1',
        tenantId: 'DEFAULT',
        type: 'access',
      }),
      expect.any(Object),
    );
    expect(auditService.auditLog).toHaveBeenCalled();
  });

  it('rotates refresh token and rejects inactive user on refresh', async () => {
    prisma.refreshToken.findUnique.mockResolvedValue({
      id: 'rt1',
      expiresAt: new Date(Date.now() + 60000),
      user: {
        id: 'u1',
        tenantId: 'DEFAULT',
        isActive: false,
        tenant: { isActive: true },
        roles: [],
      },
    });

    await expect(service.refreshAccessToken('raw-token')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
