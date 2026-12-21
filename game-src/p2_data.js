'use strict';
/* =====================================================================
   POKÉMON: ASH'S DISCRETE MATH JOURNEY
   Sections: DATA, QUESTIONS, STATE, ENGINE, BATTLE, UI, AUDIO, SAVE
   ===================================================================== */

/* ============================ DATA ================================== */
const TCOL={normal:'#a8a878',fire:'#f08030',water:'#6890f0',grass:'#78c850',electric:'#f8d030',psychic:'#f85888',rock:'#b8a038',bug:'#a8b820',dragon:'#7038f8',ghost:'#705898',flying:'#a890f0',poison:'#a040a0',ground:'#e0c068',ice:'#98d8d8',fighting:'#c03028'};
// EFF[attackType] = [superEffectiveAgainst[], notVeryEffectiveAgainst[]]
const EFF={fire:[['grass','bug','ice'],['fire','water','rock','dragon']],water:[['fire','rock','ground'],['water','grass','dragon']],
grass:[['water','rock','ground'],['fire','grass','poison','flying','bug','dragon']],electric:[['water','flying'],['electric','grass','dragon','ground']],
psychic:[['fighting','poison'],['psychic']],rock:[['fire','flying','bug','ice'],['fighting','ground']],bug:[['grass','psychic'],['fire','fighting','poison','flying','ghost']],
dragon:[['dragon'],[]],ghost:[['ghost','psychic'],['normal']],flying:[['grass','fighting','bug'],['electric','rock']],poison:[['grass'],['poison','ground','rock','ghost']],
ground:[['fire','electric','poison','rock'],['grass','bug','flying']],ice:[['grass','ground','flying','dragon'],['fire','water','ice']],
fighting:[['normal','rock','ice'],['poison','flying','psychic','bug','ghost']],normal:[[],['rock']]};
const IMM={normal:['ghost'],ghost:['normal'],fighting:['ghost'],electric:['ground'],ground:['flying'],poison:[],psychic:[]};
function effMul(a,d){const e=EFF[a];if(!e)return 1;if(IMM[a]&&IMM[a].includes(d))return 0;if(e[0].includes(d))return 2;if(e[1].includes(d))return .5;return 1;}
// MOVES[name] = [type, power]
const MOVES={'Tackle':['normal',35],'Quick Attack':['normal',42],'Body Slam':['normal',65],'Hyper Beam':['normal',90],
'Ember':['fire',40],'Flamethrower':['fire',70],'Fire Blast':['fire',95],'Water Gun':['water',40],'Bubble Beam':['water',60],'Surf':['water',78],'Hydro Pump':['water',95],
'Vine Whip':['grass',40],'Razor Leaf':['grass',58],'Solar Beam':['grass',88],'Thunder Shock':['electric',40],'Thunderbolt':['electric',72],'Thunder':['electric',92],
'Confusion':['psychic',45],'Psybeam':['psychic',62],'Psychic':['psychic',88],'Rock Throw':['rock',45],'Rock Slide':['rock',72],'Rollout':['rock',90],
'Bug Bite':['bug',38],'Pin Missile':['bug',58],'Signal Beam':['bug',70],'Dragon Rage':['dragon',45],'Dragon Claw':['dragon',72],'Outrage':['dragon',95],
'Lick':['ghost',38],'Night Shade':['ghost',58],'Shadow Ball':['ghost',75],'Gust':['flying',40],'Wing Attack':['flying',58],'Drill Peck':['flying',82],
'Poison Sting':['poison',38],'Acid':['poison',50],'Sludge Bomb':['poison',75],'Mud Slap':['ground',38],'Dig':['ground',68],'Earthquake':['ground',92],
'Ice Shard':['ice',40],'Ice Beam':['ice',72],'Blizzard':['ice',95],'Low Kick':['fighting',45],'Karate Chop':['fighting',58],'Cross Chop':['fighting',85]};
// TIER[type] = [move unlocked at start, at Lv8, at Lv20]
const TIER={normal:['Quick Attack','Body Slam','Hyper Beam'],fire:['Ember','Flamethrower','Fire Blast'],water:['Water Gun','Bubble Beam','Surf'],grass:['Vine Whip','Razor Leaf','Solar Beam'],
electric:['Thunder Shock','Thunderbolt','Thunder'],psychic:['Confusion','Psybeam','Psychic'],rock:['Rock Throw','Rock Slide','Rollout'],bug:['Bug Bite','Pin Missile','Signal Beam'],
dragon:['Dragon Rage','Dragon Claw','Outrage'],ghost:['Lick','Night Shade','Shadow Ball'],flying:['Gust','Wing Attack','Drill Peck'],poison:['Poison Sting','Acid','Sludge Bomb'],
ground:['Mud Slap','Dig','Earthquake'],ice:['Ice Shard','Ice Beam','Blizzard'],fighting:['Low Kick','Karate Chop','Cross Chop']};
const MOVE_LV=[1,1,8,20];
function movesFor(m){const sp=SP[m.sp],t=TIER[sp.t];const all=['Tackle',t[0],t[1],t[2]];return all.map((n,i)=>m.lvl>=MOVE_LV[i]?n:null);}

