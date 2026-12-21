
/* ============================= STATE ================================ */
const SAVE_KEY='ash_discrete_math_3d_v1';
function newState(){return{v:1,party:[],box:[],pid:1,coins:100,inv:{ball:5,great:0,ultra:0,potion:3,super:0,revive:0,hint:0,sheetpass:0,thunder:0,fire:0,water:0,leaf:0,candy:0,masterfrag:0,ticket:0},
 qv:2,cyc:{},pass:{},q:{},queue:{},stats:{},topic:{},totalQ:0,totalOK:0,stars:{},visited:{pallet:1},region:'pallet',x:0,y:24,dir:'down',lastCenter:{region:'pallet',x:0,y:22},
 beaten:{},items:{},dex:{},legend:{},badges:{},bossDone:{},garyDone:{},streak:0,bestStreak:0,play:0,master:false,ng:0,introDone:false,
 endless:{hi:[]},daily:{date:'',score:0,done:false},set:{mute:false,timer:false,text:2,cb:false},custom:[],fish:{n:0,t:0},lm:{},steps:0,sheetPass:false};}
let S=newState();
let playStart=Date.now();
function mkMon(sp,lvl,o={}){const m={id:S.pid++,sp,lvl,xp:0,shiny:o.shiny!==undefined?o.shiny:(rnd()<0.01),name:SP[sp].n};m.maxhp=maxHp(m);m.hp=m.maxhp;return m;}
const maxHp=m=>Math.round(18+m.lvl*3.6+SP[m.sp].hp/2);
const xpNeed=l=>Math.round(18+l*l*2.2);
function dexSeen(sp){S.dex[sp]=S.dex[sp]||{seen:0,caught:0};S.dex[sp].seen++;}
function dexCatch(sp){S.dex[sp]=S.dex[sp]||{seen:0,caught:0};S.dex[sp].caught++;}
function partyAvg(){const p=S.party.filter(m=>m);return p.length?Math.round(p.reduce((a,m)=>a+m.lvl,0)/p.length):5;}
function addMon(m){if(S.party.length<6)S.party.push(m);else S.box.push(m);}
const trainerLevel=()=>1+Math.floor(S.totalOK/10);
function fmtTime(s){s=Math.floor(s);return Math.floor(s/3600)+'h '+String(Math.floor(s/60)%60).padStart(2,'0')+'m';}

/* ============================== SAVE ================================ */
function saveGame(){if(!S.introDone)return;try{S.play+=(Date.now()-playStart)/1000;playStart=Date.now();S.custom=CUSTOM;localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}
function loadGame(){try{const j=localStorage.getItem(SAVE_KEY);if(!j)return false;applySave(JSON.parse(j));return true;}catch(e){return false;}}
function applySave(o){const d=newState();S=Object.assign(d,o);if(S.qv!==2){S.q={};S.queue={};S.stars={};S.cyc={};S.pass={};S.qv=2;}   // question bank v2 (cycle mode): old mastery data no longer matches the questions
  S.cyc=S.cyc||{};S.pass=S.pass||{};for(const k of['inv','set','fish','endless','daily'])S[k]=Object.assign(d[k],o[k]||{});CUSTOM=S.custom||[];playStart=Date.now();}
function exportCode(){saveGame();return btoa(unescape(encodeURIComponent(JSON.stringify(S))));}
function importCode(c){try{const o=JSON.parse(decodeURIComponent(escape(atob(c.trim()))));if(!o||!o.party)throw 0;applySave(o);saveGame();return true;}catch(e){return false;}}
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY);}catch(e){return false;}}

