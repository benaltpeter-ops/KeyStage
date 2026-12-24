"use strict";
let cfg=null,seen=null,listen=false,audio=null;
// Tastaturen: [Name, Keycap, Schrift, Sondertasten, Gehäuse]
const THEMES={snow:['Schneeweiß','#f4f2f8','#3f394a','#f4f2f8','#35303f'],night:['Nachtschwarz','#25232b','#f2f0f7','#19171e','#0d0c11'],
sakura:['Sakura','#ffd9e6','#8a2f55','#f59ab9','#fff0f5'],ocean:['Ozean','#d8f3ff','#0b4a6f','#2f8fbf','#0a2a43'],
retro:['Retro','#e9e1c9','#3d382c','#a49b84','#cfc5a8'],carbon:['Carbon Orange','#3a3b40','#fff','#ff7a1a','#1b1c1f'],
mint:['Minze','#dcfbea','#14553a','#7fd9ae','#f3fff9'],grape:['Traube','#cbb6f5','#2e1760','#6c48b8','#241542'],
toxic:['Giftgrün','#1c1f1a','#a6ff1f','#111310','#070807'],candy:['Candy','#fff3b8','#6b2c73','#8fd8ff','#ffb3d1'],
gold:['Black Gold','#1d1b18','#e8c566','#2b2720','#0c0b09'],lava:['Lava','#3b1111','#ffd7a8','#b3261e','#190707']};
// Layouts: Zeilen aus "Name:Breite", "_" ist Abstand
const R=s=>s.split(' ').map(t=>{const[n,w]=t.split('~');return[n,+w||1]});
const num='1 2 3 4 5 6 7 8 9 0 - =',q='Q W E R T Y U I O P [ ]',a="A S D F G H J K L ; '",z='Z X C V B N M , . /';
const main=[`${num}`,`TAB~1.5 ${q} \\~1.5`,`CAPS~1.75 ${a} ENTER~2.25`];
const bottom='LCTRL~1.25 WIN~1.25 LALT~1.25 SPACE~6.25 RALT~1.25 FN~1.25 MENU~1.25 RCTRL~1.25';
const c60=[`ESC ${main[0]} BACK~2`,main[1],main[2],`LSHIFT~2.25 ${z} RSHIFT~2.75`,bottom];
const c65=[`ESC ${main[0]} BACK~2`,main[1],main[2],`LSHIFT~2.25 ${z} RSHIFT~1.25 UP~.75 DEL~.75`,'LCTRL~1.5 WIN~1.5 LALT~1.5 SPACE~6 RALT~.75 FN~.75 RCTRL~.75 LEFT~.75 DOWN~.75 RIGHT~.75'];
const tkl=['ESC _ F1 F2 F3 F4 _~.5 F5 F6 F7 F8 _~.5 F9 F10 F11 F12 _~.25 PRT SCR PAUSE',
`\` ${main[0]} BACK~2 _~.25 INS HOME PGUP`,`${main[1]} _~.25 DEL END PGDN`,main[2],`LSHIFT~2.25 ${z} RSHIFT~2.75 _~1.25 UP`,bottom+' _~.25 LEFT DOWN RIGHT'];
const pad=['','NUMLK NUM/ NUM* NUM-','NUM7 NUM8 NUM9 NUM+','NUM4 NUM5 NUM6','NUM1 NUM2 NUM3 ENTER','NUM0~2 NUM.'];
const full=tkl.map((r,i)=>pad[i]?r+' _~'+(i===3?3.5:i===4?1.25:.25)+' '+pad[i]:r);
const low=['`',main[0],'BACK~2 HOME'].join(' ');
const c75=['ESC _~.25 F1 F2 F3 F4 _~.25 F5 F6 F7 F8 _~.25 F9 F10 F11 F12 _~.25 PRT DEL',low,main[1]+' PGUP',main[2]+' PGDN',
`LSHIFT~2.25 ${z} RSHIFT~1.75 UP END`,'LCTRL~1.25 WIN~1.25 LALT~1.25 SPACE~6.25 RALT FN RCTRL LEFT DOWN RIGHT'];
const c75noF=[`ESC ${main[0]} BACK~2 DEL`,...c75.slice(2)];
const LAYOUTS={c75:['75 %',c75],c60:['60 %',c60],c65:['65 %',c65],tkl:['TKL (80 %)',tkl],full:['Fullsize',full],game:['Nur Gaming',['ESC 1 2 3 4 5','TAB~1.5 Q W E R T','CAPS~1.75 A S D F G','LSHIFT~2.25 Z X C V B','LCTRL~1.5 WIN LALT~1.5 SPACE~3.25']]};
const TEXT={BACK:'⌫',LSHIFT:'SHIFT',RSHIFT:'SHIFT',LCTRL:'CTRL',RCTRL:'CTRL',LALT:'ALT',RALT:'ALT',SPACE:'',UP:'↑',DOWN:'↓',LEFT:'←',RIGHT:'→'};
const DE={DEL:'Entf',PRT:'Druck',HOME:'Pos1',END:'Ende',PGUP:'Bild↑',PGDN:'Bild↓',INS:'Einfg','-':'ß','=':'´','[':'Ü',']':'+',';':'Ö',"'":'Ä','\\':'#','/':'-','`':'^',RALT:'ALTGR',LCTRL:'STRG',RCTRL:'STRG'};
const SKINS={silver:['Silber','#faf9fc','#777381'],black:['Schwarz','#4a4750','#0e0d11'],white:['Weiß','#fff','#c9c6d0'],pink:['Rosa','#ffd7e8','#b95a83'],blue:['Blau','#a9d6ff','#245089'],green:['Grün','#d2ff8a','#3f6b12'],red:['Rot','#ff8a80','#701b18'],purple:['Lila','#c9a6ff','#3d1f73'],orange:['Orange','#ffc078','#8a3d00'],gold:['Gold','#ffe9a3','#7a5b10'],
mint:['Minze','#c8ffe8','#1f7a5a'],cyber:['Cybergelb','#fcee4b','#5c5200'],chrome:['Chrom','#eef6ff','#3b4654'],stealth:['Stealth','#2b2d31','#000']};
const BODY={ergo:['Ergonomisch','M58 3C86 3 104 15 107 45C109 72 103 88 107 112C115 150 101 189 60 189C27 189 10 171 10 143C10 122 19 110 16 89C12 66 11 49 14 36C19 13 34 3 58 3Z'],
sym:['Symmetrisch','M58 3C92 3 105 23 103 52C101 78 97 92 104 130C110 168 90 189 58 189S6 168 12 130C19 92 15 78 13 52C11 23 24 3 58 3Z'],
egg:['Kompakt','M58 3C90 3 108 40 108 98C108 155 90 189 58 189S8 155 8 98C8 40 26 3 58 3Z'],
edge:['Kantig','M36 3H80L104 24L98 90L110 142L88 189H28L6 142L18 90L12 24Z'],holes:['Wabe','']};
BODY.holes[1]=BODY.sym[1];
Object.assign(BODY,{slim:['Schlank','M58 3C84 3 94 30 92 80C90 120 100 140 92 165C86 182 74 189 58 189S30 182 24 165C16 140 26 120 24 80C22 30 32 3 58 3Z'],
wide:['Breit','M58 3C95 3 112 25 110 65C108 95 116 120 112 150C106 178 88 189 58 189S10 178 4 150C0 120 8 95 6 65C4 25 21 3 58 3Z'],
drop:['Tropfen','M58 3C82 3 94 30 98 70C112 120 112 189 58 189S4 120 18 70C22 30 34 3 58 3Z'],
claw:['Claw Grip','M58 3C90 3 106 20 102 55C92 85 94 100 106 125C118 165 92 189 58 189S-2 165 10 125C22 100 24 85 14 55C10 20 26 3 58 3Z'],
mmo:['MMO (12 Tasten)','']});BODY.mmo[1]=BODY.ergo[1];
const PADS={plain:['Eigene Farbe',''],carbon:['Carbon','repeating-conic-gradient(#1c1c20 0 25%,#0c0c0e 0 50%) 0 0/14px 14px'],
galaxy:['Galaxie','radial-gradient(#fff9 1px,#0000 2px) 0 0/57px 43px,radial-gradient(circle at 25% 40%,#5b2a86,#0000 55%),radial-gradient(circle at 80% 70%,#123f7a,#0000 50%),#07061a'],
sunset:['Sunset','linear-gradient(#1d1145,#7b2c6f 50%,#ff7a59)'],grid:['Neongitter','linear-gradient(#ff3df033 2px,#0000 2px) 0 0/44px 44px,linear-gradient(90deg,#23e6ff33 2px,#0000 2px) 0 0/44px 44px,#0a0718'],
topo:['Höhenlinien','repeating-radial-gradient(circle at 30% 60%,#14201c 0 22px,#3d6b58 23px 25px)'],
sakura:['Kirschblüte','radial-gradient(circle,#ff9fc0 5px,#0000 6px) 0 0/90px 70px,#4a2036'],ocean:['Ozean','repeating-radial-gradient(circle at 50% 130%,#06314a 0 30px,#0c5a78 45px 60px)'],
toxic:['Giftgrün','repeating-linear-gradient(135deg,#0b0d09 0 40px,#1f3305 40px 60px)'],light:['Hellgrau','#d9d7de']};
const SOUNDS={ // [Name, Rauschfrequenz, Güte, Dauer, Rauschen, Ton von, Ton bis, Tondauer, Form, Tonlautstärke]
clacky:['Clacky',3200,1.2,.035,.9,1900,900,.02,'triangle',.25],thocky:['Thocky',700,1,.07,.8,190,90,.09,'sine',.7],
poppy:['Poppy',1500,3,.025,.4,620,220,.055,'sine',.8],creamy:['Creamy',1100,.8,.055,.7,320,180,.05,'sine',.3],
clicky:['Clicky Blue',5200,6,.02,1,3800,3200,.012,'square',.2],typewriter:['Schreibmaschine',2300,.6,.09,1,140,70,.05,'square',.3],
bubble:['Bubble',900,2,.01,.1,280,950,.08,'sine',.8],marble:['Murmel',4200,9,.04,.5,1250,1150,.07,'sine',.5],
retro:['8-Bit',800,1,.001,0,880,440,.06,'square',.35],soft:['Leise',600,.7,.04,.4,160,110,.04,'sine',.2],
wood:['Holz',1000,5,.03,.6,430,380,.05,'triangle',.6],laser:['Laser',2000,1,.001,0,2200,180,.12,'sawtooth',.25]};
function play(id,vol,key){
  audio=audio||new AudioContext();audio.resume();
  const[,f,qf,d,ng,t1,t2,td,type,tg]=SOUNDS[id]||SOUNDS.clacky,t=audio.currentTime,low=key==='SPACE'?.7:.94+Math.random()*.12;
  const out=audio.createGain();out.gain.value=vol/100;out.connect(audio.destination);
  const env=(g,len)=>{const e=audio.createGain();e.gain.setValueAtTime(g,t);e.gain.exponentialRampToValueAtTime(.001,t+len);e.connect(out);return e};
  if(ng){const b=audio.createBuffer(1,Math.ceil(audio.sampleRate*d),audio.sampleRate),c=b.getChannelData(0);for(let i=0;i<c.length;i++)c[i]=Math.random()*2-1;
    const s=audio.createBufferSource(),bp=audio.createBiquadFilter();s.buffer=b;bp.type='bandpass';bp.frequency.value=f*low;bp.Q.value=qf;s.connect(bp).connect(env(ng,d));s.start(t)}
  const o=audio.createOscillator();o.type=type;o.frequency.setValueAtTime(t1*low,t);o.frequency.exponentialRampToValueAtTime(t2*low,t+td);o.connect(env(tg,td));o.start(t);o.stop(t+td);
}
document.head.insertAdjacentHTML('beforeend',`<style>
.keyboard{left:0;top:0;transform-origin:0 0;background:var(--case)}.keys{width:auto}.key{background:linear-gradient(145deg,#fff5,#0000 45%,#0003),var(--cap);color:var(--txt);text-shadow:none}
.key.active{background:var(--rgb);color:#111}#under{position:absolute;border-radius:40px;filter:blur(24px);background-size:300% 100%}
#under.rainbow{background:linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red,#ff0,#0f0,#0ff);background-size:250% 100%;animation:flow 4s linear infinite}
#under.solid,#under.breathe{background:var(--rgb)}#under.breathe{animation:breathe 3s ease-in-out infinite}
@keyframes flow{to{background-position:166.6% 0}}@keyframes breathe{50%{opacity:.25}}
html:not(.overlay) .fit{position:sticky;top:0;z-index:5;background:#09090e}
.gal{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 14px}.card{background:#292333;border:2px solid #0000;border-radius:8px;color:#fff;padding:6px;width:122px;cursor:pointer;font:12px Segoe UI,Arial}
.card.sel{border-color:#c58cff}.thumb{height:62px;border-radius:5px;margin-bottom:4px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:3px;overflow:hidden}
.thumb div{display:flex;gap:3px}.thumb i{width:13px;height:13px;border-radius:3px;font:700 8px/13px Arial;font-style:normal}</style>`);
$('keyboard').insertAdjacentHTML('beforebegin','<div id="under"></div>');
function buildKeys(){
  const host=$('keys'),rows=cfg.layout==='c75'&&cfg.fkeys===false?c75noF:LAYOUTS[cfg.layout]?.[1]||c65,theme=THEMES[cfg.theme]||THEMES.snow,de=cfg.letters==='qwertz';
  host.textContent='';
  const view=de?rows.map(r=>r.replace('ESC 1','ESC ` 1').replace(/(= BACK)~2(?= |$)/,(m,b)=>r.startsWith('ESC 1')?b:m).replace(' \\~1.5',' ISO~1.5').replace(' ENTER~2.25',' \\ _~1.25').replace(/LSHIFT~2.25/,'LSHIFT~1.25 <')):rows;for(const n in keyEls)delete keyEls[n];let cols=0;
  view.forEach((row,r)=>{let x=0;R(row).forEach(([n,w])=>{const iso=n==='ISO';if(iso)n='ENTER';
    if(n!=='_'){if(de&&(n==='Y'||n==='Z'))n=n==='Y'?'Z':'Y';
      const k=document.createElement('div'),label=(de&&DE[n])||(n in TEXT?TEXT[n]:n.replace(/^NUM(?=.)/,'').replace('LK','NUM'));
      k.className='key'+(label.length>1?' small':'');k.textContent=label;k.dataset.key=n;
      const special=n.length>1&&!/^NUM\d/.test(n)&&n!=='SPACE';
      const cap=cfg.paint[n]||('WASD'.includes(n)&&cfg.wasd)||(special?cfg.mod||theme[3]:cfg.cap||theme[1]);
      k.style.cssText=`left:${x*U+3}px;top:${r*U}px;width:${w*U-6}px;--cap:${cap};--txt:${cfg.text||theme[2]}`;
      if(iso)Object.assign(k.style,{height:2*U-7+'px',clipPath:'polygon(0 0,100% 0,100% 100%,16.7% 100%,16.7% 47%,0 47%)'});
      k.onclick=()=>paintKey(n);host.appendChild(k);keyEls[n]=k}
    x+=w});cols=Math.max(cols,x)});
  const width=cols*U+32,height=rows.length*U+42,s=Math.min(1,1040/width,390/height)*(cfg.kbsize||100)/100,left=580-width*s/2,top=250-height*s/2;
  Object.assign($('keyboard').style,{width:width+'px',height:height+'px',transform:`translate(${left}px,${top}px) scale(${s})`});
  $('keyboard').style.setProperty('--case',theme[4]);
  Object.assign($('under').style,{left:left-22+'px',top:top-18+'px',width:width*s+44+'px',height:height*s+40+'px'});
}
function mouseSvg(skin,shape){
  const c=SKINS[skin]||SKINS.silver,holes=shape==='holes'?[0,1,2,3].flatMap(r=>[0,1,2,3].map(i=>`<circle cx="${32+i*17+(r%2)*6}" cy="${98+r*16}" r="6" fill="#111a"/>`)).join(''):'';
  const side=shape==='mmo'?[0,1,2,3].flatMap(r=>[0,1,2].map(i=>`<rect x="${9+i*9}" y="${84+r*12}" width="8" height="10" rx="2" fill="#333a" stroke="var(--rgb)"/>`)).join(''):'';
  return{c,body:(BODY[shape]||BODY.ergo)[1],holes:holes+side};
}
const baseConfig=applyConfig;
applyConfig=function(c){
  const changed=JSON.stringify(c)!==JSON.stringify(cfg);cfg=c;baseConfig(c);if(!changed)return;
  buildKeys();
  const m=mouseSvg(c.skin,c.shape),svg=$('mouse').querySelector('svg'),stops=svg.querySelectorAll('#body stop');
  stops.forEach((st,i)=>st.setAttribute('stop-color',i===0||i===5?m.c[2]:m.c[1]));
  svg.querySelector(':scope>path').setAttribute('d',m.body);
  for(const id of['LEFT','RIGHT'])$(id).setAttribute('fill',m.c[1]);
  svg.querySelector('#holes')?.remove();svg.querySelector('ellipse').insertAdjacentHTML('beforebegin',`<g id="holes">${m.holes}</g>`);
  if(!c.pad&&PADS[c.padstyle]?.[1])$('deskmat').style.background=PADS[c.padstyle][1];
  $('under').className=c.under;
  if(!isOverlay)mark();
};
const baseShow=show;
show=function(s){
  baseShow(s);
  if(s.hits!==undefined){if(seen!==null&&s.hits>seen&&cfg.sound_on&&(isOverlay||listen))play(cfg.sound,cfg.volume,s.last);seen=s.hits}
};
setInterval(()=>{if(!cfg)return;const on=cfg.rgb==='rainbow',t=performance.now()/12;
  for(const k of Object.values(keyEls))k.style.setProperty('--rgb',on?`hsl(${(parseInt(k.style.left)/2-t)%360} 100% 60%)`:'inherit');
  if(!on)for(const k of Object.values(keyEls))k.style.removeProperty('--rgb')},60);