// species: key:[name,type,baseHP,emoji,color]
const SPD={caterpie:['Caterpie','bug',45,'🐛','#7cc24a'],metapod:['Metapod','bug',50,'🥒','#5aa832'],butterfree:['Butterfree','bug',60,'🦋','#b48be0'],weedle:['Weedle','bug',40,'🐛','#c9a227'],kakuna:['Kakuna','bug',45,'🥚','#d8b830'],beedrill:['Beedrill','bug',65,'🐝','#e8c020'],
pidgey:['Pidgey','flying',40,'🐦','#c89868'],pidgeotto:['Pidgeotto','flying',63,'🦅','#b8844c'],pikachu:['Pikachu','electric',35,'🐭','#f6d33c'],raichu:['Raichu','electric',60,'⚡','#f0a030'],
geodude:['Geodude','rock',40,'🪨','#9a8a6a'],graveler:['Graveler','rock',55,'🪨','#8a7a5a'],onix:['Onix','rock',35,'🐍','#7a7a7a'],zubat:['Zubat','poison',40,'🦇','#6a5acd'],golbat:['Golbat','poison',75,'🦇','#5a4abd'],
paras:['Paras','bug',35,'🍄','#e86a3a'],clefairy:['Clefairy','normal',70,'🌙','#f4a8c8'],kabuto:['Kabuto','rock',30,'🐚','#a07840'],ekans:['Ekans','poison',35,'🐍','#9a58b8'],arbok:['Arbok','poison',60,'🐍','#8a3aa8'],
koffing:['Koffing','poison',40,'☁️','#9a7ac8'],weezing:['Weezing','poison',65,'☁️','#7a5ab0'],meowth:['Meowth','normal',40,'🐱','#e8d8a8'],rattata:['Rattata','normal',30,'🐀','#9a68b8'],
voltorb:['Voltorb','electric',40,'🔴','#e04040'],magnemite:['Magnemite','electric',25,'🧲','#a8b8c8'],magneton:['Magneton','electric',50,'🧲','#8898b8'],electabuzz:['Electabuzz','electric',65,'🟡','#f0d020'],zapdos:['Zapdos','electric',90,'🦅','#f8e040'],
abra:['Abra','psychic',25,'🔮','#d8a840'],kadabra:['Kadabra','psychic',40,'🥄','#c89830'],alakazam:['Alakazam','psychic',55,'🧙','#b88820'],gastly:['Gastly','ghost',30,'👻','#6a4a9a'],haunter:['Haunter','ghost',45,'👻','#5a3a8a'],gengar:['Gengar','ghost',60,'😈','#4a2a7a'],
mrmime:['Mr. Mime','psychic',40,'🤡','#f088a8'],drowzee:['Drowzee','psychic',60,'😴','#d8b858'],staryu:['Staryu','water',30,'⭐','#c89848'],starmie:['Starmie','water',60,'🌟','#a870d8'],psyduck:['Psyduck','water',50,'🦆','#f0d048'],
seel:['Seel','water',65,'🦭','#e0e8f0'],dewgong:['Dewgong','water',90,'🦭','#c8d8f0'],slowpoke:['Slowpoke','water',90,'🦥','#f088a0'],magikarp:['Magikarp','water',20,'🐟','#e87838'],gyarados:['Gyarados','water',95,'🐉','#3a78d8'],
lapras:['Lapras','water',130,'🦕','#58a8e8'],articuno:['Articuno','ice',90,'❄️','#a8e8f8'],dratini:['Dratini','dragon',41,'🐍','#78a8f0'],dragonair:['Dragonair','dragon',61,'🐉','#5888e0'],dragonite:['Dragonite','dragon',91,'🐲','#e8a838'],
machoke:['Machoke','fighting',80,'💪','#8898b0'],moltres:['Moltres','fire',90,'🔥','#f87020'],mewtwo:['Mewtwo','psychic',106,'🧬','#d8c8e8'],rhydon:['Rhydon','ground',105,'🦏','#8a8a98'],arcanine:['Arcanine','fire',90,'🐕','#f88830'],
exeggutor:['Exeggutor','grass',95,'🌴','#8ac848'],blastoise:['Blastoise','water',79,'🐢','#4888d0']};
const SP={};for(const k in SPD){const a=SPD[k];SP[k]={k,n:a[0],t:a[1],hp:a[2],e:a[3],c:a[4]};}
// evolutions: lvl-based or stone-based
const EVO={caterpie:{to:'metapod',lvl:7},metapod:{to:'butterfree',lvl:10},weedle:{to:'kakuna',lvl:7},kakuna:{to:'beedrill',lvl:10},pidgey:{to:'pidgeotto',lvl:18},pikachu:{to:'raichu',stone:'thunder'},
geodude:{to:'graveler',lvl:25},zubat:{to:'golbat',lvl:22},ekans:{to:'arbok',lvl:22},koffing:{to:'weezing',lvl:35},magnemite:{to:'magneton',lvl:30},abra:{to:'kadabra',lvl:16},kadabra:{to:'alakazam',lvl:28},
gastly:{to:'haunter',lvl:25},haunter:{to:'gengar',lvl:38},seel:{to:'dewgong',lvl:34},staryu:{to:'starmie',stone:'water'},magikarp:{to:'gyarados',lvl:20},dratini:{to:'dragonair',lvl:20},dragonair:{to:'dragonite',lvl:35}};
const LEGENDS=['zapdos','articuno','moltres','mewtwo'];

