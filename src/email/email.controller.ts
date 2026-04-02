import {
  Body,
  Controller,
  Post,
  Get,
  Put,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  HttpException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { EmailService } from './email.service';
import { SendEmailDto } from './dto/send-email.dto';

@ApiTags('Emails')
@Controller('api/email')
export class EmailController {
  private readonly logger = new Logger(EmailController.name);

  constructor(private readonly emailService: EmailService) {}

  /**
   * Send a single email
   */
  @Post('send')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send a single email' })
  @ApiBody({ type: SendEmailDto })
  @ApiResponse({ status: 200, description: 'Success' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  async sendEmail(@Body() dto: SendEmailDto): Promise<{ message: string }> {
    try {
      this.logger.log(`Received request to send email to ${dto.to}`);
      await this.emailService.sendEmail(dto);
      return { message: 'Email sent successfully' };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send email: ${errorMessage}`);
      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Failed to send email',
          error: errorMessage,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Send multiple emails in bulk
   */
  @Post('send-bulk')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Send bulk emails' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        emails: {
          type: 'array',
          items: { $ref: '#/components/schemas/SendEmailDto' },
        },
      },
    },
  })
  @ApiResponse({ status: 200, description: 'Return success/failed count' })
  async sendBulkEmails(
    @Body() body: { emails: SendEmailDto[] },
  ): Promise<{ success: number; failed: number; message: string }> {
    try {
      if (!body.emails || !Array.isArray(body.emails)) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            message: 'emails field must be an array of email objects',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      if (body.emails.length === 0) {
        throw new HttpException(
          {
            statusCode: HttpStatus.BAD_REQUEST,
            message: 'emails array cannot be empty',
          },
          HttpStatus.BAD_REQUEST,
        );
      }

      this.logger.log(`Received request to send ${body.emails.length} bulk emails`);
      const result = await this.emailService.sendBulkEmails(body.emails);

      return {
        ...result,
        message: `Bulk email processing completed. Success: ${result.success}, Failed: ${result.failed}`,
      };
    } catch (error) {
      if (error instanceof HttpException) throw error;

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to send bulk emails: ${errorMessage}`);
      throw new HttpException(
        {
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Failed to send bulk emails',
          error: errorMessage,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  // =====================================================
  // Email Draft Endpoints (MVP)
  // =====================================================

  /**
   * Get all email drafts
   */
  @Get('drafts')
  @ApiOperation({ summary: 'Get all email drafts' })
  @ApiQuery({ name: 'cvId', required: false, description: 'Filter by CV ID' })
  async getDrafts(@Query('cvId') cvId?: string) {
    try {
      const drafts = await this.emailService.getDrafts(cvId);
      return { data: drafts };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      throw new HttpException(
        { message: 'Failed to fetch drafts', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Get a single draft
   */
  @Get('drafts/:draftId')
  @ApiOperation({ summary: 'Get a single email draft' })
  async getDraft(@Param('draftId') draftId: string) {
    try {
      const draft = await this.emailService.getDraftById(draftId);
      if (!draft) {
        throw new HttpException('Draft not found', HttpStatus.NOT_FOUND);
      }
      return { data: draft };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const msg = error instanceof Error ? error.message : 'Unknown error';
      throw new HttpException(
        { message: 'Failed to fetch draft', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Update a draft's content
   */
  @Put('drafts/:draftId')
  @ApiOperation({ summary: 'Update email draft content' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        content: { type: 'string' },
        subject: { type: 'string' },
      },
      required: ['content'],
    },
  })
  async updateDraft(
    @Param('draftId') draftId: string,
    @Body() body: { content: string; subject?: string },
  ) {
    try {
      const draft = await this.emailService.updateDraft(draftId, body.content, body.subject);
      return { message: 'Draft updated', data: draft };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      throw new HttpException(
        { message: 'Failed to update draft', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * Approve and send a draft email
   */
  @Post('approve/:draftId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve and send a draft email' })
  @ApiResponse({ status: 200, description: 'Email approved and sent' })
  async approveDraft(@Param('draftId') draftId: string) {
    try {
      this.logger.log(`Approving draft ${draftId}`);
      const result = await this.emailService.approveDraft(draftId);
      return result;
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Failed to approve draft: ${msg}`);
      throw new HttpException(
        { message: 'Failed to approve draft', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
