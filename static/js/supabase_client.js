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

// Nunca persistir contraseñas del portal de empleados en localStorage ni en Supabase.
function sanearEstado(estado) {
  if (!estado || typeof estado !== 'object') return estado;
  try {
    const copia = JSON.parse(JSON.stringify(estado));
    if (Array.isArray(copia.empleados)) {
      copia.empleados.forEach((e) => {
        if (e && e.acceso && typeof e.acceso === 'object') delete e.acceso.password;
      });
    }
    return copia;
  } catch (e) {
    return estado;
  }
}

// Cifrado AES-GCM del estado antes de subirlo a Supabase. La clave por
// usuario llega derivada del servidor (window.NOMISENA_USER.stateKey).
function b64ABytes(texto) {
  const norm = String(texto || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = '='.repeat((4 - (norm.length % 4)) % 4);
  const bin = atob(norm + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesAB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

async function claveEstado() {
  const raw = (window.NOMISENA_USER && window.NOMISENA_USER.stateKey) || '';
  if (!raw || !window.crypto || !window.crypto.subtle) return null;
  return window.crypto.subtle.importKey(
    'raw', b64ABytes(raw), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']
  );
}

async function cifrarEstado(estado) {
  const limpio = sanearEstado(estado);
  const key = await claveEstado();
  if (!key) throw new Error('Cifrado no disponible en este navegador.');
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const plano = new TextEncoder().encode(JSON.stringify(limpio));
  const cifrado = await window.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plano);
  return { __enc: 'v1', iv: bytesAB64(iv), data: bytesAB64(new Uint8Array(cifrado)) };
}

async function descifrarEstado(estado) {
  if (!estado || typeof estado !== 'object') return null;
  if (estado.__enc !== 'v1') return sanearEstado(estado);
  const key = await claveEstado();
  if (!key) throw new Error('No se pudo descifrar el estado.');
  const plano = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: b64ABytes(estado.iv) },
    key,
    b64ABytes(estado.data)
  );
  return sanearEstado(JSON.parse(new TextDecoder().decode(plano)));
}

async function subirEstadoCifrado(sb, user, estadoSeguro, extra) {
  const sobre = await cifrarEstado(estadoSeguro);
  const fila = {
    user_id: user.id,
    estado: sobre,
    nombre_empresa: String((estadoSeguro.params && estadoSeguro.params.empresa) || ''),
    logo_url: (estadoSeguro.branding && estadoSeguro.branding.logo) || null,
    color_fondo: (estadoSeguro.branding && estadoSeguro.branding.fondo) || null,
    updated_at: new Date().toISOString(),
  };
  if (extra) Object.assign(fila, extra);
  const { error } = await sb.from(TABLA).upsert(fila);
  if (error) throw error;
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
    localStorage.setItem(lsKey(), JSON.stringify(sanearEstado(estado)));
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
      const estadoSeguro = await descifrarEstado(data.estado);
      if (!estadoSeguro) return { ok: false, motivo: 'error', estado: null };
      guardarRespaldoLocal(estadoSeguro);
      // Migrar automáticamente estados antiguos guardados en texto plano.
      if (data.estado.__enc !== 'v1') {
        try { await subirEstadoCifrado(sb, user, estadoSeguro); } catch (e) {}
      }
      return { ok: true, estado: estadoSeguro, migrado: false };
    }
    // Solo migrar estado local si pertenece explícitamente al mismo dueño actual.
    const local = estadoLocal();
    const owner = ownerId();
    if (local && owner && String(owner) === String((window.NOMISENA_USER && window.NOMISENA_USER.id) || owner)) {
      const localSeguro = sanearEstado(local);
      await subirEstadoCifrado(sb, user, localSeguro, { migrado_local: true });
      return { ok: true, estado: localSeguro, migrado: true };
    }
    return { ok: true, estado: null, migrado: false };
  } catch (e) {
    return { ok: false, motivo: 'error', error: e, estado: null };
  }
}

async function guardarEstado(estado) {
  const estadoSeguro = sanearEstado(estado);
  guardarRespaldoLocal(estadoSeguro);
  const sb = getCliente();
  if (!sb) return { ok: false, motivo: 'sin-configuracion' };
  const user = await usuarioActual();
  if (!user) return { ok: false, motivo: 'sin-sesion' };
  try {
    await subirEstadoCifrado(sb, user, estadoSeguro);
    return { ok: true };
  } catch (e) {
    return { ok: false, motivo: 'error', error: e };
  }
}

const TIPOS = ['image/png', 'image/jpeg', 'image/webp'];
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

async function firmaLogoValida(file, tipo) {
  try {
    const buf = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (tipo === 'image/png') {
      return buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
        && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a;
    }
    if (tipo === 'image/jpeg') {
      return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    }
    if (tipo === 'image/webp') {
      const ascii = String.fromCharCode.apply(null, buf);
      return ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP';
    }
    return false;
  } catch (e) {
    return false;
  }
}

async function subirLogo(file) {
  const sb = getCliente();
  if (!sb) return { ok: false, motivo: 'sin-configuracion', mensaje: 'Supabase no está configurado.' };
  const user = await usuarioActual();
  if (!user) return { ok: false, motivo: 'sin-sesion', mensaje: 'No hay sesión de Supabase activa. Inicia sesión en la aplicación y vuelve a intentarlo.' };
  const tipo = TIPOS.includes(file.type)
    ? file.type
    : (!file.type && /\.(png|jpe?g|webp)$/i.test(file.name || '')
        ? 'image/' + (/\.webp$/i.test(file.name) ? 'webp' : /\.jpe?g$/i.test(file.name) ? 'jpeg' : 'png')
        : '');
  if (!tipo) return { ok: false, motivo: 'formato', mensaje: 'Formato no admitido. Usa PNG, JPG o WebP.' };
  if (file.size > 2 * 1024 * 1024) return { ok: false, motivo: 'tamanio', mensaje: 'La imagen debe pesar menos de 2 MB.' };
  if (!(await firmaLogoValida(file, tipo))) {
    return { ok: false, motivo: 'formato', mensaje: 'El archivo no es una imagen válida del formato indicado.' };
  }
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
