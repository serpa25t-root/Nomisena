from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.http import HttpResponse
from django.test import TestCase
from django.urls import reverse

from core.models import Novedad

User = get_user_model()


class NovedadesTestBase(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='operador',
            email='operador@example.com',
            password='ClaveSegura123',
        )
        self.client.force_login(self.user)

        patcher = patch('novedades.views.render', return_value=HttpResponse('ok'))
        self.mock_render = patcher.start()
        self.addCleanup(patcher.stop)

    def _render_args(self):
        return self.mock_render.call_args.args


class NovedadListTests(NovedadesTestBase):
    def test_url(self):
        self.assertEqual(reverse('novedad_list'), '/novedades/')

    def test_requiere_login(self):
        self.client.logout()
        response = self.client.get(reverse('novedad_list'))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))
        self.mock_render.assert_not_called()

    def test_lista_todas_las_novedades(self):
        n1 = Novedad.objects.create(owner=self.user, tipo='HORA_EXTRA', dias_horas='2')
        n2 = Novedad.objects.create(owner=self.user, tipo='BONO', dias_horas='1', valor=50000)

        response = self.client.get(reverse('novedad_list'))

        self.assertEqual(response.status_code, 200)
        _, template, context = self._render_args()
        self.assertEqual(template, 'novedades/list.html')
        self.assertCountEqual(list(context['novedades']), [n1, n2])

    def test_lista_vacia(self):
        response = self.client.get(reverse('novedad_list'))

        self.assertEqual(response.status_code, 200)
        _, template, context = self._render_args()
        self.assertEqual(template, 'novedades/list.html')
        self.assertEqual(list(context['novedades']), [])

    def test_acepta_post(self):
        response = self.client.post(reverse('novedad_list'))

        self.assertEqual(response.status_code, 200)
        _, template, context = self._render_args()
        self.assertEqual(template, 'novedades/list.html')
        self.assertEqual(list(context['novedades']), [])


class NovedadCreateTests(NovedadesTestBase):
    def test_url(self):
        self.assertEqual(reverse('novedad_create'), '/novedades/nuevo/')

    def test_requiere_login(self):
        self.client.logout()

        response = self.client.get(reverse('novedad_create'))
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))

        response = self.client.post(
            reverse('novedad_create'),
            {'tipo': 'HORA_EXTRA', 'dias_horas': '2', 'valor': '1000'},
        )
        self.assertEqual(response.status_code, 302)
        self.assertEqual(Novedad.objects.count(), 0)
        self.mock_render.assert_not_called()

    def test_get_muestra_formulario(self):
        response = self.client.get(reverse('novedad_create'))

        self.assertEqual(response.status_code, 200)
        request, template, context = self._render_args()
        self.assertEqual(template, 'novedades/form.html')

    def test_post_valido_crea_novedad(self):
        response = self.client.post(
            reverse('novedad_create'),
            {
                'tipo': 'HORA_EXTRA',
                'descripcion': 'Recargo nocturno',
                'activo': 'on',
                'dias_horas': '3',
                'valor': '150000.50',
            },
        )

        self.assertRedirects(
            response, reverse('novedad_list'), fetch_redirect_response=False
        )
        novedad = Novedad.objects.get()
        self.assertEqual(novedad.tipo, 'HORA_EXTRA')
        self.assertEqual(novedad.descripcion, 'Recargo nocturno')
        self.assertTrue(novedad.activo)
        self.assertEqual(novedad.dias_horas, '3')
        self.assertEqual(novedad.valor, Decimal('150000.50'))

    def test_post_sin_activo_crea_novedad_inactiva(self):
        response = self.client.post(
            reverse('novedad_create'),
            {'tipo': 'BONO', 'dias_horas': '1', 'valor': '50000'},
        )

        self.assertEqual(response.status_code, 302)
        novedad = Novedad.objects.get()
        self.assertFalse(novedad.activo)
        self.assertEqual(novedad.descripcion, '')

    def test_post_con_campos_opcionales_vacios(self):
        response = self.client.post(
            reverse('novedad_create'),
            {'tipo': 'DESCUENTO', 'dias_horas': '', 'valor': ''},
        )

        self.assertEqual(response.status_code, 302)
        novedad = Novedad.objects.get()
        self.assertEqual(novedad.tipo, 'DESCUENTO')
        self.assertEqual(novedad.descripcion, '')
        self.assertEqual(novedad.dias_horas, '')
        self.assertEqual(novedad.valor, Decimal('0.00'))
        self.assertFalse(novedad.activo)

    def test_post_sin_tipo_falla(self):
        response = self.client.post(
            reverse('novedad_create'),
            {'dias_horas': '1', 'valor': '1000'},
        )

        self.assertEqual(Novedad.objects.count(), 0)
        _, template, context = self._render_args()
        self.assertEqual(template, 'novedades/form.html')
        self.assertIn('tipo', context['form'].errors)
        self.assertEqual(self.mock_render.call_args.kwargs.get('status'), 400)


