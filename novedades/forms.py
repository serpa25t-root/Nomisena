import re
from decimal import Decimal, InvalidOperation

from django import forms
from django.core.exceptions import ValidationError

from core.models import Novedad
from core.sanitize import limpiar_texto

_TIPO_RE = re.compile(r'^[A-Za-z0-9_\- ]+$')


class NovedadForm(forms.ModelForm):
    tipo = forms.CharField(max_length=50, label='Tipo')
    descripcion = forms.CharField(
        max_length=200, label='Descripción', required=False,
        widget=forms.TextInput(attrs={'class': 'inp'}),
    )
    dias_horas = forms.CharField(
        max_length=50, label='Días/Horas', required=False,
        widget=forms.TextInput(attrs={'class': 'inp'}),
    )
    valor = forms.CharField(
        max_length=20, label='Valor', required=False,
        widget=forms.TextInput(attrs={'class': 'inp'}),
    )

    class Meta:
        model = Novedad
        fields = ['tipo', 'descripcion', 'dias_horas', 'valor', 'activo']

    def __init__(self, *args, owner=None, **kwargs):
        self.owner = owner
        super().__init__(*args, **kwargs)
        if self.instance and self.instance.pk:
            # El tipo no se modifica al editar una novedad existente.
            self.fields['tipo'].disabled = True

    def clean_tipo(self):
        valor = limpiar_texto(
            self.cleaned_data.get('tipo'), max_length=50,
            campo='Tipo', permitir_vacio=False,
        )
        if not _TIPO_RE.match(valor):
            raise ValidationError('Tipo: solo se permiten letras, números, guiones y espacios.')
        if self.owner is not None and not (self.instance and self.instance.pk):
            if Novedad.objects.filter(owner=self.owner, tipo=valor).exists():
                raise ValidationError('Ya existe una novedad de este tipo.')
        return valor

    def clean_descripcion(self):
        if self.instance and self.instance.pk and 'descripcion' not in self.data:
            return self.instance.descripcion
        return limpiar_texto(
            self.cleaned_data.get('descripcion'), max_length=200, campo='Descripción'
        )

    def clean_dias_horas(self):
        if self.instance and self.instance.pk and 'dias_horas' not in self.data:
            return self.instance.dias_horas
        return limpiar_texto(
            self.cleaned_data.get('dias_horas'), max_length=50, campo='Días/Horas'
        )

    def clean_valor(self):
        raw = (self.cleaned_data.get('valor') or '').strip()
        if raw == '':
            if self.instance and self.instance.pk:
                return self.instance.valor
            return Decimal('0.00')
        try:
            valor = Decimal(raw)
        except (InvalidOperation, ValueError):
            raise ValidationError('Valor: ingrese un número válido.')
        if not valor.is_finite() or valor < 0:
            raise ValidationError('Valor: debe ser un número positivo.')
        if valor > Decimal('9999999999999.99'):
            raise ValidationError('Valor: excede el máximo permitido.')
        return valor.quantize(Decimal('0.01'))
