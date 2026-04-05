import { Transform, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class QuickInputCvDto {
  @ApiProperty({ description: 'User ID', example: 'demo-user-id' })
  @IsString()
  userId: string;

  @ApiProperty({
    description: 'Target role / desired position',
    example: 'Frontend Developer',
  })
  @IsString()
  desiredRole: string;

  @ApiProperty({ description: 'Years of experience', example: 2 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  yearsOfExperience: number;

  @ApiProperty({
    description: 'Core skills list',
    example: ['ReactJS', 'TypeScript', 'Tailwind'],
    type: [String],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'At least one skill is required' })
  @IsString({ each: true })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((skill: string) => skill.trim())
        .filter(Boolean);
    }

    return value;
  })
  skills: string[];

  @ApiProperty({
    description: 'Education summary',
    example: 'ĐH Bách Khoa - CNTT',
    required: false,
  })
  @IsOptional()
  @IsString()
  education?: string;

  @ApiProperty({
    description: 'Short introduction / key strengths',
    example: '2 năm làm việc tại startup, chuyên về React và TypeScript',
    required: false,
  })
  @IsOptional()
  @IsString()
  summary?: string;
}