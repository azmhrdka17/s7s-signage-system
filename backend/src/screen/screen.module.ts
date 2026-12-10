import { Module, forwardRef } from '@nestjs/common';
import { ScreenController } from './screen.controller';
import { ScreenService } from './screen.service';
import { PrismaModule } from '../prisma/prisma.module';
import { WebsocketModule } from '../websocket/websocket.module';
import { SignageGateway } from '../websocket/signage.gateway';

@Module({
  imports: [PrismaModule, forwardRef(() => WebsocketModule)],
  controllers: [ScreenController],
  providers: [
    ScreenService,
    {
      provide: 'SignageGateway',
      useExisting: forwardRef(() => SignageGateway),
    },
  ],
  exports: [ScreenService],
})
export class ScreenModule {}
