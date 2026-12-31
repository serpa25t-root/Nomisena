from datetime import date
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.contrib.messages import get_messages
from django.http import HttpResponse
from django.test import TestCase
from django.urls import reverse

from core.models import DetalleNominas, Empleado, PeriodoLiquidacion

User = get_user_model()


class NominaTestBase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='operador',
            email='operador@example.com',
            password='ClaveSegura123',
        )
        self.client.force_login(self.user)

        patcher = patch('nomina.views.render', return_value=HttpResponse('ok'))
        self.mock_render = patcher.start()
        self.addCleanup(patcher.stop)

        self.empleado = Empleado.objects.create(
            owner=self.user, documento='1234567', nombre='Ana Torres',
            salario_base=2500000,
        )

    def _render_args(self):
        return self.mock_render.call_args.args

    def _mensajes(self, request):
        return [str(m) for m in get_messages(request)]


class NominaPeriodosTests(NominaTestBase):
    def test_url(self):
        self.assertEqual(reverse('nomina_periodos'), '/nomina/')

    def test_requiere_login(self):
        self.client.logout()
        response = self.client.get(reverse('nomina_periodos'))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))
        self.mock_render.assert_not_called()

    def test_lista_periodos_ordenados_por_anio_y_mes_descendente(self):
        p1 = PeriodoLiquidacion.objects.create(
            owner=self.user, mes=12, anio=2025,
            fecha_desde=date(2025, 12, 1), fecha_hasta=date(2025, 12, 30),
        )
        p2 = PeriodoLiquidacion.objects.create(
            owner=self.user, mes=2, anio=2026,
            fecha_desde=date(2026, 2, 1), fecha_hasta=date(2026, 2, 28),
        )
        p3 = PeriodoLiquidacion.objects.create(
            owner=self.user, mes=1, anio=2026,
            fecha_desde=date(2026, 1, 1), fecha_hasta=date(2026, 1, 30),
        )

        response = self.client.get(reverse('nomina_periodos'))

        self.assertEqual(response.status_code, 200)
        request, template, context = self._render_args()
        self.assertEqual(template, 'nomina/periodos.html')
        self.assertEqual(list(context['periodos']), [p2, p3, p1])

    def test_lista_vacia(self):
        response = self.client.get(reverse('nomina_periodos'))

        self.assertEqual(response.status_code, 200)
        _, template, context = self._render_args()
        self.assertEqual(template, 'nomina/periodos.html')
        self.assertEqual(list(context['periodos']), [])

    def test_no_acepta_post(self):
        response = self.client.post(reverse('nomina_periodos'))

        self.assertEqual(response.status_code, 405)
        self.mock_render.assert_not_called()


