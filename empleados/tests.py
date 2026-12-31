from datetime import date
from decimal import Decimal
from unittest.mock import patch

from django.contrib.messages import get_messages
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.test import SimpleTestCase, TestCase
from django.urls import reverse

from empleados.forms import EmpleadoBusquedaForm, EmpleadoForm
from empleados.models import Empleado, valida_documento
from empleados.services import (
    actualizar_empleado,
    contar_empleados_activos,
    contar_empleados_totales,
    crear_empleado,
    eliminar_empleado,
    listar_empleados,
    obtener_empleado,
)
from empleados.validators import (
    valida_fecha_retiro_menor_ingreso,
    valida_formato_documento,
    valida_salario_positivo,
)

def _mensajes(response):
    return [str(m) for m in get_messages(response.wsgi_request)]


class ValidaDocumentoTests(SimpleTestCase):
    def test_documento_valido_numerico(self):
        self.assertIsNone(valida_documento('1234567'))

    def test_documento_valido_alfanumerico(self):
        self.assertIsNone(valida_documento('ABC12345'))

    def test_documento_vacio(self):
        with self.assertRaisesMessage(ValidationError, 'El documento es obligatorio.'):
            valida_documento('')

    def test_documento_menor_a_siete_caracteres(self):
        with self.assertRaisesMessage(
            ValidationError, 'El documento debe tener al menos 7 caracteres.'
        ):
            valida_documento('123456')

    def test_documento_mayor_a_veinte_caracteres(self):
        with self.assertRaisesMessage(
            ValidationError, 'El documento no puede exceder 20 caracteres.'
        ):
            valida_documento('1' * 21)

    def test_documento_con_caracteres_invalidos(self):
        with self.assertRaisesMessage(
            ValidationError, 'El documento solo puede contener números y letras.'
        ):
            valida_documento('1234-567')

    def test_documento_con_espacios_es_invalido(self):
        with self.assertRaises(ValidationError):
            valida_documento('123 4567')


class EmpleadoModelTests(TestCase):
    def test_str(self):
        empleado = Empleado(documento='1234567', nombre='Ana Torres')
        self.assertEqual(str(empleado), '1234567 - Ana Torres')

    def test_valores_por_defecto(self):
        empleado = Empleado.objects.create(documento='1234567', nombre='Ana Torres')
        empleado.refresh_from_db()

        self.assertEqual(empleado.cargo, '')
        self.assertEqual(empleado.salario_base, Decimal('0.00'))
        self.assertEqual(empleado.tipo_contrato, 'CC')
        self.assertFalse(empleado.retirado)
        self.assertIsNone(empleado.fecha_ingreso)
        self.assertIsNone(empleado.fecha_retiro)

    def test_es_activo(self):
        empleado = Empleado(documento='1234567', nombre='Ana Torres')
        self.assertTrue(empleado.es_activo)

        empleado.retirado = True
        self.assertFalse(empleado.es_activo)

    def test_full_clean_valido(self):
        empleado = Empleado(documento='1234567', nombre='Ana Torres')
        empleado.full_clean()

    def test_full_clean_documento_invalido(self):
        empleado = Empleado(documento='123', nombre='Ana Torres')
        with self.assertRaises(ValidationError) as ctx:
            empleado.full_clean()
        self.assertIn('documento', ctx.exception.message_dict)

    def test_documento_es_unico(self):
        Empleado.objects.create(documento='1234567', nombre='Ana Torres')
        with self.assertRaises(IntegrityError):
            with transaction.atomic():
                Empleado.objects.create(documento='1234567', nombre='Otra Persona')

    def test_orden_por_nombre(self):
        Empleado.objects.create(documento='1000001', nombre='Zoe')
        Empleado.objects.create(documento='1000002', nombre='Ana')
        Empleado.objects.create(documento='1000003', nombre='Luis')

        self.assertEqual(
            list(Empleado.objects.values_list('nombre', flat=True)),
            ['Ana', 'Luis', 'Zoe'],
        )

    def test_get_tipo_contrato_display(self):
        self.assertEqual(
            Empleado(tipo_contrato='CC').get_tipo_contrato_display(),
            'CC - Contrato de Trabajo',
        )
        self.assertEqual(
            Empleado(tipo_contrato='AP').get_tipo_contrato_display(),
            'AP - Aprendiz',
        )
        self.assertEqual(
            Empleado(tipo_contrato='OT').get_tipo_contrato_display(),
            'OT - Otro',
        )

    def test_edad_aproximada_sin_fecha_de_ingreso(self):
        empleado = Empleado(documento='1234567', nombre='Ana Torres')
        self.assertIsNone(empleado.get_edad_aproximada())

    def test_edad_aproximada_cumpleanos_primero_de_enero(self):
        hoy = date.today()
        empleado = Empleado(
            documento='1234567', nombre='Ana Torres',
            fecha_ingreso=date(hoy.year - 30, 1, 1),
        )
        self.assertEqual(empleado.get_edad_aproximada(), 30)

    def test_edad_aproximada_antes_del_cumpleanos(self):
        hoy = date.today()
        empleado = Empleado(
            documento='1234567', nombre='Ana Torres',
            fecha_ingreso=date(hoy.year - 30, 12, 31),
        )
        esperado = 30 - ((hoy.month, hoy.day) < (12, 31))
        self.assertEqual(empleado.get_edad_aproximada(), esperado)