class NovedadUpdateTests(NovedadesTestBase):
    def setUp(self):
        super().setUp()
        self.novedad = Novedad.objects.create(
            owner=self.user,
            tipo='HORA_EXTRA',
            descripcion='Descripción original',
            dias_horas='2',
            valor=Decimal('1000.00'),
            activo=True,
        )
        self.url = reverse('novedad_update', args=['HORA_EXTRA'])

    def test_url(self):
        self.assertEqual(self.url, '/novedades/HORA_EXTRA/')

    def test_requiere_login(self):
        self.client.logout()

        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))

        response = self.client.post(self.url, {'descripcion': 'No debe guardarse'})
        self.assertEqual(response.status_code, 302)
        self.novedad.refresh_from_db()
        self.assertEqual(self.novedad.descripcion, 'Descripción original')
        self.mock_render.assert_not_called()

    def test_get_muestra_formulario_con_novedad(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        _, template, context = self._render_args()
        self.assertEqual(template, 'novedades/form.html')
        self.assertEqual(context['novedad'], self.novedad)

    def test_get_novedad_inexistente_devuelve_404(self):
        response = self.client.get(reverse('novedad_update', args=['NO_EXISTE']))

        self.assertEqual(response.status_code, 404)
        self.mock_render.assert_not_called()

    def test_post_actualiza_todos_los_campos(self):
        response = self.client.post(
            self.url,
            {
                'descripcion': 'Nueva descripción',
                'activo': 'on',
                'dias_horas': '5',
                'valor': '250000.75',
            },
        )

        self.assertRedirects(
            response, reverse('novedad_list'), fetch_redirect_response=False
        )
        self.novedad.refresh_from_db()
        self.assertEqual(self.novedad.tipo, 'HORA_EXTRA')
        self.assertEqual(self.novedad.descripcion, 'Nueva descripción')
        self.assertTrue(self.novedad.activo)
        self.assertEqual(self.novedad.dias_horas, '5')
        self.assertEqual(self.novedad.valor, Decimal('250000.75'))

    def test_post_sin_activo_desactiva_la_novedad(self):
        response = self.client.post(
            self.url,
            {
                'descripcion': 'Sigue igual',
                'dias_horas': '2',
                'valor': '1000',
            },
        )

        self.assertEqual(response.status_code, 302)
        self.novedad.refresh_from_db()
        self.assertFalse(self.novedad.activo)
        self.assertEqual(self.novedad.descripcion, 'Sigue igual')

    def test_post_sin_campos_conserva_valores_actuales(self):
        response = self.client.post(self.url, {'activo': 'on'})

        self.assertEqual(response.status_code, 302)
        self.novedad.refresh_from_db()
        self.assertEqual(self.novedad.descripcion, 'Descripción original')
        self.assertEqual(self.novedad.dias_horas, '2')
        self.assertEqual(self.novedad.valor, Decimal('1000.00'))
        self.assertTrue(self.novedad.activo)

    def test_post_valor_vacio_conserva_valor_actual(self):
        response = self.client.post(self.url, {'activo': 'on', 'valor': ''})

        self.assertEqual(response.status_code, 302)
        self.novedad.refresh_from_db()
        self.assertEqual(self.novedad.valor, Decimal('1000.00'))

    def test_post_no_cambia_el_tipo(self):
        self.client.post(
            self.url,
            {
                'tipo': 'OTRO_TIPO',
                'descripcion': 'Nueva',
                'activo': 'on',
                'dias_horas': '2',
                'valor': '1000',
            },
        )

        self.novedad.refresh_from_db()
        self.assertEqual(self.novedad.tipo, 'HORA_EXTRA')

    def test_post_novedad_inexistente_devuelve_404(self):
        response = self.client.post(
            reverse('novedad_update', args=['NO_EXISTE']), {'activo': 'on'}
        )

        self.assertEqual(response.status_code, 404)


class NovedadDeleteTests(NovedadesTestBase):
    def setUp(self):
        super().setUp()
        self.novedad = Novedad.objects.create(
            owner=self.user,
            tipo='HORA_EXTRA', dias_horas='2', activo=True
        )
        self.url = reverse('novedad_delete', args=['HORA_EXTRA'])

    def test_url(self):
        self.assertEqual(self.url, '/novedades/HORA_EXTRA/borrar/')

    def test_requiere_login(self):
        self.client.logout()
        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))
        self.assertTrue(Novedad.objects.filter(pk=self.novedad.pk).exists())

    def test_get_no_permitido(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 405)
        self.assertTrue(Novedad.objects.filter(pk=self.novedad.pk).exists())

    def test_post_elimina_novedad(self):
        response = self.client.post(self.url)

        self.assertRedirects(
            response, reverse('novedad_list'), fetch_redirect_response=False
        )
        self.assertFalse(Novedad.objects.filter(pk=self.novedad.pk).exists())

    def test_post_novedad_inexistente_devuelve_404(self):
        response = self.client.post(reverse('novedad_delete', args=['NO_EXISTE']))

        self.assertEqual(response.status_code, 404)

    def test_error_al_eliminar_redirige_al_listado(self):
        with patch.object(Novedad, 'delete', side_effect=Exception('fallo')):
            response = self.client.post(self.url)

        self.assertRedirects(
            response, reverse('novedad_list'), fetch_redirect_response=False
        )
        self.assertTrue(Novedad.objects.filter(pk=self.novedad.pk).exists())


class NovedadUrlsTests(NovedadesTestBase):
    def test_reverse_urls(self):
        self.assertEqual(reverse('novedad_list'), '/novedades/')
        self.assertEqual(reverse('novedad_create'), '/novedades/nuevo/')
        self.assertEqual(
            reverse('novedad_update', args=['HORA_EXTRA']),
            '/novedades/HORA_EXTRA/',
        )
        self.assertEqual(
            reverse('novedad_delete', args=['HORA_EXTRA']),
            '/novedades/HORA_EXTRA/borrar/',
        )

    def test_la_ruta_borrar_tiene_prioridad_sobre_la_de_edicion(self):
        Novedad.objects.create(owner=self.user, tipo='HORA_EXTRA', dias_horas='2')

        response = self.client.post(
            reverse('novedad_delete', args=['HORA_EXTRA'])
        )

        self.assertEqual(response.status_code, 302)
        self.assertEqual(Novedad.objects.count(), 0)
