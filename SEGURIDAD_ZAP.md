# Endurecimiento de seguridad de NOMISENA

Este documento resume los cambios de seguridad aplicados al proyecto y las
acciones manuales pendientes. No contiene valores de claves ni secretos.

## 1. Secretos y configuración

- `config/settings.py` ya no contiene claves hardcodeadas. Todo se carga desde
  `.env` o variables de entorno mediante `_load_dotenv`.
- La aplicación **falla al arrancar** si falta `DJANGO_SECRET_KEY` o
  `DATA_ENCRYPTION_KEY`, o si la clave de Django es débil / de ejemplo.
- `.env` está en `.gitignore` y nunca estuvo versionado en git
  (`git log --all -- .env` no devuelve commits). `.env.example` solo contiene
  placeholders y los comandos para generar las claves.
- Se eliminó del `.env` la clave `SUPABASE_SECRET_KEY` (no se usa en el cliente)
  y se documenta usar únicamente la clave publishable en el navegador.
- `DEBUG`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, límites de peticiones, HSTS
  y redirección HTTPS son configurables por entorno.
- Con `DJANGO_DEBUG=False` se activan automáticamente:
  `SECURE_SSL_REDIRECT`, cookies `Secure` (sesión y CSRF), HSTS con
  subdominios/preload y `upgrade-insecure-requests` en la CSP.

### Rotaciones recomendadas

1. **Google OAuth Client Secret**: rotarlo en Google Cloud Console y actualizar
   `GOOGLE_CLIENT_SECRET` en `.env`. Actualizar también la URI de redirección.
2. **Supabase secret / service_role**: la clave secreta que estuvo en el código
   debe rotarse en Supabase Dashboard (Settings → API). El cliente web solo usa
   `SUPABASE_PUBLISHABLE_KEY`.
3. **Claves de Django y cifrado**: ya se generaron nuevas en `.env`. Si en algún
   momento se filtra `DATA_ENCRYPTION_KEY`, hay que rotarla migrando antes los
   datos cifrados; no basta con cambiarla porque los datos dejarían de leerse.

## 2. Datos personales cifrados

- Nuevo campo `core.crypto.EncryptedTextField` (Fernet: AES-128-CBC +
  HMAC-SHA256) con `DATA_ENCRYPTION_KEY`.
- Campos cifrados en base de datos:
  - `empleados.Empleado`: `documento`, `nombre`, `cargo`, `eps`, `fondo`,
    `caja`, `arl`.
  - `core.Empleado`: los mismos campos.
  - `core.Empresa`: `nombre`, `nit`.
  - `core.Novedad`: `descripcion`.
- Búsqueda exacta por documento mediante índice ciego HMAC-SHA256
  (`documento_hash`, normalizado) y restricciones de unicidad por propietario
  (incluida la condición sin propietario). El orden por nombre y las búsquedas
  de texto se resuelven en Python porque el texto cifrado no admite `LIKE` ni
  orden SQL.
- Migraciones de datos `core.0005` y `empleados.0003` cifran los registros
  existentes y calculan el índice ciego. Se conserva compatibilidad de lectura
  con texto plano heredado.
- Los datos del SPA que se sincronizan con Supabase (`estado_app`) se cifran en
  el navegador con AES-GCM antes de subirlos, usando una clave por usuario
  derivada en servidor con HMAC-SHA256 de `DATA_ENCRYPTION_KEY`. La clave viaja
  en el HTML autenticado (`window.NOMISENA_USER.stateKey`); los estados antiguos
  en texto plano se re-cifran automáticamente al cargarse.
- Se eliminó el guardado/sincronización de contraseñas del portal de empleados
  (`acceso.password`): ya no se muestran en el formulario, no se persisten en
  `localStorage` y se eliminan del estado antes de subirlo a Supabase.
- La tabla `public.estado_app` mantiene RLS por `auth.uid()` (solo el dueño ve y
  edita su fila). El bucket `logos-empresa` ya no admite SVG (solo PNG/JPG/WebP,
  máximo 2 MB).

## 3. Autenticación y contraseñas

- Contraseñas con **Argon2id** como primer hasher
  (`argon2-cffi`); Django re-cifra automáticamente los hashes antiguos al
  iniciar sesión. El hashing anterior (PBKDF2) era seguro; Argon2 es el estado
  del arte actual.
