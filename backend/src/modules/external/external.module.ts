import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ExternalController } from './external.controller';

@Module({
  imports: [HttpModule],
  controllers: [ExternalController],
})
export class ExternalModule {}