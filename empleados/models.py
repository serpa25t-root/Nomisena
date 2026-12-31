from django.db import models
from django.db.models import Q
import re
from django.core.exceptions import ValidationError

from core.crypto import EncryptedTextField
from core.encrypted_models import EncryptedDocumentoMixin, EncryptedDocumentoQuerySet


def valida_documento(value):
    """Valida que el documento tenga un formato válido (mínimo 7, máximo 20 caracteres)."""
    if not value:
        raise ValidationError("El documento es obligatorio.")
    if len(value) < 7:
        raise ValidationError("El documento debe tener al menos 7 caracteres.")
    if len(value) > 20:
        raise ValidationError("El documento no puede exceder 20 caracteres.")
    # Verificar que solo contiene números y letras
    if not re.match(r'^[a-zA-Z0-9]+$', value):
        raise ValidationError("El documento solo puede contener números y letras.")


class Empleado(EncryptedDocumentoMixin, models.Model):
    """Modelo que representa un trabajador de la empresa.

    Los datos nominales (documento, nombre, cargo, EPS, fondo, caja y ARL)
    se almacenan cifrados en la base de datos.
    """
    TIPO_CONTRATO_CHOICES = [
        ('CC', 'CC - Contrato de Trabajo'),
        ('AP', 'AP - Aprendiz'),
        ('OT', 'OT - Otro'),
    ]

    owner = models.ForeignKey('auth.User', on_delete=models.CASCADE, related_name='empleados', null=True, blank=True, verbose_name='Propietario')
    documento = EncryptedTextField(
        'Documento',
        max_length=20,
        validators=[valida_documento],
        help_text="Número de documento de identidad (7-20 caracteres, solo números y letras)"
    )
    documento_hash = models.CharField('Documento (índice)', max_length=64, editable=False, default='', db_index=True)
    nombre = EncryptedTextField('Nombres', max_length=200)
    cargo = EncryptedTextField('Cargo', max_length=100, blank=True)
    salario_base = models.DecimalField('Salario Base', max_digits=15, decimal_places=2, default=0)
    eps = EncryptedTextField('EPS', max_length=100, blank=True)
    fondo = EncryptedTextField('Fondo Pensión', max_length=100, blank=True)
    caja = EncryptedTextField('Caja de Compensación', max_length=100, blank=True)
    arl = EncryptedTextField('ARL', max_length=100, blank=True)
    tipo_contrato = models.CharField('Tipo Contrato', max_length=2, choices=TIPO_CONTRATO_CHOICES, default='CC')
    retirado = models.BooleanField('Retirado', default=False)
    fecha_ingreso = models.DateField('Fecha Ingreso', null=True, blank=True)
    fecha_retiro = models.DateField('Fecha Retiro', null=True, blank=True)

    objects = EncryptedDocumentoQuerySet.as_manager()

    class Meta:
        verbose_name = 'Empleado'
        verbose_name_plural = 'Empleados'
        ordering = ['nombre']
        constraints = [
            models.UniqueConstraint(fields=['owner', 'documento_hash'], name='empleados_owner_documento_uniq'),
            models.UniqueConstraint(
                fields=['documento_hash'],
                condition=Q(owner__isnull=True),
                name='empleados_documento_sin_owner_uniq',
            ),
        ]

    def __str__(self):
        return f'{self.documento} - {self.nombre}'

    @property
    def es_activo(self):
        return not self.retirado

    def get_edad_aproximada(self):
        """Retorna la edad aproximada basándose en la fecha de ingreso."""
        if self.fecha_ingreso:
            from datetime import date
            hoy = date.today()
            return hoy.year - self.fecha_ingreso.year - ((hoy.month, hoy.day) < (self.fecha_ingreso.month, self.fecha_ingreso.day))
        return None
