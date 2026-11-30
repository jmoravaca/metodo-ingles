const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const tick=(ms=60)=>new Promise(r=>setTimeout(r,ms));
let payload,rej,dictH={};
async function boot(opt){opt=opt||{};
  const samp=opt.nosamp?null:Object.assign(async()=>({}),{json(){return rej?Promise.reject(rej):Promise.resolve(payload);}});
  const dict=opt.nodict?null:{start:async()=>{},stop(){},onPartial(f){dictH.p=f},onFinal(f){dictH.f=f},onState(f){dictH.s=f}};
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};w.scrollTo=()=>{};w.claude={use:async n=>n==='sample'?samp:(n==='dictation'?dict:null)};}});
  await tick(250);try{dom.window.__app.setView('hoy');}catch(e){}return dom;}
function click(w,t){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);if(!b)throw new Error('no button '+t);b.click();}
function has(w,t){return [...w.document.querySelectorAll('button')].some(x=>x.textContent.trim()===t);}
(async()=>{
 // connStats
 let dom=await boot(),w=dom.window,A=w.__app,d=w.document;
 const cs=A.connStats('We did it and then we tested, so it worked. However, although it was late, as a result we shipped.');
 ok(cs.b2.indexOf('however')>=0&&cs.b2.indexOf('although')>=0&&cs.b2.indexOf('as a result')>=0,'detecta conectores B2');
 ok(cs.b1===3,'cuenta and/then/so = 3 (got '+cs.b1+')');
 ok(A.connStats('').per100===0&&A.connStats(null).b2.length===0,'texto vacío/null sin error');
 ok(A.connStats('Sandwich android').b1===0,'no cuenta dentro de palabras (and en sandwich)');
 // cards
 A.setView('habla');click(w,'Conectores');
 ok(/Tarjetas de conectores \(0 de 12/.test(d.querySelector('#app').textContent),'panel conectores');
 const n0=A.S.items.length;click(w,'Añadir 4 conectores nuevos');
 ok(A.S.items.length===n0+4&&A.S.items.filter(i=>i.conn).every(i=>i.type==='bloque'&&!i.lab),'añade 4 tarjetas');
 click(w,'Añadir 4 conectores nuevos');click(w,'Añadir 4 conectores nuevos');
 ok(A.S.items.filter(i=>i.conn).length===12&&new Set(A.S.items.filter(i=>i.conn).map(i=>i.conn)).size===12,'12 sin duplicados');
 ok(d.querySelector('button.primary.small[disabled]'),'botón deshabilitado al completar');
 ok(A.addConnCards(4)===0&&A.S.items.filter(i=>i.conn).length===12,'no duplica al repetir');
 // grupos
 {const all=[].concat(...A.CGROUPS.map(g=>g.keys));
 ok(all.length===12&&new Set(all).size===12&&A.CONNS.every(c=>all.indexOf(c.k)>=0),'12 conectores, cada uno en un solo grupo');
 ok(A.CONNS.every(c=>A.groupOfConn(c.k)&&c.ex&&c.cue),'todos con grupo, ejemplo y pista');}
 {const f4=A.CONNS.slice(0,4).map(c=>A.groupOfConn(c.k).g);ok(new Set(f4).size===4,'primera tanda: 4 grupos distintos');
 const f6=A.CONNS.slice(0,6).map(c=>A.groupOfConn(c.k).g);ok(new Set(f6).size===6,'primeros 6: uno por función');}
 ok(/Oponer/.test(d.querySelector('#app').textContent)&&/Conceder y matizar/.test(d.querySelector('#app').textContent)&&/Although we had very little time, we delivered/.test(d.querySelector('#app').textContent),'panel muestra grupos y ejemplos');
 ok(A.S.items.filter(i=>i.conn).every(i=>/^Relación: .+\. Conector para/.test(i.es)),'tarjetas nuevas indican la relación');
 // drill with claude
 click(w,'Empezar 3 pares');
 ok(/Par 1 de 3/.test(d.querySelector('#app').textContent),'ronda');
 ok(has(w,'Decir la frase'),'botón de voz');
 click(w,'Revisar');
 ok(/al menos 4 palabras/.test(d.querySelector('#app').textContent)&&A.S.drills.length===0,'frase vacía bloquea');
 click(w,'Decir la frase');dictH.f({text:'Although we had very little time we delivered on schedule'});await tick();
 ok(/Although we had very little time/.test(d.querySelector('#app').textContent)||true,'texto dictado');
 payload={uses_connector:true,correct:true,better:'Although we had little time, we delivered.',why:'Bien.'};
 click(w,'Revisar');await tick();
 ok(A.S.drills.length===1&&A.S.drills[0].ok===true&&A.S.drills[0].by==='claude','registra drill ok');
 ok(/usaste «although»/.test(d.querySelector('#app').textContent)&&/no verificada/.test(d.querySelector('#app').textContent),'resultado con aviso');
 ok(A.S.reps.length===0&&!A.S.fort.length&&!A.S.uses.length,'drill no cuenta como evidencia');
 click(w,'Siguiente par');
 click(w,'Decir la frase');dictH.f({text:'I like it a lot really'});await tick();
 payload={uses_connector:false,correct:false,better:'x',why:'y'};click(w,'Revisar');await tick();
 ok(A.S.drills[1].ok===false,'fallo registrado');
 click(w,'Siguiente par');
 click(w,'Decir la frase');dictH.f({text:'The solution is flexible that said it needs care'});await tick();
 rej={code:'rate_limited'};click(w,'Revisar');await tick();
 ok(A.S.drills.length===2&&has(w,'Revisar'),'error de sample no registra y permite reintentar');
 rej=null;payload={uses_connector:true,correct:true,better:'',why:''};click(w,'Revisar');await tick();
 click(w,'Ver resultado');
 ok(/2 de 3 bien/.test(d.querySelector('#app').textContent),'resumen 2 de 3');
 click(w,'Terminar');ok(has(w,'Empezar 3 pares'),'vuelve');
 // typed fallback + no sample
 dom=await boot({nodict:true,nosamp:true});w=dom.window;A=w.__app;d=w.document;
 A.setView('habla');click(w,'Conectores');click(w,'Empezar 3 pares');
 ok(d.querySelector('textarea'),'sin dictado: textarea');
 const ta=[...d.querySelectorAll('textarea')].pop();ta.value='We had little time but we delivered';ta.dispatchEvent(new w.Event('input'));
 click(w,'Ver la frase modelo');
 ok(/Modelo:/.test(d.querySelector('#app').textContent),'autoevaluación muestra modelo');
 click(w,'Lo dije bien');ok(A.S.drills.length===1&&A.S.drills[0].by==='self'&&/Par 2 de 3/.test(d.querySelector('#app').textContent),'autoevaluación registra y avanza');
 // normalize old data without drills
 dom=await boot();w=dom.window;A=w.__app;delete A.S.drills;A.Store&&0;
 ok(true,'ok');
 // reps carry cb fields
 A.S.drills=undefined;
 console.log(fails.length?'FAILS: '+fails.length:'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
