// ═══ Pantallas de NOMISENA ═══
const LS_BASE='nomisena_v4',$=id=>document.getElementById(id);
const USUARIO_ACTUAL=(window.NOMISENA_USER&&String(window.NOMISENA_USER.id||'').trim())?window.NOMISENA_USER:null;
const LS_OWNER_KEY='nomisena_v4_owner';
const LS=USUARIO_ACTUAL?`${LS_BASE}__u_${String(USUARIO_ACTUAL.id)}`:LS_BASE;
const vacio=()=>({params:JSON.parse(JSON.stringify(NM.PARAMS)),empleados:[],novedades:{},periodo:NM.periodo('quincenal',hoy()),pendientes:[],historial:[],empSel:null,normas:null,branding:{logo:null,fondo:null},prestTipo:'prima',prestCorte:'',prestVar:{},liq:null,desp:null});
function hoy(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
let S=vacio(),ACT='inicio';
const fmt=v=>{const r=Math.round(+v||0);return(r<0?'-':'')+'$ '+Math.abs(r).toLocaleString('es-CO')};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fF=f=>{if(!f)return'';const[y,m,d]=f.split('-');return`${d}/${m}/${y}`};
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const TIPOS={injustificada:'Falta sin justa causa',permiso_nr:'Permiso o licencia no remunerada',suspension:'Suspensión disciplinaria'};
function limpiarEstadoLocalNomisena(){try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(!k)continue;var kl=k.toLowerCase(); if(k===LS_BASE||k.indexOf(LS_BASE+'__')===0||k===LS_OWNER_KEY||kl.indexOf('nomisena')===0)localStorage.removeItem(k);}for(let i=sessionStorage.length-1;i>=0;i--){const k=sessionStorage.key(i);if(k&&k.indexOf('nomisena_')===0)sessionStorage.removeItem(k);}}catch(e){}}
function asegurarAislamientoUsuario(){try{const owner=USUARIO_ACTUAL?String(USUARIO_ACTUAL.id):'';const prev=localStorage.getItem(LS_OWNER_KEY)||'';if(prev&&owner&&prev!==owner)limpiarEstadoLocalNomisena();if(prev&&!owner)limpiarEstadoLocalNomisena();if(owner)localStorage.setItem(LS_OWNER_KEY,owner);}catch(e){}}
function guardar(){try{localStorage.setItem(LS,JSON.stringify({params:S.params,empleados:S.empleados,novedades:S.novedades,periodo:S.periodo,pendientes:S.pendientes,historial:S.historial,empSel:S.empSel,branding:S.branding,normas:S.normas}))}catch(e){}}
function logoSrc(){return (S.branding&&S.branding.logo)||(typeof LOGO!=='undefined'?LOGO:'')}
function nombreEmpresa(){return String((S.params&&S.params.empresa)||'').trim()}
function nombreMarca(){return nombreEmpresa()||'NOMISENA'}
function aplicarBranding(){try{const b=S.branding||{};if(b.fondo)document.documentElement.style.setProperty('--fondo',b.fondo);else document.documentElement.style.removeProperty('--fondo');const logo=b.logo||(typeof LOGO!=='undefined'?LOGO:'');document.querySelectorAll('[data-logo]').forEach(i=>{i.src=logo});document.querySelectorAll('[data-logo-prev]').forEach(i=>{i.src=logo});const nombre=nombreMarca();document.querySelectorAll('[data-brand-name]').forEach(el=>{el.textContent=nombre;el.title=nombre+' · Clic para cambiar el nombre de la empresa'})}catch(e){}}
function cargar(){try{asegurarAislamientoUsuario();const d=JSON.parse(localStorage.getItem(LS)||'null');if(d&&typeof d==='object')S={...vacio(),...d,params:{...JSON.parse(JSON.stringify(NM.PARAMS)),...(d.params||{})}};else S=vacio();migrar(S.novedades,S.periodo)}catch(e){S=vacio();}}
// Convierte novedades guardadas con el formato anterior al de filas con fechas
function migrar(todas,per){
  Object.values(todas||{}).forEach(n=>{
    if(n.items)return;const it=[],d=per.desde,f=per.hasta,sm=(k,c)=>{const v=+n[c]||0;if(v)it.push({tipo:k,ini:d,fin:f,cant:v})},dias=(k,c)=>{const v=+n[c]||0;if(v)it.push({tipo:k,ini:d,fin:NM.sumaDias(d,v-1)})};
    (n.ausencias||[]).forEach(a=>it.push({tipo:a.tipo==='injustificada'?'falta':a.tipo,ini:a.fecha,fin:a.fecha}));
    dias('perm_rem','perm_rem');dias('inc_arl','inc_arl');dias('lic_mat','lic_mat');dias('vacaciones','vac_cal');
    const inc=(+n.inc_emp||0)+(+n.inc_eps||0)+(+n.inc_50||0);if(inc)it.push({tipo:'inc_eg',ini:d,fin:NM.sumaDias(d,inc-1)});
    ['horas_desc','he_d','he_n','he_dd','he_nd','rec_n','rec_dd','rec_nd','rec_ddc','rec_ndc','bonif','no_sal','embargo','libranza','coop','otros'].forEach(k=>sm(k,k));
    const c=(+n.com_base||0)*(+n.com_pct||0)/100;if(c)it.push({tipo:'comision',ini:d,fin:f,cant:c});
    n.items=it;
  });
}
const activos=()=>S.empleados.filter(e=>!e.retirado);
const novDe=id=>{const n=S.novedades[id]||(S.novedades[id]={items:[]});if(!n.items)n.items=[];return n};
const res=e=>NM.calc(e,NM.expandir(novDe(e.id).items,S.periodo,e,S.params),S.periodo,S.params,NM.ctxDe(S,e.id,S.periodo));
function ir(f){if(!document.getElementById('f-'+f)){window.location.href='/';return}ACT=f;document.querySelectorAll('.frame').forEach(x=>x.classList.toggle('active',x.id==='f-'+f));
  document.querySelectorAll('.nb').forEach(b=>b.classList.toggle('act',b.dataset.f===f));PINTA[f]();lado();cerrarMenu();window.scrollTo(0,0)}
