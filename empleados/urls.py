from django.urls import path
from . import views

urlpatterns = [
    path('', views.empleado_listado, name='empleado_listado'),
    path('registrar/', views.empleado_registro, name='empleado_registro'),
    path('<str:documento>/', views.empleado_editar, name='empleado_editar'),
    path('<str:documento>/borrar/', views.empleado_borrar, name='empleado_borrar'),
]