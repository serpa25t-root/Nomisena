import calendar
import logging

from django.shortcuts import render
from django.contrib import messages
from django.views.decorators.http import require_http_methods
from django.contrib.auth.decorators import login_required

from core.sanitize import limpiar_entero, limpiar_texto
from django.core.exceptions import ValidationError

logger = logging.getLogger(__name__)


@login_required
@require_http_methods(["GET"])
def nomina_periodos(request):
    """Vista para listar periodos de nómina."""
    from core.models import PeriodoLiquidacion
    periodos = PeriodoLiquidacion.objects.filter(owner=request.user).order_by('-anio', '-mes')
    return render(request, 'nomina/periodos.html', {'periodos': periodos})


@login_required
@require_http_methods(["GET", "POST"])
def nomina_calcular(request):
    """Vista para calcular nómina de un empleado."""
    from core.models import Empleado, PeriodoLiquidacion, DetalleNominas
    error = None
    if request.method == 'POST':
        try:
            doc = limpiar_texto(
                request.POST.get('documento'), max_length=20,
                campo='Documento', permitir_vacio=False,
            )
        except ValidationError:
            doc = ''
        if not doc:
            error = 'Empleado no encontrado'
        else:
            try:
                mes = limpiar_entero(request.POST.get('mes'), 1, 12, 'Mes')
                anio = limpiar_entero(request.POST.get('anio'), 2000, 2100, 'Año')
            except ValidationError as exc:
                error = f'Error: {exc.messages[0]}'
            else:
                try:
                    empleado = Empleado.objects.get(documento=doc, owner=request.user)
                    ultimo_dia = min(30, calendar.monthrange(anio, mes)[1])
                    periodo, _ = PeriodoLiquidacion.objects.get_or_create(
                        owner=request.user,
                        mes=mes, anio=anio,
                        defaults={
                            'fecha_desde': f'{anio}-{mes:02d}-01',
                            'fecha_hasta': f'{anio}-{mes:02d}-{ultimo_dia:02d}',
                        },
                    )
                    DetalleNominas.objects.get_or_create(
                        empleado=empleado, periodo=periodo,
                        defaults={
                            'fecha': periodo.fecha_desde,
                            'devengados': 0, 'deducciones': 0,
                            'liquido': 0, 'estado': 'borrador',
                        },
                    )
                    messages.success(request, f'Cálculo iniciado para el empleado {doc}')
                except Empleado.DoesNotExist:
                    error = 'Empleado no encontrado'
                except Exception:
                    logger.exception("Error calculando nómina")
                    error = 'Error: no se pudo procesar la solicitud.'
    return render(request, 'nomina/calcular.html', {'error': error})
