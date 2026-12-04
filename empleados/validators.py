from django.core.exceptions import ValidationError
import re


def valida_formato_documento(value):
    """Valida el formato del documento de identidad."""
    if not value:
        raise ValidationError("El documento es obligatorio.")
    value = value.strip()
    if len(value) < 7 or len(value) > 20:
        raise ValidationError("El documento debe tener entre 7 y 20 caracteres.")
    if not re.match(r'^[a-zA-Z0-9]+$', value):
        raise ValidationError("El documento solo puede contener números y letras.")
    return value


def valida_salario_positivo(value):
    """Valida que el salario sea un número positivo."""
    try:
        val = float(value)
        if val < 0:
            raise ValidationError("El salario no puede ser negativo.")
        return val
    except (ValueError, TypeError):
        raise ValidationError("Ingrese un valor numérico válido para el salario.")


def valida_fecha_retiro_menor_ingreso(fecha_ingreso, fecha_retiro):
    """Valida que la fecha de retiro sea mayor o igual a la de ingreso."""
    if fecha_ingreso and fecha_retiro:
        if fecha_retiro < fecha_ingreso:
            raise ValidationError("La fecha de retiro no puede ser anterior a la fecha de ingreso.")