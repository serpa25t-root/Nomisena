from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import Perfil

User = get_user_model()


@receiver(post_save, sender=User)
def ensure_perfil(sender, instance, created, **kwargs):
    if not instance:
        return
    try:
        Perfil.objects.get_or_create(usuario=instance, defaults={'rol': 'usuario'})
    except Exception:
        # Evitar romper el flujo de signup/login social por un edge-case.
        pass
