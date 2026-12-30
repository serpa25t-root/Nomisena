"""Vistas de autenticación con manejo seguro del parámetro `next`.

El parámetro `next` se valida en servidor y se guarda en la sesión en lugar de
devolverse tal cual en atributos HTML (hidden inputs / enlaces), evitando
reflexión de contenido controlable por el usuario y open redirects.
"""

from django.contrib.auth import REDIRECT_FIELD_NAME
from django.urls import reverse
from django.utils.http import url_has_allowed_host_and_scheme
from allauth.account.views import LoginView, SignupView

NEXT_SESSION_KEY = "nomisena_next_url"


def _get_safe_next(request, url):
    if not url:
        return None
    url = url.strip()
    if url_has_allowed_host_and_scheme(
        url,
        allowed_hosts={request.get_host()},
        require_https=request.is_secure(),
    ):
        return url
    return None


class SafeNextMixin:
    redirect_field_name = REDIRECT_FIELD_NAME

    def dispatch(self, request, *args, **kwargs):
        if request.method == "GET":
            raw_next = request.GET.get(self.redirect_field_name)
            if raw_next is not None:
                safe_next = _get_safe_next(request, raw_next)
                if safe_next:
                    request.session[NEXT_SESSION_KEY] = safe_next
                else:
                    request.session.pop(NEXT_SESSION_KEY, None)
        return super().dispatch(request, *args, **kwargs)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        # Nunca reflejar el valor de `next` en el HTML.
        context["redirect_field_value"] = ""
        context["redirect_field"] = ""
        context["signup_url"] = reverse("account_signup")
        context["login_url"] = reverse("account_login")
        return context

    def get_next_url(self):
        stored = self.request.session.pop(NEXT_SESSION_KEY, None)
        safe_next = _get_safe_next(self.request, stored)
        if safe_next:
            return safe_next
        return super().get_next_url()


class SafeLoginView(SafeNextMixin, LoginView):
    pass


class SafeSignupView(SafeNextMixin, SignupView):
    pass
