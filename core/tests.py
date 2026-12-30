from datetime import date
from decimal import Decimal
from pathlib import Path
import json
import re
import tempfile
from unittest.mock import Mock, patch

from allauth.account.forms import LoginForm, SignupForm
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError, transaction
from django.http import HttpResponse
from django.test import Client, RequestFactory, SimpleTestCase, TestCase, override_settings
from django.urls import reverse

import forms as project_forms
from core.forms import NomisenaSignupForm
from core.middleware import PerfilMiddleware, SecurityHeadersMiddleware
from core.models import (
    DetalleNominas,
    Empleado as CoreEmpleado,
    Empresa,
    Novedad,
    Perfil,
    PeriodoLiquidacion,
)
from core.signals import ensure_perfil
from core.views import _build_auth_block, _strip_template_tags, modulo

User = get_user_model()


class CoreModelsTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='ana', email='ana@example.com', password='ClaveSegura123'
        )
        self.empresa = Empresa.objects.create(nombre='Mi Empresa', nit='900123456')

    def test_empresa_valores_por_defecto(self):
        empresa = Empresa.objects.create()
        empresa.refresh_from_db()

        self.assertEqual(empresa.nombre, '')
        self.assertEqual(empresa.nit, '')
        self.assertEqual(empresa.anio, 2026)
        self.assertEqual(empresa.smlv, Decimal('1750905.00'))
        self.assertEqual(empresa.aux_transp, Decimal('249095.00'))
        self.assertEqual(empresa.uvt, Decimal('52374.00'))
        self.assertEqual(empresa.horas_semana, 42)
        self.assertEqual(empresa.horas_mes, 210)
        self.assertEqual(empresa.horas_dia, 7)
        self.assertEqual(empresa.dias_mes, 30)
        self.assertEqual(empresa.pct_salud_emp, Decimal('4.00'))
        self.assertEqual(empresa.pct_pension_emp2, Decimal('12.00'))
        self.assertEqual(empresa.pct_ces, Decimal('8.33'))
        self.assertEqual(empresa.riesgo_1, Decimal('0.522'))
        self.assertEqual(empresa.exonerada, 'SI')
        self.assertEqual(empresa.aux_tope_smlv, 2)
        self.assertEqual(empresa.ibc_tope_smlv, 25)
        self.assertEqual(empresa.integral_ibc_pct, 70)
        self.assertEqual(empresa.ret_lim_uvt, 1350)

    def test_empresa_str(self):
        self.assertEqual(str(self.empresa), 'Mi Empresa')
        self.assertEqual(str(Empresa(nombre='')), 'Empresa default')

    def test_empleado_core_valores_por_defecto_y_str(self):
        empleado = CoreEmpleado.objects.create(documento='1234567', nombre='Luis')
        empleado.refresh_from_db()

        self.assertEqual(empleado.tipo_contrato, 'CC')
        self.assertFalse(empleado.retirado)
        self.assertEqual(empleado.cargo, '')
        self.assertEqual(str(empleado), '1234567 - Luis')

    def test_perfil_rol_por_defecto_y_propiedades(self):
        perfil = Perfil.objects.get(usuario=self.user)

        self.assertEqual(perfil.rol, 'usuario')
        self.assertTrue(perfil.es_usuario_normal)
        self.assertFalse(perfil.es_admin)
        self.assertEqual(str(perfil), 'ana - usuario')
        self.assertIsNotNone(perfil.fecha_creacion)

    def test_perfil_admin(self):
        perfil = self.user.perfil
        perfil.rol = 'admin'
        perfil.save()

        self.assertTrue(perfil.es_admin)
        self.assertFalse(perfil.es_usuario_normal)
        self.assertEqual(perfil.get_rol_display(), 'Administrador')

    def test_perfil_empresa_opcional(self):
        perfil = self.user.perfil
        self.assertIsNone(perfil.empresa)

        perfil.empresa = self.empresa
        perfil.save()
        perfil.refresh_from_db()
        self.assertEqual(perfil.empresa, self.empresa)

    def test_eliminar_usuario_elimina_su_perfil(self):
        user_id = self.user.pk
        self.user.delete()
        self.assertFalse(Perfil.objects.filter(usuario_id=user_id).exists())

    def test_eliminar_empresa_elimina_perfiles_asociados(self):
        perfil = self.user.perfil
        perfil.empresa = self.empresa
        perfil.save()

        self.empresa.delete()
        self.assertFalse(Perfil.objects.filter(pk=perfil.pk).exists())

    def test_novedad_valores_por_defecto_y_str(self):
        novedad = Novedad.objects.create(tipo='Horas extra', dias_horas='2')
        novedad.refresh_from_db()

        self.assertTrue(novedad.activo)
        self.assertEqual(novedad.valor, Decimal('0.00'))
        self.assertEqual(novedad.descripcion, '')
        self.assertEqual(str(novedad), 'Horas extra - ')

        novedad.descripcion = 'Recargo nocturno'
        self.assertEqual(str(novedad), 'Horas extra - Recargo nocturno')

    def test_periodo_liquidacion_str_y_get_anio(self):
        periodo = PeriodoLiquidacion.objects.create(
            mes=3,
            anio=2026,
            fecha_desde=date(2026, 3, 1),
            fecha_hasta=date(2026, 3, 30),
        )

        self.assertEqual(str(periodo), '2026-03')
        self.assertEqual(periodo.get_anio(), 2026)
        self.assertFalse(periodo.cerrado)
        self.assertIsNone(periodo.fecha_cierre)

    def test_periodo_liquidacion_es_unico_por_mes_y_anio(self):
        PeriodoLiquidacion.objects.create(
            mes=3, anio=2026,
            fecha_desde=date(2026, 3, 1), fecha_hasta=date(2026, 3, 30),
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                PeriodoLiquidacion.objects.create(
                    mes=3, anio=2026,
                    fecha_desde=date(2026, 3, 1), fecha_hasta=date(2026, 3, 30),
                )

    def test_detalle_nomina_valores_por_defecto_y_str(self):
        empleado = CoreEmpleado.objects.create(documento='7654321', nombre='Marta')
        periodo = PeriodoLiquidacion.objects.create(
            mes=1, anio=2026,
            fecha_desde=date(2026, 1, 1), fecha_hasta=date(2026, 1, 30),
        )
        detalle = DetalleNominas.objects.create(
            empleado=empleado, periodo=periodo, fecha=date(2026, 1, 30)
        )
        detalle.refresh_from_db()

        self.assertEqual(detalle.devengados, Decimal('0.00'))
        self.assertEqual(detalle.deducciones, Decimal('0.00'))
        self.assertEqual(detalle.liquido, Decimal('0.00'))
        self.assertEqual(detalle.estado, 'borrador')
        self.assertEqual(str(detalle), '7654321 - Marta - 2026-01')

    def test_detalle_nomina_es_unico_por_empleado_y_periodo(self):
        empleado = CoreEmpleado.objects.create(documento='7654321', nombre='Marta')
        periodo = PeriodoLiquidacion.objects.create(
            mes=1, anio=2026,
            fecha_desde=date(2026, 1, 1), fecha_hasta=date(2026, 1, 30),
        )
        DetalleNominas.objects.create(
            empleado=empleado, periodo=periodo, fecha=date(2026, 1, 30)
        )
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                DetalleNominas.objects.create(
                    empleado=empleado, periodo=periodo, fecha=date(2026, 1, 30)
                )

    def test_eliminar_empleado_elimina_sus_detalles_de_nomina(self):
        empleado = CoreEmpleado.objects.create(documento='7654321', nombre='Marta')
        periodo = PeriodoLiquidacion.objects.create(
            mes=1, anio=2026,
            fecha_desde=date(2026, 1, 1), fecha_hasta=date(2026, 1, 30),
        )
        DetalleNominas.objects.create(
            empleado=empleado, periodo=periodo, fecha=date(2026, 1, 30)
        )

        empleado.delete()
        self.assertEqual(DetalleNominas.objects.count(), 0)


class AuthBlockTests(TestCase):
    def setUp(self):
        self.factory = RequestFactory()
        self.user = User.objects.create_user(
            username='operador',
            email='operador@example.com',
            password='ClaveSegura123',
            first_name='Ana',
            last_name='Pérez',
        )

    def _request(self, user):
        request = self.factory.get('/')
        request.user = user
        return request

    def test_bloque_anónimo_muestra_enlace_de_login(self):
        request = self._request(AnonymousUser())
        html = _build_auth_block(request)

        self.assertIn('No has iniciado sesión', html)
        self.assertIn(f'href="{reverse("account_login")}"', html)
        self.assertNotIn('Sesión activa', html)
        self.assertNotIn(reverse('account_logout'), html)

    def test_bloque_autenticado_muestra_nombre_rol_y_logout(self):
        request = self._request(self.user)
        html = _build_auth_block(request)

        self.assertIn('Sesión activa', html)
        self.assertIn('Ana Pérez', html)
        self.assertIn('Usuario normal', html)
        self.assertIn(reverse('account_logout'), html)
        self.assertIn('name="csrfmiddlewaretoken"', html)
        self.assertIn(f'value="{reverse("account_login")}"', html)

    def test_bloque_autenticado_escapa_el_nombre(self):
        self.user.first_name = '<script>alert(1)</script>'
        self.user.save()
        request = self._request(self.user)
        html = _build_auth_block(request)

        self.assertNotIn('<script>alert(1)</script>', html)
        self.assertIn('&lt;script&gt;alert(1)&lt;/script&gt;', html)

    def test_superusuario_sin_perfil_se_muestra_como_administrador(self):
        admin = User.objects.create_superuser(
            username='root', email='root@example.com', password='ClaveSegura123'
        )
        Perfil.objects.filter(usuario=admin).delete()
        admin = User.objects.get(pk=admin.pk)
        request = self._request(admin)
        html = _build_auth_block(request)

        self.assertIn('Administrador', html)
        self.assertIn('root', html)

    def test_usuario_normal_sin_perfil_se_muestra_como_usuario(self):
        Perfil.objects.filter(usuario=self.user).delete()
        user = User.objects.get(pk=self.user.pk)
        request = self._request(user)
        html = _build_auth_block(request)

        self.assertIn('>Usuario<', html)


class StripTemplateTagsTests(SimpleTestCase):
    def test_elimina_tags_y_comentarios_de_plantilla(self):
        contenido = (
            '<div>Hola {# comentario #}</div>\n'
            '{% if user %}Usuario{% endif %}\n\n\n\n'
            '<p>Fin</p>'
        )
        resultado = _strip_template_tags(contenido)

        self.assertNotIn('{#', resultado)
        self.assertNotIn('#}', resultado)
        self.assertNotIn('{%', resultado)
        self.assertNotIn('%}', resultado)
        self.assertIn('<div>Hola </div>', resultado)
        self.assertIn('Usuario', resultado)
        self.assertIn('<p>Fin</p>', resultado)
        self.assertNotIn('\n\n\n', resultado)

    def test_elimina_tags_multilinea(self):
        contenido = '{% load static %}\nA\n{% if x %}\nB\n{% endif %}\nC'
        resultado = _strip_template_tags(contenido)

        self.assertNotIn('{%', resultado)
        self.assertEqual(resultado.strip(), 'A\n\nB\n\nC')

    def test_contenido_sin_tags_no_cambia(self):
        contenido = '<p>Sin plantilla</p>'
        self.assertEqual(_strip_template_tags(contenido), contenido)


class HomeViewTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='operador',
            email='operador@example.com',
            password='ClaveSegura123',
            first_name='Ana',
            last_name='Pérez',
        )

    def test_home_requiere_login(self):
        response = self.client.get(reverse('home'))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))
        self.assertIn('next=/', response.url)

    def test_home_autenticado_sirve_html_e_inserta_bloque_de_sesion(self):
        self.client.force_login(self.user)
        response = self.client.get(reverse('home'))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'text/html; charset=utf-8')
        contenido = response.content.decode('utf-8')
        self.assertNotIn('<!--AUTH_BLOCK-->', contenido)
        self.assertIn('Sesión activa', contenido)
        self.assertIn('Ana Pérez', contenido)
        self.assertIn(reverse('account_logout'), contenido)

    def test_home_devuelve_404_si_no_existe_el_html(self):
        self.client.force_login(self.user)
        with tempfile.TemporaryDirectory() as tmpdir:
            with override_settings(BASE_DIR=Path(tmpdir)):
                response = self.client.get(reverse('home'))

        self.assertEqual(response.status_code, 404)