document.addEventListener('click',ev=>{const b=ev.target.closest('.nb');if(b)ir(b.dataset.f)});
function abrirMenu(){document.body.classList.add('menu-open');const b=document.getElementById('btnMenu');if(b)b.setAttribute('aria-expanded','true');}
function cerrarMenu(){document.body.classList.remove('menu-open');const b=document.getElementById('btnMenu');if(b)b.setAttribute('aria-expanded','false');}
function toggleMenu(){document.body.classList.contains('menu-open')?cerrarMenu():abrirMenu();}
document.addEventListener('DOMContentLoaded',()=>{
  const btn=document.getElementById('btnMenu'); if(btn) btn.addEventListener('click',toggleMenu);
  const ov=document.getElementById('sideOverlay'); if(ov) ov.addEventListener('click',cerrarMenu);
  document.addEventListener('keydown',e=>{if(e.key==='Escape') cerrarMenu();});
  window.addEventListener('resize',()=>{if(window.innerWidth>760) cerrarMenu();});
});
function lado(){const p=S.params,$side=$('side');if(!$side)return;$side.innerHTML=`<strong onclick="typeof abrirBranding==='function'&&abrirBranding(true)" style="cursor:pointer" title="Cambiar nombre de la empresa">${esc(nombreMarca())}</strong><br>SMLMV: <strong>${fmt(p.smlv)}</strong><br>Jornada: <strong>${p.horas_semana}h/sem</strong><br>Exonerada: <strong>${p.exonerada}</strong>`}
const campo=(l,attrs,nota='')=>`<div><label><span class="fl">${l}</span><input class="inp inp-sm" ${attrs}/></label>${nota?`<p class="fn">${nota}</p>`:''}</div>`;
const sele=(l,attrs,ops,val,nota='')=>`<div><label><span class="fl">${l}</span><select class="inp inp-sm" ${attrs}>${ops.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(val)?' selected':''}>${esc(o[1])}</option>`).join('')}</select></label>${nota?`<p class="fn">${nota}</p>`:''}</div>`;
const ICONO={inicio:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/></svg>',empresa:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',personal:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',novedades:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',nomina:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>',desprendible:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18l-2-1-2 1-2-1-2 1-2-1-2 1-2-1Z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/></svg>',prestaciones:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M8 11h8"/><path d="M8 15h6"/></svg>',liquidacion:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h8"/></svg>',ejemplo:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/></svg>',normas:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18"/><path d="M6 21h12"/><path d="M5 7h14"/><path d="M5 7 2 14h6L5 7Z"/><path d="M19 7l-3 7h6l-3-7Z"/></svg>'};
function descargar(nombre,cont,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([cont],{type:tipo}));a.download=nombre;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

// ── Inicio ──
function pInicio(){
  const es=activos(),F=$('f-inicio'),per=S.periodo,p=S.params;
  const tit=`<div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Panel Principal</h1></div><p class="ps">${es.length} empleados · SMLMV: ${fmt(p.smlv)} · ${p.horas_semana}h/sem · Exonerada art. 114-1: ${p.exonerada} · Periodo ${fF(per.desde)} al ${fF(per.hasta)}</p>`;
  if(!es.length){F.innerHTML=tit+`<div class="sb"><div class="sbt">Para empezar</div><p style="font-size:13px;margin-bottom:10px">No hay empleados registrados. Revise los parámetros de su empresa y luego agregue a su gente.</p><div class="fila"><button class="btn" onclick="ir('empresa')">Ir a Parámetros</button><button class="btn btn-blue" onclick="ir('personal');abrirEmp()">Agregar empleado</button><button class="btn btn-blue" onclick="ir('ejemplo')">Ver ejemplo guiado</button></div></div>`;return}
  let T={dev:0,ded:0,neto:0,ap:0,prov:0,costo:0},filas='';
  es.forEach(e=>{const r=res(e);T.dev+=r.dev;T.ded+=r.ded;T.neto+=r.neto;T.ap+=r.seg+r.paraf;T.prov+=r.prov;T.costo+=r.costoReal;
    filas+=`<tr><td style="font-weight:700">${esc(e.nombre)}</td><td><span class="tag ${e.tipo==='Operativo'?'to':'ta'}">${esc(e.tipo||'Administrativo')}</span></td><td style="color:var(--azul)">${fmt(e.salario)}</td><td style="color:var(--azul-c)">${fmt(r.auxT)}</td><td style="color:var(--naranja)">${fmt(r.he)}</td><td style="color:var(--verde);font-weight:800">${fmt(r.dev)}</td><td style="color:var(--rojo)">${fmt(r.ded)}</td><td style="font-weight:800">${fmt(r.neto)}</td><td style="color:var(--morado)">${fmt(r.seg+r.paraf+r.prov)}</td><td style="color:var(--verde);font-weight:900">${fmt(r.costoReal)}</td></tr>`});
  const pen=S.pendientes.filter(x=>x.estado==='pendiente').length;
  const c=[['Empleados',es.length+'','var(--azul)'],['Total Devengado',fmt(T.dev),'var(--verde)'],['Neto a Pagar',fmt(T.neto),'var(--azul-c)'],['Costo Real Empresa',fmt(T.costo),'var(--morado)']];
  F.innerHTML=tit+`<div class="cards">${c.map(x=>`<div class="card"><div class="cl">${x[0]}</div><div class="cv" style="color:${x[2]}">${x[1]}</div></div>`).join('')}</div>${pen?`<div class="alert-warn">Hay ${pen} descanso(s) pendiente(s) por descontar en próximas nóminas.</div>`:''}
  <div class="tw"><table><thead><tr><th>Empleado</th><th>Tipo</th><th>Salario</th><th>Aux.T.</th><th>HH.EE.</th><th>Devengado</th><th>Deducciones</th><th>Neto</th><th>Aportes+Prov</th><th>Costo Real</th></tr></thead><tbody>${filas}</tbody></table>
  <div class="tf"><span>Devengado: <strong>${fmt(T.dev)}</strong></span><span>Deducciones: <strong>${fmt(T.ded)}</strong></span><span>Neto: <strong>${fmt(T.neto)}</strong></span><span>Aportes+Prov: <strong>${fmt(T.ap+T.prov)}</strong></span><span style="color:var(--verde)">Costo Real: <strong>${fmt(T.costo)}</strong></span></div></div>`;
}

// ── Dashboard ──
let charts={};
function pDashboard(){
  const sel=$('dash2-filtro-emp'),v=sel.value,es=activos();
  sel.innerHTML='<option value="todos">Todos</option>'+es.map(e=>`<option value="${esc(e.id)}"${e.id===v?' selected':''}>${esc(e.nombre.split(' ').slice(0,2).join(' '))}</option>`).join('');
  pintaGraficos();
}
function pintaGraficos(){
  const data=activos().map(e=>{const r=res(e);return{id:e.id,nombre:e.nombre.split(' ').slice(0,2).join(' '),dev:r.dev,neto:r.neto,paraf:r.seg+r.paraf,prov:r.prov,costo:r.costoReal,ded:r.ded}});
  const T=data.reduce((a,b)=>({dev:a.dev+b.dev,neto:a.neto+b.neto,paraf:a.paraf+b.paraf,prov:a.prov+b.prov,costo:a.costo+b.costo,ded:a.ded+b.ded}),{dev:0,neto:0,paraf:0,prov:0,costo:0,ded:0});
  const c=[['Total Devengado',T.dev,'var(--verde)'],['Total Neto',T.neto,'var(--azul-c)'],['Total Aportes',T.paraf,'var(--naranja)'],['Total Provisiones',T.prov,'var(--morado)'],['Costo Real Total',T.costo,'var(--verde)']];
  $('dash2-cards').innerHTML=c.map(x=>`<div class="card"><div class="cl">${x[0]}</div><div class="cv" style="color:${x[2]};font-size:14px">${fmt(x[1])}</div></div>`).join('');
  const pct=(a)=>T.dev>0?a/T.dev*100:0,pA=pct(T.paraf),pP=pct(T.prov),pT=pct(T.costo-T.dev),item=(l,v,c,b)=>`<div style="text-align:center;min-width:110px"><div style="font-size:${b?22:18}px;font-weight:900;color:${c}">${v.toFixed(1)}%</div><div style="font-size:10px;color:var(--mut)">${l}</div></div>`;
  $('dash2-pct-box').innerHTML=`<div style="font-size:13px;font-weight:800;color:var(--azul);min-width:260px">💡 Costo adicional del empleador<br><span style="font-size:11px;color:var(--mut);font-weight:400">sobre cada $ 100 devengado</span></div>`+item('Aportes',pA,'var(--naranja)')+item('Provisiones',pP,'var(--morado)')+item('Total carga empleador',pT,'var(--verde)',1)+`<div style="font-size:10px;color:var(--mut);border-left:2px solid var(--borde);padding-left:12px;line-height:1.7">Por cada <strong>$ 100</strong> que devenga el empleado,<br>la empresa paga <strong style="color:var(--verde);font-size:13px">$ ${(100+pT).toFixed(1)}</strong> en total</div>`;
  if(typeof Chart==='undefined')return;
  const f=$('dash2-filtro-emp').value,dm=f==='todos'?data:data.filter(d=>d.id===f),des=id=>{if(charts[id]){charts[id].destroy();delete charts[id]}};
  des('comp');charts.comp=new Chart($('chart-comp'),{type:'doughnut',data:{labels:['Neto pagado al empleado','Aportes del empleador','Provisiones prestaciones','Deducciones empleado'],datasets:[{data:[T.neto,T.paraf,T.prov,T.ded].map(Math.round),backgroundColor:['#1a8a2e','#e67e22','#9b59b6','#c0392b'],borderWidth:2}]},options:{plugins:{legend:{position:'bottom',labels:{font:{size:11}}}}}});
  des('desg');charts.desg=new Chart($('chart-desg'),{type:'bar',data:{labels:dm.map(d=>d.nombre),datasets:[{label:'Devengado',data:dm.map(d=>Math.round(d.dev)),backgroundColor:'#1a8a2e88',borderColor:'#1a8a2e',borderWidth:1.5},{label:'Costo Real empresa',data:dm.map(d=>Math.round(d.costo)),backgroundColor:'#e67e2288',borderColor:'#e67e22',borderWidth:1.5}]},options:{plugins:{legend:{position:'bottom'}},scales:{y:{ticks:{callback:v=>fmt(v)}}}}});
}

// ── Parámetros ──
function pEmpresa(){
  const p=S.params,n=(k,l,nota='')=>campo(l,`type="number" step="any" value="${p[k]}" oninput="setP('${k}',+this.value)"`,nota);
  const fT=(p.tabla_fsp||[]).map((f,i)=>`<tr><td><input class="celda" type="number" step="any" value="${f.hasta}" onchange="setT('tabla_fsp',${i},'hasta',+this.value)"/></td><td><select class="celda" onchange="setT('tabla_fsp',${i},'inc',this.value==='1')"><option value="1"${f.inc?' selected':''}>Sí</option><option value="0"${f.inc?'':' selected'}>No</option></select></td><td><input class="celda" type="number" step="any" value="${f.pct}" onchange="setT('tabla_fsp',${i},'pct',+this.value)"/></td><td class="no-print"><button class="btn btn-sm btn-red" onclick="delT('tabla_fsp',${i})">✕</button></td></tr>`).join('');
  const rT=(p.tabla_ret||[]).map((f,i)=>`<tr>${['desde','pct','suma'].map(k=>`<td><input class="celda" type="number" step="any" value="${f[k]}" onchange="setT('tabla_ret',${i},'${k}',+this.value)"/></td>`).join('')}<td class="no-print"><button class="btn btn-sm btn-red" onclick="delT('tabla_ret',${i})">✕</button></td></tr>`).join('');
  $('f-empresa').innerHTML=`<div class="fila ent"><div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Parámetros Legales ${p.anio}</h1></div><button class="btn btn-blue no-print" onclick="restaurarP()">↺ Restaurar valores de ley</button></div><p class="ps">Todo viene con la norma vigente a noviembre de 2026 y todo se puede cambiar si la ley cambia. Se guarda solo.</p>
  <div class="sb"><div class="sbt">Empresa</div><div class="g3">${campo('Nombre de la empresa (Razón Social)',`value="${esc(p.empresa)}" oninput="setP('empresa',this.value)"`)}${campo('NIT',`value="${esc(p.nit)}" oninput="setP('nit',this.value)"`)}${n('anio','Año')}</div></div>
  <div class="sb"><div class="sbt">Valores legales del año</div><div class="g4">${n('smlv','SMLMV ($)','Decreto 1469/2025 y 0159/2026')}${n('aux_transp','Aux. transporte ($)','Decreto 1470/2025')}${n('uvt','UVT ($)','Resolución DIAN 000238/2025')}${n('aux_tope_smlv','Tope auxilio (SMLMV)','Hasta 2 SMLMV')}${n('ibc_tope_smlv','Tope IBC (SMLMV)','25 SMLMV')}${n('ns_pct','Tope pagos no salariales %','Art. 30 Ley 1393/2010')}${n('integral_min_smlv','Salario integral mínimo (SMLMV)','13 SMLMV')}${n('integral_ibc_pct','IBC del salario integral %','70%')}</div></div>
  <div class="sb"><div class="sbt">⏱ Jornada</div><div class="g4">${n('horas_semana','Horas/semana','Máxima legal: 42')}${n('horas_mes','Horas/mes (divisor)','42 ÷ 6 × 30 = 210')}${n('horas_dia','Horas/día promedio')}${n('dias_mes','Días/mes','Mes comercial: 30')}${n('he_max_sem','Máx. horas extra/semana','12')}${n('dias_sem_lab','Días laborales de la semana','Para el descuento proporcional')}</div></div>
  <div class="sb" style="border-left:4px solid var(--ambar)"><div class="sbt">🏛 Exoneración — Art. 114-1 E.T.</div><div class="g3">${sele('¿Empresa exonerada?',`onchange="setP('exonerada',this.value);pEmpresa()"`,[['SI','SÍ — Exonerada'],['NO','NO — Paga todos los aportes']],p.exonerada)}${n('exon_tope_smlv','Exonerada: desde cuántos SMLMV sí paga','10 SMLMV o más')}${n('noexon_tope_smlv','No exonerada: desde cuántos SMLMV paga SENA e ICBF','0 = por todos, como dice la ley hoy')}</div><div class="alert-warn" style="margin:10px 0 0">${p.exonerada==='SI'?`<strong>Exonerada:</strong> no paga salud 8,5%, SENA ni ICBF por quien devenga menos de ${p.exon_tope_smlv} SMLMV. Por quien llega a ${p.exon_tope_smlv} SMLMV o más, paga los tres.`:'<strong>No exonerada:</strong> paga salud 8,5%, SENA e ICBF por todos sus empleados. Es el caso de fundaciones y asociaciones del art. 19 E.T. y de la persona natural con menos de dos empleados.'} Pensión, ARL y caja se pagan siempre.</div></div>
  <div class="sb" style="border-left:4px solid var(--azul-c)"><div class="sbt">Criterios de la empresa</div><div class="g4">${sele('Domingo en permiso no remunerado',`onchange="setP('dom_permiso',this.value)"`,[['completo','Descontar domingo completo'],['proporcional','Descontar proporcional'],['no','No descontar']],p.dom_permiso,'La falta injustificada siempre pierde el domingo.')}${sele('Pensión en licencia no remunerada',`onchange="setP('sln_pension',this.value)"`,[['SI','Empleador cotiza su parte'],['NO','No cotizar']],p.sln_pension,'Sin norma expresa en el sector privado.')}${sele('¿Practica retención en la fuente?',`onchange="setP('agente_ret',this.value)"`,[['SI','Sí, procedimiento 1'],['NO','No']],p.agente_ret)}${n('fijo_max_anios','Máximo término fijo (años)','Art. 46 CST')}</div></div>
  <div class="sb" style="border-left:4px solid var(--rojo)"><div class="sbt">🏥 Incapacidades</div><div class="g4">${sele('Pago días 1 y 2 (empresa)',`onchange="setP('inc_empresa_pct',+this.value)"`,[[0.6667,'66,67% (piso SMLMV/día)'],[1,'100% del salario diario']],p.inc_empresa_pct)}${n('inc_eps_pct','EPS días 3 a 90 %')}${n('inc_50_pct','EPS días 91 a 180 %')}${n('inc_arl_pct','ARL %')}</div></div>
  <div class="sb"><div class="sbt">🔒 Seguridad social</div><div class="g4">${n('pct_salud_emp','Salud empleado %')}${n('pct_pension_emp','Pensión empleado %')}${n('pct_salud_emp2','Salud empleador %')}${n('pct_pension_emp2','Pensión empleador %')}${n('riesgo_1','ARL Riesgo I %')}${n('riesgo_2','ARL Riesgo II %')}${n('riesgo_3','ARL Riesgo III %')}${n('riesgo_4','ARL Riesgo IV %')}${n('riesgo_5','ARL Riesgo V %')}</div></div>
  <div class="sb"><div class="sbt">Fondo de Solidaridad Pensional</div><div class="tw"><table><thead><tr><th>IBC hasta (SMLMV)</th><th>¿Incluye ese valor?</th><th>Porcentaje</th><th></th></tr></thead><tbody>${fT}</tbody></table></div><button class="btn btn-sm no-print" style="margin-top:8px" onclick="addT('tabla_fsp',{hasta:0,inc:true,pct:0})">+ Fila</button></div>
  <div class="sb"><div class="sbt">🏛 Parafiscales</div><div class="g3">${n('pct_sena','SENA %')}${n('pct_icbf','ICBF %')}${n('pct_caja','Caja de compensación %')}</div></div>
  <div class="sb"><div class="sbt">📋 Prestaciones e indemnización</div><div class="g4">${n('pct_ces','Provisión cesantías %')}${n('pct_int_ces','Int. cesantías anual %')}${n('pct_prima','Provisión prima %')}${n('pct_vac','Provisión vacaciones %')}${n('vac_dias_anio','Días hábiles de vacaciones/año')}${n('ind_min_dias','Indemnización mínima fijo y obra (días)')}${n('ind_tope_smlv','Indefinido: tope salario alto (SMLMV)')}${n('ind_bajo_ini','Bajo el tope: días 1er año')}${n('ind_bajo_sig','Bajo el tope: días años siguientes')}${n('ind_alto_ini','Sobre el tope: días 1er año')}${n('ind_alto_sig','Sobre el tope: días años siguientes')}${n('apoyo_lectiva_pct','Apoyo aprendiz etapa lectiva %')}</div></div>
  <div class="sb"><div class="sbt">⏰ Factores HH.EE. y recargos</div><p class="fn" style="margin-bottom:8px">Recargo en descanso obligatorio: 90% hasta el 30 de junio de 2027, luego 100%. <button class="btn btn-sm btn-blue" onclick="factor100()">Pasar a 100%</button></p><div class="g4">${n('f_he_d','H.E. Diurna')}${n('f_he_n','H.E. Nocturna')}${n('f_he_dd','H.E. Dom/Fest Diurna')}${n('f_he_nd','H.E. Dom/Fest Noct.')}${n('f_rec_n','Recargo Nocturno')}${n('f_rec_dd','Ocasional en dinero, diurno')}${n('f_rec_nd','Ocasional en dinero, nocturno')}${n('f_rec_ddc','Ocasional con compensatorio, diurno')}${n('f_rec_ndc','Ocasional con compensatorio, nocturno')}${n('f_rec_dh','Habitual, diurno')}${n('f_rec_nh','Habitual, nocturno')}</div></div>
  <div class="sb"><div class="sbt">Retención en la fuente — Procedimiento 1</div><div class="g4">${n('ret_viv_uvt','Vivienda (UVT/mes)')}${n('ret_prep_uvt','Prepagada (UVT/mes)')}${n('ret_dep_uvt','Dependientes (UVT/mes)')}${n('ret_dep_pct','Dependientes % ingreso')}${n('ret_afc_pct','AFC % ingreso')}${n('ret_afc_uvt','AFC (UVT/año)')}${n('ret_ex_pct','Renta exenta %')}${n('ret_ex_uvt','Renta exenta (UVT/año)')}${n('ret_lim_pct','Límite global %')}${n('ret_lim_uvt','Límite global (UVT/año)')}${n('ret_ind_uvt','Indemnización: ingreso desde (UVT)')}${n('ret_ind_pct','Indemnización: tarifa %')}</div>
  <div class="tw" style="margin-top:10px"><table><thead><tr><th>Más de (UVT)</th><th>Tarifa marginal %</th><th>Más (UVT)</th><th></th></tr></thead><tbody>${rT}</tbody></table></div><button class="btn btn-sm no-print" style="margin-top:8px" onclick="addT('tabla_ret',{desde:0,pct:0,suma:0})">+ Fila</button></div>`;
}
function setT(t,i,k,v){S.params[t][i][k]=v;guardar()}
function delT(t,i){S.params[t].splice(i,1);guardar();pEmpresa()}
function addT(t,o){S.params[t].push(o);guardar();pEmpresa()}
function restaurarP(){if(!confirm('¿Volver a los valores de ley que trae el programa? Se conservan el nombre y el NIT de la empresa.'))return;const{empresa,nit}=S.params;S.params={...JSON.parse(JSON.stringify(NM.PARAMS)),empresa,nit};guardar();pEmpresa();lado()}
function setP(k,v){S.params[k]=v;if(k==='empresa'){const bn=$('brand-nombre'),ee=$('emp-empresa');if(bn&&bn.value!==v)bn.value=v;if(ee&&ee.value!==v)ee.value=v;aplicarBranding()}if(k==='horas_semana'){S.params.horas_mes=v/6*30;S.params.horas_dia=v/6;guardar();const a=document.activeElement;lado();document.querySelectorAll('#f-empresa input').forEach(i=>{const m=(i.getAttribute('oninput')||'').match(/setP\('(horas_mes|horas_dia)'/);if(m)i.value=S.params[m[1]]});return}guardar();lado()}
function factor100(){if(!confirm('¿Pasar el recargo de 90% a 100%? Hágalo desde el 1 de julio de 2027.'))return;Object.assign(S.params,{f_he_dd:2.25,f_he_nd:2.75,f_rec_dd:2,f_rec_nd:2.35,f_rec_ddc:1,f_rec_ndc:1.35,f_rec_dh:2,f_rec_nh:2.35});guardar();pEmpresa()}

// ── Personal ──
function pPersonal(){
  const hay=S.empleados.length;
  $('f-personal').innerHTML=`<div class="fila ent"><div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Empleados</h1></div><button class="btn no-print" onclick="abrirEmp()">+ Nuevo</button></div><p class="ps">${activos().length} activos${S.empleados.length>activos().length?`, ${S.empleados.length-activos().length} retiradas`:''}.</p>
  ${hay?`<div class="tw"><table><thead><tr><th>Identificación</th><th>Nombre</th><th>Cargo</th><th class="d">Salario</th><th>Tipo</th><th>Contrato</th><th>Riesgo</th><th>Ingreso</th><th></th></tr></thead><tbody>${S.empleados.map(e=>`<tr><td>${esc(e.id)}</td><td><b>${esc(e.nombre)}</b>${e.retirado?` <span class="tag tr2">Retiro ${fF(e.retiro)}</span>`:''}</td><td>${esc(e.cargo)}</td><td class="d">${fmt(e.salario)}</td><td><span class="tag ${e.tipo==='Operativo'?'to':'ta'}">${esc(e.tipo||'Administrativo')}</span></td><td>${esc(e.contrato)}${e.integral?' integral':''}</td><td>${esc(e.riesgo)}</td><td>${fF(e.ingreso)}</td><td class="no-print"><button class="btn btn-sm btn-blue" onclick="abrirEmp('${esc(e.id)}')">Editar</button> <button class="btn btn-sm btn-red" onclick="borrarEmp('${esc(e.id)}')">Eliminar</button></td></tr>`).join('')}</tbody></table></div>`:`<div class="sb"><p>Todavía no hay empleados. Agregue el primero para empezar a liquidar.</p></div>`}`;
}
function abrirEmp(id){
  const e=S.empleados.find(x=>x.id===id)||{contrato:'Indefinido',riesgo:'Riesgo I',dia_descanso:0,aux_modo:'auto',apr_modalidad:'tradicional',apr_etapa:'lectiva'};
  const v=k=>esc(e[k]??'');
  const CONTRATOS=['Indefinido','Término fijo','Obra o labor','Aprendizaje','Ocasional o accidental','Prestación de servicios','Otro'];
  const contratoSel=CONTRATOS.includes(e.contrato)?e.contrato:'Otro';
  const contratoManual=e.contrato_manual||(CONTRATOS.includes(e.contrato)?'':(e.contrato||''));
  $('modal-caja').innerHTML=`<div class="fila ent"><div class="sbt">${id?'Editar Empleado':'Nuevo Empleado'}</div><button class="btn btn-sm btn-blue" onclick="cerrarModal()">Cerrar</button></div>
  <div class="g2">
  <div style="font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--azul);margin-bottom:4px;border-bottom:1px solid var(--borde);padding-bottom:2px">Datos personales y de acceso</div>
  ${campo('Identificación *',`id="e-id" value="${v('id')}"`)}${campo('Nombre completo *',`id="e-nombre" value="${v('nombre')}"`)}
  <div style="font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--azul);margin-bottom:4px;border-bottom:1px solid var(--borde);padding-bottom:2px">Cargo y empresa</div>
  ${campo('Cargo',`id="e-cargo" value="${v('cargo')}"`)}${campo('Salario mensual o apoyo *',`id="e-salario" type="number" value="${v('salario')}"`,'Sin símbolo $ ni puntos.')}
  <div style="font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--azul);margin-bottom:4px;border-bottom:1px solid var(--borde);padding-bottom:2px">Contrato y pago</div>
  <div style="position:relative;margin-top:6px"><label style="font-size:13px;font-weight:600;color:var(--azul);display:block;margin-bottom:4px">Actividad económica (CIIU)</label><input class="inp inp-sm" id="e-ciiu-buscar" oninput="buscarCIIUModal(this.value)" onfocus="buscarCIIUModal(this.value)" placeholder="Buscar código o nombre..." value="${v('ciiu')}" autocomplete="off"/><input type="hidden" id="e-ciiu" value="${v('ciiu')}"/><small id="e-ciiu-res" style="position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:11px;color:var(--mut)"></small></div><div style="margin-top:6px;font-size:11px;color:var(--mut)">Presione ↑↓ para navegar, Enter para seleccionar, Esc para cerrar</div>${sele('Riesgo ARL',`id="e-riesgo"`,['Riesgo I','Riesgo II','Riesgo III','Riesgo IV','Riesgo V'].map((k,i)=>[k,`${k} (${String(S.params['riesgo_'+(i+1)]).replace('.',',')}%)`]),e.riesgo)}
  ${sele('Tipo',`id="e-tipo"`,[['Administrativo','Administrativo'],['Operativo','Operativo']],e.tipo||'Administrativo')}${sele('Tipo de contrato',`id="e-contrato" onchange="verContrato()"`,[['Indefinido','Término indefinido'],['Término fijo','Término fijo'],['Obra o labor','Obra o labor'],['Aprendizaje','Contrato de aprendizaje'],['Ocasional o accidental','Ocasional o accidental'],['Prestación de servicios','Prestación de servicios'],['Otro','Otro / Personalizado']],contratoSel)}
  ${campo('Fecha de ingreso *',`id="e-ingreso" type="date" value="${v('ingreso')}"`)}<div id="e-fin">${campo('Fin del contrato o de la obra',`id="e-fecha_fin" type="date" value="${v('fecha_fin')}"`,'Con esta fecha se calcula el tiempo faltante.')}</div>
  <div id="e-contrato_manual_w" style="grid-column:1/-1">${campo('Tipo de contrato manual (opcional)',`id="e-contrato_manual" value="${esc(contratoManual)}" oninput="verContratoManual()"`,'Si escribes aquí, se usa en lugar de la opción del desplegable.')}</div>
  <div style="font-size:12px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;color:var(--azul);margin-bottom:4px;border-bottom:1px solid var(--borde);padding-bottom:2px">Preferencias</div>
  ${sele('Día de descanso obligatorio',`id="e-dia_descanso"`,DIAS.map((d,i)=>[i,d]),e.dia_descanso??0,'Domingo, salvo pacto escrito.')}${sele('Auxilio',`id="e-aux_modo"`,[['auto','Transporte según salario'],['no','No aplica: transporte de la empresa o vive en el sitio'],['conectividad','Conectividad, por teletrabajo']],e.aux_modo)}
  <label class="chk" id="e-intw" style="grid-column:1/-1"><input type="checkbox" id="e-integral" ${e.integral?'checked':''}/>Salario integral</label></div>

  <div id="e-apr" class="sb" style="margin-top:12px"><div class="sbt">Aprendizaje</div><div class="g3">${sele('Modalidad',`id="e-apr_modalidad"`,[['tradicional','Formación tradicional'],['dual','Formación dual'],['universitario','Estudiante universitario']],e.apr_modalidad)}${sele('Etapa',`id="e-apr_etapa"`,[['lectiva','Lectiva (en dual, primer año)'],['practica','Práctica (en dual, segundo año)']],e.apr_etapa)}${campo('Inicio de la etapa práctica',`id="e-apr_inicio_prac" type="date" value="${v('apr_inicio_prac')}"`)}</div></div>
  <div class="sb" style="margin-top:12px"><div class="sbt">Datos para retención y vacaciones</div><div class="g3">${campo('Intereses de vivienda al mes',`id="e-ded_vivienda" type="number" value="${v('ded_vivienda')}"`,'Tope 100 UVT.')}${campo('Medicina prepagada al mes',`id="e-ded_prepagada" type="number" value="${v('ded_prepagada')}"`,'Tope 16 UVT.')}${campo('Aportes AFC o voluntarios al mes',`id="e-ded_afc" type="number" value="${v('ded_afc')}"`)}${campo('Días hábiles de vacaciones ya disfrutados',`id="e-vac_previos" type="number" value="${v('vac_previos')}"`,'Antes de usar este programa.')}<label class="chk"><input type="checkbox" id="e-ded_dep" ${e.ded_dep?'checked':''}/>Tiene dependientes</label></div></div>
  <button class="btn" onclick="guardarEmp('${esc(id||'')}')">Guardar empleado</button> <span id="e-err" style="color:var(--rojo);font-weight:600"></span>`;
  $('modal').style.display='flex';verContrato();if(typeof initCIIU==='function') initCIIU(e.ciiu||'');var cs=$('e-contrato');if(cs&&e.contrato&&!Array.from(cs.options).some(function(o){return o.value===e.contrato;})){var oo=document.createElement('option');oo.value=e.contrato;oo.textContent=e.contrato+' (personalizado)';cs.appendChild(oo);cs.value=e.contrato;}
  setTimeout(function(){var b=document.getElementById('e-ciiu-buscar'); if(b) b.addEventListener('input', function(){var h=document.getElementById('e-ciiu'); if(h) h.value=this.value.trim();});},0);
}
function verContrato(){const c=$('e-contrato').value;$('e-apr').style.display=c==='Aprendizaje'?'':'none';$('e-fin').style.visibility=c==='Indefinido'?'hidden':'';$('e-intw').style.display=c==='Aprendizaje'?'none':'';const mw=$('e-contrato_manual_w');if(mw)mw.style.display='';const man=$('e-contrato_manual');if(man&&c!=='Otro')man.value=''}
function verContratoManual(){const m=$('e-contrato_manual'),c=$('e-contrato');if(m&&c&&m.value.trim()){c.value='Otro';verContrato()}}
function cerrarModal(){$('modal').style.display='none'}
function guardarEmp(orig){
  const g=k=>$('e-'+k).value,nu=k=>+g(k)||0,err=$('e-err');
  const e={...(S.empleados.find(x=>x.id===orig)||{}),id:g('id').trim(),nombre:g('nombre').trim(),cargo:g('cargo').trim(),tipo:g('tipo'),salario:nu('salario'),contrato:(g('contrato_manual').trim()||g('contrato')),contrato_manual:g('contrato_manual'),ciiu:g('ciiu'),ingreso:g('ingreso'),fecha_fin:g('fecha_fin'),riesgo:g('riesgo'),dia_descanso:+g('dia_descanso'),aux_modo:g('aux_modo'),integral:$('e-integral').checked,apr_modalidad:g('apr_modalidad'),apr_etapa:g('apr_etapa'),apr_inicio_prac:g('apr_inicio_prac'),ded_vivienda:nu('ded_vivienda'),ded_prepagada:nu('ded_prepagada'),ded_afc:nu('ded_afc'),vac_previos:nu('vac_previos'),ded_dep:$('e-ded_dep').checked};
  if(!e.id||!e.nombre||!e.salario||!e.ingreso){err.textContent='Faltan identificación, nombre, salario o ingreso.';return}
  if(e.id!==orig&&S.empleados.some(x=>x.id===e.id)){err.textContent='Esa identificación ya existe.';return}
  if(e.contrato==='Término fijo'&&!e.fecha_fin){err.textContent='El término fijo necesita fecha de fin.';return}
  if(e.contrato==='Término fijo'&&NM.dias360(e.ingreso,e.fecha_fin)>S.params.fijo_max_anios*360){err.textContent=`El término fijo no puede pasar de ${S.params.fijo_max_anios} años.`;return}
  if(orig){S.empleados[S.empleados.findIndex(x=>x.id===orig)]=e;if(orig!==e.id&&S.novedades[orig]){S.novedades[e.id]=S.novedades[orig];delete S.novedades[orig]}}else S.empleados.push(e);
  guardar();cerrarModal();ir(ACT==='inicio'?'personal':ACT);
}
function borrarEmp(id){if(!confirm('¿Eliminar este empleado? Su historial cerrado se conserva.'))return;S.empleados=S.empleados.filter(e=>e.id!==id);delete S.novedades[id];if(S.empSel===id)S.empSel=null;guardar();pPersonal()}

// ── Novedades ──
function pNovedades(){
  const es=activos(),F=$('f-novedades'),per=S.periodo;
  if(!es.length){F.innerHTML=`<div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Novedades</h1></div><div class="sb"><p>Primero registre a los empleados.</p><button class="btn" onclick="ir('personal')">Ir a Empleados</button></div>`;return}
  if(!S.empSel||!es.some(e=>e.id===S.empSel))S.empSel=es[0].id;
  const e=es.find(x=>x.id===S.empSel);
  F.innerHTML=`<div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Novedades por Empleado</h1></div><p class="ps">Cada novedad lleva fecha de inicio y fecha de fin. Con eso el programa sabe qué le corresponde a esta nómina y qué domingo se pierde.</p>
  <div class="sb"><div class="g3">${sele('Periodicidad',`onchange="cambiaPer(this.value,S.periodo.desde)"`,[['quincenal','Quincenal (15 días)'],['decadal','Decadal (10 días)'],['mensual','Mensual (30 días)'],['semanal','Semanal (7 días)']],per.tipo)}${campo('Un día dentro del periodo',`type="date" value="${per.desde}" onchange="cambiaPer(S.periodo.tipo,this.value)"`)}<div class="nota" style="align-self:end"><b>Del ${fF(per.desde)} al ${fF(per.hasta)}</b><br>Cada mes cuenta 30 días.</div></div></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">${es.map(x=>`<button class="eb ${x.id===e.id?'act':''}" onclick="S.empSel='${esc(x.id)}';pNovedades()">${esc(x.nombre.split(' ').slice(0,2).join(' '))}</button>`).join('')}</div>
  <div id="cinta"></div>
  <div class="nov"><div>
   <div class="sb"><div class="sbt" id="vh">Novedades</div><div id="aus"></div><button class="btn btn-sm no-print" style="margin-top:8px" onclick="addNov()">+ Agregar novedad</button></div>
   <details class="sb no-print"><summary style="cursor:pointer;font-size:12px;font-weight:800;color:var(--azul)">¿Qué opción escojo cuando trabajan un domingo o festivo?</summary><div style="font-size:12px;margin-top:8px;line-height:1.6"><p><b>Ocasional en dinero:</b> hasta 2 días al mes y el empleado prefiere la plata. Paga 1,90 por hora, sin día de descanso a cambio.</p><p><b>Ocasional con compensatorio:</b> hasta 2 días al mes y el empleado prefiere descansar otro día. Ese día de descanso ya va pago en el salario, y la hora del domingo paga 0,90.</p><p><b>Habitual:</b> 3 o más días al mes. Paga 1,90 por hora y además tiene un día de descanso pagado en la semana siguiente.</p><p>Si el contrato pactó otro día de descanso, trabajar el domingo es un día normal y no se registra aquí.</p></div></details>
  </div><aside class="vivo" id="vivo"></aside></div>`;
  pAus();vivo();
}
function cambiaPer(t,f){S.periodo=NM.periodo(t,f);guardar();ir(ACT)}
function unidad(t){const d=NM.NOVS[t];return d.c||{dias:'',horas:'Horas',valor:'Valor en pesos',nomina:'Valor por nómina'}[d.u]}
function efecto(it){const d=NM.NOVS[it.tipo],per=S.periodo;if(!d)return'';const fin=it.fin||it.ini;
  if(d.u==='dias'){const k=NM.diasEnPeriodo(it,per);return k?k+(k===1?' día':' días'):'Otro periodo'}
  if(d.u==='nomina')return it.ini<=per.hasta&&fin>=per.desde?fmt(it.cant):'Otro periodo';
  if(fin<per.desde||fin>per.hasta)return'Otro periodo';return d.u==='horas'?(+it.cant||0)+' h':fmt(it.cant)}
function pAus(){
  const n=novDe(S.empSel),gr=[...new Set(Object.values(NM.NOVS).map(d=>d.g))];
  const op=t=>gr.map(g=>`<optgroup label="${g}">${Object.entries(NM.NOVS).filter(x=>x[1].g===g).map(([k,d])=>`<option value="${k}"${k===t?' selected':''}>${d.l}</option>`).join('')}</optgroup>`).join('');
  $('aus').innerHTML=n.items.length?n.items.map((it,i)=>{const u=unidad(it.tipo);return`<div class="novf"><label class="nf1"><span class="fl">Novedad</span><select class="inp inp-sm" onchange="setNov(${i},'tipo',this.value,1)">${op(it.tipo)}</select></label><button class="btn btn-sm btn-red no-print nfx" aria-label="Quitar novedad" onclick="novDe(S.empSel).items.splice(${i},1);guardar();pAus();vivo()">✕</button><label><span class="fl">Fecha inicio</span><input class="inp inp-sm" type="date" value="${it.ini||''}" onchange="setNov(${i},'ini',this.value,1)"/></label><label><span class="fl">Fecha fin</span><input class="inp inp-sm" type="date" value="${it.fin||''}" onchange="setNov(${i},'fin',this.value,1)"/></label><label><span class="fl">${u||'Cantidad'}</span>${u?`<input class="inp inp-sm" type="number" min="0" step="any" value="${it.cant??''}" oninput="setNov(${i},'cant',this.value)"/>`:'<span class="nota">Según las fechas</span>'}</label><div><span class="fl">En esta nómina</span><b id="ef${i}" style="font-size:13px;color:var(--azul)">${efecto(it)}</b></div></div>`}).join(''):'<p class="nota" style="padding:10px">Sin novedades en este periodo.</p>';
}
function setNov(i,k,v,re){const it=novDe(S.empSel).items[i];it[k]=v;if(k==='ini'&&(!it.fin||it.fin<v))it.fin=v;guardar();if(re)pAus();else{const c=$('ef'+i);if(c)c.textContent=efecto(it)}vivo()}
function addNov(){novDe(S.empSel).items.push({tipo:'falta',ini:S.periodo.desde,fin:S.periodo.desde});guardar();pAus();vivo()}
function cinta(e,r){
  const per=S.periodo,fin=r.domPend.reduce((a,x)=>x.fecha>a?x.fecha:a,per.hasta);let f=per.desde,h='';
  const fal=new Set(r.ausV.map(a=>a.fecha)),perd=new Set(r.domHoy.map(x=>x.fecha)),pen=new Set(r.domPend.map(x=>x.fecha)),dd=e.dia_descanso??0;
  const otr=(d)=>novDe(e.id).items.some(i=>NM.NOVS[i.tipo]&&NM.NOVS[i.tipo].u==='dias'&&!['falta','permiso_nr','suspension'].includes(i.tipo)&&i.ini<=d&&(i.fin||i.ini)>=d);
  while(f<=fin){const c=[f>per.hasta?'fuera':'',+NM.dow(f)===+dd?'desc':'',otr(f)?'otra':'',fal.has(f)?'fal':'',perd.has(f)?'perd':'',pen.has(f)?'pend':''].filter(Boolean).join(' ');h+=`<div class="t ${c}" title="${DIAS[NM.dow(f)]} ${fF(f)}">${+f.slice(8)}<small>${DIAS[NM.dow(f)].slice(0,3)}</small></div>`;f=NM.sumaDias(f,1)}
  $('cinta').innerHTML=`<div class="cal" aria-label="Días del periodo"><div class="reg">${h}</div></div><div class="ley"><span><i style="background:#c8e6cc"></i>Descanso</span><span><i style="background:#c0392b"></i>Falta o permiso sin pago</span><span><i style="background:#f59e0b"></i>Incapacidad, vacaciones o licencia</span><span><i style="background:#1a3a6b"></i>Descanso que se descuenta aquí</span><span><i style="background:#9b59b6"></i>Descanso que queda para la otra nómina</span></div>`;
}
const lr=(l,v,t)=>`<div class="lr ${t?'t':''}"><span>${l}</span><span>${fmt(v)}</span></div>`;
function vivo(){
  const e=activos().find(x=>x.id===S.empSel);if(!e)return;const r=res(e);cinta(e,r);
  const el=$('vh');if(el)el.innerHTML=`Novedades <span style="font-size:10px;color:var(--mut);text-transform:none;letter-spacing:0">Valor hora: <strong style="color:var(--verde)">${fmt(r.vH)}</strong> (salario ÷ ${r.hMes})</span>`;
  const lin=[['Salario',r.sueldo],['Permisos pagados',r.permPago],[e.aux_modo==='conectividad'?'Auxilio de conectividad':'Auxilio de transporte',r.auxT],['Incapacidad empresa',r.incEmp],['Incapacidad EPS',r.incEPS+r.inc50],['Incapacidad ARL',r.incARL],['Licencia',r.licMat],['Vacaciones',r.vacP],['Horas y recargos',r.he],['Comisiones',r.com],['Bonificación salarial',r.bonifS],['Pago no salarial',r.noSal]].filter(x=>x[1]);
  $('vivo').innerHTML=`<div class="h">${esc(e.nombre)}</div><div style="padding:6px 12px;font-size:13px">${r.diasPag} días pagados de ${r.base}. Auxilio por ${r.dAux} días.</div>
  ${r.domHoy.map(d=>`<div class="alert-warn" style="margin:4px 8px">Se descuenta el descanso del ${fF(d.fecha)}${d.peso<1?` (${(d.peso*6).toFixed(0)}/6)`:''}${d.traido?', que venía pendiente':''}.</div>`).join('')}
  ${r.domPend.map(d=>`<div class="alert-info" style="margin:4px 8px">El descanso del ${fF(d.fecha)} cae en la otra nómina. Queda pendiente al cerrar.</div>`).join('')}
  ${r.adv.map(a=>`<div class="alert-mal" style="margin:4px 8px">${esc(a)}</div>`).join('')}
  <div class="sep">Devengado</div>${lin.map(x=>lr(x[0],x[1])).join('')}${lr('Total devengado',r.dev,1)}
  <div class="sep">Deducciones (base ${fmt(r.ibc)})</div>${r.lectiva?'<div class="lr"><span>El aprendiz no aporta en etapa lectiva</span><span></span></div>':lr('Salud',r.dS)+lr('Pensión',r.dP)}${r.fsp?lr(`Solidaridad ${String(r.tasaFSP).replace('.',',')}%`,r.fsp):''}${r.ret?lr('Retención',r.ret):''}${r.dO?lr('Otros descuentos',r.dO):''}${lr('Total deducciones',r.ded,1)}
  <div class="neto-b"><span>Neto</span><span>${fmt(r.neto)}</span></div>
  <div class="sep">Aportes del empleador${r.exento?' (exonerado)':''}</div>${lr('Salud',r.aS2)}${lr('Pensión',r.aP2)}${lr('ARL',r.aARL)}${lr('Caja',r.aCaja)}${lr('SENA',r.aSENA)}${lr('ICBF',r.aICBF)}${lr('Provisiones',r.prov)}${lr('Costo real',r.costoReal,1)}`;
}

// ── Nómina y cierre ──
function pNomina(){
  const es=activos(),per=S.periodo;let T={dev:0,ded:0,neto:0,ap:0,prov:0,costo:0},filas='';
  es.forEach(e=>{const r=res(e);T.dev+=r.dev;T.ded+=r.ded;T.neto+=r.neto;T.ap+=r.seg+r.paraf;T.prov+=r.prov;T.costo+=r.costoReal;
    filas+=`<tr><td><b>${esc(e.nombre)}</b></td><td>${r.diasPag}</td><td class="d">${fmt(r.sueldo+r.permPago)}</td><td class="d">${fmt(r.auxT)}</td><td class="d">${fmt(r.incTot+r.licMat+r.vacP)}</td><td class="d">${fmt(r.he+r.com+r.bonifS+r.noSal)}</td><td class="d"><b>${fmt(r.dev)}</b></td><td class="d">${fmt(r.dS+r.dP)}</td><td class="d">${fmt(r.fsp)}</td><td class="d">${fmt(r.ret)}</td><td class="d">${fmt(r.dO)}</td><td class="d"><b>${fmt(r.neto)}</b></td><td class="d">${fmt(r.aS2)}</td><td class="d">${fmt(r.aP2)}</td><td class="d">${fmt(r.aARL)}</td><td class="d">${fmt(r.aCaja)}</td><td class="d">${fmt(r.aSENA+r.aICBF)}</td><td class="d">${fmt(r.prov)}</td><td class="d">${fmt(r.costoReal)}</td></tr>`});
  const pen=S.pendientes.filter(x=>x.estado==='pendiente'),nom=id=>(S.empleados.find(e=>e.id===id)||{nombre:id}).nombre;
  const hist=[...S.historial].sort((a,b)=>b.hasta.localeCompare(a.hasta));
  $('f-nomina').innerHTML=`<div class="fila ent"><div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Nómina del ${fF(per.desde)} al ${fF(per.hasta)}</h1></div><div class="fila no-print"><button class="btn btn-blue" onclick="xlsNomina()">Exportar a Excel</button><button class="btn btn-blue" onclick="window.print()">Imprimir</button><button class="btn" onclick="cerrar()">Cerrar nómina</button></div></div>
  <p class="ps">Al cerrar, la nómina queda guardada, los descansos pendientes pasan a la siguiente y se abre el periodo que sigue.</p>
  <div class="tw" style="margin-bottom:14px"><table><thead><tr><th>Empleado</th><th>Días</th><th class="d">Salario</th><th class="d">Auxilio</th><th class="d">Inc. y vac.</th><th class="d">Extras y otros</th><th class="d">Devengado</th><th class="d">Salud y pensión</th><th class="d">Solidaridad</th><th class="d">Retención</th><th class="d">Otros</th><th class="d">Neto</th><th class="d">Salud emp.</th><th class="d">Pensión emp.</th><th class="d">ARL</th><th class="d">Caja</th><th class="d">SENA e ICBF</th><th class="d">Provisiones</th><th class="d">Costo real</th></tr></thead><tbody>${filas||'<tr><td colspan="19">Sin empleados registrados.</td></tr>'}</tbody><tfoot><tr><td colspan="6">Totales</td><td class="d">${fmt(T.dev)}</td><td colspan="4" class="d">${fmt(T.ded)}</td><td class="d">${fmt(T.neto)}</td><td colspan="5" class="d">${fmt(T.ap)}</td><td class="d">${fmt(T.prov)}</td><td class="d">${fmt(T.costo)}</td></tr></tfoot></table></div>
  <div class="g2 no-print"><div class="sb"><div class="sbt">Descansos pendientes</div>${pen.length?`<table><thead><tr><th>Empleado</th><th>Descanso</th><th>Viene de</th></tr></thead><tbody>${pen.map(x=>`<tr><td>${esc(nom(x.empId))}</td><td>${fF(x.fecha)}</td><td>Nómina al ${fF(x.origenHasta)}</td></tr>`).join('')}</tbody></table>`:'<p class="nota">No hay descansos por descontar.</p>'}</div>
  <div class="sb"><div class="sbt">Nóminas cerradas</div>${hist.length?hist.map((h,i)=>`<div class="fila ent" style="margin-bottom:6px"><span><span class="tag to">Cerrada</span> ${fF(h.desde)} al ${fF(h.hasta)}, neto ${fmt(h.filas.reduce((a,f)=>a+f.r.neto,0))}</span>${i===0?`<button class="btn btn-sm btn-blue" onclick="reabrir()">Reabrir</button>`:''}</div>`).join(''):'<p class="nota">Aún no ha cerrado ninguna nómina.</p>'}</div></div>`;
}
function cerrar(){
  const per=S.periodo,es=activos();
  if(!es.length){alert('No hay empleados para liquidar.');return}
  if(S.historial.some(h=>h.desde<=per.hasta&&h.hasta>=per.desde)){alert('Ese periodo ya está cerrado. Revise las fechas o reabra la última nómina.');return}
  if(!confirm(`¿Cerrar la nómina del ${fF(per.desde)} al ${fF(per.hasta)}?`))return;
  const run={id:'R'+Date.now(),desde:per.desde,hasta:per.hasta,tipo:per.tipo,nov:JSON.parse(JSON.stringify(S.novedades)),filas:[]};
  es.forEach(e=>{const r=res(e);
    run.filas.push({empId:e.id,nombre:e.nombre,cargo:e.cargo,salario:e.salario,riesgo:e.riesgo,base:r.base,varPrest:r.varPrest,varVac:r.varVac,diasSusp:r.diasSusp,diasInj:r.diasInj,vacHab:r.vacHab,ac:r.ac,r});
    r.domHoy.forEach(d=>{if(d.traido){const x=S.pendientes.find(p=>p.id===d.id);if(x){x.estado='aplicado';x.aplicadoEn=run.id}}});
    r.domPend.forEach((d,i)=>S.pendientes.push({id:run.id+e.id+i,empId:e.id,fecha:d.fecha,peso:d.peso,estado:'pendiente',origen:run.id,origenHasta:per.hasta}));
    S.novedades[e.id]={items:novDe(e.id).items.filter(i=>(i.fin||i.ini||'')>per.hasta)}});
  S.historial.push(run);S.periodo=NM.siguiente(per);S.desp={run:run.id,emp:es[0].id};guardar();ir('nomina');
}
function reabrir(){
  const h=[...S.historial].sort((a,b)=>b.hasta.localeCompare(a.hasta))[0];if(!h||!confirm('¿Reabrir esta nómina? Volverá a quedar editable.'))return;
  S.historial=S.historial.filter(x=>x!==h);S.pendientes=S.pendientes.filter(x=>x.origen!==h.id);
  S.pendientes.forEach(x=>{if(x.aplicadoEn===h.id){x.estado='pendiente';delete x.aplicadoEn}});
  S.novedades=h.nov;S.periodo={tipo:h.tipo,desde:h.desde,hasta:h.hasta};migrar(S.novedades,S.periodo);S.desp=null;guardar();ir('nomina');
}
function xlsNomina(){
  const es=activos(),cols=['Identificación','Empleado','Días','Salario','Auxilio','Incapacidades y licencias','Vacaciones','Extras y recargos','Comisiones y bonificación','No salarial','Devengado','Salud','Pensión','Solidaridad','Retención','Otros','Neto','IBC','Salud emp.','Pensión emp.','ARL','Caja','SENA','ICBF','Provisiones','Costo real'];
  const rows=es.map(e=>{const r=res(e);return[e.id,e.nombre,r.diasPag,r.sueldo+r.permPago,r.auxT,r.incTot+r.licMat,r.vacP,r.he,r.com+r.bonifS,r.noSal,r.dev,r.dS,r.dP,r.fsp,r.ret,r.dO,r.neto,r.ibc,r.aS2,r.aP2,r.aARL,r.aCaja,r.aSENA,r.aICBF,r.prov,r.costoReal]});
  xls(`Nomina_${S.periodo.desde}_${S.periodo.hasta}.xls`,`${S.params.empresa} · Nómina ${S.periodo.desde} a ${S.periodo.hasta}`,cols,rows);
}
function xls(nombre,tit,cols,rows){descargar(nombre,`<html><head><meta charset="UTF-8"></head><body><div class="fl" style="margin:10px 0 6px">${esc(tit)}</div><table border="1"><tr>${cols.map(c=>`<th style="background:#1a3a6b;color:#fff">${esc(c)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table></body></html>`,'application/vnd.ms-excel;charset=utf-8')}

