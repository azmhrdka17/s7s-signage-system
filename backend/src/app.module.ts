import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { RoleModule } from './role/role.module';
import { AuditModule } from './audit/audit.module';
import { SettingsModule } from './settings/settings.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RbacGuard } from './auth/guards/rbac.guard';
import { MediaModule } from './media/media.module';
import { SignageModule } from './signage/signage.module';
import { QueueModule } from './queue/queue.module';
import { WebsocketModule } from './websocket/websocket.module';
import { StorageModule } from './storage/storage.module';
import { LayoutModule } from './layout/layout.module';
import { PlaylistModule } from './playlist/playlist.module';
import { ScreenModule } from './screen/screen.module';
import { PlayerModule } from './player/player.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.THROTTLE_TTL_MS) || 60000,
        limit: Number(process.env.THROTTLE_LIMIT) || 120,
      },
    ]),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), process.env.STORAGE_LOCAL_PATH || 'uploads'),
      serveRoot: '/resources',
    }),
    PrismaModule,
    StorageModule,
    AuditModule,
    SettingsModule,
    AuthModule,
    UserModule,
    RoleModule,
    LayoutModule,
    PlaylistModule,
    ScreenModule,
    PlayerModule,
    MediaModule,
    SignageModule,
    QueueModule,
    WebsocketModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RbacGuard,
    },
  ],
})
export class AppModule {}
