"""Pruebas de endurecimiento: cifrado, rate limit, admin, medios y entradas."""

import json

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test import TestCase, override_settings
from django.urls import NoReverseMatch, Resolver404, resolve, reverse

from core.crypto import decrypt_text, hash_documento
from core.models import Empresa
from empleados.models import Empleado as EmpleadoNomina

User = get_user_model()


class CifradoDatosTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='cifrado', email='cifrado@example.com', password='ClaveSegura123'
        )

    def test_argon2_es_el_hasher_por_defecto(self):
        self.assertTrue(settings.PASSWORD_HASHERS[0].endswith('Argon2PasswordHasher'))
        self.assertTrue(self.user.password.startswith('argon2'))

    def test_datos_nominales_se_guardan_cifrados_en_sqlite(self):
        empleado = EmpleadoNomina.objects.create(
            owner=self.user,
            documento='1020304050',
            nombre='María Fernanda López',
            cargo='Analista de nómina',
            eps='EPS Confidencial',
            fondo='Fondo Confidencial',
            caja='Caja Confidencial',
            arl='ARL Confidencial',
        )

        with connection.cursor() as cursor:
            cursor.execute(
                'SELECT documento, nombre, cargo, eps, fondo, caja, arl, documento_hash '
                'FROM empleados_empleado WHERE id = %s',
                [empleado.pk],
            )
            row = cursor.fetchone()

        for valor in row[:7]:
            self.assertTrue(valor.startswith('gAAAAA'), valor)
        self.assertNotIn('1020304050', row[0])
        self.assertNotIn('María', row[1])
        self.assertNotIn('Analista', row[2])
        self.assertEqual(row[7], hash_documento('1020304050'))

    def test_busqueda_por_documento_usa_indice_ciego(self):
        empleado = EmpleadoNomina.objects.create(
            owner=self.user, documento='1020304050', nombre='Ana'
        )
        encontrado = EmpleadoNomina.objects.get(documento='1020304050')
        self.assertEqual(encontrado.pk, empleado.pk)
        self.assertEqual(encontrado.documento, '1020304050')
        self.assertEqual(encontrado.nombre, 'Ana')

    def test_empresa_y_novedad_tambien_se_cifran(self):
        empresa = Empresa.objects.create(owner=self.user, nombre='Comercializadora X', nit='900999888')
        with connection.cursor() as cursor:
            cursor.execute(
                'SELECT nombre, nit FROM core_empresa WHERE id = %s', [empresa.pk]
            )
            nombre_db, nit_db = cursor.fetchone()
        self.assertNotIn('Comercializadora', nombre_db)
        self.assertNotIn('900999888', nit_db)
        self.assertEqual(Empresa.objects.get(pk=empresa.pk).nombre, 'Comercializadora X')

    def test_lectura_de_texto_plano_heredado_sigue_funcionando(self):
        empleado = EmpleadoNomina.objects.create(
            owner=self.user, documento='1234567', nombre='Legado'
        )
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE empleados_empleado SET nombre = %s WHERE id = %s",
                ['Nombre en claro antiguo', empleado.pk],
            )
        self.assertEqual(
            EmpleadoNomina.objects.get(pk=empleado.pk).nombre,
            'Nombre en claro antiguo',
        )
        self.assertEqual(decrypt_text('texto sin cifrar'), 'texto sin cifrar')


class RateLimitTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.user = User.objects.create_user(
            username='limite', email='limite@example.com', password='ClaveSegura123'
        )
        self.client.force_login(self.user)

    @override_settings(RATE_LIMIT_API=(2, 3600))
    def test_api_devuelve_429_al_superar_limite(self):
        url = reverse('api_empresa_apariencia')
        self.assertEqual(self.client.get(url).status_code, 200)
        self.assertEqual(self.client.get(url).status_code, 200)
        respuesta = self.client.get(url)
        self.assertEqual(respuesta.status_code, 429)
        self.assertIn('Retry-After', respuesta)
        self.assertFalse(respuesta.json()['ok'])


class SuperficieExpuestaTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='superficie', email='superficie@example.com', password='ClaveSegura123'
        )
        self.client.force_login(self.user)

    def test_admin_no_esta_instalado_ni_expuesto(self):
        self.assertNotIn('django.contrib.admin', settings.INSTALLED_APPS)
        with self.assertRaises(NoReverseMatch):
            reverse('admin:index')
        self.assertEqual(self.client.get('/admin/').status_code, 404)

    def test_media_no_se_sirve_publicamente(self):
        with self.assertRaises(Resolver404):
            resolve('/media/logos_empresa/user_1/logo.png')
        self.assertEqual(self.client.get('/media/logos_empresa/user_1/logo.png').status_code, 404)

    def test_paginas_privadas_requieren_login(self):
        self.client.logout()
        for url in ('/', '/api/empresa/apariencia/', '/empleados/', '/novedades/', '/nomina/'):
            respuesta = self.client.get(url)
            self.assertEqual(respuesta.status_code, 302, url)
            self.assertTrue(respuesta.url.startswith('/accounts/login/'), url)

    def test_home_expone_clave_de_estado_derivada_por_usuario(self):
        respuesta = self.client.get('/')
        self.assertEqual(respuesta.status_code, 200)
        html = respuesta.content.decode('utf-8')
        self.assertIn('"stateKey"', html)
        self.assertNotIn('DATA_ENCRYPTION_KEY', html)


class ValidacionEntradasApiTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='api', email='api@example.com', password='ClaveSegura123'
        )
        self.client.force_login(self.user)
        self.url_apariencia = reverse('api_empresa_apariencia')
        self.url_logo = reverse('api_empresa_logo')

    def test_apariencia_rechaza_html_y_colores_invalidos(self):
        for payload in (
            {'nombre': '<script>alert(1)</script>'},
            {'color_fondo': 'red; background:url(x)'},
            {'color_fondo': '#12345'},
        ):
            respuesta = self.client.post(
                self.url_apariencia,
                data=json.dumps(payload),
                content_type='application/json',
            )
            self.assertEqual(respuesta.status_code, 400, payload)

    def test_apariencia_acepta_datos_validos(self):
        respuesta = self.client.post(
            self.url_apariencia,
            data=json.dumps({'nombre': 'Mi Empresa', 'color_fondo': '#1A2b3C'}),
            content_type='application/json',
        )
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta.json()['nombre'], 'Mi Empresa')
        self.assertEqual(respuesta.json()['color_fondo'], '#1A2b3C')

    def test_logo_svg_rechazado(self):
        archivo = SimpleUploadedFile(
            'logo.svg',
            b'<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
            content_type='image/svg+xml',
        )
        respuesta = self.client.post(self.url_logo, {'logo': archivo})
        self.assertEqual(respuesta.status_code, 400)

    def test_metodos_no_permitidos(self):
        self.assertEqual(self.client.put(self.url_logo).status_code, 405)
        self.assertEqual(self.client.delete(self.url_apariencia).status_code, 405)

    def test_eliminar_empleado_solo_acepta_post(self):
        empleado = EmpleadoNomina.objects.create(
            owner=self.user, documento='1234567', nombre='Ana'
        )
        self.assertEqual(
            self.client.get(reverse('empleado_borrar', args=['1234567'])).status_code,
            405,
        )
        self.assertTrue(EmpleadoNomina.objects.filter(pk=empleado.pk).exists())
