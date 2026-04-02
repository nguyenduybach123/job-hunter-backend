import { Module } from '@nestjs/common';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { JobModule } from '../job/job.module';
import { CvModule } from '../cv/cv.module';

@Module({
  imports: [JobModule, CvModule],
  controllers: [AgentController],
  providers: [AgentService],
})
export class AgentModule {}
