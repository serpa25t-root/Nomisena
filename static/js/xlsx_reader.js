// ═══ Lector y escritor de .xlsx sin librerías externas ═══
const XL=(()=>{
const u8=b=>b instanceof Uint8Array?b:new Uint8Array(b),td=new TextDecoder(),te=new TextEncoder();
async function inflar(d){const s=new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'));return new Uint8Array(await new Response(s).arrayBuffer())}
async function leerZip(buf){
  const b=u8(buf),dv=new DataView(b.buffer,b.byteOffset,b.byteLength);let e=b.length-22;
  while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;
  if(e<0)throw new Error('El archivo no es un Excel .xlsx válido.');
  const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const m={};
  for(let i=0;i<n;i++){
    const met=dv.getUint16(p+10,true),cs=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);
    const nom=td.decode(b.subarray(p+46,p+46+nl)),ini=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),d=b.subarray(ini,ini+cs);
    m[nom]=met===8?await inflar(d):d.slice();p+=46+nl+xl+cl;
  }
  return m;
}
const T=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc(d){let c=~0;for(let i=0;i<d.length;i++)c=T[(c^d[i])&255]^(c>>>8);return(~c)>>>0}
function escribirZip(m){
  const ps=[],cd=[];let of=0;
  for(const[nom,d] of Object.entries(m)){
    const nb=te.encode(nom),c=crc(d),h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nb.length,true);
    const g=new DataView(new ArrayBuffer(46));g.setUint32(0,0x02014b50,true);g.setUint16(4,20,true);g.setUint16(6,20,true);g.setUint16(8,0x800,true);g.setUint32(16,c,true);g.setUint32(20,d.length,true);g.setUint32(24,d.length,true);g.setUint16(28,nb.length,true);g.setUint32(42,of,true);
    ps.push(new Uint8Array(h.buffer),nb,d);cd.push(new Uint8Array(g.buffer),nb);of+=30+nb.length+d.length;
  }
  const cs=cd.reduce((a,x)=>a+x.length,0),e=new DataView(new ArrayBuffer(22)),k=Object.keys(m).length;
  e.setUint32(0,0x06054b50,true);e.setUint16(8,k,true);e.setUint16(10,k,true);e.setUint32(12,cs,true);e.setUint32(16,of,true);
  return new Blob([...ps,...cd,new Uint8Array(e.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const xml=d=>new DOMParser().parseFromString(td.decode(d),'application/xml');
const tags=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
function hojas(m){
  const wb=xml(m['xl/workbook.xml']),rl=xml(m['xl/_rels/workbook.xml.rels']),map={};
  tags(rl,'Relationship').forEach(r=>map[r.getAttribute('Id')]=r.getAttribute('Target'));
  const o={};tags(wb,'sheet').forEach(s=>{const id=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id');let t=map[id];o[s.getAttribute('name')]=t.startsWith('/')?t.slice(1):'xl/'+t});
  return o;
}
const colN=s=>{let n=0;for(const c of s)n=n*26+c.charCodeAt(0)-64;return n-1};
const colL=n=>{let s='';n++;while(n){const r=(n-1)%26;s=String.fromCharCode(65+r)+s;n=(n-r-1)/26}return s};
async function leer(buf){
  const m=await leerZip(buf),ss=m['xl/sharedStrings.xml']?tags(xml(m['xl/sharedStrings.xml']),'si').map(s=>tags(s,'t').map(t=>t.textContent).join('')):[],out={};
  if(!m['xl/workbook.xml'])throw new Error('El archivo no es un Excel .xlsx válido.');
  for(const[nom,ruta] of Object.entries(hojas(m))){
    const f=[];tags(xml(m[ruta]),'row').forEach(r=>{
      const i=+r.getAttribute('r')-1,row=[];
      tags(r,'c').forEach(c=>{const j=colN(c.getAttribute('r').replace(/\d/g,'')),t=c.getAttribute('t'),v=tags(c,'v')[0];
        let x='';if(t==='s')x=ss[+(v?v.textContent:0)]??'';else if(t==='inlineStr')x=tags(c,'t').map(q=>q.textContent).join('');else if(v)x=v.textContent;
        row[j]=String(x).trim()});
      f[i]=row});
    out[nom]=f;
  }
  return out;
}
const fechaASerial=s=>{const[y,m,d]=s.split('-').map(Number);return (Date.UTC(y,m-1,d)-Date.UTC(1899,11,30))/864e5};
function serialAFecha(v){
  v=String(v??'').trim();if(!v)return'';
  if(/^\d{4}-\d{2}-\d{2}/.test(v))return v.slice(0,10);
  let m=v.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);if(m)return`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
  if(/^\d+(\.\d+)?$/.test(v))return new Date(Date.UTC(1899,11,30)+Math.floor(+v)*864e5).toISOString().slice(0,10);
  return null;
}
const esx=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// Pone valores en filas de una hoja: undefined deja la celda (y su fórmula) como está
function fijar(x,filas){
  for(const[n,vals] of filas){
    const re=new RegExp(`<row r="${n}"[^>]*?(/>|>[\\s\\S]*?</row>)`),m=x.match(re);if(!m)continue;
    const cel={};(m[0].match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g)||[]).forEach(c=>{cel[colN(c.match(/ r="([A-Z]+)/)[1])]=c});
    vals.forEach((v,j)=>{if(v===undefined)return;const s=(cel[j]||'').match(/ s="(\d+)"/),st=s?` s="${s[1]}"`:'',r=`${colL(j)}${n}`;
      if(v===null||v==='')cel[j]=`<c r="${r}"${st}/>`;
      else if(/^\d{4}-\d{2}-\d{2}$/.test(v))cel[j]=`<c r="${r}"${st}><v>${fechaASerial(v)}</v></c>`;
      else if(typeof v==='number')cel[j]=`<c r="${r}"${st}><v>${v}</v></c>`;
      else cel[j]=`<c r="${r}"${st} t="inlineStr"><is><t>${esx(v)}</t></is></c>`});
    const ab=m[0].match(/^<row [^>]*?>/)[0].replace(/\/>$/,'>'),cs=Object.keys(cel).map(Number).sort((a,b)=>a-b).map(k=>cel[k]).join('');
    x=x.replace(m[0],()=>ab+cs+'</row>');
  }
  return x;
}
async function llenar(b64,datos){
  const bin=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),m=await leerZip(bin),h=hojas(m);
  for(const[nom,filas] of Object.entries(datos)){const r=h[nom];m[r]=te.encode(fijar(td.decode(m[r]),filas))}
  return escribirZip(m);
}
return{leer,llenar,serialAFecha};
})();