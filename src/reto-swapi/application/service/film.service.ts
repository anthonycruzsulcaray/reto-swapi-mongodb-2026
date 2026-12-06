import { FilmBodyEnglish, FilmBodyPaged } from "../../domain/entities/film.entities";
import type { FilmRepository } from "../../domain/repository/film.repository"

export class FilmService {
    constructor(
        private readonly filmRepository: FilmRepository,
    ) { }

    async getListFilms(page: number, size: number): Promise<FilmBodyPaged> {
        const { count, films } = await this.filmRepository.getListFilmsByPaged(page, size);
        const pages = Math.ceil(count / size);
        const responseData: FilmBodyPaged = {
            count,
            pages,
            results: films
        }
        return responseData;
    }

    async getFilmById(id: number): Promise<FilmBodyEnglish | null> {
        return await this.filmRepository.getFilmById(id);

    }

    async createFilm(film: FilmBodyEnglish): Promise<FilmBodyEnglish | null> {
        return await this.filmRepository.createFilm(film);

    }

}