
/* ============================== UI ================================== */
$('panel').style.zIndex=65;
function sp(k,shiny,px,flip,unk){const s=SP[k];return `<div class="spr ${shiny?'shiny':''} ${flip?'flip':''} ${unk?'unk':''}" style="--c:${s.c};width:${px}px;height:${px}px;font-size:${Math.round(px*.58)}px">${s.e}</div>`;}
function ashSvg(px){return `<svg width="${px}" height="${px}" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="4" y="1" width="8" height="4" fill="#e33"/><rect x="4" y="4" width="9" height="1" fill="#fff"/><rect x="4" y="5" width="8" height="5" fill="#f2c9a0"/><rect x="6" y="7" width="1" height="2" fill="#111"/><rect x="9" y="7" width="1" height="2" fill="#111"/><rect x="3" y="10" width="10" height="4" fill="#2a62d0"/><rect x="2" y="10" width="1" height="4" fill="#f2c9a0"/><rect x="13" y="10" width="1" height="4" fill="#f2c9a0"/><rect x="5" y="14" width="2" height="2" fill="#4a5a8a"/><rect x="9" y="14" width="2" height="2" fill="#4a5a8a"/><rect x="11" y="10" width="2" height="3" fill="#e8a020"/></svg>`;}
/* ---- dialogue ---- */
let DLG=null;
function say(lines){if(typeof lines==='string')lines=[lines];return new Promise(res=>{DLG={q:lines.map(l=>typeof l==='string'?{t:l}:l),i:0,res};showDlg();});}
function showDlg(){const d=DLG.q[DLG.i],el=$('dlg');el.classList.remove('hide');el.innerHTML=`${d.w?`<div class="who">${esc(d.w)}</div>`:''}${esc(d.t)}<span class="nx">▼</span>`;}
function dlgNext(){if(!DLG)return;DLG.i++;if(DLG.i>=DLG.q.length){$('dlg').classList.add('hide');const r=DLG.res;DLG=null;r();}else showDlg();}
$('dlg').addEventListener('click',dlgNext);
function toast(t){const d=document.createElement('div');d.textContent=t;d.style.cssText='position:absolute;left:50%;bottom:90px;transform:translateX(-50%);background:#000d;border:2px solid var(--gold);padding:6px 12px;border-radius:10px;z-index:99;font-size:.9em;max-width:90%;text-align:center';$('app').appendChild(d);setTimeout(()=>d.remove(),2600);}
function choice(title,labels){return new Promise(res=>{const d=document.createElement('div');d.className='layer';d.style.cssText='z-index:75;background:#0008;display:flex;align-items:center;justify-content:center';
  d.innerHTML=`<div class="pnl" style="max-width:380px"><h3>${esc(title)}</h3><div class="bd">${labels.map((l,i)=>`<button class="btn" style="display:block;width:100%;margin:5px 0" data-i="${i}">${esc(l)}</button>`).join('')}</div></div>`;
  d.querySelectorAll('button').forEach(b=>b.onclick=()=>{d.remove();res(+b.dataset.i);});$('app').appendChild(d);});}
