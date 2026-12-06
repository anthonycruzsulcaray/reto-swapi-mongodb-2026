# Instrucciones para Copilot

## Comandos del proyecto

Ejecuta desde la raíz del repositorio:

```bash
npm run build
npm test -- --runInBand
npm test -- --runInBand test/auth/auth.service.spec.ts
npm run test:e2e -- --runInBand
npm run test:e2e -- --runInBand test/auth/auth.e2e-spec.ts
npm run test:cov
npm run lint
npm run format
```

`npm run lint` ejecuta ESLint con `--fix` sobre `src`, `apps`, `libs` y `test`.
Para revisar un archivo sin aplicar correcciones usa, por ejemplo,
`npx eslint src/reto-swapi/application/service/auth.service.ts`.
`npm run format` también escribe cambios y formatea todos los archivos TypeScript
de `src` y `test`. En PowerShell, si la política de ejecución bloquea `npm.ps1`,
usa `npm.cmd` (o `npx.cmd`) con los mismos argumentos.

Las pruebas unitarias usan nombres `*.spec.ts`; las pruebas de controlador HTTP
se nombran `*.e2e-spec.ts` y se ejecutan con la configuración
`test/jest-e2e.json`.

## Arquitectura y flujo de dependencias

El proyecto utiliza Clean Architecture como único enfoque estructural. Mantén
esta arquitectura: no introduzcas una arquitectura paralela ni mezcles
responsabilidades entre capas. Las dependencias deben apuntar hacia el interior.

`src/app.module.ts` es el punto de composición de Nest: carga la configuración
global y registra los módulos de autenticación y Star Wars. `src/main.ts`
inicia la aplicación. La configuración de MySQL, MongoDB y JWT se define en
`src/app.properties.ts`; la URL base de SWAPI la lee directamente
`StarwarsApiRest` desde `API_URL_BASE`.

Dentro de `src/reto-swapi`, los servicios de `application/service` coordinan
casos de uso y los modelos de `domain` describen los datos y contratos. Los
contratos de repositorio están en `domain/repository`; los puertos para generar
IDs y hashear contraseñas están en `application/port`. Sus tokens `Symbol` son
los identificadores de runtime que Nest usa para resolver interfaces de
TypeScript, que no existen en runtime.

Los adaptadores y el ensamblado están en `infrastructure`:

- `AuthModule` conecta `AuthenticationRepository` con MySQL,
  `AccessTokenProvider` con JWT, `PasswordHasher` con bcrypt y `IdGenerator`
  con UUID. Usa proveedores `useFactory` para construir servicios de aplicación
  y enlaza cada token con su implementación concreta.
- `StarwarsModule` conecta `FilmRepository` con `HybridFilmRepository` y
  `StarwarsRepository` con el cliente REST de SWAPI.
- `HybridFilmRepository` lee películas desde MongoDB y las convierte al modelo
  de dominio mediante `FilmMapper`. Al crear una película, escribe la película y
  sus relaciones en una transacción MySQL y después guarda el documento en
  MongoDB.
- `AuthController` expone registro e inicio de sesión. `StarwarsController`
  valida parámetros y cuerpos con Joi y aplica `JwtAuthGuard` a sus rutas.
  `AuthService` lanza actualmente `BadRequestException`,
  `ConflictException` y `UnauthorizedException` de Nest; conserva esa
  dependencia mientras se mantenga el comportamiento HTTP existente.

Los contratos de películas reflejan las propiedades de SWAPI, incluidas sus
claves `snake_case`; conserva esos nombres en los mapeos y respuestas públicas.

## Convenciones y pruebas del repositorio

- Los módulos de infraestructura son responsables de enlazar tokens de
  interfaces con adaptadores (`useClass`) y de construir servicios que reciben
  interfaces (`useFactory`). Al añadir o cambiar un puerto, actualiza su token,
  el proveedor en el módulo correspondiente y los doubles de las pruebas.
- Los servicios de aplicación se prueban instanciándolos directamente con
  mocks de sus contratos. Las pruebas de repositorio sustituyen clientes de
  persistencia; las pruebas `*.e2e-spec.ts` levantan un módulo Nest de prueba y
  hacen peticiones HTTP con Supertest.
- La autenticación guarda usuarios en MySQL; `MysqlAuthenticationRepository`
  convierte la clave duplicada `ER_DUP_ENTRY` en `UserAlreadyExistsError`, que
  `AuthService` transforma en el conflicto HTTP de registro.
- No leas ni incluyas `.env` en cambios: contiene valores locales y está
  ignorado por Git. Usa `.env.example` como referencia y mantén secretos fuera
  del repositorio.
