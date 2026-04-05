import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UploadCvDto {
  @ApiProperty({ description: 'User ID to associate the CV with' })
  @IsString()
  userId: string;

  @ApiProperty({ description: 'Optional desired role override' })
  @IsOptional()
  @IsString()
  desiredRole?: string;
}