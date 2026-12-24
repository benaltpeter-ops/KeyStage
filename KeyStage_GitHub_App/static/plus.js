"use strict";
// ===== Sounds: Anschlag aus Klick-Rauschen und gedämpften Gehäuse-Resonanzen =====
// [Resonanzen [Hz, Abklingzeit s, Stärke], Rauschen [Tiefpass Hz, Hochpass Hz, Abklingzeit, Stärke]]
const P={
creamy:[[[310,.022,.8],[620,.016,.5],[1150,.009,.25]],[2400,250,.012,.55]],
thocky:[[[140,.04,1],[290,.024,.6],[520,.012,.3]],[1300,80,.014,.6]],
clacky:[[[900,.012,.4],[2100,.01,.45],[3600,.007,.3]],[9000,1200,.007,.9]],
poppy:[[[520,.018,1],[1040,.008,.35]],[3500,400,.005,.5]],
clicky:[[[2900,.006,.5],[5200,.005,.4]],[12000,2500,.004,1]],
typewriter:[[[700,.02,.4],[1850,.03,.3],[4100,.04,.15]],[8000,500,.018,1]],
bubble:[[[380,.035,1]],[1500,200,.003,.15]],
marble:[[[1450,.025,.7],[2870,.018,.4]],[7000,900,.004,.4]],
retro:[[[880,.03,.7],[1760,.02,.3]],[100,50,.001,0]],
soft:[[[240,.015,.5]],[1100,150,.012,.4]],
wood:[[[430,.025,1],[1130,.012,.45]],[2800,200,.004,.35]],
laser:[[[1200,.02,.5],[2400,.015,.3]],[100,50,.001,0]],
silent:[[[180,.012,.4]],[700,100,.01,.35]],
topre:[[[230,.03,.9],[470,.018,.5]],[1800,150,.016,.5]],
alpaca:[[[400,.02,.8],[830,.012,.4]],[3000,300,.009,.6]],
linear:[[[350,.018,.6],[980,.01,.3]],[4200,500,.01,.7]],
mouse:[[[3100,.004,.5],[1500,.006,.3]],[9000,1500,.003,.7]]};
const cache={};
function makeBuffer(id){
  const[modes,[lp,hp,nd,na]]=P[id]||P.creamy,sr=audio.sampleRate,len=Math.ceil(sr*.16),b=audio.createBuffer(1,len,sr),d=b.getChannelData(0);
  const a=1-Math.exp(-6.283*lp/sr),h=1-Math.exp(-6.283*hp/sr);let low=0,dc=0,peak=0;
  for(let i=0;i<len;i++){const t=i/sr;low+=a*(Math.random()*2-1-low);dc+=h*(low-dc);
    let v=(low-dc)*na*Math.exp(-t/nd)*1.6;for(const[f,td,g]of modes)v+=Math.sin(6.283*f*t)*g*Math.exp(-t/td);
    v*=Math.min(1,i/(sr*.0004));d[i]=v;peak=Math.max(peak,Math.abs(v))}
  for(let i=0;i<len;i++)d[i]*=.8/peak;return b;
}
play=function(id,vol,key,up){
  audio=audio||new AudioContext();audio.resume();
  const s=audio.createBufferSource(),g=audio.createGain();s.buffer=cache[id]||(cache[id]=makeBuffer(id));
  s.playbackRate.value=(['SPACE','ENTER','BACK','LSHIFT'].includes(key)?.78:1)*(.95+Math.random()*.1)*(up?1.3:1);
  g.gain.value=vol/100*(up?.3:1);s.connect(g).connect(audio.destination);s.start();
};
// ===== Farben, Keycap-Stile, Bild, Lichteffekte, Maus =====
document.head.insertAdjacentHTML('beforeend',`<style>
#stage .key.active{background:var(--press,var(--rgb));box-shadow:0 0 24px 5px var(--press,var(--rgb))}
#stage .mouse .part.down{fill:var(--press,var(--rgb));filter:drop-shadow(0 0 9px var(--press,var(--rgb)))}
.cs-round .key{border-radius:17px}.cs-flat .key{border-radius:3px;box-shadow:0 2px 0 #0008,0 0 8px var(--rgb)}
.cs-type .key{border-radius:50%;border:3px solid #b9a36a}.cs-pudding .key{border-bottom:12px solid var(--rgb)}
.cs-glass .key:not(.active){background:#ffffff26;border:1px solid #fff9;color:#fff}
.cs-neon .key:not(.active){background:#0d0c12;border:2px solid var(--rgb);color:var(--rgb)}
.cs-deep .key{box-shadow:0 9px 0 #0009,0 11px 10px #000a,inset 0 3px 7px #fff9,0 0 8px var(--rgb)}
.cs-gloss .key:not(.active){background:linear-gradient(170deg,#ffffffcc,#fff2 45%,#0000 46%),var(--cap)}
.hasimg .key:not(.active){color:#fff;text-shadow:0 1px 3px #000,0 0 3px #000}
#under.aurora,#rim.aurora{background:linear-gradient(90deg,#00ffa3,#00c2ff,#7b2cff,#00ffa3,#00c2ff,#7b2cff);background-size:250% 100%;animation:flow var(--dur) linear infinite}
#under.fire,#rim.fire{background:linear-gradient(90deg,#ff1a00,#ff9d00,#ffe000,#ff1a00,#ff9d00,#ffe000);background-size:250% 100%;animation:flow var(--dur) linear infinite}
#under.neon,#rim.neon{background:linear-gradient(90deg,#ff00c8,#00f0ff,#ff00c8,#00f0ff);background-size:250% 100%;animation:flow var(--dur) linear infinite}
#under.police,#rim.police{animation:police calc(var(--dur) / 4) steps(1) infinite}@keyframes police{0%{background:#f00}50%{background:#04f}}
#under.spin,#rim.spin{background:#f36;animation:spin var(--dur) linear infinite}@keyframes spin{to{filter:hue-rotate(360deg) blur(var(--blur,0px))}}
#under.spin{--blur:24px}#under.rainbow,#rim.rainbow{animation-duration:var(--dur)}#under.breathe,#rim.breathe{animation-duration:var(--dur)}</style>`);
const kelvin=k=>{k/=100;const c=v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0');
  return'#'+c(k<=66?255:329.7*Math.pow(k-60,-.133))+c(k<=66?99.47*Math.log(k)-161.1:288.1*Math.pow(k-60,-.0755))+c(k>=66?255:k<=19?0:138.5*Math.log(k-10)-305)};
