import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { EmailModule } from './modules/email/email.module';
import { PrismaModule } from './prisma/prisma.module';
import { LlmModule } from './integrations/llm/llm.module';
import { McpModule } from './integrations/mcp/mcp.module';
import { AgentModule } from './modules/agent/agent.module';
import { CvModule } from './modules/cv/cv.module';
import { JobModule } from './modules/job/job.module';
import { PostsModule } from './modules/posts/posts.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    LlmModule,
    McpModule,
    EmailModule,
    PostsModule,
    CvModule,
    JobModule,
    AgentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