class NominaCalcularTests(NominaTestBase):
    def test_url(self):
        self.assertEqual(reverse('nomina_calcular'), '/nomina/calcular/')

    def test_requiere_login(self):
        self.client.logout()

        response = self.client.get(reverse('nomina_calcular'))
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))

        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': '3', 'anio': '2026'},
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)
        self.assertEqual(DetalleNominas.objects.count(), 0)
        self.mock_render.assert_not_called()

    def test_get_muestra_formulario_sin_error(self):
        response = self.client.get(reverse('nomina_calcular'))

        self.assertEqual(response.status_code, 200)
        _, template, context = self._render_args()
        self.assertEqual(template, 'nomina/calcular.html')
        self.assertIsNone(context['error'])
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)
        self.assertEqual(DetalleNominas.objects.count(), 0)

    def test_no_acepta_put(self):
        response = self.client.put(reverse('nomina_calcular'))

        self.assertEqual(response.status_code, 405)
        self.mock_render.assert_not_called()

    def test_post_valido_crea_periodo_y_detalle(self):
        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': '3', 'anio': '2026'},
        )

        self.assertEqual(response.status_code, 200)
        request, template, context = self._render_args()
        self.assertEqual(template, 'nomina/calcular.html')
        self.assertIsNone(context['error'])

        periodo = PeriodoLiquidacion.objects.get()
        self.assertEqual(periodo.mes, 3)
        self.assertEqual(periodo.anio, 2026)
        self.assertEqual(periodo.fecha_desde, date(2026, 3, 1))
        self.assertEqual(periodo.fecha_hasta, date(2026, 3, 30))
        self.assertFalse(periodo.cerrado)

        detalle = DetalleNominas.objects.get()
        self.assertEqual(detalle.empleado, self.empleado)
        self.assertEqual(detalle.periodo, periodo)
        self.assertEqual(detalle.fecha, periodo.fecha_desde)
        self.assertEqual(detalle.devengados, Decimal('0.00'))
        self.assertEqual(detalle.deducciones, Decimal('0.00'))
        self.assertEqual(detalle.liquido, Decimal('0.00'))
        self.assertEqual(detalle.estado, 'borrador')
        self.assertIn(
            'Cálculo iniciado para el empleado 1234567', self._mensajes(request)
        )

    def test_post_reutiliza_periodo_existente(self):
        periodo = PeriodoLiquidacion.objects.create(
            owner=self.user, mes=3, anio=2026,
            fecha_desde=date(2026, 3, 1), fecha_hasta=date(2026, 3, 15),
        )

        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': '3', 'anio': '2026'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(PeriodoLiquidacion.objects.count(), 1)
        periodo.refresh_from_db()
        self.assertEqual(periodo.fecha_hasta, date(2026, 3, 15))
        detalle = DetalleNominas.objects.get()
        self.assertEqual(detalle.periodo, periodo)
        self.assertEqual(detalle.fecha, date(2026, 3, 1))

    def test_post_no_duplica_detalle_existente(self):
        self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': '3', 'anio': '2026'},
        )
        detalle = DetalleNominas.objects.get()
        detalle.devengados = Decimal('1000000.00')
        detalle.save()

        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': '3', 'anio': '2026'},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(DetalleNominas.objects.count(), 1)
        detalle.refresh_from_db()
        self.assertEqual(detalle.devengados, Decimal('1000000.00'))

    def test_post_empleado_no_encontrado(self):
        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '0000000', 'mes': '3', 'anio': '2026'},
        )

        self.assertEqual(response.status_code, 200)
        request, template, context = self._render_args()
        self.assertEqual(template, 'nomina/calcular.html')
        self.assertEqual(context['error'], 'Empleado no encontrado')
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)
        self.assertEqual(DetalleNominas.objects.count(), 0)
        self.assertEqual(self._mensajes(request), [])

    def test_post_mes_invalido(self):
        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': 'abc', 'anio': '2026'},
        )

        self.assertEqual(response.status_code, 200)
        request, _, context = self._render_args()
        self.assertTrue(context['error'].startswith('Error: '))
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)
        self.assertEqual(DetalleNominas.objects.count(), 0)
        self.assertEqual(self._mensajes(request), [])

    def test_post_anio_invalido(self):
        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': '3', 'anio': 'xyz'},
        )

        self.assertEqual(response.status_code, 200)
        _, _, context = self._render_args()
        self.assertTrue(context['error'].startswith('Error: '))
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)

    def test_post_sin_datos(self):
        response = self.client.post(reverse('nomina_calcular'), {})

        self.assertEqual(response.status_code, 200)
        _, _, context = self._render_args()
        self.assertEqual(context['error'], 'Empleado no encontrado')
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)

    def test_post_sin_mes(self):
        response = self.client.post(
            reverse('nomina_calcular'), {'documento': '1234567', 'anio': '2026'}
        )

        self.assertEqual(response.status_code, 200)
        _, _, context = self._render_args()
        self.assertTrue(context['error'].startswith('Error: '))
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)

    def test_post_sin_anio(self):
        response = self.client.post(
            reverse('nomina_calcular'), {'documento': '1234567', 'mes': '3'}
        )

        self.assertEqual(response.status_code, 200)
        _, _, context = self._render_args()
        self.assertTrue(context['error'].startswith('Error: '))
        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)

    def test_post_con_mes_y_anio_con_ceros_iniciales(self):
        response = self.client.post(
            reverse('nomina_calcular'),
            {'documento': '1234567', 'mes': '01', 'anio': '2026'},
        )

        self.assertEqual(response.status_code, 200)
        periodo = PeriodoLiquidacion.objects.get()
        self.assertEqual(periodo.mes, 1)
        self.assertEqual(periodo.anio, 2026)
        self.assertEqual(periodo.fecha_desde, date(2026, 1, 1))
        self.assertEqual(periodo.fecha_hasta, date(2026, 1, 30))

    def test_get_no_crea_registros(self):
        self.client.get(reverse('nomina_calcular'))

        self.assertEqual(PeriodoLiquidacion.objects.count(), 0)
        self.assertEqual(DetalleNominas.objects.count(), 0)
