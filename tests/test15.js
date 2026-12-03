const {JSDOM}=require('jsdom');const html=require('fs').readFileSync('/tmp/index_test.html','utf8');let F=[];function ok(c,m){if(!c){F.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const T=w=>w.document.querySelector('#app').textContent;
const btn=(w,t)=>[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);
const click=(w,t)=>{const b=btn(w,t);if(!b)throw new Error('no «'+t+'»: '+T(w).slice(0,200));b.click();};
const type=(w,v)=>{const t=w.document.querySelector('textarea');t.value=v;t.dispatchEvent(new w.Event('input',{bubbles:true}));};
const sub=(s,n)=>{const d=new Date(s+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10);};
const shift=(w,n=1)=>{const c=w.__app.S.camino;Object.values(c.days).forEach(d=>{if(d.date)d.date=sub(d.date,n);});Object.values(c.units).forEach(u=>{u.due=sub(u.due,n);u.seen=sub(u.seen,n);});w.__app.save();w.__app.render();};
const learn=(w,k)=>{for(let i=0;i<k;i++)for(const b of ['Siguiente: Equivalencia en español','Siguiente: Truco','Siguiente: Lo que no dicen los cursos','Siguiente: Trampa del hispanohablante','Entendido'])click(w,b);};
async function boot(ls){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};if(ls)w.localStorage.setItem('mi-ingles',ls);}});await new Promise(r=>setTimeout(r,200));return dom;}
(async()=>{
 let dom=await boot(),w=dom.window;
 // día 1 completo mínimo
 click(w,'Empezar');learn(w,2);click(w,'Siguiente paso');
 type(w,'I have lived here since 2017. I worked there for five years. I joined in 2019.');click(w,'Guardar y seguir');click(w,'Saltar este patrón');click(w,'Siguiente paso');
 type(w,'Today I learned the present perfect formula and when to use the past simple with a time marker ok');click(w,'Revisar');
 w.document.querySelectorAll('input[type=checkbox]').forEach(x=>x.click());click(w,'Terminar el día');
 ok(/Día completo/.test(T(w)),'día 1 completo');
 ok(!btn(w,'Empezar')&&!btn(w,'Continuar'),'no se puede repetir el día hoy');
 // día 2: respuesta lenta cuenta como fallo
 shift(w);click(w,'Empezar');
 w.__app.CM.t0=Date.now()-30000;click(w,'Mostrar la respuesta');ok(/Tardaste 30 s/.test(T(w))&&/cuenta como no recordado/.test(T(w)),'aviso de lentitud');
 click(w,'La dije bien');const u=()=>w.__app.camino().units;
 ok(u().u1.stage===0&&u().u1.hist[0].ok===true&&u().u1.hist[0].strict===false,'lento = no estricto aunque la marqué bien');
 ok(w.__app.CM.q.length===3,'lento reintenta una vez');
 // reintento exitoso rápido sube a etapa 1
 click(w,'Mostrar la respuesta');click(w,'La dije bien');ok(u().u2.stage===1||u().u1.stage===1,'reintento rápido sube etapa');
 // salir a mitad y volver: lo ya calificado no se vuelve a preguntar
 click(w,'Salir (se guarda lo hecho)');click(w,'Empezar');
 ok(w.__app.camSteps(2).indexOf('recall')<0||w.__app.camDue().length>0,'tras salir de recuperar no se vuelve a preguntar lo ya calificado');
 // cierre: no marcar → etapa 0, vence mañana
 // consistencia consigna/validación u7
 const c=w.__app.camino();
 [1,2,3].forEach(n=>c.days[n]={date:'2020-01-0'+n,steps:{},done:true});
 w.__app.CM.active=false;w.__app.CM.step='';Object.keys(c.days).forEach(k=>{c.days[k]={date:'2020-01-0'+k,steps:{},done:true};});c.days[4]=undefined;delete c.days[4];Object.keys(c.units).forEach(k=>{c.units[k].due='2099-01-01';});w.__app.render();
 click(w,'Empezar');
 ok(/Día 4 de 7/.test(T(w))||w.__app.camDayNo()===4,'día 4');
 for(let g=0;g<30&&!/Patrón nuevo/.test(T(w).slice(0,400)+'')&&btn(w,'Mostrar la respuesta');g++){click(w,'Mostrar la respuesta');click(w,'La dije bien');}
 if(btn(w,'Siguiente paso'))click(w,'Siguiente paso');
 learn(w,1);click(w,'Siguiente paso');
 ok(/pitch de 90 segundos/.test(T(w)),'consigna u7 visible');
 type(w,'I am a senior analyst with nine years of experience and I want a new role.');click(w,'Guardar y seguir');
 ok(/Di al menos|Dijiste/.test(T(w)),'u7: un pitch de ~15 palabras NO debe aceptarse como pitch de 90 s');
 console.log(F.length?'FAILS: '+F.length:'ALL OK');
})().catch(e=>console.log('ERR',e.message));
