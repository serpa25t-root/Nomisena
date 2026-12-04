from django.urls import path
from . import views

urlpatterns = [
    path('', views.nomina_periodos, name='nomina_periodos'),
    path('calcular/', views.nomina_calcular, name='nomina_calcular'),
]