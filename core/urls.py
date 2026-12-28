from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('api/empresa/apariencia/', views.api_empresa_apariencia, name='api_empresa_apariencia'),
    path('api/empresa/logo/', views.api_empresa_logo, name='api_empresa_logo'),
    path('<str:modulo_name>/', views.modulo, name='modulo'),
]