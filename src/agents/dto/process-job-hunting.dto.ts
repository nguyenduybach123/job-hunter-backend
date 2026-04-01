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