// ── Desprendible ──
function pDesprendible(){
  const F=$('f-desprendible'),hs=[...S.historial].sort((a,b)=>b.hasta.localeCompare(a.hasta));
  const ops=[['actual',`Periodo abierto ${fF(S.periodo.desde)} al ${fF(S.periodo.hasta)}`],...hs.map(h=>[h.id,`Cerrada ${fF(h.desde)} al ${fF(h.hasta)}`])];
  const d=S.desp||(S.desp={run:'actual',emp:(activos()[0]||{}).id});
  const run=hs.find(h=>h.id===d.run),lista=run?run.filas.map(f=>[f.empId,f.nombre]):activos().map(e=>[e.id,e.nombre]);
  if(!lista.length){F.innerHTML=`<div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Desprendible</h1></div><div class="sb"><p>No hay empleados para mostrar.</p></div>`;return}
  if(!lista.some(x=>x[0]===d.emp))d.emp=lista[0][0];
  let r,per,info;
  if(run){const f=run.filas.find(x=>x.empId===d.emp);r=f.r;per=run;info=f}else{const e=S.empleados.find(x=>x.id===d.emp);r=res(e);per=S.periodo;info=e}
  const dr=(l,v,c='var(--soft)',t)=>v||t?`<div class="dr ${t?'dr-tot':''}"><span>${l}</span><span style="color:${c};font-weight:${t?800:500}">${fmt(v)}</span></div>`:'';
  F.innerHTML=`<div class="fila ent no-print" style="margin-bottom:8px"><div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Desprendible de Pago</h1></div><button class="btn btn-sm" onclick="window.print()">🖨 Imprimir / PDF</button></div>
  <div class="sb no-print"><div class="g2">${sele('Nómina',`onchange="S.desp.run=this.value;pDesprendible()"`,ops,d.run)}${sele('Empleado',`onchange="S.desp.emp=this.value;pDesprendible()"`,lista,d.emp)}</div></div>
  <div class="dp"><div class="dh"><img src="${logoSrc()}" alt="SENA"/><div><div style="color:#fff;font-size:13px;font-weight:800">${esc(S.params.empresa||'Empresa')}</div><div style="color:rgba(255,255,255,.7);font-size:10px">NIT: ${esc(S.params.nit)} · Período: ${fF(per.desde)} al ${fF(per.hasta)}${run?' · Nómina cerrada':''}</div></div></div>
  <div class="db"><div class="di" style="display:grid;grid-template-columns:auto 1fr auto 1fr;gap:4px 12px;font-size:12px"><strong>Empleado:</strong><span style="font-weight:700;color:var(--azul)">${esc(info.nombre)}</span><strong>Cargo:</strong><span>${esc(info.cargo)}</span><strong>Salario base:</strong><span style="color:var(--verde);font-weight:700">${fmt(info.salario)}</span><strong>Riesgo ARL:</strong><span>${esc(info.riesgo)}</span><strong>Días pagados:</strong><span>${r.diasPag}</span><strong>IBC:</strong><span style="font-weight:700">${fmt(r.ibc)}</span></div>
  ${r.domHoy.length?`<div class="alert-warn">Descansos descontados: ${r.domHoy.map(x=>fF(x.fecha)).join(', ')}.</div>`:''}${r.domPend.length?`<div class="alert-info">Descanso que se descuenta en la siguiente nómina: ${r.domPend.map(x=>fF(x.fecha)).join(', ')}.</div>`:''}
  <div class="dc3"><div><div class="dsh" style="background:var(--verde)">DEVENGADOS</div><div class="dsb">${dr('Sueldo',r.sueldo,'var(--verde)')}${dr('Permisos pagados',r.permPago)}${dr('Aux. de transporte',r.auxT,'var(--azul-c)')}${dr('Inc. empresa',r.incEmp,'var(--naranja)')}${dr('Inc. EPS',r.incEPS+r.inc50,'var(--naranja)')}${dr('Inc. ARL',r.incARL,'var(--naranja)')}${dr('Licencia',r.licMat)}${dr('Vacaciones',r.vacP)}${dr('H.E. Diurna',r.he_d,'var(--naranja)')}${dr('H.E. Nocturna',r.he_n,'var(--naranja)')}${dr('H.E. Dom/Fest',r.he_dd+r.he_nd,'var(--naranja)')}${dr('Recargo Noct.',r.rec_n,'var(--naranja)')}${dr('Recargo Dom/Fest',r.rec_dd+r.rec_nd+r.rec_ddc+r.rec_ndc+r.rec_dh+r.rec_nh,'var(--naranja)')}${dr('Comisiones',r.com,'var(--verde)')}${dr('Bonificación salarial',r.bonifS,'var(--verde)')}${dr('Pago no salarial',r.noSal,'var(--verde)')}${dr('TOTAL DEVENGADO',r.dev,'var(--verde)',1)}</div></div>
  <div><div class="dsh" style="background:var(--rojo)">DEDUCCIONES</div><div class="dsb">${dr('Salud',r.dS,'var(--rojo)')}${dr('Pensión',r.dP,'var(--rojo)')}${dr('F.S.P.',r.fsp,'var(--rojo)')}${dr('Retención en la fuente',r.ret,'var(--rojo)')}${dr('Otras deducciones',r.dO,'var(--rojo)')}${dr('TOTAL DEDUCCIONES',r.ded,'var(--rojo)',1)}</div><div class="neto-b"><span>NETO A PAGAR</span><span>${fmt(r.neto)}</span></div></div>
  <div style="border:1px solid var(--borde);border-radius:8px;padding:12px 14px;align-self:start"><div style="font-size:10px;font-weight:800;color:var(--azul);margin-bottom:24px">✍️ FIRMAS</div><div style="border-top:1.5px solid var(--texto);padding-top:4px;font-size:10px;color:var(--mut);margin-bottom:26px">Elaborado por</div><div style="border-top:1.5px solid var(--texto);padding-top:4px;font-size:10px;color:var(--mut)">Firma de recibido<br><b style="color:var(--azul);font-size:11px">${esc(info.nombre)}</b><br>C.C. / ID: ${esc(d.emp)}</div></div></div>
  <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--borde);display:flex;justify-content:space-between;font-size:10px;color:var(--mut)"><span>NOMISENA v4 · ${new Date().toLocaleDateString('es-CO')}</span><span>Desarrollado por Grupo de Investigación · SENA</span></div></div></div>`;
}