/* ---- panels ---- */
let PANEL=null;
function openPanel(title,html){return new Promise(res=>{if(PANEL){const r=PANEL.res;PANEL=null;r();}PANEL={res};const p=$('panel');p.classList.remove('hide');p.innerHTML=`<div class="pnl"><h3><span id="ptitle">${title}</span><button class="btn sm" onclick="closePanel()">✕ Close</button></h3><div class="bd" id="pbd">${html}</div></div>`;});}
function setPanel(title,html){if(!$('pbd'))return;$('ptitle').innerHTML=title;$('pbd').innerHTML=html;}
function closePanel(){const p=$('panel');p.classList.add('hide');p.innerHTML='';const r=PANEL;PANEL=null;PICK=null;if(r)r.res();updateHUD();saveGame();}
const stars=n=>[1,2,3].map(i=>`<span class="star ${n>=i?'on':''}">★</span>`).join('');
const hpBar=m=>{const p=m.hp/m.maxhp;return `<div class="bar ${p<.2?'cr':p<.5?'lo':''}"><i style="width:${p*100}%"></i></div>`;};
const typeTag=t=>`<span class="chip" style="background:${TCOL[t]};color:#111;font-weight:800">${t}</span>`;
/* ---- menu ---- */
function openMenu(){openPanel('Menu',`<div class="grid">${[['Party','openParty()'],['PC Box','openBox()'],['Bag','openBag()'],['Pokédex','openDex()'],['Trainer Card','openCard()'],['Region Map (fly)','openRegionMap()'],['Study Mode','openStudy()'],['Settings','openSettings()'],['Save game','saveGame();toast(\'Saved!\')'],['Save & Title','toTitle()']].map(b=>`<button class="btn" onclick="${b[1]}">${b[0]}</button>`).join('')}</div><p class="mut">WASD/arrows move · Shift run · Q/E or drag = camera · wheel zoom · F/Enter interact · 1–5 answer · M map · P party · Esc menu</p>`);}
/* ---- party / box / bag ---- */
let PICK=null;
function openParty(){openPanel('Party',partyHTML());}
function partyHTML(){return (PICK?`<p class="gold" style="color:var(--gold)">Use ${ITEMN[PICK]} on which Pokémon? <button class="btn sm" onclick="PICK=null;setPanel('Party',partyHTML())">Cancel</button></p>`:'')+`<div class="grid">${S.party.map((m,i)=>`<div class="card">${sp(m.sp,m.shiny,56)}<br><b>${m.name}</b> Lv${m.lvl}${m.shiny?' ✨':''}<br>${typeTag(SP[m.sp].t)}${hpBar(m)}<small>${m.hp}/${m.maxhp} HP</small><div class="bar xp"><i style="width:${m.xp/xpNeed(m.lvl)*100}%"></i></div>
   <small class="mut">${movesFor(m).filter(Boolean).join(', ')}</small><div class="row" style="justify-content:center">${PICK?`<button class="btn sm gold" onclick="useOn(${i})">Use</button>`:`${i>0?`<button class="btn sm" onclick="partyUp(${i})">↑ Lead</button>`:''}${S.party.length>1?`<button class="btn sm" onclick="toBox(${i})">→ PC</button>`:''}`}</div></div>`).join('')}</div><p class="mut">${S.party.length}/6 in party · ${S.box.length} in PC Box</p>`;}
function partyUp(i){const a=S.party;[a[i-1],a[i]]=[a[i],a[i-1]];setPanel('Party',partyHTML());}
function toBox(i){S.box.push(S.party.splice(i,1)[0]);setPanel('Party',partyHTML());}
function openBox(){openPanel('PC Box',boxHTML());}
function boxHTML(){return `<p>Party (${S.party.length}/6) — click to deposit:</p><div class="grid">${S.party.map((m,i)=>`<div class="card">${sp(m.sp,m.shiny,40)}<br>${m.name} Lv${m.lvl}<br><button class="btn sm" ${S.party.length<2?'disabled':''} onclick="toBox(${i});setPanel('PC Box',boxHTML())">Deposit</button></div>`).join('')}</div><p>PC Box (${S.box.length}):</p><div class="grid">${S.box.map((m,i)=>`<div class="card">${sp(m.sp,m.shiny,40)}<br>${m.name} Lv${m.lvl}${m.shiny?' ✨':''}<br>${hpBar(m)}<button class="btn sm" ${S.party.length>=6?'disabled':''} onclick="S.party.push(S.box.splice(${i},1)[0]);setPanel('PC Box',boxHTML())">Withdraw</button></div>`).join('')||'<span class="mut">Empty. Catch some Pokémon!</span>'}</div>`;}
function openBag(){openPanel('Bag',bagHTML());}
const USABLE=['potion','super','revive','thunder','fire','water','leaf','candy'];
function bagHTML(){const ks=Object.keys(S.inv).filter(k=>S.inv[k]>0);return `<div class="row">Coins: <b>🪙 ${fmt(S.coins)}</b></div><table>${ks.map(k=>`<tr><td>${ITEME[k]} ${ITEMN[k]}</td><td>×${S.inv[k]}</td><td>${USABLE.includes(k)?`<button class="btn sm" onclick="bagUse('${k}')">Use</button>`:''} <button class="btn sm red" onclick="S.inv['${k}']--;setPanel('Bag',bagHTML())">Discard 1</button></td></tr>`).join('')||'<tr><td>Your bag is empty.</td></tr>'}</table><p class="mut">Poké Balls are thrown from the battle screen (below 50% HP). Hints and Formula Sheet passes are used in battle.</p>`;}
function bagUse(k){PICK=k;setPanel('Party',partyHTML());}
async function useOn(i){const m=S.party[i],k=PICK;
  const done=msg=>{S.inv[k]--;PICK=null;setPanel('Party',partyHTML());toast(msg);updateHUD();};
  if(k==='potion'||k==='super'){if(m.hp<=0||m.hp>=m.maxhp)return toast('No effect.');m.hp=Math.min(m.maxhp,m.hp+(k==='potion'?20:50));return done(`${m.name} recovered HP.`);}
  if(k==='revive'){if(m.hp>0)return toast('No effect.');m.hp=Math.floor(m.maxhp/2);return done(`${m.name} was revived.`);}
  if(k==='candy'){m.lvl++;m.xp=0;const o=m.maxhp;m.maxhp=maxHp(m);m.hp+=m.maxhp-o;done(`${m.name} grew to Lv${m.lvl}!`);if(evoReady(m)){closePanel();await evolveMon(m);}return;}
  const e=EVO[m.sp];if(e&&e.stone===k){S.inv[k]--;PICK=null;closePanel();await evolveMon(m,e.to);return;}toast('It won\'t have any effect.');}
