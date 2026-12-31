"""URL configuration for config project."""

from django.urls import path, include

from core.auth_views import SafeLoginView, SafeSignupView

urlpatterns = [
    path('accounts/login/', SafeLoginView.as_view(), name='account_login'),
    path('accounts/signup/', SafeSignupView.as_view(), name='account_signup'),
    path('accounts/', include('allauth.urls')),
    path('empleados/', include('empleados.urls')),
    path('novedades/', include('novedades.urls')),
    path('nomina/', include('nomina.urls')),
    path('', include('core.urls')),
]
