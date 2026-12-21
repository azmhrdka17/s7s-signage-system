import { Module, forwardRef } from '@nestjs/common';
import { SignageController } from './signage.controller';
import { SignageService } from './signage.service';
import { ScreenModule } from '../screen/screen.module';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    forwardRef(() => WebsocketModule),
    forwardRef(() => ScreenModule),
  ],
  controllers: [SignageController],
  providers: [SignageService],
  exports: [SignageService], // Export agar bisa digunakan di module lain
})
export class SignageModule {}
