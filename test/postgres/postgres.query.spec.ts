jest.mock(
  '../../src/reto-swapi/infrastructure/persistence/postgres/connection/postgres-connect',
  () => ({ PostgresConfig: class PostgresConfig {} }),
);

import { Test, TestingModule } from '@nestjs/testing';
import { FilmBodyEnglish } from '../../src/reto-swapi/domain/entities/film.entities';
import { RegisterAuthUser } from '../../src/reto-swapi/domain/entities/user-auth';
import { POSTGRES_DATABASE_NAMES } from '../../src/reto-swapi/infrastructure/persistence/postgres/constants/postgres-database-names';
import { PostgresConfig } from '../../src/reto-swapi/infrastructure/persistence/postgres/connection/postgres-connect';
import { AuthQueryPostgres } from '../../src/reto-swapi/infrastructure/persistence/postgres/query/auth.query';
import { FilmQueryPostgres } from '../../src/reto-swapi/infrastructure/persistence/postgres/query/film.query';

describe('PostgreSQL queries', () => {
  const newUser: RegisterAuthUser = {
    uuid: 'user-uuid',
    name: 'Leia Organa',
    email: 'leia@example.com',
    passwordHash: 'hashed-password',
  };
  const film: FilmBodyEnglish = {
    id: 1,
    episode_id: 4,
    title: 'A New Hope',
    opening_crawl: 'It is a period of civil war.',
    director: 'George Lucas',
    producer: 'Gary Kurtz, Rick McCallum',
    release_date: '1977-05-25',
    characters: ['character-url'],
    planets: ['planet-url'],
    starships: ['starship-url'],
    vehicles: ['vehicle-url'],
    species: ['species-url'],
    created: '1977-05-25T00:00:00.000Z',
    edited: '1977-05-25T00:00:00.000Z',
    url: 'https://swapi.dev/api/films/1/',
  };

  describe('AuthQueryPostgres', () => {
    let module: TestingModule;
    let query: AuthQueryPostgres;
    let pool: { query: jest.Mock };
    let postgresConfig: { conn: jest.Mock };

    beforeEach(async () => {
      pool = { query: jest.fn() };
      postgresConfig = { conn: jest.fn(() => pool) };
      module = await Test.createTestingModule({
        providers: [
          AuthQueryPostgres,
          { provide: PostgresConfig, useValue: postgresConfig },
        ],
      }).compile();
      query = module.get(AuthQueryPostgres);
    });

    afterEach(async () => {
      await module.close();
    });

    it('inserts a user with positional parameters and returns its generated ID', async () => {
      pool.query.mockResolvedValue({ rows: [{ id: 12 }] });

      await expect(query.createUser(newUser)).resolves.toEqual({
        ...newUser,
        id: 12,
      });
      expect(postgresConfig.conn).toHaveBeenCalledWith(
        POSTGRES_DATABASE_NAMES.SWAPI_AUTH,
      );
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('VALUES ($1, $2, $3, $4)'),
        [newUser.uuid, newUser.name, newUser.email, newUser.passwordHash],
      );
    });

    it('returns null when no user matches the email', async () => {
      pool.query.mockResolvedValue({ rows: [] });

      await expect(query.findByEmail(newUser.email)).resolves.toBeNull();
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE email = $1'),
        [newUser.email],
      );
    });
  });

  describe('FilmQueryPostgres', () => {
    let module: TestingModule;
    let query: FilmQueryPostgres;
    let pool: { connect: jest.Mock; query: jest.Mock };
    let connection: { query: jest.Mock; release: jest.Mock };
    let postgresConfig: { conn: jest.Mock };

    beforeEach(async () => {
      connection = {
        query: jest.fn(async (sql: string) =>
          sql.includes('RETURNING id') ? { rows: [{ id: 7 }] } : { rows: [] },
        ),
        release: jest.fn(),
      };
      pool = {
        connect: jest.fn().mockResolvedValue(connection),
        query: jest.fn(),
      };
      postgresConfig = { conn: jest.fn(() => pool) };
      module = await Test.createTestingModule({
        providers: [
          FilmQueryPostgres,
          { provide: PostgresConfig, useValue: postgresConfig },
        ],
      }).compile();
      query = module.get(FilmQueryPostgres);
    });

    afterEach(async () => {
      await module.close();
    });

    it('creates a film and relations in one PostgreSQL transaction', async () => {
      await expect(query.addFilm(film)).resolves.toEqual({ ...film, id: 7 });

      expect(postgresConfig.conn).toHaveBeenCalledWith(
        POSTGRES_DATABASE_NAMES.STARWARS_DB,
      );
      expect(connection.query).toHaveBeenNthCalledWith(1, 'BEGIN');
      expect(connection.query).toHaveBeenNthCalledWith(
        3,
        'INSERT INTO "character" (value, id_film) VALUES ($1, $2)',
        ['character-url', 7],
      );
      expect(connection.query).toHaveBeenNthCalledWith(
        4,
        'INSERT INTO planet (value, id_film) VALUES ($1, $2)',
        ['planet-url', 7],
      );
      expect(connection.query).toHaveBeenNthCalledWith(
        5,
        'INSERT INTO starship (value, id_film) VALUES ($1, $2)',
        ['starship-url', 7],
      );
      expect(connection.query).toHaveBeenNthCalledWith(
        6,
        'INSERT INTO vehicle (value, id_film) VALUES ($1, $2)',
        ['vehicle-url', 7],
      );
      expect(connection.query).toHaveBeenNthCalledWith(
        7,
        'INSERT INTO specie (value, id_film) VALUES ($1, $2)',
        ['species-url', 7],
      );
      expect(connection.query).toHaveBeenLastCalledWith('COMMIT');
      expect(connection.release).toHaveBeenCalledTimes(1);
    });

    it('rolls back and releases the connection when a write fails', async () => {
      const error = new Error('relation insert failed');
      connection.query.mockImplementation(async (sql: string) => {
        if (sql.includes('RETURNING id')) {
          return { rows: [{ id: 7 }] };
        }
        if (sql.includes('INSERT INTO "character"')) {
          throw error;
        }
        return { rows: [] };
      });

      await expect(query.addFilm(film)).rejects.toBe(error);
      expect(connection.query).toHaveBeenLastCalledWith('ROLLBACK');
      expect(connection.release).toHaveBeenCalledTimes(1);
    });
  });
});
