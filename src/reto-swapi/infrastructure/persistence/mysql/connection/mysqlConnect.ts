import serverlessMysql, { ServerlessMysql } from 'serverless-mysql';
import { ConfigService } from '@nestjs/config';
import { Injectable, OnApplicationShutdown } from '@nestjs/common';

interface MysqlConnectionParameters {
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  database?: string;
}

@Injectable()
export class MysqlConfig implements OnApplicationShutdown {
  private readonly connections: ServerlessMysql[] = [];

  constructor(private configService: ConfigService) {}

  conn(database?: string): ServerlessMysql {
    const configParameters = {
      ...this.configService.getOrThrow<MysqlConnectionParameters>(
        'mysqlParameters',
      ),
    };
    if (database) {
      configParameters.database = database;
    }
    const configMysql = {
      config: configParameters,
      backoff: '10',
      zombieMaxTimeout: 120,
      manageConns: true,
      onConnect: () => {
        /*console.log('onConnect...');*/
      },
    };
    const connection = serverlessMysql(configMysql);
    this.connections.push(connection);
    return connection;
  }

  onApplicationShutdown(): void {
    for (const connection of this.connections) {
      connection.quit();
    }
    this.connections.length = 0;
  }
}
