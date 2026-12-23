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
const escX=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const escXT=s=>String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const nomHoja=(s,i)=>{s=String(s||'').replace(/[\[\]\*\?\/\\:]/g,' ').trim().slice(0,31);return s||('Hoja'+(i+1))};
const ESTILOS_XLSX=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/><numFmt numFmtId="165" formatCode="0.00"/></numFmts><fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF1A3A6B"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1A3A6B"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1A8A2E"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F5F2"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8F0E8"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9EAD3"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEDF2F7"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD0D7DE"/></left><right style="thin"><color rgb="FFD0D7DE"/></right><top style="thin"><color rgb="FFD0D7DE"/></top><bottom style="thin"><color rgb="FFD0D7DE"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="14"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="3" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="3" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="3" fontId="3" fillId="5" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="3" fontId="3" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="3" fontId="3" fillId="6" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
function hojaXml(h){
  const cols=h.columnas||[],filas=h.filas||[],conTit=!!h.titulo,rCab=conTit?2:1;
  const largos=cols.map(c=>String(c.t||'').length);
  filas.forEach(row=>{if(!row)return;const v=Array.isArray(row)?row:(row.v||[]);v.forEach((x,i)=>{if(i>=cols.length)return;const s=typeof x==='number'?(Math.abs(x)>=1000?Math.round(x).toLocaleString('es-CO').length:String(Math.round(x*100)/100).length):String(x==null?'':x).length;if(s>largos[i])largos[i]=s})});
  const anchos=cols.map((c,i)=>c.ancho!=null?c.ancho:Math.min(44,Math.max(9,largos[i]+2)));
  const r=[];let n=0;
  if(conTit){n=1;r.push(`<row r="1" ht="22" customHeight="1"><c r="A1" s="4" t="inlineStr"><is><t xml:space="preserve">${escXT(h.titulo)}</t></is></c></row>`)}
  n++;const rc=n;
  r.push(`<row r="${rc}" ht="${h.altoCab||28}" customHeight="1">${cols.map((c,i)=>`<c r="${colL(i)}${rc}" s="1" t="inlineStr"><is><t xml:space="preserve">${escXT(c.t||'')}</t></is></c>`).join('')}</row>`);
  filas.forEach(row=>{
    n++;
    if(row==null){r.push(`<row r="${n}"/>`);return}
    const obj=!Array.isArray(row),vals=obj?row.v:row,e=obj?row.e:null;
    let cl='';
    vals.forEach((v,i)=>{
      const tipo=cols[i]&&cols[i].tipo?cols[i].tipo:'texto',ref=`${colL(i)}${n}`;
      if(e==='seccion'){cl+=`<c r="${ref}" s="9" t="inlineStr"><is><t xml:space="preserve">${escXT(v==null?'':v)}</t></is></c>`;return}
      if(e==='total'||e==='neto'){
        if(typeof v==='number'&&isFinite(v))cl+=`<c r="${ref}" s="${e==='neto'?13:6}"><v>${v}</v></c>`;
        else cl+=`<c r="${ref}" s="${e==='neto'?12:5}" t="inlineStr"><is><t xml:space="preserve">${escXT(v==null?'':v)}</t></is></c>`;
        return;
      }
      if(v==null||v===''){cl+=`<c r="${ref}" s="${tipo==='fecha'?7:tipo==='dec'?8:3}"/>`;return}
      if(tipo==='fecha'&&/^\d{4}-\d{2}-\d{2}$/.test(String(v))){cl+=`<c r="${ref}" s="7"><v>${fechaASerial(String(v))}</v></c>`;return}
      if(typeof v==='number'&&isFinite(v)){cl+=`<c r="${ref}" s="${tipo==='dec'?8:3}"><v>${v}</v></c>`;return}
      cl+=`<c r="${ref}" s="2" t="inlineStr"><is><t xml:space="preserve">${escXT(v)}</t></is></c>`;
    });
    r.push(`<row r="${n}"${e==='neto'?' ht="22" customHeight="1"':''}>${cl}</row>`);
  });
  const ultDatos=n;
  if(h.totales){n++;r.push(`<row r="${n}" ht="19" customHeight="1">${h.totales.map((v,i)=>typeof v==='number'&&isFinite(v)?`<c r="${colL(i)}${n}" s="6"><v>${v}</v></c>`:`<c r="${colL(i)}${n}" s="5" t="inlineStr"><is><t xml:space="preserve">${escXT(v==null?'':v)}</t></is></c>`).join('')}</row>`)}
  const congelar=h.congelar!=null?h.congelar:cols.length>2;
  const filtro=h.filtro!=null?h.filtro:(cols.length>2&&filas.length>0);
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0">${congelar?`<pane ySplit="${rc}" topLeftCell="A${rc+1}" activePane="bottomLeft" state="frozen"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${anchos[i]}" customWidth="1"/>`).join('')}</cols><sheetData>${r.join('')}</sheetData>${filtro?`<autoFilter ref="A${rc}:${colL(cols.length-1)}${ultDatos}"/>`:''}<pageMargins left="0.35" right="0.35" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="${cols.length>5?'landscape':'portrait'}" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
async function crear(hojas){
  const hs=(hojas||[]).map((h,i)=>({nombre:nomHoja(h.nombre||h.titulo,i),xml:hojaXml(h)}));
  if(!hs.length)throw new Error('El libro no tiene hojas.');
  const ct=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hs.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
  const wb=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${hs.map((h,i)=>`<sheet name="${escX(h.nombre)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`;
  const wbRels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hs.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${hs.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const files={'[Content_Types].xml':ct,'_rels/.rels':rels,'xl/workbook.xml':wb,'xl/_rels/workbook.xml.rels':wbRels,'xl/styles.xml':ESTILOS_XLSX};
  hs.forEach((h,i)=>{files[`xl/worksheets/sheet${i+1}.xml`]=h.xml});
  const zip={};for(const[k,v]of Object.entries(files))zip[k]=te.encode(v);
  return escribirZip(zip);
}
return{leer,llenar,crear,serialAFecha};
})();