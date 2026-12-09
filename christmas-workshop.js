'use strict';
const $ = selector => document.querySelector(selector);
const stages = ['Boceto', 'Diseño con IA', 'Archivo DXF', 'Revisión', 'Corte láser', 'Entrega'];
const savedState = (() => { try { return JSON.parse(localStorage.getItem('navidad-fab-progress-v1')) || {}; } catch { return {}; } })();
const completed = new Set(Array.isArray(savedState.completed) ? savedState.completed.filter(n => Number.isInteger(n) && n >= 0 && n < 6) : []);
let currentStep = 0;
function saveProgress() { try { localStorage.setItem('navidad-fab-progress-v1', JSON.stringify({completed:[...completed], review:[...document.querySelectorAll('[data-review]:checked')].map(e=>e.dataset.review)})); } catch {} }
function updateProgress() {
  $('#progress-label').textContent = `${completed.size} de 6 etapas completadas`;
  $('#workshop-progress').value = completed.size;
  $('#workshop-progress').textContent = `${completed.size} de 6`;
  document.querySelectorAll('[data-step]').forEach(button => button.classList.toggle('done', completed.has(Number(button.dataset.step))));
}
function setStep(index, focus = false) {
  currentStep = Math.max(0, Math.min(5, index));
  const workshopVideo = document.getElementById('laser-workshop-video');
  if (workshopVideo && currentStep !== 4) workshopVideo.pause();
  document.querySelectorAll('[data-step]').forEach((button,i) => {button.setAttribute('aria-selected',String(i === currentStep));button.tabIndex = i === currentStep ? 0 : -1;});
  document.querySelectorAll('[role="tabpanel"]').forEach((panel,i) => {panel.hidden = i !== currentStep;});
  $('#complete-step').checked = completed.has(currentStep);
  $('#previous-step').disabled = currentStep === 0;
  $('#next-step').textContent = currentStep === 5 ? 'Ir a mi entrega' : 'Siguiente etapa';
  if (focus) $(`#tab-${currentStep}`).focus({preventScroll:true});
}
document.querySelectorAll('[data-step]').forEach(button => {
  button.addEventListener('click', () => setStep(Number(button.dataset.step)));
  button.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight') next = (currentStep+1)%6;
    if (event.key === 'ArrowLeft') next = (currentStep+5)%6;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = 5;
    if (next !== undefined) {event.preventDefault();setStep(next,true);}
  });
});
$('#previous-step').addEventListener('click', () => setStep(currentStep-1,true));
$('#next-step').addEventListener('click', () => currentStep === 5 ? $('#entregas').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}) : setStep(currentStep+1,true));
$('#complete-step').addEventListener('change', event => {event.target.checked ? completed.add(currentStep) : completed.delete(currentStep);updateProgress();saveProgress();});
const reviewChecks = [...document.querySelectorAll('[data-review]')];
reviewChecks.forEach(check => {check.checked = Array.isArray(savedState.review) && savedState.review.includes(check.dataset.review);check.addEventListener('change',()=>{updateReview();saveProgress();});});
function updateReview() {$('#review-count').textContent = `${reviewChecks.filter(e=>e.checked).length} de 6 comprobaciones`;}
updateReview();updateProgress();setStep(0);
document.querySelectorAll('[data-photo-step]').forEach(button=>button.addEventListener('click',()=>{
  setStep(Number(button.dataset.photoStep),true);
  $('#taller').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}));
