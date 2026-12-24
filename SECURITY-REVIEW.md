# Resumen de revisión de seguridad

## Hallazgos pendientes

| # | Severidad | Archivo | Líneas | Hallazgo | Confianza |
|---|---|---|---|---|---|
| 1 | 🟠 HIGH | `.env.example` (historial Git) | Historial | Una versión anterior contenía una URI de conexión a PostgreSQL con una credencial. El valor se quitó del archivo actual, pero editarlo no lo elimina de commits anteriores. | 10/10 |
| 2 | 🟠 HIGH | `supabase-schema.sql` | 23-52 | Las políticas locales ahora restringen escrituras a usuarios autenticados con `app_metadata.role = 'admin'`, pero no se ejecutaron ni verificaron en el proyecto Supabase. Hasta aplicarlas, las políticas remotas anteriores podrían seguir permitiendo escrituras anónimas. | 9/10 |

## Correcciones en el código

- Se eliminó la contraseña de administrador del frontend y el panel usa Supabase Auth.
- El esquema actualizado permite lectura pública solo del registro `main` y requiere un administrador autenticado para insertar, actualizar o borrar.
- `.env.example` ya no contiene valores de conexión y `.gitignore` excluye los archivos de entorno privados.

## Verificación y límites

- `npm run build` finalizó correctamente. Vite informó que el bundle JavaScript supera 500 kB; es una advertencia, no un fallo del build.
- La lectura REST de `site_state` respondió correctamente y el cliente Realtime de prueba recibió `SUBSCRIBED` y permaneció conectado durante 10 segundos.
- No se ejecutaron escrituras de prueba, no se verificó un cambio en otro dispositivo y no se aplicó el SQL remoto.

## Acciones requeridas

1. Rotar la contraseña de la conexión PostgreSQL expuesta y revisar el historial Git. Si se limpia el historial, coordinarlo con quienes tengan clones y volver a rotar cualquier credencial involucrada.
2. Ejecutar `supabase-schema.sql` en el SQL Editor del proyecto correcto y verificar las políticas RLS y la publicación Realtime de `site_state`.
3. Confirmar el acceso de administrador con un usuario Auth cuyo `app_metadata.role` sea `admin`.
