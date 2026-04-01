import { Controller, Post, Body, HttpCode, HttpStatus, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
import { AgentsService } from './agents.service';
import {
  ProcessJobHuntingDto,
  ProcessJobHuntingResponseDto,
  ExecuteToolDto,
} from './dto/process-job-hunting.dto';

/**
 * AgentsController - Exposes AI Agent endpoints for job hunting automation
 */
@ApiTags('agents')
@Controller('agents')
export class AgentsController {
  private readonly logger = new Logger(AgentsController.name);

  constructor(private readonly agentsService: AgentsService) {}

  /**
   * Main endpoint: Trigger automated job hunting process
   * The AI Agent will scan posts, filter jobs, and send applications
   */
  @Post('process')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Process job hunting workflow',
    description: 'Triggers the AI Agent to scan posts, identify jobs, and send applications automatically',
  })
  @ApiBody({ type: ProcessJobHuntingDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Job hunting process completed',
    type: ProcessJobHuntingResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Process failed',
  })
  async processJobHunting(
    @Body() dto: ProcessJobHuntingDto,
  ): Promise<ProcessJobHuntingResponseDto> {
    this.logger.log(`POST /agents/process called with keywords: ${dto.keywords?.join(', ') || 'default'}`);

    const result = await this.agentsService.processJobHunting({
      keywords: dto.keywords,
      limit: dto.limit,
      dryRun: dto.dryRun,
    });

    this.logger.log(
      `Process completed: ${result.processed} processed, ${result.jobsFound} jobs found, ${result.emailsSent} emails sent`,
    );

    return {
      success: result.errors.length === 0,
      message:
        result.errors.length === 0
          ? 'Job hunting process completed successfully'
          : 'Job hunting process completed with errors',
      data: {
        processed: result.processed,
        jobsFound: result.jobsFound,
        emailsSent: result.emailsSent,
      },
      errors: result.errors.length > 0 ? result.errors : undefined,
    };
  }

  /**
   * Development endpoint: Execute a single tool manually
   * Useful for testing individual tools
   */
  @Post('tools/execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Execute a single MCP tool',
    description: 'Dev/testing endpoint to manually execute tools',
  })
  @ApiBody({ type: ExecuteToolDto })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Tool executed successfully',
  })
  async executeTool(@Body() dto: ExecuteToolDto): Promise<any> {
    this.logger.log(`POST /agents/tools/execute called: ${dto.toolName}`);

    const result = await this.agentsService.executeTool(dto.toolName, dto.args);

    return {
      success: true,
      toolName: dto.toolName,
      result,
    };
  }
}
