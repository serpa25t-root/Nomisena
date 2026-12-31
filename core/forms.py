from allauth.account.forms import SignupForm
from django import forms

from core.sanitize import limpiar_texto


class NomisenaSignupForm(SignupForm):
    first_name = forms.CharField(max_length=150, label='Nombre', required=True)
    last_name = forms.CharField(max_length=150, label='Apellido', required=True)

    def clean_first_name(self):
        return limpiar_texto(
            self.cleaned_data.get('first_name'),
            max_length=150,
            campo='Nombre',
            permitir_vacio=False,
        )

    def clean_last_name(self):
        return limpiar_texto(
            self.cleaned_data.get('last_name'),
            max_length=150,
            campo='Apellido',
            permitir_vacio=False,
        )

    def save(self, request):
        user = super().save(request)
        user.first_name = self.cleaned_data.get('first_name', '').strip()
        user.last_name = self.cleaned_data.get('last_name', '').strip()
        user.save(update_fields=['first_name', 'last_name'])
        return user
