from django.conf import settings

from core.models import Perfil


class SecurityHeadersMiddleware:
    """
    Cabeceras de seguridad para todas las respuestas de la aplicación.

    - Oculta la versión del servidor (Server: Nomisena).
    - Define una Content-Security-Policy compatible con la app actual
      (scripts inline y Supabase como proveedor externo).
    - Refuerza X-Content-Type-Options, Referrer-Policy y Permissions-Policy
      también en archivos estáticos servidos por WhiteNoise.
    """

    CSP_DIRECTIVES = {
        "default-src": "'self'",
        "script-src": "'self' 'unsafe-inline' https://esm.sh",
        "style-src": "'self' 'unsafe-inline'",
        "img-src": "'self' data: blob: https://*.supabase.co",
        "font-src": "'self' data:",
        "connect-src": "'self' https://*.supabase.co wss://*.supabase.co https://esm.sh",
        "media-src": "'self' data: blob:",
        "worker-src": "'self' blob:",
        "manifest-src": "'self'",
        "object-src": "'none'",
        "base-uri": "'self'",
        "frame-ancestors": "'none'",
        "form-action": "'self' https://accounts.google.com",
    }

    def __init__(self, get_response):
        self.get_response = get_response

    def _build_csp(self):
        directives = dict(self.CSP_DIRECTIVES)
        extra = getattr(settings, "CSP_EXTRA_DIRECTIVES", "")
        if isinstance(extra, dict):
            directives.update(extra)
        elif isinstance(extra, str) and extra.strip():
            for part in extra.split(";"):
                part = part.strip()
                if not part:
                    continue
                if " " in part:
                    name, value = part.split(None, 1)
                    directives[name] = value.strip()
                else:
                    directives[part] = ""
        if not settings.DEBUG:
            directives["upgrade-insecure-requests"] = ""
        return "; ".join(
            name if not value else f"{name} {value}"
            for name, value in directives.items()
        )

    def __call__(self, request):
        response = self.get_response(request)
        headers = response.headers
        headers["Server"] = "Nomisena"
        headers.pop("X-Powered-By", None)
        headers.setdefault("X-Content-Type-Options", "nosniff")
        headers.setdefault("X-Frame-Options", "DENY")
        headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        headers.setdefault(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
        )
        headers.setdefault("Cross-Origin-Resource-Policy", "same-origin")
        headers.setdefault("X-Permitted-Cross-Domain-Policies", "none")
        media_url = getattr(settings, "MEDIA_URL", "") or ""
        if media_url and request.path.startswith(media_url):
            # Los archivos subidos (p. ej. logos SVG) nunca deben ejecutar
            # scripts ni cargar recursos si se abren directamente.
            headers["Content-Security-Policy"] = (
                "default-src 'none'; style-src 'unsafe-inline'; sandbox"
            )
        else:
            headers["Content-Security-Policy"] = self._build_csp()
        return response


class PerfilMiddleware:
    """
    Garantiza que cualquier usuario autenticado (incluido el creado por Google OAuth)
    tenga un Perfil asociado para evitar fallos en vistas/plantillas.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.user.is_authenticated:
            try:
                # Si ya existe (OneToOne reverse), no hacemos nada.
                _ = request.user.perfil
            except Exception:
                try:
                    Perfil.objects.get_or_create(
                        usuario=request.user,
                        defaults={'rol': 'usuario'}
                    )
                except Exception:
                    # No bloquear la navegación por un fallo puntual de perfil.
                    pass
        return self.get_response(request)
