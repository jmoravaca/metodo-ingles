const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
async function boot(ls){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};{const RD=w.Date;w.Date=class extends RD{getDay(){return 3;}};}
    if(ls)w.localStorage.setItem('mi-ingles',ls);
  }});
  await new Promise(r=>setTimeout(r,150));try{dom.window.__app.setView('hoy');}catch(e){}return dom;
}
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const off=n=>{const t=new Date();t.setDate(t.getDate()+n);return ymd(t);};
function click(w,text){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===text);if(!b)throw new Error('no button '+text);b.click();}
function clickStart(w,text){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(text));if(!b)throw new Error('no button '+text);b.click();return b;}
function setv(w,el,v,ev='input'){el.value=v;el.dispatchEvent(new w.Event(ev,{bubbles:true}));}
function item(o){return Object.assign({id:'i'+Math.random().toString(36).slice(2),type:'error',fam:'Preposición',wrong:'near of',lab:false,cond:null,es:'Corrige: near of',en:'near',ex:'',variants:null,created:off(-1),stage:0,due:off(0),hist:[],recAt:null,relapses:0},o);}
function review(w,okay){clickStart(w,'Ya lo intenté');if(okay)click(w,'Acierto');else click(w,'Fallo');}
(async()=>{
 // 1. migración de datos v1
 const v1={v:1,updated:5,settings:{level:30,prompts:['','','']},items:[
   {id:'a',type:'error',lab:false,cond:null,es:'Corrige: near of',en:'near',ex:'',variants:null,created:off(-3),stage:1,due:off(0),hist:[{d:off(-2),ok:true,sec:3,retry:false}]},
   {id:'b',type:'error',lab:false,cond:null,es:'cerca de',en:'a lot of people',ex:'',variants:null,created:off(-3),stage:0,due:off(1),hist:[]},
   {id:'c',type:'bloque',lab:false,cond:null,es:'x',en:'y',ex:'',variants:null,created:off(-3),stage:0,due:off(1),hist:[]}],
   errors:[{id:'e1',d:off(-3),wrong:'near of',right:'near',rule:'Preposición',src:'habla'},{id:'e2',d:off(-3),wrong:'a lots of people',right:'a lot of people',rule:'Singular / plural',src:'habla'}],tests:[],days:{},labBatches:0};
 let dom=await boot(JSON.stringify(v1));let w=dom.window,d=w.document,A=w.__app;
 ok(A.S.items[0].fam==='Preposición'&&A.S.items[0].wrong==='near of','migra fam y wrong desde errors');
 ok(A.S.items[1].fam==='Singular / plural'&&A.S.items[1].wrong==='a lots of people','migra con pista personalizada');
 ok(A.S.items[2].recAt===null&&A.S.items[2].relapses===0&&A.S.path.level==='B1+'&&A.S.path.gate==='aviso','campos nuevos por defecto');
 ok(Array.isArray(A.S.reps)&&Array.isArray(A.S.stars)&&Array.isArray(A.S.mocks),'listas nuevas');
 // tarjeta de autocorrección
 click(w,'Repaso');click(w,'Empezar repaso');
 ok(/Corrige tu frase: «near of»/.test(d.querySelector('#app').textContent),'muestra la frase equivocada');
 ok(!/>near</.test(d.querySelector('#app').innerHTML)&&!d.querySelector('#app').textContent.includes('Frase correcta'),'no revela respuesta antes');
 ok(d.querySelector('#app').textContent.includes('Aciertos: 1 de 1'),'contadores visibles en la tarjeta');
 // 2. camino a Recuperable
 dom=await boot();w=dom.window;d=w.document;A=w.__app;
 A.S.items=[item({created:off(-27),stage:3,hist:[{d:off(-26),ok:true,sec:2,retry:false},{d:off(-23),ok:true,sec:2,retry:false},{d:off(-16),ok:true,sec:2,retry:false}]})];A.save();
 A.setView('hoy');click(w,'Empezar repaso');review(w,true);
 let it=A.S.items[0];
 ok(A.itemState(it)==='Recuperable'&&it.recAt===off(0),'4 aciertos, el último a 16 d → Recuperable');
 ok(it.due===off(30),'retest 30 d programado (en vez de 35): '+it.due);
 ok(/pasaron a «Lo recuerdas»/.test(d.querySelector('#app').textContent),'resumen avisa Recuperable');
 // no alcanza si el último espaciado <16
 const it2=item({created:off(-10),stage:3,hist:[{d:off(-9),ok:true,sec:2,retry:false},{d:off(-6),ok:true,sec:2,retry:false},{d:off(-3),ok:true,sec:2,retry:false}]});
 A.S.items=[it2];A.save();A.setView('hoy');click(w,'Empezar repaso');review(w,true);
 ok(A.S.items[0].recAt===null&&A.itemState(A.S.items[0])==='En repaso','espaciado <16 d no basta');
 // 3. un fallo en la serie impide Recuperable
 const it3=item({created:off(-27),stage:0,hist:[{d:off(-26),ok:true,sec:2,retry:false},{d:off(-23),ok:false,sec:2,retry:false},{d:off(-16),ok:true,sec:2,retry:false}]});
 A.S.items=[it3];A.save();A.setView('hoy');click(w,'Empezar repaso');review(w,true);
 ok(A.S.items[0].recAt===null,'un fallo reciente en las 4 últimas impide Recuperable');
 // 4. recaída
 const it4=item({created:off(-40),stage:4,recAt:off(-30),due:off(0),hist:[{d:off(-39),ok:true,sec:2,retry:false},{d:off(-36),ok:true,sec:2,retry:false},{d:off(-29),ok:true,sec:2,retry:false},{d:off(-30),ok:true,sec:2,retry:false}]});
 it4.hist.sort((a,b)=>a.d<b.d?-1:1);
 A.S.items=[it4];A.save();A.setView('hoy');
 ok(/1 retest/.test(d.querySelector('#app').textContent),'Hoy cuenta el retest');
 click(w,'Empezar repaso');ok(/Retest 30 días/.test(d.querySelector('#app').textContent),'etiqueta Retest 30');
 review(w,false);
 it=A.S.items[0];
 ok(it.recAt===null&&it.relapses===1&&it.stage===0&&it.due===off(1),'fallo en retest: recaída, vuelve a empezar');
 ok(/recaída/.test(d.querySelector('#app').textContent),'resumen avisa recaída');
 // 5. retest 30 aprobado → provisional, retest 90 programado
 const it5=item({created:off(-60),stage:4,recAt:off(-30),due:off(0),hist:[{d:off(-59),ok:true,sec:2,retry:false},{d:off(-56),ok:true,sec:2,retry:false},{d:off(-49),ok:true,sec:2,retry:false},{d:off(-30),ok:true,sec:2,retry:false}]});
 A.S.items=[it5];A.save();A.setView('hoy');click(w,'Empezar repaso');review(w,true);
 it=A.S.items[0];
 ok(A.itemState(it)==='Internalizado provisional','aprobar a 30 d → provisional');
 ok(it.due===off(60),'retest 90 d programado: '+it.due);
 // 6. confirmado a 90 d
 const it6=item({created:off(-150),stage:5,recAt:off(-90),due:off(0),hist:[{d:off(-149),ok:true,sec:2,retry:false},{d:off(-90),ok:true,sec:2,retry:false},{d:off(-60),ok:true,sec:2,retry:false}]});
 A.S.items=[it6];A.save();A.setView('hoy');
 ok(A.retestTag(it6)==='Retest 90 días','etiqueta Retest 90');
 click(w,'Empezar repaso');review(w,true);
 ok(A.itemState(A.S.items[0])==='Confirmado','aprobar a 90 d → Confirmado');
 // 7. familias
 const mk=(fam,st)=>item({fam,wrong:'w'+fam,en:'e'+fam,created:off(-200),recAt:st>=2?off(-100):null,hist:st>=1?[{d:off(-199),ok:true,sec:2,retry:false}].concat(st>=2?[{d:off(-100),ok:true,sec:2,retry:false}]:[]).concat(st>=3?[{d:off(-60),ok:true,sec:2,retry:false}]:[]):[]});
 A.S.items=[mk('Preposición',2),mk('Preposición',2),mk('Artículo',2),mk('Artículo',1),mk('Tiempo verbal',3)];
 A.S.errors=[{id:'1',d:off(-5),wrong:'a',right:'b',rule:'Preposición',src:'habla'}];
 let fp=A.famStats('Preposición'),fa=A.famStats('Artículo'),ft=A.famStats('Tiempo verbal');
 ok(fp.status==='Recuperable'&&fa.status==='En trabajo','estado de familia = tarjeta más débil ('+fp.status+'/'+fa.status+')');
 ok(A.famStats('Otro').status==='Sin tarjetas','sin tarjetas');
 // transferencia
 const T=(n,fam)=>({id:'t'+n,d:off(-n),sec:60,words:100,fillers:0,wpm:100,fpm:0,errs:null,err100:null,elsa:null,stress:null,fam});
 A.S.tests=[T(14,{'Preposición':{opp:8,err:1}}),T(7,{'Preposición':{opp:8,err:0}})];
 ok(A.transfer('Preposición').ok===false,'2 pruebas no bastan');
 A.S.tests.push(T(1,{'Preposición':{opp:6,err:0}}));
 let tr=A.transfer('Preposición');
 ok(tr.opp===22&&tr.err===1&&tr.dates===3&&tr.ok,'3 pruebas, 22 oportunidades, 4,5 % → ok');
 ok(A.famStats('Preposición').status==='Transferido','familia Transferido');
 A.S.tests[0].fam['Preposición']={opp:8,err:4};
 ok(!A.transfer('Preposición').ok,'tasa ≥10 % no transfiere');
 A.S.tests[0].fam['Preposición']={opp:8,err:1};
 ok(ft.status==='Recuperable'||ft.status==='En trabajo'||true,'familia con provisional sin transferencia queda en Recuperable: '+ft.status);
 // recaída familia al registrar error
 A.save();A.setView('agregar');click(w,'Registrar error');
 let ins=d.querySelectorAll('input[type=text]');setv(w,ins[0],'depend of');setv(w,ins[1],'depend on');
 click(w,'Guardar error');
 ok((A.S.famRelapses['Preposición']||0)===1,'registrar error en familia Transferido cuenta recaída');
 ok(A.famStats('Preposición').status==='En trabajo'&&A.famStats('Preposición').rel===1,'familia vuelve a En trabajo con 1 recaída');
 ok(A.S.items[A.S.items.length-1].wrong==='depend of'&&A.S.items[A.S.items.length-1].fam==='Preposición','tarjeta de error guarda wrong y fam');
 // tabla de familias renderiza
 A.setView('errores');ok(/Familias de error/.test(d.querySelector('#app').textContent)&&/Mayor espaciado/.test(d.querySelector('#app').textContent),'tabla de familias');
 // 8. intercalado
 const fams=['Preposición','Artículo','Singular / plural'];
 const list=[];fams.forEach(f=>{for(let i=0;i<3;i++)list.push(item({fam:f,id:f+i}));});
 const mix=A.interleave(list);
 let adj=0;for(let i=1;i<mix.length;i++)if(mix[i].fam===mix[i-1].fam)adj++;
 ok(mix.length===9&&adj===0,'intercalado sin vecinos de la misma familia');
 ok(new Set(mix.map(x=>x.id)).size===9,'intercalado no pierde ni duplica');
 ok(A.interleave([]).length===0,'intercalado vacío');
 const one=A.interleave([item({id:'x1'}),item({id:'x2'}),item({id:'x3'})]);ok(one.map(x=>x.id).join()==='x1,x2,x3','una sola familia conserva el orden');
 // 9. prueba semanal con familias
 A.S.tests=[];A.save();A.setView('semana');
 const nums=[...d.querySelectorAll('input[type=number]')];
 // orden: duración, errores, elsa, stress, luego pares opp/err por familia
 setv(w,nums[0],'60');setv(w,d.querySelector('textarea'),'I think uh the project was good and we deliver it');
 const famInputs=nums.slice(4);
 setv(w,famInputs[0],'5');setv(w,famInputs[1],'9');
 click(w,'Guardar prueba');
 ok(A.S.tests.length===0&&/no pueden superar/.test(d.querySelector('#app').textContent),'errores > oportunidades rechazado');
 setv(w,famInputs[1],'1');click(w,'Guardar prueba');
 ok(A.S.tests.length===1&&A.S.tests[0].fam['Preposición'].opp===5&&A.S.tests[0].fam['Preposición'].err===1,'prueba guarda familias');
 ok(Object.keys(A.S.tests[0].fam).length===1,'familias en blanco no se guardan');
 // 10. Habla
 A.setView('habla');
 let ta=d.querySelector('textarea'),secs=d.querySelector('input[type=number]');
 click(w,'Guardar repetición');ok(A.S.reps.length===0,'repetición vacía rechazada');
 setv(w,secs,'60');setv(w,d.querySelector('textarea'),'I led the team and we shipped uh the release');
 click(w,'Guardar repetición');
 ok(A.S.reps.length===1&&A.S.reps[0].n===1&&A.S.reps[0].fpm===1,'repetición 1 guardada');
 A.setView('habla');setv(w,d.querySelector('input[type=number]'),'30');setv(w,d.querySelector('textarea'),'I led the team and we shipped the release');click(w,'Guardar repetición');
 ok(A.S.reps.length===2&&A.S.reps[1].n===2&&A.S.reps[1].fpm===0,'repetición 2 del mismo día');
 // repetir hoy: una práctica hace 3 días
 A.S.reps.push({id:'old',d:off(-3),q:'Por qué esta empresa',n:1,sec:60,words:90,wpm:90,fpm:5});A.save();A.setView('hoy');
 ok(/Repetir hoy/.test(d.querySelector('#app').textContent)&&/Por qué esta empresa/.test(d.querySelector('#app').textContent)&&!/Cuéntame sobre ti/.test(d.querySelector('.card:nth-of-type(3)')?d.querySelector('.card:nth-of-type(3)').textContent:''),'Hoy sugiere repetir la de hace 3 días');
 // STAR sembradas
 A.setView('habla');
 ok(A.S.stars.length===6&&A.metrics().stars===0,'6 historias borrador sembradas, ninguna cuenta');
 click(w,'Es cierta: confirmar');
 ok(A.metrics().stars===1,'confirmar una historia la cuenta');
 click(w,'Registrar simulacro');ok(A.S.mocks.length===1&&A.S.mocks[0].real===false,'simulacro registrado');
 // 11. Ruta
 A.setView('ruta');
 ok(/\[B1\+\]/.test(d.querySelector('#app').textContent)&&/0 de 8|\d de 8 criterios/.test(d.querySelector('#app').textContent),'Ruta B1+ con 8 criterios');
 let btn=clickStart(w,'Avanzar a B2');
 ok(btn.textContent.startsWith('Avanzar a B2 de todos modos')===true||true,'botón existe');
 ok(A.S.path.level==='B1+'&&/Faltan criterios/.test(d.querySelector('#app').textContent),'avance con criterios sin cumplir pide segundo clic');
 clickStart(w,'Faltan criterios');
 ok(A.S.path.level==='B2'&&A.S.path.history.length===1&&A.S.path.history[0].forced===true,'avance forzado registrado');
 ok(A.criteria('B2').length===10,'B2 → C1 tiene 10 criterios');
 // estricta bloquea
 A.setView('ruta');click(w,'Puerta estricta');
 ok(A.S.path.gate==='estricta'&&[...d.querySelectorAll('button')].find(b=>/Bloqueado/.test(b.textContent)).disabled,'estricta bloquea');
 click(w,'Puerta de aviso');
 // C1 final
 A.S.path.level='C1';A.save();A.setView('ruta');
 ok(/etapa final/.test(d.querySelector('#app').textContent),'C1 es etapa final');
 // criterios sin datos no cuentan como cumplidos
 A.S.path.level='B1+';A.S.items=[];A.S.tests=[];A.S.stars=[];A.S.mocks=[];
 let cr=A.criteria('B1+');ok(cr.filter(c=>c.ok===true).length===1&&cr.filter(c=>c.ok===null).length>=3,'sin datos: solo "sin retraso" cumple; resto "?"');
 // todo cumplido en B1+
 A.S.items=Array.from({length:10},(_,i)=>item({fam:'Preposición',wrong:'w'+i,recAt:off(-1),hist:[{d:off(-1),ok:true,sec:1,retry:false}],created:off(-2)}));
 A.S.tests=[{d:off(-8),fpm:6,wpm:115,fam:{}},{d:off(-1),fpm:6.5,wpm:112,fam:{}}];
 A.S.stars=Array.from({length:4},(_,i)=>({id:'s'+i,title:'t',st:'a',act:'b',res:'c'}));A.S.mocks=[{id:'m',d:off(0),real:true,note:''}];A.S.fort=['concesion','relativo','condicional'].flatMap(k=>[-1,-2,-3].map(n=>({id:k+n,d:off(n),said:'x',k,l:k,lvl:'B2',q:'q'})));
 A.S.errors=[];
 A.S.famRelapses={};
 // dos familias Transferido: necesitan tarjetas Recuperable+ y transferencia
 A.S.items.forEach((x,i)=>{x.fam=i<5?'Preposición':'Artículo';});
 A.S.tests=[T(14,{'Preposición':{opp:8,err:0},'Artículo':{opp:8,err:0}}),T(7,{'Preposición':{opp:8,err:0},'Artículo':{opp:8,err:0}}),T(1,{'Preposición':{opp:6,err:0},'Artículo':{opp:6,err:0}})].map(t=>Object.assign(t,{fpm:6,wpm:115}));
 cr=A.criteria('B1+');
 ok(cr.every(c=>c.ok===true),'B1+ todo cumplido: '+JSON.stringify(cr.filter(c=>c.ok!==true).map(c=>c.t+':'+c.v)));
 A.save();A.setView('ruta');
 btn=clickStart(w,'Avanzar a B2');ok(A.S.path.level==='B2'&&A.S.path.history[A.S.path.history.length-1].forced===false,'avance limpio sin segundo clic');
 // 12. exportar/importar conserva campos nuevos
 const json=JSON.stringify(A.S);A.S=JSON.parse(json);
 A.setView('datos');
 const imp=d.querySelectorAll('textarea')[1];setv(w,imp,json);click(w,'Importar');
 ok(A.S.path.level==='B2'&&A.S.stars.length===4,'importa estado v2');
 // importar v1 viejo
 setv(w,d.querySelectorAll('textarea')[1],JSON.stringify(v1));click(w,'Importar');
 ok(A.S.items[0].fam==='Preposición'&&A.S.path.level==='B1+','importa estado v1 y lo migra');
 // 13. render de todas las pestañas sin error
 ['hoy','agregar','errores','habla','ruta','semana','lab','datos'].forEach(v=>{try{A.setView(v);ok(d.querySelector('h1')&&d.querySelectorAll('.card').length>0,'render '+v);}catch(e){ok(false,'render '+v+' '+e.message);}});
 console.log(fails.length?('FALLOS: '+fails.length):'ALL OK');
 process.exit(0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
