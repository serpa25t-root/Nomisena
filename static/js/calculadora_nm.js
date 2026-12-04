// ═══ Motor de cálculo NOMISENA · sin dependencias de pantalla ═══
const NM=(()=>{
const NOVS={
 falta:{l:'Falta sin justa causa',g:'Faltas y permisos sin pago',u:'dias'},
 permiso_nr:{l:'Permiso o licencia no remunerada',g:'Faltas y permisos sin pago',u:'dias'},
 suspension:{l:'Suspensión disciplinaria',g:'Faltas y permisos sin pago',u:'dias'},
 perm_rem:{l:'Permiso o licencia remunerada',g:'Días pagados sin trabajar',u:'dias'},
 vacaciones:{l:'Vacaciones',g:'Días pagados sin trabajar',u:'dias',c:'Días hábiles de vacaciones'},
 inc_eg:{l:'Incapacidad por enfermedad general',g:'Días pagados sin trabajar',u:'dias',c:'Días anteriores, si es prórroga'},
 inc_arl:{l:'Incapacidad laboral ARL',g:'Días pagados sin trabajar',u:'dias'},
 lic_mat:{l:'Licencia de maternidad o paternidad',g:'Días pagados sin trabajar',u:'dias'},
 horas_desc:{l:'Horas no laboradas',g:'Horas',u:'horas'},
 he_d:{l:'Hora extra diurna',g:'Horas',u:'horas'},
 he_n:{l:'Hora extra nocturna',g:'Horas',u:'horas'},
 he_dd:{l:'Hora extra diurna en domingo o festivo',g:'Horas',u:'horas'},
 he_nd:{l:'Hora extra nocturna en domingo o festivo',g:'Horas',u:'horas'},
 rec_n:{l:'Recargo nocturno',g:'Horas',u:'horas'},
 rec_dd:{l:'Domingo o festivo ocasional en dinero, diurno',g:'Domingos y festivos trabajados',u:'horas'},
 rec_nd:{l:'Domingo o festivo ocasional en dinero, nocturno',g:'Domingos y festivos trabajados',u:'horas'},
 rec_ddc:{l:'Domingo o festivo ocasional con compensatorio, diurno',g:'Domingos y festivos trabajados',u:'horas'},
 rec_ndc:{l:'Domingo o festivo ocasional con compensatorio, nocturno',g:'Domingos y festivos trabajados',u:'horas'},
 rec_dh:{l:'Domingo o festivo habitual, diurno',g:'Domingos y festivos trabajados',u:'horas'},
 rec_nh:{l:'Domingo o festivo habitual, nocturno',g:'Domingos y festivos trabajados',u:'horas'},
 comision:{l:'Comisión',g:'Otros pagos',u:'valor'},
 bonif:{l:'Bonificación salarial',g:'Otros pagos',u:'valor'},
 no_sal:{l:'Pago no salarial pactado',g:'Otros pagos',u:'valor'},
 embargo:{l:'Embargo',g:'Descuentos autorizados',u:'nomina'},
 libranza:{l:'Libranza',g:'Descuentos autorizados',u:'nomina'},
 coop:{l:'Cooperativa',g:'Descuentos autorizados',u:'nomina'},
 otros:{l:'Otro descuento',g:'Descuentos autorizados',u:'nomina'}};
const RIESGOS={'Riesgo I':0.00522,'Riesgo II':0.01044,'Riesgo III':0.02436,'Riesgo IV':0.0435,'Riesgo V':0.0696};
const PARAMS={empresa:'',nit:'',anio:2026,smlv:1750905,aux_transp:249095,uvt:52374,
  horas_semana:42,horas_mes:210,horas_dia:7,dias_mes:30,
  pct_salud_emp:4,pct_pension_emp:4,pct_salud_emp2:8.5,pct_pension_emp2:12,
  pct_sena:2,pct_icbf:3,pct_caja:4,pct_ces:8.33,pct_int_ces:12,pct_prima:8.33,pct_vac:4.17,
  inc_empresa_pct:0.6667,exonerada:'SI',agente_ret:'SI',dom_permiso:'completo',sln_pension:'SI',
  f_he_d:1.25,f_he_dd:2.15,f_he_n:1.75,f_he_nd:2.65,f_rec_n:0.35,f_rec_dd:1.90,f_rec_nd:2.25,f_rec_ddc:0.90,f_rec_ndc:1.25,f_rec_dh:1.90,f_rec_nh:2.25,
  // Reglas legales editables: traen la norma vigente, se cambian si la ley cambia
  riesgo_1:0.522,riesgo_2:1.044,riesgo_3:2.436,riesgo_4:4.35,riesgo_5:6.96,
  aux_tope_smlv:2,ibc_tope_smlv:25,ns_pct:40,exon_tope_smlv:10,noexon_tope_smlv:0,
  integral_ibc_pct:70,integral_min_smlv:13,apoyo_lectiva_pct:75,dias_sem_lab:6,he_max_sem:12,fijo_max_anios:4,
  inc_eps_pct:66.67,inc_50_pct:50,inc_arl_pct:100,vac_dias_anio:15,
  ind_min_dias:15,ind_tope_smlv:10,ind_bajo_ini:30,ind_bajo_sig:20,ind_alto_ini:20,ind_alto_sig:15,
  ret_viv_uvt:100,ret_prep_uvt:16,ret_dep_uvt:32,ret_dep_pct:10,ret_afc_pct:30,ret_afc_uvt:3800,ret_ex_pct:25,ret_ex_uvt:790,ret_lim_pct:40,ret_lim_uvt:1340,ret_ind_uvt:204,ret_ind_pct:20,
  tabla_fsp:[{hasta:4,inc:false,pct:0},{hasta:16,inc:false,pct:1},{hasta:17,inc:true,pct:1.2},{hasta:18,inc:true,pct:1.4},{hasta:19,inc:true,pct:1.6},{hasta:20,inc:true,pct:1.8},{hasta:999999,inc:true,pct:2}],
  tabla_ret:[{desde:95,pct:19,suma:0},{desde:150,pct:28,suma:10},{desde:360,pct:33,suma:69},{desde:640,pct:35,suma:162},{desde:945,pct:37,suma:268},{desde:2300,pct:39,suma:770}]};

// ── Fechas (siempre en UTC para que la zona horaria no corra los días) ──
const tDe=s=>{const[a,m,d]=s.split('-').map(Number);return Date.UTC(a,m-1,d)};
const sDe=t=>new Date(t).toISOString().slice(0,10);
const sumaDias=(s,k)=>sDe(tDe(s)+k*864e5);
const dow=s=>new Date(tDe(s)).getUTCDay();
const ultimoDia=s=>{const[a,m]=s.split('-').map(Number);return new Date(Date.UTC(a,m,0)).getUTCDate()};
const mx=(a,b)=>a>b?a:b, mn=(a,b)=>a<b?a:b;
// Año comercial: todo mes vale 30 días; el último día del mes cierra en 30.
function dias360(a,b){
  if(!a||!b||b<a)return 0;
  const[y1,m1,d1]=a.split('-').map(Number),[y2,m2,d2]=b.split('-').map(Number);
  const i=Math.min(d1,30), f=d2===ultimoDia(b)?30:Math.min(d2,30);
  return (y2-y1)*360+(m2-m1)*30+f-i+1;
}
function periodo(tipo,ref){
  const[y,m,d]=ref.split('-').map(Number),mm=String(m).padStart(2,'0'),u=ultimoDia(ref),b=`${y}-${mm}-`;
  const z=k=>String(k).padStart(2,'0');
  if(tipo==='mensual')return{tipo,desde:b+'01',hasta:b+z(u)};
  if(tipo==='quincenal')return d<=15?{tipo,desde:b+'01',hasta:b+'15'}:{tipo,desde:b+'16',hasta:b+z(u)};
  if(tipo==='decadal')return d<=10?{tipo,desde:b+'01',hasta:b+'10'}:d<=20?{tipo,desde:b+'11',hasta:b+'20'}:{tipo,desde:b+'21',hasta:b+z(u)};
  const l=sumaDias(ref,-((dow(ref)+6)%7));return{tipo:'semanal',desde:l,hasta:sumaDias(l,6)};
}
const siguiente=per=>periodo(per.tipo,sumaDias(per.hasta,1));
const diasPeriodo=(per,a,b)=>per.tipo==='semanal'?((tDe(b)-tDe(a))/864e5+1):dias360(a,b);

// ── Tablas legales ──
function tasaFSP(ibc,sml,p){const x=ibc/sml,t=(p&&p.tabla_fsp)||PARAMS.tabla_fsp;for(const f of t)if(f.inc?x<=f.hasta:x<f.hasta)return +f.pct;return t.length?+t[t.length-1].pct:0}
function tablaRet(u,p){ // Art. 383 E.T., resultado en UVT
  const t=(p&&p.tabla_ret)||PARAMS.tabla_ret;let f=null;t.forEach(r=>{if(u>+r.desde)f=r});
  return f?(u-f.desde)*f.pct/100+ +f.suma:0;
}
const tasaARL=(e,p)=>{const k=String(e.riesgo||'').split(' ')[1],m={I:1,II:2,III:3,IV:4,V:5}[k]||1;return (+p['riesgo_'+m]||0)/100};
const num=v=>{const x=parseFloat(v);return isFinite(x)?x:0};
const R=Math.round;
const esApr=e=>e.contrato==='Aprendizaje';
function faseLectiva(e){return esApr(e)&&e.apr_modalidad!=='dual'&&e.apr_etapa==='lectiva'}
const esInt=e=>!!e.integral&&!esApr(e);
function apoyoMinimo(e,p){
  if(e.apr_modalidad==='universitario')return p.smlv;
  return e.apr_etapa==='lectiva'?num(p.apoyo_lectiva_pct)/100*p.smlv:p.smlv; // en dual, "lectiva" equivale al primer año
}
function descansoDe(fecha,e){const dd=e.dia_descanso==null||e.dia_descanso===''?0:+e.dia_descanso;return sumaDias(fecha,(dd-dow(fecha)+7)%7)}
function derechoAux(e,baseAux,p){
  if(esInt(e)||faseLectiva(e)||e.aux_modo==='no')return 0;
  const t=num(p.aux_tope_smlv)*p.smlv;
  if(e.aux_modo==='conectividad')return baseAux<t?1:0;
  return baseAux<=t?1:0;
}

// ── Domingos: art. 173 CST ──
function domingosDe(aus,e,per,p){
  const sem={},fechas=new Set(aus.map(a=>a.fecha));
  aus.forEach(a=>{
    if(a.tipo==='suspension')return;
    const r=descansoDe(a.fecha,e); if(r===a.fecha)return;
    const s=sem[r]||(sem[r]={inj:0,perm:0}); a.tipo==='injustificada'?s.inj++:s.perm++;
  });
  const hoy=[],pend=[];
  Object.keys(sem).sort().forEach(r=>{
    if(fechas.has(r))return; // el día de descanso ya quedó sin pago dentro de la licencia
    const s=sem[r],modo=p.dom_permiso||'completo';
    const peso=s.inj?1:modo==='completo'?1:modo==='proporcional'?Math.min(1,s.perm/(num(p.dias_sem_lab)||6)):0;
    if(!peso)return;
    if(e.retiro&&r>e.retiro)return; // retiro antes del domingo: no se causa
    (r<=per.hasta?hoy:pend).push({fecha:r,peso});
  });
  return{hoy,pend};
}

const ACUM0={ibcCot:0,fsp:0,salarial:0,nosal:0,exceso:0,ingresoRet:0,dedSS:0,ret:0,varAux:0};
function ctxDe(S,empId,per){
  const mes=per.hasta.slice(0,7),acum={...ACUM0};
  (S.historial||[]).forEach(h=>h.filas.forEach(f=>{
    if(f.empId===empId&&h.hasta.slice(0,7)===mes&&h.hasta<per.desde)for(const k in acum)acum[k]+=num(f.ac&&f.ac[k]);
  }));
  const pend=(S.pendientes||[]).filter(x=>x.empId===empId&&x.estado==='pendiente'&&x.fecha<=per.hasta);
  const ini=sumaDias(per.desde,-360),h=acumHist(S,empId,ini,per.desde);
  return{acum,pend,varVac:h.meses?h.varVac/h.meses:0};
}

// ── De filas con fecha de inicio y fin a los valores del periodo ──
function rango(a,b){const o=[];for(let f=a;f<=b;f=sumaDias(f,1))o.push(f);return o}
function diasEnPeriodo(it,per){
  const ini=it.ini,fin=it.fin||it.ini;if(!ini||fin<ini)return 0;
  const a=mx(ini,per.desde),b=mn(fin,per.hasta);if(a>b)return 0;
  return per.tipo==='semanal'?rango(a,b).length:dias360(a,b);
}
function expandir(items,per,e,p){
  const o={ausencias:[],_adv:[]},sum=(k,v)=>o[k]=num(o[k])+num(v);let dDesc=0;
  const MAPA={falta:'injustificada',permiso_nr:'permiso_nr',suspension:'suspension'};
  (items||[]).forEach(it=>{
    const d=NOVS[it.tipo];if(!d)return;
    const ini=it.ini,fin=it.fin||it.ini;
    if(!ini){o._adv.push(`${d.l}: falta la fecha de inicio.`);return}
    if(fin<ini){o._adv.push(`${d.l}: la fecha fin es anterior a la de inicio.`);return}
    const en=fin>=per.desde&&fin<=per.hasta,cruza=ini<=per.hasta&&fin>=per.desde;
    if(d.u==='horas'||d.u==='valor'){
      if(!en)return;
      if(ini<per.desde)o._adv.push(`${d.l}: empieza antes del periodo. Registre solo lo de este corte.`);
      if(it.tipo==='comision'){o.com_base=num(o.com_base)+num(it.cant);o.com_pct=100}else sum(it.tipo,it.cant);
      if(/^rec_[dn]d|^rec_[dn]h/.test(it.tipo))dDesc+=rango(ini,fin).length;
      return;
    }
    if(d.u==='nomina'){if(cruza)sum(it.tipo,it.cant);return}
    const t=diasEnPeriodo(it,per);if(!t)return;
    const a=mx(ini,per.desde),b=mn(fin,per.hasta);
    if(MAPA[it.tipo]){
      let f=rango(a,b);
      if(it.tipo==='falta'){const sd=f.filter(x=>descansoDe(x,e)!==x);if(f.length>1)f=sd;f.forEach(x=>o.ausencias.push({fecha:x,tipo:MAPA[it.tipo]}))}
      else f.forEach((x,i)=>o.ausencias.push({fecha:x,tipo:MAPA[it.tipo],dias:i===0?t-(f.length-1):1}));
    }else if(it.tipo==='perm_rem')sum('perm_rem',t);
    else if(it.tipo==='vacaciones'){sum('vac_cal',t);if(ini>=per.desde)sum('vac_hab',it.cant)}
    else if(it.tipo==='inc_arl')sum('inc_arl',t);
    else if(it.tipo==='lic_mat')sum('lic_mat',t);
    else if(it.tipo==='inc_eg'){
      const f=rango(a,b),k0=num(it.cant),nd=x=>k0+(tDe(x)-tDe(ini))/864e5+1,bk=n=>n<=2?'inc_emp':n<=90?'inc_eps':'inc_50';
      f.forEach(x=>sum(bk(nd(x)),1));sum(bk(nd(f[f.length-1])),t-f.length);
      if(nd(f[f.length-1])>180)o._adv.push('La incapacidad pasa de 180 días. Revise quién la paga desde el día 181.');
    }
  });
  if(dDesc>2&&(num(o.rec_dd)+num(o.rec_nd)+num(o.rec_ddc)+num(o.rec_ndc)))o._adv.push('Hay 3 o más domingos o festivos trabajados: la ley los trata como habituales, no ocasionales.');
  return o;
}

// ── Liquidación de un periodo ──
function calc(e,nv,per,p,ctx){
  nv=nv||{};ctx=ctx||{acum:{...ACUM0},pend:[],varVac:0};
  const A=ctx.acum,sml=num(p.smlv),sal=num(e.salario),adv=[...(nv._adv||[])],vD=sal/30,smlD=sml/30;
  const hMes=num(p.horas_mes)||210,vH=sal/hMes,uvt=num(p.uvt);
  const lectiva=faseLectiva(e),integral=esInt(e),fI=integral?num(p.integral_ibc_pct)/100:1;
  const ini=e.ingreso?mx(per.desde,e.ingreso):per.desde,fin=e.retiro?mn(per.hasta,e.retiro):per.hasta;
  const base=ini<=fin?diasPeriodo(per,ini,fin):0;
  const aus=(nv.ausencias||[]).filter(a=>a.fecha);
  const fuera=aus.filter(a=>a.fecha<per.desde||a.fecha>per.hasta);
  if(fuera.length)adv.push(`Hay ${fuera.length} ausencia(s) con fecha fuera del periodo. No se tuvieron en cuenta.`);
  const ausOk=aus.filter(a=>a.fecha>=per.desde&&a.fecha<=per.hasta);
  const malDesc=ausOk.filter(a=>a.tipo==='injustificada'&&descansoDe(a.fecha,e)===a.fecha);
  if(malDesc.length)adv.push('Registró una ausencia injustificada en el día de descanso. Ese día no es laboral: corrija la fecha.');
  const ausV=ausOk.filter(a=>!malDesc.includes(a));
  const dom=domingosDe(ausV,e,per,p);
  const domTraidos=(ctx.pend||[]).filter(x=>!e.retiro||x.fecha<=e.retiro);
  const domHoy=[...domTraidos.map(x=>({fecha:x.fecha,peso:x.peso,id:x.id,traido:true})),...dom.hoy];
  const domDias=domHoy.reduce((a,x)=>a+x.peso,0);
  const nAus=ausV.reduce((a,x)=>a+(x.dias==null?1:x.dias),0),perm=num(nv.perm_rem),incE=num(nv.inc_emp),incS=num(nv.inc_eps),inc5=num(nv.inc_50),
        incA=num(nv.inc_arl),lic=num(nv.lic_mat),vacC=num(nv.vac_cal);
  const noLab=incE+incS+inc5+incA+lic+vacC;
  let dS0=base-nAus-domDias-noLab;
  if(dS0<0){adv.push('Las novedades superan los días del periodo. Revise los días registrados.');dS0=0}
  const diasPag=Math.max(0,dS0-perm);
  const sueldo=R(vD*diasPag-num(nv.horas_desc)*vH),permPago=R(vD*Math.min(perm,dS0));
  const f=(k,d)=>R(num(nv[k])*num(p[d])*vH);
  const he_d=f('he_d','f_he_d'),he_dd=f('he_dd','f_he_dd'),he_n=f('he_n','f_he_n'),he_nd=f('he_nd','f_he_nd'),
        rec_n=f('rec_n','f_rec_n'),rec_dd=f('rec_dd','f_rec_dd'),rec_nd=f('rec_nd','f_rec_nd'),
        rec_ddc=f('rec_ddc','f_rec_ddc'),rec_ndc=f('rec_ndc','f_rec_ndc'),rec_dh=f('rec_dh','f_rec_dh'),rec_nh=f('rec_nh','f_rec_nh');
  let he=he_d+he_dd+he_n+he_nd+rec_n+rec_dd+rec_nd+rec_ddc+rec_ndc+rec_dh+rec_nh;
  if(integral&&he){adv.push('El salario integral ya compensa extras y recargos: esas horas no se pagan.');he=0}
  const hExtra=num(nv.he_d)+num(nv.he_dd)+num(nv.he_n)+num(nv.he_nd),sem=Math.max(1,base/7);
  if(hExtra>num(p.he_max_sem)*sem+1e-9)adv.push(`Las horas extra pasan de ${p.he_max_sem} por semana, el límite legal fuera de seguridad y salud.`);
  const com=R(num(nv.com_base)*num(nv.com_pct)/100),bonifS=R(num(nv.bonif)),noSal=R(num(nv.no_sal));
  const incEmp=incE?R(p.inc_empresa_pct>=1?vD*incE:Math.max(vD*num(p.inc_empresa_pct),smlD)*incE):0;
  const incEPS=incS?R(Math.max(vD*num(p.inc_eps_pct)/100,smlD)*incS):0, inc50=inc5?R(Math.max(vD*num(p.inc_50_pct)/100,smlD)*inc5):0;
  const incARL=R(vD*incA*num(p.inc_arl_pct)/100), licMat=R(vD*lic), incTot=incEmp+incEPS+inc50+incARL;
  const varVac=num(nv.vac_var!=null&&nv.vac_var!==''?nv.vac_var:ctx.varVac);
  const vacP=R((sal+varVac)/30*vacC);
  const salarial=sueldo+permPago+he+com+bonifS;
  // auxilio: solo días trabajados; el descanso perdido no le resta (Ley 15/1959)
  const dAux=Math.max(0,base-nAus-noLab-perm),baseAux=sal+A.varAux+com+bonifS;
  const auxT=derechoAux(e,baseAux,p)?R(num(p.aux_transp)/30*dAux):0;
  const dev=salarial+noSal+auxT+incTot+licMat+vacP;
  // IBC: pagos no salariales por encima del 40% (art. 30 Ley 1393/2010), cálculo mensual
  const salMes=A.salarial+salarial,nsMes=A.nosal+noSal,exMes=Math.max(0,nsMes-num(p.ns_pct)/100*(salMes+nsMes)),exP=exMes-A.exceso;
  const ibcBruto=fI*(salarial+vacP)+incTot+licMat+exP;
  const diasCot=Math.max(0,base-nAus-domDias),tope=num(p.ibc_tope_smlv)*sml;
  const ibc1=Math.max(ibcBruto,smlD*diasCot);
  const ibc=R(Math.max(0,Math.min(A.ibcCot+ibc1,tope)-A.ibcCot));
  const bT=Math.min(ibc,R(ibcBruto)),dif=ibc-bT;
  const dS=lectiva?0:R(bT*num(p.pct_salud_emp)/100),dP=lectiva?0:R(bT*num(p.pct_pension_emp)/100);
  const ref=Math.max(fI*sal,A.ibcCot+ibc),tasa=lectiva?0:tasaFSP(Math.min(ref,tope),sml,p);
  const fsp=Math.max(0,R(tasa*(A.ibcCot+ibc)/100)-A.fsp);
  // Art. 114-1: el tope se mide sobre lo salarial del mes (DIAN 956/2024 y 7196/2025)
  const base10=Math.max(sal,salMes),sobre10=base10>=num(p.exon_tope_smlv)*sml,exon=String(p.exonerada).toUpperCase()==='SI',exento=exon&&!sobre10;
  const sinPF=exento||(!exon&&base10<num(p.noexon_tope_smlv)*sml);
  // SLN: ausencias y descansos no pagados. Empleador: salud sobre último salario (art. 3.2.5.2 D.780/2016)
  const slnD=nAus+domDias,baseSLN=R(Math.max(Math.min(fI*sal,tope)/30,smlD)*slnD);
  const pS2=num(p.pct_salud_emp2)/100,pP2=num(p.pct_pension_emp2)/100;
  let aS2,aP2;
  if(lectiva){aS2=R(ibc*(pS2+num(p.pct_salud_emp)/100));aP2=0}
  else{
    aS2=(exento?0:R(ibc*pS2)+R(baseSLN*pS2))+R(dif*num(p.pct_salud_emp)/100);
    aP2=R(ibc*pP2)+(p.sln_pension==='SI'?R(baseSLN*pP2):0)+R(dif*num(p.pct_pension_emp)/100);
  }
  const dARL=Math.max(0,base-nAus-domDias-noLab-perm);
  const bARL=Math.min(Math.max(fI*(sueldo+he+com+bonifS)+exP,smlD*dARL),ibc);
  const aARL=R(bARL*tasaARL(e,p));
  const basePF=lectiva?0:R(fI*(salarial+vacP));
  const aCaja=R(basePF*num(p.pct_caja)/100),aSENA=sinPF?0:R(basePF*num(p.pct_sena)/100),aICBF=sinPF?0:R(basePF*num(p.pct_icbf)/100);
  // Retención procedimiento 1, acumulada en el mes
  let ret=0,baseRet=0;
  const ingP=R(fI*(salarial+vacP))+incTot+licMat+auxT+noSal,ingMes=A.ingresoRet+ingP,incr=A.dedSS+dS+dP+fsp;
  if(p.agente_ret==='SI'&&!lectiva&&uvt){
    const neto=ingMes-incr,dV=Math.min(num(e.ded_vivienda),num(p.ret_viv_uvt)*uvt),dM=Math.min(num(e.ded_prepagada),num(p.ret_prep_uvt)*uvt),
      dD=e.ded_dep?Math.min(num(p.ret_dep_pct)/100*ingMes,num(p.ret_dep_uvt)*uvt):0,afc=Math.min(num(e.ded_afc),num(p.ret_afc_pct)/100*ingMes,num(p.ret_afc_uvt)/12*uvt),
      d=dV+dM+dD,ex=Math.min(num(p.ret_ex_pct)/100*Math.max(0,neto-d-afc),num(p.ret_ex_uvt)/12*uvt),ben=Math.min(d+afc+ex,num(p.ret_lim_pct)/100*neto,num(p.ret_lim_uvt)/12*uvt);
    baseRet=Math.max(0,neto-ben);ret=Math.max(0,R(tablaRet(baseRet/uvt,p)*uvt)-A.ret);
  }
  const dO=R(num(nv.embargo)+num(nv.libranza)+num(nv.coop)+num(nv.otros));
  const ded=dS+dP+fsp+ret+dO,neto=dev-ded;
  if(neto<0)adv.push('El neto dio negativo. Revise embargos y descuentos.');
  if(sal&&!esApr(e)&&sal<sml)adv.push('El salario está por debajo del mínimo. Si es tiempo parcial, el aporte se ajusta al mínimo por días.');
  if(esApr(e)&&sal<apoyoMinimo(e,p))adv.push(`El apoyo de sostenimiento mínimo para esta etapa es ${R(apoyoMinimo(e,p)).toLocaleString('es-CO')}.`);
  if(integral&&sal<num(p.integral_min_smlv)*sml)adv.push(`El salario integral no puede ser menor a ${p.integral_min_smlv} SMLMV.`);
  const paraf=aSENA+aICBF+aCaja,seg=aS2+aP2+aARL;
  const derecho=!integral&&!lectiva;
  const bP=salarial+incTot+licMat+vacP+auxT;
  const pCes=derecho?R(bP*num(p.pct_ces)/100):0,pInt=derecho?R(pCes*num(p.pct_int_ces)/100):0,pPrim=derecho?R(bP*num(p.pct_prima)/100):0;
  const pVac=lectiva?0:R((sueldo+permPago+com+rec_n+bonifS+incTot+licMat)*num(p.pct_vac)/100);
  const prov=pCes+pInt+pPrim+pVac,costoReal=dev+seg+paraf+prov;
  return{ini,fin,base,diasPag:dS0,nAus,ausV,domHoy,domDias,domPend:dom.pend,dAux,diasCot,slnD,baseSLN,vH,hMes,
    sueldo,permPago,auxT,incEmp,incEPS,inc50,incARL,licMat,incTot,vacP,
    he,he_d,he_dd,he_n,he_nd,rec_n,rec_dd,rec_nd,rec_ddc,rec_ndc,rec_dh,rec_nh,com,bonifS,noSal,salarial,dev,
    ibc,exP,dS,dP,fsp,tasaFSP:tasa,ret,baseRet,dO,ded,neto,
    aS2,aP2,aARL,aSENA,aICBF,aCaja,seg,paraf,exento,sobre10,exon,lectiva,integral,
    pCes,pInt,pPrim,pVac,prov,costoReal,adv,
    ac:{ibcCot:ibc,fsp,salarial,nosal:noSal,exceso:exP,ingresoRet:ingP,dedSS:dS+dP+fsp,ret,varAux:com+bonifS},
    varPrest:he+com+bonifS,varVac:com+rec_n+bonifS,
    diasSusp:ausV.filter(a=>a.tipo!=='injustificada').reduce((a,x)=>a+(x.dias==null?1:x.dias),0),
    diasInj:ausV.filter(a=>a.tipo==='injustificada').length+domDias,vacHab:num(nv.vac_hab)};
}

// ── Historial y promedios ──
function acumHist(S,empId,desde,hasta){
  const o={varPrest:0,varVac:0,diasSusp:0,diasInj:0,vacHab:0,dias:0,meses:0,ultimo:null};
  (S.historial||[]).forEach(h=>{
    if(h.hasta<desde||h.desde>hasta)return;
    h.filas.forEach(f=>{if(f.empId!==empId)return;
      ['varPrest','varVac','diasSusp','diasInj','vacHab'].forEach(k=>o[k]+=num(f[k]));
      o.dias+=num(f.base);if(!o.ultimo||h.hasta>o.ultimo)o.ultimo=h.hasta;});
  });
  o.meses=o.dias/30;return o;
}
function ultimoCorte(S,empId){let u=null;(S.historial||[]).forEach(h=>h.filas.forEach(f=>{if(f.empId===empId&&(!u||h.hasta>u))u=h.hasta}));return u}

// ── Prestaciones ──
function inicioPrest(e,fecha){ // desde cuándo corren prestaciones
  if(!esApr(e))return e.ingreso;
  let i=mx(e.ingreso||'2025-06-25','2025-06-25');
  if(e.apr_modalidad!=='dual'){if(e.apr_etapa==='lectiva'||!e.apr_inicio_prac)return null;i=mx(i,e.apr_inicio_prac)}
  return i;
}
function basesPrest(e,p,varPrest,varVac){
  const sal=num(e.salario),aux=derechoAux(e,sal+num(varPrest),p)?num(p.aux_transp):0;
  return{sal,aux,bPrest:sal+num(varPrest)+aux,bVac:sal+num(varVac)};
}
function prima(b,desde,hasta,dInj){const dias=Math.max(0,dias360(desde,hasta)-num(dInj));return{dias,valor:R(b*dias/360)}}
function cesantias(b,desde,hasta,dSusp,dInj){
  const bruto=dias360(desde,hasta),dias=Math.max(0,bruto-num(dSusp)-num(dInj)),dInt=Math.max(0,bruto-num(dInj));
  const ces=R(b*dias/360);return{dias,dInt,ces,intereses:R(ces*dInt*.12/360)};
}
function vacaciones(b,desde,hasta,dSusp,tomados,porAnio){
  const dias=Math.max(0,dias360(desde,hasta)-num(dSusp)),cau=dias*(porAnio==null?15:num(porAnio))/360,pend=Math.max(0,cau-num(tomados));
  return{dias,causados:cau,tomados:num(tomados),pendientes:pend,valor:R(b/30*pend)};
}
function tablaPrestaciones(S,tipo,corte,varios){
  const p=S.params,y=corte.slice(0,4),out=[];
  S.empleados.filter(e=>!e.retirado).forEach(e=>{
    const ini=inicioPrest(e,corte);
    if(!ini||ini>corte||(esInt(e)&&tipo!=='vacaciones')){out.push({e,nota:esInt(e)?'Salario integral: ya incluye esta prestación':'Sin derecho en etapa lectiva',valor:0,dias:0});return}
    let d0=tipo==='prima'?mx(ini,corte.slice(5,7)<='06'?y+'-01-01':y+'-07-01'):tipo==='cesantias'?mx(ini,y+'-01-01'):ini;
    const h=acumHist(S,e.id,d0,corte),mv=dias360(d0,corte)/30;
    const hv=acumHist(S,e.id,sumaDias(corte,-359),corte);
    const ov=varios&&varios[e.id]!=null&&varios[e.id]!=='';
    const vp=ov?num(varios[e.id]):(mv?h.varPrest/Math.max(mv,1):0),vv=ov?num(varios[e.id]):(hv.meses?hv.varVac/hv.meses:0);
    const b=basesPrest(e,p,vp,vv);
    if(tipo==='prima'){const r=prima(b.bPrest,d0,corte,h.diasInj);out.push({e,desde:d0,base:b.bPrest,vari:vp,...r})}
    else if(tipo==='cesantias'){const r=cesantias(b.bPrest,d0,corte,h.diasSusp,h.diasInj);out.push({e,desde:d0,base:b.bPrest,vari:vp,dias:r.dias,ces:r.ces,intereses:r.intereses,valor:r.ces+r.intereses})}
    else{const r=vacaciones(b.bVac,d0,corte,acumHist(S,e.id,d0,corte).diasSusp,num(e.vac_previos)+h.vacHab,p.vac_dias_anio);out.push({e,desde:d0,base:b.bVac,vari:vv,...r})}
  });
  return out;
}

// ── Indemnización art. 64 CST ──
const CAUSAS={renuncia:'Renuncia voluntaria',justa:'Despido con justa causa (art. 62)',sinjusta:'Despido sin justa causa',
  imputable:'Renuncia por causa del empleador, indemnización reconocida',plazo:'Vencimiento del plazo pactado',obra:'Terminación de la obra o labor',
  mutuo:'Mutuo acuerdo',muerte:'Muerte del trabajador',prueba:'Periodo de prueba',clausura:'Clausura de la empresa con autorización'};
function indemnizacion(e,retiro,causa,salBase,p){
  if(causa!=='sinjusta'&&causa!=='imputable')return{valor:0,dias:0,texto:'Esta causa no genera indemnización.'};
  const sal=num(salBase),vD=sal/30;
  if(esApr(e)&&faseLectiva(e))return{valor:0,dias:0,texto:'En etapa lectiva no hay salario base; revise el caso con el área jurídica.'};
  if(e.contrato==='Término fijo'||e.contrato==='Obra o labor'||esApr(e)){
    const mi=num(p.ind_min_dias),rest=e.fecha_fin?dias360(sumaDias(retiro,1),e.fecha_fin):0,dias=Math.max(rest,mi);
    return{valor:R(vD*dias),dias,texto:e.contrato==='Obra o labor'?`Tiempo que faltaba de la obra: ${rest} días (mínimo legal ${mi}).`:`Tiempo que faltaba del plazo: ${rest} días (mínimo legal ${mi}).`};
  }
  const tot=dias360(e.ingreso,retiro),anios=tot/360,alto=sal>=num(p.ind_tope_smlv)*num(p.smlv);
  if(e.ingreso&&e.ingreso<='1992-12-27'){const dias=45+40*Math.max(0,anios-1);return{valor:R(vD*dias),dias,texto:'Tenía 10 años o más al 27 de diciembre de 2002: aplica el parágrafo transitorio del art. 64 (Ley 50/1990). Confirme el caso con jurídica.'}}
  const p1=num(alto?p.ind_alto_ini:p.ind_bajo_ini),sg=num(alto?p.ind_alto_sig:p.ind_bajo_sig),dias=p1+sg*Math.max(0,anios-1);
  return{valor:R(vD*dias),dias,texto:`${p1} días por el primer año y ${sg} por cada año siguiente, con su proporción (${anios.toFixed(2).replace('.',',')} años).`};
}

// ── Liquidación definitiva ──
function defaultsLiq(S,empId,retiro){
  const e=S.empleados.find(x=>x.id===empId),y=retiro.slice(0,4),ini=inicioPrest(e,retiro);
  const cIni=ini?mx(ini,y+'-01-01'):'',pIni=ini?mx(ini,retiro.slice(5,7)<='06'?y+'-01-01':y+'-07-01'):'';
  const u=ultimoCorte(S,empId),hv=acumHist(S,empId,sumaDias(retiro,-359),retiro),hc=cIni?acumHist(S,empId,cIni,retiro):{},hp=pIni?acumHist(S,empId,pIni,retiro):{},ht=ini?acumHist(S,empId,ini,retiro):{};
  const mc=hv.meses||0;
  return{empId,retiro,causa:'renuncia',preaviso:true,cIni,pIni,vIni:ini||'',pagoDesde:u?sumaDias(u,1):(e.ingreso||''),
    varPrest:R(mc?hv.varPrest/mc:0),varVac:R(mc?hv.varVac/mc:0),dSuspC:hc.diasSusp||0,dInjC:hc.diasInj||0,dInjP:hp.diasInj||0,dSuspV:ht.diasSusp||0,
    vacTomados:num(e.vac_previos)+(ht.vacHab||0),cesAnt:0,descuentos:0};
}
function liquidar(S,I){
  const p=S.params,e=S.empleados.find(x=>x.id===I.empId),adv=[],sal=num(e.salario),integral=esInt(e),lectiva=faseLectiva(e);
  const ini=inicioPrest(e,I.retiro),b=basesPrest(e,p,I.varPrest,I.varVac),L={e,adv,conceptos:[],sal};
  const add=(g,n,formula,valor)=>L.conceptos.push({g,n,formula,valor:R(valor)});
  const dPago=I.pagoDesde&&I.pagoDesde<=I.retiro?dias360(I.pagoDesde,I.retiro):0;
  const pend=(S.pendientes||[]).filter(x=>x.empId===e.id&&x.estado==='pendiente'&&x.fecha<=I.retiro);
  const dDom=pend.reduce((a,x)=>a+x.peso,0),dSal=Math.max(0,dPago-dDom);
  const sueldo=R(sal/30*dSal),aux=derechoAux(e,sal,p)?R(num(p.aux_transp)/30*dPago):0;
  if(dPago){add('Salario pendiente',`Salario de ${dSal} día(s)`,dDom?`Del ${I.pagoDesde} al ${I.retiro}, menos ${dDom} descanso(s) pendiente(s)`:`Del ${I.pagoDesde} al ${I.retiro}`,sueldo);
    if(aux)add('Salario pendiente',`Auxilio de ${dPago} día(s)`,'Auxilio ÷ 30 × días',aux)}
  let ces={ces:0,intereses:0},pri={valor:0};
  if(ini&&!integral&&!lectiva){
    ces=cesantias(b.bPrest,I.cIni,I.retiro,I.dSuspC,I.dInjC);
    add('Prestaciones sociales',`Cesantías, ${ces.dias} días`,`${R(b.bPrest).toLocaleString('es-CO')} × ${ces.dias} ÷ 360`,ces.ces);
    add('Prestaciones sociales',`Intereses, ${ces.dInt} días`,`Cesantías × ${ces.dInt} × 12% ÷ 360`,ces.intereses);
    pri=prima(b.bPrest,I.pIni,I.retiro,I.dInjP);
    add('Prestaciones sociales',`Prima de servicios, ${pri.dias} días`,`${R(b.bPrest).toLocaleString('es-CO')} × ${pri.dias} ÷ 360`,pri.valor);
    if(num(I.cesAnt))add('Prestaciones sociales','Cesantías del año anterior sin consignar','Valor registrado',num(I.cesAnt));
  }
  let vac={valor:0,pendientes:0};
  if(ini&&!lectiva){
    vac=vacaciones(b.bVac,I.vIni,I.retiro,I.dSuspV,I.vacTomados,p.vac_dias_anio);
    add('Vacaciones',`Compensación de ${vac.pendientes.toFixed(2).replace('.',',')} días`,`${R(b.bVac).toLocaleString('es-CO')} ÷ 30 × días pendientes`,vac.valor);
  }
  const ind=indemnizacion(e,I.retiro,I.causa,sal+num(I.varPrest),p);
  if(ind.valor)add('Indemnización',`Art. 64 CST, ${String(+ind.dias.toFixed(2)).replace('.',',')} días`,ind.texto,ind.valor);
  L.ind=ind;
  const bT=sueldo,dS=lectiva?0:R(bT*num(p.pct_salud_emp)/100),dP=lectiva?0:R(bT*num(p.pct_pension_emp)/100);
  const tasa=lectiva?0:tasaFSP(sal,num(p.smlv),p),fsp=R(bT*tasa/100);
  let ret=0,retInd=0;const uvt=num(p.uvt);
  if(p.agente_ret==='SI'&&uvt){
    const g=pri.valor+vac.valor,ex=Math.min(num(p.ret_ex_pct)/100*g,num(p.ret_ex_uvt)/12*uvt);ret=R(tablaRet((g-ex)/uvt,p)*uvt);
    if(ind.valor&&sal+num(I.varPrest)>num(p.ret_ind_uvt)*uvt)retInd=R(ind.valor*(1-num(p.ret_ex_pct)/100)*num(p.ret_ind_pct)/100);
  }
  const dd=[['Salud del trabajador',dS],['Pensión del trabajador',dP],['Fondo de solidaridad',fsp],['Retención sobre prima y vacaciones',ret],['Retención sobre indemnización (art. 401-3 E.T.)',retInd],['Préstamos y otros descuentos autorizados',num(I.descuentos)]].filter(x=>x[1]);
  L.deducciones=dd;
  L.totalDev=L.conceptos.reduce((a,c)=>a+c.valor,0);L.totalDed=dd.reduce((a,x)=>a+R(x[1]),0);L.neto=L.totalDev-L.totalDed;
  L.dom=pend;
  if(e.contrato==='Término fijo'&&I.causa==='plazo'&&!I.preaviso)adv.push('Sin preaviso de 30 días el contrato se renueva solo (art. 46 CST). No termine por plazo hasta revisar esto.');
  if(e.contrato==='Término fijo'&&I.causa==='plazo'&&e.fecha_fin&&I.retiro!==e.fecha_fin)adv.push('La fecha de retiro no coincide con el vencimiento del contrato registrado.');
  if(I.causa==='sinjusta')adv.push('Antes de despedir revise fuero de maternidad, salud, prepensión o sindical. Esas protecciones no se calculan aquí.');
  if(I.causa==='muerte')adv.push('Las prestaciones se pagan a los beneficiarios que acrediten su derecho.');
  if(I.causa==='imputable')adv.push('Si el empleador no reconoce la causa, el trabajador la reclama por conciliación o ante el juez (art. 47 CST). Solo incluya este valor si está reconocido.');
  if(integral)adv.push('Con salario integral no se liquidan cesantías, intereses ni prima. Sí vacaciones e indemnización.');
  if(lectiva)adv.push('En etapa lectiva solo se paga el apoyo de sostenimiento adeudado.');
  return L;
}
return{NOVS,expandir,diasEnPeriodo,RIESGOS,PARAMS,CAUSAS,dias360,periodo,siguiente,tasaFSP,tablaRet,calc,ctxDe,acumHist,ultimoCorte,liquidar,defaultsLiq,tablaPrestaciones,indemnizacion,cesantias,prima,vacaciones,descansoDe,sumaDias,dow,esApr,esInt,faseLectiva,apoyoMinimo};
})();
if(typeof module!=='undefined')module.exports=NM;