const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');let F=[];function ok(c,m){if(!c){F.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const store={};
function mkDb(){return {collection(p){return {doc(k){const key=p+'/'+k;return {async get(){return store[key]?{exists:true,data:()=>store[key]}:{exists:false,data:()=>undefined};},async set(v){store[key]=JSON.parse(JSON.stringify(v));}};}};}};}
async function boot(o={}){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};
    if(o.ls)w.localStorage.setItem('mi-ingles',o.ls);
    if(o.dict){const h={};w.__dict=h;w.claude={use:async n=>n==='dictation'?{start:async()=>{h.cb.onState({state:'listening'});},stop(){h.cb.onState({state:'idle'});},onPartial(f){h.cb=h.cb||{};h.cb.p=f;},onFinal(f){h.cb=h.cb||{};h.cb.f=f;},onState(f){h.cb=h.cb||{};h.cb.onState=f;}}:null};}
  }});
  await new Promise(r=>setTimeout(r,250));return dom;}
const T=w=>w.document.querySelector('#app').textContent;
function btn(w,t){return [...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);}
function click(w,t){const b=btn(w,t);if(!b)throw new Error('no button «'+t+'» en: '+T(w).slice(0,250));b.click();}
function type(w,v){const t=w.document.querySelector('textarea');if(!t)throw new Error('no textarea en: '+T(w).slice(0,200));t.value=v;t.dispatchEvent(new w.Event('input',{bubbles:true}));}
const sub=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10);};
function shift(w,n=1){const c=w.__app.S.camino;Object.values(c.days).forEach(d=>{if(d.date)d.date=sub(d.date,n);});Object.values(c.units).forEach(u=>{u.due=sub(u.due,n);u.seen=sub(u.seen,n);});w.__app.save();w.__app.render();}
const learnAll=(w,k)=>{for(let i=0;i<k;i++)for(const b of ['Siguiente: Equivalencia en español','Siguiente: Truco','Siguiente: Lo que no dicen los cursos','Siguiente: Trampa del hispanohablante','Entendido'])click(w,b);};
(async()=>{
 // ===== A. auditoría de datos =====
 let dom=await boot();let w=dom.window;const U=w.__app.UNITS;
 ok(U.length===8,'8 unidades');
 const es=/[áéíóúñ¿¡]|\b(el|la|los|las|de|que|en|un|una|tu|ves|quieres|usas|oyes|armas|dudas|te|se|es|con|para|y)\b/i;
 U.forEach(u=>{
  ['st','tr','hid','trap'].forEach(k=>ok(Array.isArray(u[k])&&u[k].length>0&&u[k].every(x=>x.t&&x.t.length>3),u.id+' '+k+' estructurado'));
  ok(!!u.q&&!!u.prod&&!!u.title,u.id+' q/prod/title');
  u.tr.forEach((r,i)=>{ok(!!r.k,u.id+' truco '+i+' tiene k');
    if(r.w)ok(/\(/.test(r.k)&&/[a-z]/i.test(r.k),u.id+' truco '+i+' palabras inglesas con glosa en español');
    else ok(es.test(r.k),u.id+' truco '+i+' situación en español: '+r.k);
    ok(!!r.t&&!!r.ex,u.id+' truco '+i+' tiene respuesta y ejemplo');});
  [].concat(u.st,u.tr,u.hid,u.trap).forEach(x=>{if(x.t)ok(!/undefined|null/.test(JSON.stringify(x)),u.id+' sin undefined');});
 });
 // ===== B. cada ejercicio: cumplir la consigna debe aceptarse; texto vacío/corto debe rechazarse =====
 const good={u1:'I have worked here since 2017. I worked there for five years. I joined in 2019 and left in 2021.',u2:'worked managed started delivered reduced tested',u3:'Las palabras pequeñas se debilitan y debo atender a las de contenido.',u4:'I sang a song. I brought my laptop. I sent the report to the team yesterday.',u5:'However, the plan is risky. Although it is good, it needs time. It is risky, however, in many ways.',u6:'The analysis is ready. The documentation is complete. The implementation starts next week for everyone.',u7:('I am a senior business analyst with more than nine years of experience. My background is in business analysis and quality assurance. Most recently I worked as a digital consultant on SAP projects. I am now looking for a senior role where I can have a real impact on the team and the business. ').repeat(2),u8:'Would you mind repeating that? Could you say that again, please? Sorry, could you repeat that one more time?'};
 // más fiel: recorrer días reales 1..5 y en cada producción probar corto/bueno
 dom=await boot();w=dom.window;
 const days={1:['u1','u2'],2:['u3','u4'],3:['u5','u6'],4:['u7'],5:['u8']};
 for(let d=1;d<=5;d++){
  if(d>1){shift(w,1);}
  const dayNo=w.__app.camDayNo();ok(dayNo===d,'número de día '+d+' (real '+dayNo+')');
  click(w,'Empezar');
  const steps=w.__app.camSteps(d);
  // recuperar
  if(steps[0]==='recall'){const n=w.__app.camDue().length;for(let i=0;i<n;i++){click(w,'Mostrar la respuesta');click(w,'La dije bien');}click(w,'Siguiente paso');}
  learnAll(w,days[d].length);click(w,'Siguiente paso');
  for(const id of days[d]){
   ok(T(w).includes(w.__app.UNITS.find(x=>x.id===id).prod.slice(0,20)),'d'+d+' consigna visible de '+id);
   click(w,'Guardar y seguir');ok(/Di |Dijiste/.test(T(w)),'d'+d+' '+id+' vacío rechazado');
   type(w,'ok');click(w,'Guardar y seguir');ok(/Di |Dijiste/.test(T(w)),'d'+d+' '+id+' texto de 1 palabra rechazado');
   type(w,good[id]);click(w,'Guardar y seguir');
   ok(!/Di al menos|Dijiste|Di con/.test(T(w)),'d'+d+' '+id+' cumplir la consigna se acepta');
  }
  click(w,'Siguiente paso'); // fin producir
  if(w.__app.camSteps(d).indexOf('mix')>=0&&/Patrón 1 de/.test(T(w))){const q=w.__app.CM.q.length;for(let i=0;i<q;i++){click(w,'Mostrar la respuesta');click(w,'La dije bien');}click(w,'Siguiente paso');}
  type(w,'Today I learned the structure and the trap and I can say it without notes in sixty seconds ok');click(w,'Revisar');
  w.document.querySelectorAll('input[type=checkbox]').forEach(x=>x.click());
  click(w,'Terminar el día');ok(/Día completo/.test(T(w)),'día '+d+' completo');
 }
 // ===== C. día 6 y 7 reales =====
 shift(w,1);ok(w.__app.camDayNo()===6,'día 6');click(w,'Empezar');
 const due6=w.__app.camSteps(6);ok(due6.join()==='pitch'||due6.join()==='recall,pitch','día 6 pasos '+due6);
 if(due6[0]==='recall'){const n=w.__app.camDue().length;for(let i=0;i<n;i++){click(w,'Mostrar la respuesta');click(w,'La dije bien');}click(w,'Siguiente paso');}
 click(w,'Guardar mi pitch');ok(/40 palabras/.test(T(w)),'pitch vacío rechazado');
 type(w,good.u7);click(w,'Guardar mi pitch');ok(/Día completo/.test(T(w)),'pitch aceptado');
 shift(w,1);ok(w.__app.camDayNo()===7,'día 7');
 // ===== D. saltarse días =====
 shift(w,6);click(w,'Empezar');ok(/Mostrar la respuesta|Patrón/.test(T(w)),'tras 6 días de ausencia el día 7 arranca');
 ok(w.__app.camDue().length>0,'hay vencidas tras ausencia');
 // ===== E. dictado simulado =====
 dom=await boot({dict:true});w=dom.window;click(w,'Empezar');learnAll(w,2);click(w,'Siguiente paso');
 ok(!!w.document.querySelector('.micbtn'),'con dictado: botón micrófono');
 w.document.querySelector('.micbtn').click();await new Promise(r=>setTimeout(r,50));w.__dict.cb.p({text:'I have worked'});ok(/I have worked/.test(w.document.querySelector('#camlive').textContent),'parcial se ve');
 w.__dict.cb.f({text:'I have worked here since 2017. I worked there for five years. I joined in 2019.'});
 ok(w.document.querySelector('#camlive').textContent.includes('joined'),'final se ve');
 w.__dict.cb.onState({state:'idle'});
 ok(!!btn(w,'Seguir hablando'),'tras terminar: Seguir hablando');
 click(w,'Guardar y seguir');ok(w.__app.camino().takes.length===1,'toma por dictado guardada');
 click(w,'Prefiero escribir');ok(!!w.document.querySelector('textarea'),'cambia a escribir');
 // ===== F. recargar a mitad =====
 const ls=w.localStorage.getItem('mi-ingles');dom=await boot({ls});w=dom.window;
 ok(/Continuar/.test(T(w)),'recargar a mitad: Continuar');click(w,'Continuar');ok(/Patrón nuevo|Producir|Cierre/.test(T(w)),'continúa en el siguiente paso pendiente');
 // ===== G. datos corruptos =====
 const bad=JSON.stringify({v:1,updated:9,items:[],camino:{days:[],units:{u1:{}},takes:'x',weekly:null}});
 dom=await boot({ls:bad});w=dom.window;ok(/Día 1 de 7/.test(T(w)),'camino corrupto normaliza');
 ok(w.__app.camino().units.u1.hist.length===0&&typeof w.__app.camino().units.u1.stage==='number','unidad incompleta reparada');
 // ===== H. trucos =====
 dom=await boot();w=dom.window;click(w,'Practicar trucos');ok(/Aún no hay/.test(T(w)),'trucos vacío');click(w,'Volver a Tu día');
 click(w,'Empezar');learnAll(w,2);click(w,'Salir (se guarda lo hecho)');
 click(w,'Practicar trucos');let g=0;const total=w.__app.UNITS[0].tr.length+w.__app.UNITS[1].tr.length;
 while(btn(w,'Mostrar el truco')&&g++<80){click(w,'Mostrar el truco');ok(/✓/.test(T(w)),'truco '+g+' muestra ejemplo');click(w,'Lo sabía');}
 ok(g===total,'recorre '+g+' de '+total+' trucos');
 // ===== I. navegación =====
 for(const n of ['Repaso','Hablar','Añadir','Progreso','Tu día']){click(w,n);ok(T(w).length>50,'nav '+n);}
 // ===== J. persistencia en db =====
 dom=await boot({dict:false});
 console.log(F.length?'FAILS: '+F.length:'ALL OK');
})().catch(e=>{console.log('ERR',e.message);});
