const {chromium}=require('playwright');const fs=require('fs');
const map={'react.production':'react/umd/react.production.min.js','react-dom':'react-dom/umd/react-dom.production.min.js','lucide':'lucide-react/dist/umd/lucide-react.min.js','htm.umd':'htm/dist/htm.umd.js','@tailwindcss':'@tailwindcss/browser/dist/index.global.js'};
(async()=>{const b=await chromium.launch();const out=process.argv[2],part=process.argv[3];let p,m;
const mk=async(w,h,scheme='light')=>{const c=await b.newContext({viewport:{width:w,height:h},colorScheme:scheme,ignoreHTTPSErrors:true});const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>/error|warn/.test(m.type())&&console.log(m.text().slice(0,200)));
await p.route(/cdnjs|jsdelivr/,r=>{const k=Object.keys(map).find(k=>r.request().url().includes(k));r.fulfill({contentType:'text/javascript',body:fs.readFileSync('node_modules/'+map[k])})});
// voix simulée
await p.addInitScript(f=>{window.said=[];const v=[{lang:'ja-JP',name:'Kyoko',voiceURI:'k'},{lang:'fr-FR',name:'Amélie',voiceURI:'f'}];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>v,cancel(){},speak(u){said.push(u.lang.slice(0,2)+':'+u.text+'@'+u.rate);u.onstart&&u.onstart();setTimeout(()=>u.onend&&u.onend(),window.slow||20)},addEventListener(){}}});window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}}},+part<6);
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForSelector('main h1');if(+part<6)await p.evaluate(()=>set({focus:false}));await p.waitForTimeout(900);return p};
const over=async(p,n)=>{const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)console.log('OVERFLOW',n,o)};
const nav=(p,t)=>p.click(`nav[aria-label=Onglets] >> text=${t}`);
if(part=='1'){p=await mk(1000,900);await p.screenshot({path:out+'/d1.png',fullPage:true});
// leçon complète
for(const s of['Mots','Dialogue','À toi']){await p.click(`section button:has-text("${s}") >> nth=-1`);await p.waitForTimeout(80);if(s=='Dialogue')await p.screenshot({path:out+'/d2.png'})}
for(let q=0;q<3;q++){for(let i=0;i<3;i++){const f=p.locator('text=/^(Suivant|Terminer)$/');if(await f.count())break;await p.locator('section .grid.gap-3 button.flex-1').nth(i).click();await p.waitForTimeout(40)}await p.locator('button:has-text("Suivant"),button:has-text("Terminer")').first().click();await p.waitForTimeout(40)}
console.log('leçon:',await p.locator('text=Bravo, leçon terminée').count(),await p.evaluate(()=>localStorage['hanaso-v1'].slice(0,400)));
// scènes
await nav(p,'Parler');await p.screenshot({path:out+'/d3.png',fullPage:true});
for(let s=0;s<2;s++){await p.locator('button:has-text("Commencer")').nth(s).click();
 for(let t=0;t<6;t++){const T=await p.evaluate(([s,t])=>{const x=SCENES[s].turns[t];return x.build?{b:x.build.t.map(k=>reading(k.j))}:{o:x.opts.find(o=>o[3])[0].replace(/\[.*?\]/g,'')}},[s,t]);
  if(T.b){for(const k of T.b)await p.locator(`button[aria-label="Ajouter : ${k}"]`).first().click();await p.click('text=Vérifier')}
  else{const n=await p.evaluate(o=>[...document.querySelectorAll('section button .jp')].findIndex(e=>{const c=e.cloneNode(true);c.querySelectorAll('rt').forEach(r=>r.remove());return c.textContent===o}),T.o);await p.evaluate(n=>document.querySelectorAll('section button .jp')[n].closest('button').click(),n)}
  await p.waitForTimeout(60);if(s==0&&t==1)await p.screenshot({path:out+'/d4.png',fullPage:true});await p.locator('button:has-text("Réplique suivante"),button:has-text("Terminer")').click();await p.waitForTimeout(40)}
 console.log('scène',s,await p.locator('text=du premier coup').innerText());await p.click('text=Choisir une autre scène')}
}
// cartes
if(part=='2'){p=await mk(1000,900);
await nav(p,'Écouter');await p.click('button:has-text("Écouter 10")');await p.click('text=Retourner la carte');await p.screenshot({path:out+'/d5.png'});await p.click('button:has-text("À revoir")');
for(let i=0;i<10;i++){await p.click('text=Retourner la carte');await p.click('button:has-text("Acquis")')}
console.log('cartes:',await p.locator('main h1').innerText(),'|',await p.locator('header').first().innerText(),'|',(await p.evaluate(()=>said.slice(-3))).join());
await nav(p,'Lire');await p.click('text=Les jumeaux');await p.waitForTimeout(500);await p.screenshot({path:out+'/k1.png',fullPage:true});await p.click('button:text-is("Hiragana")');await p.waitForTimeout(500);await p.screenshot({path:out+'/k2.png',fullPage:true});
console.log('avant',await p.evaluate(()=>localStorage['hanaso-v1'].length));await p.reload();console.log('après',await p.evaluate(()=>(localStorage['hanaso-v1']||'').slice(0,300)));await p.waitForSelector('main h1');console.log('après rechargement:',await p.locator('header').first().innerText());
}
// mobile
if(part=='3'){m=await mk(360,760,'dark');await m.screenshot({path:out+'/m1.png'});await over(m,'parcours');
for(const s of['Mots','Dialogue','À toi']){await m.click(`section button:has-text("${s}") >> nth=-1`);await m.waitForTimeout(100);await over(m,s)}
await nav(m,'Parler');await m.waitForTimeout(100);await over(m,'parler');await m.locator('button:has-text("Commencer")').first().click();await m.waitForTimeout(150);await over(m,'scene');await m.screenshot({path:out+'/m2.png'});
await nav(m,'Écouter');await m.waitForTimeout(100);await over(m,'cartes');await nav(m,'Lire');await m.waitForTimeout(200);await over(m,'lire');await m.screenshot({path:out+'/m3.png',fullPage:true});
await m.click('text=Les jumeaux');await m.waitForTimeout(100);await over(m,'pairs');await m.click('button:text-is("Kanji")');await m.waitForTimeout(100);for(const x of await m.locator('text=Assembler').all())await m.locator('button:has-text("Assembler")').first().click();await m.waitForTimeout(200);await over(m,'kanji');await m.screenshot({path:out+'/m4.png'});
await m.click('[aria-label=Confort]');await m.click('text=Très grand');await m.click('text=Très aéré');await m.waitForTimeout(100);await over(m,'confort XL');await m.screenshot({path:out+'/m5.png'});
}
if(part=='4')for(const t of['Parcours','Parler','Écouter','Lire']){let q=globalThis.q||(globalThis.q=await mk(1000,760));await nav(q,t);await q.waitForTimeout(250);await q.screenshot({path:out+'/h'+t+'.png'});let z=globalThis.z||(globalThis.z=await mk(380,740));await nav(z,t);await z.waitForTimeout(250);await over(z,'H'+t);await z.screenshot({path:out+'/z'+t+'.png'})}
if(part=='5'){p=await mk(1000,760);await p.click('[aria-label=Confort]');await p.click('text=Calme');for(const t of['Parler','Écouter','Lire','Parcours']){await nav(p,t);await p.waitForTimeout(100);console.log(t,await p.locator('main h1').innerText(),await over(p,t))}}
if(part=='6')for(const [w,h,n] of [[1000,800,'f'],[380,760,'g']]){p=await mk(w,h);const shot=x=>p.screenshot({path:out+'/'+n+x+'.png'});
 await p.click('main button:has-text("Commencer la leçon")');await p.waitForTimeout(150);await shot(1);await over(p,'f1');
 await p.locator('[aria-label="Écouter en français"]').first().click();await p.waitForTimeout(250);console.log('mixte:',await p.evaluate(()=>said.splice(0).join(' | ')));
 await p.click('text="Suivant"');await p.evaluate(()=>{window.slow=1400});await p.waitForTimeout(150);await p.locator('section [aria-label="Écouter, vitesse normale"]').first().click();const seq=[];for(let i=0;i<16;i++){const x=await p.evaluate(()=>document.querySelector('[data-lit]')?.getAttribute('aria-label')||'-');if(seq.at(-1)!==x)seq.push(x);if(x.includes('じん')&&!globalThis['q'+n]){globalThis['q'+n]=1;await shot(2)}await p.waitForTimeout(90)}console.log('surlignage:',seq.join(' > '));await p.evaluate(()=>{window.slow=0});
 let c=0;while(await p.locator('text="Suivant"').count()&&c<20){await p.click('text="Suivant"');await p.waitForTimeout(80);c++;await over(p,'f'+c);if(c==2)await shot(3);if(c==7)await shot(4)}console.log('écrans après le 2e :',c);
 await nav(p,'Parler');await p.waitForTimeout(80);await p.locator('button:has-text("Commencer")').first().click();await p.waitForTimeout(120);await shot(5);await p.click('text=À moi de répondre');await p.waitForTimeout(120);await shot(6);await over(p,'scene');
 await nav(p,'Lire');await p.click('text=Les jumeaux');await p.waitForTimeout(150);await shot(7);await over(p,'pairs');await p.click('button:text-is("Tableau")');await p.waitForTimeout(150);await p.locator('[aria-expanded=true]').scrollIntoViewIfNeeded();await p.waitForTimeout(100);await shot(8);
 await nav(p,'Écouter');await p.click('button:has-text("Écouter 10")');await p.click('text=Retourner la carte');await p.waitForTimeout(150);await shot(9);await over(p,'carte')}
await b.close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)});
