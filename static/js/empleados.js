// Employee management module for NOMISENA v4
// Catálogos estáticos y funciones de apoyo

// Catálogo CIIU (Actividades Económicas) - Versión Colombia 2023
const CATALOGOS = {
  // Códigos CIIU principales (secciones)
  ciiu: {
    '01': 'Agricultura, ganadería, silvicultura y pesca',
    '02': 'Extracción de minerales y canteras',
    '03': 'Minería de apoyo a la extracción de petróleo y gas',
    '04': 'Industrias manufactureras',
    '05': 'Electricidad, gas y agua',
    '06': 'Construcción',
    '07': 'Comercio al por mayor y al por menor; reparación de vehículos y motocicletas',
    '08': 'Transporte y almacenamiento',
    '09': 'Actividades de servicios financieros y de seguros',
    '10': 'Actividades auxiliares de los servicios financieros y de seguros',
    '11': 'Actividades de fondos de pensiones y de seguridad social',
    '12': 'Actividades de servicios auxiliares a las empresas',
    '13': 'Administración y gestión pública y defensa; Obligatoriedad social',
    '14': 'Enseñanza',
    '15': 'Actividades de sanidad y acción social',
    '16': 'Actividades de servicios sociales',
    '17': 'Otros servicios',
    '18': 'Actividades de servicios de apoyo a los hogares',
    '19': 'Actividades de las personas, mascotas y otras',
    '20': 'Actividades de las organizaciones y otros grupos',
    '21': 'Actividades de servicios de apoyo a las organizaciones',
    '22': 'Actividades de edición, audio y video, programación y radiodifusión',
    '23': 'Actividades de programación y transmisión',
    '24': 'Actividades de servicios de apoyo a la producción',
    '25': 'Actividades de fabricación de muebles',
    '26': 'Otros servicios de manufactura',
    '27': 'Suministro de electricidad, gas, vapor y aire acondicionado',
    '28': 'Suministro de agua; alcantarillado, manejo de residuos, actividades de descontaminación',
    '29': 'Industria manufacturera',
    '30': 'Industria manufacturera',
    '31': 'Industria farmacéutica',
    '32': 'Otros productos de manufactura',
    '33': 'Reparación de equipo, máquina y equipo',
    '34': 'Fabricación de metálicos',
    '35': 'Fabricación de equipo de transporte',
    '351': 'Fabricación de automóviles',
    '352': 'Fabricación de cuerpos de automóviles',
    '353': 'Fabricación de remolques',
    '354': 'Fabricación de partes y accesorios para automóviles',
    '36': 'Fabricación de muebles y equipo',
    '37': 'Industria de metales básicos',
    '38': 'Maquinaria y equipos n.e.c.',
    '39': 'Otros servicios de manufactura',
    '40': 'Electricidad, gas y agua',
    '41': 'Construcción de edificios',
    '42': 'Ingeniería civil',
    '43': 'Instalaciones especializadas',
    '45': 'Comercio al por mayor y al por menor',
    '46': 'Comercio al por mayor (no especializado)',
    '47': 'Comercio al por menor (no especializado)',
    '49': 'Transporte terrestre y por tubería',
    '50': 'Transporte marítimo y por tubería',
    '51': 'Actividades de apoyo al transporte',
    '52': 'Almacenamiento y puestos de distribución',
    '53': 'Actividades de apoyo a las empresas',
    '55': 'Alojamiento',
    '56': 'Alimentos y bebidas',
    '58': 'Publicaciones',
    '59': 'Producción de contenido',
    '60': 'Programación y radiodifusión',
    '61': 'Telecomunicaciones',
    '62': 'Actividades de tecnologías de la información',
    '63': 'Actividades de servicios de información',
    '64': 'Actividades financieras',
    '65': 'Actividades de seguros',
    '66': 'Actividades auxiliares a los servicios financieros',
    '69': 'Actividades legales',
    '70': 'Actividades de consultoría',
    '71': 'Actividades de arquitectura',
    '72': 'Ingeniería y pruebas técnicas',
    '73': 'Publicidad y investigación de mercados',
    '74': 'Servicios veterinarios',
    '75': 'Desarrollo de software',
    '77': 'Alquiler de equipo',
    '78': 'Empleo',
    '79': 'Agencias de viaje',
    '80': 'Actividades de seguridad y vigilancia',
    '81': 'Actividades de limpieza',
    '82': 'Actividades de apoyo administrativo',
    '84': 'Educación superior',
    '85': 'Educación',
    '86': 'Salud humana',
    '87': 'Residencias',
    '88': 'Actividades de servicios sociales',
    '90': 'Actividades culturales',
    '91': 'Actividades recreativas',
    '92': 'Actividades de juegos de azar y apuestas',
    '93': 'Actividades de servicios deportivos',
    '94': 'Actividades asociativas',
    '95': 'Reparación de bienes personales',
    '96': 'Otros servicios personales',
    '97': 'Actividades de hogares',
    '99': 'Actividades de organizaciones y otros grupos'
  },

  // Tipos de contrato laboral (Colombia)
  tipos_contrato: {
    'INDEFINIDO': {
      nombre: 'Contrato Indefinido',
      descripcion: 'No tiene fecha de término determinada. Es el contrato laboral más común.',
      simbolo: '∞'
    },
    'FIJO': {
      nombre: 'Contrato a Término Fijo',
      descripcion: 'Tiene una fecha de terminación pactada. Máximo 4 años por escrito.',
      simbolo: '⏳'
    },
    'OBRA': {
      nombre: 'Contrato de Obra o Labor',
      descripcion: 'Por ejecución de obra determinada o trabajo por cuenta ajena.',
      simbolo: '🏗️'
    },
    'APRENDIZAJE': {
      nombre: 'Contrato de Aprendizaje',
      descripcion: 'Formación dual con apoyos. Lectiva: apoyo 75%. Práctica: derechos completos.',
      simbolo: '📚'
    },
    'OCASIONAL': {
      nombre: 'Contrato Ocasional o Accidental',
      descripcion: 'Situaciones temporales sin establecimiento permanente.',
      simbolo: '⚡'
    }
  },

  // Cargos comunes
  cargos: {
    'ADMINISTRATIVO': { nombre: 'Administrativo', descripcion: 'Gestión y oficina' },
    'OPERATIVO': { nombre: 'Operativo', descripcion: 'Producción y campo' },
    'GERENTE': { nombre: 'Gerente', descripcion: 'Dirección y administración' },
    'AUXILIAR': { nombre: 'Auxiliar', descripcion: 'Apoyo operativo' },
    'SUPERVISOR': { nombre: 'Supervisor', descripcion: 'Supervisión y control' },
    'DIRECTOR': { nombre: 'Director', descripcion: 'Gestión integral' }
  },

  // Funciones por cargo
  funciones: {
    'ADMINISTRATIVO': [
      'Gestión de documentación',
      'Atención al cliente',
      'Control de inventarios',
      'Reportes administrativos'
    ],
    'OPERATIVO': [
      'Producción de bienes',
      'Atención de máquinas',
      'Control de calidad',
      'Mantenimiento básico'
    ],
    'GERENTE': [
      'Toma de decisiones',
      'Planificación estratégica',
      'Gestión de personal',
      'Control de resultados'
    ],
    'AUXILIAR': [
      'Apoyo en procesos',
      'Preparación de materiales',
      'Limpieza y mantenimiento',
      'Atención básica'
    ],
    'SUPERVISOR': [
      'Supervisión de personal',
      'Control de calidad',
      'Reportes de rendimiento',
      'Capacitación'
    ],
    'DIRECTOR': [
      'Definición de políticas',
      'Gestión financiera',
      'Relaciones institucionales',
      'Liderazgo organizacional'
    ]
  }
};

