"""Utilidades de validación/saneamiento de entradas de texto."""

import re

from django.core.exceptions import ValidationError

_CONTROL_RE = re.compile(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]')


def limpiar_texto(value, max_length=None, campo='Este campo', permitir_vacio=True):
    """Valida texto libre: rechaza etiquetas HTML y caracteres de control.

    Devuelve el texto recortado. Lanza ``ValidationError`` si es inválido.
    """
    if value is None:
        value = ''
    texto = str(value)
    if '<' in texto or '>' in texto:
        raise ValidationError(f'{campo}: no se permiten etiquetas HTML.')
    texto = _CONTROL_RE.sub('', texto).strip()
    if not texto and not permitir_vacio:
        raise ValidationError(f'{campo}: es obligatorio.')
    if max_length is not None and len(texto) > max_length:
        raise ValidationError(f'{campo}: no puede superar {max_length} caracteres.')
    return texto


def limpiar_entero(value, minimo=None, maximo=None, campo='Valor'):
    try:
        numero = int(str(value).strip())
    except (TypeError, ValueError):
        raise ValidationError(f'{campo}: debe ser un número entero válido.')
    if minimo is not None and numero < minimo:
        raise ValidationError(f'{campo}: debe ser mayor o igual a {minimo}.')
    if maximo is not None and numero > maximo:
        raise ValidationError(f'{campo}: debe ser menor o igual a {maximo}.')
    return numero
