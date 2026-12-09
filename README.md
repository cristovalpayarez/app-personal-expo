# App Móvil & Web — Gestión de Personal (React Native + Expo)

Aplicación cliente en **React Native + Expo** (compatible con **Android, iOS y Web / Vercel**) conectada a los tres microservicios desplegados en Render.

## Funcionalidades principales
- **Autenticación (`srv-autenticacion`):** inicio de sesión, registro con validación de contraseña en tiempo real, verificación de código por EmailJS, reenvío de código, ingreso con Google OAuth 2.0 y consulta de perfil.
- **Directorio de Personal (`srv-gestion`):** listado con buscador en tiempo real, cálculo de edad en servidor, creación/edición de personas, borrado lógico y modal de detalle para administrar teléfonos y perfiles sociales.
- **Catálogo de Redes Sociales (`srv-gestion`):** alta rápida escribiendo solo el nombre de la red (genera automáticamente `https://<nombre>.com`, editable si se requiere) y protección de integridad ante redes en uso (`409`).
- **Reportes PDF (`srv-reportes`):** descarga directa en web o compartición nativa en Expo Go del PDF oficial generado con `pdfkit`.

## Ejecución local
```bash
npm install
npx expo start
```

## Compilación y despliegue en Vercel (Web)
El proyecto incluye `vercel.json` listo para exportar el bundle web estático (`npx expo export -p web` → carpeta `dist/`):
```bash
npm run build
```
Variables opcionales (`EXPO_PUBLIC_AUTH_URL`, `EXPO_PUBLIC_GESTION_URL`, `EXPO_PUBLIC_REPORTES_URL`) si se desea apuntar a URLs distintas a las de producción en Render.