/* ============================== AUDIO =============================== */
const AU={ctx:null,iv:null,i:0,cfg:null,gain:null};
function auInit(){if(AU.ctx)return;try{AU.ctx=new (window.AudioContext||window.webkitAudioContext)();AU.gain=AU.ctx.createGain();AU.gain.gain.value=.08;AU.gain.connect(AU.ctx.destination);}catch(e){}}
function tone(f,dur,type='square',vol=1,when=0){if(!AU.ctx||S.set.mute)return;const t=AU.ctx.currentTime+when,o=AU.ctx.createOscillator(),g=AU.ctx.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(AU.gain);o.start(t);o.stop(t+dur+.02);}
/* custom music: the player picks their own audio file; it stays on their computer (IndexedDB) and is never uploaded or bundled */
const CM={el:null,files:[],urls:[],names:[],idx:0,name:''};
function cmDB(){return new Promise((res,rej)=>{const r=indexedDB.open('ash_music',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function cmSave(files){const db=await cmDB();db.transaction('f','readwrite').objectStore('f').put(files,'tracks');}
async function cmClear(){const db=await cmDB();const st=db.transaction('f','readwrite').objectStore('f');st.delete('tracks');st.delete('track');}
async function cmLoad(){try{const db=await cmDB();return await new Promise(r=>{const st=db.transaction('f').objectStore('f'),q=st.get('tracks');q.onsuccess=()=>{if(q.result&&q.result.length)return r(q.result);const o=st.get('track');o.onsuccess=()=>r(o.result?[o.result]:null);o.onerror=()=>r(null);};q.onerror=()=>r(null);});}catch(e){return null;}}
function cmUse(files){if(CM.el){CM.el.pause();CM.el.onended=null;}CM.urls.forEach(u=>URL.revokeObjectURL(u));
  if(!files||!files.length){CM.el=null;CM.files=[];CM.urls=[];CM.names=[];CM.name='';return;}
  CM.files=files;CM.urls=files.map(f=>URL.createObjectURL(f));CM.names=files.map(f=>f.name);CM.idx=Math.floor(Math.random()*files.length);
  CM.el=new Audio();CM.el.volume=.55;CM.el.onended=()=>cmNext();cmPlay();}
function cmPlay(){if(!CM.el)return;CM.name=CM.names[CM.idx];CM.el.src=CM.urls[CM.idx];cmSync();}
function cmNext(){if(!CM.el)return;CM.idx=CM.files.length>1?(CM.idx+1+Math.floor(Math.random()*(CM.files.length-1)))%CM.files.length:0;cmPlay();toast('Now playing: '+CM.name);}
function cmSync(){if(!CM.el)return;if(S.set.mute||document.hidden)CM.el.pause();else CM.el.play().catch(()=>{});}
async function cmPick(inp){const fs=[...inp.files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(f.name));if(!fs.length){toast('Please choose audio files');return;}
  try{await cmSave(fs);}catch(e){}cmUse(fs);if(AU.iv){clearInterval(AU.iv);AU.iv=null;}toast(fs.length+' track(s) loaded - shuffled playlist');openSettingsRefresh();}
async function cmReset(){await cmClear().catch(()=>{});cmUse(null);music(S.region||'pallet');toast('Back to the built-in music');openSettingsRefresh();}
function openSettingsRefresh(){try{if(typeof openSettings==='function')openSettings();}catch(e){}}
cmLoad().then(f=>{if(f&&f.length)cmUse(f);});
document.addEventListener('visibilitychange',cmSync);
function music(rid){
  if(CM.el){if(AU.iv){clearInterval(AU.iv);AU.iv=null;}cmSync();return;}
  if(AU.iv){clearInterval(AU.iv);AU.iv=null;}
  const R=REG[rid]||{tone:{scale:[0,2,4,7,9],base:220,bpm:100}};const T=R.tone;AU.i=0;
  const rng=mulberry32(hashStr('mus'+rid));const pat=Array.from({length:32},()=>Math.floor(rng()*T.scale.length*2));const rest=Array.from({length:32},()=>rng()<.25);
  const stepMs=60000/T.bpm/2;
  AU.iv=setInterval(()=>{if(!AU.ctx||S.set.mute||document.hidden)return;const i=AU.i++%32;
    if(!rest[i]){const n=pat[i],oct=Math.floor(n/T.scale.length),sc=T.scale[n%T.scale.length];tone(T.base*2*Math.pow(2,(sc+12*oct)/12),stepMs/1000*.9,'square',.35);}
    if(i%4===0)tone(T.base/2*Math.pow(2,T.scale[(i/4)%T.scale.length]/12),stepMs/1000*3.5,'triangle',.8);},stepMs);
}
function sfx(k){if(!AU.ctx||S.set.mute)return;
  const seq={ok:[[523,.08],[659,.08],[784,.14]],no:[[196,.2],[147,.3]],hit:[[120,.1,'sawtooth'],[90,.12,'sawtooth']],lvl:[[523,.1],[659,.1],[784,.1],[1047,.3]],star:[[523,.12],[659,.12],[784,.12],[1047,.12],[784,.1],[1047,.4]],catch:[[880,.08],[1047,.08],[1319,.2]],pick:[[880,.06],[1175,.1]],blast:[[400,.1],[600,.1],[900,.1],[1300,.3]]}[k]||[];
  let t=0;for(const[f,d,ty]of seq){tone(f,d,ty||'square',.9,t);t+=d*.9;}}
