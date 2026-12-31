from django.db import models
from django.db.models import Q
from django.conf import settings

from core.crypto import EncryptedTextField
from core.encrypted_models import EncryptedDocumentoMixin, EncryptedDocumentoQuerySet


def logo_empresa_upload_to(instance, filename):
    import os
    from django.utils.text import get_valid_filename
    base = get_valid_filename(os.path.basename(filename or 'logo'))
    user_id = instance.owner_id or 'anon'
    return f'logos_empresa/user_{user_id}/{base}'


class Empresa(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='empresas', null=True, blank=True, verbose_name='Propietario')
    nombre = EncryptedTextField('Nombre', max_length=200, default='')
    nit = EncryptedTextField('NIT', max_length=20, default='')
    logo = models.FileField('Logo', upload_to=logo_empresa_upload_to, null=True, blank=True)
    color_fondo = models.CharField('Color de fondo', max_length=20, blank=True, default='')
    anio = models.IntegerField('Año', default=2026)
    smlv = models.DecimalField('SMLV', max_digits=15, decimal_places=2, default=1750905)
    aux_transp = models.DecimalField('Auxilio Transp.', max_digits=15, decimal_places=2, default=249095)
    uvt = models.DecimalField('UVT', max_digits=15, decimal_places=2, default=52374)
    horas_semana = models.IntegerField('Horas/semana', default=42)
    horas_mes = models.IntegerField('Horas/mes', default=210)
    horas_dia = models.IntegerField('Horas/día', default=7)
    dias_mes = models.IntegerField('Días/mes', default=30)
    pct_salud_emp = models.DecimalField('% Salud Empresa', max_digits=5, decimal_places=2, default=4)
    pct_pension_emp = models.DecimalField('% Pensión Empresa', max_digits=5, decimal_places=2, default=4)
    pct_salud_emp2 = models.DecimalField('% Salud Empleado', max_digits=5, decimal_places=2, default=8.5)
    pct_pension_emp2 = models.DecimalField('% Pensión Empleado', max_digits=5, decimal_places=2, default=12)
    pct_sena = models.DecimalField('% SENA', max_digits=5, decimal_places=2, default=2)
    pct_icbf = models.DecimalField('% ICBF', max_digits=5, decimal_places=2, default=3)
    pct_caja = models.DecimalField('% Caja', max_digits=5, decimal_places=2, default=4)
    pct_ces = models.DecimalField('% Cesantías', max_digits=5, decimal_places=2, default=8.33)
    inc_empresa_pct = models.DecimalField('% Incidencia Empresa', max_digits=6, decimal_places=4, default=0.6667)
    exonerada = models.CharField('Exonerada', max_length=10, default='SI')
    agente_ret = models.CharField('Agente Retención', max_length=10, default='SI')
    dom_permiso = models.CharField('Días permiso', max_length=20, default='completo')
    sln_pension = models.CharField('Sld. Pensión', max_length=10, default='SI')
    riesgo_1 = models.DecimalField('Riesgo 1', max_digits=6, decimal_places=3, default=0.522)
    riesgo_2 = models.DecimalField('Riesgo 2', max_digits=6, decimal_places=3, default=1.044)
    riesgo_3 = models.DecimalField('Riesgo 3', max_digits=6, decimal_places=3, default=2.436)
    riesgo_4 = models.DecimalField('Riesgo 4', max_digits=6, decimal_places=3, default=4.35)
    riesgo_5 = models.DecimalField('Riesgo 5', max_digits=6, decimal_places=3, default=6.96)
    aux_tope_smlv = models.IntegerField('TOPE SMLV Aux', default=2)
    ibc_tope_smlv = models.IntegerField('TOPE SMLV IBC', default=25)
    ns_pct = models.IntegerField('NS %', default=40)
    exon_tope_smlv = models.IntegerField('TOPE Exoneración SMLV', default=10)
    noexon_tope_smlv = models.IntegerField('TOPE No Exoneración', default=0)
    integral_ibc_pct = models.IntegerField('% IBC Integral', default=70)
    integral_min_smlv = models.IntegerField('Mín SMLV Integral', default=13)
    apoyo_lectiva_pct = models.IntegerField('% Aprendiz Lectiva', default=75)
    dias_sem_lab = models.IntegerField('Días sem laborables', default=6)
    he_max_sem = models.IntegerField('HE máx/semana', default=12)
    fijo_max_anios = models.IntegerField('Fijo máx años', default=4)
    inc_eps_pct = models.DecimalField('% Inc EPS', max_digits=5, decimal_places=2, default=66.67)
    inc_50_pct = models.DecimalField('% 50%', max_digits=5, decimal_places=2, default=50)
    inc_arl_pct = models.DecimalField('% ARL', max_digits=5, decimal_places=2, default=100)
    vac_dias_anio = models.IntegerField('Vacaciones/año', default=15)
    ind_min_dias = models.IntegerField('Índice Mín Días', default=15)
    ind_tope_smlv = models.IntegerField('Índice TOPE SMLV', default=10)
    ind_bajo_ini = models.IntegerField('Índice Bajo Ini', default=30)
    ind_bajo_sig = models.IntegerField('Índice Bajo Sig', default=20)
    ind_alto_ini = models.IntegerField('Índice Alto Ini', default=20)
    ind_alto_sig = models.IntegerField('Índice Alto Sig', default=15)
    ret_viv_uvt = models.IntegerField('Retención Vivienda UVT', default=100)
    ret_prep_uvt = models.IntegerField('Retención Preparación UVT', default=16)
    ret_dep_uvt = models.IntegerField('Retención Dependientes UVT', default=32)
    ret_dep_pct = models.IntegerField('Retención Dependientes %', default=10)
    ret_afc_pct = models.IntegerField('% AFC', default=30)
    ret_afc_uvt = models.IntegerField('AFC UVT', default=3800)
    ret_ex_pct = models.IntegerField('% Retención Excedentes', default=25)
    ret_ex_uvt = models.IntegerField('Retención Excedentes UVT', default=790)
    ret_lim_pct = models.IntegerField('% Límite', default=40)
    ret_lim_uvt = models.IntegerField('Límite UVT', default=1350)

    class Meta:
        verbose_name = 'Empresa'
        verbose_name_plural = 'Empresas'

    def __str__(self):
        return self.nombre or 'Empresa default'