/* ---- pokédex ---- */
function openDex(){
  const where={};REGS.forEach(r=>r.wild.concat(r.rare).forEach(s=>{where[s]=where[s]||r;}));
  const keys=Object.keys(SP),seen=keys.filter(k=>S.dex[k]&&S.dex[k].seen).length,caught=keys.filter(k=>S.dex[k]&&S.dex[k].caught).length;
  openPanel('Pokédex',`<p>Seen <b>${seen}</b> · Caught <b>${caught}</b> / ${keys.length} · Region badges: ${REGS.map(r=>S.badges[r.id]?'🏅'+r.key:'').join(' ')||'none yet'} ${S.legend.mewtwo||S.legend.zapdos||S.legend.articuno||S.legend.moltres?'· Legendaries: '+LEGENDS.filter(l=>S.legend[l]).map(l=>SP[l].n).join(', '):''}</p><div class="grid">${keys.map(k=>{const d=S.dex[k],s=d&&d.seen,c=d&&d.caught,r=where[k];
    return `<div class="card">${sp(k,false,48,false,!s)}<br><b>${s?SP[k].n:'???'}</b> ${c?'✅':s?'👁':''}<br>${s?typeTag(SP[k].t):''}<br><small class="mut">${s?(r?r.name+'<br>📘 '+r.topic:'Trainers / special'):''}</small></div>`;}).join('')}</div>`);}
/* ---- trainer card ---- */
function openCard(){
  const ts=totalStars(),acc=r=>{const t=S.topic[r.id];return t&&t.a?Math.round(100*t.c/t.a)+'% ('+t.c+'/'+t.a+')':'—';};
  const dexC=Object.keys(SP).filter(k=>S.dex[k]&&S.dex[k].caught).length;
  openPanel('Trainer Card',`<div class="row" style="align-items:flex-start"><div style="background:#fff2;border-radius:12px;padding:8px;text-align:center">${ashSvg(96)}<br><b>Ash Ketchum</b><br>Pallet Town</div><div style="flex:1;min-width:220px">
   <div>Trainer Lv <b>${trainerLevel()}</b> · ★ <b>${ts}/18</b> ${S.master?'· 🏆 Master Trainer':''}${S.ng?` · NG+${S.ng}`:''}</div><div>Pokédex: <b>${dexC}</b> caught · Streak: <b>${S.streak}</b> (best ${S.bestStreak})</div><div>Gym badges: ${REGS.map(r=>S.bossDone[r.id]?'🏅':'⚪').join(' ')} ${Object.keys(S.garyDone).length?'· Gary beaten ×'+Object.keys(S.garyDone).length:''}</div><div>Play time: ${fmtTime(S.play+(Date.now()-playStart)/1000)} · Coins 🪙 ${fmt(S.coins)}</div><div>Questions: ${S.totalOK}/${S.totalQ} correct</div></div></div>
   <table><tr><th>Region</th><th>Topic</th><th>Stars</th><th>Accuracy</th></tr>${REGS.map(r=>`<tr><td>${r.name}</td><td>${r.topic}</td><td>${stars(starsOf(r.id))}</td><td>${acc(r)}</td></tr>`).join('')}</table>
   ${S.master?`<p><button class="btn gold" onclick="newGamePlus()">New Game+ (reset stars, keep Pokédex & party, harder questions)</button></p>`:''}`);}
