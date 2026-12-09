import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { FilmService } from '../../application/service/film.service';
import type { FilmRepository } from '../../domain/repository/film.repository';
import { StarWarsService } from '../../application/service/starwars.service';
import type { StarwarsRepository } from '../../domain/repository/starwars.repository';
import { FILM_REPOSITORY } from '../../domain/repository/film.repository';
import { STARWARS_REPOSITORY } from '../../domain/repository/starwars.repository';
import { MongoModule } from './mongo.module';
import { PostgresModule } from './postgres.module';
import { AuthModule } from './auth.module';
import { HybridFilmRepository } from '../repository/film.repository';
import { StarwarsApiRest } from '../external-api/swapi.api';

@Module({
  imports: [
    HttpModule.registerAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        timeout: configService.getOrThrow<number>('security.swapiTimeoutMs'),
      }),
    }),
    MongoModule,
    PostgresModule,
    AuthModule,
  ],
  providers: [
    {
      provide: FilmService,
      useFactory: (repository: FilmRepository) => new FilmService(repository),
      inject: [FILM_REPOSITORY],
    },
    {
      provide: FILM_REPOSITORY,
      useClass: HybridFilmRepository,
    },
    {
      provide: StarWarsService,
      useFactory: (repository: StarwarsRepository) =>
        new StarWarsService(repository),
      inject: [STARWARS_REPOSITORY],
    },
    {
      provide: STARWARS_REPOSITORY,
      useClass: StarwarsApiRest,
    },
  ],
  exports: [FILM_REPOSITORY, FilmService, StarWarsService],
})
export class StarwarsModule {}
