jest.mock('@nestjs/config', () => ({
  ConfigService: class ConfigService {},
}));

import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PostgresConfig } from '../../src/reto-swapi/infrastructure/persistence/postgres/connection/postgres-connect';

describe('PostgresConfig', () => {
  let module: TestingModule;
  let postgresConfig: PostgresConfig;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      providers: [
        PostgresConfig,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: () => ({
              host: 'localhost',
              port: 5432,
              user: 'postgres',
              database: 'default_db',
            }),
          },
        },
      ],
    }).compile();
    postgresConfig = module.get(PostgresConfig);
  });

  afterEach(async () => {
    await module.close();
  });

  it('creates and reuses a connection pool for each requested database', () => {
    const defaultConnection = postgresConfig.conn();
    const customConnection = postgresConfig.conn('auth_db');

    expect(defaultConnection.options.database).toBe('default_db');
    expect(customConnection.options.database).toBe('auth_db');
    expect(postgresConfig.conn('auth_db')).toBe(customConnection);
    expect(customConnection).not.toBe(defaultConnection);
  });
});
