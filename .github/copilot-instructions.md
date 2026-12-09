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
npm run lint:fix
npm run format
```

`npm run lint` ejecuta ESLint sobre `src`, `apps`, `libs` y `test` sin modificar
archivos. `npm run lint:fix` aplica las correcciones automáticas disponibles.
Para revisar un archivo específico usa, por ejemplo,
`npx eslint src/reto-swapi/application/service/auth.service.ts`.
`npm run format` también escribe cambios y formatea todos los archivos TypeScript
de `src` y `test`. En PowerShell, si la política de ejecución bloquea `npm.ps1`,
usa `npm.cmd` (o `npx.cmd`) con los mismos argumentos.

La compilación (`npm run build`), ESLint (`npm run lint` o `npx eslint <archivo>`)
y las pruebas automatizadas unitarias o end-to-end pueden ejecutarse sin pedir
permiso previo. Son verificaciones rutinarias del proyecto; la autorización para
compilar incluye generar los archivos de salida habituales. Esto no autoriza
comandos que modifican archivos fuente, como `lint:fix` o `format`.

Las pruebas unitarias usan nombres `*.spec.ts`; las pruebas de controlador HTTP
se nombran `*.e2e-spec.ts` y se ejecutan con la configuración
`test/jest-e2e.json`.
Las pruebas unitarias son comandos locales básicos y pueden ejecutarse sin pedir
permiso previo.

## Arquitectura y flujo de dependencias

El proyecto utiliza Clean Architecture como único enfoque estructural. Mantén
esta arquitectura: no introduzcas una arquitectura paralela ni mezcles
responsabilidades entre capas. Las dependencias deben apuntar hacia el interior.

`src/app.module.ts` es el punto de composición de Nest: carga la configuración
global y registra los módulos de autenticación y Star Wars. `src/main.ts`
inicia la aplicación. La configuración de PostgreSQL, MongoDB y JWT se define en
`src/app.properties.ts`; la URL base de SWAPI la lee directamente
`StarwarsApiRest` desde `API_URL_BASE`.

Dentro de `src/reto-swapi`, los servicios de `application/service` coordinan
casos de uso y los modelos de `domain` describen los datos y contratos. Los
contratos de repositorio están en `domain/repository`; los puertos para generar
IDs y hashear contraseñas están en `application/port`. Sus tokens `Symbol` son
los identificadores de runtime que Nest usa para resolver interfaces de
TypeScript, que no existen en runtime.

Los adaptadores y el ensamblado están en `infrastructure`:

- `AuthModule` conecta `AuthenticationRepository` con PostgreSQL,
  `AccessTokenProvider` con JWT, `PasswordHasher` con bcrypt y `IdGenerator`
  con UUID. Usa proveedores `useFactory` para construir servicios de aplicación
  y enlaza cada token con su implementación concreta.
- `StarwarsModule` conecta `FilmRepository` con `HybridFilmRepository` y
  `StarwarsRepository` con el cliente REST de SWAPI.
- `HybridFilmRepository` lee películas desde MongoDB y las convierte al modelo
  de dominio mediante `FilmMapper`. Al crear una película, escribe la película y
  sus relaciones en una transacción PostgreSQL y después guarda el documento en
  MongoDB.
- `AuthController` expone registro e inicio de sesión. `StarwarsController`
  valida parámetros y cuerpos con Joi y aplica `JwtAuthGuard` a sus rutas.
  `AuthService` lanza actualmente `BadRequestException`,
  `ConflictException` y `UnauthorizedException` de Nest; conserva esa
  dependencia mientras se mantenga el comportamiento HTTP existente.

Los contratos de películas reflejan las propiedades de SWAPI, incluidas sus
claves `snake_case`; conserva esos nombres en los mapeos y respuestas públicas.

## Buenas prácticas de desarrollo backend Senior

- Aplicar Clean Code: usa nombres precisos y expresivos, funciones y clases
  pequeñas con una responsabilidad clara, control de flujo simple y sin
  duplicaciones innecesarias. Evita comentarios obvios, código muerto y
  cambios sin relación con la tarea.
- Aplicar los principios SOLID en cada cambio:
  - Single Responsibility: cada componente tiene una razón única de cambio.
  - Open/Closed: extiende el comportamiento mediante abstracciones antes que
    modificando implementaciones existentes siempre que sea adecuado.
  - Liskov Substitution: las implementaciones deben cumplir el contrato de su
    interfaz sin sorpresas ni precondiciones más restrictivas.
  - Interface Segregation: utiliza contratos pequeños y enfocados en lugar de
    interfaces generales con métodos inutilizados.
  - Dependency Inversion: las capas interiores deben depender de abstracciones;
    resuelve las implementaciones concretas en la capa de infraestructura.
- Mantener las responsabilidades separadas y preservar la arquitectura
  Clean Architecture descrita arriba. No hagas que dominio o aplicación
  dependan de Nest, bases de datos, bibliotecas HTTP o detalles de transporte.
- Preferir soluciones tipadas, explícitas y comprobables; no introduzcas
  `any`, conversiones innecesarias, variables ambiguas ni lógica condicional
  compleja donde puedan usarse contratos y tipos claros.
- Manejar errores de forma deliberada: valida entradas en los límites,
  transforma errores técnicos en errores de dominio o HTTP solo en la capa
  correspondiente y no uses bloques vacíos ni fallbacks silenciosos.
- Optimizar legibilidad y mantenibilidad antes que código compacto. Extrae
  funciones o abstracciones solo cuando reduzcan complejidad real y evita
  abstracciones prematuras.
- Escribir pruebas pequeñas y enfocadas para comportamiento nuevo o corregido,
  validar los casos límite relevantes y ejecutar la menor suite que cubra el
  cambio.
- Cada cambio de código debe pasar las pruebas o test correspondientes antes
  de considerarse terminado. Ejecuta como mínimo la suite unitaria más específica
  para el archivo o comportamiento modificado; si el cambio afecta HTTP,
  validaciones o integración, ejecuta también la suite end-to-end correspondiente.
- Antes de finalizar, revisa el impacto en tipos, inyección de dependencias,
  contratos públicos, pruebas y comportamiento existente.

## Seguridad

- No crees commits, no hagas push ni abras pull requests en GitHub sin el
  consentimiento explícito del usuario. Antes de realizar cualquiera de estas
  acciones, solicita aprobación; no la infieras de una petición para implementar
  o revisar cambios.
- Usa consultas SQL parametrizadas para todos los valores dinámicos; no
  construyas SQL concatenando entradas de usuario.
- Valida las entradas en los límites HTTP y define límites superiores para
  paginación, arreglos y cargas que puedan producir trabajo o escrituras grandes.
- Conserva las guardas existentes y define explícitamente la autorización de
  operaciones de escritura; no presupongas roles que el dominio no modele.
- No incluyas secretos en el código ni en logs. Valida la configuración JWT al
  iniciar y verifica TLS, privilegios de base de datos y capacidad de conexiones
  en el entorno de despliegue, sin asumir que están configurados por el código.
- Gestiona el cierre de conexiones durante el apagado y dimensiona cualquier pool
  según los límites de la base de datos y el número de instancias de la API.

## Convenciones de nombres

- Usa `lowerCamelCase` para variables, parámetros, propiedades, funciones y
  métodos. La primera palabra empieza con minúscula y las siguientes con
  mayúscula. Ejemplos: `filmName`, `findFilmById()`, `createdAt`.
- Usa `UpperCamelCase` para clases, interfaces, tipos, enumeraciones y
  constructores. Todas las palabras empiezan con mayúscula. Ejemplos:
  `FilmService`, `CreateFilmDto`, `FilmStatus`.
- Usa nombres descriptivos y evita abreviaciones ambiguas. Los nombres booleanos
  deben indicar una condición, por ejemplo `isActive`, `hasPermissions` o
  `canEdit`.

## Convenciones y pruebas del repositorio

- Los módulos de infraestructura son responsables de enlazar tokens de
  interfaces con adaptadores (`useClass`) y de construir servicios que reciben
  interfaces (`useFactory`). Al añadir o cambiar un puerto, actualiza su token,
  el proveedor en el módulo correspondiente y los doubles de las pruebas.
- Los servicios de aplicación se prueban instanciándolos directamente con
  mocks de sus contratos. Las pruebas de repositorio sustituyen clientes de
  persistencia; las pruebas `*.e2e-spec.ts` levantan un módulo Nest de prueba y
  hacen peticiones HTTP con Supertest.
- La autenticación guarda usuarios en PostgreSQL; `PostgresAuthenticationRepository`
  convierte la clave duplicada `23505` en `UserAlreadyExistsError`, que
  `AuthService` transforma en el conflicto HTTP de registro.
- No leas ni incluyas `.env` en cambios: contiene valores locales y está
  ignorado por Git. Usa `.env.example` como referencia y mantén secretos fuera
  del repositorio.
