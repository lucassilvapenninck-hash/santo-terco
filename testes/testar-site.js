// Bateria de testes do site Santo Terço. Uso: PW=<caminho do playwright> node testar-site.js <url>
const {chromium,devices}=require(process.env.PW);
const URL=process.argv[2]||'http://localhost:8765/';
let ok=0,fail=0;const t=(c,m)=>{if(c){ok++}else{fail++;console.log('FALHOU:',m)}};
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome'});
async function page(opts){const ctx=await b.newContext(opts);const p=await ctx.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g/.test(m.text()))p.errs.push(m.text())});await p.goto(URL);await p.waitForTimeout(600);return p}
const nx=p=>p.evaluate(()=>document.getElementById('bNext').click());
const st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('terco.prog')||'null'));

// 1. larguras, sem erros e sem rolagem lateral
for(const [w,h] of [[1440,900],[1024,768],[768,1024],[390,844],[360,740]]){
 const p=await page({viewport:{width:w,height:h}});
 const sw=await p.evaluate(()=>document.documentElement.scrollWidth);t(sw<=w,`rolagem lateral em ${w}px (${sw})`);
 t(p.errs.length===0,`erros em ${w}px: ${p.errs}`);
 const anchors=await p.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].every(a=>a.getAttribute('href')==='#'||document.querySelector(a.getAttribute('href'))));t(anchors,'link de navegação sem destino');
 const small=await p.evaluate(()=>[...document.querySelectorAll('button,select,input[type=text],.nav a')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<36).map(e=>e.id||e.textContent.trim()).slice(0,5));t(small.length===0,`alvos de toque pequenos em ${w}px: ${small}`);
 await p.context().close();
}
// 2. terço completo
{const p=await page({viewport:{width:1280,height:860}});
 t(await p.evaluate(()=>document.getElementById('bPrev').disabled),'voltar deveria estar desativado no início');
 t((await p.textContent('#ptitle')).includes('Sinal da Cruz'),'primeira oração não é o Sinal da Cruz');
 let n=0;while(!(await p.evaluate(()=>document.getElementById('doneV').classList.contains('on')))&&n<200){await nx(p);n++}
 t(n===83,`terço completo deveria ter 83 passos, teve ${n}`);
 const hist=await p.evaluate(()=>JSON.parse(localStorage.getItem('terco.hist')));t(hist.length===1,'histórico não registrou o terço');
 const stats=await p.evaluate(()=>JSON.parse(localStorage.getItem('terco.stats')));t(stats.am===53&&stats.pn===6&&stats.gl===6&&stats.cr===1,`contagem errada ${JSON.stringify(stats)}`);
 t((await p.textContent('#stats')).includes('53'),'diário não mostra 53 Ave-Marias');
 t((await st(p)).i===0,'progresso não recomeçou');
 t(p.errs.length===0,'erros no terço completo: '+p.errs);
 // 3. persistência e retomada
 await p.click('#bAgain');for(let i=0;i<12;i++)await nx(p);
 await p.reload();await p.waitForTimeout(500);t((await st(p)).i===12,'não retomou do passo 12');
 t((await p.textContent('#resume')).includes('Retomado'),'aviso de retomada ausente');
 t((await p.textContent('#ptitle')).length>2,'título vazio após retomar');
 await p.click('#bPrev');t((await st(p)).i===11,'voltar não funcionou');
 // contagem não duplica ao voltar e avançar
 const before=(await p.evaluate(()=>JSON.parse(localStorage.getItem('terco.stats')))).am;await nx(p);await p.click('#bPrev');await nx(p);
 t((await p.evaluate(()=>JSON.parse(localStorage.getItem('terco.stats')))).am===before,'contagem duplicou ao voltar e avançar');
 // 4. ladainha e oferecimento
 await p.click('#bRestart');await p.uncheck('#oLad');await p.uncheck('#oOfer');
 let m=0;while(!(await p.evaluate(()=>document.getElementById('doneV').classList.contains('on')))&&m<200){await nx(p);m++}
 t(m===81,`sem ladainha e oferecimento deveria ter 81 passos, teve ${m}`);
 await p.click('#bAgain');await p.check('#oLad');await p.check('#oOfer');
 // 5. mistério: anúncio e meditação
 await p.click('#bRestart');for(let i=0;i<8;i++)await nx(p);
 t((await p.textContent('#med')).includes('contemplamos'),'anúncio do mistério ausente');
 t((await p.textContent('#med')).includes('Fruto do mistério'),'fruto do mistério ausente');
 await p.waitForTimeout(200);t(await p.evaluate(()=>document.getElementById('veil').classList.contains('on')),'transição do mistério não apareceu');
 // 6. clicar numa conta
 await p.evaluate(()=>document.querySelector('[data-b="d2s4"]').dispatchEvent(new MouseEvent('click',{bubbles:true})));
 const s2=await p.evaluate(()=>({t:document.getElementById('pcount').textContent,w:document.getElementById('where').textContent}));
 t(s2.t.startsWith('5 de 10')&&s2.w.startsWith('Terceiro'),'clique na conta não levou à 5ª Ave-Maria do 3º mistério: '+JSON.stringify(s2));
 // 7. teclado
 const i0=(await st(p)).i;await p.keyboard.press('ArrowRight');t((await st(p)).i===i0+1,'seta direita não avançou');await p.keyboard.press('ArrowLeft');t((await st(p)).i===i0,'seta esquerda não voltou');
 // 8. pausa
 await p.click('#bPause');t(await p.evaluate(()=>document.getElementById('pauseV').classList.contains('on')),'pausa não abriu');await p.click('#bCont');t(!(await p.evaluate(()=>document.getElementById('pauseV').classList.contains('on'))),'continuar não fechou a pausa');
 // 9. modos
 await p.click('#bNoite');t(await p.evaluate(()=>document.documentElement.classList.contains('noite')),'modo noturno não ligou');
 await p.reload();await p.waitForTimeout(400);t(await p.evaluate(()=>document.documentElement.classList.contains('noite')),'modo noturno não foi lembrado');await p.click('#bNoite');
 await p.click('#bFoco');t(await p.evaluate(()=>getComputedStyle(document.querySelector('.top')).display==='none'),'tela limpa não escondeu o cabeçalho');
 await p.keyboard.press('Escape');t(await p.evaluate(()=>!document.documentElement.classList.contains('foco')),'Esc não saiu da tela limpa');
 const fs0=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--fs'));await p.click('#fsP');const fs1=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--fs'));t(fs0!==fs1,'aumentar letra não mudou');await p.click('#fsM');
 // 10. som
 await p.click('#bSom');t(await p.isVisible('#sound'),'painel de som não abriu');await p.check('#sMus');await p.check('#sAmb');await p.waitForTimeout(500);
 t(await p.evaluate(()=>document.getElementById('bSom').getAttribute('aria-pressed'))==='true','som não ligou');await p.uncheck('#sMus');await p.uncheck('#sAmb');
 // 11. calendário
 await p.evaluate(()=>document.querySelector('#sets button[data-set="lum"]').click());t((await st(p)).set==='lum','escolher Luminosos não funcionou');t(await p.inputValue('#selSet')==='lum','seletor não mostra Luminosos');
 t(await p.locator('#week .day').count()===7,'calendário não tem 7 dias');t(await p.locator('#week .today').count()===1,'hoje não destacado');
 // 12. intenções
 await p.fill('#iTxt','Pela saúde da família <b>teste</b>');await p.click('#iForm button[type=submit]');
 t(await p.locator('#iList li[data-id]').count()===1,'intenção não foi acrescentada');t((await p.innerHTML('#iList')).includes('&lt;b&gt;'),'texto da intenção não foi escapado');
 await p.click('#chips .chip >> nth=0');t(await p.locator('#iList li[data-id]').count()===2,'sugestão não virou intenção');
 await p.click('#bRestart');await nx(p);t((await p.textContent('#ptext')).includes('Neste terço, ofereço'),'intenções não aparecem no oferecimento');
 await p.click('#iList li[data-id] >> nth=0 >> button[data-a=ok]');t(await p.locator('#iList li.ok').count()===1,'graça alcançada não marcou');
 await p.click('#iList li[data-id] >> nth=1 >> button[data-a=del]');t(await p.locator('#iList li[data-id]').count()===1,'remover não funcionou');
 await p.click('#toastB');t(await p.locator('#iList li[data-id]').count()===2,'desfazer não restaurou');
 // 13. orações
 t(await p.locator('#prayers details').count()===13,'lista de orações incompleta');t((await p.textContent('#prayers')).includes('Conforto dos migrantes'),'ladainha sem invocações de 2020');
 // 14. apagar histórico em dois toques
 await p.click('#bClear');t((await p.evaluate(()=>JSON.parse(localStorage.getItem('terco.hist')))).length>0,'apagou com um só toque');await p.click('#bClear');
 t((await p.evaluate(()=>JSON.parse(localStorage.getItem('terco.hist')))).length===0,'não apagou no segundo toque');await p.click('#toastB');
 t((await p.evaluate(()=>JSON.parse(localStorage.getItem('terco.hist')))).length>0,'desfazer não restaurou o histórico');
 t(p.errs.length===0,'erros nas funções: '+p.errs);
 await p.context().close();}
