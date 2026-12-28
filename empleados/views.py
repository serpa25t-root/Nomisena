from django.shortcuts import render, redirect
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods
from django.contrib import messages
from .forms import EmpleadoForm, EmpleadoBusquedaForm
from .models import Empleado
from .services import (
    crear_empleado, actualizar_empleado, obtener_empleado,
    eliminar_empleado, contar_empleados_activos,
    contar_empleados_totales
)


@login_required
@require_http_methods(["GET", "POST"])
def empleado_listado(request):
    """Listado de empleados con búsqueda y filtros."""
    form_busqueda = EmpleadoBusquedaForm(request.GET or None)
    empleados = Empleado.objects.filter(owner=request.user)

    if form_busqueda.is_valid():
        data_limpio = form_busqueda.cleaned_data
        if data_limpio.get('query'):
            empleados = empleados.filter(
                documento__icontains=data_limpio['query']
            ) | empleados.filter(nombre__icontains=data_limpio['query'])
        if data_limpio.get('tipo_contrato'):
            empleados = empleados.filter(tipo_contrato=data_limpio['tipo_contrato'])
        if data_limpio.get('retirado') != '':
            empleados = empleados.filter(retirado=data_limpio['retirado'] == 'True')

    total = contar_empleados_totales(request.user)
    activos = contar_empleados_activos(request.user)

    return render(request, 'empleados/listado.html', {
        'empleados': empleados.distinct(),
        'form_busqueda': form_busqueda,
        'total': total,
        'activos': activos,
        'retirados': total - activos,
    })


@login_required
@require_http_methods(["GET", "POST"])
def empleado_registro(request):
    """Vista para registrar un nuevo empleado."""
    if request.method == 'POST':
        form = EmpleadoForm(request.POST, owner=request.user)
        if form.is_valid():
            empleado, error = crear_empleado(form.cleaned_data, owner=request.user)
            if error:
                messages.error(request, f"Error al crear empleado: {error}")
            else:
                messages.success(request, f"Empleado {empleado.documento} - {empleado.nombre} registrado correctamente.")
                return redirect('empleado_listado')
    else:
        form = EmpleadoForm(owner=request.user)

    return render(request, 'empleados/registro.html', {'form': form})


@login_required
@require_http_methods(["GET", "POST"])
def empleado_editar(request, documento):
    """Vista para editar un empleado existente."""
    empleado, error = obtener_empleado(documento, owner=request.user)
    if error:
        messages.error(request, error)
        return redirect('empleado_listado')

    if request.method == 'POST':
        form = EmpleadoForm(request.POST, instance=empleado, owner=request.user)
        if form.is_valid():
            empleado, error = actualizar_empleado(empleado_id=empleado.pk, data=form.cleaned_data, owner=request.user)
            if error:
                messages.error(request, f"Error al actualizar: {error}")
            else:
                messages.success(request, "Empleado actualizado correctamente.")
                return redirect('empleado_listado')
    else:
        form = EmpleadoForm(instance=empleado, owner=request.user)

    return render(request, 'empleados/registro.html', {'form': form, 'es_edicion': True, 'empleado': empleado})


@login_required
@require_http_methods(["POST"])
def empleado_borrar(request, documento):
    """Vista para eliminar un empleado."""
    success, error = eliminar_empleado(documento, owner=request.user)
    if error:
        messages.error(request, error)
    else:
        messages.success(request, "Empleado eliminado correctamente.")
    return redirect('empleado_listado')
