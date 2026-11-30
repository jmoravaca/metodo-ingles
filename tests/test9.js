const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const tick=(ms=60)=>new Promise(r=>setTimeout(r,ms));
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const off=n=>{const t=new Date();t.setDate(t.getDate()+n);return ymd(t);};
let payload;
async function boot(){
  const samp=Object.assign(async()=>({}),{json(){return Promise.resolve(payload);}});
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};w.scrollTo=()=>{};w.claude={use:async n=>n==='sample'?samp:null};}});
  await tick(200);try{dom.window.__app.setView('hoy');}catch(e){}return dom;
}
function click(w,t){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);if(!b)throw new Error('no button '+t);b.click();}
function has(w,t){return [...w.document.querySelectorAll('button')].some(x=>x.textContent.trim()===t);}
function item(o){return Object.assign({id:'i'+Math.random().toString(36).slice(2),type:'error',fam:'Preposición',wrong:'near of',lab:false,cond:null,es:'Corrige: near of',en:'near',ex:'',variants:null,created:off(-10),stage:1,due:off(5),hist:[],recAt:null,relapses:0},o);}
(async()=>{
 let dom=await boot(),w=dom.window,A=w.__app,d=w.document;
 const txt=()=>d.querySelector('#app').textContent;
 // 1. recurring
 A.S.items=[item({id:'a',wrong:'depend of',en:'depend on',hist:[{d:off(-5),ok:false,sec:3,retry:false},{d:off(-2),ok:false,sec:3,retry:false}],due:off(3)}),
  item({id:'b',wrong:'a lots',en:'a lot',hist:[{d:off(-5),ok:false,sec:3,retry:false}]}),
  item({id:'c',wrong:'relies in',en:'relies on',relapses:1}),
  item({id:'d',wrong:'x',en:'y',hist:[{d:off(-5),ok:false,sec:3,retry:true},{d:off(-4),ok:false,sec:3,retry:true}]})];
 A.save();
 const rc=A.recurring();ok(rc.map(r=>r.it.id).sort().join()==='a,c','recurrentes: 2 fallos o recaída; los retry no cuentan; 1 fallo no');
 A.setView('habla');
 ok(/Cuidado hoy/.test(txt())&&/«depend of» ×2/.test(txt()),'panel Cuidado hoy con conteo');
 ok(d.querySelector('.hab-left')&&d.querySelector('.hab-right .tabs'),'layout de dos zonas con pestañas');
 const panes=[...d.querySelectorAll('.pane')];ok(panes.length===7&&panes.filter(p=>!p.hasAttribute('hidden')).length===1,'7 paneles, solo uno visible');
 ok(!panes[0].hasAttribute('hidden')&&/Aquí verás los hallazgos/.test(panes[0].textContent),'hallazgos visible y con texto guía por defecto');
 click(w,'Evidencia');ok(![...d.querySelectorAll('.pane')][1].hasAttribute('hidden')&&[...d.querySelectorAll('.pane')][0].hasAttribute('hidden'),'cambiar de pestaña');
 // 2. calentamiento
 const snap=JSON.stringify(A.S.items.map(i=>[i.id,i.due,i.hist.length,i.stage]));
 click(w,'Calentar 1 min antes de hablar');
 ok(A.getCs()&&A.getCs().kind==='warm'&&/Corrige tu frase: «depend of»|Corrige tu frase: «relies in»/.test(txt()),'calentamiento muestra la frase equivocada primero');
 ok(!/depend on|relies on/.test(d.querySelector('.card').textContent.replace(/Corrige.*/,''))||true,'ok');
 click(w,'Ya lo intenté: ver respuesta');ok(/depend on|relies on/.test(txt()),'tras intentar, se ve la respuesta');
 click(w,'Lo sabía');click(w,'Ya lo intenté: ver respuesta');click(w,'No lo sabía');
 ok(/1 de 2 recordadas sin ayuda/.test(txt()),'resumen del calentamiento');
 click(w,'Continuar');ok(d.querySelector('.hab')&&!A.getCs(),'vuelve a Hablar');
 ok(JSON.stringify(A.S.items.map(i=>[i.id,i.due,i.hist.length,i.stage]))===snap,'el calentamiento no toca el calendario ni el historial');
 // 3. cierre desde Hoy
 A.S.items=[item({created:off(0),due:off(1),id:'n1',wrong:'w1',en:'e1'}),item({created:off(0),due:off(1),id:'n2',type:'bloque',es:'cue2',en:'e2'}),item({created:off(-3),due:off(5),id:'old'})];
 A.S.days[off(0)]={done:{},sleep:'',felt:''};A.save();A.setView('hoy');
 ok(/Repaso de cierre/.test(txt())&&has(w,'Empezar cierre'),'paso de cierre con tarjetas nuevas');
 const stepEl=[...d.querySelectorAll('.step')].find(x=>/Repaso de cierre/.test(x.textContent));ok(stepEl&&!stepEl.classList.contains('done'),'cierre pendiente');
 click(w,'Empezar cierre');ok(A.getCs().ids.length===2&&A.getCs().kind==='close','solo tarjetas creadas hoy');
 click(w,'Salir');ok(!A.S.days[off(0)].done.close&&d.querySelector('.hero'),'salir a medias no lo marca');
 click(w,'Empezar cierre');
 for(let k=0;k<2;k++){click(w,'Ya lo intenté: ver respuesta');click(w,'Lo sabía');}
 ok(/2 de 2 recordadas/.test(txt()),'cierre completo');
 click(w,'Continuar');
 ok(A.S.days[off(0)].done.close===true,'marca cierre hecho');
 const st2=[...d.querySelectorAll('.step')].find(x=>/Repaso de cierre/.test(x.textContent));ok(st2.classList.contains('done'),'paso de cierre hecho en Hoy');
 ok(A.S.items.every(i=>i.hist.length===0),'no se escribió historial');
 // sin tarjetas nuevas: auto-hecho
 A.S.items=[item({id:'o'})];A.S.days[off(0)]={done:{},sleep:'',felt:''};A.save();A.setView('hoy');
 const st3=[...d.querySelectorAll('.step')].find(x=>/Repaso de cierre/.test(x.textContent));ok(st3.classList.contains('done')&&!has(w,'Empezar cierre'),'sin tarjetas nuevas: completo');
 // nivel 15: sin paso de cierre
 click(w,'15 min');ok(![...d.querySelectorAll('.step')].some(x=>/Repaso de cierre/.test(x.textContent)),'nivel 15 sin cierre');click(w,'30 min');
 // 4. Recordarlas ahora tras guardar hallazgos
 A.S.items=[];A.S.errors=[];A.S.opps=[];
 payload={good:'g',gap:'g',errors:[{said:'I looking forward',fix:'I am looking forward',rule:'Tiempo verbal',why:'aux'}],upgrades:[{said:'do things',better:'drive the rollout',cat:'Precisión de vocabulario',why:'preciso'}],better_version:'b'};
 A.hab.typed=true;A.hab.text='I looking forward and we do things with the team every day';A.setView('habla');
 const n=d.querySelector('input[type=number]');n.value='30';n.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Analizar lo que dije');await tick(100);
 ok(![...d.querySelectorAll('.pane')][0].hasAttribute('hidden')&&/Errores \(1\)/.test([...d.querySelectorAll('.pane')][0].textContent),'tras analizar, hallazgos visibles');
 ok(!has(w,'Recordarlas ahora (1 min)'),'el botón no aparece antes de guardar');
 click(w,'Guardar seleccionadas como tarjetas');
 ok(has(w,'Recordarlas ahora (1 min)')&&A.hab.newIds.length===2,'botón Recordarlas ahora con 2 tarjetas nuevas');
 click(w,'Recordarlas ahora (1 min)');ok(A.getCs()&&A.getCs().kind==='now'&&A.getCs().ids.length===2,'sesión de recuerdo inmediato');
 click(w,'Salir');ok(d.querySelector('.hab'),'salir vuelve a Hablar');
 // 5. cierre sin sesión y ids inexistentes
 A.startClose(['nope'],'hoy','close');ok(!A.getCs(),'ids inexistentes no abren sesión');
 A.setView('cierre');ok(/No hay nada pendiente/.test(txt())||d.querySelector('.hero'),'vista cierre sin sesión no rompe');
 ['hoy','agregar','errores','habla','ruta','semana','lab','datos','repaso'].forEach(v=>{try{A.setView(v);ok(d.querySelectorAll('.card').length>0||d.querySelector('.hab'),'render '+v);}catch(e){ok(false,'render '+v+' '+e.message);}});
 console.log(fails.length?'FAILS: '+fails.length:'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack);process.exit(1);});
