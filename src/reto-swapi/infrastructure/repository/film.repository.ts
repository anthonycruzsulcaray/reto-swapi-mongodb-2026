import { Injectable } from '@nestjs/common';
import {
  FilmBodyEnglish,
  PagedFilms,
} from '../../domain/entities/film.entities';
import { FilmMongo } from '../persistence/mongodb/schemas/film.schema';
import { FilmQueryMongoDB } from '../persistence/mongodb/query/film.query';
import { FilmRepository } from '../../domain/repository/film.repository';
import { FilmQueryPostgres } from '../persistence/postgres/query/film.query';
import { FilmMapper } from '../mapper/film.mapper';

@Injectable()
export class HybridFilmRepository implements FilmRepository {
  constructor(
    private readonly filmMongoDB: FilmQueryMongoDB,
    private readonly filmPostgres: FilmQueryPostgres,
  ) {}

  async getListFilmsByPaged(page: number, size: number): Promise<PagedFilms> {
    const [count, filmDocuments] = await Promise.all([
      this.filmMongoDB.getCountTotalFilms(),
      this.filmMongoDB.getListFilmsByPaged(page, size),
    ]);
    const films: FilmMongo[] = filmDocuments;
    const responseData: PagedFilms = {
      count,
      films: films.map(FilmMapper.toFilmBody),
    };
    return responseData;
  }

  async getFilmById(filmId: number): Promise<FilmBodyEnglish | null> {
    const film: FilmMongo | null = await this.filmMongoDB.findOne({
      id: filmId,
    });
    if (film === null) {
      return null;
    }
    const responseData: FilmBodyEnglish = FilmMapper.toFilmBody(film);
    return responseData;
  }

  async createFilm(
    requestBody: FilmBodyEnglish,
  ): Promise<FilmBodyEnglish | null> {
    const savedFilm = await this.filmPostgres.addFilm(requestBody);
    await this.filmMongoDB.addNewFilm(savedFilm);
    return savedFilm;
  }
}
