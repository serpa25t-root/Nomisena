import os
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.conf import settings
from django.test import SimpleTestCase

from config.settings import _load_dotenv


class LoadDotenvTests(SimpleTestCase):
    def _archivo(self, contenido):
        tmpdir = tempfile.TemporaryDirectory()
        self.addCleanup(tmpdir.cleanup)
        path = Path(tmpdir.name) / '.env'
        path.write_text(contenido, encoding='utf-8')
        return path

    def test_archivo_inexistente_no_hace_nada(self):
        with tempfile.TemporaryDirectory() as tmpdir:
            path = Path(tmpdir) / 'no-existe.env'
            with patch.dict(os.environ, {}, clear=True):
                _load_dotenv(path)
                self.assertEqual(dict(os.environ), {})

    def test_carga_variables_simples(self):
        path = self._archivo('CLAVE=valor\nOTRA=123\n')
        with patch.dict(os.environ, {}, clear=True):
            _load_dotenv(path)
            self.assertEqual(os.environ['CLAVE'], 'valor')
            self.assertEqual(os.environ['OTRA'], '123')

    def test_ignora_comentarios_lineas_vacias_y_sin_igual(self):
        contenido = (
            '# comentario\n'
            '\n'
            '   \n'
            'SIN_IGUAL\n'
            '  CLAVE  =  valor con espacios  \n'
        )
        path = self._archivo(contenido)
        with patch.dict(os.environ, {}, clear=True):
            _load_dotenv(path)
            self.assertEqual(dict(os.environ), {'CLAVE': 'valor con espacios'})

    def test_quita_comillas_simples_y_dobles(self):
        path = self._archivo(
            'DOBLE="valor doble"\n'
            "SIMPLE='valor simple'\n"
            'MIXTA="\'valor\'"\n'
        )
        with patch.dict(os.environ, {}, clear=True):
            _load_dotenv(path)
            self.assertEqual(os.environ['DOBLE'], 'valor doble')
            self.assertEqual(os.environ['SIMPLE'], 'valor simple')
            self.assertEqual(os.environ['MIXTA'], 'valor')

    def test_valor_puede_contener_igual(self):
        path = self._archivo('URL=postgres://user:pass@host/db?sslmode=require&x=1\n')
        with patch.dict(os.environ, {}, clear=True):
            _load_dotenv(path)
            self.assertEqual(
                os.environ['URL'], 'postgres://user:pass@host/db?sslmode=require&x=1'
            )

    def test_no_sobrescribe_variables_existentes(self):
        path = self._archivo('CLAVE=nuevo\nNUEVA=si\n')
        with patch.dict(os.environ, {'CLAVE': 'original'}, clear=True):
            _load_dotenv(path)
            self.assertEqual(os.environ['CLAVE'], 'original')
            self.assertEqual(os.environ['NUEVA'], 'si')

    def test_clave_vacia_se_ignora(self):
        path = self._archivo('=valor\nCLAVE=ok\n')
        with patch.dict(os.environ, {}, clear=True):
            _load_dotenv(path)
            self.assertEqual(dict(os.environ), {'CLAVE': 'ok'})


class SettingsTests(SimpleTestCase):
    def test_apps_instaladas(self):
        for app in ('core', 'empleados', 'nomina', 'novedades'):
            self.assertIn(app, settings.INSTALLED_APPS)

    def test_middleware_perfil_instalado(self):
        self.assertIn('core.middleware.PerfilMiddleware', settings.MIDDLEWARE)

    def test_configuracion_de_idioma_y_zona_horaria(self):
        self.assertEqual(settings.LANGUAGE_CODE, 'es-co')
        self.assertEqual(settings.TIME_ZONE, 'America/Bogota')
        self.assertTrue(settings.USE_I18N)
        self.assertTrue(settings.USE_TZ)

    def test_configuracion_de_autenticacion(self):
        self.assertEqual(settings.SITE_ID, 1)
        self.assertEqual(settings.LOGIN_URL, '/accounts/login/')
        self.assertEqual(settings.LOGIN_REDIRECT_URL, '/')
        self.assertEqual(
            settings.ACCOUNT_FORMS['signup'], 'core.forms.NomisenaSignupForm'
        )
        self.assertIn(
            'allauth.account.auth_backends.AuthenticationBackend',
            settings.AUTHENTICATION_BACKENDS,
        )

    def test_allowed_hosts_incluye_testserver(self):
        self.assertIn('testserver', settings.ALLOWED_HOSTS)
        self.assertIn('localhost', settings.ALLOWED_HOSTS)

    def test_base_dir(self):
        self.assertEqual(settings.BASE_DIR, Path(__file__).resolve().parent.parent)

    def test_bases_de_datos_sqlite(self):
        self.assertEqual(settings.DATABASES['default']['ENGINE'], 'django.db.backends.sqlite3')
