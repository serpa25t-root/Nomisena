from django.shortcuts import render
from django.contrib import messages
from django.views.decorators.http import require_http_methods
from django.contrib.auth.decorators import login_required


@login_required
@require_http_methods(["GET"])
def nomina_periodos(request):
    """Vista para listar periodos de nómina."""
    from core.models import PeriodoLiquidacion
    periodos = PeriodoLiquidacion.objects.all().order_by('-anio', '-mes')
    return render(request, 'nomina/periodos.html', {'periodos': periodos})


@login_required
@require_http_methods(["GET", "POST"])
def nomina_calcular(request):
    """Vista para calcular nómina de un empleado."""
    from core.models import Empleado, PeriodoLiquidacion, DetalleNominas
    error = None
    if request.method == 'POST':
        doc = request.POST.get('documento')
        mes = request.POST.get('mes', '')
        anio = request.POST.get('anio', '')
        try:
            empleado = Empleado.objects.get(documento=doc)
            periodo, created = PeriodoLiquidacion.objects.get_or_create(
                mes=int(mes), anio=int(anio),
                defaults={'fecha_desde': f'{anio}-{mes}-01', 'fecha_hasta': f'{anio}-{mes}-30'}
            )
            # Aquí se integraría el motor NM de cálculo
            # Por ahora, registro creado con estado borrador
            DetalleNominas.objects.get_or_create(
                empleado=empleado, periodo=periodo,
                defaults={'fecha': periodo.fecha_desde, 'devengados': 0, 'deducciones': 0, 'liquido': 0, 'estado': 'borrador'}
            )
            messages.success(request, 'Cálculo iniciado para el empleado {}'.format(doc))
        except Empleado.DoesNotExist:
            error = 'Empleado no encontrado'
        except Exception as e:
            error = f'Error: {str(e)}'
    return render(request, 'nomina/calcular.html', {'error': error})