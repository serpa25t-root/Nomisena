import json
import os
import re
from django.http import Http404, HttpResponse, JsonResponse
from django.shortcuts import redirect
from django.conf import settings
from django.middleware.csrf import get_token
from django.urls import reverse
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods
from django.utils.html import escape
from django.contrib.auth.decorators import login_required
from .models import Empresa


def _build_auth_block(request):
    if request.user.is_authenticated:
        perfil = getattr(request.user, 'perfil', None)
        rol = perfil.get_rol_display() if perfil else ('Administrador' if request.user.is_superuser else 'Usuario')
        nombre = request.user.get_full_name() or request.user.username or request.user.email or 'Usuario'
        logout_url = reverse('account_logout')
        csrf = get_token(request)
        return f"""
    <div style=\"margin-top:10px;padding:10px 10px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(255,255,255,.08)\">
      <div style=\"font-size:10px;color:rgba(255,255,255,.62);letter-spacing:.4px;text-transform:uppercase;font-weight:800\">Sesión activa</div>
      <div style=\"margin-top:4px;font-size:12px;color:#fff;font-weight:800;line-height:1.3\">{escape(nombre)}</div>
      <div style=\"margin-top:2px;font-size:10px;color:rgba(255,255,255,.72)\">{escape(str(rol))}</div>
      <form method=\"post\" action=\"{logout_url}\" style=\"margin-top:8px\" onsubmit=\"return window.cerrarSesionNomisena?window.cerrarSesionNomisena(event):true\">
        <input type=\"hidden\" name=\"csrfmiddlewaretoken\" value=\"{csrf}\">
        <input type=\"hidden\" name=\"next\" value=\"{reverse('account_login')}\">
        <button type=\"submit\" class=\"btn btn-sm btn-full\" style=\"background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.28);color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;gap:6px\">
          <svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" style=\"width:14px;height:14px;flex:0 0 14px\"><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"/><polyline points=\"16 17 21 12 16 7\"/><line x1=\"21\" y1=\"12\" x2=\"9\" y2=\"12\"/></svg>
          Cerrar sesión
        </button>
      </form>
    </div>"""
    login_url = reverse('account_login')
    return f"""
    <div style=\"margin-top:10px;padding:10px 10px;border:1px solid rgba(255,255,255,.14);border-radius:10px;background:rgba(255,255,255,.08)\">
      <div style=\"font-size:11px;color:rgba(255,255,255,.78);margin-bottom:8px\">No has iniciado sesión</div>
      <a href=\"{login_url}\" class=\"btn btn-sm btn-full\" style=\"display:flex;align-items:center;justify-content:center;gap:6px;text-decoration:none;background:#2db340;color:#fff;font-size:11px\">
        <svg class=\"ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" style=\"width:14px;height:14px;flex:0 0 14px\"><path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\"/><polyline points=\"10 17 15 12 10 7\"/><line x1=\"15\" y1=\"12\" x2=\"3\" y2=\"12\"/></svg>
        Iniciar sesión
      </a>
    </div>"""


def _build_supabase_config():
    url = os.environ.get('SUPABASE_URL', '')
    publishable = os.environ.get('SUPABASE_PUBLISHABLE_KEY', '') or os.environ.get('SUPABASE_ANON_KEY', '')
    bucket = os.environ.get('SUPABASE_STORAGE_BUCKET', 'logos-empresa')
    config = {
        'url': '' if 'TU-PROYECTO' in url else url,
        'publishableKey': publishable,
        'bucket': bucket,
    }
    return '<script>window.NOMISENA_SUPABASE=' + json.dumps(config, ensure_ascii=False).replace('<', '\\u003c') + ';</script>'


def _build_user_context(request):
    csrf = get_token(request)
    if not request.user.is_authenticated:
        return '<script>window.NOMISENA_USER=null;window.NOMISENA_CSRF=' + json.dumps(csrf) + ';</script>'
    perfil = getattr(request.user, 'perfil', None)
    payload = {
        'id': request.user.id,
        'email': (request.user.email or '').strip().lower(),
        'username': request.user.username or '',
        'nombre': (request.user.get_full_name() or request.user.username or request.user.email or 'Usuario'),
        'rol': (perfil.get_rol_display() if perfil else ('Administrador' if request.user.is_superuser else 'Usuario')),
    }
    return '<script>window.NOMISENA_USER=' + json.dumps(payload, ensure_ascii=False).replace('<', '\\u003c') + ';window.NOMISENA_CSRF=' + json.dumps(csrf) + ';</script>'


@login_required
@never_cache
def home(request):
    """Vista principal que sirve la aplicación NOMISENA v4."""
    html_path = os.path.join(settings.BASE_DIR, 'templates', 'NOMISENA_V4_2026.html')

    try:
        with open(html_path, 'r', encoding='utf-8') as f:
            html_content = f.read()
    except FileNotFoundError:
        raise Http404("Archivo HTML original no encontrado")

    auth_block = _build_auth_block(request)
    html_content = html_content.replace('<!--AUTH_BLOCK-->', auth_block, 1)
    html_content = html_content.replace('<!--SUPABASE_CONFIG-->', _build_supabase_config() + _build_user_context(request), 1)
    return HttpResponse(html_content, content_type='text/html; charset=utf-8')


