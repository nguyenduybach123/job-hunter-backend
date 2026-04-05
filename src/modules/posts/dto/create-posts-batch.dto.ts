import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { CreatePostDto } from './create-post.dto';

export class CreatePostsBatchDto {
  @ApiProperty({
    type: [CreatePostDto],
    example: [
      {
        content: 'Looking for a senior developer...',
        link: 'https://www.facebook.com/groups/123456/posts/789012',
        author: 'John Doe',
        keywords: ['developer', 'fullstack'],
        isJob: true,
      },
    ],
    description: 'Array of posts to create',
  })
  @IsArray({ message: 'Posts must be an array' })
  @ArrayMinSize(1, { message: 'At least one post is required' })
  @ValidateNested({ each: true })
  @Type(() => CreatePostDto)
  posts: CreatePostDto[];
}