// Regions. lv = base enemy level. Each has palette, wild lists, trainers, boss, gary.
const REGS=[
{id:'forest',name:'Viridian Forest',topic:'Counting',key:'C',bg:'',theme:'',lv:[3,7],pal:{f:'#b89a5a',f2:'#a98a4c',w:'#1f5a22',w2:'#2f7a30',g:'#3d9a2e',acc:'#7ed957',sky:'#143d18'},dec:'tree',
 wild:['caterpie','weedle','pidgey','pikachu','metapod','kakuna','rattata','meowth','paras','ekans'],rare:['butterfree','beedrill','pidgeotto'],landmark:'The Combination Tree',tone:{scale:[0,2,4,7,9],base:196,bpm:120},
 trainers:[{n:'Bug Catcher Rick',team:[['caterpie',4],['weedle',4]],line:"My bugs choose themselves — how many ways, though?"},{n:'Bug Catcher Doug',team:[['metapod',5],['kakuna',5]],line:"Order matters... sometimes!"},{n:'Lass Anna',team:[['pidgey',5],['rattata',4]],line:"Let's count wins together!"},
  {n:'Youngster Joey',team:[['rattata',5]],line:"My Rattata is in the top percentage of Rattata!"},{n:'Camper Liam',team:[['pikachu',5],['weedle',5]],line:"Pick 3 from 10 — can you?"}],
 boss:{n:'Brock',team:[['geodude',8],['onix',10]],intro:"I'm Brock, the Pewter Gym Leader! My resolve is as hard as a rock — and my counting is exact!",win:"Impressive. You really know your combinations!"},
 gary:{team:[['pidgeotto',9],['kadabra',8]]}},
{id:'moon',name:'Mt. Moon',topic:'Pigeonhole & Ramsey',key:'P',bg:'cave',lv:[9,14],pal:{f:'#6b6580',f2:'#5e5875',w:'#2a2438',w2:'#3d3552',g:'#4a7a8a',acc:'#9ae0ff',sky:'#0c0a16'},dec:'crystal',
 wild:['zubat','geodude','paras','clefairy','onix','golbat','graveler','ekans','rattata'],rare:['kabuto','rhydon'],landmark:'The Fossil Chamber',tone:{scale:[0,3,5,7,10],base:147,bpm:90},
 trainers:[{n:'Hiker Marcos',team:[['geodude',10],['onix',11]],line:"Too many rocks, not enough holes!"},{n:'Super Nerd Miguel',team:[['clefairy',11],['zubat',10]],line:"Among 13 of us, two share a birthday."},{n:'Rocket Grunt',team:[['rattata',11],['zubat',12]],line:"Hand over your Pokémon!"},
  {n:'Lass Dana',team:[['paras',11],['clefairy',11]],line:"Mt. Moon sparkles with pigeons... and holes."},{n:'Hiker Ron',team:[['geodude',12],['geodude',12]],line:"Two of the same — guaranteed!"}],
 boss:{n:'Jessie & James',team:[['arbok',15],['weezing',15]],intro:"Prepare for trouble! — Make it double! — To protect the world from devastation... and steal your Pikachu!",win:"We're blasting off again!!!",rocket:true},
 gary:{team:[['pidgeotto',16],['alakazam',16]]}},
{id:'plant',name:'Kanto Power Plant',topic:'Recursion',key:'R',bg:'elec',lv:[14,19],pal:{f:'#7a7a74',f2:'#6c6c66',w:'#3a3a40',w2:'#55555e',g:'#a8a030',acc:'#ffe84a',sky:'#1a1a12'},dec:'pipe',
 wild:['voltorb','magnemite','pikachu','electabuzz','koffing','meowth','rattata','geodude'],rare:['magneton','raichu','weezing'],landmark:'The Recursive Hall',tone:{scale:[0,2,3,7,8],base:165,bpm:150},
 trainers:[{n:'Engineer Baily',team:[['voltorb',15],['magnemite',16]],line:"To understand recursion, first understand recursion."},{n:'Gentleman Tucker',team:[['pikachu',16],['electabuzz',17]],line:"f(n) = f(n-1) + f(n-2)!"},{n:'Worker Ned',team:[['magnemite',16],['magnemite',16]],line:"T(n)=T(n-1)+2 — shocking, I know!"},
  {n:'Scientist Lex',team:[['voltorb',17],['magneton',18]],line:"My generators spiral like Fibonacci."},{n:'Rocker Dee',team:[['electabuzz',18]],line:"Base case: I never lose!"}],
 boss:{n:'Lt. Surge',team:[['raichu',21],['electabuzz',21],['magneton',23]],intro:"Hey, kid! I'm Lt. Surge — recursion is electrifying!",win:"You shocked me! Base case reached."},
 gary:{team:[['pidgeotto',20],['kadabra',20],['rhydon',21]]}},
{id:'saffron',name:'Saffron City & Silph Co.',topic:'Probability',key:'Pr',bg:'city',lv:[19,24],pal:{f:'#c8b0d8',f2:'#b89cc8',w:'#4a2a6a',w2:'#6a3a8a',g:'#d868b8',acc:'#ff8cff',sky:'#2a1038'},dec:'wall',
 wild:['abra','kadabra','gastly','haunter','mrmime','drowzee','koffing','meowth','clefairy','psyduck'],rare:['alakazam','gengar'],landmark:'Silph Co. Teleport Pads',tone:{scale:[0,4,5,7,11],base:185,bpm:110},
 trainers:[{n:'Psychic Tim',team:[['abra',20],['drowzee',21]],line:"I foresaw this at probability 1/6."},{n:'Channeler Hope',team:[['gastly',21],['haunter',22]],line:"The odds are... ghostly."},{n:'Juggler Kirk',team:[['mrmime',22],['drowzee',21]],line:"Two dice, one fate!"},
  {n:'Gamer Lenny',team:[['kadabra',22],['gastly',21]],line:"Fair coin, fair fight."},{n:'Rocket Executive',team:[['koffing',22],['arbok',22]],line:"Team Rocket always beats the odds!"}],
 boss:{n:'Sabrina',team:[['kadabra',26],['mrmime',27],['alakazam',29]],intro:"I had a vision of your arrival. P(you lose) = high.",win:"Your intuition for probability is real."},
 gary:{team:[['pidgeotto',27],['alakazam',28],['arcanine',28]]}},
{id:'seafoam',name:'Seafoam Islands',topic:'Random Variables',key:'RV',bg:'sea',lv:[23,28],pal:{f:'#bfe4f0',f2:'#a8d4e8',w:'#1a5a9a',w2:'#2a78c0',g:'#5cc8e0',acc:'#aef',sky:'#0a2a4a'},dec:'ice',
 wild:['staryu','psyduck','seel','dewgong','slowpoke','magikarp','zubat','golbat','geodude'],rare:['lapras','starmie','gyarados'],landmark:'The Fishing Dock',tone:{scale:[0,2,4,6,9],base:175,bpm:100},
 trainers:[{n:'Swimmer Joe',team:[['staryu',24],['seel',24]],line:"E[splash] = 1 splash per wave."},{n:'Fisher Ted',team:[['magikarp',22],['psyduck',25]],line:"Expected wait for a bite? Too long!"},{n:'Sailor Pete',team:[['slowpoke',25],['dewgong',27]],line:"Linearity of expectation, matey!"},
  {n:'Swimmer Amy',team:[['psyduck',25],['staryu',26]],line:"Binomial(10, 0.3) — three wins!"},{n:'Fisher Kay',team:[['magikarp',24],['lapras',27]],line:"Geometric luck!"}],
 boss:{n:'Misty',team:[['starmie',30],['psyduck',28],['gyarados',32]],intro:"My policy is an all-out water attack! Expected outcome: you lose!",win:"Whoa! You beat the expected value!"},
 gary:{team:[['pidgeotto',31],['alakazam',32],['blastoise',33]]}},
{id:'victory',name:'Victory Road & Indigo Plateau',topic:'Probabilistic Method',key:'PM',bg:'road',lv:[27,34],pal:{f:'#9a6a3a',f2:'#8a5a2c',w:'#4a1812',w2:'#7a2a1a',g:'#c88a2a',acc:'#ffd54a',sky:'#2a0a08'},dec:'rock',
 wild:['dratini','dragonair','machoke','graveler','golbat','onix','arcanine','exeggutor','rhydon'],rare:['dragonite','blastoise'],landmark:'The Elite Hall',tone:{scale:[0,2,3,5,7,8,10],base:131,bpm:130},
 trainers:[{n:'Ace Trainer Cole',team:[['dratini',28],['machoke',29]],line:"If the average is high, someone is high!"},{n:'Cool Trainer Zia',team:[['graveler',29],['golbat',30]],line:"Pr(E)>0 ⇒ E exists."},{n:'Dragon Tamer Ryu',team:[['dragonair',31],['dratini',29]],line:"Existence without construction!"},
  {n:'Black Belt Ken',team:[['machoke',31],['graveler',30]],line:"Union bound, meet my fist!"},{n:'Ace Trainer Rae',team:[['golbat',30],['dragonair',32]],line:"Random colorings fear me."}],
 boss:{n:'Lance',team:[['dragonair',35],['gyarados',36],['dragonite',38]],intro:"I am Lance, master of dragons — and of existence proofs!",win:"Hmm. You exist as a champion. Pr>0 indeed."},
 gary:{n:'Champion Gary Oak',team:[['pidgeotto',36],['alakazam',37],['rhydon',37],['arcanine',38],['exeggutor',37],['blastoise',40]]}}
];
const REG={};REGS.forEach((r,i)=>{r.i=i;REG[r.id]=r;});
const LEGEND_AT={plant:'zapdos',seafoam:'articuno',victory:'moltres'};