const DECALS={none:['Ohne',''],stripes:['Rennstreifen','M44 80L50 186M72 80L66 186'],bolt:['Blitz','M68 82L44 132H62L48 180L82 118H62Z'],
flame:['Flammen','M20 176C30 140 34 160 40 118C48 160 58 130 60 100C66 140 80 140 76 118C92 138 88 160 98 176'],rings:['Ringe','M58 92a28 28 0 1 0 .1 0M58 106a14 14 0 1 0 .1 0'],grip:['Grip','M14 120l18 8M13 134l19 8M14 148l19 8M102 120l-18 8M103 134l-19 8M102 148l-19 8']};
const plusConfig=applyConfig;
applyConfig=function(c){
  colors.custom=c.glow;plusConfig(c);const st=$('stage');
  c.press?st.style.setProperty('--press',c.press):st.style.removeProperty('--press');
  st.style.setProperty('--dur',400/c.speed+'s');
  [...st.classList].filter(n=>n.startsWith('cs-')).forEach(n=>st.classList.remove(n));st.classList.add('cs-'+c.keycap);
  st.classList.toggle('hasimg',!!c.capimg);
  c.mrgb?$('mouse').style.setProperty('--rgb',c.mrgb):$('mouse').style.removeProperty('--rgb');
  const svg=$('mouse').querySelector('svg');svg.querySelector('#decal')?.remove();
  svg.querySelector('ellipse').insertAdjacentHTML('beforebegin',`<path id="decal" d="${DECALS[c.decal]?.[1]||''}" fill="none" stroke="var(--rgb)" stroke-width="3" stroke-linejoin="round"/>`);
  paintImage(c);
};
function paintImage(c){
  if(!c.capimg)return void Object.values(keyEls).forEach(k=>k.style.backgroundImage='');
  const img=new Image();img.onload=()=>{const W=$('keys').offsetParent.offsetWidth-32,H=$('keys').offsetParent.offsetHeight-42,s=Math.max(W/img.width,H/img.height);
    for(const k of Object.values(keyEls))Object.assign(k.style,{backgroundImage:`url(/pad/${cfg.capimg})`,backgroundSize:`${img.width*s}px ${img.height*s}px`,
      backgroundPosition:`${(W-img.width*s)/2-k.offsetLeft}px ${(H-img.height*s)/2-k.offsetTop}px`})};img.src='/pad/'+c.capimg;
}
let prevK=new Set(),prevB=new Set();
const soundShow=show;
show=function(s){
  soundShow(s);if(!cfg||!(cfg.sound_on&&(isOverlay||listen))){prevK=new Set(s.keys);prevB=new Set(s.buttons);return}
  for(const k of prevK)if(!s.keys.includes(k))play(cfg.sound,cfg.volume,k,true);
  for(const b of s.buttons)if(!prevB.has(b))play('mouse',cfg.volume);
  prevK=new Set(s.keys);prevB=new Set(s.buttons);
};
setInterval(()=>{if(!cfg||cfg.keyfx==='static')return;const t=performance.now()/1000*cfg.speed/100;
  for(const k of Object.values(keyEls)){const x=parseInt(k.style.left),y=parseInt(k.style.top),h=cfg.rgb==='rainbow'?(x/3-t*80)%360:null,base=colors[cfg.rgb]||cfg.glow;
    let on=1;if(cfg.keyfx==='wave')on=(Math.sin(x/110-t*4)+1)/2;if(cfg.keyfx==='breathe')on=(Math.sin(t*2)+1)/2;
    if(cfg.keyfx==='rain')on=Math.max(0,Math.sin(y/45-t*5+x*7));if(cfg.keyfx==='sparkle')on=Math.random()<.04?1:.08;
    if(cfg.keyfx==='center')on=(Math.sin(Math.hypot(x-465,y-130)/55-t*5)+1)/2;
    k.style.setProperty('--rgb',`color-mix(in srgb,${h===null?base:`hsl(${h} 100% 60%)`} ${Math.round(on*100)}%,transparent)`)}},70);