// ── Prestaciones ──
function pPrestaciones(){
  if(!S.prestCorte){const y=hoy().slice(0,4);S.prestCorte=hoy().slice(5,7)<='06'?y+'-06-30':y+'-12-31'}
  const t=S.prestTipo,filas=NM.tablaPrestaciones(S,t,S.prestCorte,S.prestVar);
  const tit={prima:'Prima de servicios',cesantias:'Cesantías e intereses',vacaciones:'Vacaciones'}[t];
  const nota={prima:'Se paga a más tardar el 30 de junio y dentro de los primeros 20 días de diciembre (art. 306 CST).',cesantias:'Corte a 31 de diciembre. Cesantías al fondo antes del 15 de febrero; intereses al trabajador en enero.',vacaciones:'Consolidado a la fecha de corte: 15 días hábiles por año, sin extras ni trabajo en descanso.'}[t];
  const tot=filas.reduce((a,f)=>a+(f.valor||0),0);
  $('f-prestaciones').innerHTML=`<div class="fila ent"><div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Prestaciones sociales</h1></div><div class="fila no-print"><button class="btn btn-blue" onclick="xlsPrest()">Exportar a Excel</button><button class="btn btn-blue" onclick="window.print()">Imprimir</button></div></div><p class="ps">${nota}</p>
  <div class="sb no-print"><div class="fila"><div class="seg">${[['prima','Prima'],['cesantias','Cesantías'],['vacaciones','Vacaciones']].map(o=>`<button class="${t===o[0]?'act':''}" onclick="S.prestTipo='${o[0]}';pPrestaciones()">${o[1]}</button>`).join('')}</div><label style="margin-left:12px"><span class="fl">Fecha de corte</span><input class="inp inp-sm" type="date" value="${S.prestCorte}" onchange="S.prestCorte=this.value;pPrestaciones()"/></label></div></div>
  <div class="sbt">${tit} al ${fF(S.prestCorte)}</div>
  <div class="tw"><table><thead><tr><th>Empleado</th><th>Desde</th><th class="d">Variable mensual</th><th class="d">Base</th><th class="d">Días</th>${t==='cesantias'?'<th class="d">Cesantías</th><th class="d">Intereses</th>':''}${t==='vacaciones'?'<th class="d">Causados</th><th class="d">Disfrutados</th><th class="d">Pendientes</th>':''}<th class="d">Valor</th></tr></thead><tbody>${filas.map(f=>f.nota?`<tr><td><b>${esc(f.e.nombre)}</b></td><td colspan="8">${f.nota}</td></tr>`:`<tr><td><b>${esc(f.e.nombre)}</b></td><td>${fF(f.desde)}</td><td class="d"><input type="number" aria-label="Variable mensual" value="${S.prestVar[f.e.id]??Math.round(f.vari)}" class="celda" style="width:96px;text-align:right" onchange="S.prestVar['${esc(f.e.id)}']=this.value;pPrestaciones()"/></td><td class="d">${fmt(f.base)}</td><td class="d">${f.dias}</td>${t==='cesantias'?`<td class="d">${fmt(f.ces)}</td><td class="d">${fmt(f.intereses)}</td>`:''}${t==='vacaciones'?`<td class="d">${f.causados.toFixed(2).replace('.',',')}</td><td class="d">${f.tomados}</td><td class="d">${f.pendientes.toFixed(2).replace('.',',')}</td>`:''}<td class="d"><b>${fmt(f.valor)}</b></td></tr>`).join('')||'<tr><td colspan="9">Sin empleados activos.</td></tr>'}</tbody><tfoot><tr><td colspan="${t==='prima'?5:t==='cesantias'?7:8}">Total</td><td class="d">${fmt(tot)}</td></tr></tfoot></table></div>
  <p class="nota" style="margin-top:8px">El variable mensual sale de las nóminas cerradas. Si no hay historial, escríbalo a mano. Solo cuenta extras, recargos, comisiones y bonificación salarial${t==='vacaciones'?', sin extras ni trabajo en descanso':''}.</p>`;
}
function xlsPrest(){const f=NM.tablaPrestaciones(S,S.prestTipo,S.prestCorte,S.prestVar);xls(`${S.prestTipo}_${S.prestCorte}.xls`,`${S.prestTipo} al ${S.prestCorte}`,['Empleado','Desde','Base','Días','Valor'],f.map(x=>[x.e.nombre,x.desde||'',Math.round(x.base||0),x.dias||0,x.valor||0]))}

