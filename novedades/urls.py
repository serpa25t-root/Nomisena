from django.urls import path
from . import views

urlpatterns = [
    path('', views.novedad_list, name='novedad_list'),
    path('nuevo/', views.novedad_create, name='novedad_create'),
    path('<str:tipo>/', views.novedad_update, name='novedad_update'),
    path('<str:tipo>/borrar/', views.novedad_delete, name='novedad_delete'),
]