// ===== Dashboard mit Reitern =====
if(!isOverlay){
  const box=$('son').closest('.panel'),old=document.querySelector('.shell>.panel'),msg=$('msg');
  const color=(id,name)=>`<div><label for="${id}">${name}</label><input type="color" id="${id}"></div>`;
  const range=(id,name,a,b)=>`<div><label for="${id}">${name}</label><input type="range" id="${id}" min="${a}" max="${b}"></div>`;
  const chips=(key,list)=>`<div class="gal">${list.map(([v,n,c])=>`<button class="card" data-k="${key}" data-v="${v}">${c!==undefined?`<div class="thumb" style="background:${c||'conic-gradient(red,#ff0,#0f0,#0ff,#00f,#f0f,red)'}"></div>`:''}${n}</button>`).join('')}</div>`;
  const hues=[['#ff2d55','Rot'],['#ff7a1a','Orange'],['#ffd60a','Gelb'],['#39ff6a','Grün'],['#00e5ff','Türkis'],['#2f7bff','Blau'],['#bd83ef','Lila'],['#ff4fd8','Pink'],['#ffffff','Weiß']];
  box.insertAdjacentHTML('beforeend',`<h3>Farbe beim Drücken</h3>${chips('press',[['','Wie RGB',''],...hues.map(([c,n])=>[c,n,c])])}<div class="controls">${color('pressc','Eigene Farbe')}</div>
<h3>Lichtfarbe &amp; Temperatur</h3>${chips('glow',[...hues.map(([c,n])=>[c,n,c]),...[[2200,'Kerze'],[2700,'Warmweiß'],[4000,'Neutral'],[6500,'Kaltweiß'],[10000,'Eiskalt']].map(([k,n])=>[kelvin(k),n,kelvin(k)])])}<div class="controls">${range('temp','Temperatur (warm bis kalt)',1800,10000)}${color('glowc','Eigene Farbe')}${range('speed','Tempo der Animationen',25,300)}</div>
<h3>Tasten-Animation</h3>${chips('keyfx',[['static','Ruhig'],['wave','Welle'],['breathe','Atmen'],['rain','Regen'],['sparkle','Funkeln'],['center','Kreise']])}
<h3>Keycap-Stil</h3>${chips('keycap',[['classic','Klassisch'],['round','Rund'],['flat','Flach'],['type','Schreibmaschine'],['pudding','Pudding'],['glass','Glas'],['neon','Neon'],['deep','Hohes Profil'],['gloss','Hochglanz']])}
<h3>Keycap-Bild</h3><div class="controls"><div><label for="capFile">Bild über alle Tasten</label><input type="file" id="capFile" accept="image/png,image/jpeg,image/webp"></div><button id="capoff" type="button">Bild entfernen</button></div>
<h3>Größe Tastatur</h3><div class="controls">${range('kbsize','Tastaturgröße',60,110)}</div>
<h3>Maus-Extras</h3>${chips('decal',Object.entries(DECALS).map(([i,d])=>[i,d[0]]))}<div class="controls">${range('mousesize','Mausgröße',60,140)}${color('mrgbc','Eigene Maus-RGB-Farbe')}<button id="mrgboff" type="button">Maus-RGB wie Tastatur</button></div>`);
  box.querySelectorAll('button[data-k]').forEach(b=>{if(['press','glow','keyfx','keycap','decal'].includes(b.dataset.k))b.onclick=()=>save({[b.dataset.k]:b.dataset.v,...(b.dataset.k==='glow'?{rgb:'custom'}:{})})});
  $('pressc').onchange=e=>save({press:e.target.value});$('glowc').onchange=e=>save({glow:e.target.value,rgb:'custom'});$('temp').oninput=e=>save({glow:kelvin(+e.target.value),rgb:'custom'});
  $('mrgbc').onchange=e=>save({mrgb:e.target.value});$('mrgboff').onclick=()=>save({mrgb:''});$('capoff').onclick=()=>save({capimg:''});
  for(const i of['speed','kbsize','mousesize'])$(i).onchange=e=>save({[i]:+e.target.value});
  $('capFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const d=new FormData();d.append('image',f);try{const r=await(await fetch('/api/upload-capimg',{method:'POST',body:d})).json();msg.textContent=r.ok?'Bild gespeichert.':r.error}catch(x){msg.textContent='Hochladen fehlgeschlagen (maximal 10 MB).'}e.target.value=''};
  $('rgb').insertAdjacentHTML('beforeend','<option value="custom">Eigene Farbe</option>');
  const tabs={'⌨️ Tastatur':/Tastaturen|Layout|Beschriftung|Größe/,'🎨 Keycaps':/Keycap/,'🌈 Licht':/RGB|Effekte|Farbe|Animation/,'🖱️ Maus':/Maus(?!pad)/,'🖼️ Mauspad':/Mauspads/,'🔊 Sound':/Sounds/};
  const nav=document.createElement('div'),pages={};nav.className='nav';
  const sections=[];for(const el of[...box.children]){if(el.tagName==='H3')sections.push([el]);else sections.at(-1).push(el)}
  for(const[name,re]of Object.entries(tabs)){const b=document.createElement('button'),pg=document.createElement('div');b.textContent=name;pages[name]=pg;
    b.onclick=()=>{for(const[n,p]of Object.entries(pages))p.hidden=n!==name;[...nav.children].forEach(x=>x.classList.toggle('sel',x===b))};nav.appendChild(b)}
  for(const s of sections){const hit=Object.keys(tabs).find(n=>tabs[n].test(s[0].textContent))||'🔊 Sound';pages[hit].append(...s)}
  box.append(nav,...Object.values(pages));
  const move=(page,...ids)=>{const c=document.createElement('div');c.className='controls';ids.forEach(i=>c.appendChild(i==='remove'?$(i):$(i).parentElement));pages[page].prepend(c)};
  move('🌈 Licht','rgb');move('🖱️ Maus','sens','move');move('🖼️ Mauspad','mat','padFile','fit','dim','remove');
  box.appendChild(msg);old.remove();nav.firstChild.click();
  document.head.insertAdjacentHTML('beforeend',`<style>body{background:radial-gradient(ellipse at top,#241b3a,#09090e 60%) fixed}
.shell .panel{background:#16131fdd;border-color:#4a3b66;border-radius:18px;padding:18px}.brand{font-size:26px}
.nav{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.nav button{background:#262033;color:#fff;border:0;border-radius:99px;padding:10px 18px;font-size:14px;cursor:pointer}
.nav .sel{background:linear-gradient(90deg,#8b5cf6,#ec4899)}.panel h3{color:#fff;margin:16px 0 6px;font-size:15px}.card{transition:transform .12s}.card:hover{transform:translateY(-3px)}.card.sel{box-shadow:0 0 14px #c58cff}</style>`);
  const plusMark=mark;mark=()=>{plusMark();$('temp').title='';for(const i of['speed','kbsize','mousesize'])$(i).value=cfg[i];
    $('pressc').value=cfg.press||'#bd83ef';$('glowc').value=cfg.glow;$('mrgbc').value=cfg.mrgb||'#bd83ef';$('rgb').value=cfg.rgb};
}

// ===== 75 %: F-Tasten per Haken =====
if(!isOverlay){
  const card=document.querySelector('[data-k="layout"][data-v="c75"]');
  card.parentElement.insertAdjacentHTML('afterend','<div class="controls"><div><label for="fkeys">75 %: F-Tasten anzeigen</label><input type="checkbox" id="fkeys"></div></div>');
  $('fkeys').onchange=e=>save({fkeys:e.target.checked,layout:'c75'});
  const fMark=mark;mark=()=>{fMark();$('fkeys').checked=cfg.fkeys};
}
