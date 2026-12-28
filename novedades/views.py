from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods
from core.models import Novedad


@login_required
@require_http_methods(["GET", "POST"])
def novedad_list(request):
    novedades = Novedad.objects.filter(owner=request.user)
    return render(request, 'novedades/list.html', {'novedades': novedades})


@login_required
@require_http_methods(["GET", "POST"])
def novedad_create(request):
    if request.method == 'POST':
        tipo = request.POST.get('tipo')
        descripcion = request.POST.get('descripcion', '')
        activo = 'activo' in request.POST
        dias_horas = request.POST.get('dias_horas', '')
        valor = request.POST.get('valor') or '0'

        Novedad.objects.create(
            owner=request.user,
            tipo=tipo, descripcion=descripcion, activo=activo,
            dias_horas=dias_horas, valor=valor
        )
        return redirect('novedad_list')
    return render(request, 'novedades/form.html')


@login_required
@require_http_methods(["GET", "POST"])
def novedad_update(request, tipo):
    novedad = get_object_or_404(Novedad, tipo=tipo, owner=request.user)
    if request.method == 'POST':
        novedad.descripcion = request.POST.get('descripcion', novedad.descripcion)
        novedad.activo = 'activo' in request.POST
        novedad.dias_horas = request.POST.get('dias_horas', novedad.dias_horas)
        novedad.valor = request.POST.get('valor') or novedad.valor
        novedad.save()
        return redirect('novedad_list')
    return render(request, 'novedades/form.html', {'novedad': novedad})


@login_required
@require_http_methods(["POST"])
def novedad_delete(request, tipo):
    novedad = get_object_or_404(Novedad, tipo=tipo, owner=request.user)
    try:
        novedad.delete()
        return redirect('novedad_list')
    except Exception:
        return redirect('novedad_list')
