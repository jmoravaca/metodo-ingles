const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
async function boot(ls){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};{const RD=w.Date;w.Date=class extends RD{getDay(){return 3;}};}if(ls)w.localStorage.setItem('mi-ingles',ls);}});await new Promise(r=>setTimeout(r,150));try{dom.window.__app.setView('hoy');}catch(e){}return dom;}
const app=d=>d.querySelector('#app').textContent;
function click(w,text){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===text);if(!b)throw new Error('no button '+text);b.click();return b;}
(async()=>{
 // instalación nueva
 let dom=await boot(),w=dom.window,d=w.document,A=w.__app;
 ok(A.S.settings.prompts.length===3&&A.S.settings.prompts[0].startsWith('Tell me about yourself')&&A.S.settings.promptsLocked===true,'instalación nueva: 3 preguntas cargadas y bloqueadas');
 // datos viejos sin preguntas
 const old={v:1,updated:5,settings:{level:30,prompts:['','','']},items:[],errors:[],tests:[],days:{},labBatches:0};
 dom=await boot(JSON.stringify(old));w=dom.window;d=w.document;A=w.__app;
 ok(A.S.settings.promptsLocked===true&&A.S.settings.prompts[2].indexOf('SAP Commerce')>0,'datos viejos con preguntas vacías: se cargan las predeterminadas');
 // datos viejos con preguntas propias
 const own=Object.assign({},old,{settings:{level:30,prompts:['a1','b2','c3']}});
 dom=await boot(JSON.stringify(own));w=dom.window;d=w.document;A=w.__app;
 ok(A.S.settings.prompts.join()==='a1,b2,c3'&&A.S.settings.promptsLocked===true,'preguntas propias: se respetan y se bloquean');
 // vista bloqueada
 A.setView('semana');
 const promptInputs=[...d.querySelectorAll('input[type=text]')].filter(i=>/Pregunta \d/.test(i.placeholder||''));
 ok(promptInputs.length===0&&/bloqueadas desde/.test(app(d)),'bloqueadas: no hay campos editables');
 ok([...d.querySelectorAll('ol li')].map(x=>x.textContent).join()==='a1,b2,c3','bloqueadas: se muestran como lista');
 // desbloqueo con doble confirmación
 let b=click(w,'Desbloquear preguntas');
 ok(A.S.settings.promptsLocked===true&&/Pulsa otra vez/.test(b.textContent),'desbloquear pide confirmar');
 click(w,'Pulsa otra vez para desbloquearlas');
 ok(A.S.settings.promptsLocked===false,'segundo clic desbloquea');
 const ins=[...d.querySelectorAll('input[type=text]')].filter(i=>/Pregunta \d/.test(i.placeholder||''));
 ok(ins.length===3,'desbloqueadas: 3 campos');
 // fijar con una vacía no funciona
 ins[1].value='';ins[1].dispatchEvent(new w.Event('change',{bubbles:true}));
 click(w,'Fijar las 3 preguntas');ok(A.S.settings.promptsLocked===false,'no se fijan con una pregunta vacía');
 const ins2=[...d.querySelectorAll('input[type=text]')].filter(i=>/Pregunta \d/.test(i.placeholder||''));
 ins2[1].value='nueva b';ins2[1].dispatchEvent(new w.Event('change',{bubbles:true}));
 click(w,'Fijar las 3 preguntas');ok(A.S.settings.promptsLocked===true&&A.S.settings.prompts[1]==='nueva b','se fijan con las 3 completas');
 // tras desbloquear y recargar con vacías no se rellenan solas
 const st=JSON.parse(JSON.stringify(A.S));st.settings.promptsLocked=false;st.settings.prompts=['','',''];
 const n=A.normalize(st);ok(n.settings.promptsLocked===false&&n.settings.prompts[0]==='','promptsInit evita rellenar de nuevo tras un desbloqueo');
 // borrar todo vuelve a las predeterminadas
 A.setView('datos');click(w,'Borrar todos los datos');click(w,'Pulsa otra vez para borrar todo');
 ok(A.S.settings.promptsLocked===true&&A.S.settings.prompts[0].startsWith('Tell me'),'tras borrar todo vuelven las 3 predeterminadas');
 // importar copia vieja
 const imp=d.querySelectorAll('textarea')[1];imp.value=JSON.stringify(old);imp.dispatchEvent(new w.Event('input',{bubbles:true}));click(w,'Importar');
 ok(A.S.settings.promptsLocked===true&&A.S.settings.prompts[0].startsWith('Tell me'),'importar copia vieja carga preguntas');
 console.log(fails.length?('FALLOS '+fails.length):'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