// Función para obtener código CIIU por nombre
function obtenerCIIUporNombre(nombre) {
  for (const [codigo, desc] of Object.entries(CATALOGOS.ciiu)) {
    if (desc.toLowerCase().includes(nombre.toLowerCase())) {
      return { codigo, descripcion: desc };
    }
  }
  return null;
}

// Función para formatear CIIU con punto
function formatearCIIU(codigo) {
  if (!codigo) return '';
  return codigo.replace(/^(\d{2})(\d{2})$/, '$1.$2') || codigo;
}

// Función para buscar en catálogo CIIU
function buscarCIIU(termino) {
  const resultados = [];
  for (const [codigo, desc] of Object.entries(CATALOGOS.ciiu)) {
    if (desc.toLowerCase().includes(termino.toLowerCase())) {
      resultados.push({ codigo, descripcion: desc });
    }
  }
  return resultados;
}

// Helper: obtener nombre tipo contrato
function obtenerNombreTipoContrato(tipo) {
  return CATALOGOS.tipos_contrato[tipo] ? CATALOGOS.tipos_contrato[tipo].nombre : tipo;
}

// Helper: obtener símbolo tipo contrato
function obtenerSimboloTipoContrato(tipo) {
  return CATALOGOS.tipos_contrato[tipo] ? CATALOGOS.tipos_contrato[tipo].simbolo : '';
}