class ModuloViewTests(TestCase):
    MODULOS = [
        'inicio', 'empresa', 'personal', 'novedades', 'nomina',
        'desprendible', 'prestaciones', 'liquidacion', 'ejemplo', 'normas',
    ]

    def setUp(self):
        self.factory = RequestFactory()
        self.user = User.objects.create_user(
            username='operador',
            email='operador@example.com',
            password='ClaveSegura123',
        )

    def _request(self, user=None):
        request = self.factory.get('/inicio/')
        request.user = user or self.user
        return request

    def test_modulo_requiere_login(self):
        request = self._request(AnonymousUser())
        response = modulo(request, 'inicio')

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))
        self.assertIn('next=/inicio/', response.url)

    def test_modulos_validos_devuelven_html_sin_tags(self):
        for nombre in self.MODULOS:
            with self.subTest(modulo=nombre):
                response = modulo(self._request(), nombre)
                if nombre == 'normas':
                    self.assertEqual(response.status_code, 302)
                    self.assertEqual(response.url, '/#normas')
                else:
                    self.assertEqual(response.status_code, 200)
                    self.assertEqual(
                        response['Content-Type'], 'text/html; charset=utf-8'
                    )
                    contenido = response.content.decode('utf-8')
                    self.assertNotIn('{%', contenido)
                    self.assertNotIn('{#', contenido)

    def test_modulo_desconocido_devuelve_404(self):
        from django.http import Http404

        with self.assertRaises(Http404):
            modulo(self._request(), 'no-existe')

    def test_modulo_con_plantilla_inexistente_devuelve_404(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            with override_settings(BASE_DIR=Path(tmpdir)):
                response = modulo(self._request(), 'inicio')

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.content, b'Template file not found')

    def test_modulo_error_inesperado_devuelve_500(self):
        with patch('builtins.open', side_effect=PermissionError('denegado')):
            response = modulo(self._request(), 'inicio')

        self.assertEqual(response.status_code, 500)
        self.assertIn('Error loading template: denegado', response.content.decode())


