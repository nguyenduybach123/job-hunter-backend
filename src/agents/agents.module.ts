import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AgentsController } from './agents.controller';
import { AgentsService } from './agents.service';
import { AutonomousAgentService } from './agents.service.autonomous';
import { EmailModule } from '../email/email.module';
import { PostsModule } from '../posts/posts.module';

/**
 * AgentsModule - AI Agent orchestration module
 * Integrates EmailService, PostsService, and PrismaService as MCP tools
 * Note: PrismaModule is global, so no need to import it explicitly
 */
@Module({
  imports: [
    ConfigModule, // For OpenAI API key
    EmailModule, // For sending application emails
    PostsModule, // For querying posts
  ],
  controllers: [AgentsController],
  providers: [
    AgentsService, // Original hard-coded workflow
    AutonomousAgentService, // 🚀 NEW: GPT-4 orchestrator
  ],
  exports: [AgentsService, AutonomousAgentService], // Export for use in other modules
})
export class AgentsModule {}

