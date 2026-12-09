import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ID_GENERATOR } from '../../application/port/id-generator';
import type { IdGenerator } from '../../application/port/id-generator';
import { PASSWORD_HASHER } from '../../application/port/password-hasher';
import type { PasswordHasher } from '../../application/port/password-hasher';
import { AuthService } from '../../application/service/auth.service';
import { ACCESS_TOKEN_PROVIDER } from '../../domain/repository/access-token.provider';
import type { AccessTokenProvider } from '../../domain/repository/access-token.provider';
import { AUTHENTICATION_REPOSITORY } from '../../domain/repository/authentication.repository';
import type { AuthenticationRepository } from '../../domain/repository/authentication.repository';
import { PostgresAuthenticationRepository } from '../repository/authentication.repository';
import { BcryptPasswordHasher } from '../service/bcrypt-password.hasher';
import { JwtAccessTokenProvider } from '../service/jwt-access-token.provider';
import { UuidIdGenerator } from '../service/uuid-id.generator';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { PostgresModule } from './postgres.module';
import { JWTValidation } from '../utils/validation/env/jwt-validation';

@Module({
  imports: [
    PostgresModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const jwtSecret = configService.getOrThrow<string>('auth.jwtSecret');
        const jwtExpirationSeconds = configService.getOrThrow<number>(
          'auth.jwtExpirationSeconds',
        );
        const jwtValidation = new JWTValidation();

        jwtValidation.validateEnvironmentJWTsecret(jwtSecret);
        jwtValidation.validateEnvironmentJWTexpirationSeconds(
          jwtExpirationSeconds,
        );

        return {
          secret: jwtSecret,
          signOptions: {
            algorithm: 'HS256',
            expiresIn: jwtExpirationSeconds,
          },
        };
      },
    }),
  ],
  providers: [
    {
      provide: AuthService,
      useFactory: (
        authenticationRepository: AuthenticationRepository,
        accessTokenProvider: AccessTokenProvider,
        passwordHasher: PasswordHasher,
        idGenerator: IdGenerator,
      ) =>
        new AuthService(
          authenticationRepository,
          accessTokenProvider,
          passwordHasher,
          idGenerator,
        ),
      inject: [
        AUTHENTICATION_REPOSITORY,
        ACCESS_TOKEN_PROVIDER,
        PASSWORD_HASHER,
        ID_GENERATOR,
      ],
    },
    JwtAuthGuard,
    {
      provide: AUTHENTICATION_REPOSITORY,
      useClass: PostgresAuthenticationRepository,
    },
    {
      provide: ACCESS_TOKEN_PROVIDER,
      useClass: JwtAccessTokenProvider,
    },
    {
      provide: PASSWORD_HASHER,
      useClass: BcryptPasswordHasher,
    },
    {
      provide: ID_GENERATOR,
      useClass: UuidIdGenerator,
    },
  ],
  exports: [AuthService, JwtAuthGuard, JwtModule],
})
export class AuthModule {}
