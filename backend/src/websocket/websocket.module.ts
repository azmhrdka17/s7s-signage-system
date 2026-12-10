import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { SignageGateway } from './signage.gateway';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: {
        expiresIn: '24h', // Screen tokens last longer
      },
    }),
  ],
  providers: [SignageGateway],
  exports: [SignageGateway],
})
export class WebsocketModule {}
