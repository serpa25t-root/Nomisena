import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CFG = window.NOMISENA_SUPABASE || {};
const URL_SUPABASE = CFG.url || '';
const CLAVE_PUBLICA = CFG.publishableKey || '';
const BUCKET = CFG.bucket || 'logos-empresa';
const TABLA = 'estado_app';
const LS_BASE = 'nomisena_v4';
const LS_OWNER_KEY = 'nomisena_v4_owner';

let cliente = null;

function configurado() {
  return Boolean(URL_SUPABASE && CLAVE_PUBLICA && !URL_SUPABASE.includes('TU-PROYECTO'));
}

function getCliente() {
  if (!configurado()) return null;
  if (!cliente) cliente = createClient(URL_SUPABASE, CLAVE_PUBLICA);
  return cliente;
}

function ownerId() {
  try {
    if (window.NOMISENA_USER && window.NOMISENA_USER.id) return String(window.NOMISENA_USER.id);
    return localStorage.getItem(LS_OWNER_KEY) || '';
  } catch (e) { return ''; }
}
function lsKey() {
  const id = ownerId();
  return id ? `${LS_BASE}__u_${id}` : LS_BASE;
}
function limpiarLocalNomisena() {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (!k) continue;
      var kl = k.toLowerCase(); if (k === LS_BASE || k.indexOf(LS_BASE + '__') === 0 || k === LS_OWNER_KEY || kl.indexOf('nomisena') === 0) localStorage.removeItem(k);
    }
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k && k.toLowerCase().indexOf('nomisena') === 0) sessionStorage.removeItem(k);
    }
  } catch (e) {}
}

async function asegurarSesion() {
  const sb = getCliente();
  if (!sb) return { ok: false, motivo: 'sin-configuracion' };
  try {
    const { data, error } = await sb.auth.getSession();
    if (error) throw error;
    if (data && data.session) return { ok: true, user: data.session.user };
    return { ok: false, motivo: 'sin-sesion' };
  } catch (e) {
    return { ok: false, motivo: 'error', error: e };
  }
}

async function iniciarSesionGoogle() {
  const sb = getCliente();
  if (!sb) return { ok: false, motivo: 'sin-configuracion' };
  try {
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname },
    });
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return { ok: false, motivo: 'error', error: e };
  }
}

async function usuarioActual() {
  const sb = getCliente();
  if (!sb) return null;
  try {
    const { data, error } = await sb.auth.getUser();
    return error ? null : (data && data.user) || null;
  } catch (e) {
    return null;
  }
}

async function cerrarSesion() {
  const sb = getCliente();
  limpiarLocalNomisena();
  if (!sb) return { ok: true };
  try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {}
  try { await sb.auth.signOut(); } catch (e) {}
  return { ok: true };
}

function estadoLocal() {
  try {
    return JSON.parse(localStorage.getItem(lsKey()) || 'null');
  } catch (e) {
    return null;
  }
}

function guardarRespaldoLocal(estado) {
  try {
    const id = ownerId();
    if (id) localStorage.setItem(LS_OWNER_KEY, id);
    localStorage.setItem(lsKey(), JSON.stringify(estado));
  } catch (e) {}
}

async function cargarEstado() {
  const sb = getCliente();
  if (!sb) return { ok: false, motivo: 'sin-configuracion', estado: null };
  const user = await usuarioActual();
  if (!user) return { ok: false, motivo: 'sin-sesion', estado: null };
  // Seguridad: no cargar datos locales de otro contexto; la nube es la fuente de verdad por usuario.
  try {
    const { data, error } = await sb.from(TABLA).select('estado').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    if (data && data.estado) {
      guardarRespaldoLocal(data.estado);
      return { ok: true, estado: data.estado, migrado: false };
    }
    // Solo migrar estado local si pertenece explícitamente al mismo dueño actual.
    const local = estadoLocal();
    const owner = ownerId();
    if (local && owner && String(owner) === String((window.NOMISENA_USER && window.NOMISENA_USER.id) || owner)) {
      const { error: upsertError } = await sb.from(TABLA).upsert({
        user_id: user.id,
        estado: local,
        nombre_empresa: String((local.params && local.params.empresa) || ''),
        logo_url: (local.branding && local.branding.logo) || null,
        color_fondo: (local.branding && local.branding.fondo) || null,
        migrado_local: true,
        updated_at: new Date().toISOString(),
      });
      if (upsertError) throw upsertError;
      return { ok: true, estado: local, migrado: true };
    }
    return { ok: true, estado: null, migrado: false };
  } catch (e) {
    return { ok: false, motivo: 'error', error: e, estado: null };
  }
}

async function guardarEstado(estado) {
  guardarRespaldoLocal(estado);
  const sb = getCliente();
  if (!sb) return { ok: false, motivo: 'sin-configuracion' };
  const user = await usuarioActual();
  if (!user) return { ok: false, motivo: 'sin-sesion' };
  try {
    const { error } = await sb.from(TABLA).upsert({
      user_id: user.id,
      estado: estado,
      nombre_empresa: String((estado.params && estado.params.empresa) || ''),
      logo_url: (estado.branding && estado.branding.logo) || null,
      color_fondo: (estado.branding && estado.branding.fondo) || null,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return { ok: true };
  } catch (e) {
    return { ok: false, motivo: 'error', error: e };
  }
}

const TIPOS = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'];
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/svg+xml': 'svg', 'image/webp': 'webp' };

async function subirLogo(file) {
  const sb = getCliente();
  if (!sb) return { ok: false, motivo: 'sin-configuracion', mensaje: 'Supabase no está configurado.' };
  const user = await usuarioActual();
  if (!user) return { ok: false, motivo: 'sin-sesion', mensaje: 'No hay sesión de Supabase activa. Inicia sesión en la aplicación y vuelve a intentarlo.' };
  const tipo = TIPOS.includes(file.type)
    ? file.type
    : (!file.type && /\.(png|jpe?g|svg|webp)$/i.test(file.name || '')
        ? 'image/' + (/\.svg$/i.test(file.name) ? 'svg+xml' : /\.webp$/i.test(file.name) ? 'webp' : /\.jpe?g$/i.test(file.name) ? 'jpeg' : 'png')
        : '');
  if (!tipo) return { ok: false, motivo: 'formato', mensaje: 'Formato no admitido. Usa PNG, JPG, SVG o WebP.' };
  if (file.size > 2 * 1024 * 1024) return { ok: false, motivo: 'tamanio', mensaje: 'La imagen debe pesar menos de 2 MB.' };
  const ruta = `${user.id}/${Date.now()}.${EXT[tipo]}`;
  try {
    const { error } = await sb.storage.from(BUCKET).upload(ruta, file, {
      contentType: tipo,
      upsert: true,
      cacheControl: '3600',
    });
    if (error) throw error;
    const { data } = sb.storage.from(BUCKET).getPublicUrl(ruta);
    return { ok: true, url: data.publicUrl };
  } catch (e) {
    return { ok: false, motivo: 'error', error: e, mensaje: (e && e.message) ? `No se pudo subir el logo a Supabase: ${e.message}` : 'No se pudo subir el logo a Supabase.' };
  }
}

window.NM_SUPABASE = {
  configurado,
  asegurarSesion,
  iniciarSesionGoogle,
  usuarioActual,
  cerrarSesion,
  cargarEstado,
  guardarEstado,
  subirLogo,
  limpiarLocalNomisena,
  bucket: BUCKET,
};
