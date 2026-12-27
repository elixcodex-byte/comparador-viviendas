# Comparador de viviendas
Aplicación privada y compartida para guardar, comparar y seguir anuncios inmobiliarios.

## Arquitectura
- React + TypeScript + Vite (Cloudflare Pages).
- Cloudflare Workers (API).
- Neon PostgreSQL (datos e historial de precios).
- Cloudflare R2 (galerías).
- Cloudflare Access (autorización de los dos miembros).

## Desarrollo
Frontend: `npm install && npm run dev`
API: `cd worker && npm install && npx wrangler dev`

## Despliegue
1. Crear proyecto Neon y ejecutar `database/001_initial_schema.sql`.
2. Configurar `DATABASE_URL` como secreto del Worker.
3. Publicar frontend en Cloudflare Pages (build `npm run build`, salida `dist`).
4. Desplegar Worker desde `worker/`.
5. Proteger tanto Pages como el dominio API con Cloudflare Access y permitir únicamente los dos correos de la pareja.
6. Crear bucket R2 `comparador-viviendas-photos` para las galerías.

No introducir datos reales hasta verificar la protección del API. La importación de fotos y extracción automática de portales se implementarán después; los portales pueden bloquear la extracción y no se garantiza acceso a sus galerías.
