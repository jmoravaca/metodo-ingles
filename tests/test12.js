const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
async function boot(ls){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};
    if(ls)w.localStorage.setItem('mi-ingles',ls);}});
  await new Promise(r=>setTimeout(r,200));return dom;}
function btn(w,t){return [...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);}
function click(w,t){const b=btn(w,t);if(!b)throw new Error('no button '+t+' in: '+w.document.querySelector('#app').textContent.slice(0,300));b.click();}
function txt(w){return w.document.querySelector('#app').textContent;}
function type(w,v){const t=w.document.querySelector('textarea');t.value=v;t.dispatchEvent(new w.Event('input',{bubbles:true}));}
function shiftDay(w){ // move everything one day into the past
  const c=w.__app.S.camino;const sub=s=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10);};
  Object.values(c.days).forEach(d=>{if(d.date)d.date=sub(d.date);});
  Object.values(c.units).forEach(u=>{u.due=sub(u.due);u.seen=sub(u.seen);});
  w.__app.save();w.__app.render();}
const W12='I have worked here since two thousand and seventeen and also for nine years in total';
(async()=>{
 let dom=await boot();let w=dom.window;
 ok(/Día 1 de 7/.test(txt(w))&&/Present perfect y past simple y La terminación -ed/.test(txt(w)),'día 1 con dos patrones');
 ok(w.__app.camSteps(1).join()==='learn,produce,close','día 1 sin recuperar ni mezclar: '+w.__app.camSteps(1));
 ok(!w.__app.camino().start,'render no guarda nada antes de empezar');
 click(w,'Empezar');
 ok(/Estructura/.test(txt(w))&&!/Trampa del/.test(txt(w).replace(/Siguiente: [^P]*/,'')),'aprender: Estructura al inicio');
 for(const b of ['Siguiente: Equivalencia en español','Siguiente: Truco','Siguiente: Lo que no dicen los cursos','Siguiente: Trampa del hispanohablante','Entendido'])click(w,b);
 for(const b of ['Siguiente: Equivalencia en español','Siguiente: Truco','Siguiente: Lo que no dicen los cursos','Siguiente: Trampa del hispanohablante','Entendido'])click(w,b);
 ok(Object.keys(w.__app.camino().units).length===2,'dos unidades vistas');
 click(w,'Siguiente paso');
 ok(/Di tres frases/.test(txt(w)),'producir u1');
 type(w,'too short');click(w,'Guardar y seguir');ok(/al menos tres frases/.test(txt(w)),'rechaza texto corto');
 type(w,W12);click(w,'Guardar y seguir');ok(w.__app.camino().takes.length===1,'toma guardada');
 click(w,'Saltar este patrón');ok(/Listo/.test(txt(w)),'u2 saltada');
 click(w,'Siguiente paso');
 ok(/60 segundos/.test(txt(w)),'cierre');
 type(w,'short');click(w,'Revisar');ok(/unas 15 palabras/.test(txt(w)),'cierre rechaza corto');
 type(w,'Today I learned the present perfect formula and when to use the past simple with a finished time marker');click(w,'Revisar');
 w.document.querySelectorAll('input[type=checkbox]')[0].click();
 click(w,'Terminar el día');
 ok(/Día completo/.test(txt(w)),'día 1 completo');
 const c=w.__app.camino();ok(c.days[1].done&&c.units.u1.stage===0&&c.units.u2.stage===0,'unidades en etapa 0');
 ok(c.units.u2.due>c.units.u2.seen,'u2 vence mañana');
 // misma jornada tras recargar
 const ls=w.localStorage.getItem('mi-ingles');dom=await boot(ls);w=dom.window;
 ok(/Día completo/.test(txt(w)),'tras recargar sigue completo');
 // día 2
 shiftDay(w);
 ok(/Día 2 de 7/.test(txt(w)),'día 2');
 ok(w.__app.camSteps(2).join()==='recall,learn,produce,mix,close','día 2 pasos: '+w.__app.camSteps(2));
 click(w,'Empezar');
 ok(/Present perfect o past simple/.test(txt(w))||/La terminación|-ed/.test(txt(w)),'recuperar pregunta');
 click(w,'Mostrar la respuesta');click(w,'La dije bien');
 const u=()=>w.__app.camino().units;
 ok(u().u1.stage===1&&u().u1.hist[0].strict,'u1 acierto → etapa 1');
 click(w,'Mostrar la respuesta');click(w,'Me faltó algo');
 ok(w.__app.CM.q.length===3,'fallo reintenta una vez');
 ok(u().u2.stage===0,'u2 etapa 0');
 click(w,'Mostrar la respuesta');click(w,'Me faltó algo');
 ok(/Listo/.test(txt(w))&&w.__app.CM.q.length===3,'no reintenta dos veces');
 click(w,'Siguiente paso');
 ok(/Estructura/.test(txt(w)),'tras recuperar viene aprender');
 // salir y continuar
 click(w,'Salir (se guarda lo hecho)');
 ok(/Continuar/.test(txt(w)),'continuar tras salir');
 // días 1-5 hechos → día 6
 const c2=w.__app.camino();
 [1,2,3,4,5].forEach(n=>{c2.days[n]={date:'2020-01-0'+n,steps:{},done:true};});
 ['u1','u2','u3','u4','u5','u6','u7','u8'].forEach(i=>{if(!c2.units[i])c2.units[i]={seen:'2020-01-01',stage:2,due:'2099-01-01',hist:[]};});
 Object.values(c2.units).forEach(x=>{x.due='2099-01-01';});
 w.__app.render();
 ok(/Día 6 de 7/.test(txt(w))&&w.__app.camSteps(6).join()==='pitch','día 6: solo pitch: '+w.__app.camSteps(6));
 click(w,'Empezar');
 type(w,'short text only');click(w,'Guardar mi pitch');ok(/unas 40 palabras/.test(txt(w)),'pitch corto rechazado');
 type(w,('I am a senior business analyst with more than nine years of experience. However, I want a new role. Although it is risky, I can have a real impact in a team. ').repeat(2));
 click(w,'Guardar mi pitch');
 ok(c2.weekly.length===1&&/Día completo/.test(txt(w)),'pitch guardado y día completo');
 ok(c2.weekly[0].b2.length>0,'conectores B2 detectados: '+c2.weekly[0].b2);
 // día 7
 c2.days[6].date='2020-01-06';w.__app.render();
 ok(/Día 7 de 7/.test(txt(w))&&w.__app.camSteps(7).join()==='mix','día 7 solo mezcla');
 click(w,'Empezar');click(w,'Mostrar la respuesta');click(w,'La dije bien');click(w,'Mostrar la respuesta');click(w,'La dije bien');click(w,'Mostrar la respuesta');click(w,'La dije bien');
 click(w,'Siguiente paso');
 ok(/Día completo/.test(txt(w)),'día 7 completo');
 c2.days[7].date='2020-01-07';w.__app.render();
 ok(/Terminaste la semana 1/.test(txt(w)),'semana completa');
 // panel de avance
 ok(/Mi avance/.test(txt(w))&&/Present perfect y past simple/.test(txt(w)),'panel de avance');
 // navegación a repaso y vuelta
 click(w,'Repaso');ok(/Repaso|Hoy|tarjeta/i.test(txt(w)),'repaso accesible');
 click(w,'Tu día');ok(/Semana 1/.test(txt(w)),'vuelta a Tu día');
 // datos viejos sin camino
 const old=JSON.stringify({v:1,updated:5,items:[]});dom=await boot(old);ok(/Día 1 de 7/.test(txt(dom.window)),'estado antiguo sin camino carga');
 console.log(fails.length?'FAILS: '+fails.length:'ALL OK');
})().catch(e=>{console.log('ERR',e.message);});
