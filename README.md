<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://coveralls.io/github/nestjs/nest?branch=master" target="_blank"><img src="https://coveralls.io/repos/github/nestjs/nest/badge.svg?branch=master#9" alt="Coverage" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Arquitectura

El proyecto utiliza Clean Architecture organizada por capas y con dependencias
orientadas hacia el interior. Mantén este enfoque como única arquitectura del
proyecto: no introduzcas arquitecturas paralelas ni mezcles responsabilidades
entre capas.

- `domain`: entidades y contratos de repositorio, sin dependencias de frameworks
  ni de infraestructura.
- `application`: casos de uso y puertos que describen lo que la aplicación
  necesita. `AuthService` usa actualmente excepciones HTTP de Nest para
  conservar el comportamiento de la API; los demás servicios de aplicación no
  dependen de Nest.
- `infrastructure`: adaptadores de persistencia, API externa, JWT, bcrypt y UUID,
  además de módulos y controladores Nest. Los módulos conectan los puertos con
  sus adaptadores.

Los controladores aplican validación Joi y delegan en los servicios de
aplicación. Las excepciones HTTP lanzadas por `AuthService` se propagan a Nest;
los casos de uso pueden probarse con repositorios y proveedores simulados, sin
conectarse a servicios externos.

## Project setup

```bash
$ npm install
```

## Registro y autenticación

Antes de iniciar la aplicación, crea la base y tabla de usuarios ejecutando
`database/auth-schema.sql` en MySQL. La base de autenticación se llama `swapi_auth`.
La conexión usa `HOST`, `PORT`, `USER_DB` y `PASSWORD_DB` ya configurados para MySQL
en este proyecto.

El endpoint público `POST /auth/register` recibe nombre, email y contraseña:

```json
{
  "name": "Nombre de usuario",
  "email": "usuario@example.com",
  "password": "una-contraseña-segura"
}
```

El email debe ser único y la contraseña tener al menos 8 caracteres y un máximo de
72 bytes para ser compatible con bcrypt. Se guarda
como hash bcrypt, nunca en texto plano. El endpoint público `POST /auth/login` recibe
el email y contraseña registrados:

```json
{
  "email": "usuario@example.com",
  "password": "una-contraseña-segura"
}
```

Configura `JWT_SECRET` con una clave aleatoria de al menos 32 bytes.
`JWT_EXPIRATION_SECONDS` es opcional y tiene un valor predeterminado de 900 segundos.
El login devuelve `accessToken`, `tokenType` y `expiresIn`; el payload del token incluye
`id`, `uuid`, `name` y `email` del usuario, y se verifica su firma HS256 y expiración.

## Límites de solicitudes y tiempos de espera

La API aplica por dirección IP un máximo predeterminado de 100 solicitudes cada
60 segundos. Las respuestas que exceden el límite reciben HTTP 429. Cada operación
de la API tiene un máximo de 15 segundos para responder (HTTP 408 al vencer), y
las llamadas salientes a SWAPI vencen a los 5 segundos.

Puedes ajustar estos valores en `.env`; Docker Compose los transfiere al contenedor:

| Variable | Predeterminado | Descripción |
| --- | ---: | --- |
| `RATE_LIMIT_MAX` | `100` | Solicitudes permitidas por IP en la ventana |
| `RATE_LIMIT_TTL_MS` | `60000` | Duración de la ventana en milisegundos |
| `REQUEST_TIMEOUT_MS` | `15000` | Tiempo máximo de respuesta de la API |
| `SWAPI_TIMEOUT_MS` | `5000` | Tiempo máximo de espera de cada llamada a SWAPI |

El contador del limitador se guarda en memoria, por lo que se reinicia al reiniciar
el contenedor y no se comparte entre réplicas. Para varios contenedores o réplicas,
usa almacenamiento compartido para el limitador o aplica el límite en un proxy/WAF.
Si despliegas detrás de un proxy, configura la confianza de proxy de Express solo
para los proxies conocidos, para que la IP del cliente no pueda falsificarse.