class NomisenaSignupFormTests(TestCase):
    def test_campos_requeridos(self):
        form = NomisenaSignupForm()

        self.assertIn('first_name', form.fields)
        self.assertIn('last_name', form.fields)
        self.assertTrue(form.fields['first_name'].required)
        self.assertTrue(form.fields['last_name'].required)
        self.assertEqual(form.fields['first_name'].max_length, 150)
        self.assertEqual(form.fields['last_name'].max_length, 150)

    def test_save_guarda_nombres_sin_espacios(self):
        user = User.objects.create_user(
            username='nuevo', email='nuevo@example.com', password='ClaveSegura123'
        )
        form = NomisenaSignupForm.__new__(NomisenaSignupForm)
        form.cleaned_data = {'first_name': '  Laura  ', 'last_name': '  Gómez '}
        request = object()

        with patch.object(SignupForm, 'save', return_value=user) as mock_save:
            resultado = form.save(request)

        mock_save.assert_called_once_with(request)
        self.assertIs(resultado, user)
        user.refresh_from_db()
        self.assertEqual(user.first_name, 'Laura')
        self.assertEqual(user.last_name, 'Gómez')

    def test_save_usa_cadena_vacia_si_faltan_nombres(self):
        user = User.objects.create_user(
            username='nuevo2', email='nuevo2@example.com', password='ClaveSegura123'
        )
        form = NomisenaSignupForm.__new__(NomisenaSignupForm)
        form.cleaned_data = {}

        with patch.object(SignupForm, 'save', return_value=user):
            form.save(None)

        user.refresh_from_db()
        self.assertEqual(user.first_name, '')
        self.assertEqual(user.last_name, '')


