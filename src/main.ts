import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { StandardSchemaValidationPipe, ValidationPipe } from '@nestjs/common';
import { WatchingInterceptor } from './common/interceptor/watch.interceptor.js';
import { LanguageInterceptor } from './common/interceptor/language.interceptor.js';
import { TransformInterceptor } from './common/interceptor/response.interceptor.js';
import express from 'express';
/**
 * NestFactory : node-adaptor - Express (def) - Fastify
 */
async function bootstrap() {
  const port = process.env.PORT ?? 3000;
  const app = await NestFactory.create(AppModule);
  // enable cors origin
  app.enableCors();

  app.use('/uploads', express.static('uploads'));

  // i make global pipe to validator and use with Zod
  // app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.useGlobalPipes(
    new ValidationPipe({
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalInterceptors(
    new WatchingInterceptor(),
    new LanguageInterceptor(),
    new TransformInterceptor(),
  );

  await app.listen(port, () => {
    console.log(`server is reunning on port ${port}`);
  });
}
await bootstrap();
