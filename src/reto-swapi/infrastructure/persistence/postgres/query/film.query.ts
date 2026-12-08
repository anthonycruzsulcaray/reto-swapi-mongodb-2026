import { Injectable } from '@nestjs/common';
import type { Pool, PoolClient } from 'pg';
import type { FilmBodyEnglish } from '../../../../domain/entities/film.entities';
import { POSTGRES_DATABASE_NAMES } from '../constants/postgres-database-names';
import { PostgresConfig } from '../connection/postgres-connect';
import type { PostgresFilm } from '../entity/postgres.entity';

interface InsertedFilm {
  id: number;
}

@Injectable()
export class FilmQueryPostgres {
  private readonly connection: Pool;

  constructor(postgresConfig: PostgresConfig) {
    this.connection = postgresConfig.conn(POSTGRES_DATABASE_NAMES.STARWARS_DB);
  }

  async getListFilms(idFilm: number): Promise<PostgresFilm[]> {
    const result = await this.connection.query<PostgresFilm>(
      'SELECT * FROM film WHERE id = $1',
      [idFilm],
    );
    return result.rows;
  }

  async addFilm(film: FilmBodyEnglish): Promise<FilmBodyEnglish> {
    const connection = await this.connection.connect();

    try {
      await connection.query('BEGIN');
      const result = await connection.query<InsertedFilm>(
        `INSERT INTO film
          (episode_id, title, opening_crawl, director, producer, release_date, created, edited, url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [
          film.episode_id,
          film.title,
          film.opening_crawl,
          film.director,
          film.producer,
          film.release_date,
          film.created,
          film.edited,
          film.url,
        ],
      );
      const insertedFilm = result.rows[0];
      if (!insertedFilm) {
        throw new Error('PostgreSQL did not return an ID for the created film');
      }

      for (const value of film.characters) {
        await this.addFilmCharacters(value, insertedFilm.id, connection);
      }
      for (const value of film.planets) {
        await this.addFilmPlanets(value, insertedFilm.id, connection);
      }
      for (const value of film.starships) {
        await this.addFilmStarships(value, insertedFilm.id, connection);
      }
      for (const value of film.vehicles) {
        await this.addFilmVehicles(value, insertedFilm.id, connection);
      }
      for (const value of film.species) {
        await this.addFilmSpecies(value, insertedFilm.id, connection);
      }

      await connection.query('COMMIT');
      return { ...film, id: insertedFilm.id };
    } catch (error) {
      try {
        await connection.query('ROLLBACK');
      } catch (rollbackError) {
        throw new AggregateError(
          [error, rollbackError],
          'PostgreSQL film transaction and rollback both failed',
        );
      }
      throw error;
    } finally {
      connection.release();
    }
  }

  async addFilmCharacters(
    value: string,
    filmId: number,
    connection: PoolClient,
  ): Promise<void> {
    await connection.query(
      'INSERT INTO "character" (value, id_film) VALUES ($1, $2)',
      [value, filmId],
    );
  }

  async addFilmPlanets(
    value: string,
    filmId: number,
    connection: PoolClient,
  ): Promise<void> {
    await connection.query(
      'INSERT INTO planet (value, id_film) VALUES ($1, $2)',
      [value, filmId],
    );
  }

  async addFilmStarships(
    value: string,
    filmId: number,
    connection: PoolClient,
  ): Promise<void> {
    await connection.query(
      'INSERT INTO starship (value, id_film) VALUES ($1, $2)',
      [value, filmId],
    );
  }

  async addFilmVehicles(
    value: string,
    filmId: number,
    connection: PoolClient,
  ): Promise<void> {
    await connection.query(
      'INSERT INTO vehicle (value, id_film) VALUES ($1, $2)',
      [value, filmId],
    );
  }

  async addFilmSpecies(
    value: string,
    filmId: number,
    connection: PoolClient,
  ): Promise<void> {
    await connection.query(
      'INSERT INTO specie (value, id_film) VALUES ($1, $2)',
      [value, filmId],
    );
  }
}