class Empleado(EncryptedDocumentoMixin, models.Model):
    TIPO_CONTRATO_CHOICES = [
        ('CC', 'CC - Contrato de Trabajo'),
        ('AP', 'AP - Aprendiz'),
        ('OT', 'OT - Otro'),
    ]
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='empleados_core', null=True, blank=True, verbose_name='Propietario')
    documento = EncryptedTextField('Documento', max_length=20)
    documento_hash = models.CharField('Documento (índice)', max_length=64, editable=False, default='', db_index=True)
    nombre = EncryptedTextField('Nombre', max_length=200)
    cargo = EncryptedTextField('Cargo', max_length=100, blank=True)
    salario_base = models.DecimalField('Salario Base', max_digits=15, decimal_places=2, default=0)
    eps = EncryptedTextField('EPS', max_length=100, blank=True)
    fondo = EncryptedTextField('Fondo Pensión', max_length=100, blank=True)
    caja = EncryptedTextField('Caja de Compensación', max_length=100, blank=True)
    arl = EncryptedTextField('ARL', max_length=100, blank=True)
    tipo_contrato = models.CharField('Tipo Contrato', max_length=2, choices=TIPO_CONTRATO_CHOICES, default='CC')
    retirado = models.BooleanField('Retirado', default=False)
    fecha_ingreso = models.DateField('Fecha Ingreso', null=True, blank=True)
    fecha_retiro = models.DateField('Fecha Retiro', null=True, blank=True)

    objects = EncryptedDocumentoQuerySet.as_manager()

    class Meta:
        verbose_name = 'Empleado'
        verbose_name_plural = 'Empleados'
        constraints = [
            models.UniqueConstraint(fields=['owner', 'documento_hash'], name='core_empleado_owner_documento_uniq'),
            models.UniqueConstraint(
                fields=['documento_hash'],
                condition=Q(owner__isnull=True),
                name='core_empleado_documento_sin_owner_uniq',
            ),
        ]

    def __str__(self):
        return f'{self.documento} - {self.nombre}'


