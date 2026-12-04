// NOMISENA v4 - Application Initialization
// This file initializes the application and sets up global state

document.addEventListener('DOMContentLoaded', function() {
    // Initialize NOMISENA global object if not already loaded
    window.NM = window.NM || {};
    
    // Initialize module state
    window.ACT = 'inicio';
    window.S = window.S || {
        params: {},
        empleados: {},
        novedades: {},
        periodo: {desde: '', hasta: ''},
        pendientes: [],
        historial: [],
        empSel: null,
        normas: {},
        prestTipo: {},
        prestCorte: {},
        prestVar: {},
        liq: {},
        desp: {}
    };
    
    // Cargar datos desde el template Django
    var nmParams = {{ nm_params|safe }};
    var nmNovs = {{ nm_novs|safe }};
    
    if (nmParams) {
        window.NM.params = nmParams;
    }
    if (nmNovs) {
        window.NM.NOVS = nmNovs;
    }
    
    // Initialize with default PARAMS from HTML if not set
    if (Object.keys(window.NM.params).length === 0) {
        window.NM.params = {
            empresa: '',
            nit: '',
            anio: 2026,
            smlv: 1750905,
            aux_transp: 249095,
            uvt: 52374,
            horas_semana: 42,
            horas_mes: 210,
            horas_dia: 7,
            dias_mes: 30,
            pct_salud_emp: 4,
            pct_pension_emp: 4,
            pct_salud_emp2: 8.5,
            pct_pension_emp2: 12,
            pct_sena: 2,
            pct_icbf: 3,
            pct_caja: 4,
            pct_ces: 8.33,
            pct_int_ces: 12,
            riesgo_1: 0.522,
            riesgo_2: 1.044,
            riesgo_3: 2.436,
            riesgo_4: 4.35,
            riesgo_5: 6.96,
            aux_tope_smlv: 2,
            ibc_tope_smlv: 25,
            ns_pct: 40,
            exon_tope_smlv: 10,
            noexon_tope_smlv: 0,
            integral_ibc_pct: 70,
            integral_min_smlv: 13,
            apoyo_lectiva_pct: 75,
            dias_sem_lab: 6,
            he_max_sem: 12,
            fijo_max_anios: 4,
            inc_eps_pct: 66.67,
            inc_50_pct: 50,
            inc_arl_pct: 100,
            vac_dias_anio: 15,
            ind_min_dias: 15,
            ind_tope_smlv: 10,
            ind_bajo_ini: 30,
            ind_bajo_sig: 20,
            ind_alto_ini: 20,
            ind_alto_sig: 15,
            ret_viv_uvt: 100,
            ret_prep_uvt: 16,
            ret_dep_uvt: 32,
            ret_dep_pct: 10,
            ret_afc_pct: 30,
            ret_afc_uvt: 3800,
            ret_ex_pct: 25,
            ret_ex_uvt: 790,
            ret_lim_pct: 40,
            ret_lim_uvt: 1350,
            tabla_fsp: [[4, false, 0], [16, false, 1], [17, true, 1.2], [18, true, 1.4], [19, true, 1.6]],
            tabla_ret: [[95, 19, 0], [150, 28, 10], [360, 33, 69], [640, 35, 162], [945, 37, 268]]
        };
    }
    
    // Cargar logo base64
    var logoBase64 = '{{ logo_base64|safe }}';
    if (logoBase64) {
        window.NM.LOGO = logoBase64;
    }
    
    // Cargar plantilla Excel
    var plantillaBase64 = '{{ plantilla_base64|safe }}';
    if (plantillaBase64) {
        window.PLANTILLA = plantillaBase64;
    }
    
    // Cargar módulos
    initDashboard();
    initNavigation();
});

function initDashboard() {
    // Initialize dashboard module
    console.log('NOMISENA v4 Dashboard initialized');
}

function initNavigation() {
    // Initialize navigation
    var navLinks = document.querySelectorAll('.sidebar .nb');
    navLinks.forEach(function(link) {
        link.addEventListener('click', function() {
            var frameId = this.getAttribute('data-frame');
            if (frameId) {
                changeFrame(frameId);
            }
        });
    });
}

function changeFrame(frameId) {
    // Change active frame
    var frames = document.querySelectorAll('.frame');
    frames.forEach(function(frame) {
        frame.classList.remove('active');
    });
    
    var targetFrame = document.getElementById('f-' + frameId);
    if (targetFrame) {
        targetFrame.classList.add('active');
    }
    
    // Update active nav link
    var navLinks = document.querySelectorAll('.sidebar .nb');
    navLinks.forEach(function(link) {
        link.classList.remove('act');
        if (link.getAttribute('data-frame') === frameId) {
            link.classList.add('act');
        }
    });
}