// Shop. cat: ball|heal|study|stone|misc
const SHOP=[['ball','Poké Ball',20,'🔴'],['great','Great Ball',60,'🔵'],['ultra','Ultra Ball',120,'⚫'],['potion','Potion',30,'🧪'],['super','Super Potion',80,'💜'],['revive','Revive',200,'💎'],['hint','Hint Pack x5',40,'💡'],['sheetpass','Formula Sheet Pass (1 battle)',30,'📜'],
['thunder','Thunder Stone',500,'⚡'],['fire','Fire Stone',500,'🔥'],['water','Water Stone',500,'💧'],['leaf','Leaf Stone',500,'🍃'],['candy','Rare Candy',300,'🍬']];
const ITEMN={ball:'Poké Ball',great:'Great Ball',ultra:'Ultra Ball',potion:'Potion',super:'Super Potion',revive:'Revive',hint:'Hint Pack (5 hints)',sheetpass:'Formula Sheet Pass',thunder:'Thunder Stone',fire:'Fire Stone',water:'Water Stone',leaf:'Leaf Stone',candy:'Rare Candy',masterfrag:'Master Ball Fragment',ticket:'Legend Ticket'};
const ITEME={ball:'🔴',great:'🔵',ultra:'⚫',potion:'🧪',super:'💜',revive:'💎',hint:'💡',sheetpass:'📜',thunder:'⚡',fire:'🔥',water:'💧',leaf:'🍃',candy:'🍬',masterfrag:'🟣',ticket:'🎫'};

