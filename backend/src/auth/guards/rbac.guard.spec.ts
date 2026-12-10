import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RbacGuard } from './rbac.guard';

describe('RbacGuard', () => {
  let guard: RbacGuard;
  let reflector: jest.Mocked<Reflector>;
  let prisma: { userRole: { findMany: jest.Mock } };

  const createContext = (user: any, path = '/api/v1/users', method = 'GET'): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user,
          route: { path },
          url: path,
          method,
        }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as jest.Mocked<Reflector>;
    prisma = {
      userRole: {
        findMany: jest.fn(),
      },
    };
    guard = new RbacGuard(reflector, prisma as any);
  });

  it('allows public routes immediately', async () => {
    reflector.getAllAndOverride.mockReturnValueOnce(true);
    const allowed = await guard.canActivate(createContext(null));
    expect(allowed).toBe(true);
  });

  it('blocks temp token from accessing non-password-change endpoints', async () => {
    reflector.getAllAndOverride
      .mockReturnValueOnce(false) // isPublic
      .mockReturnValueOnce([]); // requiredPermissions

    await expect(
      guard.canActivate(
        createContext({ userId: 'u1', tokenType: 'temp' }, '/api/v1/users', 'GET'),
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('allows temp token on PUT /users/me/password', async () => {
    reflector.getAllAndOverride
      .mockReturnValueOnce(false)
      .mockReturnValueOnce([]);

    const allowed = await guard.canActivate(
      createContext({ userId: 'u1', tokenType: 'temp' }, '/api/v1/users/me/password', 'PUT'),
    );
    expect(allowed).toBe(true);
  });

  it('allows access when user has all required permissions from active roles', async () => {
    reflector.getAllAndOverride
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(['layout:read', 'layout:update']);

    prisma.userRole.findMany.mockResolvedValue([
      {
        role: {
          isActive: true,
          permissions: [
            { permission: { name: 'layout:read' } },
            { permission: { name: 'layout:update' } },
          ],
        },
      },
    ]);

    const allowed = await guard.canActivate(
      createContext({ userId: 'u1', tokenType: 'access' }),
    );
    expect(allowed).toBe(true);
  });

  it('ignores permissions from inactive roles and denies access', async () => {
    reflector.getAllAndOverride
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(['user:create']);

    prisma.userRole.findMany.mockResolvedValue([
      {
        role: {
          isActive: false,
          permissions: [{ permission: { name: 'user:create' } }],
        },
      },
    ]);

    await expect(
      guard.canActivate(createContext({ userId: 'u1', tokenType: 'access' })),
    ).rejects.toThrow(ForbiddenException);
  });
});