class CustomLoginFormTests(SimpleTestCase):
    def test_clean_devuelve_los_datos_del_formulario_base(self):
        form = project_forms.CustomLoginForm.__new__(project_forms.CustomLoginForm)
        datos = {'login': 'ana@example.com', 'password': 'secreta'}

        with patch.object(LoginForm, 'clean', return_value=datos) as mock_clean:
            resultado = project_forms.CustomLoginForm.clean(form)

        mock_clean.assert_called_once_with()
        self.assertEqual(resultado, datos)


class PerfilMiddlewareTests(TestCase):
    def setUp(self):
        self.factory = RequestFactory()
        self.user = User.objects.create_user(
            username='operador',
            email='operador@example.com',
            password='ClaveSegura123',
        )
        self.get_response = Mock(return_value=HttpResponse('ok'))
        self.middleware = PerfilMiddleware(self.get_response)

    def _request(self, user):
        request = self.factory.get('/')
        request.user = user
        return request

    def test_crea_perfil_si_usuario_autenticado_no_tiene(self):
        Perfil.objects.filter(usuario=self.user).delete()
        user = User.objects.get(pk=self.user.pk)
        request = self._request(user)

        response = self.middleware(request)

        self.assertEqual(response.status_code, 200)
        self.get_response.assert_called_once_with(request)
        perfil = Perfil.objects.get(usuario=self.user)
        self.assertEqual(perfil.rol, 'usuario')

    def test_no_modifica_perfil_existente(self):
        perfil = self.user.perfil
        perfil.rol = 'admin'
        perfil.save()
        request = self._request(self.user)

        self.middleware(request)

        self.assertEqual(Perfil.objects.filter(usuario=self.user).count(), 1)
        perfil.refresh_from_db()
        self.assertEqual(perfil.rol, 'admin')

    def test_usuario_anonimo_no_crea_perfil(self):
        request = self._request(AnonymousUser())
        antes = Perfil.objects.count()

        response = self.middleware(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(Perfil.objects.count(), antes)

    def test_error_al_crear_perfil_no_bloquea_la_peticion(self):
        Perfil.objects.filter(usuario=self.user).delete()
        user = User.objects.get(pk=self.user.pk)
        request = self._request(user)

        with patch(
            'core.middleware.Perfil.objects.get_or_create',
            side_effect=Exception('error de base de datos'),
        ):
            response = self.middleware(request)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content, b'ok')
        self.get_response.assert_called_once_with(request)


