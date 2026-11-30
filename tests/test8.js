const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('/tmp/index_test.html','utf8');
const fails=[];function ok(c,m){if(!c){fails.push(m);console.log('FAIL',m);}else console.log('ok  ',m);}
const tick=(ms=120)=>new Promise(r=>setTimeout(r,ms));
async function boot(cfg){
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',pretendToBeVisual:true,beforeParse(w){
    w.crypto={getRandomValues:a=>require('crypto').webcrypto.getRandomValues(a)};
    const st=w.setTimeout.bind(w);w.setTimeout=(f,ms,...a)=>st(f,ms===5000?30:ms,...a);
    w.claude={use:async()=>null};
    w.__stopped=0;w.__revoked=0;
    if(cfg.gum){
      Object.defineProperty(w.navigator,'mediaDevices',{value:{getUserMedia:cfg.gum(w)},configurable:true});
      w.MediaRecorder=class{constructor(s){this.state='inactive';this.mimeType='audio/webm';}start(){this.state='recording';}stop(){this.state='inactive';if(cfg.size)this.ondataavailable({data:new w.Blob([new Uint8Array(cfg.size)])});this.onstop();}};
      w.URL.createObjectURL=()=>'blob:x';w.URL.revokeObjectURL=()=>{w.__revoked++;};
    }
  }});
  await tick(200);try{dom.window.__app.setView('hoy');}catch(e){}return dom;
}
function click(w,t){const b=[...w.document.querySelectorAll('button')].find(x=>x.textContent.trim()===t);if(!b)throw new Error('no button '+t);b.click();}
(async()=>{
 let dom=await boot({}),w=dom.window,A=w.__app,d=w.document;A.setView('habla');
 const txt=()=>d.querySelector('#app').textContent;
 ok(/Prueba de grabación/.test(txt()),'tarjeta de diagnóstico visible');
 click(w,'Probar grabación');await tick();
 ok(/no ofrece grabación de audio/.test(txt()),'sin API: mensaje claro');
 for(const [name,re] of [['NotAllowedError',/bloqueado/],['SecurityError',/bloqueado/],['NotFoundError',/ningún micrófono/],['Weird',/No se pudo grabar \(Weird\)/]]){
  dom=await boot({gum:w=>()=>Promise.reject({name}),size:0});w=dom.window;A=w.__app;d=w.document;A.setView('habla');
  click(w,'Probar grabación');await tick();
  ok(re.test(d.querySelector('#app').textContent),'error '+name);
 }
 // éxito
 let stopped=0;
 dom=await boot({gum:w=>()=>Promise.resolve({getTracks:()=>[{stop:()=>{stopped++;}}]}),size:4096});w=dom.window;A=w.__app;d=w.document;A.setView('habla');
 click(w,'Probar grabación');
 ok([...d.querySelectorAll('button')].find(b=>/Grabando/.test(b.textContent)).disabled,'botón deshabilitado grabando');
 await tick(250);
 ok(/Funciona: se puede grabar aquí/.test(d.querySelector('#app').textContent)&&d.querySelector('audio')&&/4 KB/.test(d.querySelector('#app').textContent),'éxito: audio y tamaño');
 ok(/no se pudo medir el volumen/.test(d.querySelector('#app').textContent),'sin AudioContext: lo dice');
 ok(stopped===1,'se sueltan las pistas del micrófono');
 click(w,'Probar grabación');await tick(250);ok(w.__revoked===1,'revoca la URL anterior');
 // sin audio
 dom=await boot({gum:w=>()=>Promise.resolve({getTracks:()=>[]}),size:0});w=dom.window;A=w.__app;d=w.document;A.setView('habla');
 click(w,'Probar grabación');await tick(250);ok(/no llegó audio/.test(d.querySelector('#app').textContent)&&!d.querySelector('audio'),'blob vacío tratado como fallo');
 // dictado activo
 A.hab.rec='listening';A.setView('habla');click(w,'Probar grabación');await tick();
 ok(/Termina primero el dictado/.test(d.querySelector('#app').textContent),'bloquea si hay dictado');
 console.log(fails.length?'FAILS: '+fails.length:'ALL OK');process.exit(0);
})().catch(e=>{console.log('ERR',e.stack);process.exit(1);});
