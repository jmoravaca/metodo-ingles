const {JSDOM}=require('jsdom');const html=require('fs').readFileSync('/tmp/index_test.html','utf8');let F=[];function ok(c,m){if(!c){F.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
(async()=>{const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};}});
const w=dom.window;await new Promise(r=>setTimeout(r,200));const T=()=>w.document.querySelector('#app').textContent;
const click=t=>{const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);if(!b)throw new Error('no '+t+': '+T().slice(0,200));b.click();};
const U=w.__app.UNITS;
U.forEach(u=>{ok(Array.isArray(u.eq)&&u.eq.length>=2,u.id+' tiene equivalencias');u.eq.forEach((x,i)=>{ok(!!x.t&&!!x.es,u.id+' eq'+i+' tiene texto y español');});});
click('Equivalencias en español');ok(/Aquí verás las equivalencias/.test(T()),'vacío antes de ver unidades');click('Volver a Tu día');
click('Empezar');click('Siguiente: Equivalencia en español');ok(/🇪🇸/.test(T())&&/Parte 2 de 5/.test(T()),'parte 2 de 5 con 🇪🇸');
for(const b of ['Siguiente: Truco','Siguiente: Lo que no dicen los cursos','Siguiente: Trampa del hispanohablante','Entendido'])click(b);
click('Salir (se guarda lo hecho)');click('Equivalencias en español');ok(/Present perfect/.test(T())&&/pretérito perfecto compuesto/.test(T()),'glosario muestra u1');
ok(!/Formas débiles/.test(T()),'no muestra unidades no vistas');click('Volver a Tu día');ok(/Día 1 de 7/.test(T()),'vuelve');
console.log(F.length?'FAILS '+F.length:'ALL OK');})().catch(e=>console.log('ERR',e.message));
