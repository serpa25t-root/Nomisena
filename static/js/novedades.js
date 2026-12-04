// Novedades module for NOMISENA v4
// Extracted from NOMISENA_V4_2026.html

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
