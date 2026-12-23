// Player: loads the film chapter by chapter, keeps picture, sound and titles on one clock, and handles every control.
import {Engine} from './engine.js';import {makeContext} from './context.js';import {Film,clamp,lerp,smooth} from './film.js';import {progress} from './assets.js';
import {ERA,DEEP,CLOCK,CARD,SPEC,CAP,CREDITS} from './story.js';
import dust from './chapters/dust.js';import theia from './chapters/theia.js';import rain from './chapters/rain.js';import life from './chapters/life.js';import oxygen from './chapters/oxygen.js';import snowball from './chapters/snowball.js';import cambrian from './chapters/cambrian.js';import devonian from './chapters/devonian.js';import carboniferous from './chapters/carboniferous.js';import dying from './chapters/dying.js';import jurassic from './chapters/jurassic.js';import cretaceous from './chapters/cretaceous.js';import impact from './chapters/impact.js';import mammals from './chapters/mammals.js';import humans from './chapters/humans.js';import civilisation from './chapters/civilisation.js';import epilogue from './chapters/epilogue.js';
const LIST=[dust,theia,rain,life,oxygen,snowball,cambrian,devonian,carboniferous,dying,jurassic,cretaceous,impact,mammals,humans,civilisation,epilogue];
const $=s=>document.querySelector(s),B=document.body,root=document.documentElement.style;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('ett.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('ett.'+k,JSON.stringify(v))}catch{}}};
const now=()=>performance.now();
const Q=new URLSearchParams(location.search);

// ---------- picture quality ----------
const TIER={high:{msaa:4,shadow:2048,cloudSteps:34,volSteps:18,noiseN:64,cloud:.5,vol:.5,dens:1,max:2560},medium:{msaa:4,shadow:1536,cloudSteps:26,volSteps:14,noiseN:48,cloud:.5,vol:.5,dens:.62,max:1600},low:{msaa:2,shadow:1024,cloudSteps:18,volSteps:10,noiseN:32,cloud:.4,vol:.34,dens:.34,max:1120}};
const touch=matchMedia('(pointer:coarse)').matches;
function guess(){let n='';try{const g=document.createElement('canvas').getContext('webgl2');const e=g?.getExtension('WEBGL_debug_renderer_info');n=String(g?.getParameter(e?e.UNMASKED_RENDERER_WEBGL:7937)||'');g?.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
 if(/swiftshader|llvmpipe|software|basic render/i.test(n))return'low';if(/mali|adreno|powervr|videocore/i.test(n)||touch&&innerWidth<900)return'low';if(/intel|uhd|iris|vega \d\b|radeon\(tm\) graphics/i.test(n)&&!/arc/i.test(n)||touch)return'medium';return'high'}
let pref=store.get('q','auto');if(!['auto','high','medium','low'].includes(pref))pref='auto';
let tier=pref==='auto'?guess():pref;

// ---------- state ----------
let eng,film,cv=$('#c'),t=0,playing=false,rate=1,waiting=false,started=false,ended=false,scrub=false,lastShot=null,cut=false,dead=false;
let base={t:0,p:0};const mark=()=>{base.t=t;base.p=now()};
const slots=[];

// ---------- sound: two streams per chapter, scheduled on the audio clock ----------
const S={ac:null,buf:new Map(),live:[],
 vol:store.get('vol',.9),muted:store.get('mute',false),
 start(){if(this.ac){this.ac.resume();return}const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const ac=this.ac=new A();this.lim=ac.createDynamicsCompressor();Object.assign(this.lim,{});this.lim.threshold.value=-3;this.lim.ratio.value=14;this.lim.attack.value=.002;this.lim.release.value=.14;this.lim.knee.value=2;this.out=ac.createGain();this.lim.connect(this.out).connect(ac.destination);this.apply();ac.onstatechange=()=>{if(ac.state==='running'&&playing)this.sync()}},
 apply(){if(this.out)this.out.gain.setTargetAtTime(this.muted?0:this.vol*this.vol,this.ac.currentTime,.03);B.classList.toggle('muted',this.muted||this.vol===0);root.setProperty('--v',this.vol*100+'%')},
 load(c){let b=this.buf.get(c.id);if(!b){b={};b.raw=Promise.all(['','_v'].map(x=>fetch('audio/'+c.id+x+'.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})));b.raw.catch(()=>{b.fail=true;this.buf.delete(c.id)});this.buf.set(c.id,b)}
  if(this.ac&&!b.dec&&!b.fail){b.dec=b.raw.then(a=>Promise.all(a.map(x=>this.ac.decodeAudioData(x.slice(0))))).then(d=>{b.d=d;if(playing&&rate>0)this.schedule()}).catch(()=>{b.d=null;b.bad=true})}return(b.dec||b.raw).catch(()=>{})},
 has(c){const b=this.buf.get(c.id);return!this.ac||!b||b.fail||b.bad||!!b.d},
 trim(keep){for(const[k,b]of this.buf)if(!keep.includes(k)&&b.d){b.d=null;b.dec=null}},
 // one chapter's sound, cross-faded with its neighbour over the shared tail
 schedule(){const ac=this.ac;if(!ac||ac.state!=='running'||!playing||rate!==1||waiting)return;const T=ac.currentTime+.05,ft=t+.05;const i=film.chapterAt(t).i;for(const c of[film.ch[i],film.ch[i+1]]){if(!c||this.live.some(l=>l.c===c))continue;const b=this.buf.get(c.id);if(!b?.d)continue;const off=ft-c.t0,when=T+Math.max(0,-off),o=Math.max(0,off);const g=ac.createGain();g.connect(this.lim);const x=.35,last=c.i===film.ch.length-1;
   g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(1,when+(o>0?.12:c.i?x:.02));const end=T+(c.t1-ft);if(!last&&end>when+.5){g.gain.setValueAtTime(1,end);g.gain.linearRampToValueAtTime(0,end+x)}
   const ns=b.d.map(d=>{const s=ac.createBufferSource();s.buffer=d;s.connect(g);if(o<d.duration)s.start(when,o);return s});this.live.push({c,g,ns,end:end+x})}
  this.live=this.live.filter(l=>l.end>ac.currentTime-1)},
 stop(f=.07){if(!this.ac)return;const n=this.ac.currentTime;for(const l of this.live){try{l.g.gain.cancelScheduledValues(n);l.g.gain.setTargetAtTime(0,n,f/3);l.ns.forEach(s=>{try{s.stop(n+f*2)}catch{}})}catch{}}this.live=[]},
 sync(){this.stop();this.schedule()}};

// ---------- transport ----------
function play(){if(dead)return;if(ended||t>=film.dur-.05)seek(0);ended=false;$('#end').hidden=true;S.start();playing=true;rate=1;mark();S.sync();ui()}
function pause(){playing=false;rate=1;S.stop();ui();poke()}
const toggle=()=>playing&&rate===1?pause():play();
function rewind(k=-4){if(ended){ended=false;$('#end').hidden=true}S.stop();rate=k;playing=true;mark();ui()}
function seek(x,keep=true){t=clamp(x,0,film.dur-.02);ended=false;B.classList.remove('ended');$('#end').hidden=true;mark();lastShot=null;if(playing&&rate<0)rate=1;S.stop();if(playing)S.schedule();want(true);dirty=true}
const chap=()=>film.chapterAt(t);
const go=i=>{seek(film.ch[clamp(i,0,film.ch.length-1)].t0+.001);if(!playing&&started)play()};
const prev=()=>{const c=chap();go(t-c.t0>3?c.i:c.i-1)},next=()=>{const c=chap();c.i<film.ch.length-1?go(c.i+1):seek(film.dur-.5)};

// Decide what must be in memory, what can go, and what to prepare next.
function want(force){const c=chap(),n=film.ch[c.i+1],p=film.ch[c.i-1],back=rate<0&&playing;const cs=film.shotAt(t);
 if(!film.set(cs))film.load(c,cs.set,true).catch(()=>{});
 if(force||!want.c||want.c!==c||want.b!==back){want.c=c;want.b=back;want.o=null;film.loadChapter(c,!film.set(cs)).catch(()=>{setTimeout(()=>{want.c=null},1500)});S.load(c)}
 const later=t-c.t0>1.2||!playing;if(later){const o=back?p:n;if(o&&want.o!==o&&film.ready(c)){want.o=o;film.loadChapter(o).catch(()=>{want.o=null});S.load(o)}}
 const keep=new Set([c.id]);if(back){p&&keep.add(p.id)}else{n&&keep.add(n.id);if(p&&t-c.t0<4)keep.add(p.id)}
 film.evict(l=>keep.has(l.c.id));S.trim([c.id,n?.id,p&&t-c.t0<4?p.id:null])}
// Heavy steps of scene building are released on cuts, where a held frame cannot be seen.
function pump(){if(!slots.length)return;const c=chap(),free=!playing||waiting||!started,left=c.t1-t;let k=cut?4:0;const T0=now();
 for(let i=0;i<slots.length;){const s=slots[i];if(free||s.L.urgent||s.L.c===c||k>0||left<9||now()-s.at>8500){slots.splice(i,1);k--;s.res();if(!cut)break}else i++}}

// ---------- layout ----------
const G={};
function layout(){const w=innerWidth,h=innerHeight,p=w/h<1;const A=p?clamp(w/(h*.5),1,2.39):2.39;let fh=Math.min(h,Math.round(w/A));const left=h-fh;const top=p?Math.round(left*.26):Math.round(left*.36);Object.assign(G,{w,h,fw:w,fh,top,bot:left-top,p});
 const f=$('#frame').style;f.top=top+'px';f.height=fh+'px';root.setProperty('--fw',w+'px');root.setProperty('--fh',fh+'px');
 $('#top').style.top=Math.max(12,p?top-44:(top-30)/2)+'px';
 const uh=$('#ui').offsetHeight;B.classList.toggle('over',uh>left-top+2);G.uh=uh;root.setProperty('--uh',uh+'px');capPos();size();dirty=true}
function capPos(){const c=$('#cap').style,h=$('#cap').offsetHeight||44;if(G.p){c.top=G.top+G.fh+18+'px';c.bottom='auto';return}c.top='auto';const hid=B.classList.contains('hide')||B.classList.contains('intro');c.bottom=(hid?(G.bot>h+18?(G.bot-h)/2:16):Math.max(G.uh+6,G.bot-h-14))+'px'}
const STEP=[480,560,640,720,800,880,960,1040,1120,1200,1280,1360,1440,1600,1760,1920,2160,2400,2560];
const R={scale:null,fps:60,hist:[],good:0,cap:1e9,nx:0};
function size(){if(!eng||!G.w)return;const d=Math.min(devicePixelRatio||1,2),W=Math.min(2560,Math.round(G.fw*d)),H=Math.round(W*G.fh/G.fw);if(cv.width!==W||cv.height!==H)eng.r.setSize(W,H,false);const top=Math.min(W,TIER[tier].max);if(R.scale===null)R.scale=STEP.findLastIndex(s=>s<=Math.min(top,tier==='high'?1440:tier==='medium'?1040:800));R.top=Math.max(1,STEP.findLastIndex(s=>s<=top));R.scale=clamp(R.scale,0,R.top);const iw=Math.min(W,STEP[R.scale]);eng.setSize(iw,Math.round(iw*G.fh/G.fw))}
// Keep the picture fluid: trade resolution first, then cadence.
function govern(dt){if(!playing||waiting||rate!==1||document.hidden||slots.length||dt>400){R.hist.length=0;return}R.hist.push(dt);if(R.hist.length<(R.good?90:24))return;const a=[...R.hist].sort((x,y)=>x-y),md=a[a.length>>1],hi=a[Math.floor(a.length*.85)];R.hist.length=0;const goal=1000/R.fps;
 if(md>goal*1.22){R.good=0;const k=md>goal*1.9?3:1;R.cap=Math.min(R.cap,R.scale-1);if(R.fps===60&&STEP[R.scale]<=STEP[R.top]*.62){R.fps=30;R.cap=1e9;R.scale=Math.min(R.top,R.scale+1)}else if(R.scale>0)R.scale=Math.max(0,R.scale-k);size()}
 else if(hi<goal*1.12){R.good++;if(R.good>=2&&R.scale<Math.min(R.top,R.cap)){R.scale++;R.good=0;size()}else if(R.good>12){R.cap=1e9;R.good=1}}}

// ---------- titles, all pure functions of time ----------
const vis=(x,a,b,i=.9,o=.8)=>x<a||x>b?0:smooth(a,a+i,x)*smooth(b,b-o,x);
const main=$('#main h2');main.setAttribute('aria-label','Earth Through Time');main.innerHTML='Earth Through Time'.split(' ').map(w=>'<span style="white-space:nowrap">'+[...w].map(c=>`<span class="ch" aria-hidden="true">${c}</span>`).join('')+'</span>').join(' ');const letters=[...document.querySelectorAll('.ch')];
$('#scale .bar').innerHTML=`<i style="display:flex">${DEEP.map((d,k)=>`<s style="flex:${d[0]-(DEEP[k+1]?.[0]??0)};background:${d[1]}"></s>`).join('')}</i>`;$('#scale .l').textContent='4.6 billion years ago';$('#scale .r').textContent='Today';$('#scale .tick span').textContent='Our species: one frame';
const set=(el,o,y=0)=>{o=o<.004?0:o;if(el._o!==o){el._o=o;el.style.opacity=o}if(o&&el._y!==y){el._y=y;el.style.transform=y?`translateY(${y.toFixed(2)}px)`:''}};
const text=(el,s)=>{if(el._t!==s){el._t=s;el.textContent=s}};
const card=$('#card'),cp=$('#card .per'),ch=$('#card h2'),cd=$('#card .dat'),spec=$('#spec'),scale=$('#scale');
function titles(){const c=chap(),x=t-c.t0,id=c.id;
 // film title
 if(id==='dust'&&x>16.8&&x<26.6){set($('#main'),1);const o=smooth(26.2,24.6,x);letters.forEach((l,i)=>{const a=smooth(17.2+i*.075,18.9+i*.075,x)*o;l.style.opacity=a});main.style.letterSpacing=lerp(.13,.215,clamp((x-17)/9))+'em'}else set($('#main'),0);
 const cw=id in CARD?CARD[id]:[.9,6.6];if(cw&&x>cw[0]&&x<cw[1]){if(card._c!==id){card._c=id;text(cp,c.period);text(ch,c.title);text(cd,c.date)}set(card,1);const e=(d)=>vis(x,cw[0]+d,cw[1],1.1,.9);set(cp,e(0));set(ch,e(.25),(1-smooth(cw[0]+.25,cw[0]+1.7,x))*10);set(cd,e(.7))}else set(card,0);
 const s=(SPEC[id]||[]).find(s=>x>s[0]&&x<s[1]);if(s){text(spec.firstElementChild,s[2]);spec.firstElementChild.classList.toggle('i',!!s[4]);text(spec.lastElementChild,s[3]);set(spec,vis(x,s[0],s[1]))}else set(spec,0);
 if(id==='epilogue'&&x>2.4&&x<17.6){set(scale,vis(x,2.4,17.6,.8,1.4));scale.querySelector('.bar i').style.transform=`scaleX(${smooth(3,8.4,x).toFixed(4)})`;set(scale.querySelector('.tick'),smooth(9.6,10.8,x));set(scale.querySelector('.l'),smooth(3,4,x));set(scale.querySelector('.r'),smooth(8,9,x))}else set(scale,0);
 // subtitles
 const k=(CAP[id]||[]).find(k=>x>=k[0]-.05&&x<k[0]+k[1]+.35),cap=$('#cap');if(k&&rate===1){if(cap._t!==k[2]){text(cap,k[2]);capPos()}cap.classList.add('on')}else cap.classList.remove('on');
 clock(c,x)}
const yrs=$('#yrs'),ago=$('#ago');
function years(c,x){const K=CLOCK[c.id];let i=0;while(i<K.length-2&&x>K[i+1][0])i++;const[a,A]=K[i],[b,Bb]=K[Math.min(i+1,K.length-1)],u=clamp((x-a)/((b-a)||1));let y=A&&Bb&&A/Bb>2?Math.exp(lerp(Math.log(A),Math.log(Bb),u)):lerp(A,Bb,u);
 if(c.i&&x<1.7){const pk=CLOCK[film.ch[c.i-1].id],P=Math.max(pk[pk.length-1][1],1);y=Math.exp(lerp(Math.log(P),Math.log(Math.max(y,1)),smooth(0,1.7,x)));if(c.id==='epilogue'&&x>1.5)y=0}return y}
function clock(c,x){let y=years(c,x);const st=Math.pow(10,Math.max(0,Math.floor(Math.log10(Math.max(y,1)))-4));y=Math.round(y/st)*st;const s=y<1?'Today':Math.round(y).toLocaleString('en-US');if(yrs._t!==s){yrs._t=s;yrs.innerHTML=y<1?s:[...s].map(q=>q===','?'<s>,</s>':`<b>${q}</b>`).join('');text(ago,y<1?'':'years ago')}
 const p=clamp(1-y/4.567e9);if($('#now')._p!==p){$('#now')._p=p;$('#now').style.left=p*100+'%'}
 if($('#where')._c!==c.id){$('#where')._c=c.id;text($('#wname'),c.title);root.setProperty('--era',ERA[c.id]);document.querySelectorAll('#chaps a').forEach((a,i)=>a.classList.toggle('cur',i===c.i))}}

// ---------- timeline ----------
const tl=$('#tl'),tip=$('#tip');let segs=[];
const mm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function build(){tl.innerHTML='';segs=film.ch.map(c=>{const d=document.createElement('div');d.style.flex=c.dur;d.style.setProperty('--e',ERA[c.id]);d.innerHTML='<i></i>';tl.append(d);return d});tl.setAttribute('aria-valuemax',Math.round(film.dur));
 $('#deepbar').innerHTML=DEEP.map((d,k)=>`<s title="${d[2]}" style="flex:${d[0]-(DEEP[k+1]?.[0]??0)};background:${d[1]}"></s>`).join('');
 const n=$('#chaps');n.innerHTML='<div class="x"><p>Chapters</p><button class="txt" id="cx">Close</button></div>'+film.ch.map((c,i)=>`<a role="button" tabindex="0" data-i="${i}" style="--e:${ERA[c.id]}"><i></i><span><b>${c.title}</b>${c.date==='Now'?'The present day':c.date}</span><time>${mm(c.t0)}</time></a>`).join('');
 n.onclick=e=>{const a=e.target.closest('a');if(e.target.id==='cx')return panel(false);if(a){panel(false);begin(+a.dataset.i)}};n.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset.i){e.preventDefault();e.stopPropagation();e.target.click()}};
 $('#cred').innerHTML=CREDITS.map(c=>`<p><b>${c[0]}</b>${c[1]}</p>`).join('')}
function atX(x){let r;for(const[i,d]of segs.entries()){r=d.getBoundingClientRect();if(x<=r.right+1.5||i===segs.length-1){const u=clamp((x-r.left)/r.width);return{c:film.ch[i],t:film.ch[i].t0+u*film.ch[i].dur*.999,u}}}}
function bar(){segs.forEach((d,i)=>{const c=film.ch[i],u=clamp((t-c.t0)/c.dur);if(d._u!==u){d._u=u;d.firstChild.style.transform=`scaleX(${u})`}const l=film.ready(c);if(d._l!==l){d._l=l;d.classList.toggle('l',l)}});const s=mm(t)+' / '+mm(film.dur);text($('#tc'),s);const v=Math.round(t);if(tl._v!==v){tl._v=v;tl.setAttribute('aria-valuenow',v);tl.setAttribute('aria-valuetext',`${mm(t)}, ${chap().title}`)}}
const hover=e=>{const a=atX(e.clientX),r=tl.getBoundingClientRect(),w=tip.offsetWidth/2;text(tip.firstElementChild,a.c.title);text(tip.lastElementChild,(a.c.date==='Now'?'The present day':a.c.date)+'  ·  '+mm(a.t));tip.style.left=clamp(e.clientX-r.left,w,r.width-w)+'px'};
let was=false;
tl.onpointerdown=e=>{tl.setPointerCapture(e.pointerId);scrub=true;was=playing;tl.classList.add('drag');playing=false;S.stop();const a=atX(e.clientX);t=a.u<.05?a.c.t0:a.t;hover(e);want();dirty=true;ended=false;$('#end').hidden=true};
tl.onpointermove=e=>{hover(e);if(scrub){t=atX(e.clientX).t;want();dirty=true;poke()}};
tl.onpointerup=tl.onpointercancel=()=>{if(!scrub)return;scrub=false;tl.classList.remove('drag');const x=t;seek(x);if(was)play();else ui()};

// ---------- controls ----------
let idle;function poke(){if(B.classList.contains('hide')){B.classList.remove('hide');capPos()}clearTimeout(idle);idle=setTimeout(()=>{if(playing&&rate===1&&!scrub&&!ended&&$('#chaps').hidden&&!$('#ui').matches(':hover,:has(:focus-visible)')){B.classList.add('hide');capPos()}},2600)}
function ui(){B.classList.toggle('ended',ended);B.classList.toggle('playing',playing&&rate===1);const b=$('#bPlay');b.setAttribute('aria-label',playing&&rate===1?'Pause':'Play');$('#bRew').classList.toggle('on',playing&&rate<0);poke()}
const panel=v=>{const p=$('#chaps');p.hidden=v===undefined?!p.hidden:!v;$('#bChap').setAttribute('aria-expanded',!p.hidden);if(!p.hidden){const a=p.querySelector('.cur')||p.querySelector('a');a?.scrollIntoView({block:'center'});a?.focus({preventScroll:true})}poke()};
const fs=()=>{const d=document,e=d.documentElement;if(d.fullscreenElement||d.webkitFullscreenElement)(d.exitFullscreen||d.webkitExitFullscreen).call(d);else(e.requestFullscreen||e.webkitRequestFullscreen)?.call(e)?.catch?.(()=>{})};
const caps=v=>{B.classList.toggle('nocap',!v);$('#bCap').setAttribute('aria-pressed',v);store.set('cap',v)};
const mute=()=>{S.muted=!S.muted;store.set('mute',S.muted);S.apply();$('#bMute').setAttribute('aria-label',S.muted?'Unmute':'Mute')};
const qname=()=>text($('#bQ'),pref==='auto'?'Auto quality':pref[0].toUpperCase()+pref.slice(1)+' quality');
$('#bPlay').onclick=toggle;$('#bRew').onclick=()=>playing&&rate<0?play():rewind();$('#bPrev').onclick=prev;$('#bNext').onclick=next;$('#bRep').onclick=()=>go(chap().i);$('#bChap').onclick=()=>panel();$('#bCap').onclick=()=>caps(B.classList.contains('nocap'));$('#bMute').onclick=mute;$('#bFull').onclick=fs;
$('#vr').value=S.vol;$('#vr').oninput=e=>{S.vol=+e.target.value;S.muted=false;store.set('vol',S.vol);store.set('mute',false);S.apply()};
$('#bQ').onclick=async()=>{const o=['auto','high','medium','low'];pref=o[(o.indexOf(pref)+1)%4];store.set('q',pref);qname();const nt=pref==='auto'?guess():pref;clearTimeout(qname.h);qname.h=setTimeout(()=>{if(nt!==tier){tier=nt;rebuild()}},900)};
if(!(document.fullscreenEnabled||document.webkitFullscreenEnabled))$('#bFull').hidden=true;
let tap=0;$('#frame').onclick=e=>{if(!started)return;if(e.pointerType==='touch'||touch){if(B.classList.contains('hide'))poke();else if(playing){B.classList.add('hide');capPos()}else play();return}clearTimeout(tap);tap=setTimeout(toggle,210)};$('#frame').ondblclick=()=>{clearTimeout(tap);if(!touch)fs()};
addEventListener('pointermove',e=>{if(e.pointerType!=='touch')poke()});addEventListener('resize',layout);
let held=false;addEventListener('keydown',e=>{if(!film||e.metaKey||e.ctrlKey||e.altKey)return;const k=e.key.toLowerCase(),b=e.target.closest?.('button,input,a');if(!started){if((k===' '||k==='enter')&&!b&&!$('#go').disabled){e.preventDefault();begin(0)}return}if((k===' '||k==='enter')&&b)return;if(e.target.id==='vr')return;
 const m={' ':toggle,k:toggle,arrowright:()=>seek(t+(e.shiftKey?15:5)),arrowleft:()=>seek(t-(e.shiftKey?15:5)),n:next,p:prev,r:()=>go(chap().i),f:fs,m:mute,c:()=>caps(B.classList.contains('nocap')),home:()=>seek(0),end:()=>go(16),escape:()=>panel(false),j:()=>{if(!held){held=true;rewind()}}}[k];if(m&&!(e.repeat&&k!=='arrowleft'&&k!=='arrowright')){e.preventDefault();m();poke()}});
addEventListener('keyup',e=>{if(e.key.toLowerCase()==='j'&&held){held=false;play()}});
let hid=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=playing;if(playing){playing=false;S.stop()}}else if(hid){hid=false;play()}});

// ---------- the loop ----------
let dirty=true,lastDraw=0,lastBar=0;
function frame(){requestAnimationFrame(frame);if(dead||!film)return;if(frame.hold){cut=true;pump();return}const n=now();
 if(!started){ // behind the title page: the young solar system, turning
  if(film.set(film.shots[0])&&n-lastDraw>32){lastDraw=n;const x=4.5+((n/1000)%600)*.10;film.frame(film.shots[0],Math.min(x,11.5),null,{fade:$('#intro')._f??0,fadeCol:[0,0,0]})}pump();return}
 if(playing&&!waiting){t=base.t+(n-base.p)/1000*rate;if(t>=film.dur){t=film.dur-.001;finish()}else if(t<=0){t=0;pause()}}
 want();cut=false;const sh=film.shotAt(t);
 const ok=film.set(sh)&&(rate<0||S.has(sh.ch)||t-sh.ch.t0>.4&&!waiting);
 if(!ok){if(!waiting){waiting=true;S.stop();wt=n}$('#wait').hidden=n-wt<350;mark();pump();return}
 if(waiting){waiting=false;$('#wait').hidden=true;mark();if(playing&&rate===1)S.sync()}
 const gap=1000/R.fps;if(playing&&n-lastDraw<gap-4.5&&!dirty){pump();return}if(!playing&&!dirty&&!slots.length){return}
 if(sh!==lastShot){cut=!!lastShot;lastShot=sh}
 const dt=n-lastDraw;lastDraw=n;
 try{film.render(t)}catch(e){console.error(e);fatal('The picture stopped unexpectedly. Reloading the page usually fixes it.');return}
 titles();if(n-lastBar>90||dirty){lastBar=n;bar()}dirty=false;govern(dt);if(playing&&rate===1&&S.ac)S.schedule();pump()}
let wt=0;
function finish(){playing=false;ended=true;S.live=[];ui();B.classList.remove('hide');$('#end').hidden=false;$('#cap').classList.remove('on')}

// ---------- start-up ----------
function fatal(m){dead=true;B.classList.add('fatal');const i=$('#intro');i.classList.remove('gone');i.hidden=false;$('#intro .sub').textContent=m;$('#intro .note').textContent='The film draws itself with WebGL 2, so it needs an up-to-date browser with hardware graphics turned on.'}
const INIT=4301179;let frac=0;const prog=(f,m)=>{frac=Math.max(frac,f);$('#goB').style.transform=`scaleX(${frac})`;if(m)text($('#goT'),m)};
async function make(){eng=new Engine(cv,TIER[tier]);R.scale=null;R.cap=1e9;layout();const ctx=await makeContext(eng);film=new Film(eng,LIST,ctx);film.doWarm=true;film.slot=L=>new Promise(res=>{slots.push({L,res,at:now()})});Object.defineProperty(film,'busy',{get:()=>playing&&!waiting});film.onfail=()=>{};window.__film=film;return film}
async function rebuild(){const keep=playing;playing=false;S.stop();const x=t;$('#wait').hidden=false;slots.length=0;const old=eng;if(film)film.stopped=true;film=null;const c2=cv.cloneNode();cv.replaceWith(c2);cv=c2;hook();try{old.r.dispose();old.r.forceContextLoss?.()}catch{}try{await make()}catch(e){return fatal('This quality setting would not start here.')}t=x;lastShot=null;want.c=null;dirty=true;mark();if(keep)play()}
function hook(){const me=cv;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();if(me===cv&&film&&!dead){const o=['high','medium','low'],i=o.indexOf(tier);tier=o[Math.min(2,i+1)];setTimeout(rebuild,600)}},{once:true})}
function begin(i=0){if(!film)return;if(started){go(i);return}S.start();const el=$('#intro');el.classList.add('gone');const T0=now();const tick=()=>{el._f=clamp((now()-T0)/900);if(el._f<1&&!started)requestAnimationFrame(tick)};tick();S.load(film.ch[i]);setTimeout(()=>{started=true;B.classList.remove('intro');el.hidden=true;t=i?film.ch[i].t0+.001:0;R.hist.length=0;layout();play()},1000)}
$('#go').onclick=()=>begin(0);$('#again').onclick=()=>{seek(0);play()};$('#tochap').onclick=()=>panel(true);
(async()=>{try{S.apply();qname();caps(store.get('cap',true));layout();hook();
 progress.cb=b=>prog(.08+.72*Math.min(1,b/INIT),b>INIT*.55?'Forming a planet':undefined);prog(.04);
 await make();build();layout();prog(.84,'Lighting the Sun');frame.hold=Q.has('hold');requestAnimationFrame(frame);
 await eng.precompile();prog(.92);await film.loadChapter(film.ch[0],true);prog(1,'Play the film');$('#go').disabled=false;document.fonts?.ready.then(layout);
 S.load(film.ch[0]);film.loadChapter(film.ch[1]).catch(()=>{});S.load(film.ch[1]);
 if(Q.has('t')||Q.has('dev'))window.__p={frame,finish,layout,size,seek,play,pause,rewind,begin,S,R,G,get t(){return t},get playing(){return playing},get waiting(){return waiting},get film(){return film},get eng(){return eng},get tier(){return tier},titles:()=>{titles();bar()},intro(){film.frame(film.shots[0],7,null,{})},force(x){started=true;B.classList.remove('intro');$('#intro').hidden=true;t=x;mark();dirty=true;lastShot=null}};
 }catch(e){console.error(e);fatal('This film could not start in this browser.')}})();