class ValidatorsTests(SimpleTestCase):
    def test_valida_formato_documento_valido(self):
        self.assertEqual(valida_formato_documento(' 1234567 '), '1234567')

    def test_valida_formato_documento_vacio(self):
        with self.assertRaises(ValidationError):
            valida_formato_documento('')

    def test_valida_formato_documento_longitud(self):
        with self.assertRaisesMessage(
            ValidationError, 'El documento debe tener entre 7 y 20 caracteres.'
        ):
            valida_formato_documento('123')

    def test_valida_formato_documento_caracteres(self):
        with self.assertRaisesMessage(
            ValidationError, 'El documento solo puede contener números y letras.'
        ):
            valida_formato_documento('1234-567')

    def test_valida_salario_positivo(self):
        self.assertEqual(valida_salario_positivo('1750905.50'), 1750905.50)
        self.assertEqual(valida_salario_positivo(0), 0.0)

    def test_valida_salario_negativo(self):
        with self.assertRaisesMessage(
            ValidationError, 'El salario no puede ser negativo.'
        ):
            valida_salario_positivo(-1)

    def test_valida_salario_no_numerico(self):
        with self.assertRaisesMessage(
            ValidationError, 'Ingrese un valor numérico válido para el salario.'
        ):
            valida_salario_positivo('abc')

    def test_valida_fecha_retiro_igual_o_posterior(self):
        valida_fecha_retiro_menor_ingreso(date(2024, 1, 1), date(2024, 1, 1))
        valida_fecha_retiro_menor_ingreso(date(2024, 1, 1), date(2024, 2, 1))

    def test_valida_fecha_retiro_anterior_a_ingreso(self):
        with self.assertRaisesMessage(
            ValidationError,
            'La fecha de retiro no puede ser anterior a la fecha de ingreso.',
        ):
            valida_fecha_retiro_menor_ingreso(date(2024, 2, 1), date(2024, 1, 1))

    def test_valida_fecha_retiro_sin_alguna_fecha(self):
        valida_fecha_retiro_menor_ingreso(None, date(2024, 1, 1))
        valida_fecha_retiro_menor_ingreso(date(2024, 1, 1), None)
        valida_fecha_retiro_menor_ingreso(None, None)


