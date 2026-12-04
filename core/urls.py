from django.urls import path
from . import views

urlpatterns = [
    path('', views.home, name='home'),
    path('<str:modulo_name>/', views.modulo, name='modulo'),
]