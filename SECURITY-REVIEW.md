# Revisión de conexiones y persistencia de datos

## Alcance

Revisión estática enfocada en el manejo de conexiones y en la ruta de escritura
de películas entre MySQL y MongoDB. No es una auditoría completa del repositorio.
No se ejecutaron pruebas ni se contactaron bases de datos o servicios desplegados.

## Hallazgo

| # | Severity | File | Lines | Vulnerability | Confidence |
|---|----------|------|-------|---------------|------------|
| 1 | 🟡 MEDIUM | [film.repository.ts](src/reto-swapi/infrastructure/repository/film.repository.ts) | 66-74 | La transacción MySQL se confirma antes de escribir en MongoDB; si esa escritura falla, el rollback posterior no revierte MySQL y las lecturas basadas en MongoDB no encuentran la película. Es un riesgo confirmado de consistencia, no una vulnerabilidad de explotación demostrada. | 9/10 |

### Corrección recomendada

Guardar un evento de sincronización (outbox) dentro de la misma transacción
MySQL que crea la película y procesarlo de forma reintentable e idempotente para
actualizar MongoDB. Como alternativa, definir una única fuente de verdad y una
estrategia explícita de lectura/reconciliación mientras se completa la
sincronización. Añadir una prueba que simule un fallo de MongoDB después del
commit y compruebe el comportamiento de recuperación.

## Validaciones operacionales pendientes

- MongoDB configura `maxPoolSize: 2` en
  [mongo.module.ts](src/reto-swapi/infrastructure/module/mongo.module.ts).
  No se puede concluir solo desde el código si es insuficiente. Medir latencia,
  espera del pool y conexiones durante una prueba de carga representativa, y
  calcular el máximo agregado considerando el número de instancias de la API.
- MySQL usa `serverless-mysql` con `manageConns: true` en
  [mysqlConnect.ts](src/reto-swapi/infrastructure/persistence/mysql/connection/mysqlConnect.ts).
  Verificar en el despliegue las conexiones reales y la concurrencia frente al
  límite del servidor y el número de réplicas; la capacidad efectiva no está
  determinada por el código revisado.
- Aunque [main.ts](src/main.ts) habilita los hooks de cierre de Nest, validar
  que el entorno de ejecución permita drenar solicitudes y transacciones en
  curso durante el apagado.

## Resultado

En este alcance no se confirmó una vulnerabilidad explotable de acceso no
autorizado o exposición de datos. El problema confirmado afecta la consistencia
de datos entre almacenes. Las recomendaciones de pool y apagado requieren
validación con métricas y configuración del entorno, no un aumento arbitrario
de conexiones.
