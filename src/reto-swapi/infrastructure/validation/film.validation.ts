import Joi from 'joi';

export const MAX_PAGE_SIZE = 100;
export const MAX_FILM_RELATIONSHIPS = 100;

export const PageFilterSchema = Joi.object({
  page: Joi.number().integer().min(1).required(),
  size: Joi.number().integer().min(1).max(MAX_PAGE_SIZE).required(),
});

export const IdFilmSchema = Joi.object({
  id: Joi.number().integer().min(1).required(),
});

export const CreateFilmSchema = Joi.object({
  episode_id: Joi.number().integer().min(1).required(),
  title: Joi.string().trim().min(1).required(),
  opening_crawl: Joi.string().trim().min(1).required(),
  director: Joi.string().trim().min(1).required(),
  producer: Joi.string().trim().min(1).required(),
  release_date: Joi.string().trim().min(1).required(),
  characters: Joi.array()
    .max(MAX_FILM_RELATIONSHIPS)
    .items(Joi.string().trim().optional()),
  planets: Joi.array()
    .max(MAX_FILM_RELATIONSHIPS)
    .items(Joi.string().trim().optional()),
  starships: Joi.array()
    .max(MAX_FILM_RELATIONSHIPS)
    .items(Joi.string().trim().optional()),
  vehicles: Joi.array()
    .max(MAX_FILM_RELATIONSHIPS)
    .items(Joi.string().trim().optional()),
  species: Joi.array()
    .max(MAX_FILM_RELATIONSHIPS)
    .items(Joi.string().trim().optional()),
  created: Joi.string().trim().min(1).required(),
  edited: Joi.string().trim().min(1).required(),
  url: Joi.string().trim().min(1).required(),
});
