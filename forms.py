from allauth.account.forms import LoginForm


class CustomLoginForm(LoginForm):
    """Formulario de login personalizado con mensajes profesionales."""
    
    def clean(self):
        cleaned_data = super().clean()
        return cleaned_data
