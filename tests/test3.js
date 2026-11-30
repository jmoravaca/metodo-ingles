const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
async function boot(){const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};}});await new Promise(r=>setTimeout(r,150));try{dom.window.__app.setView('hoy');}catch(e){}return dom;}
const ymd=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const off=n=>{const t=new Date();t.setDate(t.getDate()+n);return ymd(t);};
function click(w,text){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===text);if(!b)throw new Error('no button '+text);b.click();}
function item(o){return Object.assign({id:'i'+Math.random().toString(36).slice(2),type:'error',fam:'Preposición',wrong:'near of',lab:false,cond:null,es:'Corrige: near of',en:'near',ex:'',variants:null,created:off(-1),stage:0,due:off(0),hist:[],recAt:null,relapses:0},o);}
(async()=>{
 let dom=await boot();let w=dom.window,d=w.document,A=w.__app;
 const MON=new Date().getDay()===1?1:0;
 if(MON){A.S.tests=[{id:'tm',d:off(0),sec:60,words:50,fillers:0,wpm:50,fpm:0,fam:{}}];A.save();A.setView('hoy');}
 const X=(n,m)=>new RegExp('Tu día: '+(n+MON)+' de '+(m+MON)+' pasos');
 // vacío
 ok(X(2,5).test(d.querySelector('#app').textContent),'vacío: sin pendientes el repaso cuenta como hecho');
 ok(/Hoy no hay tarjetas pendientes/.test(d.querySelector('#app').textContent),'texto sin pendientes');
 ok(/Pregunta de hoy: «Cuéntame sobre ti/.test(d.querySelector('#app').textContent),'primera pregunta del banco');
 ok(/Ahora toca/.test(d.querySelector('#app').textContent),'marca el siguiente paso');
 ok(!/Foco de esta semana/.test(d.querySelector('#app').textContent),'sin errores no hay foco');
 // con tarjetas pendientes y errores
 A.S.items=[item({fam:'Preposición'}),item({fam:'Preposición',wrong:'x',en:'y'}),item({fam:'Artículo',wrong:'a',en:'b'})];
 A.S.errors=[{id:'1',d:off(0),wrong:'a',right:'b',rule:'Preposición',src:'x'},{id:'2',d:off(0),wrong:'a',right:'b',rule:'Preposición',src:'x'},{id:'3',d:off(0),wrong:'a',right:'b',rule:'Artículo',src:'x'}];
 A.save();A.setView('hoy');
 ok(X(1,5).test(d.querySelector('#app').textContent)&&/Tienes 3 tarjetas/.test(d.querySelector('#app').textContent),'3 pendientes, 0 de 4');
 ok(/Foco de esta semanaPreposición/.test(d.querySelector('#app').textContent)&&/depend ON/.test(d.querySelector('#app').textContent),'foco = familia con más errores');
 ok(d.querySelector('button.primary')&&d.querySelector('button.primary').textContent==='Empezar repaso','el botón principal es el siguiente paso');
 // el botón Ir a Habla preselecciona la pregunta
 click(w,'Ir a Hablar');ok(d.querySelectorAll('select')[1].value.indexOf('Cuéntame sobre ti')===0,'Habla abre con la pregunta del día');
 // 3 repeticiones de hoy → paso hecho; la pregunta no cambia a media sesión
 for(let i=0;i<3;i++){
   const sec=d.querySelector('input[type=number]');sec.value='60';sec.dispatchEvent(new w.Event('input',{bubbles:true}));
   const ta=d.querySelector('textarea');ta.value='I led the team and shipped the release';ta.dispatchEvent(new w.Event('input',{bubbles:true}));
   click(w,'Guardar repetición');A.setView('habla');
   ok(A.targetQuestion().indexOf('Cuéntame sobre ti')===0,'pregunta estable tras repetición '+(i+1));
 }
 A.setView('hoy');
 ok(/3 de 3 hechas/.test(d.querySelector('#app').textContent),'progreso 3 de 3 hechas');
 // sesión de repaso completa → paso 1 hecho
 click(w,'Empezar repaso');
 for(let i=0;i<3;i++){click(w,'Ya lo intenté: ver respuesta');click(w,'Acierto');}
 click(w,'Volver');
 ok(X(3,5).test(d.querySelector('#app').textContent),'repaso y habla hechos → 2 de 3');
 // tarjetas nuevas
 for(let i=0;i<5;i++)A.S.items.push(item({created:off(0),due:off(1),id:'n'+i}));A.save();A.setView('hoy');
 ok(/5 de 5 añadidas hoy/.test(d.querySelector('#app').textContent)&&X(3,5).test(d.querySelector('#app').textContent),'5 tarjetas nuevas → 3 de 4');
 // nivel 60: manuales
 click(w,'60 min');ok(/Escucha activa/.test(d.querySelector('#app').textContent)&&/Grabar, corregir y regrabar/.test(d.querySelector('#app').textContent),'nivel 60 añade pasos');
 const before=/Tu día: (\d+) de (\d+)/.exec(d.querySelector('#app').textContent);
 d.querySelectorAll('input[type=checkbox]')[0].click();
 const after=/Tu día: (\d+) de (\d+)/.exec(d.querySelector('#app').textContent);
 ok(+after[1]===+before[1]+1,'checkbox manual suma un paso');
 // nivel 15
 click(w,'15 min');ok(new RegExp('de '+(2+MON)+' pasos').test(d.querySelector('#app').textContent),'nivel 15 tiene 2 pasos');
 // pregunta rota: mañana toca otra
 A.S.reps=A.S.reps.map(r=>Object.assign(r,{d:off(-3)}));A.save();A.setView('hoy');
 ok(/Pregunta de hoy: «Cuéntame sobre ti/.test(d.querySelector('#app').textContent),'a los 3 días repite la misma (toca repetir)');
 A.S.reps=A.S.reps.map(r=>Object.assign(r,{d:off(-10)}));A.save();A.setView('hoy');
 ok(!/Pregunta de hoy: «Cuéntame sobre ti/.test(d.querySelector('#app').textContent),'pasados 7 días rota a la menos practicada');
 // todas las pestañas
 ['hoy','agregar','errores','habla','ruta','semana','lab','datos'].forEach(v=>{try{A.setView(v);ok(d.querySelectorAll('.card').length>0,'render '+v);}catch(e){ok(false,'render '+v+' '+e.message);}});
 console.log(fails.length?('FALLOS '+fails.length):'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e);process.exit(1);});
