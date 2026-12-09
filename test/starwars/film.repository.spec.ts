jest.mock(
  '../../src/reto-swapi/infrastructure/persistence/mongodb/query/film.query',
  () => ({ FilmQueryMongoDB: class FilmQueryMongoDB {} }),
);
jest.mock(
  '../../src/reto-swapi/infrastructure/persistence/postgres/query/film.query',
  () => ({ FilmQueryPostgres: class FilmQueryPostgres {} }),
);

import { Test, TestingModule } from '@nestjs/testing';
import { FilmBodyEnglish } from '../../src/reto-swapi/domain/entities/film.entities';
import { FilmQueryMongoDB } from '../../src/reto-swapi/infrastructure/persistence/mongodb/query/film.query';
import { FilmQueryPostgres } from '../../src/reto-swapi/infrastructure/persistence/postgres/query/film.query';
import { HybridFilmRepository } from '../../src/reto-swapi/infrastructure/repository/film.repository';

describe('HybridFilmRepository', () => {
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

  let module: TestingModule;
  let repository: HybridFilmRepository;
  let mongo: {
    getCountTotalFilms: jest.Mock;
    getListFilmsByPaged: jest.Mock;
    findOne: jest.Mock;
    addNewFilm: jest.Mock;
  };
  let postgres: {
    addFilm: jest.Mock;
  };

  beforeEach(async () => {
    mongo = {
      getCountTotalFilms: jest.fn(),
      getListFilmsByPaged: jest.fn(),
      findOne: jest.fn(),
      addNewFilm: jest.fn(),
    };
    postgres = {
      addFilm: jest.fn(),
    };

    module = await Test.createTestingModule({
      providers: [
        HybridFilmRepository,
        { provide: FilmQueryMongoDB, useValue: mongo },
        { provide: FilmQueryPostgres, useValue: postgres },
      ],
    }).compile();
    repository = module.get(HybridFilmRepository);
  });

  afterEach(async () => {
    await module.close();
  });

  it('returns the total count and mapped films for the requested page', async () => {
    mongo.getCountTotalFilms.mockResolvedValue(11);
    mongo.getListFilmsByPaged.mockResolvedValue([film]);

    await expect(repository.getListFilmsByPaged(2, 5)).resolves.toEqual({
      count: 11,
      films: [film],
    });
    expect(mongo.getCountTotalFilms).toHaveBeenCalledTimes(1);
    expect(mongo.getListFilmsByPaged).toHaveBeenCalledWith(2, 5);
  });

  it('returns a film by ID and maps the Mongo document', async () => {
    mongo.findOne.mockResolvedValue(film);

    await expect(repository.getFilmById(1)).resolves.toEqual(film);
    expect(mongo.findOne).toHaveBeenCalledWith({ id: 1 });
  });

  it('returns null when the film ID is not found', async () => {
    mongo.findOne.mockResolvedValue(null);

    await expect(repository.getFilmById(999)).resolves.toBeNull();
  });

  it('persists a film in PostgreSQL before indexing it in MongoDB', async () => {
    const newFilm = { ...film, id: undefined as unknown as number };
    const savedFilm = { ...film, id: 7 };
    postgres.addFilm.mockResolvedValue(savedFilm);

    await expect(repository.createFilm(newFilm)).resolves.toEqual(savedFilm);

    expect(postgres.addFilm).toHaveBeenCalledWith(newFilm);
    expect(mongo.addNewFilm).toHaveBeenCalledWith(savedFilm);
  });

  it('does not index a film in MongoDB when PostgreSQL persistence fails', async () => {
    const error = new Error('database unavailable');
    postgres.addFilm.mockRejectedValue(error);

    await expect(repository.createFilm({ ...film })).rejects.toBe(error);

    expect(mongo.addNewFilm).not.toHaveBeenCalled();
  });
});