- Login solo con email (`ACCOUNT_LOGIN_METHODS = {'email'}`); registro exige
  `first_name` y `last_name` con saneamiento (`core.forms.NomisenaSignupForm`).
- Límites de intentos de allauth (`ACCOUNT_RATE_LIMITS`):
  - login: 30/min por IP;
  - fallos de login: 5 cada 5 min por IP y por cuenta;
  - signup y recuperación: límites por IP y por clave.
- `SafeLoginView` / `SafeSignupView` validan `next` con
  `url_has_allowed_host_and_scheme`, lo guardan en sesión y nunca lo reflejan en
  el HTML (evita open redirect y XSS reflejado).
- Validadores de contraseña activos (similitud, longitud mínima 8, comunes,
  numéricas).

## 4. Límite de peticiones

- `RateLimitMiddleware` (`core/middleware.py`) con tres cubos por IP:
  - autenticación (`/accounts/login/`, signup, recuperación, OAuth): 30/300 s;
  - API (`/api/`): 60/60 s;
  - general: 600/60 s.
- Responde HTTP 429 con `Retry-After` y `Cache-Control: no-store`.
- Configurable con `DJANGO_RATE_LIMIT_GENERAL`, `DJANGO_RATE_LIMIT_AUTH` y
  `DJANGO_RATE_LIMIT_API` en formato `limite/segundos`.
- No confía en `X-Forwarded-For` por defecto (evita spoofing de IP). En
  producción con proxy inverso, configurar el proxy para pasar la IP real o
  usar un backend de caché compartido (Redis/Memcached) y límites en el proxy.

## 5. XSS, cabeceras y archivos expuestos

- **Plantilla principal** (`templates/NOMISENA_V4_2026.html`):
  - `esc()` ahora también escapa comillas simples.
  - Se añadió `jsq()` (JSON + escape HTML) para argumentos dentro de atributos
    `onclick`/`onchange`; ya no se interpolan IDs como cadenas JS sin escapar.
  - URLs de logo validadas (`logoUrlSegura`) y escapadas; solo se aceptan
    `data:image/(png|jpeg|webp)`, `https://`, `http://localhost`, `/media/` o
    `/api/`.
  - Validación en cliente de identificación (7-20 alfanuméricos) y rechazo de
    `<`/`>` en campos de texto libre; la validación real está en servidor.
  - `nota` de filas y otros textos escapados.
- **Servidor**:
  - `core/sanitize.py` rechaza etiquetas HTML y caracteres de control; los
    formularios de empleados y novedades lo aplican.
  - API de apariencia valida nombre (máx. 200, sin `<`/`>` ni controles) y color
    `#RRGGBB`.
  - Respuestas 500 de módulos devuelven mensaje genérico y registran la
    excepción en el servidor.
- **Cabeceras** (`SecurityHeadersMiddleware` + Django):
  - CSP para toda la aplicación (`default-src 'self'`, `object-src 'none'`,
    `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'` + Google,
    Supabase y esm.sh permitidos donde corresponde).
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
    `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Resource-Policy`,
    `X-Permitted-Cross-Domain-Policies`, `Server: Nomisena` (oculta versión) y
    `Cross-Origin-Opener-Policy`.
  - Los archivos servidos bajo `/media/` llevan CSP `default-src 'none'` +
    `sandbox`.
- **Admin cerrado**: `django.contrib.admin` eliminado de `INSTALLED_APPS` y
  `config/urls.py`; se borraron `core/admin.py`, `empleados/admin.py`,
  `novedades/admin.py` y `nomina/admin.py`. `/admin/` devuelve 404.
- **Archivos no expuestos**: `/media/` ya no se sirve con `static()`; los logos
  solo se sirven por la vista autenticada `api_empresa_logo_archivo`, que
  devuelve 404 a usuarios sin logo. La subida valida extensión, `Content-Type`,
  tamaño (2 MB) y firma binaria (magic bytes); SVG rechazado. La CSP de `/media/`
  queda como defensa adicional.
- Se borraron archivos muertos: `forms.py` raíz, `templates/login.html`,
  `static/js/app.js`, `static/js/nomina.js`, `static/js/novedades.js`.
- Todas las vistas de negocio requieren login, restringen métodos HTTP y
  filtran por `owner=request.user` (empleados, novedades, nómina, apariencia y
  logos).