class Perfil(models.Model):
    usuario = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, verbose_name='Usuario')
    ROLE_CHOICES = [
        ('admin', 'Administrador'),
        ('usuario', 'Usuario normal'),
    ]
    rol = models.CharField('Rol', max_length=10, choices=ROLE_CHOICES, default='usuario')
    empresa = models.ForeignKey(Empresa, on_delete=models.CASCADE, verbose_name='Empresa', null=True, blank=True)
    fecha_creacion = models.DateTimeField('Fecha de creación', auto_now_add=True)

    class Meta:
        verbose_name = 'Perfil'
        verbose_name_plural = 'Perfiles'

    def __str__(self):
        return f'{self.usuario.username} - {self.rol}'

    @property
    def es_admin(self):
        return self.rol == 'admin'

    @property
    def es_usuario_normal(self):
        return self.rol == 'usuario'


class Novedad(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='novedades', null=True, blank=True, verbose_name='Propietario')
    tipo = models.CharField('Tipo', max_length=50)
    descripcion = EncryptedTextField('Descripción', max_length=200, blank=True)
    dias_horas = models.CharField('Días/Horas', max_length=50)
    valor = models.DecimalField('Valor', max_digits=15, decimal_places=2, default=0)
    activo = models.BooleanField('Activo', default=True)

    class Meta:
        verbose_name = 'Novedad'
        verbose_name_plural = 'Novedades'
        constraints = [
            models.UniqueConstraint(fields=['owner', 'tipo'], name='core_novedad_owner_tipo_uniq'),
        ]

    def __str__(self):
        return f'{self.tipo} - {self.descripcion or ""}'


class PeriodoLiquidacion(models.Model):
    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='periodos_liquidacion', null=True, blank=True, verbose_name='Propietario')
    mes = models.IntegerField('Mes', default=1)
    anio = models.IntegerField('Año', default=2026)
    fecha_desde = models.DateField('Desde')
    fecha_hasta = models.DateField('Hasta')
    cerrado = models.BooleanField('Cerrado', default=False)
    fecha_cierre = models.DateField('Fecha Cierre', null=True, blank=True)

    class Meta:
        verbose_name = 'Periodo de Liquidación'
        verbose_name_plural = 'Periodos de Liquidación'
        constraints = [
            models.UniqueConstraint(fields=['owner', 'mes', 'anio'], name='core_periodo_owner_mes_anio_uniq'),
        ]

    def __str__(self):
        return f'{self.get_anio()}-{self.mes:02d}'

    def get_anio(self):
        return self.anio


class DetalleNominas(models.Model):
    empleado = models.ForeignKey(Empleado, on_delete=models.CASCADE, verbose_name='Empleado')
    periodo = models.ForeignKey(PeriodoLiquidacion, on_delete=models.CASCADE, verbose_name='Periodo')
    fecha = models.DateField('Fecha')
    devengados = models.DecimalField('Devengados', max_digits=15, decimal_places=2, default=0)
    deducciones = models.DecimalField('Deducciones', max_digits=15, decimal_places=2, default=0)
    liquido = models.DecimalField('Líquido', max_digits=15, decimal_places=2, default=0)
    estado = models.CharField('Estado', max_length=20, default='borrador')

    class Meta:
        verbose_name = 'Detalle Nómina'
        verbose_name_plural = 'Detalles de Nómina'
        unique_together = ['empleado', 'periodo']

    def __str__(self):
        return f'{self.empleado} - {self.periodo}'