// ── Liquidación definitiva ──
function pLiquidacion(){
  const es=activos(),F=$('f-liquidacion');
  if(!es.length){F.innerHTML=`<div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Liquidación definitiva</h1></div><div class="sb"><p>No hay empleados activos para liquidar.</p></div>`;return}
  if(!S.liq||!es.some(e=>e.id===S.liq.empId))S.liq=NM.defaultsLiq(S,es[0].id,hoy());
  const I=S.liq,e=es.find(x=>x.id===I.empId),L=NM.liquidar(S,I);
  const set=(k,t)=>`oninput="S.liq.${k}=${t==='n'?'+this.value':'this.value'};liqDoc()"`;
  F.innerHTML=`<div class="fila ent no-print"><div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Liquidación definitiva</h1></div><div class="fila"><button class="btn btn-blue" onclick="window.print()">Imprimir</button><button class="btn btn-red" onclick="registrarRetiro()">Registrar el retiro</button></div></div>
  <p class="ps no-print">Elija el empleado, la fecha y la causa. Lo demás sale de las nóminas cerradas y se puede ajustar.</p>
  <div class="sb no-print"><div class="g3">${sele('Empleado',`onchange="S.liq=NM.defaultsLiq(S,this.value,S.liq.retiro);pLiquidacion()"`,es.map(x=>[x.id,x.nombre]),I.empId)}${campo('Fecha de retiro',`type="date" value="${I.retiro}" onchange="const c=S.liq.causa,i=S.liq.empId;S.liq=NM.defaultsLiq(S,i,this.value);S.liq.causa=c;pLiquidacion()"`)}${sele('Causa de terminación',`onchange="S.liq.causa=this.value;liqDoc()"`,Object.entries(NM.CAUSAS),I.causa)}</div>
  <div class="fl" style="margin:10px 0 6px">Bases y fechas</div><div class="g3">${campo('Salario pendiente desde',`type="date" value="${I.pagoDesde}" onchange="S.liq.pagoDesde=this.value;liqDoc()"`)}${campo('Cesantías desde',`type="date" value="${I.cIni}" onchange="S.liq.cIni=this.value;liqDoc()"`,'1 de enero o la fecha de ingreso.')}${campo('Prima desde',`type="date" value="${I.pIni}" onchange="S.liq.pIni=this.value;liqDoc()"`)}${campo('Variable mensual promedio',`type="number" value="${I.varPrest}" ${set('varPrest','n')}`,'Base de cesantías, prima e indemnización.')}${campo('Variable para vacaciones',`type="number" value="${I.varVac}" ${set('varVac','n')}`,'Sin extras ni trabajo en descanso.')}${campo('Días hábiles disfrutados',`type="number" step="any" value="${I.vacTomados}" ${set('vacTomados','n')}`)}${campo('Días de suspensión en el año',`type="number" value="${I.dSuspC}" ${set('dSuspC','n')}`,'Restan en cesantías, no en prima (art. 53 CST).')}${campo('Días de suspensión desde el ingreso',`type="number" value="${I.dSuspV}" ${set('dSuspV','n')}`,'Restan en vacaciones.')}${campo('Faltas sin pago en el año',`type="number" step="any" value="${I.dInjC}" ${set('dInjC','n')}`,'Faltas y domingos perdidos.')}${campo('Faltas sin pago en el semestre',`type="number" step="any" value="${I.dInjP}" ${set('dInjP','n')}`)}${campo('Cesantías del año anterior sin consignar',`type="number" value="${I.cesAnt}" ${set('cesAnt','n')}`)}${campo('Préstamos y descuentos autorizados',`type="number" value="${I.descuentos}" ${set('descuentos','n')}`)}<label class="chk"><input type="checkbox" ${I.preaviso?'checked':''} onchange="S.liq.preaviso=this.checked;liqDoc()"/>Hubo preaviso de 30 días</label></div></div>
  <div id="liq-doc"></div>`;
  liqDoc();
}
function liqDoc(){
  const I=S.liq,L=NM.liquidar(S,I),e=L.e;if(I.pagoDesde>I.retiro)L.adv.push(`Ya hay nómina cerrada hasta después del retiro. Lo pagado de más desde el ${fF(NM.sumaDias(I.retiro,1))} debe descontarse aparte.`);const gr=[...new Set(L.conceptos.map(c=>c.g))];
  $('liq-doc').innerHTML=`${L.adv.map(a=>`<div class="alert-warn no-print">${esc(a)}</div>`).join('')}<div class="dp" style="margin-top:12px"><div class="dh"><img src="${logoSrc()}" alt="SENA"/><div><div style="color:#fff;font-size:13px;font-weight:800">Liquidación definitiva del contrato</div><div style="color:rgba(255,255,255,.7);font-size:10px">${esc(S.params.empresa||'Empresa')} · NIT ${esc(S.params.nit)}</div></div></div><div class="db"><p class="di"><b>${esc(e.nombre)}</b>, identificación ${esc(e.id)}, ${esc(e.cargo)}.<br>${esc(e.contrato)}${e.integral?' con salario integral':''}. Del ${fF(e.ingreso)} al ${fF(I.retiro)}. Salario ${fmt(e.salario)}.<br>Causa: ${esc(NM.CAUSAS[I.causa])}.</p><div class="tw">
  <table style="margin-top:10px"><thead><tr><th>Concepto</th><th>Cómo se calculó</th><th class="d">Valor</th></tr></thead><tbody>${gr.map(g=>`<tr><td colspan="3"><b style="color:var(--verde-o)">${g}</b></td></tr>`+L.conceptos.filter(c=>c.g===g).map(c=>`<tr><td style="white-space:normal">${esc(c.n)}</td><td style="white-space:normal">${esc(c.formula)}</td><td class="d">${fmt(c.valor)}</td></tr>`).join('')).join('')}</tbody><tfoot><tr><td colspan="2">Total a favor</td><td class="d">${fmt(L.totalDev)}</td></tr></tfoot></table></div>
  ${L.ind.valor?'':`<p class="nota">Indemnización: ${esc(L.ind.texto)}</p>`}
  ${L.deducciones.length?`<table style="margin-top:10px"><thead><tr><th>Deducción</th><th class="d">Valor</th></tr></thead><tbody>${L.deducciones.map(d=>`<tr><td>${esc(d[0])}</td><td class="d">${fmt(d[1])}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total deducciones</td><td class="d">${fmt(L.totalDed)}</td></tr></tfoot></table>`:''}
  <div class="neto-b" style="margin:10px 0"><span>NETO A PAGAR</span><span>${fmt(L.neto)}</span></div>
  <p class="nota">Pagar al terminar el contrato evita la sanción del art. 65 CST. Tenga al día los aportes del último periodo.</p>
  <div class="firmas"><div>Por la empresa</div><div>Recibí: ${esc(e.nombre)}</div></div></div></div>`;
}
function registrarRetiro(){
  const I=S.liq,e=S.empleados.find(x=>x.id===I.empId);
  if(!confirm(`¿Registrar el retiro de ${e.nombre} el ${fF(I.retiro)}? Saldrá de las próximas nóminas.`))return;
  e.retirado=true;e.retiro=I.retiro;S.pendientes.forEach(x=>{if(x.empId===e.id&&x.estado==='pendiente')x.estado=x.fecha<=I.retiro?'aplicado':'anulado'});S.liq=null;guardar();ir('personal');
}

// ── Ejemplo guiado (no toca sus datos) ──
let EJ='2026-11-30';
function pEjemplo(){
  const p={...NM.PARAMS},e={id:'E',nombre:'Empleada de ejemplo',salario:2000000,riesgo:'Riesgo II',contrato:'Indefinido',ingreso:'2025-02-03',dia_descanso:0,aux_modo:'auto'};
  const q=NM.periodo('quincenal','2026-11-16'),r=NM.calc(e,{ausencias:[{fecha:EJ,tipo:'injustificada'}]},q,p),q2=NM.siguiente(q);
  const r2=NM.calc(e,{},q2,p,NM.ctxDe({historial:[],pendientes:r.domPend.map(d=>({...d,id:'a',empId:'E',estado:'pendiente'}))},'E',q2));
  const pe=r.domPend[0],dh=r.domHoy[0];
  const Se={params:p,empleados:[e],pendientes:[],historial:[]},I=NM.defaultsLiq(Se,'E','2026-12-15');I.causa='sinjusta';I.pagoDesde='2026-12-01';const L=NM.liquidar(Se,I);
  const li=L.conceptos.map(c=>`<tr><td style="white-space:normal">${esc(c.n)}</td><td class="d">${fmt(c.valor)}</td></tr>`).join('');
  $('f-ejemplo').innerHTML=`<div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Ejemplo guiado</h1></div><p class="ps">Este ejemplo usa un empleado inventado y el mismo motor de cálculo. No guarda nada en sus datos.</p>
  <div class="sb"><div class="paso"><i>1</i><div><div class="sbt">El empleado y el periodo</div><p>Empleada con salario de ${fmt(e.salario)}, quincena del 16 al 30 de noviembre de 2026. Gana menos de 2 mínimos, así que recibe auxilio.</p></div></div>
  <div class="paso"><i>2</i><div><div class="sbt">Falta sin justa causa</div><p>Elija el día de la falta y mire qué pasa con el domingo.</p><div class="seg" style="margin:6px 0"><button class="${EJ==='2026-11-24'?'act':''}" onclick="EJ='2026-11-24';pEjemplo()">Martes 24 de noviembre</button><button class="${EJ==='2026-11-30'?'act':''}" onclick="EJ='2026-11-30';pEjemplo()">Lunes 30 de noviembre</button></div>
  ${dh?`<div class="alert-warn">El domingo ${fF(dh.fecha)} está dentro de la quincena: se descuenta ya. Pierde 2 días de salario y 1 de auxilio.</div>`:`<div class="alert-info">El domingo de esa semana es el ${fF(pe.fecha)}: ya es de la otra quincena. Hoy se descuenta solo la falta y el domingo queda pendiente.</div>`}
  <table style="max-width:460px"><tbody><tr><td>Días pagados</td><td class="d">${r.diasPag}</td></tr><tr><td>Salario</td><td class="d">${fmt(r.sueldo)}</td></tr><tr><td>Auxilio, ${r.dAux} días</td><td class="d">${fmt(r.auxT)}</td></tr><tr><td>Salud y pensión</td><td class="d">${fmt(r.dS+r.dP)}</td></tr><tr><td><b>Neto</b></td><td class="d"><b>${fmt(r.neto)}</b></td></tr></tbody></table></div></div>
  <div class="paso"><i>3</i><div><div class="sbt">La nómina siguiente</div>${pe?`<p>Al cerrar noviembre, el descanso del ${fF(pe.fecha)} pasa solo a la quincena del 1 al 15 de diciembre. Allá se paga ${r2.diasPag} días de salario, pero el auxilio sigue completo: el descanso no es día trabajado que se reste del auxilio.</p><table style="max-width:460px"><tbody><tr><td>Salario</td><td class="d">${fmt(r2.sueldo)}</td></tr><tr><td>Auxilio</td><td class="d">${fmt(r2.auxT)}</td></tr><tr><td><b>Neto</b></td><td class="d"><b>${fmt(r2.neto)}</b></td></tr></tbody></table>`:'<p>Como el domingo ya se descontó, la quincena siguiente sale normal.</p>'}</div></div>
  <div class="paso"><i>4</i><div><div class="sbt">Si la despiden sin justa causa el 15 de diciembre</div><p>Contrato indefinido, 30 días por el primer año y 20 por cada año siguiente, con su proporción. El neto de este ejemplo sale sin historial previo.</p><table style="max-width:560px"><tbody>${li}<tr><td><b>Neto</b></td><td class="d"><b>${fmt(L.neto)}</b></td></tr></tbody></table></div></div>
  <div class="paso"><i>5</i><div><div class="sbt">Ahora con su empresa</div><button class="btn" onclick="ir('empresa')">Ir a Parámetros</button></div></div></div>`;
}

// ── Normas ──
const NORMAS={filas:[['Salario mínimo y auxilio 2026','$1.750.905 y $249.095. Auxilio hasta 2 SMLMV; las horas extra no cuentan para ese tope, las comisiones sí.','Decretos 1469 y 1470 de 2025, 0159 de 2026. MinTrabajo 961/2019.'],
['Mes de 30 días','Todo mes se liquida con 30 días, tenga 28 o 31.','Convención de liquidación laboral (mes comercial).'],
['Jornada','42 horas semanales, divisor 210.','Ley 2101/2021; art. 161 CST (Ley 2466/2025).'],
['Nocturno','De 7:00 p. m. a 6:00 a. m., recargo 35%.','Arts. 160 y 168 CST.'],
['Descanso obligatorio','Recargo 90% hasta el 30 de junio de 2027; 100% después. Ocasional: hasta 2 días al mes. Habitual: 3 o más.','Art. 179 CST (art. 14 Ley 2466/2025).'],
['Domingo o festivo trabajado','Ocasional (hasta 2 días al mes): el empleado elige. En dinero, factor 1,90; con compensatorio, descansa otro día pago y la hora paga 0,90. Habitual (3 o más): factor 1,90 más un día de descanso pagado en la semana siguiente.','Arts. 179, 180, 181 y 183 CST; MinTrabajo 53407/2014, 28033/2023 y 58916/2023.'],
['Domingo perdido','Se pierde por faltar sin justa causa. Varias faltas en una semana quitan un solo domingo. Si cae en el periodo siguiente, se descuenta allá.','Art. 173 CST.'],
['Auxilio por días','Se paga por días trabajados. No se descuenta por domingos ni festivos, aunque se pierda el domingo.','Ley 15/1959, art. 2; Decreto 1258/1959, art. 5.'],
['Exoneración','Exonerada: sin salud 8,5%, SENA ni ICBF por quien devenga menos de 10 SMLMV, medido con lo salarial del mes. Desde 10 SMLMV paga.','Art. 114-1 E.T.; DIAN 956/2024 y 7196/2025.'],
['Empleador no exonerado','Paga salud 8,5%, SENA e ICBF por todos sus empleados, sin importar el salario.','Art. 114-1 E.T., par. 2 e inciso 2; Ley 21/1982; Ley 89/1988.'],
['Fondo de solidaridad','1% desde 4 SMLMV; 1,2 a 1,8% de 16 a 20; 2% sobre 20. Se mide con la base del mes.','Art. 27 Ley 100/1993. Reforma Ley 2381 prevista para el 1 de abril de 2027.'],
['Pagos no salariales','Lo que pase del 40% de la remuneración entra a la base de salud, pensión y ARL.','Art. 30 Ley 1393/2010.'],
['Licencia no remunerada','El trabajador no aporta. El empleador paga su salud sobre el último salario, salvo exoneración. Sin ARL ni parafiscales.','Art. 3.2.5.2 D. 780/2016; Res. 3016/2017.'],
['Efecto de la suspensión','Se descuenta en vacaciones y cesantías; no en prima ni indemnización.','Art. 53 CST; MinTrabajo.'],
['Término fijo','Máximo 4 años, por escrito. Preaviso de 30 días.','Art. 46 CST (art. 6 Ley 2466/2025).'],
['Indemnización','Fijo y obra: tiempo faltante, mínimo 15 días. Indefinido: 30 + 20 días; desde 10 SMLMV, 20 + 15.','Art. 64 CST.'],
['Aprendizaje','Lectiva: apoyo 75%, salud y ARL a cargo de la empresa sobre 1 SMLMV, sin prestaciones. Práctica o dual: derechos laborales completos.','Art. 81 CST; Circular 0083/2025; Decreto 223/2026.'],
['Retención','Procedimiento 1, tabla del art. 383, UVT $52.374. Indemnización: 20% tras el 25% exento si gana más de 204 UVT.','Arts. 383, 388 y 401-3 E.T.']],
no:`Retención por procedimiento 2, pensionados que siguen trabajando, trabajo por días y servicio doméstico.
Fuero de maternidad, salud, prepensión o sindical: solo avisa, no calcula.
No genera planilla PILA ni nómina electrónica DIAN.`};
function normasOk(){if(!S.normas)S.normas=JSON.parse(JSON.stringify(NORMAS));delete S.normas.dudas;if(!S.normas.filas.some(f=>f[0]==='Domingo o festivo trabajado'))S.normas.filas.splice(5,0,NORMAS.filas.find(f=>f[0]==='Domingo o festivo trabajado'));return S.normas}
function pNormas(){
  const N=normasOk();
  $('f-normas').innerHTML=`<div class="fila ent"><div class="ph" style="margin-bottom:0"><div class="pi">${ICONO[ACT]}</div><h1 class="pt">Normas y Criterios</h1></div><div class="fila no-print" style="align-items:center;gap:8px"><span class="fn" style="margin-right:auto">✎ Haga clic en una celda para editarla. Se guarda automáticamente.</span><button class="btn btn-sm" onclick="normasAgregar()">+ Agregar norma</button><button class="btn btn-sm btn-blue" onclick="normasGuardar()">✓ Guardar</button><button class="btn btn-sm btn-blue" onclick="window.print()">🖨 Imprimir</button><button class="btn btn-sm btn-red" onclick="if(confirm('¿Volver al texto original de esta pantalla?')){S.normas=null;guardar();pNormas()}">↺ Restaurar texto</button><span id="normas-msg" class="fn" style="display:none;color:var(--verde);font-weight:700"></span></div></div>
  <p class="ps">Revisadas al 3 de noviembre de 2026. Haga clic en cualquier texto para corregirlo si la norma cambia. Los valores que usa el cálculo se cambian en Parámetros.</p>
  <div class="tw"><table><thead><tr><th>Tema</th><th>Regla</th><th>Fuente</th><th class="no-print"></th></tr></thead><tbody>${N.filas.map((x,i)=>`<tr>${x.map((c,j)=>`<td contenteditable="true" title="Haga clic para editar" style="white-space:normal;cursor:text;${j?'':'font-weight:700'}" oninput="S.normas.filas[${i}][${j}]=this.textContent;guardar()" onblur="S.normas.filas[${i}][${j}]=this.textContent;guardar()">${esc(c)}</td>`).join('')}<td class="no-print"><button class="btn btn-sm btn-red" onclick="S.normas.filas.splice(${i},1);guardar();pNormas()">✕</button></td></tr>`).join('')}</tbody></table></div>
  <div class="sb" style="margin-top:12px"><div class="sbt">Lo que este programa no hace</div><textarea class="inp" aria-label="Lo que no hace" oninput="S.normas.no=this.value;guardar()">${esc(N.no)}</textarea></div>`;
}
function normasAgregar(){normasOk().filas.push(['','','']);guardar();pNormas();const trs=document.querySelectorAll('#f-normas tbody tr');const tr=trs[trs.length-1];const c=tr&&tr.querySelector('td[contenteditable="true"]');if(c){c.focus();const r=document.createRange();r.selectNodeContents(c);r.collapse(false);const s=window.getSelection();s.removeAllRanges();s.addRange(r);}}
function normasGuardar(){guardar();const m=$('normas-msg');if(m){m.textContent='✓ Cambios guardados';m.style.display='inline';clearTimeout(window._normasMsg);window._normasMsg=setTimeout(()=>{if(m)m.style.display='none'},2500)}}

// ── Respaldo, importación y limpieza ──
function respaldo(){descargar(`NOMISENA_respaldo_${hoy()}.json`,JSON.stringify({params:S.params,empleados:S.empleados,novedades:S.novedades,periodo:S.periodo,pendientes:S.pendientes,historial:S.historial,normas:S.normas,branding:S.branding},null,1),'application/json')}
const cl=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim();
const dinero=x=>{const t=String(x||'').replace(/[$\s]/g,'');return (/^\d{1,3}([.,]\d{3})+$/.test(t)?+t.replace(/[.,]/g,''):parseFloat(t.replace(',','.')))||0};
function empleadosDeFilas(filas,errores){
  const h=filas.findIndex(c=>c&&/^(id|identificaci)/i.test(c[0]||''));if(h<0)return null;
  const hd=(filas[h]||[]).map(cl),col=re=>hd.findIndex(x=>x&&re.test(x)),v=(c,re)=>{const j=col(re);return j<0?'':(c[j]||'')};
  const out=[],rs=filas.slice(h+1);
  rs.forEach((c,i)=>{ if(!c||!c[0])return;if(/^(id|identificaci)/i.test(c[0]))return;
    const fila=h+i+2,g=x=>cl(x),tc=g(v(c,/tipo de contrato|^contrato/)),din=re=>dinero(v(c,re));
    const sal=dinero(v(c,/^salario( |$)(?!integral)/)),ing=XL.serialAFecha(v(c,/ingreso/)),ff=XL.serialAFecha(v(c,/^fin del/));
    if(!v(c,/nombre/)||!sal||!ing){errores.push(`Empleados, fila ${fila}: falta nombre, salario o fecha de ingreso.`);return}
    const ds=DIAS.indexOf(g(v(c,/descanso/)).replace('miercoles','miércoles').replace('sabado','sábado')),au=g(v(c,/^auxilio/)),mod=g(v(c,/modalidad/));
    const e={id:String(c[0]).replace(/\.0$/,''),nombre:v(c,/nombre/),cargo:v(c,/cargo/),tipo:/operat/.test(g(v(c,/^tipo$/)))?'Operativo':'Administrativo',salario:sal,contrato:/fijo/.test(tc)?'Término fijo':/obra/.test(tc)?'Obra o labor':/aprend/.test(tc)?'Aprendizaje':'Indefinido',ingreso:ing,fecha_fin:ff||'',riesgo:v(c,/riesgo/)||'Riesgo I',dia_descanso:ds<0?0:ds,aux_modo:/no aplica/.test(au)?'no':/conect/.test(au)?'conectividad':'auto',integral:g(v(c,/integral/))==='si',apr_modalidad:/dual/.test(mod)?'dual':/univ/.test(mod)?'universitario':'tradicional',apr_etapa:/pract/.test(g(v(c,/etapa aprendiz/)))?'practica':'lectiva',apr_inicio_prac:XL.serialAFecha(v(c,/inicio etapa/))||'',ded_vivienda:din(/vivienda/),ded_prepagada:din(/prepagada/),ded_afc:din(/afc/),ded_dep:g(v(c,/dependientes/))==='si',vac_previos:din(/vacaciones/)};
    out.push(e)});
  return out;
}
function cargarLibro(L){
  const er=[],res={emp:0,nov:0};
  const em=L.Empresa||[],val=et=>{const f=em.find(c=>c&&cl(c[0]).startsWith(et));return f?(f[1]||''):''};
  if(val('razon'))S.params.empresa=val('razon');if(val('nit'))S.params.nit=val('nit');
  const ex=cl(val('¿empresa')||val('empresa exonerada'));if(ex==='si'||ex==='no')S.params.exonerada=ex.toUpperCase();
  const pe=cl(val('periodicidad')),fi=XL.serialAFecha(val('fecha de inicio'));
  if(pe||fi){const t=['quincenal','decadal','mensual','semanal'].includes(pe)?pe:S.periodo.tipo;S.periodo=NM.periodo(t,fi||S.periodo.desde)}
  if(L.Empleados){const lista=empleadosDeFilas(L.Empleados,er)||[];lista.forEach(e=>{const k=S.empleados.findIndex(x=>x.id===e.id);k>=0?S.empleados[k]={...S.empleados[k],...e}:S.empleados.push(e)});res.emp=lista.length}
  if(L.Novedades){
    const pr={},por={};Object.entries(NM.NOVS).forEach(([k,d])=>por[cl(d.l)]=k);
    (L.Novedades||[]).forEach((c,i)=>{ if(i===0||!c)return;const id=String(c[0]||'').replace(/\.0$/,'');if(!id&&!c[2])return;const f=i+1,t=por[cl(c[2])],ini=XL.serialAFecha(c[3]),fin=XL.serialAFecha(c[4]),d=t&&NM.NOVS[t];
      if(!S.empleados.some(e=>e.id===id)){er.push(`Novedades, fila ${f}: la identificación ${id||'(vacía)'} no está en Empleados.`);return}
      if(!t){er.push(`Novedades, fila ${f}: la novedad "${c[2]||''}" no existe.`);return}
      if(!ini||!fin){er.push(`Novedades, fila ${f}: faltan la fecha de inicio o la de fin, o no son fechas válidas.`);return}
      if(fin<ini){er.push(`Novedades, fila ${f}: la fecha de fin es anterior a la de inicio.`);return}
      const cant=c[5]===''||c[5]==null?'':+String(c[5]).replace(',','.');
      if(d.u!=='dias'&&!(cant>0)){er.push(`Novedades, fila ${f}: falta la cantidad.`);return}
      (pr[id]=pr[id]||[]).push({tipo:t,ini,fin,cant});res.nov++});
    if(res.nov||Object.keys(pr).length){S.empleados.forEach(e=>{if(!e.retirado)S.novedades[e.id]={items:pr[e.id]||[]}})}
  }
  guardar();ir('novedades');
  $('modal-caja').innerHTML=`<div class="fila ent"><div class="sbt">Excel cargado</div><button class="btn btn-sm btn-blue" onclick="cerrarModal()">Cerrar</button></div><p style="font-size:13px;margin:8px 0">Se leyeron ${res.emp} empleados y ${res.nov} novedades. Periodo abierto: ${fF(S.periodo.desde)} al ${fF(S.periodo.hasta)}.</p>${er.length?`<div class="alert-mal"><b>${er.length} fila(s) no se cargaron:</b><br>${er.slice(0,40).map(esc).join('<br>')}${er.length>40?'<br>…':''}</div>`:'<div class="alert-info">Todas las filas quedaron cargadas.</div>'}`;
  $('modal').style.display='flex';
}
function importar(){
  const i=document.createElement('input');i.type='file';i.accept='.xlsx,.json,.csv,.tsv,.txt,.xls';
  i.onchange=async()=>{const f=i.files[0];if(!f)return;try{
    if(/\.xlsx$/i.test(f.name)){cargarLibro(await XL.leer(await f.arrayBuffer()));return}
    const txt=await f.text();
    if(/\.json$/i.test(f.name)){const d=JSON.parse(txt);
      if(d.periodo&&d.historial){S={...vacio(),...d,params:{...JSON.parse(JSON.stringify(NM.PARAMS)),...d.params}};migrar(S.novedades,S.periodo)}
      else if(d.empleados){S.empleados=d.empleados.map(e=>({...e,contrato:/fijo/i.test(e.contrato)?'Término fijo':e.contrato}))}else throw new Error('El archivo no tiene datos de NOMISENA.');
      guardar();ir('personal');alert('Datos importados.');return}
    let filas;
    if(/<table/i.test(txt)){const t=new DOMParser().parseFromString(txt,'text/html');filas=[...t.querySelectorAll('tr')].map(r=>[...r.cells].map(c=>c.textContent.trim()))}
    else{const sep=txt.includes('\t')?'\t':txt.split('\n')[0].includes(';')?';':',';filas=txt.split(/\r?\n/).filter(Boolean).map(l=>l.split(sep).map(c=>c.trim()))}
    cargarLibro({Empleados:filas});
  }catch(e){alert('No se pudo cargar: '+e.message)}};i.click();
}
function plantillaVacia(){const b=Uint8Array.from(atob(PLANTILLA),c=>c.charCodeAt(0));descargar('NOMISENA_Plantilla_2026.xlsx',b,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
async function exportarExcel(){
  const p=S.params,per=S.periodo,AUX={auto:'Transporte',no:'No aplica',conectividad:'Conectividad'},cap=x=>x?x[0].toUpperCase()+x.slice(1):'';
  const emp=S.empleados.map((e,i)=>[i+2,[e.id,e.nombre,e.cargo||null,e.tipo||'Administrativo',+e.salario,e.contrato,e.ingreso,e.fecha_fin||null,e.riesgo,DIAS[e.dia_descanso??0],AUX[e.aux_modo||'auto'],e.integral?'SI':'NO',e.contrato==='Aprendizaje'?cap(e.apr_modalidad):null,e.contrato==='Aprendizaje'?(e.apr_etapa==='practica'?'Práctica':'Lectiva'):null,e.apr_inicio_prac||null,+e.ded_vivienda||null,+e.ded_prepagada||null,+e.ded_afc||null,e.ded_dep?'SI':'NO',+e.vac_previos||null]]);
  const nov=[];activos().forEach(e=>novDe(e.id).items.forEach(it=>{const d=NM.NOVS[it.tipo];if(d)nov.push([nov.length+2,[e.id,undefined,d.l,it.ini||null,it.fin||it.ini||null,it.cant===''||it.cant==null?null:+it.cant]])}));
  const b=await XL.llenar(PLANTILLA,{Empresa:[[2,[undefined,p.empresa||null]],[3,[undefined,p.nit||null]],[4,[undefined,p.exonerada]],[5,[undefined,cap(per.tipo)]],[6,[undefined,per.desde]]],Empleados:emp,Novedades:nov});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`NOMISENA_datos_${hoy()}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function resetear(){
  if(!confirm('¿Dejar todo en limpio? Se borran personas, novedades, nóminas cerradas y datos de la empresa. Descargue antes un respaldo si lo necesita.'))return;
  try{localStorage.removeItem(LS)}catch(e){}var _br=S.branding;S=vacio();S.branding=_br||{logo:null,fondo:null};aplicarBranding();guardar();ir('inicio');
}
const PINTA={dashboard:pDashboard,inicio:pInicio,empresa:pEmpresa,personal:pPersonal,novedades:pNovedades,nomina:pNomina,desprendible:pDesprendible,prestaciones:pPrestaciones,liquidacion:pLiquidacion,ejemplo:pEjemplo,normas:pNormas};
cargar();aplicarBranding();if(document.getElementById('f-inicio')){ir(location.hash==='#normas'&&document.getElementById('f-normas')?'normas':'inicio');}