class EmpleadoFormTests(TestCase):
    def _data(self, **overrides):
        data = {
            'documento': '1234567',
            'nombre': 'Ana Torres',
            'cargo': 'Analista',
            'salario_base': '1750905',
            'eps': 'EPS Modelo',
            'fondo': 'Fondo Prima',
            'caja': 'Caja Compensación',
            'arl': 'ARL Modelo',
            'tipo_contrato': 'CC',
            'fecha_ingreso': '2024-01-15',
            'fecha_retiro': '',
        }
        data.update(overrides)
        return data

    def test_formulario_valido(self):
        form = EmpleadoForm(data=self._data())

        self.assertTrue(form.is_valid(), form.errors)
        self.assertEqual(form.cleaned_data['documento'], '1234567')
        self.assertEqual(form.cleaned_data['salario_base'], Decimal('1750905'))
        self.assertEqual(form.cleaned_data['fecha_ingreso'], date(2024, 1, 15))
        self.assertFalse(form.cleaned_data['retirado'])

    def test_formulario_marca_retirado(self):
        form = EmpleadoForm(data=self._data(retirado='on'))

        self.assertTrue(form.is_valid(), form.errors)
        self.assertTrue(form.cleaned_data['retirado'])

    def test_campos_requeridos(self):
        form = EmpleadoForm(data={})

        self.assertFalse(form.is_valid())
        for campo in ('documento', 'nombre', 'salario_base'):
            self.assertIn(campo, form.errors)
        for campo in ('cargo', 'eps', 'fondo', 'caja', 'arl', 'fecha_retiro'):
            self.assertNotIn(campo, form.errors)

    def test_documento_muy_corto_es_invalido(self):
        form = EmpleadoForm(data=self._data(documento='123'))

        self.assertFalse(form.is_valid())
        self.assertIn('documento', form.errors)

    def test_documento_con_caracteres_invalidos(self):
        form = EmpleadoForm(data=self._data(documento='1234-567'))

        self.assertFalse(form.is_valid())
        self.assertIn('documento', form.errors)

    def test_documento_duplicado_es_invalido(self):
        Empleado.objects.create(documento='1234567', nombre='Existente')
        form = EmpleadoForm(data=self._data())

        self.assertFalse(form.is_valid())
        self.assertIn(
            'Ya existe un empleado con este número de documento.',
            form.errors['documento'],
        )

    def test_editar_mismo_empleado_conserva_su_documento(self):
        empleado = Empleado.objects.create(documento='1234567', nombre='Ana Torres')
        form = EmpleadoForm(data=self._data(nombre='Ana Gómez'), instance=empleado)

        self.assertTrue(form.is_valid(), form.errors)

    def test_editar_con_documento_de_otro_empleado_es_invalido(self):
        Empleado.objects.create(documento='7654321', nombre='Luis')
        empleado = Empleado.objects.create(documento='1234567', nombre='Ana Torres')
        form = EmpleadoForm(data=self._data(documento='7654321'), instance=empleado)

        self.assertFalse(form.is_valid())
        self.assertIn('documento', form.errors)

    def test_widgets_configurados(self):
        form = EmpleadoForm()

        self.assertEqual(form.fields['documento'].widget.attrs['class'], 'inp')
        self.assertEqual(form.fields['documento'].widget.attrs['maxlength'], '20')
        self.assertEqual(form.fields['salario_base'].widget.attrs['step'], '1000')
        self.assertEqual(form.fields['salario_base'].widget.attrs['min'], '0')
        self.assertEqual(form.fields['fecha_ingreso'].widget.input_type, 'date')
        self.assertEqual(form.fields['fecha_retiro'].widget.input_type, 'date')
        self.assertEqual(form.fields['retirado'].widget.attrs['class'], 'chk')


class EmpleadoBusquedaFormTests(SimpleTestCase):
    def test_formulario_vacio_es_valido(self):
        form = EmpleadoBusquedaForm(data={})

        self.assertTrue(form.is_valid())
        self.assertEqual(form.cleaned_data['query'], '')
        self.assertEqual(form.cleaned_data['tipo_contrato'], '')
        self.assertEqual(form.cleaned_data['retirado'], '')

    def test_formulario_con_filtros(self):
        form = EmpleadoBusquedaForm(
            data={'query': 'ana', 'tipo_contrato': 'CC', 'retirado': 'True'}
        )

        self.assertTrue(form.is_valid())
        self.assertEqual(form.cleaned_data['query'], 'ana')
        self.assertEqual(form.cleaned_data['tipo_contrato'], 'CC')
        self.assertEqual(form.cleaned_data['retirado'], 'True')

    def test_choices(self):
        form = EmpleadoBusquedaForm()
        valores_contrato = [v for v, _ in form.fields['tipo_contrato'].choices]
        valores_retirado = [v for v, _ in form.fields['retirado'].choices]

        self.assertEqual(valores_contrato, ['', 'CC', 'AP', 'OT'])
        self.assertEqual(valores_retirado, ['', 'True', 'False'])

    def test_retirado_invalido(self):
        form = EmpleadoBusquedaForm(data={'retirado': 'quizas'})

        self.assertFalse(form.is_valid())
        self.assertIn('retirado', form.errors)


