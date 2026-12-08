export default () => ({
  mysqlParameters: {
    host: process.env.MYSQL_HOST,
    port: Number(process.env.MYSQL_PORT),
    user: process.env.MYSQL_USER_DB,
    password: process.env.MYSQL_PASSWORD_DB,
    database: process.env.MYSQL_DATABASE,
  },
  postgresParameters: {
    host: process.env.POSTGRES_HOST ?? 'localhost',
    port: Number(process.env.POSTGRES_PORT ?? 5432),
    user: process.env.POSTGRES_USER ?? 'postgres',
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DATABASE ?? 'starwars_db',
    max: Number(process.env.POSTGRES_POOL_MAX ?? 5),
    connectionTimeoutMillis: 5000,
  },
  mongoParameters: {
    uri: process.env.MONGO_URI,
    dbName: process.env.MONGO_DB,
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET,
    jwtExpirationSeconds: Number(process.env.JWT_EXPIRATION_SECONDS),
  },
  security: {
    rateLimitTtlMs: Number(process.env.RATE_LIMIT_TTL_MS),
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX),
    requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS),
    swapiTimeoutMs: Number(process.env.SWAPI_TIMEOUT_MS),
  },
});