const FORMULA=`<h4>Counting</h4><p>$\\binom{n}{k}=\\frac{n!}{k!(n-k)!}$; Newton: $(x+y)^n=\\sum_k \\binom{n}{k}x^{n-k}y^k$; Pascal: $\\binom{n+1}{k}=\\binom{n}{k}+\\binom{n}{k-1}$; Vandermonde: $\\binom{m+n}{r}=\\sum_k\\binom{m}{k}\\binom{n}{r-k}$.</p>
<p>Non-negative integer solutions to $x_1+\\dots+x_k=n$: $\\binom{n+k-1}{k-1}$; to $x_1+\\dots+x_k\\le n$: $\\binom{n+k}{k}$.</p>
<h4>Pigeonhole</h4><p>Erdős–Szekeres: $n^2+1$ distinct numbers contain an increasing or decreasing subsequence of length $n+1$.</p>
<h4>Recursion</h4><p>Fibonacci: $f_0=0,f_1=1,f_n=f_{n-1}+f_{n-2}=\\frac{\\varphi^n-\\psi^n}{\\sqrt5}$, $\\varphi=\\frac{1+\\sqrt5}{2}$, $\\psi=\\frac{1-\\sqrt5}{2}$. Geometric: $\\sum x^i=\\frac1{1-x}$ for $|x|<1$. Gauss: $\\sum_{i=1}^n i=\\frac{n(n+1)}2$.</p>
<h4>Probability</h4><p>Uniform: $\\Pr(A)=|A|/|S|$; conditional: $\\Pr(A|B)=\\Pr(A\\cap B)/\\Pr(B)$; total: $\\Pr(A)=\\Pr(B)\\Pr(A|B)+\\Pr(\\bar B)\\Pr(A|\\bar B)$; independent iff $\\Pr(A\\cap B)=\\Pr(A)\\Pr(B)$.</p>
<h4>Random variables</h4><p>$E(X)=\\sum x\\Pr(X=x)$; non-negative integers: $E(X)=\\sum_{i\\ge1}\\Pr(X\\ge i)$; linearity: $E(\\sum X_i)=\\sum E(X_i)$; indicator: $E(I)=\\Pr(I=1)$. Geometric($p$): $\\Pr(G=i)=(1-p)^{i-1}p$, $E=1/p$. Binomial($n,p$): $\\Pr(B=i)=\\binom ni p^i(1-p)^{n-i}$, $E=np$. Harmonic: $\\ln n\\le H_n\\le1+\\ln n$.</p>
<h4>Probabilistic method</h4><p>$\\Pr(E)>0\\Rightarrow E\\ne\\emptyset$; for any $X$ there are $\\omega,\\omega'$ with $X(\\omega)\\ge E(X)$ and $X(\\omega')\\le E(X)$. Union bound: $\\Pr(\\bigcup A_i)\\le\\sum\\Pr(A_i)$.</p>
<p>Jaccard distance: $J(A,B)=1-\\frac{|A\\cap B|}{|A\\cup B|}$.</p>`;