class EmpleadoServicesTests(TestCase):
    def setUp(self):
        from django.contrib.auth import get_user_model

        self.owner = get_user_model().objects.create_user(
            username='dueno',
            email='dueno@example.com',
            password='ClaveSegura123',
        )

    def _data(self, **overrides):
        data = {
            'documento': '1234567',
            'nombre': 'Ana Torres',
            'cargo': 'Analista',
            'salario_base': '2500000',
            'eps': 'EPS Modelo',
            'fondo': 'Fondo Prima',
            'caja': 'Caja Compensación',
            'arl': 'ARL Modelo',
            'tipo_contrato': 'CC',
            'fecha_ingreso': date(2024, 1, 15),
            'fecha_retiro': date(2025, 6, 30),
        }
        data.update(overrides)
        return data

    def test_crear_empleado_exitoso(self):
        empleado, error = crear_empleado(self._data(), owner=self.owner)

        self.assertIsNone(error)
        self.assertIsNotNone(empleado)
        empleado.refresh_from_db()
        self.assertEqual(empleado.documento, '1234567')
        self.assertEqual(empleado.nombre, 'Ana Torres')
        self.assertEqual(empleado.cargo, 'Analista')
        self.assertEqual(empleado.salario_base, Decimal('2500000.00'))
        self.assertEqual(empleado.eps, 'EPS Modelo')
        self.assertEqual(empleado.fondo, 'Fondo Prima')
        self.assertEqual(empleado.caja, 'Caja Compensación')
        self.assertEqual(empleado.arl, 'ARL Modelo')
        self.assertEqual(empleado.tipo_contrato, 'CC')
        self.assertFalse(empleado.retirado)
        self.assertEqual(empleado.fecha_ingreso, date(2024, 1, 15))
        self.assertEqual(empleado.fecha_retiro, date(2025, 6, 30))

    def test_crear_empleado_retirado(self):
        empleado, error = crear_empleado(self._data(retirado=True), owner=self.owner)
        self.assertIsNone(error)
        self.assertTrue(empleado.retirado)

    def test_crear_empleado_retirado_explicito_false(self):
        empleado, error = crear_empleado(self._data(retirado=False), owner=self.owner)
        self.assertIsNone(error)
        self.assertFalse(empleado.retirado)

    def test_crear_empleado_con_datos_minimos(self):
        empleado, error = crear_empleado({'documento': '1234567', 'nombre': 'Ana'}, owner=self.owner)

        self.assertIsNone(error)
        empleado.refresh_from_db()
        self.assertEqual(empleado.cargo, '')
        self.assertEqual(empleado.salario_base, Decimal('0.00'))
        self.assertEqual(empleado.tipo_contrato, 'CC')
        self.assertFalse(empleado.retirado)
        self.assertIsNone(empleado.fecha_ingreso)
        self.assertIsNone(empleado.fecha_retiro)

    def test_crear_empleado_salario_vacio_o_cero(self):
        empleado, error = crear_empleado(
            {'documento': '1234567', 'nombre': 'Ana', 'salario_base': ''}, owner=self.owner
        )
        self.assertIsNone(error)
        self.assertEqual(empleado.salario_base, 0)

        empleado2, error2 = crear_empleado(
            {'documento': '7654321', 'nombre': 'Luis', 'salario_base': 0}, owner=self.owner
        )
        self.assertIsNone(error2)
        self.assertEqual(empleado2.salario_base, 0)

    def test_crear_empleado_documento_duplicado(self):
        crear_empleado(self._data(), owner=self.owner)
        with transaction.atomic():
            empleado, error = crear_empleado(self._data(nombre='Otra Persona'), owner=self.owner)

        self.assertIsNone(empleado)
        self.assertIsNotNone(error)
        self.assertEqual(Empleado.objects.count(), 1)

    def test_crear_empleado_fecha_invalida(self):
        with transaction.atomic():
            empleado, error = crear_empleado(
                self._data(fecha_ingreso='fecha-invalida'), owner=self.owner
            )

        self.assertIsNone(empleado)
        self.assertIsNotNone(error)
        self.assertEqual(Empleado.objects.count(), 0)

    def test_actualizar_empleado_exitoso(self):
        empleado, _ = crear_empleado(self._data(), owner=self.owner)
        nuevos_datos = {
            'documento': '7654321',
            'nombre': 'Ana Gómez',
            'cargo': 'Gerente',
            'salario_base': '4000000',
            'eps': 'Nueva EPS',
            'fondo': 'Nuevo Fondo',
            'caja': 'Nueva Caja',
            'arl': 'Nueva ARL',
            'tipo_contrato': 'AP',
            'retirado': True,
            'fecha_ingreso': date(2023, 2, 1),
            'fecha_retiro': date(2025, 12, 31),
        }

        actualizado, error = actualizar_empleado(empleado.pk, nuevos_datos, owner=self.owner)

        self.assertIsNone(error)
        self.assertEqual(actualizado.pk, empleado.pk)
        actualizado.refresh_from_db()
        self.assertEqual(actualizado.documento, '7654321')
        self.assertEqual(actualizado.nombre, 'Ana Gómez')
        self.assertEqual(actualizado.cargo, 'Gerente')
        self.assertEqual(actualizado.salario_base, Decimal('4000000.00'))
        self.assertEqual(actualizado.eps, 'Nueva EPS')
        self.assertEqual(actualizado.fondo, 'Nuevo Fondo')
        self.assertEqual(actualizado.caja, 'Nueva Caja')
        self.assertEqual(actualizado.arl, 'Nueva ARL')
        self.assertEqual(actualizado.tipo_contrato, 'AP')
        self.assertTrue(actualizado.retirado)
        self.assertEqual(actualizado.fecha_ingreso, date(2023, 2, 1))
        self.assertEqual(actualizado.fecha_retiro, date(2025, 12, 31))

    def test_actualizar_empleado_parcial_conserva_datos(self):
        empleado, _ = crear_empleado(self._data(retirado=True), owner=self.owner)

        actualizado, error = actualizar_empleado(empleado.pk, {'nombre': 'Ana Gómez'}, owner=self.owner)

        self.assertIsNone(error)
        actualizado.refresh_from_db()
        self.assertEqual(actualizado.nombre, 'Ana Gómez')
        self.assertEqual(actualizado.documento, '1234567')
        self.assertEqual(actualizado.cargo, 'Analista')
        self.assertEqual(actualizado.salario_base, Decimal('2500000.00'))
        self.assertEqual(actualizado.tipo_contrato, 'CC')
        self.assertTrue(actualizado.retirado)
        self.assertEqual(actualizado.fecha_ingreso, date(2024, 1, 15))

    def test_actualizar_empleado_retirado_false(self):
        empleado, _ = crear_empleado(self._data(retirado=True), owner=self.owner)

        actualizado, error = actualizar_empleado(empleado.pk, {'retirado': False}, owner=self.owner)

        self.assertIsNone(error)
        actualizado.refresh_from_db()
        self.assertFalse(actualizado.retirado)

    def test_actualizar_empleado_retirado_true(self):
        empleado, _ = crear_empleado(self._data(retirado=False), owner=self.owner)

        actualizado, error = actualizar_empleado(empleado.pk, {'retirado': True}, owner=self.owner)

        self.assertIsNone(error)
        actualizado.refresh_from_db()
        self.assertTrue(actualizado.retirado)

    def test_actualizar_empleado_salario_vacio_conserva_el_actual(self):
        empleado, _ = crear_empleado(self._data(), owner=self.owner)

        actualizado, error = actualizar_empleado(
            empleado.pk, {'salario_base': '', 'nombre': 'Otro'}, owner=self.owner
        )

        self.assertIsNone(error)
        actualizado.refresh_from_db()
        self.assertEqual(actualizado.salario_base, Decimal('2500000.00'))

    def test_actualizar_empleado_no_encontrado(self):
        actualizado, error = actualizar_empleado(999999, {'nombre': 'Nadie'}, owner=self.owner)

        self.assertIsNone(actualizado)
        self.assertEqual(error, 'Empleado no encontrado')

    def test_actualizar_empleado_documento_duplicado(self):
        crear_empleado(self._data(), owner=self.owner)
        otro, _ = crear_empleado(self._data(documento='7654321', nombre='Luis'), owner=self.owner)

        with transaction.atomic():
            actualizado, error = actualizar_empleado(
                otro.pk, {'documento': '1234567'}, owner=self.owner
            )

        self.assertIsNone(actualizado)
        self.assertIsNotNone(error)
        otro.refresh_from_db()
        self.assertEqual(otro.documento, '7654321')

    def test_obtener_empleado_encontrado(self):
        empleado, _ = crear_empleado(self._data(), owner=self.owner)

        encontrado, error = obtener_empleado('1234567', owner=self.owner)

        self.assertIsNone(error)
        self.assertEqual(encontrado.pk, empleado.pk)

    def test_obtener_empleado_no_encontrado(self):
        encontrado, error = obtener_empleado('0000000', owner=self.owner)

        self.assertIsNone(encontrado)
        self.assertEqual(error, 'Empleado no encontrado')

    def _crear_varios(self):
        crear_empleado({'documento': '1000001', 'nombre': 'Ana', 'tipo_contrato': 'CC'}, owner=self.owner)
        crear_empleado({'documento': '1000002', 'nombre': 'Luis', 'tipo_contrato': 'AP'}, owner=self.owner)
        crear_empleado({
            'documento': '2000001', 'nombre': 'Marta', 'tipo_contrato': 'CC',
            'retirado': True,
        }, owner=self.owner)
        crear_empleado({
            'documento': '2000002', 'nombre': 'Carlos', 'tipo_contrato': 'OT',
            'retirado': True,
        }, owner=self.owner)

    def test_listar_empleados_sin_filtros(self):
        self._crear_varios()

        nombres = list(listar_empleados(owner=self.owner).values_list('nombre', flat=True))

        self.assertEqual(nombres, ['Ana', 'Carlos', 'Luis', 'Marta'])

    def test_listar_empleados_sin_filtros_none(self):
        self._crear_varios()
        self.assertEqual(listar_empleados(None, owner=self.owner).count(), 4)
        self.assertEqual(listar_empleados({}, owner=self.owner).count(), 4)

    def test_listar_empleados_por_retirado(self):
        self._crear_varios()

        activos = list(listar_empleados({'retirado': False}, owner=self.owner).values_list('nombre', flat=True))
        retirados = list(listar_empleados({'retirado': True}, owner=self.owner).values_list('nombre', flat=True))

        self.assertEqual(activos, ['Ana', 'Luis'])
        self.assertEqual(retirados, ['Carlos', 'Marta'])

    def test_listar_empleados_por_tipo_contrato(self):
        self._crear_varios()

        nombres = list(
            listar_empleados({'tipo_contrato': 'CC'}, owner=self.owner).values_list('nombre', flat=True)
        )

        self.assertEqual(nombres, ['Ana', 'Marta'])

    def test_listar_empleados_por_query_en_nombre(self):
        self._crear_varios()

        nombres = list(listar_empleados({'query': 'mar'}, owner=self.owner).values_list('nombre', flat=True))

        self.assertEqual(nombres, ['Marta'])

    def test_listar_empleados_por_query_en_documento(self):
        self._crear_varios()

        nombres = list(listar_empleados({'query': '100'}, owner=self.owner).values_list('nombre', flat=True))

        self.assertEqual(nombres, ['Ana', 'Luis'])

    def test_listar_empleados_por_query_sin_resultados(self):
        self._crear_varios()
        self.assertEqual(listar_empleados({'query': 'zzzz'}, owner=self.owner).count(), 0)

    def test_listar_empleados_con_filtros_combinados(self):
        self._crear_varios()

        nombres = list(
            listar_empleados({
                'query': '100', 'tipo_contrato': 'CC', 'retirado': False,
            }, owner=self.owner).values_list('nombre', flat=True)
        )

        self.assertEqual(nombres, ['Ana'])

    def test_eliminar_empleado_exitoso(self):
        crear_empleado(self._data(), owner=self.owner)

        eliminado, error = eliminar_empleado('1234567', owner=self.owner)

        self.assertTrue(eliminado)
        self.assertIsNone(error)
        self.assertFalse(Empleado.objects.filter(documento='1234567').exists())

    def test_eliminar_empleado_no_encontrado(self):
        eliminado, error = eliminar_empleado('0000000', owner=self.owner)

        self.assertFalse(eliminado)
        self.assertEqual(error, 'Empleado no encontrado')

    def test_contar_empleados(self):
        self.assertEqual(contar_empleados_totales(owner=self.owner), 0)
        self.assertEqual(contar_empleados_activos(owner=self.owner), 0)

        crear_empleado({'documento': '1000001', 'nombre': 'Ana'}, owner=self.owner)
        crear_empleado({'documento': '1000002', 'nombre': 'Luis'}, owner=self.owner)
        crear_empleado({'documento': '1000003', 'nombre': 'Marta', 'retirado': True}, owner=self.owner)

        self.assertEqual(contar_empleados_totales(owner=self.owner), 3)
        self.assertEqual(contar_empleados_activos(owner=self.owner), 2)


