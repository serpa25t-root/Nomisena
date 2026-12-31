"""Utilidades ORM para modelos con documento cifrado e índice ciego."""

from django.db import models

from core.crypto import hash_documento


class EncryptedDocumentoQuerySet(models.QuerySet):
    """Traduce búsquedas exactas por ``documento`` al índice ciego y ordena
    por ``nombre`` en Python (el texto cifrado no se puede ordenar en SQL)."""

    @staticmethod
    def _rewrite_kwargs(kwargs):
        if not kwargs or 'documento_hash' in kwargs:
            return kwargs
        kw = dict(kwargs)
        for key in ('documento', 'documento__exact', 'documento__iexact'):
            if key in kw and isinstance(kw.get(key), str):
                value = kw.pop(key)
                kw['documento_hash'] = hash_documento(value)
        if 'documento__in' in kw:
            values = kw.pop('documento__in')
            kw['documento_hash__in'] = [hash_documento(v) for v in values]
        return kw

    def filter(self, *args, **kwargs):
        return super().filter(*args, **self._rewrite_kwargs(kwargs))

    def exclude(self, *args, **kwargs):
        return super().exclude(*args, **self._rewrite_kwargs(kwargs))

    def get(self, *args, **kwargs):
        return super().get(*args, **self._rewrite_kwargs(kwargs))

    def _fetch_all(self):
        super()._fetch_all()
        if not self._result_cache:
            return
        ordering = self.query.order_by or self.model._meta.ordering or ()
        nombre_asc = None
        for field in ordering:
            if field.lstrip('-').split('__')[0] == 'nombre':
                nombre_asc = not field.startswith('-')
                break
        if nombre_asc is None:
            return

        def _key(item):
            if hasattr(item, 'nombre'):
                value = getattr(item, 'nombre', '')
            elif isinstance(item, (tuple, list)):
                value = item[0] if item else ''
            else:
                value = item
            return str(value or '').casefold()

        self._result_cache.sort(key=_key, reverse=not nombre_asc)


class EncryptedDocumentoMixin:
    """Mantiene sincronizado ``documento_hash`` al guardar."""

    def save(self, *args, **kwargs):
        self.documento_hash = hash_documento(getattr(self, 'documento', ''))
        update_fields = kwargs.get('update_fields')
        if update_fields is not None:
            fields = set(update_fields)
            if 'documento' in fields:
                fields.add('documento_hash')
            kwargs['update_fields'] = list(fields)
        super().save(*args, **kwargs)
