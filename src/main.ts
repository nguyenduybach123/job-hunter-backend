import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Set global API prefix
  app.setGlobalPrefix('api');

  // Enable CORS
  app.enableCors();

  // Enable global validation pipes for class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false, // Allow extra fields to avoid rejecting frontend requests
      transform: true,
    }),
  );

  // Swagger setup
  // --- Swagger imports ---
  // (import these at the top)
  // import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
  const { SwaggerModule, DocumentBuilder } = await import('@nestjs/swagger');
  const config = new DocumentBuilder()
    .setTitle('Job Hunter API')
    .setDescription('API for scanning posts and sending automated job application emails')
    .setVersion('1.0')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('/', app, document);


  app.use('/swagger-json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(document);
});


  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