async function newGamePlus(){const i=await choice('Start New Game+? Star progress resets; Pokédex and party are kept.',['Yes, begin NG+','Cancel']);if(i!==0)return;S.ng++;S.q={};S.queue={};S.stars={};S.master=false;S.bossDone={};S.garyDone={};S.beaten={};S.items={};S.legend={};saveGame();closePanel();loadRegion('pallet',11,6);say(`New Game+ ${S.ng}! Generators now use harder parameters. Earn 18 stars again!`);}
/* ---- region map ---- */
const unlocked=r=>r.i===0||starsOf(REGS[r.i-1].id)>=3;
function openRegionMap(sign=false){return openPanel(sign?'Region Map (signpost)':'Region Map — Fly',`<p class="mut">${sign?'Choose a region to travel to. Each unlocks when you finish the question cycle (★★★) in the previous region.':'Fly to any region you have visited.'}</p><div class="grid"><div class="card"><b>Pallet Town</b><br>Safe zone<br><button class="btn sm" onclick="travel('pallet')">Go</button></div>${REGS.map(r=>{const u=unlocked(r),v=S.visited[r.id],can=sign?u:v;return `<div class="card ${S.region===r.id?'sel':''}"><b>${r.name}</b><br><small>${r.topic}</small><br>${stars(starsOf(r.id))}<br>${can?`<button class="btn sm" onclick="travel('${r.id}')">${v?'Fly':'Travel'}</button>`:u?'<small class="mut">Not visited</small>':`<small class="mut">🔒 finish the cycle in ${REGS[r.i-1].name}</small>`}</div>`;}).join('')}</div>`);}
async function travel(rid){closePanel();const first=!S.visited[rid];loadRegion(rid);if(first&&REG[rid])await say([{w:REG[rid].name,t:`Welcome! Topic: ${REG[rid].topic}. Defeat trainers, catch Pokémon, and beat ${REG[rid].boss.n} at the far end. Each correct answer powers your moves!`}]);}
/* ---- shop ---- */
function openShop(){return openPanel('Poké Mart',shopHTML());}
function shopHTML(){return `<div class="row">You have <b>🪙 ${fmt(S.coins)}</b></div><table>${SHOP.map(s=>`<tr><td>${s[3]} ${s[1]}</td><td>🪙 ${s[2]}</td><td class="mut">owned ${S.inv[s[0]]||0}</td><td><button class="btn sm" ${S.coins<s[2]?'disabled':''} onclick="buy('${s[0]}',${s[2]})">Buy</button></td></tr>`).join('')}</table>`;}
function buy(k,p){if(S.coins<p)return;S.coins-=p;S.inv[k]+=k==='hint'?5:1;sfx('pick');setPanel('Poké Mart',shopHTML());updateHUD();saveGame();}
/* ---- lab ---- */
function openLab(){return openPanel("Oak's Lab",`<p>Professor Oak: "Welcome, Ash! Master all six regions' math to earn ★ 18/18."</p><div class="grid"><button class="btn" onclick="openDex()">Pokédex</button><button class="btn" onclick="openParty()">Change party</button><button class="btn" onclick="openBox()">PC Box</button><button class="btn" onclick="openCard()">Star board / Trainer Card</button><button class="btn" onclick="closePanel();oakTalk()">Ask Oak for a hint</button></div><h4>★ Star board</h4><table>${REGS.map(r=>`<tr><td>${r.name}</td><td>${stars(starsOf(r.id))}</td><td class="mut">${(()=>{const g=regProgress(r.id);return g.n+'/'+g.t+' cut out · pass '+g.pass;})()}</td></tr>`).join('')}</table>`);}
/* ---- settings ---- */
function openSettings(){openPanel('Settings',settingsHTML());}
function settingsHTML(){return `<div class="row"><label><input type="checkbox" ${S.set.mute?'checked':''} onchange="S.set.mute=this.checked;updateHUD();cmSync()"> Mute music</label>
 <label><input type="checkbox" ${S.set.timer?'checked':''} onchange="S.set.timer=this.checked"> 45-second question timer</label>
 <label><input type="checkbox" ${S.set.fx===false?'':'checked'} onchange="S.set.fx=this.checked;applyFX();saveGame()"> Cinematic post-processing (bloom, grading, MSAA)</label>
 <label><input type="checkbox" ${S.set.ao===false?'':'checked'} onchange="S.set.ao=this.checked;applyFX();saveGame()"> Ambient occlusion (SSAO)</label>
 <label><input type="checkbox" ${S.set.cb?'checked':''} onchange="S.set.cb=this.checked;updateHUD()"> Color-blind friendly</label>
 <label>Text size <select onchange="S.set.text=+this.value;updateHUD()"><option value="1" ${S.set.text==1?'selected':''}>Small</option><option value="2" ${S.set.text==2?'selected':''}>Normal</option><option value="3" ${S.set.text==3?'selected':''}>Large</option></select></label></div>
 <h4>Your own music</h4><p class="mut">Pick one or more audio files from your computer (mp3, m4a, wav...). They play as a shuffled playlist instead of the built-in music. Files stay only on this device (never uploaded, never part of the game). Hold Cmd/Ctrl to select several. ${CM.names.length?`Loaded: <b>${CM.names.length}</b> track(s). Now: <b>${esc(CM.name)}</b>`:''}</p><div class="row"><input type="file" accept="audio/*" multiple onchange="cmPick(this)"> <button class="btn" onclick="cmNext()">Next track ⏭</button> <button class="btn" onclick="cmReset()">Use built-in music</button> <label>Volume <input type="range" min="0" max="100" value="${CM.el?Math.round(CM.el.volume*100):55}" oninput="if(CM.el)CM.el.volume=this.value/100"></label></div>
 <h4>Import Questions (JSON)</h4><p class="mut">Paste an array like <code>[{"id":"X1","region":"forest","level":1,"type":"custom","text":"...","options":["a","b","c","d"] (2–5 options),"answerIndex":0,"explanation":"..."}]</code>. Regions: ${REGS.map(r=>r.id).join(', ')}. Math: use $...$ (KaTeX). Source: cglab.ca/~morin/teaching/2804/finalexamprep.html</p><textarea id="qjson"></textarea><div class="row"><button class="btn" onclick="importQs()">Import</button><span class="mut">${CUSTOM.length} custom question(s) loaded</span><button class="btn red sm" onclick="CUSTOM=[];saveGame();setPanel('Settings',settingsHTML())">Clear custom</button></div>
 <h4>Save code</h4><textarea id="scode" placeholder="Export shows your code here; paste a code and Import to restore"></textarea><div class="row"><button class="btn" onclick="$('scode').value=exportCode()">Export</button><button class="btn" onclick="if(importCode($('scode').value)){toast('Save imported!');closePanel();loadRegion(S.region,S.x,S.y)}else toast('Invalid save code.')">Import</button></div>
 <h4>Danger zone</h4><button class="btn red" onclick="resetSave()">Reset save</button> <button class="btn" onclick="toast(selfTest(20)?'Generator issues - see console':'All generators verified ✔')">Run generator self-test</button>`;}
