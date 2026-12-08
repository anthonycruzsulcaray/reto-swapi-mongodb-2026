import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import configuration from './app.properties';
import { AuthModule } from './reto-swapi/infrastructure/module/auth.module';
import { AuthController } from './reto-swapi/infrastructure/controllers/auth.controller';
import { StarwarsController } from './reto-swapi/infrastructure/controllers/starwars.controller';
import { StarwarsModule } from './reto-swapi/infrastructure/module/starwars.module';
import { RequestTimeoutInterceptor } from './reto-swapi/infrastructure/interceptors/request-timeout.interceptor';
import { PostgresModule } from './reto-swapi/infrastructure/module/postgres.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          ttl: configService.getOrThrow<number>('security.rateLimitTtlMs'),
          limit: configService.getOrThrow<number>('security.rateLimitMax'),
        },
      ],
    }),
    AuthModule,
    StarwarsModule,
    PostgresModule,
  ],
  controllers: [AuthController, StarwarsController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: APP_INTERCEPTOR,
      useFactory: (configService: ConfigService) =>
        new RequestTimeoutInterceptor(
          configService.getOrThrow<number>('security.requestTimeoutMs'),
        ),
      inject: [ConfigService],
    },
  ],
})
export class AppModule {}