// Exportar para uso en HTML
window.CATALOGOS_NOMISENA = CATALOGOS;
window.buscarCIIU = buscarCIIU;
window.formatearCIIU = formatearCIIU;
window.obtenerCIIUporNombre = obtenerCIIUporNombre;
window.obtenerNombreTipoContrato = obtenerNombreTipoContrato;
window.obtenerSimboloTipoContrato = obtenerSimboloTipoContrato;

// Inicialización del formulario de registro de trabajadores

// ═══ Funciones de UI del formulario de empleado ═══

function filtrarCIIU(termino){
  var sel = document.getElementById('ciiu-seleccionado');
  var res = document.getElementById('ciiu-resultado');
  if(!sel) return;
  var base = '<option value="">-- Resultados --</option>';
  if(!termino || termino.trim().length < 2){
    if(res) res.textContent = '';
    var principales = Object.keys(CATALOGOS.ciiu).filter(function(k){ return k.indexOf('.') === -1; }).slice(0, 20);
    sel.innerHTML = base;
    principales.forEach(function(k){
      var o = document.createElement('option');
      o.value = k;
      o.textContent = formatearCIIU(k) + ' - ' + CATALOGOS.ciiu[k];
      sel.appendChild(o);
    });
    return;
  }
  var resultados = buscarCIIU(termino);
  if(res) res.innerHTML = '<b>' + resultados.length + ' resultado(s)</b>';
  sel.innerHTML = base;
  resultados.slice(0, 50).forEach(function(r){
    var o = document.createElement('option');
    o.value = r.codigo;
    o.textContent = formatearCIIU(r.codigo) + ' - ' + r.descripcion;
    sel.appendChild(o);
  });
  if(resultados.length === 1){ sel.selectedIndex = 1; }
}

function cargarFunciones(codigoCargo){
  var cont = document.getElementById('funciones-list');
  if(!cont) return;
  if(codigoCargo === 'MANUAL'){ cont.innerHTML = ''; return; }
  var funciones = (CATALOGOS.funciones && CATALOGOS.funciones[codigoCargo]) || [];
  if(!funciones.length){
    cont.innerHTML = '<span style="color:var(--mut)">Sin funciones definidas para este cargo.</span>';
    return;
  }
  cont.innerHTML = funciones.map(function(f, i){
    return '<div style="margin:4px 0; padding:2px 8px; background:var(--verde-bg); color:var(--verde); border-radius:4px; font-size:11px">' + (i+1) + '. ' + f + '</div>';
  }).join('');
}

function alCambiarCargo(valor){
  var manual = document.getElementById('cargo-manual');
  if(manual){ manual.style.display = (valor === 'MANUAL') ? 'block' : 'none'; }
  cargarFunciones(valor);
}