function importQs(){try{let a=JSON.parse($('qjson').value);if(!Array.isArray(a))a=[a];let n=0;for(const q of a){
    if(!q||typeof q.id!=='string'||!REG[q.region]||![1,2,3].includes(q.level)||typeof q.text!=='string'||!Array.isArray(q.options)||q.options.length<2||q.options.length>5||!Number.isInteger(q.answerIndex)||q.answerIndex<0||q.answerIndex>=q.options.length)throw new Error('Bad question: '+JSON.stringify(q).slice(0,60));
    if(new Set(q.options).size!==q.options.length)throw new Error('Duplicate options in '+q.id);CUSTOM=CUSTOM.filter(c=>c.id!==q.id);CUSTOM.push({id:q.id,region:q.region,level:q.level,type:q.type||'custom',text:q.text,options:q.options.map(String),answerIndex:q.answerIndex,explanation:q.explanation||''});n++;}
    saveGame();toast(n+' question(s) imported!');setPanel('Settings',settingsHTML());}catch(e){toast('Import failed: '+e.message);}}
async function resetSave(){const i=await choice('Really erase ALL progress?',['Yes, reset everything','No']);if(i!==0)return;try{localStorage.removeItem(SAVE_KEY);}catch(e){}S=newState();CUSTOM=[];closePanel();toTitle(true);}
/* ---- study mode ---- */
function openStudy(){openPanel('Study Mode',`<p class="mut">Practice any region with no battles. Explanations always shown; formula sheet is free. Stars are unaffected, but accuracy is tracked.</p><div class="row">Region <select id="strg">${REGS.map(r=>`<option value="${r.id}">${r.name} — ${r.topic}</option>`).join('')}</select><select id="stlv" style="display:none"><option value="0">All</option></select> Questions <select id="stn"><option>5</option><option selected>10</option><option>20</option></select></div><button class="btn gold" onclick="runStudy()">Start</button>`);}
async function runStudy(){
  const rid=$('strg').value,lv=+$('stlv').value,n=+$('stn').value;closePanel();let ok=0;
  for(let i=0;i<n;i++){const s=wpick(seedsOf(rid,lv),typeWeight),q=seedQuestion(s);
    const r=await askQ({q,counts:false,explainAll:true,freeSheet:true,coins:false,noTimer:false});if(r.correct)ok++;}
  await say(`Study session done: ${ok}/${n} correct (${Math.round(100*ok/n)}%).`);
}
/* ---- daily challenge ---- */
const todayStr=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
/* ---- rematches ---- */
function openRematch(){
  const rows=[];REGS.forEach(r=>{if(S.bossDone[r.id])rows.push(`<tr><td>${r.boss.n}</td><td>${r.name}</td><td><button class="btn sm" onclick="rematch('${r.id}','boss')">Rematch</button></td></tr>`);if(S.garyDone[r.id])rows.push(`<tr><td>${r.gary.n||'Gary Oak'}</td><td>${r.name}</td><td><button class="btn sm" onclick="rematch('${r.id}','gary')">Rematch</button></td></tr>`);});
  return openPanel('Rematch Board',`<p class="mut">Gym leaders, Team Rocket and Gary return with teams scaled to your party (avg Lv ${partyAvg()}).</p><table>${rows.join('')||'<tr><td>Beat a boss first!</td></tr>'}</table>`);}
