import {
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Param,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JobService } from './job.service';

@ApiTags('Jobs')
@Controller('api/jobs')
export class JobController {
  private readonly logger = new Logger(JobController.name);

  constructor(private readonly jobService: JobService) {}

  @Get('match/:userId')
  @ApiOperation({ summary: 'Find top matching jobs for a user based on CV' })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of results (default 5)',
  })
  @ApiResponse({ status: 200, description: 'List of matching jobs with similarity scores' })
  async getMatchingJobs(
    @Param('userId') userId: string,
    @Query('limit') limit?: string,
  ) {
    try {
      const topN = limit ? parseInt(limit, 10) : 5;
      this.logger.log(`Finding matching jobs for user ${userId}, limit: ${topN}`);
      const results = await this.jobService.findMatchingJobs(userId, topN);
      return {
        message: `Found ${results.length} matching jobs`,
        data: results,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Job matching failed: ${msg}`);
      throw new HttpException(
        { message: 'Failed to find matching jobs', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get()
  @ApiOperation({ summary: 'List all job posts' })
  async getAllJobs() {
    try {
      const jobs = await this.jobService.getAllJobs();
      return { data: jobs };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      throw new HttpException(
        { message: 'Failed to fetch jobs', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}