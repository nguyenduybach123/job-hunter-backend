import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import { SendEmailDto } from './dto/send-email.dto';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Service responsible for sending emails and managing email drafts
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.initializeTransporter();
  }

  /**
   * Initialize nodemailer transporter with Gmail SMTP
   */
  private initializeTransporter(): void {
    const emailUser = this.configService.get<string>('EMAIL_USER');
    const emailPass = this.configService.get<string>('EMAIL_PASS');

    if (!emailUser || !emailPass) {
      this.logger.warn(
        'EMAIL_USER or EMAIL_PASS not configured. Email functionality may not work.',
      );
    }

    this.transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: emailUser,
        pass: emailPass,
      },
    });

    this.transporter.verify((error) => {
      if (error) {
        this.logger.error(`Email transporter verification failed: ${error.message}`);
      } else {
        this.logger.log('Email transporter is ready to send emails');
      }
    });
  }

  /**
   * Send a single email
   */
  async sendEmail(dto: SendEmailDto): Promise<void> {
    const { to, subject, content } = dto;

    try {
      const emailUser = this.configService.get<string>('EMAIL_USER');

      const mailOptions = {
        from: emailUser,
        to,
        subject,
        html: content,
      };

      const info = await this.transporter.sendMail(mailOptions);

      this.logger.log(
        `Email sent successfully to ${to} - Message ID: ${info.messageId}`,
      );
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(
        `Failed to send email to ${to}: ${errorMessage}`,
        error instanceof Error ? error.stack : undefined,
      );
      throw new Error(`Failed to send email: ${errorMessage}`);
    }
  }

  /**
   * Send multiple emails sequentially with a delay between each
   */
  async sendBulkEmails(
    emails: SendEmailDto[],
  ): Promise<{ success: number; failed: number }> {
    let successCount = 0;
    let failedCount = 0;

    this.logger.log(`Starting bulk email send for ${emails.length} emails`);

    for (let i = 0; i < emails.length; i++) {
      const email = emails[i];

      try {
        await this.sendEmail(email);
        successCount++;
        this.logger.log(
          `Bulk email progress: ${i + 1}/${emails.length} - Success`,
        );
      } catch (error) {
        failedCount++;
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        this.logger.warn(
          `Bulk email progress: ${i + 1}/${emails.length} - Failed: ${errorMessage}`,
        );
      }

      if (i < emails.length - 1) {
        this.logger.debug('Waiting 2 seconds before sending next email...');
        await this.delay(2000);
      }
    }

    this.logger.log(
      `Bulk email send completed - Success: ${successCount}, Failed: ${failedCount}`,
    );

    return { success: successCount, failed: failedCount };
  }

  // =====================================================
  // Email Draft Management (MVP - Human-in-the-Loop)
  // =====================================================

  /**
   * Get all email drafts, optionally filtered by CV id
   */
  async getDrafts(cvId?: string) {
    const where = cvId ? { cvId } : {};
    return this.prisma.emailDraft.findMany({
      where,
      include: {
        jobPost: {
          select: {
            id: true,
            title: true,
            company: true,
            location: true,
            salary: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get a single draft by ID
   */
  async getDraftById(draftId: string) {
    return this.prisma.emailDraft.findUnique({
      where: { id: draftId },
      include: {
        jobPost: {
          select: {
            id: true,
            title: true,
            company: true,
            location: true,
            salary: true,
          },
        },
      },
    });
  }

  /**
   * Update draft email content
   */
  async updateDraft(draftId: string, content: string, subject?: string) {
    const updateData: Record<string, string> = { content };
    if (subject) updateData.subject = subject;

    return this.prisma.emailDraft.update({
      where: { id: draftId },
      data: updateData,
    });
  }

  /**
   * Approve and send a draft email
   * State flow: DRAFT → APPROVED → SENT (or FAILED)
   */
  async approveDraft(draftId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    const draft = await this.prisma.emailDraft.findUnique({
      where: { id: draftId },
      include: { jobPost: true },
    });

    if (!draft) {
      throw new Error('Draft not found');
    }

    if (draft.state !== 'DRAFT') {
      throw new Error(`Cannot approve draft in state: ${draft.state}`);
    }

    // Step 1: Mark as APPROVED
    await this.prisma.emailDraft.update({
      where: { id: draftId },
      data: { state: 'APPROVED' },
    });

    this.logger.log(`Draft ${draftId} approved, sending email...`);

    try {
      // Step 2: Send the email
      await this.sendEmail({
        to: draft.toEmail,
        subject: draft.subject,
        content: draft.content,
      });

      // Step 3: Mark as SENT
      await this.prisma.emailDraft.update({
        where: { id: draftId },
        data: { state: 'SENT' },
      });

      this.logger.log(`Draft ${draftId} sent successfully`);
      return { success: true, message: 'Email sent successfully' };
    } catch (error) {
      // Mark as FAILED
      await this.prisma.emailDraft.update({
        where: { id: draftId },
        data: { state: 'FAILED' },
      });

      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Draft ${draftId} send failed: ${msg}`);
      return { success: false, message: `Failed to send email: ${msg}` };
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
