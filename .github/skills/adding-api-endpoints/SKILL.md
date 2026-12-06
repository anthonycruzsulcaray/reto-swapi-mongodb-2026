---
name: adding-api-endpoints
description: Agrega o modifica endpoints HTTP y casos de uso en las API existentes de autenticación y Star Wars con NestJS. Úsala cuando una tarea cambie un controlador existente o incorpore una ruta, validación de solicitudes o comportamiento de respuesta.
---

# Agregar o modificar endpoints de la API

Sigue este flujo al modificar endpoints existentes o agregar nuevos. Mantén los límites actuales de Clean Architecture y cambia únicamente las capas necesarias para el comportamiento solicitado.

1. Revisa el controlador, el servicio de aplicación, los contratos de dominio, los adaptadores de infraestructura, los proveedores del módulo y las pruebas relacionadas. Sigue los patrones existentes.
2. Define el contrato del endpoint según la solicitud: método y ruta HTTP, requisitos de autenticación, entradas que se deben validar, código de estado y estructura de la respuesta. Conserva el comportamiento actual, salvo que se solicite cambiarlo.
3. Mantén las responsabilidades en sus capas actuales:
   - Los controladores gestionan la correspondencia HTTP y la validación en los límites.
   - Los servicios de aplicación coordinan la operación.
   - Los contratos de repositorio del dominio definen las necesidades de persistencia o de servicios externos.
   - La infraestructura implementa esos contratos y los módulos de Nest enlazan los proveedores.
   - No agregues ni modifiques capas que el cambio no requiera.
4. Sigue las convenciones del proyecto:
   - Usa los pipes y esquemas de validación Joi existentes para validar solicitudes.
   - Respeta la política actual de guardas JWT: las rutas de Star Wars están protegidas; las de autenticación no.
   - Conserva las propiedades públicas de películas de Star Wars en `snake_case`.
   - Si modificas un contrato de repositorio, actualiza su implementación, el token y la configuración del proveedor, así como los dobles de prueba.
5. Agrega o actualiza pruebas específicas:
   - Prueba el comportamiento de aplicación con pruebas unitarias cuando cambie su lógica.
   - Actualiza las pruebas end-to-end del controlador si cambia la ruta, validación, código de estado, respuesta o comportamiento de autenticación.
   - Sigue los patrones existentes `*.spec.ts` y `*.e2e-spec.ts`.
6. Ejecuta las pruebas pertinentes más específicas y luego el linter sobre los archivos TypeScript modificados. Ejecuta el build si el cambio afecta tipos, inyección de dependencias o configuración de módulos. Informa si algún comando no se pudo ejecutar y por qué.
7. Revisa el diff final para detectar cambios no previstos en la API, la arquitectura o archivos no relacionados. No leas ni modifiques `.env`.
