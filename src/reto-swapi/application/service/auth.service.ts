import {
    BadRequestException,
    ConflictException,
    UnauthorizedException,
} from '@nestjs/common';
import { UserAlreadyExistsError } from '../../domain/repository/authentication.repository';
import type { AuthenticationRepository } from '../../domain/repository/authentication.repository';
import type { AccessTokenProvider } from '../../domain/repository/access-token.provider';
import type { IdGenerator } from '../port/id-generator';
import type { PasswordHasher } from '../port/password-hasher';
import { PublicAuthUser } from '../../domain/entities/user-auth';
import { AuthTokenResponse } from '../../domain/entities/token-auth';

export class AuthService {
    constructor(
        private readonly authenticationRepository: AuthenticationRepository,
        private readonly accessTokenProvider: AccessTokenProvider,
        private readonly passwordHasher: PasswordHasher,
        private readonly idGenerator: IdGenerator,
    ) { }

    async register(name: string, email: string, password: string): Promise<PublicAuthUser> {
        if (Buffer.byteLength(password, 'utf8') > 72) {
            throw new BadRequestException('Password must not exceed 72 bytes');
        }
        const transactionUuid = this.idGenerator.generate();
        const normalizedName = name.trim();
        const normalizedEmail = email.trim().toLowerCase();
        const passwordHash = await this.passwordHasher.hash(password);

        try {
            const user = await this.authenticationRepository.createUser({
                uuid: transactionUuid,
                name: normalizedName,
                email: normalizedEmail,
                passwordHash,
            });
            const AuthUserResponse: PublicAuthUser = {
                id: user.id,
                uuid: user.uuid,
                name: user.name,
                email: user.email
            }
            return AuthUserResponse;
        } catch (error) {
            if (error instanceof UserAlreadyExistsError) {
                throw new ConflictException('An account with this email already exists');
            }
            throw error;
        }
    }

    async login(email: string, password: string): Promise<AuthTokenResponse> {
        const normalizedEmail = email.trim().toLowerCase();
        const user = await this.authenticationRepository.findByEmail(normalizedEmail);
        if (!user || !(await this.passwordHasher.verify(password, user.passwordHash))) {
            throw new UnauthorizedException('Invalid credentials');
        }

        const token = await this.accessTokenProvider.generateToken({
            id: user.id,
            uuid: user.uuid,
            name: user.name,
            email: user.email,
        });

        const responseData: AuthTokenResponse = {
            accessToken: token.accessToken,
            tokenType: 'Bearer',
            expiresIn: token.expiresIn,
        }
        return responseData;
    }

}
