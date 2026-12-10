import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';

export interface JwtPayload {
  sub: string;
  email: string;
  tenantId: string;
  permissions: string[];
  type: 'access' | 'temp';
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: JwtPayload) {
    if (!payload?.sub) {
      throw new UnauthorizedException({
        message: 'Invalid authentication token',
        messageKey: 'AUTH_INVALID_TOKEN',
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: {
        tenant: true,
      },
    });

    if (!user || !user.isActive || !user.tenant?.isActive) {
      throw new UnauthorizedException({
        message: 'Account is inactive or not found',
        messageKey: 'AUTH_ACCOUNT_DISABLED',
      });
    }

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      tenantId: user.tenantId,
      locale: user.locale,
      permissions: payload.permissions || [],
      tokenType: payload.type || 'access',
      mustChangePassword: user.mustChangePassword,
    };
  }
}
