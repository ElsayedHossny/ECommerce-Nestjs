import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { StandardSchemaValidationPipe } from '@nestjs/common';
/**
 * NestFactory : node-adaptor - Express (def) - Fastify
 */
async function bootstrap() {
  const port = process.env.PORT ?? 3000;
  const app = await NestFactory.create(AppModule);
  // i make global pipe to validator and use with Zod
  // app.useGlobalPipes(new StandardSchemaValidationPipe());
  await app.listen(port, () => {
    console.log(`server is reunning on port ${port}`);
  });
}
await bootstrap();
