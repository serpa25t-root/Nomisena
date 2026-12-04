class PerfilMiddleware:
    """
    Middleware que asegura que todo usuario autenticado tenga un Perfil
    con rol 'usuario' por defecto.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        # Si el usuario está autenticado y no tiene perfil, créalo
        if request.user.is_authenticated:
            from django.contrib.auth import get_user_model
            from core.models import Perfil
            User = get_user_model()
            try:
                perfil, creado = Perfil.objects.get_or_create(
                    usuario=request.user,
                    defaults={'rol': 'usuario'}
                )
                if creado:
                    # Podríamos agregar mensajes aquí
                    pass
            except Exception:
                pass
        return response
