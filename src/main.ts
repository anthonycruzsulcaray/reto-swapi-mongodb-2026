import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const requestTimeoutMs = configService.getOrThrow<number>(
    'security.requestTimeoutMs',
  );
  const server = app.getHttpServer();
  server.requestTimeout = requestTimeoutMs;
  server.headersTimeout = Math.min(requestTimeoutMs, 10_000);
  app.enableCors();
  app.enableShutdownHooks();
  await app.listen(3000);
}
bootstrap();