class EmpleadoViewsTests(TestCase):
    def setUp(self):
        from django.contrib.auth import get_user_model

        User = get_user_model()
        self.user = User.objects.create_user(
            username='operador',
            email='operador@example.com',
            password='ClaveSegura123',
        )
        self.client.force_login(self.user)

    def _data(self, **overrides):
        data = {
            'documento': '1234567',
            'nombre': 'Ana Torres',
            'cargo': 'Analista',
            'salario_base': '2500000',
            'eps': 'EPS Modelo',
            'fondo': 'Fondo Prima',
            'caja': 'Caja Compensación',
            'arl': 'ARL Modelo',
            'tipo_contrato': 'CC',
            'fecha_ingreso': '2024-01-15',
            'fecha_retiro': '',
        }
        data.update(overrides)
        return data

    def _crear_varios(self):
        Empleado.objects.create(owner=self.user, 
            documento='1000001', nombre='Ana', tipo_contrato='CC', retirado=False
        )
        Empleado.objects.create(owner=self.user, 
            documento='1000002', nombre='Luis', tipo_contrato='AP', retirado=False
        )
        Empleado.objects.create(owner=self.user, 
            documento='2000001', nombre='Marta', tipo_contrato='CC', retirado=True
        )

    def test_urls(self):
        self.assertEqual(reverse('empleado_listado'), '/empleados/')
        self.assertEqual(reverse('empleado_registro'), '/empleados/registrar/')
        self.assertEqual(
            reverse('empleado_editar', args=['1234567']), '/empleados/1234567/'
        )
        self.assertEqual(
            reverse('empleado_borrar', args=['1234567']),
            '/empleados/1234567/borrar/',
        )

    def test_listado_requiere_login(self):
        self.client.logout()
        response = self.client.get(reverse('empleado_listado'))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))

    def test_registro_requiere_login(self):
        self.client.logout()
        response = self.client.get(reverse('empleado_registro'))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))

    def test_listado_muestra_totales_y_empleados(self):
        self._crear_varios()
        response = self.client.get(reverse('empleado_listado'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'empleados/listado.html')
        self.assertEqual(response.context['total'], 3)
        self.assertEqual(response.context['activos'], 2)
        self.assertEqual(response.context['retirados'], 1)
        self.assertContains(response, 'Ana')
        self.assertContains(response, 'Luis')
        self.assertContains(response, 'Marta')

    def test_listado_filtra_por_query_nombre(self):
        self._crear_varios()
        response = self.client.get(reverse('empleado_listado'), {'query': 'ana'})

        self.assertEqual(
            list(response.context['empleados'].values_list('nombre', flat=True)),
            ['Ana'],
        )

    def test_listado_filtra_por_query_documento(self):
        self._crear_varios()
        response = self.client.get(reverse('empleado_listado'), {'query': '100'})

        self.assertEqual(
            list(response.context['empleados'].values_list('nombre', flat=True)),
            ['Ana', 'Luis'],
        )

    def test_listado_filtra_por_tipo_contrato(self):
        self._crear_varios()
        response = self.client.get(
            reverse('empleado_listado'), {'tipo_contrato': 'AP'}
        )

        self.assertEqual(
            list(response.context['empleados'].values_list('nombre', flat=True)),
            ['Luis'],
        )

    def test_listado_filtra_por_retirado(self):
        self._crear_varios()
        response = self.client.get(reverse('empleado_listado'), {'retirado': 'True'})

        self.assertEqual(
            list(response.context['empleados'].values_list('nombre', flat=True)),
            ['Marta'],
        )

    def test_listado_filtra_por_activos(self):
        self._crear_varios()
        response = self.client.get(reverse('empleado_listado'), {'retirado': 'False'})

        self.assertEqual(
            list(response.context['empleados'].values_list('nombre', flat=True)),
            ['Ana', 'Luis'],
        )

    def test_listado_filtros_combinados(self):
        self._crear_varios()
        response = self.client.get(
            reverse('empleado_listado'),
            {'query': '100', 'tipo_contrato': 'CC', 'retirado': 'False'},
        )

        self.assertEqual(
            list(response.context['empleados'].values_list('nombre', flat=True)),
            ['Ana'],
        )

    def test_listado_filtro_invalido_no_aplica_filtros(self):
        self._crear_varios()
        response = self.client.get(
            reverse('empleado_listado'), {'retirado': 'quizas'}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context['empleados'].count(), 3)
        self.assertFalse(response.context['form_busqueda'].is_valid())

    def test_listado_sin_empleados(self):
        response = self.client.get(reverse('empleado_listado'))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.context['total'], 0)
        self.assertEqual(response.context['activos'], 0)
        self.assertEqual(response.context['retirados'], 0)
        self.assertContains(response, 'No hay empleados registrados')

    def test_registro_get_muestra_formulario(self):
        response = self.client.get(reverse('empleado_registro'))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'empleados/registro.html')
        self.assertIsInstance(response.context['form'], EmpleadoForm)

    def test_registro_post_valido_crea_empleado(self):
        response = self.client.post(
            reverse('empleado_registro'), self._data(), follow=True
        )

        self.assertEqual(response.status_code, 200)
        self.assertRedirects(response, reverse('empleado_listado'))
        self.assertTrue(Empleado.objects.filter(documento='1234567').exists())
        empleado = Empleado.objects.get(documento='1234567')
        self.assertFalse(empleado.retirado)
        self.assertEqual(empleado.salario_base, Decimal('2500000.00'))
        self.assertIn(
            'Empleado 1234567 - Ana Torres registrado correctamente.',
            _mensajes(response),
        )

    def test_registro_post_valido_marca_retirado(self):
        response = self.client.post(
            reverse('empleado_registro'), self._data(retirado='on')
        )

        self.assertEqual(response.status_code, 302)
        self.assertTrue(Empleado.objects.get(documento='1234567').retirado)

    def test_registro_post_invalido_no_crea_empleado(self):
        response = self.client.post(
            reverse('empleado_registro'), self._data(documento='123')
        )

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'empleados/registro.html')
        self.assertIn('documento', response.context['form'].errors)
        self.assertEqual(Empleado.objects.count(), 0)

    def test_registro_post_duplicado_muestra_error_de_formulario(self):
        Empleado.objects.create(owner=self.user, documento='1234567', nombre='Existente')
        response = self.client.post(reverse('empleado_registro'), self._data())

        self.assertEqual(response.status_code, 200)
        self.assertIn('documento', response.context['form'].errors)
        self.assertEqual(Empleado.objects.count(), 1)

    def test_registro_error_del_servicio_muestra_mensaje(self):
        with patch(
            'empleados.views.crear_empleado', return_value=(None, 'fallo simulado')
        ):
            response = self.client.post(reverse('empleado_registro'), self._data())

        self.assertEqual(response.status_code, 200)
        self.assertIn('Error al crear empleado: fallo simulado', _mensajes(response))
        self.assertEqual(Empleado.objects.count(), 0)

    def test_editar_get_muestra_formulario_con_instancia(self):
        empleado = Empleado.objects.create(owner=self.user, 
            documento='1234567', nombre='Ana Torres', salario_base=2500000
        )
        response = self.client.get(reverse('empleado_editar', args=['1234567']))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, 'empleados/registro.html')
        self.assertTrue(response.context['es_edicion'])
        self.assertEqual(response.context['empleado'], empleado)
        self.assertEqual(response.context['form'].instance, empleado)

    def test_editar_empleado_inexistente_redirige_a_listado(self):
        response = self.client.get(
            reverse('empleado_editar', args=['0000000']), follow=True
        )

        self.assertRedirects(response, reverse('empleado_listado'))
        self.assertIn('Empleado no encontrado', _mensajes(response))

    def test_editar_post_valido_actualiza_empleado(self):
        Empleado.objects.create(owner=self.user, 
            documento='1234567', nombre='Ana Torres', cargo='Analista',
            salario_base=2500000, tipo_contrato='CC',
        )

        response = self.client.post(
            reverse('empleado_editar', args=['1234567']),
            self._data(nombre='Ana Gómez', cargo='Gerente', salario_base='4000000'),
            follow=True,
        )

        self.assertRedirects(response, reverse('empleado_listado'))
        empleado = Empleado.objects.get(documento='1234567')
        self.assertEqual(empleado.nombre, 'Ana Gómez')
        self.assertEqual(empleado.cargo, 'Gerente')
        self.assertEqual(empleado.salario_base, Decimal('4000000.00'))
        self.assertFalse(empleado.retirado)
        self.assertIn('Empleado actualizado correctamente.', _mensajes(response))

    def test_editar_post_puede_marcar_retirado(self):
        Empleado.objects.create(owner=self.user, 
            documento='1234567', nombre='Ana Torres', salario_base=2500000
        )

        response = self.client.post(
            reverse('empleado_editar', args=['1234567']),
            self._data(retirado='on'),
        )

        self.assertEqual(response.status_code, 302)
        self.assertTrue(Empleado.objects.get(documento='1234567').retirado)

    def test_editar_post_invalido_no_actualiza(self):
        Empleado.objects.create(owner=self.user, 
            documento='1234567', nombre='Ana Torres', salario_base=2500000
        )

        response = self.client.post(
            reverse('empleado_editar', args=['1234567']),
            self._data(nombre=''),
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn('nombre', response.context['form'].errors)
        self.assertEqual(Empleado.objects.get(documento='1234567').nombre, 'Ana Torres')

    def test_editar_error_del_servicio_muestra_mensaje(self):
        empleado = Empleado.objects.create(owner=self.user, 
            documento='1234567', nombre='Ana Torres', salario_base=2500000
        )
        with patch(
            'empleados.views.actualizar_empleado', return_value=(None, 'fallo')
        ):
            response = self.client.post(
                reverse('empleado_editar', args=['1234567']), self._data()
            )

        self.assertEqual(response.status_code, 200)
        self.assertIn('Error al actualizar: fallo', _mensajes(response))
        empleado.refresh_from_db()
        self.assertEqual(empleado.nombre, 'Ana Torres')

    def test_borrar_empleado_exitoso(self):
        Empleado.objects.create(owner=self.user, documento='1234567', nombre='Ana Torres')

        response = self.client.post(
            reverse('empleado_borrar', args=['1234567']), follow=True
        )

        self.assertRedirects(response, reverse('empleado_listado'))
        self.assertFalse(Empleado.objects.filter(documento='1234567').exists())
        self.assertIn('Empleado eliminado correctamente.', _mensajes(response))

    def test_borrar_empleado_inexistente(self):
        response = self.client.post(
            reverse('empleado_borrar', args=['0000000']), follow=True
        )

        self.assertRedirects(response, reverse('empleado_listado'))
        self.assertIn('Empleado no encontrado', _mensajes(response))

    def test_borrar_solo_acepta_post(self):
        Empleado.objects.create(owner=self.user, documento='1234567', nombre='Ana Torres')

        response = self.client.get(reverse('empleado_borrar', args=['1234567']))

        self.assertEqual(response.status_code, 405)
        self.assertTrue(Empleado.objects.filter(documento='1234567').exists())

    def test_borrar_requiere_login(self):
        Empleado.objects.create(owner=self.user, documento='1234567', nombre='Ana Torres')
        self.client.logout()

        response = self.client.post(reverse('empleado_borrar', args=['1234567']))

        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.url.startswith(reverse('account_login')))
        self.assertTrue(Empleado.objects.filter(documento='1234567').exists())
