import { Module } from '@nestjs/common';
import { AuthQueryPostgres } from '../persistence/postgres/query/auth.query';
import { FilmQueryPostgres } from '../persistence/postgres/query/film.query';
import { PostgresConfig } from '../persistence/postgres/connection/postgres-connect';

@Module({
  providers: [PostgresConfig, AuthQueryPostgres, FilmQueryPostgres],
  exports: [AuthQueryPostgres, FilmQueryPostgres],
})
export class PostgresModule {}