## 6. Dependencias

Actualizadas en `requirements.txt` y verificadas con `pip install -r`:

- `Django>=5.2.20,<6.0`
- `django-allauth[socialaccount]>=65.23.4,66.0`
- `PyJWT>=2.15.1,<3.0`
- `cryptography>=51.0.1,<52.0`
- `requests>=2.34.2,<3.0`
- `whitenoise>=6.12.0,<7.0`
- `argon2-cffi>=25.1.0,<26.0`

## 7. Pruebas y verificación

```powershell
cd C:\Users\Mateo\Documents\nomisena\Nomisena
..\.venv\Scripts\python.exe -m pip install -r requirements.txt
..\.venv\Scripts\python.exe manage.py check
$env:DJANGO_DEBUG='False'; ..\.venv\Scripts\python.exe manage.py check --deploy
..\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
..\.venv\Scripts\python.exe manage.py test
```

Resultado: 234 pruebas OK, sin migraciones pendientes y `check --deploy` sin
advertencias.

Pruebas nuevas en `core/test_seguridad.py`: cifrado en reposo (Fernet + índice
ciego + lectura de legado), Argon2, rate limit 429, admin no expuesto, `/media/`
no público, login obligatorio, validación de apariencia/logo y métodos HTTP.

## 8. Acciones manuales y riesgos residuales

1. **Producción**: poner `DJANGO_DEBUG=False`, `DJANGO_ALLOWED_HOSTS` y
   `DJANGO_CSRF_TRUSTED_ORIGINS` reales, servir solo por HTTPS y configurar
   `SECURE_PROXY_SSL_HEADER` si hay proxy inverso. El `.env` local actual tiene
   `DEBUG=True` para desarrollo.
2. **Caché**: `LocMemCache` es por proceso; con varios workers/instancias los
   límites de tasa no se comparten. Configurar Redis/Memcached o límites en el
   proxy.
3. **Supabase**: volver a ejecutar `supabase/schema.sql` para retirar SVG del
   bucket y confirmar RLS. Nunca usar `service_role`/secret en el cliente.
   El bucket de logos es público para lectura; si los logos pasan a ser
   sensibles, usar bucket privado con URLs firmadas.
4. **Cifrado**: la clave de estado del SPA se deriva en servidor y se inyecta en
   la página; protege los datos en reposo en Supabase, pero no frente a XSS ni a
   un navegador comprometido. Si se rota `DATA_ENCRYPTION_KEY`, los estados ya
   cifrados en Supabase no se podrán descifrar sin migrarlos antes.
5. **Cifrado parcial**: solo los campos nominales indicados están cifrados a
   nivel de aplicación; el resto de columnas (salarios, fechas, correos de
   usuarios) sigue en claro en SQLite. Para cifrado de toda la base usar disco
   cifrado o SQLCipher. Proteger el archivo `db.sqlite3` y los respaldos a nivel
   de sistema operativo; guardar copia segura de `DATA_ENCRYPTION_KEY` (perderla
   implica perder los datos cifrados).
6. **CSP**: mantiene `'unsafe-inline'` en scripts/estilos porque la SPA usa
   scripts y handlers inline; migrarlos a archivos externos permitiría CSP
   estricta con nonces/hashes. `script-src` permite `https://esm.sh` para cargar
   `@supabase/supabase-js`; para máximo control, empaquetar/vendorizar esa
   dependencia y restringir el origen.
7. **Correo y registro**: `EMAIL_BACKEND` de consola es solo para desarrollo;
   configurar SMTP real en producción. `ACCOUNT_EMAIL_VERIFICATION='none'` y
   `SOCIALACCOUNT_AUTO_SIGNUP` están activos; valorar exigir verificación de
   correo y revisar la vinculación automática de cuentas Google.
8. **2FA**: no implementado; considerar añadirlo para cuentas con datos
   sensibles.
9. **Rotaciones**: ejecutar las rotaciones de Google OAuth y Supabase indicadas
   en la sección 1 antes de publicar. Si se usó la clave secreta de Supabase
   fuera de este repositorio, revisar logs de acceso.
10. **Git**: no hacer `git add -f .env` ni commitear `db.sqlite3`; ambos están
    ignorados. Antes de publicar, ejecutar `git status` y un escaneo de secretos
    (por ejemplo `git grep` o gitleaks) en el historial.
