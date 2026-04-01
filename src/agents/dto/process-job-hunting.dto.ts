import { IsArray, IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * DTO for triggering job hunting process
 */
export class ProcessJobHuntingDto {
  @ApiPropertyOptional({
    example: ['Node.js', 'NestJS', 'React', 'TypeScript'],
    description: 'Keywords to match for job filtering',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];

  @ApiPropertyOptional({
    example: 50,
    description: 'Maximum number of posts to process',
    minimum: 1,
    maximum: 1000,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  limit?: number;

  @ApiPropertyOptional({
    example: false,
    description: 'If true, simulate the process without sending actual emails',
  })
  @IsOptional()
  @IsBoolean()
  dryRun?: boolean;
}

/**
 * Response DTO for job hunting process
 */
export class ProcessJobHuntingResponseDto {
  @ApiProperty({ example: true, description: 'Whether the process completed successfully' })
  success: boolean;

  @ApiProperty({
    example: 'Job hunting process completed successfully',
    description: 'Result message',
  })
  message: string;

  @ApiProperty({
    description: 'Statistics from the process',
    example: {
      processed: 50,
      jobsFound: 12,
      emailsSent: 8,
    },
  })
  data: {
    processed: number;
    jobsFound: number;
    emailsSent: number;
  };

  @ApiPropertyOptional({
    description: 'Array of error messages if any occurred',
    type: [String],
  })
  errors?: string[];
}

/**
 * DTO for executing a single tool (dev/testing)
 */
export class ExecuteToolDto {
  @ApiProperty({
    example: 'getLatestPosts',
    description: 'Name of the MCP tool to execute',
  })
  @IsNotEmpty()
  @IsString()
  toolName: string;

  @ApiProperty({
    example: { page: 1, limit: 10, unprocessedOnly: true },
    description: 'Arguments for the tool',
  })
  @IsNotEmpty()
  args: any;
}

/**
 * DTO for autonomous agent request
 */
export class AutonomousAgentRequestDto {
  @ApiProperty({
    example: 'Find all job posts related to Node.js and NestJS, then send applications to those that match my skills',
    description: 'Natural language request for the autonomous agent',
  })
  @IsNotEmpty()
  @IsString()
  request: string;

  @ApiPropertyOptional({
    example: 'gpt-4o',
    description: 'LLM model to use',
    enum: ['gpt-4o', 'gpt-4o-mini', 'gemini-2.5-pro', 'gemini-2.5-flash'],
  })
  @IsOptional()
  @IsString()
  model?: 'gpt-4o' | 'gpt-4o-mini' | 'gemini-2.5-pro' | 'gemini-2.5-flash';
}

/**
 * Response DTO for autonomous agent
 */
export class AutonomousAgentResponseDto {
  @ApiProperty({ example: true, description: 'Whether the agent completed successfully' })
  success: boolean;

  @ApiProperty({
    example: 'Successfully processed 10 posts and sent 5 applications',
    description: 'Final result from the agent',
  })
  result: string;

  @ApiProperty({
    example: 'gpt-4o',
    description: 'Which model was used',
  })
  modelUsed: string;

  @ApiProperty({
    example: 'openai',
    description: 'Provider used (openai or google)',
  })
  provider: string;

  @ApiProperty({
    description: 'History of all tool calls made by the agent',
    example: [
      { tool: 'getLatestPosts', args: { limit: 20 }, result: { total: 10 } },
      { tool: 'analyzeJobPost', args: { postId: 'uuid' }, result: { isQualified: true } },
    ],
  })
  toolCallsHistory: Array<{ tool: string; args: any; result: any }>;

  @ApiProperty({
    example: 5,
    description: 'Number of iterations the agent took',
  })
  iterations: number;
}
