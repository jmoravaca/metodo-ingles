const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
// mock claude db
const store={};
function mkDb(){return {collection(p){return {doc(k){const key=p+'/'+k;return {async get(){return store[key]?{exists:true,data:()=>store[key]}:{exists:false,data:()=>undefined};},async set(v){store[key]=JSON.parse(JSON.stringify(v));}};}};}};}
async function boot(withClaude,ls){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};{const RD=w.Date;w.Date=class extends RD{getDay(){return 3;}};}
    if(ls)w.localStorage.setItem('mi-ingles',ls);
    if(withClaude)w.claude={use:async n=>n==='user'?{id:async()=>'u1'}:n==='db'?mkDb():null};
  }});
  await new Promise(r=>setTimeout(r,200));try{dom.window.__app.setView('hoy');}catch(e){}return dom;
}
function click(w,text){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===text);if(!b)throw new Error('no button '+text);b.click();}
function setv(w,el,v,ev='input'){el.value=v;el.dispatchEvent(new w.Event(ev,{bubbles:true}));}
(async()=>{
 let dom=await boot(false);let w=dom.window,d=w.document;
 ok(d.querySelector('h1').textContent==='Mi método de inglés','renders');
 click(w,'15 min');ok(w.__app.S.settings.level===15,'level 15');
 click(w,'60 min');d.querySelector('input[type=checkbox]').click();ok(w.__app.S.days[Object.keys(w.__app.S.days)[0]].done.shadow===true,'checkbox saved');click(w,'15 min');
 // quick card
 click(w,'Añadir');let ins=d.querySelectorAll('input[type=text]');
 setv(w,ins[0],'criar hijos');setv(w,ins[1],'raise children');click(w,'Guardar tarjeta');
 ok(w.__app.S.items.length===1&&w.__app.S.items[0].en==='raise children','quick card');
 // lab batch
 click(w,'Añadir');click(w,'Lote del laboratorio');
 let lines=[];for(let i=0;i<24;i++)lines.push(`es${i} | en phrase ${i} | example sentence ${i}.`);
 setv(w,d.querySelector('textarea'),lines.join('\n'));click(w,'Repartir al azar');
 const counts={A:0,B:0,C:0};
 [...d.querySelectorAll('h3')].forEach(h=>{const m=h.textContent.match(/Grupo (\w)/);if(m)counts[m[1]]=+h.textContent.match(/\((\d+)\)/)[1];});
 ok(counts.A===8&&counts.B===8&&counts.C===8,'8/8/8 '+JSON.stringify(counts));
 click(w,'Guardar en el repaso');
 ok(w.__app.S.items.length===1,'blocked w/o variants');
 [...d.querySelectorAll('input[type=text]')].forEach(i=>setv(w,i,'x y'));
 click(w,'Guardar en el repaso');
 ok(w.__app.S.items.length===25,'lab saved 25 items: '+w.__app.S.items.length);
 const lab=w.__app.S.items.filter(i=>i.lab);ok(lab.filter(i=>i.cond==='C').every(i=>i.variants&&i.variants.past==='x y'),'variants stored');
 // errors
 click(w,'Añadir');click(w,'Registrar error');ins=d.querySelectorAll('input[type=text]');setv(w,ins[0],'near of');setv(w,ins[1],'near');click(w,'Guardar error');
 ok(w.__app.S.errors.length===1&&w.__app.S.items.length===26&&w.__app.S.items[25].es==='Corrige: near of','error+card');
 click(w,'Añadir');click(w,'Registrar error');click(w,'Guardar error');ok(w.__app.S.errors.length===1,'empty error rejected');
 // make everything due and run session
 const t=new Date();const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
 const ago=new Date(t.getTime()-864e5);
 w.__app.S.items.forEach(i=>{i.created=ymd(ago);i.due=ymd(t);});w.__app.save();
 click(w,'Repaso');ok(/26 tarjetas/.test(d.querySelector('#app').textContent),'26 due');
 click(w,'Empezar repaso');
 ok(/Tarjeta 1 de 20/.test(d.querySelector('#app').textContent),'cap 20 at level 15');
 click(w,'Ya lo intenté: ver respuesta');
 ok(!!d.querySelector('button.ok')&&!d.querySelector('button.ok').disabled,'ok enabled fast');
 click(w,'Acierto');
 let it0=w.__app.S.items.filter(i=>i.hist.length)[0];ok(it0.stage===1&&it0.due===ymd(new Date(t.getTime()+3*864e5)),'success -> 3 days');
 click(w,'Ya lo intenté: ver respuesta');click(w,'Fallo');
 let failed=w.__app.S.items.filter(i=>i.hist.length&&!i.hist[0].ok)[0];ok(failed&&failed.stage===0&&failed.due===ymd(new Date(t.getTime()+864e5)),'fail -> tomorrow');
 ok(/Tarjeta 3 de 21/.test(d.querySelector('#app').textContent),'retry queued (21)');
 // late path: slow answer
 click(w,'Ya lo intenté: ver respuesta');
 // finish rest quickly
 click(w,'Acierto');
 for(let i=0;i<17;i++){click(w,'Ya lo intenté: ver respuesta');click(w,'Acierto');}
 ok(/segundo intento/.test(d.querySelector('#app').textContent),'retry card shown');
 click(w,'Ya lo intenté: ver respuesta');click(w,'Acierto');
 ok(/Repaso terminado/.test(d.querySelector('#app').textContent),'summary shown');
 ok(/Quedan 6 tarjetas/.test(d.querySelector('#app').textContent),'left 6: '+d.querySelector('#app').textContent.match(/Quedan \d+/));
 const retryRec=failed.hist.filter(h=>h.retry).length;ok(retryRec===1&&failed.stage===0,'retry did not change schedule');
 // slow timing disables ok
 click(w,'Volver');click(w,'Empezar repaso');
 const rawNow=w.Date.now;let off=0;w.Date.now=()=>rawNow()+off;
 off=11000;click(w,'Ya lo intenté: ver respuesta');off=0;
 ok(d.querySelector('button.ok').disabled===true&&/más de 10 s/.test(d.querySelector('#app').textContent),'late answer disables Acierto');
 const lateItem=w.__app.S.items.filter(i=>i.due<='9999').find(i=>i.id===undefined)||null;
 click(w,'Fallo');ok(w.__app.S.items.some(i=>i.hist.some(h=>h.sec>=11&&h.ok===false)),'late recorded as fail');
 // semana
 w.__app.setView('semana');ins=d.querySelectorAll('input');
 const num=[...d.querySelectorAll('input[type=number]')];
 setv(w,num[0],'60');setv(w,d.querySelector('textarea'),'I uh work on um projects and uh we integrate systems');
 setv(w,num[1],'1');
 ok(/fill|muletillas \(3\.0/.test(d.querySelector('#app').textContent)||/3 muletillas/.test(d.querySelector('#app').textContent),'preview: '+d.querySelector('p.small.muted, p.small').textContent);
 click(w,'Guardar prueba');ok(w.__app.S.tests.length===1&&Math.round(w.__app.S.tests[0].wpm)===11,'test saved wpm '+w.__app.S.tests[0].wpm);
 ok(w.__app.S.tests[0].fillers===3,'3 fillers');
 // lab view
 w.__app.setView('lab');ok(/Faltan datos/.test(d.querySelector('#app').textContent),'lab says faltan datos');
 ok(d.querySelectorAll('table').length>=2,'lab tables');
 // datos roundtrip
 w.__app.setView('datos');const exp=d.querySelector('textarea').value;const o=JSON.parse(exp);ok(o.items.length===26,'export ok');
 const ta=d.querySelectorAll('textarea')[1];setv(w,ta,'garbage');click(w,'Importar');ok(/No se pudo importar/.test(d.querySelector('#app').textContent),'bad import rejected');
 setv(w,d.querySelectorAll('textarea')[1],exp);click(w,'Importar');ok(w.__app.S.items.length===26,'import ok');
 w.__app.setView('datos');click(w,'Borrar todos los datos');ok(w.__app.S.items.length===26,'delete needs confirm');click(w,'Pulsa otra vez para borrar todo');ok(w.__app.S.items.length===0,'deleted');
 // persistence local
 const ls=w.localStorage.getItem('mi-ingles');
 // db mode
 dom=await boot(true,null);w=dom.window;d=w.document;
 ok(/Datos privados/.test(d.querySelector('#app').textContent),'db mode status');
 click(w,'Añadir');click(w,'Tarjeta rápida');ins=d.querySelectorAll('input[type=text]');setv(w,ins[0],'a');setv(w,ins[1],'b');click(w,'Guardar tarjeta');
 await new Promise(r=>setTimeout(r,2200));
 ok(!!store['data/users/u1/meta']&&store['data/users/u1/c0'],'db chunks written '+Object.keys(store));
 // big state chunking
 const big=w.__app.S;for(let i=0;i<400;i++)big.items.push({id:'i'+i,type:'bloque',lab:false,cond:null,es:'x'.repeat(100),en:'y'.repeat(100),ex:'',variants:null,created:'2026-11-01',stage:0,due:'2026-11-02',hist:[]});
 w.__app.save();await new Promise(r=>setTimeout(r,2200));
 ok(store['data/users/u1/meta'].n>1,'multi chunk '+store['data/users/u1/meta'].n);
 const dom2=await boot(true,null);await new Promise(r=>setTimeout(r,300));
 ok(dom2.window.__app.S.items.length===401,'restored from db '+dom2.window.__app.S.items.length);
 console.log(fails.length?('FAILS: '+fails.length):'ALL OK');
 process.exit(0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
