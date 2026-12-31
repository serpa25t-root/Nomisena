"""Cifrado de datos personales en reposo (Fernet) y búsqueda por índice ciego.

- Los campos sensibles se guardan cifrados con AES-128-CBC + HMAC-SHA256 (Fernet)
  usando ``DATA_ENCRYPTION_KEY`` del entorno.
- Para permitir búsquedas exactas por documento sin descifrar toda la tabla se
  guarda un HMAC-SHA256 determinista (índice ciego) en ``documento_hash``.
- Los datos antiguos en texto plano siguen siendo legibles durante la migración.
"""

import hashlib
import hmac

from cryptography.fernet import Fernet, InvalidToken
from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db import models


def _key_bytes():
    key = getattr(settings, 'DATA_ENCRYPTION_KEY', '') or ''
    if not key:
        raise ImproperlyConfigured(
            'Falta DATA_ENCRYPTION_KEY en el entorno. Genere una clave Fernet.'
        )
    if isinstance(key, str):
        key = key.encode('utf-8')
    return key


def _fernet():
    try:
        return Fernet(_key_bytes())
    except (ValueError, TypeError) as exc:
        raise ImproperlyConfigured(
            'DATA_ENCRYPTION_KEY no es una clave Fernet válida.'
        ) from exc


def _hash_key():
    return hashlib.sha256(_key_bytes() + b'|nomisena-blind-index-v1').digest()


def encrypt_text(value):
    """Cifra un valor de texto. Cadenas vacías o None se dejan tal cual."""
    if value is None or value == '':
        return value
    if not isinstance(value, str):
        value = str(value)
    return _fernet().encrypt(value.encode('utf-8')).decode('ascii')


def decrypt_text(value):
    """Descifra un valor. Si no es un token Fernet válido lo devuelve tal cual
    para mantener compatibilidad con datos heredados en texto plano."""
    if value is None or value == '':
        return value
    if isinstance(value, bytes):
        value = value.decode('ascii', errors='ignore')
    try:
        return _fernet().decrypt(value.encode('ascii')).decode('utf-8')
    except (InvalidToken, ValueError, TypeError, UnicodeEncodeError):
        return value


def blind_index(value):
    """HMAC-SHA256 normalizado para búsquedas exactas sobre campos cifrados."""
    if value is None:
        return ''
    normalized = ' '.join(str(value).strip().lower().split())
    return hmac.new(
        _hash_key(), normalized.encode('utf-8'), hashlib.sha256
    ).hexdigest()


class EncryptedTextField(models.TextField):
    """TextField que cifra al guardar y descifra al leer de la base de datos."""

    def get_prep_value(self, value):
        value = super().get_prep_value(value)
        if value in (None, ''):
            return value
        return encrypt_text(value)

    def from_db_value(self, value, expression, connection):
        return decrypt_text(value)

    def to_python(self, value):
        value = super().to_python(value)
        return decrypt_text(value)


def normaliza_documento_para_hash(value):
    return (str(value).strip().lower() if value is not None else '')


def hash_documento(value):
    return blind_index(normaliza_documento_para_hash(value))