Ejemplo de uso:

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Nombre de usuario\",\"email\":\"usuario@example.com\",\"password\":\"una-contraseña-segura\"}"

curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"usuario@example.com\",\"password\":\"una-contraseña-segura\"}"

curl http://localhost:3000/starwars/api/films \
  -H "Authorization: Bearer <accessToken>"
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Docker local de desarrollo

Los comandos completos para levantar el proyecto con Docker están disponibles en
[`docker-command.txt`](./docker-command.txt).

1. Si no tienes `.env`, copia `.env.example` a `.env`; si ya existe, agrega las
   variables que falten sin reemplazar tus valores. Usa contraseñas y `JWT_SECRET`
   propios. No subas `.env` al repositorio.
2. Desde la raíz del proyecto, inicia el Compose local explícitamente:

   ```bash
   docker compose -p swapi-dev -f docker-compose.dev.yml up --build
   ```

3. La API queda disponible en `http://localhost:3000`. MySQL, PostgreSQL y
   MongoDB corren en Docker; la API los alcanza por la red de Compose. MySQL se
   publica en
   `localhost:3307`, según `MYSQL_PORT_DOCKER`, para no chocar con un MySQL local
   que use el puerto `3306`. La API dentro de Docker usa `mysql:3306`; ese puerto
   interno es distinto del publicado en Windows. PostgreSQL se publica en
   `localhost:5433`, según `POSTGRES_PORT_DOCKER`, y la API usa `postgres:5432`.

El Compose de desarrollo crea la base `MYSQL_DATABASE_LOCAL`, pero no carga
automáticamente los archivos SQL ni crea `swapi_auth`; importa los esquemas
necesarios desde Workbench, conectado a `localhost` en el puerto de
`MYSQL_PORT_DOCKER`, antes de probar los endpoints. Los datos de ambas bases se
conservan en volúmenes al detener los contenedores con
`docker compose -p swapi-dev -f docker-compose.dev.yml down`; `down -v` también
elimina permanentemente esos datos. Studio 3T se conecta a `localhost` en el
puerto de `MONGO_PORT_DOCKER`.

El Compose crea las bases PostgreSQL `swapi_auth` y `starwars_db`, y carga
`database/postgres/schema.sql` al inicializar por primera vez el volumen. Las
consultas PostgreSQL se conectan a cada base mediante constantes de
infraestructura; la autenticación y las escrituras de películas del flujo
existente siguen usando MySQL hasta cambiar sus adaptadores de repositorio.

### Aplicar cambios en Docker

Usa siempre el nombre de proyecto `swapi-dev` y el archivo de desarrollo en los
comandos locales. Omitir `-p swapi-dev` hace que Compose derive otro nombre del
directorio y cree contenedores separados; si los servicios existentes ya usan
los puertos `3000`, `3307` o `27018`, el inicio fallará porque esos puertos ya
están ocupados.

Si cambiaste valores de configuración de la API en `.env` o en Compose, recrea
solo la API para aplicar los nuevos valores, sin reiniciar MySQL ni MongoDB:

```bash
docker compose -p swapi-dev -f docker-compose.dev.yml up -d --no-deps --force-recreate api
docker compose -p swapi-prod up -d --force-recreate api
```

Si modificaste el código de la API o el `Dockerfile`, reconstruye y recrea solo
la API. `--no-deps` evita intentar iniciar de nuevo las bases de datos cuando ya
están ejecutándose:

```bash
docker compose -p swapi-dev -f docker-compose.dev.yml up -d --build --no-deps --force-recreate api
docker compose -p swapi-prod up --build -d api
```

Para iniciar por primera vez todo el entorno local, incluyendo API, MySQL y
MongoDB, usa:

```bash
docker compose -p swapi-dev -f docker-compose.dev.yml up -d --build
```

Comprueba el estado y, si estás probando el rate limit, verifica el valor que
recibió la API:

```bash
docker compose -p swapi-dev -f docker-compose.dev.yml ps
docker compose -p swapi-dev -f docker-compose.dev.yml exec api node -p "process.env.RATE_LIMIT_MAX"
```

El segundo comando debe mostrar el límite configurado, por ejemplo `2`. Si
aparece un error de puerto ocupado, revisa qué contenedores están activos con
`docker ps`; no inicies otro proyecto Compose ni detengas contenedores hasta
identificar cuál usa ese puerto.

Usa solo el comando del entorno que corresponda. Los comandos completos están
en [`docker-command.txt`](./docker-command.txt).

Esta configuración es para desarrollo local. Para EC2, primero construye y
prueba la imagen de la API; en producción recomiendo usar Amazon RDS para MySQL
y un servicio MongoDB administrado, en vez de guardar ambas bases en el disco
del mismo EC2. Guarda secretos en AWS Secrets Manager o Systems Manager
Parameter Store, no en la imagen ni en el repositorio, y limita los puertos de
las bases a la red privada.

### Compose principal para producción (EC2)

Para conectar la API de EC2 a RDS y MongoDB Atlas sin iniciar bases de datos en
EC2, usa las variables sin sufijo `_LOCAL` de `.env` y ejecuta:

```bash
docker compose -p swapi-prod up --build -d
```

El archivo predeterminado `docker-compose.yml` inicia solo la API y mapea
`MYSQL_HOST`, `MYSQL_PORT`,
`MYSQL_USER_DB`, `MYSQL_PASSWORD_DB`, `MYSQL_DATABASE`, `MONGO_URI`, `MONGO_DB`
y la configuración JWT desde `.env`. En AWS, permite el acceso a RDS desde el
grupo de seguridad de EC2 y configura la lista de acceso de Atlas para la
conexión de EC2. Para tráfico público, limita el puerto de la API en el grupo de
seguridad o colócala detrás de un balanceador.

Para ver los logs: `docker compose -p swapi-prod logs -f api`. Para detener y
eliminar el contenedor: `docker compose -p swapi-prod down`.
En EC2, configura `API_PORT` para que coincida con la interfaz/puerto que debe
publicar Docker; un valor que enlace solo a `127.0.0.1` permite acceso local en
la instancia, por ejemplo desde un proxy inverso, pero no directamente desde
Internet.

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Integración continua

GitHub Actions ejecuta el workflow en cada push a `develop`, `release` o
`master`, y en cada pull request cuyo destino sea una de esas ramas. Usa Node.js
24, instala las dependencias y ejecuta las pruebas unitarias, las pruebas e2e y
la compilación. Si la validación falla, el job de despliegue no se ejecuta.

Para desplegar servicios separados en Render:

1. Crea un servicio **Web Service** desde el repositorio de GitHub para cada
   rama (`develop`, `release` y `master`). Render detectará el `Dockerfile` y
   construirá la imagen del proyecto.
2. Desactiva **Auto-Deploy** en los tres servicios. De lo contrario, Render
   podría desplegar un push antes de que termine el CI.
3. En **Settings > Deploy Hook** de cada servicio, copia su URL y guárdala en
   GitHub en **Settings > Secrets and variables > Actions** con estos nombres:
   `RENDER_DEPLOY_HOOK_DEVELOP`, `RENDER_DEPLOY_HOOK_RELEASE` y
   `RENDER_DEPLOY_HOOK_MASTER`, respectivamente.

El job `Deploy to Render` solo se ejecuta para pushes a esas ramas, después de
que `validate` termine correctamente. Envía a cada servicio el SHA exacto del
commit que pasó las pruebas. Las pull requests ejecutan CI, pero no despliegan.
No configures las URLs de los deploy hooks como variables públicas; son secretos
que permiten iniciar despliegues.

Para impedir merges cuando falla el CI, configura `CI / Tests and build` como
verificación requerida en las reglas de protección de las tres ramas. El
workflow no evita que GitHub reciba un push; garantiza que un push con CI fallido
no active el despliegue en Render.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