function alCambiarContrato(valor){
  var manual = document.getElementById('contrato-manual');
  var desc = document.getElementById('contrato-desc');
  if(manual){ manual.style.display = 'block'; if(valor !== 'OTRO'){ manual.value = ''; } }
  if(desc){
    if(valor === 'OTRO'){ desc.textContent = 'Escriba el tipo de contrato personalizado.'; }
    else { desc.textContent = obtenerNombreTipoContrato(valor) || ''; }
  }
}
function alEscribirContrato(valor){
  var sel = document.getElementById('contrato-select');
  var desc = document.getElementById('contrato-desc');
  if(sel && valor.trim()){ sel.value = 'OTRO'; }
  if(desc){
    desc.textContent = valor.trim()
      ? 'Se usará el tipo de contrato escrito manualmente.'
      : (obtenerNombreTipoContrato(sel ? sel.value : '') || 'Si escribe aquí, se usa en lugar del desplegable.');
  }
}

function _ciiuMatches(term){
  var t=(term||'').toLowerCase().trim();
  var keys=Object.keys(CATALOGOS.ciiu||{});
  if(!t) return keys.filter(function(k){return k.indexOf('.')===-1;}).slice(0,30);
  var out=[];
  keys.forEach(function(k){
    var nombre=String(CATALOGOS.ciiu[k]||'');
    var cod=String(k);
    var hay = cod.toLowerCase().indexOf(t)!==-1 || nombre.toLowerCase().indexOf(t)!==-1;
    if(hay) out.push({codigo:cod,nombre:nombre,score:(cod.toLowerCase().indexOf(t)===0?0:1)});
  });
  out.sort(function(a,b){return a.score-b.score || a.codigo.localeCompare(b.codigo);});
  return out.slice(0,40);
}
function seleccionarCIIU(codigo,nombre){
  var hid=document.getElementById('e-ciiu');
  var inp=document.getElementById('e-ciiu-buscar');
  var lista=document.getElementById('e-ciiu-lista');
  var res=document.getElementById('e-ciiu-res');
  if(hid) hid.value=codigo||'';
  if(inp) inp.value=codigo? (codigo+' - '+nombre) : '';
  if(lista){ lista.style.display='none'; lista.innerHTML=''; }
  if(res) res.textContent = codigo ? ('Seleccionado: '+codigo) : '';
}
function buscarCIIUModal(term){
  var lista=document.getElementById('e-ciiu-lista');
  var res=document.getElementById('e-ciiu-res');
  var hid=document.getElementById('e-ciiu');
  if(!lista) return;
  var t=(term||'').trim();
  if(hid) hid.value = t; // permite escribir manual; se reemplaza al seleccionar
  var matches=_ciiuMatches(t);
  if(!matches.length){
    lista.style.display='block';
    lista.innerHTML='<div style="padding:10px 12px;font-size:12px;color:var(--mut)">Sin resultados para "'+escCiiu(t)+'"</div>';
    if(res) res.textContent='0 resultado(s)';
    return;
  }
  lista.style.display='block';
  lista.innerHTML=matches.map(function(m){
    var cod=m.codigo||m;
    var nombre=m.nombre||CATALOGOS.ciiu[cod]||'';
    var label=(cod+' - '+nombre);
    return '<button type="button" class="ciiu-opt" data-cod="'+escCiiu(cod)+'" data-nom="'+escCiiu(nombre)+'" style="display:block;width:100%;text-align:left;padding:8px 10px;border:0;border-bottom:1px solid #eef2ee;background:#fff;cursor:pointer;font-size:12px;color:var(--texto)">'+escCiiu(label)+'</button>';
  }).join('');
  if(res) res.textContent=matches.length+' resultado(s). Clic para seleccionar.';
  lista.querySelectorAll('.ciiu-opt').forEach(function(btn){
    btn.addEventListener('mousedown', function(ev){ ev.preventDefault(); seleccionarCIIU(this.getAttribute('data-cod'), this.getAttribute('data-nom')); });
    btn.addEventListener('mouseover', function(){ this.style.background='var(--verde-bg)'; });
    btn.addEventListener('mouseout', function(){ this.style.background='#fff'; });
  });
}
function escCiiu(s){ return String(s||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
function initCIIU(valor){
  var hid=document.getElementById('e-ciiu');
  var inp=document.getElementById('e-ciiu-buscar');
  var lista=document.getElementById('e-ciiu-lista');
  if(!inp) return;
  var v=(valor||'').trim();
  if(hid) hid.value=v;
  if(v && CATALOGOS.ciiu && CATALOGOS.ciiu[v]){ inp.value=v+' - '+CATALOGOS.ciiu[v]; }
  else { inp.value=v; }
  if(lista) lista.style.display='none';
  inp.onfocus=function(){ buscarCIIUModal(this.value); };
  inp.onblur=function(){ setTimeout(function(){ if(lista) lista.style.display='none'; }, 150); };
}

function guardarTrabajador(){
  var get = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ''; };

  var documento = get('emp-documento');
  var nombres = get('emp-nombre');
  var salario = Number(get('emp-salario')) || 0;

  var cargo = get('cargo-select');
  if(cargo === 'MANUAL'){ cargo = get('cargo-manual'); }

  var contrato = get('contrato-manual') || get('contrato-select');

  var ciiu = get('ciiu-seleccionado');
  var eps = get('emp-eps');
  var fondo = get('emp-fondo');
  var caja = get('emp-caja');
  var arl = get('emp-arl');
  var fechaIngreso = get('emp-fecha-ingreso');
  var tipo = get('emp-tipo') || 'Administrativo';
  var riesgo = get('emp-riesgo') || 'Riesgo I';
  var fechaFin = get('emp-fecha-fin');
  var diaDescanso = Number(get('emp-dia-descanso')) || 0;
  var auxModo = get('emp-aux-modo') || 'auto';
  var integralEl = document.getElementById('emp-integral');
  var integral = integralEl ? integralEl.checked : false;

  if(!documento || !nombres || !cargo || !salario){
    alert('Por favor complete los campos obligatorios: documento, nombres, cargo y salario.');
    return;
  }

  var empleadoData = {
    id: documento,
    documento: documento,
    nombre: nombres,
    cargo: cargo,
    ciiu: ciiu,
    salario: salario,
    salario_base: salario,
    contrato: contrato,
    tipo_contrato: contrato,
    eps: eps,
    fondo: fondo,
    caja: caja,
    arl: arl,
    fecha_ingreso: fechaIngreso,
    fecha_fin: fechaFin,
    riesgo: riesgo,
    tipo: tipo,
    dia_descanso: diaDescanso,
    aux_modo: auxModo,
    integral: integral
  };

  if (typeof S !== 'undefined' && Array.isArray(S.empleados)) {
    var existente = S.empleados.find(function(e){ return e.documento === documento || e.id === documento; });
    if (existente) { Object.assign(existente, empleadoData); }
    else { S.empleados.push(empleadoData); }
    if (typeof guardar === 'function') { guardar(); }
    alert('Empleado ' + documento + ' guardado correctamente.');
    if (typeof ir === 'function') { ir('inicio'); }
  } else {
    try {
      var owner = (window.NOMISENA_USER && window.NOMISENA_USER.id) ? String(window.NOMISENA_USER.id) : 'anon';
      var key = 'nomisena_v4__u_' + owner + '__emp';
      var empleados = JSON.parse(localStorage.getItem(key) || '[]');
      var idx = empleados.findIndex(function(e){ return e.id === documento; });
      if (idx >= 0) { Object.assign(empleados[idx], empleadoData); }
      else { empleados.push(empleadoData); }
      localStorage.setItem(key, JSON.stringify(empleados));
      alert('Empleado ' + documento + ' guardado correctamente.');
    } catch(e) {
      alert('Error al guardar: ' + e.message);
    }
  }
}

function inicializarFormularioTrabajador(){
  filtrarCIIU('');
  var cargoSel = document.getElementById('cargo-select');
  if(cargoSel && cargoSel.value){ cargarFunciones(cargoSel.value); }
  var contratoSel = document.getElementById('contrato-select');
  if(contratoSel){ alCambiarContrato(contratoSel.value); }
}

document.addEventListener('DOMContentLoaded', inicializarFormularioTrabajador);
