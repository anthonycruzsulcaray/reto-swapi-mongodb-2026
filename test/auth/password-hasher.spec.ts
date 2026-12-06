import { BcryptPasswordHasher } from '../../src/reto-swapi/infrastructure/service/bcrypt-password.hasher';

describe('BcryptPasswordHasher', () => {
  const passwordHasher = new BcryptPasswordHasher();

  it('hashes a password and verifies it without exposing the original value', async () => {
    const passwordHash = await passwordHasher.hash('secret-pass');

    expect(passwordHash).not.toBe('secret-pass');
    await expect(
      passwordHasher.verify('secret-pass', passwordHash),
    ).resolves.toBe(true);
    await expect(
      passwordHasher.verify('wrong-password', passwordHash),
    ).resolves.toBe(false);
  });
});
