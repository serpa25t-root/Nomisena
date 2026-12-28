# Configuración de Supabase para NOMISENA

Este proyecto ya tiene el cliente y el código de persistencia. Para activarlo faltan **tres pasos en el panel de Supabase** y **una variable en `.env`**.

## 1. Crear tabla, bucket y políticas (SQL Editor)
1. Abre tu proyecto en https://supabase.com/dashboard.
2. Ve a **SQL Editor** → **New query**.
3. Pega todo el contenido de `supabase/schema.sql` y pulsa **Run**.
   - Crea la tabla `public.estado_app` con RLS por usuario (`auth.uid()`).
   - Crea el bucket `logos-empresa` (PNG, JPG, SVG, WebP; máx. 2 MB) y sus políticas.

## 2. Habilitar Google OAuth en Supabase Auth
1. **Authentication → Providers → Google**: actívalo y completa `Client ID` y `Client Secret` (los mismos de `.env`, de Google Cloud Console).
2. En Google Cloud Console, añade a **URIs de redirección autorizados**:
   - `https://TU-PROYECTO.supabase.co/auth/v1/callback`
3. En **Authentication → URL Configuration**, añade a **Redirect URLs**:
   - `http://localhost:8000/`
   - `http://127.0.0.1:8000/`
   - la URL de producción cuando la tengas.

## 3. Completar `.env`
Rellena `SUPABASE_URL` con la URL de tu proyecto (**Project Settings → API → Project URL**), por ejemplo:

```
SUPABASE_URL=https://abcdefghijklmno.supabase.co
```

El resto ya está en `.env`: `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_STORAGE_BUCKET`, `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`.

Nota: `SUPABASE_SECRET_KEY` **no** se envía al navegador; la app usa solo `SUPABASE_PUBLISHABLE_KEY` y las políticas RLS.

## 4. Probar
1. Arranca `python manage.py runserver`.
2. Entra en `http://localhost:8000/` con tu usuario de Django.
3. La app iniciará sesión con Google en Supabase (puede abrirse una ventana de Google la primera vez).
4. Cambia el nombre, el logo y el color de fondo, agrega empleados, cierra y vuelve a abrir: todo debe seguir ahí.

Si el botón de personalización o el logo muestran «Error de sincronización», revisa que los pasos 1–3 estén completos y la consola del navegador.
