from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.views.decorators.http import require_http_methods
from core.models import Novedad
from .forms import NovedadForm


@login_required
@require_http_methods(["GET", "POST"])
def novedad_list(request):
    novedades = Novedad.objects.filter(owner=request.user)
    return render(request, 'novedades/list.html', {'novedades': novedades})


@login_required
@require_http_methods(["GET", "POST"])
def novedad_create(request):
    if request.method == 'POST':
        form = NovedadForm(request.POST, owner=request.user)
        if form.is_valid():
            novedad = form.save(commit=False)
            novedad.owner = request.user
            novedad.save()
            return redirect('novedad_list')
        return render(request, 'novedades/form.html', {'form': form}, status=400)
    form = NovedadForm(owner=request.user)
    return render(request, 'novedades/form.html', {'form': form})


@login_required
@require_http_methods(["GET", "POST"])
def novedad_update(request, tipo):
    novedad = get_object_or_404(Novedad, tipo=tipo, owner=request.user)
    if request.method == 'POST':
        form = NovedadForm(request.POST, instance=novedad, owner=request.user)
        if form.is_valid():
            form.save()
            return redirect('novedad_list')
        return render(
            request, 'novedades/form.html',
            {'novedad': novedad, 'form': form}, status=400,
        )
    form = NovedadForm(instance=novedad, owner=request.user)
    return render(request, 'novedades/form.html', {'novedad': novedad, 'form': form})


@login_required
@require_http_methods(["POST"])
def novedad_delete(request, tipo):
    novedad = get_object_or_404(Novedad, tipo=tipo, owner=request.user)
    try:
        novedad.delete()
    except Exception:
        pass
    return redirect('novedad_list')
