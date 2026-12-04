from allauth.account.forms import SignupForm
from django import forms


class NomisenaSignupForm(SignupForm):
    first_name = forms.CharField(max_length=150, label='Nombre', required=True)
    last_name = forms.CharField(max_length=150, label='Apellido', required=True)

    def save(self, request):
        user = super().save(request)
        user.first_name = self.cleaned_data.get('first_name', '').strip()
        user.last_name = self.cleaned_data.get('last_name', '').strip()
        user.save(update_fields=['first_name', 'last_name'])
        return user
