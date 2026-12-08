import { Injectable } from '@nestjs/common';
import type { Pool } from 'pg';
import type {
  AuthUser,
  RegisterAuthUser,
} from '../../../../domain/entities/user-auth';
import { POSTGRES_DATABASE_NAMES } from '../constants/postgres-database-names';
import { PostgresConfig } from '../connection/postgres-connect';

interface InsertedUser {
  id: number;
}

@Injectable()
export class AuthQueryPostgres {
  private readonly connection: Pool;

  constructor(postgresConfig: PostgresConfig) {
    this.connection = postgresConfig.conn(POSTGRES_DATABASE_NAMES.SWAPI_AUTH);
  }

  async createUser(user: RegisterAuthUser): Promise<AuthUser> {
    const result = await this.connection.query<InsertedUser>(
      `INSERT INTO users (uuid, name, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [user.uuid, user.name, user.email, user.passwordHash],
    );
    const insertedUser = result.rows[0];
    if (!insertedUser) {
      throw new Error(
        'PostgreSQL did not return an ID for the registered user',
      );
    }

    return { ...user, id: insertedUser.id };
  }

  async findByEmail(email: string): Promise<AuthUser | null> {
    const result = await this.connection.query<AuthUser>(
      `SELECT id, uuid, name, email, password_hash AS "passwordHash"
       FROM users
       WHERE email = $1
       LIMIT 1`,
      [email],
    );
    return result.rows[0] ?? null;
  }
}
