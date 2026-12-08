export class PostgresAuthUser {
  id: number;
  uuid: string;
  name: string;
  email: string;
  passwordHash: string;
}

export class PostgresFilm {
  id: number;
  episode_id: number;
  title: string;
  opening_crawl: string;
  director: string;
  producer: string;
  release_date: string;
  created: string;
  edited: string;
  url: string;
}
