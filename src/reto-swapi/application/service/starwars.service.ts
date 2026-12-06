import { FilmBodyEnglish, ApiFilmPagedEnglish } from "../../domain/entities/film.entities";
import type { StarwarsRepository } from "../../domain/repository/starwars.repository";

export class StarWarsService {
    constructor(
        private readonly starwarsRepository: StarwarsRepository
    ) { }

    async getListStarwars(): Promise<ApiFilmPagedEnglish> {
        return await this.starwarsRepository.getListStarwars();
    }
    
    async getStarwarsById(id: number): Promise<FilmBodyEnglish | null> {
        return await this.starwarsRepository.getStarwarsById(id);
    }


}