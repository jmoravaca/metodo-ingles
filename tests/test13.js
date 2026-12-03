const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');let f=0;function ok(c,m){if(!c){f++;console.log('FAIL',m);}else console.log('ok  ',m);}
(async()=>{const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};}});
const w=dom.window;await new Promise(r=>setTimeout(r,200));
const T=()=>w.document.querySelector('#app').textContent;const click=t=>{const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);if(!b)throw new Error('no '+t+' :: '+T().slice(0,300));b.click();};
click('Practicar trucos');ok(/Aún no hay trucos/.test(T()),'sin trucos al inicio');click('Volver a Tu día');
click('Empezar');for(const b of ['Siguiente: Equivalencia en español','Siguiente: Truco','Siguiente: Lo que no dicen los cursos','Siguiente: Trampa del hispanohablante'])click(b);
ok(/(Situación|Si ves)/.test(T())&&/✓/.test(T())&&/✗/.test(T()),'truco estructurado con ✓ y ✗');
click('☆ Marcar para practicar');ok(w.__app.camino().units.u1.flag===true,'unidad marcada');
click('Entendido');click('Salir (se guarda lo hecho)');
click('Practicar trucos');ok(/★ Present perfect/.test(T()),'marcadas primero');
const n=w.__app.camino&&1;click('Mostrar el truco');ok(/✓/.test(T()),'muestra ejemplos');
click('Repasar otra vez');click('Mostrar el truco');click('Lo sabía');
let g=0;while(/Mostrar el truco/.test(T())&&g++<60){click('Mostrar el truco');click('Lo sabía');}
ok(/Listo/.test(T()),'termina la práctica');
click('Volver a Tu día');ok(/Día 1 de 7/.test(T()),'vuelve');
console.log(f?'FAILS '+f:'ALL OK');})().catch(e=>console.log('ERR',e.message));