class PerfilSignalTests(TestCase):
    def test_crear_usuario_crea_perfil_por_defecto(self):
        user = User.objects.create_user(
            username='signal1', email='signal1@example.com', password='ClaveSegura123'
        )

        perfil = Perfil.objects.get(usuario=user)
        self.assertEqual(perfil.rol, 'usuario')

    def test_guardar_usuario_no_sobrescribe_su_perfil(self):
        user = User.objects.create_user(
            username='signal2', email='signal2@example.com', password='ClaveSegura123'
        )
        perfil = user.perfil
        perfil.rol = 'admin'
        perfil.save()

        user.first_name = 'Cambio'
        user.save()

        self.assertEqual(Perfil.objects.filter(usuario=user).count(), 1)
        perfil.refresh_from_db()
        self.assertEqual(perfil.rol, 'admin')

    def test_instancia_nula_no_hace_nada(self):
        with patch('core.signals.Perfil.objects.get_or_create') as mock_get_or_create:
            resultado = ensure_perfil(sender=User, instance=None, created=True)

        self.assertIsNone(resultado)
        mock_get_or_create.assert_not_called()

    def test_error_en_signal_no_se_propaga(self):
        user = User.objects.create_user(
            username='signal3', email='signal3@example.com', password='ClaveSegura123'
        )
        with patch(
            'core.signals.Perfil.objects.get_or_create',
            side_effect=Exception('fallo'),
        ):
            resultado = ensure_perfil(sender=User, instance=user, created=True)

        self.assertIsNone(resultado)

    def test_created_false_tambien_asegura_perfil(self):
        user = User.objects.create_user(
            username='signal4', email='signal4@example.com', password='ClaveSegura123'
        )
        Perfil.objects.filter(usuario=user).delete()

        ensure_perfil(sender=User, instance=user, created=False)

        self.assertTrue(Perfil.objects.filter(usuario=user).exists())


class EmpresaApiSecurityTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='apiuser@example.com',
            email='apiuser@example.com',
            password='ClaveSegura123',
        )
        self.client = Client(enforce_csrf_checks=True)
        self.client.force_login(self.user)
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.media_override = override_settings(
            MEDIA_ROOT=self.tmp.name, MEDIA_URL='/media/'
        )
        self.media_override.enable()
        self.addCleanup(self.media_override.disable)

        response = self.client.get(reverse('home'))
        self.assertEqual(response.status_code, 200)
        self.html = response.content.decode('utf-8')
        match = re.search(r'window\.NOMISENA_CSRF="([^"]+)"', self.html)
        self.assertIsNotNone(match)
        self.token = match.group(1)

    def test_home_expone_token_csrf_para_js(self):
        self.assertIn('window.NOMISENA_CSRF="', self.html)
        self.assertIn('Content-Security-Policy', self.client.get(reverse('home')))

    def test_api_apariencia_requiere_csrf(self):
        payload = json.dumps({'nombre': 'Sin token', 'color_fondo': '#112233'})
        response = self.client.post(
            reverse('api_empresa_apariencia'),
            data=payload,
            content_type='application/json',
        )
        self.assertEqual(response.status_code, 403)

    def test_api_apariencia_guarda_con_token_csrf(self):
        payload = json.dumps({'nombre': 'Mi Empresa', 'color_fondo': '#112233'})
        response = self.client.post(
            reverse('api_empresa_apariencia'),
            data=payload,
            content_type='application/json',
            HTTP_X_CSRFTOKEN=self.token,
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['ok'])
        empresa = Empresa.objects.filter(owner=self.user).order_by('id').first()
        self.assertEqual(empresa.nombre, 'Mi Empresa')
        self.assertEqual(empresa.color_fondo, '#112233')

    def test_api_logo_rechaza_html_disfrazado_de_imagen(self):
        archivo = SimpleUploadedFile(
            'logo.html', b'<script>alert(1)</script>', content_type='image/png'
        )
        response = self.client.post(
            reverse('api_empresa_logo'),
            {'logo': archivo},
            HTTP_X_CSRFTOKEN=self.token,
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(response.json()['ok'])

    def test_api_logo_rechaza_extension_y_tipo_incoherentes(self):
        archivo = SimpleUploadedFile(
            'logo.svg', b'<svg></svg>', content_type='image/png'
        )
        response = self.client.post(
            reverse('api_empresa_logo'),
            {'logo': archivo},
            HTTP_X_CSRFTOKEN=self.token,
        )

        self.assertEqual(response.status_code, 400)

    def test_api_logo_acepta_png_valido(self):
        png = b'\x89PNG\r\n\x1a\n' + b'\x00' * 32
        archivo = SimpleUploadedFile('logo.png', png, content_type='image/png')
        response = self.client.post(
            reverse('api_empresa_logo'),
            {'logo': archivo},
            HTTP_X_CSRFTOKEN=self.token,
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()['ok'])
        empresa = Empresa.objects.filter(owner=self.user).order_by('id').first()
        self.assertTrue(empresa.logo)
        self.assertTrue(Path(empresa.logo.path).exists())


class CoreUrlsTests(SimpleTestCase):
    def test_reverse_home(self):
        self.assertEqual(reverse('home'), '/')

    def test_reverse_modulo(self):
        self.assertEqual(reverse('modulo', args=['inicio']), '/inicio/')

    def test_reverse_login(self):
        self.assertEqual(reverse('account_login'), '/accounts/login/')

    def test_reverse_logout(self):
        self.assertEqual(reverse('account_logout'), '/accounts/logout/')


class SecurityHeadersTests(TestCase):
    def setUp(self):
        self.factory = RequestFactory()

    def test_middleware_agrega_cabeceras_de_seguridad(self):
        middleware = SecurityHeadersMiddleware(lambda request: HttpResponse('ok'))
        response = middleware(self.factory.get('/'))

        self.assertEqual(response['Server'], 'Nomisena')
        self.assertEqual(response['X-Content-Type-Options'], 'nosniff')
        self.assertEqual(response['X-Frame-Options'], 'DENY')
        self.assertIn("default-src 'self'", response['Content-Security-Policy'])
        self.assertIn("frame-ancestors 'none'", response['Content-Security-Policy'])
        self.assertIn("object-src 'none'", response['Content-Security-Policy'])
        self.assertIn('Permissions-Policy', response)

    def test_login_no_refleja_next_en_el_html(self):
        response = self.client.get(
            reverse('account_login'), {'next': '/robots.txt/'}
        )

        self.assertEqual(response.status_code, 200)
        contenido = response.content.decode('utf-8')
        self.assertNotIn('robots.txt', contenido)
        self.assertNotIn('name="next"', contenido)
        self.assertEqual(response['Server'], 'Nomisena')
        self.assertIn('Content-Security-Policy', response)

    def test_cookie_csrf_es_httponly(self):
        response = self.client.get(reverse('account_login'))

        self.assertTrue(response.cookies['csrftoken']['httponly'])

    def test_archivos_media_se_sirven_con_csp_sandbox(self):
        middleware = SecurityHeadersMiddleware(lambda request: HttpResponse('ok'))
        response = middleware(self.factory.get('/media/logos/logo.svg'))

        self.assertIn("default-src 'none'", response['Content-Security-Policy'])
        self.assertIn('sandbox', response['Content-Security-Policy'])
        self.assertEqual(response['X-Content-Type-Options'], 'nosniff')


class SafeNextFlowTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='flujo@example.com',
            email='flujo@example.com',
            password='ClaveSegura123',
        )

    def test_login_redirige_al_next_seguro_guardado_en_sesion(self):
        response = self.client.get(
            reverse('account_login'), {'next': '/sitemap.xml/'}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.session.get('nomisena_next_url'), '/sitemap.xml/')

        response = self.client.post(
            reverse('account_login'),
            {'login': 'flujo@example.com', 'password': 'ClaveSegura123'},
        )

        self.assertEqual(response.status_code, 302)
        self.assertEqual(response.url, '/sitemap.xml/')
        self.assertNotIn('nomisena_next_url', self.client.session)

    def test_login_ignora_next_externo(self):
        response = self.client.get(
            reverse('account_login'), {'next': 'https://evil.example.com/'}
        )
        self.assertEqual(response.status_code, 200)
        self.assertNotIn('nomisena_next_url', self.client.session)

        response = self.client.post(
            reverse('account_login'),
            {'login': 'flujo@example.com', 'password': 'ClaveSegura123'},
        )

        self.assertEqual(response.status_code, 302)
        self.assertEqual(response.url, '/')

    def test_signup_no_refleja_next(self):
        response = self.client.get(
            reverse('account_signup'), {'next': '/robots.txt/'}
        )

        self.assertEqual(response.status_code, 200)
        self.assertNotIn('robots.txt', response.content.decode('utf-8'))
