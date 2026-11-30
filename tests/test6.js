const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const tick=(ms=30)=>new Promise(r=>setTimeout(r,ms));
function mk(opts){
  const h={};const dict={calls:[],start(o){this.calls.push(o);if(opts.startReject)return Promise.reject({code:opts.startReject});h.state&&h.state({state:'listening'});return Promise.resolve();},stop(){h.state&&h.state({state:'idle',reason:'stopped'});return Promise.resolve();},onPartial(f){h.partial=f;},onFinal(f){h.final=f;},onState(f){h.state=f;}};
  const samp=Object.assign(async()=>({text:'x'}),{calls:[],json(p){samp.calls.push(p);return opts.sampleImpl?opts.sampleImpl(p):Promise.resolve(opts.payload);}});
  return {h,dict,samp};
}
async function boot(m){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};
    w.claude={use:async n=>n==='dictation'?(m&&m.dict||null):n==='sample'?(m&&m.samp||null):null};
  }});
  await tick(200);try{dom.window.__app.setView('hoy');}catch(e){}return dom;
}
function click(w,text){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===text);if(!b)throw new Error('no button '+text);b.click();}
function has(w,text){return [...w.document.querySelectorAll('button')].some(x=>x.textContent.trim()===text);}
function txt(w){return w.document.querySelector('#app').textContent;}
const PAY={good:'Buena estructura.',gap:'Te falta precisión y conectores.',errors:[{said:'I looking forward',fix:'I am looking forward',rule:'Tiempo verbal',why:'Falta el auxiliar.'},{said:'<img src=x onerror=window.__pwn=1>',fix:'ok phrase',rule:'NoExiste',why:''}],upgrades:[{said:'I did a lot of things',better:'I took ownership of several workstreams',cat:'Precisión de vocabulario',why:'Más preciso.'},{said:'and then and then',better:'after that',cat:'Inventada',why:'Conector.'}],better_version:'I led the integration and aligned the teams.',missing:[]};
(async()=>{
 // 1. flujo completo con dictado + análisis
 let m=mk({payload:PAY});let dom=await boot(m);let w=dom.window,A=w.__app,d=w.document;
 A.setView('habla');
 ok(has(w,'Empezar a hablar'),'botón de micrófono visible');
 ok(!d.querySelectorAll('.card')[0].querySelector('textarea'),'sin cuadro de texto cuando hay dictado');
 click(w,'Empezar a hablar');
 ok(m.dict.calls.length===1&&m.dict.calls[0].language==='en-US','start con en-US');
 await tick();
 ok(has(w,'Terminar'),'muestra Terminar al escuchar');
 m.h.partial({text:'I led the'});ok(d.querySelector('#live').textContent==='I led the','parcial en vivo');
 m.h.final({text:' I led the integration project and I looking forward to more'});m.h.partial({text:''});
 ok(/integration project/.test(d.querySelector('#live').textContent),'final añadido');
 await new Promise(r=>setTimeout(r,1100));
 click(w,'Terminar');await tick();
 ok(A.hab.sec>=1&&A.hab.rec==='idle','duración medida');
 click(w,'Analizar lo que dije');await tick(80);
 ok(A.S.reps.length===1&&A.S.reps[0].dict===true,'repetición guardada una vez (dictada)');
 ok(m.samp.calls.length===1&&/target stage is B2/.test(m.samp.calls[0])&&/Tiempo verbal/.test(m.samp.calls[0])&&/Precisión de vocabulario/.test(m.samp.calls[0]),'prompt con nivel y listas permitidas');
 ok(/Te falta precisión/.test(txt(w))&&/I took ownership/.test(txt(w))&&/I led the integration and aligned/.test(txt(w)),'muestra análisis y mejor versión');
 ok(!w.__pwn&&!d.querySelector('#app img'),'sin inyección HTML');
 const cbs=[...d.querySelectorAll('#app input[type=checkbox]')];
 ok(cbs.length===4&&cbs.every(c=>c.checked),'4 hallazgos marcados por defecto');
 cbs[1].checked=false;cbs[1].dispatchEvent(new w.Event('change',{bubbles:true}));
 click(w,'Guardar seleccionadas como tarjetas');
 const errs=A.S.items.filter(i=>i.type==='error'),mej=A.S.items.filter(i=>i.type==='mejora');
 ok(errs.length===1&&errs[0].fam==='Tiempo verbal'&&errs[0].wrong==='I looking forward'&&errs[0].en==='I am looking forward','1 error guardado, el desmarcado no');
 ok(mej.length===2&&mej[0].fam==='Precisión de vocabulario'&&mej[1].fam==='Precisión de vocabulario','2 mejoras; categoría inventada cae a la primera');
 ok(A.S.opps.length===2&&A.S.errors.length===1,'opps y errores registrados');
 ok(errs[0].due>A.S.reps[0].d&&mej[0].stage===0,'primer repaso mañana');
 ok(/Guardadas 1 corrección y 2 mejoras/.test(txt(w)),'mensaje de guardado');
 ok(has(w,'Guardadas')&&[...d.querySelectorAll('button')].find(b=>b.textContent==='Guardadas').disabled,'no se puede guardar dos veces');
 // repasar una mejora
 A.S.items.forEach(i=>{i.due='2000-01-01';});A.save();A.setView('hoy');
 click(w,'Empezar repaso');
 let seen='';for(let k=0;k<6;k++){seen+=txt(w);if(has(w,'Ya lo intenté: ver respuesta')){click(w,'Ya lo intenté: ver respuesta');click(w,'Acierto');}else break;}
 ok(/Dilo con más precisión o más nivel: «I did a lot of things»/.test(seen),'tarjeta de mejora pide decirlo mejor');
 ok(/Corrige tu frase: «I looking forward»/.test(seen),'tarjeta de error sigue igual');
 // mapa
 A.setView('habla');
 ok(/Precisión de vocabulario2/.test(txt(w).replace(/\s/g,''))||/Precisión de vocabulario\s*2/.test(txt(w)),'mapa cuenta 2 en precisión');
 // duplicado
 click(w,'Nueva repetición');
 ok(A.hab.text===''&&!A.hab.an,'nueva repetición limpia');
 // 2. sample falla
 m=mk({sampleImpl:()=>Promise.reject({code:'not_granted'})});dom=await boot(m);w=dom.window;A=w.__app;d=w.document;
 A.setView('habla');A.hab.text='I led the integration project with the team and we delivered';A.hab.sec=40;A.hab.typed=true;A.setView('habla');
 const num=d.querySelector('input[type=number]');num.value='40';num.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Analizar lo que dije');await tick(80);
 ok(/permiso/.test(txt(w))&&!A.hab.anBusy,'not_granted mostrado y sin quedar cargando');
 ok(A.S.reps.length===1,'la medición se guarda aunque falle el análisis');
 // 3. JSON vacío / basura
 m=mk({payload:{}});dom=await boot(m);w=dom.window;A=w.__app;d=w.document;
 A.setView('habla');A.hab.typed=true;A.hab.text='I led the integration project with the team and we delivered';A.setView('habla');
 let n2=d.querySelector('input[type=number]');n2.value='40';n2.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Analizar lo que dije');await tick(80);
 ok(/vino vacía/.test(txt(w))&&!A.hab.an,'respuesta vacía manejada');
 // texto muy corto
 A.hab.text='hello there';A.setView('habla');n2=d.querySelector('input[type=number]');n2.value='5';n2.dispatchEvent(new w.Event('input',{bubbles:true}));click(w,'Analizar lo que dije');await tick();
 ok(/menos de 8 palabras/.test(txt(w))&&m.samp.calls.length===1,'texto corto no llama a Claude');
 // 4. start rechazado
 m=mk({startReject:'not_granted',payload:PAY});dom=await boot(m);w=dom.window;A=w.__app;d=w.document;
 A.setView('habla');click(w,'Empezar a hablar');await tick();
 ok(/No diste permiso/.test(txt(w))&&d.querySelector('#app textarea'),'sin permiso: pasa a escribir');
 // 5. sin capacidades
 dom=await boot(null);w=dom.window;A=w.__app;d=w.document;
 A.setView('habla');
 ok(!has(w,'Analizar lo que dije')&&has(w,'Guardar repetición')&&d.querySelector('#app textarea'),'sin dictado ni Claude: modo manual');
 ok(/Tus historias|Historias STAR \(0 confirmadas de 6\)/.test(txt(w)),'6 historias sembradas');
 ok(!/Que Claude la escriba/.test(txt(w))&&!/Reescribir/.test(txt(w)),'sin Claude no hay reescritura');
 // 6. STAR
 m=mk({payload:{title:'Rewritten',es:'Resumen',st:'S new',act:'A new',res:'R new',check:['¿Cierto?']}});dom=await boot(m);w=dom.window;A=w.__app;d=w.document;
 A.setView('habla');
 ok(A.S.stars.every(s=>s.ok===false)&&A.metrics().stars===0,'borradores no cuentan');
 const crit=A.criteria('B1+').find(c=>/STAR/.test(c.label||c.name||c.t||JSON.stringify(c)));
 click(w,'Practicar esta historia');
 ok(A.hab.mode==='star','practicar abre modo historia');
 ok(A.hab.starId==='seed-catalogs','historia elegida');
 const rwInput=d.querySelector('input[placeholder^="Ej.:"]');rwInput.value='eran 5 países';rwInput.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Reescribir');await tick(60);
 const st0=A.S.stars.find(s=>s.id==='seed-catalogs');
 ok(st0.st==='S new'&&st0.ok===false&&st0.title==='Rewritten'&&/Historia reescrita/.test(txt(w)),'reescritura aplicada y vuelve a borrador');
 ok(/eran 5 países/.test(m.samp.calls[0])&&/never invent/.test(m.samp.calls[0]),'prompt de reescritura con corrección y regla de no inventar');
 // nueva historia
 const ta=[...d.querySelectorAll('textarea')].pop();ta.value='short';ta.dispatchEvent(new w.Event('input',{bubbles:true}));click(w,'Que Claude la escriba en inglés');await tick();
 ok(/al menos una o dos frases/.test(txt(w))&&A.S.stars.length===6,'descripción corta rechazada');
 const ta2=[...d.querySelectorAll('textarea')].pop();ta2.value='Lideré las pruebas de una migración de plataforma con un equipo de cuatro personas y logramos entregar a tiempo.';ta2.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Que Claude la escriba en inglés');await tick(60);
 ok(A.S.stars.length===7&&A.S.stars[6].ok===false,'nueva historia creada como borrador');
 // confirmar y criterio
 [...d.querySelectorAll('button')].filter(b=>b.textContent==='Es cierta: confirmar').forEach(b=>b.click());
 ok(A.metrics().stars>=1,'confirmar suma a la ruta');
 // practicar historia con análisis → q con título
 m.samp.json=()=>Promise.resolve(PAY);
 A.hab.mode='star';A.hab.starId=A.S.stars[1].id;A.hab.typed=true;A.hab.text='I was the QA lead and I built the strategy and automated regression tests to reduce defects';A.setView('habla');
 const n3=d.querySelector('input[type=number]');n3.value='30';n3.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Analizar lo que dije');await tick(60);
 ok(A.S.reps.some(r=>/^Cuéntame esta historia:/.test(r.q)),'repetición de historia guardada con su título');
 // 7. quitar historia activa
 A.setView('habla');const rm=[...d.querySelectorAll('button')].find(b=>b.textContent==='Quitar');rm.click();[...d.querySelectorAll('button')].find(b=>b.textContent==='Pulsa otra vez para quitar').click();
 ok(A.S.stars.length===6,'quitar historia (doble clic)');
 // 8. normalize idempotente: no re-siembra tras quitar
 const s2=A.normalize(JSON.parse(JSON.stringify(A.S)));ok(s2.stars.length===6&&s2.starsSeeded,'no vuelve a sembrar');
 const old=A.normalize({v:1,items:[],errors:[]});ok(old.stars.length===6&&Array.isArray(old.opps),'estado antiguo recibe borradores y opps');
 // 9. todas las vistas
 ['hoy','agregar','errores','habla','ruta','semana','lab','datos'].forEach(v=>{try{A.setView(v);ok(d.querySelectorAll('.card').length>0,'render '+v);}catch(e){ok(false,'render '+v+' '+e.message);}});
 console.log(fails.length?('FAILS: '+fails.length):'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack);process.exit(1);});
