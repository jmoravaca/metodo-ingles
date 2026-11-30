const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const tick=(ms=60)=>new Promise(r=>setTimeout(r,ms));
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const off=n=>{const t=new Date();t.setDate(t.getDate()+n);return ymd(t);};
let payload;
async function boot(){
  const samp=Object.assign(async()=>({}),{json(){return Promise.resolve(payload);}});
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};w.scrollTo=()=>{};const o=Date;w.claude={use:async n=>n==='sample'?samp:null};}});
  await tick(250);try{dom.window.__app.setView('hoy');}catch(e){}return dom;}
function click(w,t){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);if(!b)throw new Error('no button '+t);b.click();}
function setv(w,el,v){el.value=v;el.dispatchEvent(new w.Event('input',{bubbles:true}));}
function it(o){return Object.assign({id:'i'+Math.random().toString(36).slice(2),type:'bloque',lab:false,cond:null,es:'es',en:'en',ex:'',variants:null,created:off(-10),stage:1,due:off(5),hist:[],recAt:null,relapses:0},o);}
(async()=>{
 let dom=await boot(),w=dom.window,A=w.__app,d=w.document;
 const txt=()=>d.querySelector('#app').textContent;
 A.S.items=[];A.save();
 ok(A.newRoom().room===15&&!A.newRoom().blocked,'sin tarjetas: 15 libres');
 // 14 hoy -> queda 1
 for(let i=0;i<14;i++)A.S.items.push(it({created:off(0)}));A.save();
 ok(A.newRoom().room===1&&!A.newRoom().blocked,'14 hoy: queda 1');
 // lab no cuenta
 for(let i=0;i<24;i++)A.S.items.push(it({created:off(0),lab:true}));A.save();
 ok(A.newRoom().made===14,'el lote del laboratorio no cuenta');
 // tarjeta rápida: la 15 entra, la 16 no
 A.setView('agregar');
 ok(/Nuevas hoy: 14 de 15\. Quedan 1/.test(txt()),'banner muestra 14 de 15');
 let ins=[...d.querySelectorAll('input[type=text]')];setv(w,ins[0],'pista');setv(w,ins[1],'phrase one');click(w,'Guardar tarjeta');
 ok(A.S.items.filter(i=>!i.lab&&i.created===off(0)).length===15,'la tarjeta 15 se guarda');
 A.setView('agregar');ins=[...d.querySelectorAll('input[type=text]')];setv(w,ins[0],'pista2');setv(w,ins[1],'phrase two');click(w,'Guardar tarjeta');
 ok(A.S.items.filter(i=>!i.lab&&i.created===off(0)).length===15&&/tope 15/.test(txt()),'la 16 se bloquea con mensaje');
 // error bloqueado
 click(w,'Registrar error');ins=[...d.querySelectorAll('input[type=text]')];setv(w,ins[0],'near of');setv(w,ins[1],'near');click(w,'Guardar error');
 ok(A.S.errors.length===0&&A.S.items.filter(i=>!i.lab&&i.created===off(0)).length===15,'registrar error bloqueado no deja registro huérfano');
 // conectores bloqueados
 A.setView('habla');click(w,'Conectores');click(w,'Añadir 4 conectores nuevos');
 ok(A.S.items.filter(i=>i.conn).length===0&&/tope 15/.test(txt()),'conectores bloqueados con mensaje');
 // paso del plan
 // día siguiente simulado: mover created a ayer
 A.S.items.forEach(i=>{if(i.created===off(0))i.created=off(-1);});A.save();
 ok(A.newRoom().room===15,'al día siguiente se libera');
 // conectores respetan el espacio: 13 hoy -> sólo 2
 A.S.items=[];for(let i=0;i<13;i++)A.S.items.push(it({created:off(0)}));A.save();
 A.setView('habla');click(w,'Conectores');click(w,'Añadir 4 conectores nuevos');
 ok(A.S.items.filter(i=>i.conn).length===2,'solo entran 2 conectores con 2 libres (got '+A.S.items.filter(i=>i.conn).length+')');
 // deuda
 A.S.items=[];for(let i=0;i<31;i++)A.S.items.push(it({due:off(-1)}));A.save();
 ok(A.newRoom().debt&&A.newRoom().blocked,'31 pendientes: deuda bloquea');
 A.setView('agregar');click(w,'Tarjeta rápida');ok(/31 tarjetas por repasar/.test(txt()),'banner de deuda');
 ins=[...d.querySelectorAll('input[type=text]')];setv(w,ins[0],'x');setv(w,ins[1],'y');click(w,'Guardar tarjeta');
 ok(A.S.items.length===31,'con deuda no guarda');
 A.S.items=A.S.items.slice(0,30);A.save();ok(!A.newRoom().debt,'30 pendientes: no hay deuda (límite estricto >30)');
 // lab con deuda
 A.S.items=[];for(let i=0;i<31;i++)A.S.items.push(it({due:off(-1)}));A.save();
 A.setView('agregar');click(w,'Lote del laboratorio');
 let lines=[];for(let i=0;i<3;i++)lines.push(`es${i} | en ${i} | ex ${i}.`);
 setv(w,d.querySelector('textarea'),lines.join('\n'));click(w,'Repartir al azar');
 [...d.querySelectorAll('input[type=text]')].forEach(i=>setv(w,i,'x y'));
 const n0=A.S.items.length;click(w,'Guardar en el repaso');
 ok(A.S.items.length===n0&&/por repasar/.test(txt()),'lab bloqueado por deuda');
 // paso del plan con deuda: marcado hecho
 A.S.settings.level=30;A.save();A.setView('hoy');
 ok(/pausado por repasos pendientes|Tarjetas nuevas/.test(txt()),'plan muestra el paso');
 // análisis de Hablar con tope
 A.S.items=[];for(let i=0;i<14;i++)A.S.items.push(it({created:off(0)}));A.S.errors=[];A.save();
 A.AI&&0;
 // saveFindings con tope
 A.S.items=[];for(let i=0;i<14;i++)A.S.items.push(it({created:off(0)}));A.S.errors=[];A.S.opps=[];A.save();
 A.hab.an={errors:[{said:'I am agree',fix:'I agree',rule:A.RULES?A.RULES[0]:'Preposición',why:'x'},{said:'near of',fix:'near',rule:'Preposición',why:'y'}],ups:[{said:'big problem',better:'significant issue',cat:'Precisión de vocabulario',why:'z'}],strengths:[],used:[],better:'',gap:'',missing:[]};
 A.hab.sel={e0:true,e1:true,u0:true};A.hab.saved=false;
 A.saveFindings();
 ok(A.S.items.filter(i=>!i.lab&&i.created===off(0)).length===15,'tras guardar hallazgos: solo 1 entra');
 ok(A.hab.saved===false&&/2 sin guardar/.test(A.hab.savedMsg),'no bloquea la pantalla y avisa de 2 sin guardar: '+A.hab.savedMsg.slice(0,80));
 A.S.items.forEach(i=>{if(i.created===off(0))i.created=off(-1);});A.save();
 A.saveFindings();
 ok(A.hab.saved===true&&A.S.items.filter(i=>!i.lab&&i.created===off(0)).length===2,'al día siguiente guarda los 2 restantes sin duplicar el primero');
 console.log(fails.length?'FAILS: '+fails.length:'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
