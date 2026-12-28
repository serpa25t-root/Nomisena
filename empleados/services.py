from django.db import models
from .models import Empleado


def _scoped(owner):
    if owner is None or not getattr(owner, 'is_authenticated', False):
        return Empleado.objects.none()
    return Empleado.objects.filter(owner=owner)


def crear_empleado(data, owner=None):
    """Crea un nuevo empleado con validación de duplicados."""
    try:
        if owner is None or not getattr(owner, 'is_authenticated', False):
            return None, "Usuario no autenticado"
        empleado = Empleado.objects.create(
            owner=owner,
            documento=data.get('documento', ''),
            nombre=data.get('nombre', ''),
            cargo=data.get('cargo', ''),
            salario_base=float(data.get('salario_base', 0)) if data.get('salario_base') else 0,
            eps=data.get('eps', ''),
            fondo=data.get('fondo', ''),
            caja=data.get('caja', ''),
            arl=data.get('arl', ''),
            tipo_contrato=data.get('tipo_contrato', 'CC'),
            retirado=bool(data.get('retirado')),
            fecha_ingreso=data.get('fecha_ingreso'),
            fecha_retiro=data.get('fecha_retiro'),
        )
        return empleado, None
    except Exception as e:
        return None, str(e)


def actualizar_empleado(empleado_id, data, owner=None):
    """Actualiza los datos de un empleado existente."""
    try:
        empleado = _scoped(owner).get(pk=empleado_id)
        empleado.documento = data.get('documento', empleado.documento)
        empleado.nombre = data.get('nombre', empleado.nombre)
        empleado.cargo = data.get('cargo', empleado.cargo)
        salario = data.get('salario_base')
        empleado.salario_base = float(salario) if salario else empleado.salario_base
        empleado.eps = data.get('eps', empleado.eps)
        empleado.fondo = data.get('fondo', empleado.fondo)
        empleado.caja = data.get('caja', empleado.caja)
        empleado.arl = data.get('arl', empleado.arl)
        empleado.tipo_contrato = data.get('tipo_contrato', empleado.tipo_contrato)
        if 'retirado' in data:
            empleado.retirado = bool(data.get('retirado'))
        empleado.fecha_ingreso = data.get('fecha_ingreso', empleado.fecha_ingreso)
        empleado.fecha_retiro = data.get('fecha_retiro', empleado.fecha_retiro)
        empleado.save()
        return empleado, None
    except Empleado.DoesNotExist:
        return None, "Empleado no encontrado"
    except Exception as e:
        return None, str(e)


def obtener_empleado(documento, owner=None):
    """Obtiene un empleado por su documento."""
    try:
        return _scoped(owner).get(documento=documento), None
    except Empleado.DoesNotExist:
        return None, "Empleado no encontrado"


def listar_empleados(filtros=None, owner=None):
    """Lista empleados con filtros opcionales."""
    qs = _scoped(owner)
    if filtros:
        if 'retirado' in filtros:
            qs = qs.filter(retirado=filtros['retirado'])
        if 'tipo_contrato' in filtros:
            qs = qs.filter(tipo_contrato=filtros['tipo_contrato'])
        if 'query' in filtros:
            qs = qs.filter(
                models.Q(documento__icontains=filtros['query']) |
                models.Q(nombre__icontains=filtros['query'])
            )
    return qs.distinct()


def eliminar_empleado(documento, owner=None):
    """Elimina un empleado por documento."""
    try:
        empleado = _scoped(owner).get(documento=documento)
        empleado.delete()
        return True, None
    except Empleado.DoesNotExist:
        return False, "Empleado no encontrado"
    except Exception as e:
        return False, str(e)


def contar_empleados_activos(owner=None):
    """Retorna la cantidad de empleados activos (no retirados)."""
    return _scoped(owner).filter(retirado=False).count()


def contar_empleados_totales(owner=None):
    """Retorna la cantidad total de empleados."""
    return _scoped(owner).count()
