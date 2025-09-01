import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { RawController } from './raw.controller';
import { RawDataController } from './raw-data.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 5,
    }),
    PrismaModule,
  ],
  controllers: [RawController, RawDataController],
  providers: [],
  exports: [],
})
export class RawModule {}