const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
async function boot(dow){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
  w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};{const RD=w.Date;w.Date=class extends RD{getDay(){return 3;}};}
  const D=w.Date;w.Date=class extends D{getDay(){return dow;}};
}});await new Promise(r=>setTimeout(r,150));try{dom.window.__app.setView('hoy');}catch(e){}return dom;}
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const off=n=>{const t=new Date();t.setDate(t.getDate()+n);return ymd(t);};
function btns(d){return [...d.querySelectorAll('button')].map(b=>b.textContent.trim());}
function click(w,text){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===text);if(!b)throw new Error('no button '+text);b.click();}
function item(o){return Object.assign({id:'i'+Math.random().toString(36).slice(2),type:'error',fam:'Preposición',wrong:'near of',lab:false,cond:null,es:'Corrige: near of',en:'near',ex:'',variants:null,created:off(-1),stage:0,due:off(0),hist:[],recAt:null,relapses:0},o);}
const app=d=>d.querySelector('#app').textContent;
(async()=>{
 // lunes
 let dom=await boot(1),w=dom.window,d=w.document,A=w.__app;
 ok(/Ahora toca · 10 minPrueba semanal/.test(app(d)),'lunes: el primer paso es la prueba semanal');
 ok(/Graba estas 3 preguntas fijas, 90 s cada una, sin preparar: 1\) Tell me about yourself/.test(app(d)),'lunes: el paso trae las 3 preguntas precargadas');
 A.S.tests=[{id:'t',d:off(0),sec:60,words:50,fillers:0,wpm:50,fpm:0,fam:{}}];A.save();A.setView('hoy');
 ok(!/Ahora toca · 10 minPrueba semanal/.test(app(d)),'prueba de hoy hecha: ya no es el siguiente');
 // miércoles
 dom=await boot(3);w=dom.window;d=w.document;A=w.__app;
 ok(!/Prueba semanal/.test([...d.querySelectorAll('.step')].map(x=>x.textContent).join(' ')),'miércoles: no hay paso de prueba semanal');
 // navegación
 const main=[...d.querySelectorAll('aside button')].map(b=>b.textContent);
 ok(main.join()==='Tu día,Repaso,Hablar,Añadir,Progreso','navegación principal: '+main.join());
 click(w,'Progreso');
 const sub=[...d.querySelectorAll('.subnav button')].map(b=>b.textContent);
 ok(sub.join()==='Resumen,Errores,Ruta,Prueba semanal,Laboratorio,Datos','subpestañas de Progreso: '+sub.join());
 ok(/Quién hace qué/.test(app(d))&&/La aplicación \(automático\)/.test(app(d))&&/Claude \(cuando se lo pides\)/.test(app(d)),'Resumen explica quién hace qué');
 ok(/Cómo sube una tarjeta de error/.test(app(d))&&/Lo recuerdas/.test(app(d))&&/Casi tuyo/.test(app(d)),'Resumen explica los peldaños');
 ok(/Aquí no haces nada obligatorio/.test(app(d)),'Progreso aclara que es solo lectura');
 ['Errores','Ruta','Prueba semanal','Laboratorio','Datos','Resumen'].forEach(x=>{click(w,x);ok(d.querySelectorAll('.card').length>0||d.querySelectorAll('.tile').length>0,'subpestaña '+x+' renderiza');});
 // Añadir: 3 modos
 click(w,'Añadir');ok(['Tarjeta rápida','Registrar error','Lote del laboratorio'].every(x=>btns(d).includes(x)),'Añadir tiene 3 modos');
 // Errores ya no tiene el formulario
 A.setView('errores');ok(!btns(d).includes('Guardar error')&&btns(d).includes('Registrar un error'),'Errores solo muestra tabla y enlace al formulario');
 click(w,'Registrar un error');ok(btns(d).includes('Guardar error'),'el enlace abre el formulario en Añadir');
 // sin jerga en ninguna vista con datos
 A.S.items=[item({fam:'Preposición',created:off(-200),recAt:off(-100),hist:[{d:off(-199),ok:true,sec:2,retry:false},{d:off(-100),ok:true,sec:2,retry:false}]}),item({fam:'Artículo'}),item({fam:'Tiempo verbal',created:off(-50),hist:[{d:off(-49),ok:true,sec:2,retry:false}]})];
 A.S.errors=[{id:'1',d:off(0),wrong:'a',right:'b',rule:'Preposición',src:'x'},{id:'2',d:off(0),wrong:'a',right:'b',rule:'Artículo',src:'x'}];
 A.save();
 const bad=/\b(Recuperable|Transferido|Internalizado provisional|Confirmado|En trabajo|En repaso|Visto)\b/;
 ['hoy','agregar','habla','resumen','errores','ruta','semana','lab','datos'].forEach(v=>{A.setView(v);ok(!bad.test(app(d)),'sin jerga interna en '+v+(bad.test(app(d))?' → '+app(d).match(bad)[0]:''));});
 A.setView('hoy');click(w,'Empezar repaso');ok(!bad.test(app(d))&&/Aprendiendo|Nuevo|Lo recuerdas/.test(app(d)),'sin jerga en la tarjeta de repaso');
 // jerarquía visual: un solo botón principal en Hoy
 A.setView('hoy');ok(d.querySelectorAll('.hero button.primary').length===1,'Hoy: un único botón principal en la tarjeta destacada');
 // día completo
 A.S.items=[];A.S.reps=[{id:'r',d:off(0),q:A.targetQuestion(),n:1,sec:60,words:50,wpm:50,fpm:0},{id:'r2',d:off(0),q:A.targetQuestion(),n:2,sec:60,words:50,wpm:50,fpm:0},{id:'r3',d:off(0),q:A.targetQuestion(),n:3,sec:60,words:50,wpm:50,fpm:0}];
 for(let i=0;i<5;i++)A.S.items.push(item({created:off(0),due:off(1),id:'c'+i}));
 A.S.days[off(0)]={done:{shadow:true,close:true},sleep:'',felt:''};A.save();A.setView('hoy');
 ok(/Día completo/.test(app(d))&&/Mañana tienes 5 tarjetas/.test(app(d)),'día completo y aviso de mañana');
 console.log(fails.length?('FALLOS '+fails.length):'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
