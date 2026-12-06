import { JWTValidation } from '../../src/reto-swapi/infrastructure/utils/validation/env/jwt-validation';

describe('JWTValidation', () => {
  let jwtValidation: JWTValidation;

  beforeEach(() => {
    jwtValidation = new JWTValidation();
  });

  it('accepts a secret of at least 32 bytes', () => {
    expect(() =>
      jwtValidation.validateEnvironmentJWTsecret('s'.repeat(32)),
    ).not.toThrow();
  });

  it('rejects a secret shorter than 32 bytes', () => {
    expect(() => jwtValidation.validateEnvironmentJWTsecret('short')).toThrow(
      'JWT_SECRET must be at least 32 bytes long',
    );
  });

  it('accepts a positive integer expiration', () => {
    expect(() =>
      jwtValidation.validateEnvironmentJWTexpirationSeconds(240),
    ).not.toThrow();
  });

  it.each([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid JWT expiration %s',
    (expirationSeconds) => {
      expect(() =>
        jwtValidation.validateEnvironmentJWTexpirationSeconds(
          expirationSeconds,
        ),
      ).toThrow('JWT_EXPIRATION_SECONDS must be a positive integer');
    },
  );
});
