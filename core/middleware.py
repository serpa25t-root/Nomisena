from core.models import Perfil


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
