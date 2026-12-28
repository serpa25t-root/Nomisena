from django import forms
from django.core.exceptions import ValidationError
import re
from .models import Empleado, valida_documento


class EmpleadoForm(forms.ModelForm):
    """Formulario para registro y edición de empleados."""

    def __init__(self, *args, owner=None, **kwargs):
        self.owner = owner
        super().__init__(*args, **kwargs)

    class Meta:
        model = Empleado
        fields = [
            'documento', 'nombre', 'cargo', 'salario_base',
            'eps', 'fondo', 'caja', 'arl',
            'tipo_contrato', 'retirado', 'fecha_ingreso', 'fecha_retiro'
        ]
        widgets = {
            'documento': forms.TextInput(attrs={
                'class': 'inp',
                'maxlength': '20',
                'placeholder': 'Número de documento'
            }),
            'nombre': forms.TextInput(attrs={
                'class': 'inp',
                'placeholder': 'Nombres completos'
            }),
            'cargo': forms.TextInput(attrs={
                'class': 'inp',
                'placeholder': 'Ej. Contador General'
            }),
            'salario_base': forms.NumberInput(attrs={
                'class': 'inp',
                'step': '1000',
                'min': '0',
                'placeholder': '0'
            }),
            'eps': forms.TextInput(attrs={
                'class': 'inp',
                'placeholder': 'Ej. EPS Modelo'
            }),
            'fondo': forms.TextInput(attrs={
                'class': 'inp',
                'placeholder': 'Ej. Prima'
            }),
            'caja': forms.TextInput(attrs={
                'class': 'inp',
                'placeholder': 'Ej. Caja Compensación'
            }),
            'arl': forms.TextInput(attrs={
                'class': 'inp',
                'placeholder': 'Ej. ARL Modelo'
            }),
            'tipo_contrato': forms.Select(choices=[
                ('CC', 'CC - Contrato de Trabajo'),
                ('AP', 'AP - Aprendiz'),
                ('OT', 'OT - Otro')
            ]),
            'retirado': forms.CheckboxInput(attrs={
                'class': 'chk'
            }),
            'fecha_ingreso': forms.DateInput(attrs={
                'class': 'inp',
                'type': 'date'
            }),
            'fecha_retiro': forms.DateInput(attrs={
                'class': 'inp',
                'type': 'date'
            }),
        }

    def clean_documento(self):
        """Validación adicional del documento en el formulario."""
        documento = self.cleaned_data.get('documento')
        if documento:
            qs = Empleado.objects.filter(documento=documento)
            owner = self.owner or getattr(self.instance, 'owner', None)
            if owner is not None:
                qs = qs.filter(owner=owner)
            if self.instance and self.instance.pk:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise ValidationError("Ya existe un empleado con este número de documento.")
        return documento


class EmpleadoBusquedaForm(forms.Form):
    """Formulario para búsqueda y listado de empleados."""

    query = forms.CharField(
        label='Buscar por documento o nombre',
        required=False,
        widget=forms.TextInput(attrs={
            'class': 'inp',
            'placeholder': 'Documento o nombre...',
            'aria-label': 'Buscar empleado'
        })
    )
    tipo_contrato = forms.ChoiceField(
        label='Tipo de contrato',
        required=False,
        choices=[('', 'Todos')] + Empleado.TIPO_CONTRATO_CHOICES,
        widget=forms.Select(attrs={'class': 'inp'})
    )
    retirado = forms.ChoiceField(
        label='Estado',
        required=False,
        choices=[('', 'Todos'), ('True', 'Retirado'), ('False', 'Activo')],
        widget=forms.Select(attrs={'class': 'inp'})
    )