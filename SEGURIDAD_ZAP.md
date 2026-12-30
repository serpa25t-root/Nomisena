# Correcciones al informe de ZAP

Resumen de hallazgos del informe de ZAP y cambios aplicados en el proyecto.

| Alerta ZAP | Riesgo | Estado | Solución |
| --- | --- | --- | --- |
| Inyección SQL (`POST /accounts/signup/`) | Alto | Falso positivo | Todo el acceso a datos usa el ORM de Django (consultas parametrizadas); no existe SQL crudo ni concatenado en el proyecto. Ver detalles abajo. |
| Cabecera Content Security Policy (CSP) no configurada | Medio | Corregido | `SecurityHeadersMiddleware` envía `Content-Security-Policy` en todas las respuestas. |
| Falta atributo de integridad de recursos secundarios (SRI) | Medio | Corregido | Las fuentes de Google ahora se sirven localmente desde `static/fonts/` y `static/css/fonts.css`; ya no hay hojas de estilo externas sin SRI. |
| Cookie sin flag HttpOnly | Bajo | Corregido | `CSRF_COOKIE_HTTPONLY = True` y `SESSION_COOKIE_HTTPONLY = True`. |
| El servidor filtra información de versión (cabecera `Server`) | Bajo | Corregido | El middleware reemplaza la cabecera por `Server: Nomisena` en respuestas dinámicas y estáticas. |
| Falta encabezado `X-Content-Type-Options` | Bajo | Corregido | `SecurityHeadersMiddleware` agrega `X-Content-Type-Options: nosniff`; WhiteNoise sirve los estáticos pasando por el middleware (también en `runserver`). |
| Atributo HTML controlable por el usuario (XSS potencial, `next`) | Informativo | Corregido | `next` se valida con `url_has_allowed_host_and_scheme`, se guarda en sesión y nunca se refleja en el HTML. Vistas: `core/auth_views.py`. |

## Detalle: Inyección SQL en `/accounts/signup/`

- El registro lo gestiona `django-allauth` y el formulario `core.forms.NomisenaSignupForm`; todas las escrituras/lecturas usan el ORM de Django.
- Búsqueda en el código: no hay `raw()`, `RawSQL`, `extra()`, `cursor.execute()` ni consultas construidas con texto del usuario.
- Pruebas manuales con cargas como `ZAP' OR '1'='1`, `'; WAITFOR DELAY '0:0:5'--`, `' OR SLEEP(5)--` y `'; SELECT pg_sleep(5)--` en `first_name`, `last_name`, `email` y `password1`: no hubo error SQL ni retraso inducido; el único tiempo de respuesta (~0,3 s) corresponde al hashing de contraseña de Django (PBKDF2).
- La alerta de ZAP (confianza Media) es de tipo temporal: el escaneo activo compara tiempos del POST y el costo normal del hash de contraseña se interpreta como retraso de base de datos. **Debe marcarse como falso positivo en ZAP.**

## Archivos modificados / añadidos

- `core/middleware.py`: nuevo `SecurityHeadersMiddleware` (CSP, Server, nosniff, Referrer-Policy, Permissions-Policy, CORP).
- `core/auth_views.py`: `SafeLoginView`, `SafeSignupView` y validación de `next`.
- `config/settings.py`: middleware, WhiteNoise, cookies HttpOnly, HSTS/HTTPS para producción (`DEBUG=False`), `STATIC_ROOT`.
- `config/urls.py`: rutas de login y signup con las vistas seguras.
- `templates/account/login.html`, `templates/account/signup.html`: sin inputs ocultos que reflejen `next`.
- `templates/base.html`, `templates/socialaccount/*.html`, `templates/NOMISENA_V4_2026.html`: fuentes locales.
- `static/css/fonts.css`, `static/fonts/*.woff2`: fuentes autoalojadas (DM Sans, Merriweather, Nunito).
- `requirements.txt`: nueva dependencia `whitenoise`.
- `core/tests.py`: pruebas de cabeceras, cookie HttpOnly, no reflexión de `next`, redirecciones seguras y API de empresa.
- `core/views.py`: la subida de logo exige extensión y `Content-Type` coherentes (antes un `.html` con tipo `image/png` podía pasar) y las respuestas bajo `/media/` se sirven con CSP `sandbox` para neutralizar scripts en SVG.

## Instalación y verificación

```powershell
cd C:\Users\Mateo\Documents\nomisena\Nomisena
..\.venv\Scripts\python.exe -m pip install -r requirements.txt
..\.venv\Scripts\python.exe manage.py check
..\.venv\Scripts\python.exe manage.py test core.tests.SecurityHeadersTests core.tests.SafeNextFlowTests
..\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

Notas:

- Reiniciar el servidor de desarrollo para que tome los cambios.
- Para producción (`DJANGO_DEBUG=False`) se activan redirección HTTPS, cookies `Secure` y HSTS. Si se publica detrás de un proxy inverso, configurar `SECURE_PROXY_SSL_HEADER` si aplica.
- La CSP mantiene `'unsafe-inline'` en scripts y estilos porque la aplicación usa scripts, estilos y atributos `onclick` inline; se recomienda migrar esos scripts a archivos externos para poder eliminarlo en una siguiente fase.