const photoDialog=$('#process-photo-dialog');
document.querySelectorAll('[data-photo-src]').forEach(button=>button.addEventListener('click',()=>{
  const image=button.querySelector('img');$('#process-photo-large').src=button.dataset.photoSrc;$('#process-photo-large').alt=image.alt;
  $('#process-photo-caption').textContent=button.closest('figure').querySelector('figcaption').innerText.replace('Selecciona la foto para ampliarla.','');
  photoDialog.showModal();
}));
$('#close-process-photo').addEventListener('click',()=>photoDialog.close());
// Animate the illustrated route without changing the participant's selected stage.
(() => {
 const flow=$('.fab-flow'),cards=[...document.querySelectorAll('[data-flow-index]')],toggle=$('#toggle-fab-flow'),caption=$('#fab-flow-caption');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');let paused=motion.matches,index=0,timer=null,inView=false;
 const captions=['En papel empieza todo','La IA interpreta tu boceto','El vector guía la fabricación','Tu idea se convierte en regalo'];
 function show(){cards.forEach((card,i)=>card.classList.toggle('is-active',i===index));caption.textContent=captions[index];}
 function sync(){clearInterval(timer);flow.classList.toggle('is-paused',paused||!inView||document.hidden);toggle.textContent=paused?'Reproducir animación':'Pausar animación';toggle.setAttribute('aria-pressed',String(paused));if(!paused&&inView&&!document.hidden)timer=setInterval(()=>{index=(index+1)%cards.length;show();},3000);}
 toggle.addEventListener('click',()=>{paused=!paused;sync();});
 cards.forEach((card,i)=>card.addEventListener('click',()=>{index=i;paused=true;show();sync();}));
 new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:.15}).observe(flow);
 document.addEventListener('visibilitychange',sync);motion.addEventListener('change',()=>{paused=motion.matches;sync();});show();sync();
 const video=$('#laser-workshop-video');document.querySelectorAll('[data-step],[data-photo-step],#previous-step,#next-step').forEach(button=>button.addEventListener('click',()=>{if($('#step-4').hidden)video.pause();}));
})();
photoDialog.addEventListener('click',event=>{if(event.target===photoDialog){const r=photoDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)photoDialog.close();}});
document.querySelectorAll('[data-answer]').forEach(button => button.addEventListener('click',()=>{
  document.querySelectorAll('[data-answer]').forEach(e=>e.classList.remove('selected'));button.classList.add('selected');
  $('#quiz-feedback').textContent = button.dataset.answer === 'right' ? 'Exacto. Añade una unión de material o cambia ese detalle a grabado para que no se desprenda.' : 'Piénsalo como un recorte: sin unión de material, la pieza interior se desprende. Conéctala al aro o grábala sobre una zona sólida.';
}));
let toastTimer;
function toast(message) {$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),4500);}
function download(blob,name) {const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
const canvas = $('#sketch-canvas'), ctx = canvas.getContext('2d');
let drawing = false, lastPoint, hasSketch = false;
function point(event) {const rect=canvas.getBoundingClientRect();return [(event.clientX-rect.left)*canvas.width/rect.width,(event.clientY-rect.top)*canvas.height/rect.height];}
canvas.addEventListener('pointerdown',event=>{drawing=true;lastPoint=point(event);canvas.setPointerCapture(event.pointerId);ctx.fillStyle='#173f3b';ctx.beginPath();ctx.arc(lastPoint[0],lastPoint[1],2,0,2*Math.PI);ctx.fill();hasSketch=true;});
canvas.addEventListener('pointermove',event=>{if(!drawing)return;const next=point(event);ctx.strokeStyle='#173f3b';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(...lastPoint);ctx.lineTo(...next);ctx.stroke();lastPoint=next;});
['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,()=>drawing=false));
$('#clear-sketch').addEventListener('click',()=>{ctx.clearRect(0,0,canvas.width,canvas.height);hasSketch=false;toast('Lienzo limpio.');});
$('#download-sketch').addEventListener('click',()=>{
  if(!hasSketch){toast('Dibuja una idea antes de descargar tu boceto.');return;}
  const paper=document.createElement('canvas');paper.width=canvas.width;paper.height=canvas.height;const p=paper.getContext('2d');p.fillStyle='white';p.fillRect(0,0,paper.width,paper.height);p.drawImage(canvas,0,0);paper.toBlob(blob=>download(blob,'NavidadFAB_boceto.png'),'image/png');
});
$('#copy-prompt').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#ai-prompt').value);toast('Prompt copiado. Adjunta también tu boceto a la IA.');}catch{$('#ai-prompt').focus();$('#ai-prompt').select();toast('Seleccioné el prompt. Usa Copiar en tu dispositivo.');}});
const snowflakeLines=[];
for(let i=0;i<6;i++){const angle=i*Math.PI/3;const end=[12*Math.cos(angle),12*Math.sin(angle)-14];snowflakeLines.push([0,-14,...end]);for(const offset of [-1,1]){const base=[8*Math.cos(angle),8*Math.sin(angle)-14],branch=angle+offset*Math.PI/3;snowflakeLines.push([...base,base[0]-4*Math.cos(branch),base[1]-4*Math.sin(branch)]);}}
function baseDXF(){
 const pairs=[];const add=(...values)=>pairs.push(...values.map(String));
 add(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1015',9,'$INSUNITS',70,4,9,'$MEASUREMENT',70,1,0,'ENDSEC');
 add(0,'SECTION',2,'TABLES',0,'TABLE',2,'LAYER',5,'1',330,'0',100,'AcDbSymbolTable',70,2);
 for(const [name,color]of[['CORTE',1],['GRABADO',5]])add(0,'LAYER',5,color===1?'2':'3',330,'1',100,'AcDbSymbolTableRecord',100,'AcDbLayerTableRecord',2,name,70,0,62,color,6,'CONTINUOUS');
 add(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 for(const[x,y,r]of[[0,0,35],[0,28,2]])add(0,'CIRCLE',100,'AcDbEntity',8,'CORTE',100,'AcDbCircle',10,x,20,y,30,0,40,r);
 for(const[x1,y1,x2,y2]of snowflakeLines)add(0,'LINE',100,'AcDbEntity',8,'GRABADO',100,'AcDbLine',10,x1,20,y1,30,0,11,x2,21,y2,31,0);
 add(0,'ENDSEC',0,'EOF');return pairs.join('\r\n')+'\r\n';
}
function baseSVG(){return `<svg xmlns="http://www.w3.org/2000/svg" width="80mm" height="80mm" viewBox="-40 -40 80 80"><title>Navidad FAB: disco de práctica de 70 mm</title><g id="CORTE" fill="none" stroke="#ff0000" stroke-width="0.1"><circle r="35"/><circle cy="-28" r="2"/></g><g id="GRABADO" fill="none" stroke="#0000ff" stroke-width="0.1" transform="scale(1,-1)">${snowflakeLines.map(([x1,y1,x2,y2])=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`).join('')}</g></svg>`;}
$('#download-dxf').addEventListener('click',()=>download(new Blob([baseDXF()],{type:'application/dxf'}),'NavidadFAB_base_70mm.dxf'));
$('#download-svg').addEventListener('click',()=>download(new Blob([baseSVG()],{type:'image/svg+xml'}),'NavidadFAB_base_70mm.svg'));

// IndexedDB keeps uploads on the participant's device. No file is sent to a server.
let dbPromise;
function database(){if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(!window.indexedDB)return reject(new Error('Este navegador no ofrece almacenamiento de archivos.'));const request=indexedDB.open('navidad-fab-entregas-v1',1);request.onupgradeneeded=()=>request.result.createObjectStore('submissions',{keyPath:'id'});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);request.onblocked=()=>reject(new Error('Cierra otras pestañas del taller y vuelve a intentar.'));});return dbPromise;}
async function repository(action,value){const db=await database();return new Promise((resolve,reject)=>{const transaction=db.transaction('submissions',action==='put'?'readwrite':'readonly');const store=transaction.objectStore('submissions');const request=action==='put'?store.put(value):store.getAll();let result;request.onsuccess=()=>result=request.result;transaction.oncomplete=()=>resolve(result);transaction.onerror=()=>reject(transaction.error);transaction.onabort=()=>reject(transaction.error);});}
function status(message,error=false){$('#form-status').textContent=message;$('#form-status').classList.toggle('error',error);}
$('#delivery-files').addEventListener('change',()=>{const list=$('#selected-files');list.replaceChildren();for(const file of $('#delivery-files').files){const li=document.createElement('li');li.textContent=`${file.name} · ${(file.size/1024).toFixed(0)} KB`;list.append(li);}});
function validateDXF(buffer){
 const bytes=new Uint8Array(buffer);if(bytes.includes(0))throw Error('Reexporta el DXF como archivo de texto (ASCII), no binario.');
 const text=new TextDecoder().decode(buffer).replace(/^\uFEFF/,'');const lines=text.split(/\r?\n/);while(lines.length&&!lines.at(-1).trim())lines.pop();
 if(lines.length%2)throw Error('El DXF no contiene pares de códigos y valores completos. Reexpórtalo desde tu editor.');
 const sections=[];let hasEnd=false;for(let i=0;i<lines.length;i+=2){const code=lines[i].trim(),value=lines[i+1].trim();if(!/^\d+$/.test(code))throw Error('El archivo no parece ser un DXF de texto válido.');if(code==='2')sections.push(value);if(code==='0'&&value==='EOF')hasEnd=i===lines.length-2;}
 if(!sections.includes('ENTITIES')||!hasEnd||!text.includes('SECTION'))throw Error('Falta la sección de geometría o el cierre del DXF. Guarda una copia DXF desde tu editor.');
}
async function validateFile(file){
 const ext=file.name.split('.').pop().toLowerCase();if(!['dxf','svg','png','jpg','jpeg'].includes(ext))throw Error('Usa únicamente DXF, SVG, PNG o JPG.');if(!file.size)throw Error(`${file.name} está vacío.`);
 const data=await file.arrayBuffer();const b=new Uint8Array(data);
 if(ext==='dxf')validateDXF(data);
 if(ext==='svg'){const xml=new DOMParser().parseFromString(new TextDecoder().decode(data),'image/svg+xml');if(xml.querySelector('parsererror')||xml.documentElement.localName!=='svg')throw Error('El archivo SVG no se puede leer. Reexpórtalo desde tu editor.');}
 if(ext==='png'&&![137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))throw Error('La imagen PNG no coincide con su extensión.');
 if(['jpg','jpeg'].includes(ext)&&!(b[0]===255&&b[1]===216&&b[2]===255))throw Error('La imagen JPG no coincide con su extensión.');
 return {name:file.name,type:file.type,data,size:file.size};
}
$('#submission-form').addEventListener('submit',async event=>{
 event.preventDefault();const form=event.currentTarget;if(!form.reportValidity())return;
 const files=[...$('#delivery-files').files];if(!files.some(f=>/\.dxf$/i.test(f.name))){status('Añade al menos un archivo DXF para guardar la entrega.',true);return;}
 if(files.length>5||files.reduce((n,f)=>n+f.size,0)>10*1024*1024){status('Elige hasta 5 archivos, con un máximo conjunto de 10 MB.',true);return;}
 if(!$('#participant').value.trim()||!$('#material').value.trim()||!$('#delivery-notes').value.trim()){status('Completa tu nombre, material y notas de fabricación.',true);return;}
 $('#save-submission').disabled=true;status('Comprobando archivos y guardando en este dispositivo…');
 try{const checked=[];for(const file of files)checked.push(await validateFile(file));const entry={id:crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`,name:$('#participant').value.trim(),material:$('#material').value.trim(),quantity:Number($('#quantity').value),notes:$('#delivery-notes').value.trim(),created:new Date().toISOString(),files:checked};await repository('put',entry);await renderRepository();status('Entrega guardada en este navegador. Descarga el paquete y adjúntalo al correo para enviarlo al FAB.');form.reset();$('#selected-files').replaceChildren();}
 catch(error){status(`${error.message||'No se pudo guardar la entrega.'} Conserva tus archivos originales; puedes enviarlos manualmente a fab.industrial@ucuenca.edu.ec.`,true);}
 finally{$('#save-submission').disabled=false;}
});
function slug(text){return text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9._-]+/g,'_').replace(/^\.+/,'').slice(0,90)||'maker';}
function zipName(entry){return `NavidadFAB_${slug(entry.name)}_${entry.id.slice(0,8)}.zip`;}
function emailURL(entry){const subject=`Navidad FAB · Be a maker · ${entry.name}`;const body=`Hola, equipo Industrial FABLAB UCuenca:\n\nPresento mi diseño para el taller Be a maker · Christmas gift by laser cut.\n\nParticipante: ${entry.name}\nMaterial y espesor propuestos: ${entry.material}\nCantidad: ${entry.quantity}\nMedidas y notas: ${entry.notes}\n\nArchivo que debo adjuntar antes de enviar: ${zipName(entry)}\n\nSolicito revisión de unidades, geometría, uniones, material y operaciones antes de fabricar.\n\nGracias.\n\nRecordatorio: adjuntar manualmente el ZIP descargado. Guardar en el taller no envía archivos al FAB.`;return `mailto:fab.industrial@ucuenca.edu.ec?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;}
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(data){let c=0xffffffff;for(const byte of data)c=crcTable[(c^byte)&255]^(c>>>8);return(c^0xffffffff)>>>0;}
function zipFiles(files){const encoder=new TextEncoder(),locals=[],central=[];let offset=0,totalCentral=0;for(const file of files){const name=encoder.encode(file.name),data=new Uint8Array(file.data),crc=crc32(data);const local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint16(12,33,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);local.set(name,30);locals.push(local,data);const cd=new Uint8Array(46+name.length),cv=new DataView(cd.buffer);cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint16(14,33,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,offset,true);cd.set(name,46);central.push(cd);totalCentral+=cd.length;offset+=local.length+data.length;}const end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,totalCentral,true);ev.setUint32(16,offset,true);return new Blob([...locals,...central,end],{type:'application/zip'});}
async function packageEntry(entry){const encoder=new TextEncoder();const info=`NAVIDAD FAB · BE A MAKER\nChristmas gift by laser cut\n\nNombre: ${entry.name}\nFecha de preparación: ${entry.created}\nMaterial y espesor propuestos: ${entry.material}\nCantidad: ${entry.quantity}\nMedidas y notas: ${entry.notes}\n\nARCHIVOS\n${entry.files.map(f=>`${f.name} (${f.size} bytes)`).join('\n')}\n\nPendiente de revisión por el FAB. Este paquete no certifica el diseño para fabricación.\nDestinatario: fab.industrial@ucuenca.edu.ec\nAdjunta este ZIP al correo y envíalo manualmente.\n`;const files=entry.files.map((f,i)=>({name:`${i+1}_${slug(f.name)}`,data:f.data}));files.push({name:'LEEME_entrega.txt',data:encoder.encode(info).buffer});download(zipFiles(files),zipName(entry));toast('Paquete descargado. Adjúntalo manualmente al correo.');}
async function renderRepository(){
 try{const entries=(await repository('all')).sort((a,b)=>b.created.localeCompare(a.created));$('#repository-count').textContent=`${entries.length} ${entries.length===1?'guardada':'guardadas'}`;const list=$('#submission-list');if(!entries.length)return;list.replaceChildren();for(const entry of entries){const card=document.createElement('article');card.className='submission-card';const title=document.createElement('h4');title.textContent=entry.name;const badge=document.createElement('span');badge.className='delivery-badge';badge.textContent='Guardada en este dispositivo · envío pendiente';const details=document.createElement('p');details.textContent=`${new Date(entry.created).toLocaleDateString('es-EC')} · ${entry.files.length} archivo(s) · ${entry.material} · ${entry.quantity} unidad(es)`;const names=document.createElement('p');names.textContent=entry.files.map(f=>f.name).join(' · ');const actions=document.createElement('div');actions.className='card-actions';const zip=document.createElement('button');zip.type='button';zip.textContent='Descargar paquete ZIP';zip.addEventListener('click',()=>packageEntry(entry));const email=document.createElement('a');email.className='email-button';email.textContent='Abrir correo para enviar';email.href=emailURL(entry);email.addEventListener('click',()=>toast('Adjunta el ZIP al correo antes de pulsar Enviar.'));actions.append(zip,email);card.append(title,badge,details,names,actions);list.append(card);}}
 catch{$('#submission-list').textContent='No se pudo acceder al repositorio local. Conserva tus archivos y envíalos manualmente al correo del FAB.';}
}
renderRepository();
