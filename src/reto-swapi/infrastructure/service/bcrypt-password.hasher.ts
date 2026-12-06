import { Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import type { PasswordHasher } from '../../application/port/password-hasher';

@Injectable()
export class BcryptPasswordHasher implements PasswordHasher {
    hash(password: string): Promise<string> {
        return hash(password, 12);
    }

    verify(password: string, passwordHash: string): Promise<boolean> {
        return compare(password, passwordHash);
    }
}
