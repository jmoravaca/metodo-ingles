const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const tick=(ms=40)=>new Promise(r=>setTimeout(r,ms));
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const off=n=>{const t=new Date();t.setDate(t.getDate()+n);return ymd(t);};
let payload,calls=[];
async function boot(){
  const samp=Object.assign(async()=>({}),{json(p){calls.push(p);return Promise.resolve(payload);}});
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};w.claude={use:async n=>n==='sample'?samp:null};}});
  await tick(200);try{dom.window.__app.setView('hoy');}catch(e){}return dom;
}
function click(w,t){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);if(!b)throw new Error('no button '+t);b.click();}
function item(o){return Object.assign({id:'i'+Math.random().toString(36).slice(2),type:'error',fam:'Preposición',wrong:'near of',lab:false,cond:null,es:'Corrige: near of',en:'near',ex:'',variants:null,created:off(-10),stage:1,due:off(5),hist:[],recAt:null,relapses:0},o);}
(async()=>{
 let dom=await boot(),w=dom.window,A=w.__app,d=w.document;
 const txt=()=>d.querySelector('#app').textContent;
 // sin tarjetas con acierto: no hay tarjeta de uso
 A.setView('habla');ok(!/Úsalas hoy al hablar/.test(txt()),'sin frases recuperadas no hay tarjeta de uso');
 // con tarjetas
 A.S.items=[item({id:'a',en:'depend on',wrong:'depend of',hist:[{d:off(-3),ok:true,sec:2,retry:false}]}),item({id:'b',type:'mejora',fam:'Precisión de vocabulario',wrong:'do things',en:'drive the rollout',hist:[{d:off(-3),ok:true,sec:2,retry:false}]}),item({id:'c',en:'relies on',wrong:'relies in',hist:[{d:off(-3),ok:false,sec:2,retry:false}]}),item({id:'d',en:'a lot of',hist:[]})];
 A.save();A.hab.tIds=null;A.setView('habla');
 const tg=A.getTargets();
 ok(tg.length===2&&tg.every(t=>['a','b'].includes(t.id)),'solo frases con algún acierto');
 ok(/Úsalas hoy al hablar/.test(txt())&&/Cómo se dice bien: «depend of»/.test(txt()),'tarjeta de uso muestra la pista, no la respuesta visible');
 // análisis
 payload={good:'ok',gap:'gap',errors:[],upgrades:[],better_version:'bv',missing:[],
  strengths:[{said:'although we had little time',feat:'concesion'},{said:'although we had little time',feat:'concesion'},{said:'which was risky',feat:'relativo'},{said:'invented not in text',feat:'concesion'},{said:'we delivered',feat:'noexiste'}],
  used:[1,5,1,'2']};
 A.hab.typed=true;A.hab.text='Although we had little time we delivered the project, which was risky, and I depend on the team';A.setView('habla');
 const n=d.querySelector('input[type=number]');n.value='30';n.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Analizar lo que dije');await tick();
 ok(/TARGET PHRASES/.test(calls[0])&&/1\. /.test(calls[0])&&/concesion/.test(calls[0]),'prompt incluye frases objetivo y rasgos');
 ok(A.S.fort.length===2,'se guardan solo rasgos válidos, presentes en el texto y sin duplicar');
 ok(A.S.fort.every(f=>f.d===off(0)&&f.lvl==='B2'),'fecha y nivel guardados');
 ok(A.S.uses.length===2,'usos registrados sin duplicados ni fuera de rango');
 ok(/Ya hablas a nivel B2/.test(txt())&&/Frases de hoy que usaste/.test(txt()),'muestra fortalezas y usadas');
 const fs=A.featStats('B2');ok(fs.find(e=>e.k==='concesion').n===1&&fs.find(e=>e.k==='concesion').nd===1,'duplicado dentro de la misma respuesta no suma');
 // criterio: 3 rasgos en 3 fechas
 A.S.fort=['concesion','relativo','condicional'].flatMap(k=>[0,-1,-2].map(i=>({id:k+i,d:off(i),said:'x',k,l:k,lvl:'B2',q:'q'})));A.save();
 const c=A.criteria('B1+').find(x=>/rasgos de nivel B2/.test(x.t));ok(c&&c.ok===true,'criterio cumplido con 3 rasgos en 3 fechas');
 A.S.fort=A.S.fort.filter(f=>!(f.k==='condicional'));const c2=A.criteria('B1+').find(x=>/rasgos de nivel B2/.test(x.t));ok(c2.ok===false,'con 2 rasgos no cumple');
 A.S.fort=['atenuacion'].flatMap(k=>[0,-1,-2].map(i=>({id:k+i,d:off(i),said:'x',k,l:k,lvl:'C1',q:'q'})));
 ok(A.criteria('B1+').find(x=>/rasgos de nivel B2/.test(x.t)).ok===false,'rasgos C1 no cuentan para B2');
 // fort ausente en estado antiguo
 const o=A.normalize({v:1,items:[],errors:[]});ok(Array.isArray(o.fort)&&Array.isArray(o.uses),'normalize crea fort y uses');
 A.setView('habla');ok(/Evidencia de nivel/.test(txt()),'panel de evidencia');
 // respuesta sin strengths ni used (campos ausentes)
 payload={good:'g',gap:'g',errors:[],upgrades:[],better_version:'b'};A.S.fort=[];A.S.uses=[];
 A.hab.an=null;A.hab.repSaved=false;A.hab.text='I led the project with the team and we delivered it on time';A.setView('habla');
 const n2=d.querySelector('input[type=number]');n2.value='30';n2.dispatchEvent(new w.Event('input',{bubbles:true}));
 click(w,'Analizar lo que dije');await tick();
 ok(A.hab.an&&A.S.fort.length===0&&!A.hab.anErr,'campos ausentes no rompen');
 ['hoy','agregar','errores','habla','ruta','semana','lab','datos'].forEach(v=>{try{A.setView(v);ok(d.querySelectorAll('.card').length>0,'render '+v);}catch(e){ok(false,'render '+v+' '+e.message);}});
 console.log(fails.length?'FAILS: '+fails.length:'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack);process.exit(1);});
