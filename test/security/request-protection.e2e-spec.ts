import { Controller, Get, INestApplication } from '@nestjs/common';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ThrottlerGuard,
  ThrottlerModule,
  SkipThrottle,
} from '@nestjs/throttler';
import { NEVER } from 'rxjs';
import request from 'supertest';
import { RequestTimeoutInterceptor } from '../../src/reto-swapi/infrastructure/interceptors/request-timeout.interceptor';

@Controller('test')
class RequestProtectionController {
  @Get('rate-limit')
  rateLimited(): string {
    return 'ok';
  }

  @SkipThrottle()
  @Get('timeout')
  timeout(): typeof NEVER {
    return NEVER;
  }
}

describe('Request protection', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 2 }])],
      controllers: [RequestProtectionController],
      providers: [
        { provide: APP_GUARD, useClass: ThrottlerGuard },
        {
          provide: APP_INTERCEPTOR,
          useValue: new RequestTimeoutInterceptor(10),
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects requests over the configured rate limit', async () => {
    await request(app.getHttpServer()).get('/test/rate-limit').expect(200);
    await request(app.getHttpServer()).get('/test/rate-limit').expect(200);
    await request(app.getHttpServer()).get('/test/rate-limit').expect(429);
  });

  it('returns 408 when a handler exceeds the response timeout', async () => {
    await request(app.getHttpServer()).get('/test/timeout').expect(408);
  });
});