for(const[id,v]of Object.entries({vapor:['Vaporwave','#2b1b4d','#7df9ff','#ff4fd8','#140a2a'],matrix:['Matrix','#07130a','#39ff6a','#0d2414','#020703'],
ice:['Eis','#eefaff','#1f5f8b','#bfe6ff','#dff3ff'],coffee:['Kaffee','#e8d5bd','#4a2e1b','#8b5e3c','#3b281c'],navy:['Marine','#16213e','#e8eefc','#c9a227','#0b1020'],
peach:['Pfirsich','#ffe1cc','#8a3b12','#ff9e6d','#fff3ea'],blood:['Blutrot','#151013','#ff4d5e','#a1121f','#090607'],sky:['Himmel','#cfe8ff','#173a6b','#6aa9ff','#f4f9ff'],
bee:['Biene','#ffd60a','#111','#1b1b1b','#2b2b2b'],lilac:['Flieder','#efe3ff','#53318f','#b695f8','#fbf8ff'],army:['Army','#6b7349','#f3f1dc','#3e4429','#262a1a'],mono:['Grau','#8d9098','#fff','#4b4e56','#2a2c31']}))THEMES[id]=v;
Object.assign(SKINS,{navy:['Marine','#5b73c4','#101a44'],coral:['Koralle','#ffab9e','#b23a48'],lime:['Limette','#e4ff6b','#5b7a00'],ice:['Eisblau','#e0f7ff','#4a90b0'],
rose:['Roségold','#ffd5c8','#9a5b52'],grape:['Traube','#9d6bff','#2a0f66'],teal:['Türkis','#8ff5e4','#0b6b64'],coffee:['Kaffee','#c89f7d','#3f2616']});
Object.assign(PADS,{aurora:['Polarlicht','linear-gradient(160deg,#031a2b,#0f7a63 45%,#3a2a78 70%,#050617)'],lava:['Lava','radial-gradient(ellipse at 20% 80%,#ff5a00,#0000 45%),radial-gradient(ellipse at 75% 20%,#b3001b,#0000 45%),#120403'],
wave:['Wellen','repeating-radial-gradient(ellipse at 0 100%,#1b1440 0 40px,#3b2a80 41px 44px)'],wood:['Holztisch','repeating-linear-gradient(178deg,#5a3720 0 18px,#6b4428 20px 40px,#4a2c18 42px 46px)'],
marble:['Marmor','linear-gradient(115deg,#0000 40%,#9995 41%,#0000 43%,#0000 65%,#9994 66%,#0000 68%),#e8e6e3'],chess:['Schachbrett','repeating-conic-gradient(#1d1d22 0 25%,#2c2c34 0 50%) 0 0/90px 90px'],
hex:['Lila Nebel','radial-gradient(circle at 50% 50%,#6d28d9,#0b0618 70%)']});
for(const[id,n]of Object.entries({silent:'Silent',topre:'Topre',alpaca:'Alpaca',linear:'Linear Smooth'}))SOUNDS[id]=[n];
// ---------- Dashboard ----------
let save=()=>{},mark=()=>{},paintKey=()=>{};
if(!isOverlay){
  save=async o=>{try{await fetch('/api/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)})}catch(e){$('msg').textContent='Speichern fehlgeschlagen. Läuft KeyStage noch?'}};
  const box=document.createElement('div');box.className='panel';box.style.marginTop='12px';$('fitBox').after(box);
  const head=t=>box.insertAdjacentHTML('beforeend',`<h3 style="margin:8px 0 0;color:#fff">${t}</h3>`);
  const gallery=(title,key,items,thumb,extra)=>{head(title);const g=document.createElement('div');g.className='gal';box.appendChild(g);
    for(const[id,item]of Object.entries(items)){const b=document.createElement('button');b.className='card';b.dataset.k=key;b.dataset.v=id;
      b.innerHTML=(thumb?thumb(id,item):'')+item[0];b.onclick=()=>{save({[key]:id,...(extra?extra(id):{})});if(key==='sound')play(id,cfg.volume)};g.appendChild(b)}};
  gallery('Tastaturen','theme',THEMES,(_,t)=>`<div class="thumb" style="background:${t[4]}">${['QWER','ASDF'].map(r=>`<div><i style="background:${t[3]}"></i>${[...r].map(l=>`<i style="background:${t[1]};color:${t[2]}">${l}</i>`).join('')}</div>`).join('')}</div>`,()=>({cap:'',text:'',mod:'',wasd:'',paint:{}}));
  head('Keycaps anpassen');
  box.insertAdjacentHTML('beforeend',`<div class="controls">${[['cap','Buchstaben'],['text','Schrift'],['mod','Sondertasten'],['wasd','WASD'],['one','Einzelne Taste']].map(([i,n])=>`<div><label for="${i}">${n}</label><input type="color" id="${i}" value="#c58cff"></div>`).join('')}<div><label for="brush">Einzelne Tasten per Klick färben</label><input type="checkbox" id="brush"></div><button id="reset" type="button">Farben zurücksetzen</button></div>`);
  for(const i of['cap','text','mod','wasd'])$(i).onchange=e=>save({[i]:e.target.value});
  paintKey=n=>{if($('brush').checked)save({paint:{...cfg.paint,[n]:$('one').value}})};
  $('reset').onclick=()=>save({cap:'',text:'',mod:'',wasd:'',paint:{}});
  gallery('Layout','layout',LAYOUTS);
  gallery('Beschriftung','letters',{qwerty:['QWERTY (US)'],qwertz:['QWERTZ (Deutsch)']});
  gallery('RGB im Hintergrund','under',{rainbow:['Regenbogen'],aurora:['Aurora'],fire:['Feuer'],neon:['Neon'],police:['Blaulicht'],spin:['Farbwechsel'],breathe:['Atmen'],solid:['Dauerlicht'],off:['Aus']});
  const mini=(skin,shape)=>{const m=mouseSvg(skin,shape);return`<div class="thumb"><svg width="36" height="60" viewBox="0 0 116 192"><path fill="${m.c[1]}" stroke="${m.c[2]}" stroke-width="7" d="${m.body}"/>${m.holes}<path stroke="${m.c[2]}" stroke-width="5" d="M58 6V74"/><rect x="50" y="22" width="16" height="33" rx="7" fill="#333"/></svg></div>`};
  gallery('Mausform','shape',BODY,id=>mini('silver',id));
  gallery('Mausfarbe','skin',SKINS,id=>mini(id,'ergo'));
  gallery('Mauspads','padstyle',PADS,(_,p)=>`<div class="thumb" style="background:${p[1]||'#0b0b10'}"></div>`,()=>{fetch('/api/remove-pad',{method:'POST'});return{}});
  gallery('Sounds (Anklicken zum Probehören)','sound',SOUNDS);
  box.insertAdjacentHTML('beforeend','<div class="controls"><div><label for="son">Sounds an (auch in OBS)</label><input type="checkbox" id="son"></div><div><label for="vol">Lautstärke</label><input type="range" id="vol" min="0" max="100"></div><div><label for="hear">Hier im Dashboard mithören</label><input type="checkbox" id="hear"></div><button id="std" type="button">Mausweg auf Standard (100 %)</button><span id="sensv"></span></div>');
  $('son').onchange=e=>save({sound_on:e.target.checked});$('vol').onchange=e=>save({volume:+e.target.value});
  $('hear').onchange=e=>{listen=e.target.checked;play(cfg.sound,cfg.volume)};$('std').onclick=()=>save({sens:100});
  mark=()=>{box.querySelectorAll('.card').forEach(b=>b.classList.toggle('sel',cfg[b.dataset.k]===b.dataset.v&&!(b.dataset.k==='padstyle'&&cfg.pad)));
    $('son').checked=cfg.sound_on;$('vol').value=cfg.volume;$('sensv').textContent='Mausweg aktuell: '+cfg.sens+' %'};
}
poll();

// ---------- Echtes Setup: Kabel, LED-Rand, Lichteffekte ----------
document.head.insertAdjacentHTML('beforeend',`<style>
.deskmat{background-image:none}#light{position:absolute;inset:14px;border-radius:14px;pointer-events:none;background:radial-gradient(ellipse at 35% 0,#fff2,#0000 60%),radial-gradient(ellipse at 50% 120%,#000a,#0000 70%)}
#rim{position:absolute;inset:9px;border-radius:18px;padding:5px;pointer-events:none;-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
#rim.rainbow{background:linear-gradient(90deg,red,#ff0,#0f0,#0ff,#00f,#f0f,red,#ff0,#0f0,#0ff);background-size:250% 100%;animation:flow 4s linear infinite}
#rim.solid,#rim.breathe{background:var(--rgb)}#rim.breathe{animation:breathe 3s ease-in-out infinite}
#cables{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
#mglow{position:absolute;left:-22px;top:10px;width:160px;height:200px;border-radius:50%;background:var(--rgb);filter:blur(30px);opacity:.35;z-index:-1;animation:breathe 3s ease-in-out infinite}
.fx{position:absolute;width:90px;height:90px;margin:-45px;border-radius:50%;border:3px solid var(--c);box-shadow:0 0 22px var(--c),inset 0 0 22px var(--c);pointer-events:none}</style>`);
$('deskmat').insertAdjacentHTML('afterend','<div id="light"></div><div id="rim"></div>');
$('keyboard').insertAdjacentHTML('beforebegin','<svg id="cables" width="1600" height="500"><g fill="none" stroke-linecap="round"><path id="kc" stroke="#17161b" stroke-width="9"/><path id="kc2" stroke="#77738055" stroke-width="3" stroke-dasharray="3 4"/><path id="mc" stroke="#17161b" stroke-width="7"/><path id="mc2" stroke="#77738055" stroke-width="2" stroke-dasharray="3 4"/></g></svg>');
$('mouse').insertAdjacentHTML('afterbegin','<div id="mglow"></div>');
function ripple(x,y){
  if(!cfg.fx)return;const e=document.createElement('div');e.className='fx';
  e.style.cssText=`left:${x}px;top:${y}px;--c:${cfg.rgb==='rainbow'?`hsl(${Math.random()*360} 100% 60%)`:colors[cfg.rgb]}`;
  $('keyboard').before(e);e.animate([{transform:'scale(.3)',opacity:1},{transform:'scale(1.8)',opacity:0}],{duration:550,easing:'ease-out'}).onfinish=()=>e.remove();
}
let oldKeys=new Set(),oldBtn=new Set(),spin=0;
const prevShow=show;
show=function(s){
  prevShow(s);if(!cfg)return;
  const st=$('stage').getBoundingClientRect(),f=st.width/1600;
  const at=el=>{const r=el.getBoundingClientRect();ripple((r.left+r.width/2-st.left)/f,(r.top+r.height/2-st.top)/f)};
  for(const n of s.keys)if(!oldKeys.has(n)&&keyEls[n])at(keyEls[n]);
  for(const n of s.buttons)if(!oldBtn.has(n))at($('mouse'));
  oldKeys=new Set(s.keys);oldBtn=new Set(s.buttons);
  if(s.wheel)$('MIDDLE').nextElementSibling.setAttribute('transform',`translate(0 ${(spin=(spin+2)%6)})`);
};
const prevConfig=applyConfig;
applyConfig=function(c){prevConfig(c);$('rim').className=c.rim;$('cables').style.display=c.cable?'':'none'};
let px=0,tilt=0;
(function live(){
  const x=now.x*140,y=now.y*100;tilt+=(Math.max(-9,Math.min(9,(x-px)*1.4))-tilt)*.12;px=x;
  $('mouse').style.transform=`translate(${x}px,${y}px) rotate(${tilt}deg) scale(${(cfg?.mousesize||100)/100})`;
  const mx=1302+x+Math.sin(tilt*Math.PI/180)*93,my=250-93*(cfg?.mousesize||100)/100+y,d=`M${mx} ${my}C${mx} ${my-90} 1190 110 1180 -10`;
  $('mc').setAttribute('d',d);$('mc2').setAttribute('d',d);
  const k=$('under'),kx=parseFloat(k.style.left)+parseFloat(k.style.width)/2||580,ky=parseFloat(k.style.top)+24||80;
  for(const id of['kc','kc2'])$(id).setAttribute('d',`M${kx} ${ky}C${kx} 40 ${kx+90} 50 ${kx+100} -10`);
  requestAnimationFrame(live);
})();
if(!isOverlay){
  const panel=$('son').closest('.panel');
  panel.insertAdjacentHTML('afterbegin','<h3 style="color:#fff;margin:4px 0">Setup-Effekte</h3><div class="controls"><div><label for="rimsel">Leuchtrand am Mauspad</label><select id="rimsel"><option value="rainbow">Regenbogen</option><option value="aurora">Aurora</option><option value="fire">Feuer</option><option value="neon">Neon</option><option value="police">Blaulicht</option><option value="spin">Farbwechsel</option><option value="breathe">Atmen</option><option value="solid">Dauerlicht</option><option value="off">Aus</option></select></div><div><label for="cable">Kabel</label><input type="checkbox" id="cable"></div><div><label for="fx">Lichtwellen beim Drücken</label><input type="checkbox" id="fx"></div></div>');
  $('rimsel').onchange=e=>save({rim:e.target.value});for(const i of['cable','fx'])$(i).onchange=e=>save({[i]:e.target.checked});
  const prevMark=mark;mark=()=>{prevMark();$('rimsel').value=cfg.rim;$('cable').checked=cfg.cable;$('fx').checked=cfg.fx};
}

// ---------- Leuchten an Tasten und Tastaturrand abschaltbar ----------
document.head.insertAdjacentHTML('beforeend',`<style>
.nokeyglow .key:not(.active){box-shadow:0 5px 0 #0007,0 6px 7px #0008,inset 0 1px 2px #fff6}
.nokeyglow .key:not(.active):after{display:none}
.nokbglow .keyboard{box-shadow:0 14px 22px #000b,inset 0 2px 3px #fff3}
.nokbglow #under{display:none}</style>`);
const glowConfig=applyConfig;
applyConfig=function(c){glowConfig(c);$('stage').classList.toggle('nokeyglow',!c.keyglow);$('stage').classList.toggle('nokbglow',!c.kbglow)};
if(!isOverlay){
  $('fx').closest('.controls').insertAdjacentHTML('beforeend','<div><label for="keyglow">Leuchten an den Tasten</label><input type="checkbox" id="keyglow"></div><div><label for="kbglow">Leuchten um die Tastatur</label><input type="checkbox" id="kbglow"></div>');
  for(const i of['keyglow','kbglow'])$(i).onchange=e=>save({[i]:e.target.checked});
  const glowMark=mark;mark=()=>{glowMark();$('keyglow').checked=cfg.keyglow;$('kbglow').checked=cfg.kbglow};
}
