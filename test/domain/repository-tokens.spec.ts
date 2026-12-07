import { ACCESS_TOKEN_PROVIDER } from '../../src/reto-swapi/domain/repository/access-token.provider';
import { FILM_REPOSITORY } from '../../src/reto-swapi/domain/repository/film.repository';
import { STARWARS_REPOSITORY } from '../../src/reto-swapi/domain/repository/starwars.repository';

describe('domain repository tokens', () => {
  it('exports the access token provider identifier', () => {
    expect(typeof ACCESS_TOKEN_PROVIDER).toBe('symbol');
    expect(ACCESS_TOKEN_PROVIDER.description).toBe('ACCESS_TOKEN_PROVIDER');
  });

  it('exports the film repository identifier', () => {
    expect(typeof FILM_REPOSITORY).toBe('symbol');
    expect(FILM_REPOSITORY.description).toBe('FILM_REPOSITORY');
  });

  it('exports the Star Wars repository identifier', () => {
    expect(typeof STARWARS_REPOSITORY).toBe('symbol');
    expect(STARWARS_REPOSITORY.description).toBe('STARWARS_REPOSITORY');
  });

  it('keeps repository identifiers unique', () => {
    expect(
      new Set([ACCESS_TOKEN_PROVIDER, FILM_REPOSITORY, STARWARS_REPOSITORY])
        .size,
    ).toBe(3);
  });
});
