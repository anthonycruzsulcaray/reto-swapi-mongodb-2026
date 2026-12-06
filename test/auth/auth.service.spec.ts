import {
    BadRequestException,
    ConflictException,
    UnauthorizedException,
} from '@nestjs/common';
import {
    AuthService,
} from '../../src/reto-swapi/application/service/auth.service';
import { UserAlreadyExistsError } from '../../src/reto-swapi/domain/repository/authentication.repository';
import type { AuthenticationRepository } from '../../src/reto-swapi/domain/repository/authentication.repository';
import type { AccessTokenProvider } from '../../src/reto-swapi/domain/repository/access-token.provider';
import type { IdGenerator } from '../../src/reto-swapi/application/port/id-generator';
import type { PasswordHasher } from '../../src/reto-swapi/application/port/password-hasher';

describe('AuthService', () => {
    let authService: AuthService;
    let authenticationRepository: jest.Mocked<AuthenticationRepository>;
    let accessTokenProvider: jest.Mocked<AccessTokenProvider>;
    let passwordHasher: jest.Mocked<PasswordHasher>;
    let idGenerator: jest.Mocked<IdGenerator>;

    beforeEach(() => {
        authenticationRepository = {
            createUser: jest.fn(),
            findByEmail: jest.fn(),
        };
        accessTokenProvider = {
            generateToken: jest.fn(),
        };
        passwordHasher = {
            hash: jest.fn().mockResolvedValue('hashed-password'),
            verify: jest.fn().mockResolvedValue(true),
        };
        idGenerator = {
            generate: jest.fn().mockReturnValue('test-uuid'),
        };
        authService = new AuthService(
            authenticationRepository,
            accessTokenProvider,
            passwordHasher,
            idGenerator,
        );
    });

    it('registers a normalized user with a hashed password', async () => {
        authenticationRepository.createUser.mockImplementation(async (user) => ({
            ...user,
            id: 21,
        }));

        await expect(
            authService.register('  Leia Organa ', 'LEIA@EXAMPLE.COM', 'secret-pass'),
        ).resolves.toEqual({
            id: 21,
            uuid: 'test-uuid',
            name: 'Leia Organa',
            email: 'leia@example.com',
        });

        const [createdUser] = authenticationRepository.createUser.mock.calls[0];
        expect(createdUser).toEqual({
            uuid: 'test-uuid',
            name: 'Leia Organa',
            email: 'leia@example.com',
            passwordHash: 'hashed-password',
        });
        expect(passwordHasher.hash).toHaveBeenCalledWith('secret-pass');
        expect(idGenerator.generate).toHaveBeenCalledTimes(1);
    });

    it('rejects duplicate email registration', async () => {
        authenticationRepository.createUser.mockRejectedValue(new UserAlreadyExistsError());

        await expect(authService.register('Leia', 'leia@example.com', 'secret-pass'))
            .rejects.toThrow(
                new ConflictException('An account with this email already exists'),
            );
    });

    it('rethrows unexpected errors during registration', async () => {
        const error = new Error('database unavailable');
        authenticationRepository.createUser.mockRejectedValue(error);

        await expect(
            authService.register('Leia', 'leia@example.com', 'secret-pass'),
        ).rejects.toBe(error);
    });

    it('rejects UTF-8 passwords that exceed bcrypt byte limits', async () => {
        await expect(
            authService.register('Leia', 'leia@example.com', 'é'.repeat(37)),
        ).rejects.toThrow(new BadRequestException('Password must not exceed 72 bytes'));
        expect(passwordHasher.hash).not.toHaveBeenCalled();
        expect(authenticationRepository.createUser).not.toHaveBeenCalled();
    });

    it('issues a bearer token after valid credentials', async () => {
        authenticationRepository.findByEmail.mockResolvedValue({
            id: 21,
            uuid: 'user-uuid',
            name: 'Leia Organa',
            email: 'leia@example.com',
            passwordHash: 'stored-hash',
        });
        accessTokenProvider.generateToken.mockResolvedValue({
            accessToken: 'signed-token',
            expiresIn: 900,
        });

        await expect(authService.login('LEIA@EXAMPLE.COM', 'secret-pass')).resolves.toEqual({
            accessToken: 'signed-token',
            tokenType: 'Bearer',
            expiresIn: 900,
        });
        expect(authenticationRepository.findByEmail).toHaveBeenCalledWith('leia@example.com');
        expect(passwordHasher.verify).toHaveBeenCalledWith('secret-pass', 'stored-hash');
        expect(accessTokenProvider.generateToken).toHaveBeenCalledWith({
            id: 21,
            uuid: 'user-uuid',
            name: 'Leia Organa',
            email: 'leia@example.com',
        });
    });

    it('rejects login when the account does not exist', async () => {
        authenticationRepository.findByEmail.mockResolvedValue(null);

        await expect(authService.login('leia@example.com', 'secret-pass'))
            .rejects.toThrow(new UnauthorizedException('Invalid credentials'));
        expect(passwordHasher.verify).not.toHaveBeenCalled();
        expect(accessTokenProvider.generateToken).not.toHaveBeenCalled();
    });

    it('rejects login when the password is incorrect', async () => {
        authenticationRepository.findByEmail.mockResolvedValue({
            id: 21,
            uuid: 'user-uuid',
            name: 'Leia Organa',
            email: 'leia@example.com',
            passwordHash: 'stored-hash',
        });
        passwordHasher.verify.mockResolvedValue(false);

        await expect(authService.login('leia@example.com', 'wrong-password'))
            .rejects.toThrow(new UnauthorizedException('Invalid credentials'));
        expect(accessTokenProvider.generateToken).not.toHaveBeenCalled();
    });

    it('propagates token provider errors', async () => {
        const error = new Error('token provider unavailable');
        authenticationRepository.findByEmail.mockResolvedValue({
            id: 21,
            uuid: 'user-uuid',
            name: 'Leia Organa',
            email: 'leia@example.com',
            passwordHash: 'stored-hash',
        });
        accessTokenProvider.generateToken.mockRejectedValue(error);

        await expect(authService.login('leia@example.com', 'secret-pass')).rejects.toBe(error);
    });
});