// 15. celular: deslizar e toque
{const p=await page({...devices['iPhone 13'],hasTouch:true});
 const box=await p.locator('#panel').boundingBox();
 await p.evaluate(()=>{const el=document.getElementById('panel');const mk=(type,x)=>{const tch=new Touch({identifier:1,target:el,clientX:x,clientY:300});el.dispatchEvent(new TouchEvent(type,{touches:type==='touchend'?[]:[tch],changedTouches:[tch],bubbles:true}))};mk('touchstart',300);mk('touchend',100)});
 t((await st(p)).i===1,'deslizar no celular não avançou');
 await p.tap('#bNext');t((await st(p)).i===2,'toque no botão não avançou');
 const sw=await p.evaluate(()=>document.documentElement.scrollWidth);t(sw<=390,'rolagem lateral no iPhone');
 t(p.errs.length===0,'erros no celular: '+p.errs);
 await p.context().close();}
// 16. movimento reduzido
{const p=await page({viewport:{width:1280,height:860},reducedMotion:'reduce'});for(let i=0;i<9;i++)await nx(p);t(!(await p.evaluate(()=>document.getElementById('veil').classList.contains('on'))),'transição apareceu com movimento reduzido');t(p.errs.length===0,'erros com movimento reduzido');await p.context().close();}
await b.close();console.log(`${ok} verificações passaram, ${fail} falharam`);process.exit(fail?1:0)})();