async function rematch(rid,who){
  closePanel();const R=REG[rid],b=who==='boss'?R.boss:R.gary,nm=who==='boss'?R.boss.n:(R.gary.n||'Gary Oak');
  LOCK=true;const res=await startBattle({kind:'trainer',boss:true,region:rid,trainer:nm,foes:b.team.map(([s])=>({sp:s,lvl:partyAvg()+3+R.i})),hpMul:1.3,qLevel:qLevelFor(rid),reward:120+R.i*40,intro:`${nm} accepts your rematch!`});
  if(res.won&&b.rocket)await blastOff();LOCK=false;
}
/* ---- endless mode ---- */
function openEndless(){const hi=S.endless.hi;return openPanel('Endless Arena',`<p>Infinite waves mixing all 6 topics at Master difficulty. Wild Pokémon get stronger each wave. If your whole party faints, the run ends and your score is recorded. Your Pokémon heal 40% between waves.</p><table><tr><th>#</th><th>Score</th><th>Waves</th><th>Date</th></tr>${hi.map((h,i)=>`<tr><td>${i+1}</td><td>${h.score}</td><td>${h.wave}</td><td>${h.date}</td></tr>`).join('')||'<tr><td colspan=4 class="mut">No runs yet</td></tr>'}</table><button class="btn gold" onclick="closePanel();endlessRun()">Start run</button>`);}
async function endlessRun(){
  LOCK=true;let wave=1,score=0;const pool=Object.keys(SP).filter(k=>!LEGENDS.includes(k));S.party.forEach(m=>m.hp=Math.max(m.hp,Math.floor(m.maxhp*.5)));
  for(;;){
    const n=1+Math.floor(wave/5),foes=Array.from({length:Math.min(n,4)},()=>({sp:pick(pool),lvl:Math.max(10,partyAvg())+wave*2}));
    const res=await startBattle({kind:'endless',qmode:'endless',region:'victory',foes,wave,dmgMul:1+wave*.05,hpMul:1+wave*.06,counts:false,noBlackout:true,intro:`Wave ${wave}! Score ${score}`});
    if(!res.won)break;score+=wave*100;wave++;S.party.forEach(m=>{if(m.hp>0)m.hp=Math.min(m.maxhp,m.hp+Math.round(m.maxhp*.4));});S.coins+=10*wave;updateHUD();
    if(!S.party.some(m=>m.hp>0))break;}
  S.party.forEach(m=>m.hp=m.maxhp);S.endless.hi.push({score,wave:wave-1,date:todayStr()});S.endless.hi.sort((a,b)=>b.score-a.score);S.endless.hi=S.endless.hi.slice(0,10);saveGame();updateHUD();
  await say(`Endless run over! Waves cleared: ${wave-1} · Score: ${score}`);LOCK=false;
}
/* ---- title & intro ---- */
function toTitle(fresh){saveGame();$('panel').classList.add('hide');$('battle').classList.add('hide');const t=$('title');t.classList.remove('hide');
  t.innerHTML=`<div>${ashSvg(80)}</div><h1>POKÉMON</h1><h2>ASH'S DISCRETE MATH JOURNEY</h2><div class="mut">Counting · Pigeonhole · Recursion · Probability · Random Variables · Probabilistic Method</div>
  <div class="menu">${hasSave()&&!fresh?'<button class="btn gold" id="tcont">▶ Continue</button>':''}<button class="btn" id="tnew">New Game</button><button class="btn" id="tstudy">Study Mode</button><button class="btn" id="tset">Settings</button></div><div class="mut" style="font-size:.75em">Original sprites are emoji/CSS shapes · KaTeX math via cdnjs</div>`;
  const c=$('tcont');if(c)c.onclick=()=>{auInit();loadGame();t.classList.add('hide');setFollower();loadRegion(S.region||'pallet',S.x,S.y);updateHUD();};
  $('tnew').onclick=async()=>{auInit();if(hasSave()&&!fresh){const i=await choice('Start a new game? This overwrites your save.',['New game','Cancel']);if(i!==0)return;}S=newState();CUSTOM=[];t.classList.add('hide');intro();};
  $('tstudy').onclick=()=>{auInit();loadGame();openStudy();};$('tset').onclick=()=>{auInit();loadGame();openSettings();};
}
async function intro(){
  loadRegion('pallet');LOCK=true;
  await say([{w:'Professor Oak',t:"Ah, Ash Ketchum! Right on time, here in Pallet Town. Today you begin your journey as a Pokémon Trainer!"},{w:'Professor Oak',t:"I'm giving you a Pikachu (Lv 5) and a Pokédex. You also get 5 Poké Balls, 3 Potions and 100 coins."},
   {w:'Professor Oak',t:"Your goal: earn 3 stars on every region by mastering its math. Then keep going forever."},
   {w:'Professor Oak',t:"Each move you use needs a correct answer. Mastering a question means answering it right once; wrong answers come back later. Wrong answers come back with full explanations."},
   {w:'Professor Oak',t:"Walk the road north to Viridian Forest (Counting) — its gym awaits. Beat a gym leader, master the math, and the next district unlocks. Good luck, Ash!"}]);
  const pk=mkMon('pikachu',5,{shiny:false});addMon(pk);dexCatch('pikachu');dexSeen('pikachu');S.introDone=true;sfx('catch');
  await say('Ash received Pikachu! (Lv 5)  Received the Pokédex!');setFollower();LOCK=false;updateHUD();saveGame();
}
/* ---- boot ---- */
function boot(){
  resize();initFX();buildWorld();loadGame();toTitle();updateHUD();
  requestAnimationFrame(loop);setInterval(()=>{if($('title').classList.contains('hide'))saveGame();},15000);
  addEventListener('beforeunload',saveGame);
  document.addEventListener('pointerdown',()=>{auInit();if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume();if(!AU.iv&&$('title').classList.contains('hide'))music(S.region);},{once:false});
}
boot();
</script>
</body>
</html>