def _empresa_del_usuario(user):
    empresa = Empresa.objects.filter(owner=user).order_by('id').first()
    if empresa:
        return empresa
    perfil = getattr(user, 'perfil', None)
    if perfil and getattr(perfil, 'empresa_id', None):
        empresa = perfil.empresa
        if empresa and empresa.owner_id is None:
            empresa.owner = user
            empresa.save(update_fields=['owner'])
        if empresa and empresa.owner_id == user.id:
            return empresa
    return Empresa.objects.create(owner=user, nombre='')


ALLOWED_LOGO_EXT = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
}
MAX_LOGO_BYTES = 2 * 1024 * 1024



def _logo_url(request, empresa):
    if not empresa or not empresa.logo:
        return None
    try:
        url = empresa.logo.url
    except Exception:
        return None
    return request.build_absolute_uri(url) if request else url


@login_required
@require_http_methods(['GET', 'POST'])
def api_empresa_apariencia(request):
    empresa = _empresa_del_usuario(request.user)
    if request.method == 'GET':
        return JsonResponse({
            'ok': True,
            'nombre': empresa.nombre or '',
            'color_fondo': empresa.color_fondo or '',
            'logo_url': _logo_url(request, empresa),
        })
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except Exception:
        payload = request.POST
    nombre = payload.get('nombre')
    color_fondo = payload.get('color_fondo')
    campos = []
    if nombre is not None:
        empresa.nombre = str(nombre).strip()[:200]
        campos.append('nombre')
    if color_fondo is not None:
        empresa.color_fondo = str(color_fondo).strip()[:20]
        campos.append('color_fondo')
    if campos:
        empresa.save(update_fields=campos)
    return JsonResponse({
        'ok': True,
        'nombre': empresa.nombre or '',
        'color_fondo': empresa.color_fondo or '',
        'logo_url': _logo_url(request, empresa),
    })


@login_required
@require_http_methods(['POST'])
def api_empresa_logo(request):
    archivo = request.FILES.get('logo')
    if not archivo:
        return JsonResponse({'ok': False, 'mensaje': 'No se recibió ningún archivo.'}, status=400)
    nombre = (getattr(archivo, 'name', '') or '').lower()
    ext = os.path.splitext(nombre)[1]
    content_type = (getattr(archivo, 'content_type', '') or '').split(';', 1)[0].strip().lower()
    expected_ct = ALLOWED_LOGO_EXT.get(ext)
    if not expected_ct or content_type != expected_ct:
        return JsonResponse({'ok': False, 'mensaje': 'Formato no admitido. Usa PNG, JPG, SVG o WebP.'}, status=400)
    if archivo.size > MAX_LOGO_BYTES:
        return JsonResponse({'ok': False, 'mensaje': 'La imagen debe pesar menos de 2 MB.'}, status=400)
    empresa = _empresa_del_usuario(request.user)
    if empresa.logo:
        try:
            empresa.logo.delete(save=False)
        except Exception:
            pass
    empresa.logo = archivo
    empresa.save(update_fields=['logo'])
    return JsonResponse({'ok': True, 'url': _logo_url(request, empresa), 'mensaje': 'Logo guardado en tu cuenta.'})


def _strip_template_tags(content):
    """Remove Django template tags ({% ... %} and {# #}) from HTML content."""
    # Remove {# comments #}
    content = re.sub(r'{#.*?#}', '', content, flags=re.DOTALL)
    # Remove {% ... %} tags (including the percent signs)
    content = re.sub(r'\{%.*?%\}', '', content, flags=re.DOTALL)
    # Clean up multiple blank lines
    content = re.sub(r'\n\n+\n', '\n\n', content)
    return content


@login_required
def modulo(request, modulo_name):
    """Vista para mostrar los diferentes módulos de la aplicación."""
    if modulo_name == 'normas':
        return redirect('/#normas')
    modulo_map = {
        "inicio": "inicio.html",
        "empresa": "empresa.html",
        "personal": "personal.html",
        "novedades": "novedades.html",
        "nomina": "nomina.html",
        "desprendible": "desprendible.html",
        "prestaciones": "prestaciones.html",
        "liquidacion": "liquidacion.html",
        "ejemplo": "ejemplo.html",
        "normas": "normas.html",
    }

    template_name = modulo_map.get(modulo_name)
    if template_name:
        try:
            template_path = os.path.join(settings.BASE_DIR, 'templates', template_name)
            with open(template_path, 'r', encoding='utf-8') as f:
                template_content = f.read()
            # Strip Django template tags to get raw HTML
            raw_html = _strip_template_tags(template_content)
            return HttpResponse(raw_html, content_type='text/html; charset=utf-8')
        except FileNotFoundError:
            return HttpResponse("Template file not found", status=404)
        except Exception as e:
            return HttpResponse(f"Error loading template: {e}", status=500)
    else:
        raise Http404("Módulo no encontrado")