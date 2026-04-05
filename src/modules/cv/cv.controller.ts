import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { QuickInputCvDto } from './dto/quick-input-cv.dto';
import { UploadCvDto } from './dto/upload-cv.dto';
import { CvService } from './cv.service';

@ApiTags('CV')
@Controller('cv')
export class CvController {
  private readonly logger = new Logger(CvController.name);

  constructor(private readonly cvService: CvService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, callback) => {
        if (file.mimetype !== 'application/pdf') {
          callback(
            new HttpException('Only PDF files are allowed', HttpStatus.BAD_REQUEST),
            false,
          );
        } else {
          callback(null, true);
        }
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload and analyze a CV (PDF)' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary', description: 'PDF file' },
        userId: { type: 'string', description: 'User ID' },
        desiredRole: { type: 'string', description: 'Optional desired role' },
      },
      required: ['file', 'userId'],
    },
  })
  @ApiResponse({ status: 201, description: 'CV uploaded and analyzed successfully' })
  async uploadCv(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadCvDto,
  ) {
    if (!file) {
      throw new HttpException('No file uploaded', HttpStatus.BAD_REQUEST);
    }

    try {
      this.logger.log(`Received CV upload for user ${dto.userId}: ${file.originalname}`);
      const result = await this.cvService.uploadAndAnalyze(
        file,
        dto.userId,
        dto.desiredRole,
      );
      return {
        message: 'CV uploaded and analyzed successfully',
        data: result,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`CV upload failed: ${msg}`);
      throw new HttpException(
        { message: 'Failed to process CV', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Post('upload-json')
  @ApiOperation({ summary: 'Quick input CV data (no PDF, no AI extract needed)' })
  @ApiResponse({ status: 201, description: 'CV data saved successfully' })
  async quickInputCv(@Body() dto: QuickInputCvDto) {
    try {
      this.logger.log(`Received quick input CV for user ${dto.userId}`);
      const result = await this.cvService.quickInputAndSave({
        userId: dto.userId,
        desiredRole: dto.desiredRole,
        yearsOfExperience: dto.yearsOfExperience,
        skills: dto.skills,
        education: dto.education,
        summary: dto.summary,
      });
      return {
        message: 'CV data saved successfully',
        data: result,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Quick input CV failed: ${msg}`);
      throw new HttpException(
        { message: 'Failed to save CV data', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get all CVs for a user' })
  async getUserCvs(@Param('userId') userId: string) {
    try {
      const cvs = await this.cvService.getCvsByUserId(userId);
      return { data: cvs };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      throw new HttpException(
        { message: 'Failed to fetch CVs', error: msg },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}