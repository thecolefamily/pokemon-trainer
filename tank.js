/* PokéTrainer fish tank: a living aquarium you stock with coins earned from practice.
   Everything it saves lives in S.aq, and every field only ever grows or is replaced by a newer copy, so it merges safely across devices:
   own {id: time bought}, sp {device: coins spent}, fb / fu {device: {food: packs bought / pieces used}},
   style, frame, lay {decor id: [x 0-1, depth 0-1]}, in [fish shown], shiny {id: true}, sh {fish already seen in the shop}, t (when style/lay/in changed). */
const TANK = (() => {
const q = s => document.querySelector(s), qa = s => [...document.querySelectorAll(s)];
const R0 = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const hex = c => [1,3,5].map(i => parseInt(c.substr(i,2),16)), toH = a => '#' + a.map(v => clampN(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
const mixC = (a, b, t) => { const x = hex(a), y = hex(b); return toH(x.map((v,i) => v + (y[i]-v)*t)); };
/* A few Showdown animations don't look like swimming (Magikarp's lies on its side flopping), so those use the Black/White animation instead. */
const USE_BW = new Set([129]);
const BW = id => SPR + 'versions/generation-v/black-white/animated/' + id + '.gif', SHOW = id => USE_BW.has(id) ? BW(id) : SPR + 'other/showdown/' + id + '.gif', SHINY = id => USE_BW.has(id) ? SPR + 'versions/generation-v/black-white/animated/shiny/' + id + '.gif' : SPR + 'other/showdown/shiny/' + id + '.gif', IPIC = n => 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/' + n + '.png';

/* ---------- the fish. req: 0 free, a number is a level, 'm' means you've met it in training, 't1'..'t4' a medal for it */
const BEH = { swim:'Swims laps around the tank', dart:'Darts around in quick bursts', eel:'Glides along in long, snaking waves', hover:'Bobs upright in the water', drift:'Pulses and drifts like a jellyfish',
  crawl:'Scuttles sideways along the sand', walk:'Wanders along the tank floor', stick:'Clings to a rock and barely budges', bottom:'Noses around near the bottom', surface:'Floats along the surface',
  big:'Cruises slowly through the back of the tank', roll:'Rolls around on the sand', puff:'Puffs up when it’s startled', burrow:'Pops up out of the sand to look around', flat:'Lies flat on the sand, then flops',
  flop:'Swims laps, and splashes about for no reason' };
/* These swim like land animals, not fish, so they're no longer sold. Anyone who bought one gets the coins back (refund()). */
const RETIRED = new Set([7,86,87,60,54,134,158,183,258,270,393,418,419,501,535,580,728,730,816]);
const FISH = [
  [129,'swim',0,0],[118,'swim',150,2],[119,'swim',400,'t1'],[60,'swim',150,3],[116,'hover',200,3],[117,'hover',450,'t1'],[230,'hover',900,'t2'],[98,'crawl',150,2],[99,'crawl',450,'t1'],
  [120,'stick',200,4],[121,'stick',500,'t1'],[90,'stick',180,5],[91,'stick',500,'t1'],[54,'surface',180,5],[72,'drift',220,6],[73,'drift',550,'t1'],[86,'swim',250,7],[87,'swim',550,'t1'],
  [7,'swim',350,'m'],[134,'swim',800,'t1'],[138,'walk',300,'m'],[139,'walk',650,'t1'],[140,'walk',300,'m'],[141,'walk',650,'t1'],[147,'eel',500,'m'],[148,'eel',1200,'t2'],[130,'eel',1500,'t2',.8],[131,'surface',1500,'t2'],
  [170,'bottom',250,9],[171,'bottom',600,'t1'],[211,'puff',300,'m'],[222,'stick',300,'m'],[223,'dart',250,'m'],[224,'walk',550,'t1'],[226,'swim',800,'t1',.85],[194,'walk',200,'m'],[195,'walk',450,'t1'],[158,'swim',350,'m'],[183,'surface',250,'m'],[249,'big',8000,'t4',.7],
  [258,'swim',350,'m'],[270,'surface',200,'m'],[318,'dart',300,'m'],[319,'dart',700,'t1'],[320,'surface',400,'m'],[321,'big',2500,'t2',.75],[339,'bottom',250,'m'],[340,'bottom',550,'t1'],[341,'crawl',250,'m'],[342,'crawl',550,'t1'],
  [345,'stick',400,'m'],[346,'stick',800,'t1'],[347,'walk',400,'m'],[349,'swim',200,'m'],[350,'eel',3000,'t3'],[363,'roll',300,'m'],[366,'stick',300,'m'],[367,'eel',700,'t1'],[368,'eel',700,'t1'],[369,'bottom',600,'m'],[370,'swim',250,10],[382,'big',9000,'t4',.6],
  [393,'swim',350,'m'],[418,'swim',300,'m'],[419,'swim',600,'t1'],[422,'walk',250,'m'],[423,'walk',550,'t1'],[456,'swim',250,'m'],[457,'swim',600,'t1'],[458,'swim',300,'m'],[489,'drift',2000,'t2'],[490,'drift',5000,'t3'],
  [501,'swim',350,'m'],[535,'swim',200,'m'],[550,'dart',300,'m'],[564,'walk',450,'m'],[565,'swim',900,'t1'],[580,'surface',250,'m'],[592,'drift',350,'m'],[593,'drift',800,'t1'],[594,'swim',400,'m'],[602,'eel',300,'m'],[603,'eel',700,'t1'],[618,'flat',300,'m'],
  [688,'stick',300,'m'],[689,'stick',700,'t1'],[690,'drift',350,'m'],[691,'drift',800,'t1'],[692,'crawl',350,'m'],[693,'crawl',800,'t1'],
  [728,'swim',350,'m'],[730,'swim',1500,'t2'],[746,'dart',250,'m'],[747,'stick',300,'m'],[748,'stick',700,'t1'],[751,'walk',300,'m'],[767,'crawl',250,'m'],[771,'stick',250,'m'],[779,'swim',500,'m'],[781,'stick',900,'t1'],
  [816,'swim',350,'m'],[833,'walk',250,'m'],[834,'walk',700,'t1'],[846,'dart',300,'m'],[847,'dart',700,'t1'],[871,'crawl',350,'m'],
  [960,'burrow',300,'m'],[961,'burrow',700,'t1'],[963,'swim',350,'m'],[964,'swim',1500,'t2'],[976,'swim',600,'m'],[977,'big',2500,'t2',.7],[978,'hover',500,'m']
  ,[902,'swim',900,'m'],[904,'puff',700,'m'],[686,'drift',350,'m'],[687,'drift',800,'t1'],[604,'eel',1200,'t2']
].map(([id,b,p,r,s]) => ({id, b, p, r, s:s||1, ret:RETIRED.has(id)}));
const FBY = new Map(FISH.map(f => [f.id, f]));
const nameOf = id => (BY.get(id)||{}).n || '#'+id;
const SOLD = () => FISH.filter(f => !f.ret);
const reqOk = f => { if (f.ret) return false; const r = f.r; if (!r) return true; if (typeof r==='number') return level() >= r; if (r==='m') return !!box(f.id); return topTier(f.id) >= +r[1]; };
const reqText = f => { const r = f.r, n = nameOf(f.id); if (typeof r==='number') return `Reach level ${r}`; if (r==='m') return `Meet ${n} in training`; const t = +r[1]; return t===4 ? `Fully master ${n} (Platinum medal)` : `Earn a ${TIERS[t]} medal for ${n}`; };
const shinyOk = id => ybox(id) >= SSTEPS || topTier(id) >= 4, shinyPrice = f => Math.max(300, f.p*2);

/* ---------- food: pack = pieces per purchase */
const FOOD = [
  {id:'pellets', n:'Pellets', p:30, pack:10, sink:22, d:'Sink fast. Good for bottom dwellers.'},
  {id:'flakes', n:'Flakes', p:40, pack:10, sink:7, float:2.5, d:'Float on top for a moment, then drift down.'},
  {id:'berry', n:'Oran Berries', p:60, pack:5, sink:16, img:'oran-berry', d:'A big treat that everyone chases.'},
  {id:'candy', n:'Rare Candy', p:150, pack:1, sink:12, img:'rare-candy', d:'Whoever eats it does a happy spin and sparkles.'}
];

/* ---------- tank styles */
const STY = [
  {id:'fresh', n:'Freshwater', p:0, w:['#8fdaf5','#5ab8e6','#3790cc','#22659f'], s:['#ead7a4','#d6be86','#b89c64'], ray:'#ffffff', back:'plants'},
  {id:'reef', n:'Coral Reef', p:600, w:['#9ef5f2','#56dceb','#2bb3d4','#1a7fb3'], s:['#fdf4de','#f0e2bf','#d9c59c'], ray:'#ffffff', back:'coral'},
  {id:'kelp', n:'Kelp Forest', p:600, w:['#a8e8c8','#64c4a4','#3b9c82','#256b5b'], s:['#cbbb92','#ab9b72','#8a7a50'], ray:'#f2ffe0', back:'kelp'},
  {id:'sunset', n:'Tropical Shallows', p:800, w:['#ffe0a0','#f8bd7a','#e9916c','#a95e7c'], s:['#f9e3ab','#e9ca8a','#c9a66a'], ray:'#fff1c4', back:'dunes'},
  {id:'wreck', n:'Shipwreck', p:900, w:['#86bdb4','#56968f','#336f6c','#1d4b4d'], s:['#bbab8b','#9a8a6a','#7a6a4a'], ray:'#e8fff8', back:'wreck'},
  {id:'ruins', n:'Sunken Ruins', p:1000, w:['#97aeea','#6685d3','#425bab','#2b3b7c'], s:['#dacfb2','#bdb092','#9c8e72'], ray:'#eef0ff', back:'ruins'},
  {id:'ice', n:'Frozen Lake', p:1000, w:['#eefaff','#c4e8f8','#92cde9','#60a5d1'], s:['#ffffff','#e5f1f9','#c5d9e9'], ray:'#ffffff', back:'ice'},
  {id:'candy', n:'Pastel Dream', p:1200, w:['#ffdcef','#f8c3e6','#e2b4f2','#baa3f2'], s:['#fff2f8','#ffdaec','#f3bfd9'], ray:'#ffffff', back:'clouds'},
  {id:'night', n:'Moonlit Lagoon', p:1400, w:['#2d3f80','#1f2d61','#141f48','#0b1332'], s:['#4c5272','#3c4262','#2c3252'], ray:'#c8d8ff', back:'night'},
  {id:'deep', n:'Deep Sea Trench', p:1600, w:['#16345f','#0d2143','#091633','#040b1e'], s:['#3c3c54','#2d2d44','#1f1f32'], ray:'', back:'deep', glow:1},
  {id:'lava', n:'Volcanic Vents', p:1800, w:['#5c1c3c','#3c1232','#2a0c26','#1c0719'], s:['#3c2b2b','#2c1d1d','#1d1111'], ray:'', back:'lava', glow:1},
  {id:'gb', n:'Retro Handheld', p:2000, w:['#8fdaf5','#5ab8e6','#3790cc','#22659f'], s:['#ead7a4','#d6be86','#b89c64'], ray:'#ffffff', back:'plants', gb:1}
];
const FRM = [{id:'glass', n:'Rimless glass', p:0},{id:'black', n:'Classic black rim', p:300},{id:'wood', n:'Wooden cabinet', p:700},{id:'pixel', n:'Retro bevel', p:500},{id:'stone', n:'Stone grotto', p:900},{id:'gold', n:'Royal gold', p:1500},{id:'none', n:'No frame', p:0}];

/* ---------- decorations, drawn as pixel art. kind: floor, surface, light, item (a picture from the games). w and h are rough sizes in tank pixels, for picking them up */
const DEC = [
  ['seaweed','Swaying seaweed',0,'floor',10,34,'plant'],['grass','Sea grass',0,'floor',14,14,'plant'],['rock','Mossy boulder',0,'floor',18,12,'perch'],
  ['kelp','Giant kelp',150,'floor',14,0,'plant'],['red','Red ludwigia',120,'floor',12,24,'plant'],['anemone','Anemone',220,'floor',16,14,'plant'],['fan','Sea fan',200,'floor',18,20,'plant'],
  ['brain','Brain coral',200,'floor',16,9,'perch'],['branch','Branch coral',220,'floor',18,18,'plant'],['tube','Tube coral',180,'floor',12,14,'plant'],['moss','Moss balls',90,'floor',12,6,''],
  ['lily','Lily pads',160,'surface',26,10,''],['pile','Stacked stones',140,'floor',14,16,'perch'],['arch','Rock arch',350,'floor',30,20,'perch'],['wood','Driftwood',180,'floor',30,12,'perch'],
  ['castle','Little castle',500,'floor',22,24,'perch'],['ship','Sunken ship',800,'floor',40,18,'perch'],['chest','Treasure chest',400,'floor',12,10,''],['helmet','Diver helmet',350,'floor',12,12,''],
  ['clam','Giant clam',300,'floor',14,7,''],['bubbler','Bubble stone',100,'floor',6,3,''],['volcano','Bubbling volcano',450,'floor',18,12,''],['pot','Old amphora',220,'floor',10,15,''],
  ['lantern','Sea lantern',260,'floor',8,16,''],['shells','Scattered shells',60,'floor',16,4,''],['star','Starfish',80,'floor',8,4,''],['gold','Pile of coins',300,'floor',14,6,''],
  ['i:poke-ball','Poké Ball',120,'item'],['i:great-ball','Great Ball',180,'item'],['i:ultra-ball','Ultra Ball',260,'item'],['i:dive-ball','Dive Ball',220,'item'],['i:net-ball','Net Ball',220,'item'],['i:luxury-ball','Luxury Ball',320,'item'],['i:master-ball','Master Ball',1200,'item'],
  ['i:big-pearl','Big Pearl',250,'item'],['i:pearl-string','Pearl String',400,'item'],['i:shoal-shell','Shoal Shell',150,'item'],['i:star-piece','Star Piece',350,'item'],['i:heart-scale','Heart Scale',150,'item'],['i:mystic-water','Mystic Water',300,'item'],['i:prism-scale','Prism Scale',450,'item'],['i:big-nugget','Big Nugget',500,'item'],
  ['l:rays','Sunbeams',0,'light'],['l:rainbow','Rainbow lights',600,'light'],['l:plankton','Glowing plankton',500,'light'],['l:moon','Moonbeam',400,'light']
].map(([id,n,p,k,w,h,f]) => ({id, n, p, k, w:w||10, h:h||10, f:f||''}));
const DBY = new Map(DEC.map(d => [d.id, d]));
const START_LAY = {seaweed:[.16,.3], rock:[.74,.5], grass:[.45,.7], 'l:rays':[0,0]};
const FREE = new Set(['st:fresh','fr:glass','fr:none','seaweed','grass','rock','l:rays','f:129']);

/* ---------- saved state */
const A = () => S.aq || {};
const own = id => FREE.has(id) || !!(A().own||{})[id];
const sumDev = o => Object.values(o||{}).reduce((n,v) => n + (typeof v==='number' ? v : 0), 0);
const spent = () => sumDev(A().sp);
const foodLeft = id => { const a = A(); let b = 0, u = 0; for (const d in a.fb||{}) b += (a.fb[d][id]||0); for (const d in a.fu||{}) u += (a.fu[d][id]||0); return b - u + (id==='pellets' ? 10 : 0); }; // 10 free pellets to start
/* Every fish you own is its own entry, so you can have several of a kind. Fish bought before version 11 count as one each ('o' + number). */
const insts = () => { const a = A(), out = [], gone = a.gone || {}; for (const f of FISH) if (own('f:'+f.id) && !f.ret) out.push({k:'o'+f.id, id:f.id, s:!!(a.shiny||{})[f.id]}); for (const k in a.fi||{}) { const v = a.fi[k], d = FBY.get(v.id); if (d && !d.ret && !gone[k]) out.push({k, id:v.id, s:!!v.s}); } return out; };
const countOf = id => insts().filter(i => i.id===id).length;
const refund = () => { const a = A(); let n = 0; for (const f of FISH) if (f.ret) { if ((a.own||{})['f:'+f.id]) n += f.p; if ((a.own||{})['s:'+f.id]) n += shinyPrice(f); } for (const k in a.fi||{}) { const v = a.fi[k], d = FBY.get(v.id); if (d && d.ret) n += v.s ? shinyPrice(d) : d.p; } return n; };
const balance = () => coinsEarned() - spent() + refund();
function edit(f) { const a = S.aq = {...A()}; for (const k of ['own','sp','fb','fu','lay','shiny','sh','fi']) a[k] = JSON.parse(JSON.stringify(a[k]||{})); f(a); save(); syncSoon(); }
const touch = a => { a.t = Date.now(); };
const layout = () => A().lay || START_LAY;
const inTank = () => { const l = A().in, mine = insts().map(i => i.k); return (l ? l.map(x => typeof x==='number' ? 'o'+x : x).filter(k => mine.includes(k)) : mine).slice(0, CAP); };
const CAP = 20;
const styleNow = () => STY.find(s => s.id===A().style && own('st:'+s.id)) || STY[0], frameNow = () => FRM.find(f => f.id===A().frame && own('fr:'+f.id)) || FRM[0];
function buy(id, price, then) { if (balance() < price) { beep(SND.no); return toast(`You need ${fmt(price - balance())} more coins.`); } edit(a => { a.sp[DEV] = (a.sp[DEV]||0) + price; if (then) then(a); else a.own[id] = Date.now(); }); beep(SND.up); return true; }

/* ---------- drawing helpers, in tank pixels */
let P = 4, GW = 100, GH = 160, FLOOR = 140;
const BAY = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v => (v+.5)/16);
function water(ctx, cols) { const im = ctx.createImageData(GW, GH), n = cols.length-1, C = cols.map(hex); for (let y=0;y<GH;y++) { const t = Math.min(n-.0001, y/FLOOR*n), i = Math.floor(t), f = t-i; for (let x=0;x<GW;x++) { const g = clampN((f-.62)/.38, 0, 1), c = g > BAY[(y%4)*4+x%4] ? C[i+1] : C[i], o = (y*GW+x)*4; im.data[o]=c[0]; im.data[o+1]=c[1]; im.data[o+2]=c[2]; im.data[o+3]=255; } } ctx.putImageData(im,0,0); }
const box_ = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1,Math.round(w)), Math.max(1,Math.round(h))); };
const blob = (ctx, cx, by, rx, ry, c, seed=1) => { const lt = mixC(c,'#ffffff',.25), dk = mixC(c,'#000000',.3), ol = mixC(c,'#000000',.55); for (let y=-ry;y<=0;y++) { const w = Math.round(rx*Math.sqrt(1-(y/ry)**2) * (1 + .12*Math.sin(y*1.7+seed))); if (w<=0) continue; box_(ctx, ol, cx-w-1, by+y, w*2+2, 1); box_(ctx, c, cx-w, by+y, w*2, 1); box_(ctx, dk, cx+w-Math.max(1,w/3|0), by+y, Math.max(1,w/3|0), 1); if (y < -ry*.4) box_(ctx, lt, cx-w+1, by+y, Math.max(1,w*.5|0), 1); } box_(ctx, ol, cx-Math.round(rx*.9), by-ry-1, Math.round(rx*1.8), 1); };
const circ = (ctx, cx, cy, r, c) => { for (let y=-r;y<=r;y++) { const w = Math.round(Math.sqrt(r*r-y*y)); box_(ctx, c, cx-w, cy+y, w*2+1, 1); } };
const plantBlade = (ctx, x, by, h, c, t, ph, amp=2.4, w=2) => { const lt = mixC(c,'#ffffff',.25), dk = mixC(c,'#000000',.25); let px = x; for (let i=0;i<h;i++) { const k = i/h, ox = Math.sin(t*1.3 + ph + i*.18) * amp * k*k; px = x + ox; box_(ctx, i%5===0 ? lt : c, px, by-i, w, 1); box_(ctx, dk, px+w, by-i, 1, 1); } return px; };

/* each decoration: draw(ctx, x, baseY, t). Animated ones read t (seconds). */
const DRAW = {
  seaweed:(c,x,y,t) => { [[-3,30,'#3f9a4a',0],[0,36,'#4fb35a',1.3],[3,26,'#368a42',2.4]].forEach(([dx,h,col,ph]) => { const L = Math.min(h, y-6); for (let i=4;i<L;i+=5) { const k=i/L, ox = Math.sin(t*1.3+ph+i*.18)*2.4*k*k; box_(c, mixC(col,'#ffffff',.2), x+dx+ox+(i%10?2:-2), y-i, 2, 2); } plantBlade(c, x+dx, y, L, col, t, ph); }); },
  grass:(c,x,y,t) => { for (let i=0;i<9;i++) plantBlade(c, x-7+i*1.7, y, 7+((i*5)%7)+(i%3)*2, ['#6cc45a','#5ab04a','#82d66a'][i%3], t, i*.7, 1.6, 1); },
  kelp:(c,x,y,t) => { for (const [dx,ph] of [[-4,0],[3,1.7]]) { const h = y - 8, top = plantBlade(c, x+dx, y, h, '#a8842a', t*.7, ph, 4, 2); for (let i=8;i<h;i+=7) { const k=i/h, ox = Math.sin(t*.9+ph+i*.18)*4*k*k; box_(c,'#c9a43a', x+dx+ox+(i%14?2:-4), y-i, 3, 2); circ(c, x+dx+ox+1, y-i-2, 1, '#e0c060'); } } },
  red:(c,x,y,t) => { for (const [dx,h,ph] of [[-3,22,0],[2,18,1],[5,24,2]]) { plantBlade(c, x+dx, y, h, '#7a3a2a', t, ph, 1.8, 1); for (let i=3;i<h;i+=3) { const k=i/h, ox=Math.sin(t*1.3+ph+i*.18)*1.8*k*k; box_(c, i>h-8?'#ff6a4a':'#d8403a', x+dx+ox-2, y-i, 2, 1); box_(c, i>h-8?'#ff8a5a':'#e8503a', x+dx+ox+1, y-i, 2, 1); } } },
  anemone:(c,x,y,t) => { blob(c, x, y, 7, 4, '#c8508a', 3); for (let i=0;i<11;i++) { const a = -Math.PI + i*Math.PI/10, len = 7+(i%3)*2; let px = x + Math.cos(a)*5, py = y-4 + Math.sin(a)*2; for (let k=0;k<len;k++) { px += Math.cos(a)*.5 + Math.sin(t*1.6+i+k*.3)*.35; py -= .8; box_(c, k>len-3?'#ffd0e8':'#f07ab4', px, py, 1, 1); } } },
  fan:(c,x,y,t) => { const s = Math.sin(t*.8)*1.2; box_(c,'#6a2a6a',x,y-4,1,4); for (let r=4;r<17;r++) for (let a=-1.2;a<=1.2;a+=.11) { if ((r%3===0) || (Math.round(a*9)%3===0)) box_(c, r>13?'#e08ae0':'#b85ab8', x + Math.sin(a)*r + s*(r/17), y-4 - Math.cos(a)*r, 1, 1); } },
  brain:(c,x,y) => { blob(c, x, y, 8, 7, '#d8a85a', 5); for (let i=-6;i<=6;i+=2) for (let j=1;j<6;j++) if ((i+j*3)%4===0) box_(c,'#a8783a', x+i+(j%2), y-j, 2, 1); },
  branch:(c,x,y,t) => { const B = (bx,by,a,l,d) => { let px=bx, py=by; for (let i=0;i<l;i++) { px += Math.sin(a); py -= Math.cos(a); box_(c, d>1?'#f08a4a':'#ffb06a', px, py, 2, 1); } if (d<3) { B(px,py,a-.55,l*.65,d+1); B(px,py,a+.5,l*.6,d+1); } else box_(c,'#ffe0b0',px,py-1,2,1); }; B(x,y,0,7,1); },
  tube:(c,x,y) => { [[-4,8],[-1,12],[2,10],[5,7]].forEach(([dx,h]) => { box_(c,'#a8781a',x+dx-1,y-h,4,h); box_(c,'#f4c84a',x+dx,y-h,2,h); box_(c,'#5a3a10',x+dx,y-h,2,1); }); },
  moss:(c,x,y) => { [[-4,3],[1,2],[5,3]].forEach(([dx,r]) => { circ(c, x+dx, y-r, r, '#3f8a3a'); box_(c,'#6cc45a', x+dx-1, y-r-1, 1, 1); box_(c,'#2c6a2a', x+dx+1, y-1, 1, 1); }); },
  lily:(c,x,y,t) => { const s = Math.round(Math.sin(t*.7)); [[-9,0,5],[2,1,6],[10,0,4]].forEach(([dx,dy,r]) => { box_(c,'#3f9a3a', x+dx-r+s, y+dy, r*2, 2); box_(c,'#7ad06a', x+dx-r+1+s, y+dy, r*2-2, 1); for (let k=2;k<6+r;k+=2) box_(c,'#2c6a3a', x+dx+Math.sin(t+k)*.6, y+dy+k, 1, 1); }); box_(c,'#ff8ac0',x+1+s,y-2,4,2); box_(c,'#fff0f8',x+2+s,y-3,2,1); },
  rock:(c,x,y) => { blob(c, x, y, 9, 7, '#8a8a9a', 2); box_(c,'#6cc45a', x-6, y-7, 7, 1); box_(c,'#4fa04a', x-5, y-6, 4, 1); },
  pile:(c,x,y) => { blob(c, x, y, 7, 4, '#7a7a8a', 1); blob(c, x+1, y-5, 5, 4, '#9a96a8', 2); blob(c, x, y-10, 3, 3, '#8a8a9a', 4); },
  arch:(c,x,y) => { blob(c, x-10, y, 5, 14, '#8a7a6a', 2); blob(c, x+10, y, 5, 13, '#7a6a5a', 3); for (let a=0;a<=Math.PI;a+=.06) { const px = x - Math.cos(a)*10, py = y-13 - Math.sin(a)*6; box_(c,'#5a4a3a',px-2,py-1,5,5); box_(c,'#9a8a7a',px-2,py-1,4,3); } },
  wood:(c,x,y) => { for (let i=0;i<30;i++) { const px = x-15+i, py = y-2-i*.25+Math.sin(i*.5); box_(c,'#5a3a22',px,py-1,1,4); box_(c,'#8a5a32',px,py,1,2); } box_(c,'#5a3a22',x+4,y-12,1,6); box_(c,'#8a5a32',x+5,y-12,1,5); box_(c,'#4a2a18',x-6,y-5,2,1); },
  castle:(c,x,y,t) => { const st='#a8a4b8', lt='#d0ccdc', dk='#76728a', ol='#3a3448'; for (const [bx,w,h] of [[-11,6,22],[5,6,22],[-5,10,14]]) { box_(c,ol,x+bx-1,y-h-1,w+2,h+1); box_(c,st,x+bx,y-h,w,h); box_(c,lt,x+bx,y-h,1,h); box_(c,dk,x+bx+w-1,y-h,1,h); for (let k=0;k<w;k+=2) box_(c,ol,x+bx+k,y-h-2,1,1); } box_(c,ol,x-2,y-7,4,7); box_(c,'#20182c',x-1,y-6,2,6); box_(c,'#20182c',x-9,y-17,2,3); box_(c,'#20182c',x+7,y-17,2,3); for (const fx_ of [-8,8]) { box_(c,ol,x+fx_,y-28,1,6); const w = Math.round(Math.sin(t*3+fx_)); box_(c,'#e0503a',x+fx_+1,y-28,4+w,2); box_(c,'#ff7a5a',x+fx_+1,y-28,2,1); } },
  ship:(c,x,y,t) => { const ol='#2a1a10', hull='#6a4228', pl='#8a5a36'; for (let i=0;i<40;i++) { const tilt = (i-20)*.12, top = y-12+tilt + (i<4?(4-i):0) + (i>35?(i-35):0); box_(c,ol,x-20+i,top-1,1,y-top+1); box_(c,(i%7)?hull:pl,x-20+i,top,1,y-top); if (i%7===3) box_(c,'#1a0f08',x-20+i,top+4,2,2); } box_(c,ol,x+2,y-30,2,18); box_(c,'#7a5236',x+2,y-30,1,18); box_(c,'#d8ccb0',x+4,y-27,6,6); box_(c,'#b8ac90',x+4,y-23,5,2); box_(c,ol,x-10,y-22,2,8); },
  chest:(c,x,y,t) => { const open = (t%11) > 8.5; box_(c,'#3a2210',x-7,y-8,14,8); box_(c,'#8a5a2a',x-6,y-7,12,7); box_(c,'#e0b040',x-6,y-5,12,1); box_(c,'#e0b040',x-1,y-7,2,4); if (open) { box_(c,'#ffd84a',x-5,y-10,10,3); box_(c,'#fff6b0',x-3,y-11,2,1); box_(c,'#3a2210',x-7,y-16,14,6); box_(c,'#a86a32',x-6,y-15,12,4); } else { box_(c,'#3a2210',x-7,y-12,14,5); box_(c,'#a86a32',x-6,y-11,12,3); box_(c,'#e0b040',x-6,y-9,12,1); } },
  helmet:(c,x,y) => { circ(c,x,y-7,6,'#6a4a1a'); circ(c,x,y-7,5,'#c8902a'); circ(c,x-1,y-8,3,'#2a5a6a'); box_(c,'#8fd8e8',x-2,y-10,1,2); box_(c,'#6a4a1a',x-7,y-2,14,2); box_(c,'#e0b040',x-6,y-2,12,1); for (const d of [-5,5]) circ(c,x+d,y-7,1,'#e8c060'); },
  clam:(c,x,y,t) => { const o = (t%9) > 6 ? 3 : 0; box_(c,'#5a2a5a',x-7,y-3,14,3); box_(c,'#b86ab8',x-6,y-3,12,2); if (o) { circ(c,x,y-5,2,'#ffffff'); box_(c,'#e8e0ff',x-1,y-6,1,1); } box_(c,'#5a2a5a',x-7,y-6-o,14,3); box_(c,'#d88ad8',x-6,y-6-o,12,2); for (let i=-5;i<6;i+=3) box_(c,'#8a4a8a',x+i,y-6-o,1,2); },
  bubbler:(c,x,y) => { box_(c,'#5a5a6a',x-3,y-2,6,2); box_(c,'#9a9aaa',x-2,y-2,4,1); },
  volcano:(c,x,y,t) => { for (let i=0;i<10;i++) { const w = 9-i*.6; box_(c, i>7?'#5a3a3a':'#6a5050', x-w, y-i-1, w*2, 1); box_(c,'#8a6a6a',x-w,y-i-1,2,1); } box_(c,'#ff6a2a',x-2,y-11,4,1); box_(c, Math.sin(t*4)>0?'#ffd04a':'#ff8a2a', x-1,y-11,2,1); },
  pot:(c,x,y) => { for (let i=0;i<14;i++) { const w = i<2?2:i<4?3:Math.round(4+Math.sin((i-3)/10*Math.PI)*1.5); box_(c,'#5a2a14',x-w-1,y-i-1,w*2+2,1); box_(c,(i===7||i===9)?'#2a1408':'#c86a3a',x-w,y-i-1,w*2,1); box_(c,'#e88a5a',x-w,y-i-1,1,1); } box_(c,'#5a2a14',x-4,y-15,8,1); },
  lantern:(c,x,y,t) => { box_(c,'#3a3448',x,y-10,1,10); box_(c,'#3a3448',x-3,y-16,7,6); const g = .7+.3*Math.sin(t*2); c.globalAlpha = .18*g; circ(c,x,y-13,7,'#fff0a0'); c.globalAlpha = 1; box_(c,'#ffe06a',x-2,y-15,5,4); box_(c,'#fff8d0',x-1,y-14,2,2); },
  shells:(c,x,y) => { [[-7,'#f8d8c8'],[-2,'#f0b8c8'],[3,'#e8d0a8'],[7,'#ffffff']].forEach(([dx,col]) => { box_(c,mixC(col,'#000000',.4),x+dx-1,y-2,4,2); box_(c,col,x+dx,y-2,2,1); box_(c,col,x+dx-1,y-1,4,1); }); },
  star:(c,x,y) => { box_(c,'#e8703a',x-1,y-4,2,4); box_(c,'#e8703a',x-4,y-3,8,1); box_(c,'#e8703a',x-3,y-1,2,1); box_(c,'#e8703a',x+1,y-1,2,1); box_(c,'#ffa06a',x,y-3,1,1); },
  gold:(c,x,y,t) => { for (let i=0;i<5;i++) { const w = 7-i*1.4; box_(c,'#a8740a',x-w,y-i-1,w*2,1); box_(c,'#f4c63a',x-w+1,y-i-1,w*2-2,1); } if ((t*1.5|0)%3===0) box_(c,'#ffffff',x-2+((t*7|0)%5),y-4,1,1); }
};
const EMIT = { bubbler:[0,-3,.35], chest:[0,-12,0,1], helmet:[0,-14,.12], volcano:[0,-12,.25] }; // dx, dy, bubbles per second, only while open

/* ---------- more decorations (version 10) */
const tower = (c, x, y, w, h, s, roof, win) => { const ol = mixC(s.b,'#000000',.6); box_(c, ol, x-1, y-h-1, w+2, h+1); box_(c, s.b, x, y-h, w, h); box_(c, s.l, x, y-h, 1, h); box_(c, s.d, x+w-1, y-h, 1, h);
  if (roof) { const rh = Math.round(w*1.3) + 2; for (let i=0;i<rh;i++) { const ww = Math.max(1, Math.round((w+2)*(1-i/rh))); box_(c, ol, x+w/2-ww/2-1, y-h-1-i, ww+2, 1); box_(c, i%3?roof:mixC(roof,'#ffffff',.25), x+w/2-ww/2, y-h-1-i, ww, 1); } }
  else for (let k=0;k<w;k+=2) box_(c, ol, x+k, y-h-2, 1, 1);
  if (win) for (let j=6;j<h-3;j+=7) box_(c, win, x+Math.floor(w/2)-1, y-h+j, 2, 3); };
const flag = (c, x, y, t, col) => { box_(c, '#3a3448', x, y-6, 1, 6); const w = 4 + Math.round(Math.sin(t*3+x)); box_(c, col, x+1, y-6, w, 2); box_(c, mixC(col,'#ffffff',.3), x+1, y-6, 2, 1); };
const STONE = {b:'#a8a4b8', l:'#d0ccdc', d:'#76728a'}, PINK = {b:'#f6b4d4', l:'#ffe0ef', d:'#d07aa8'}, DARK = {b:'#5a5870', l:'#7c7a92', d:'#3c3a50'}, ICE = {b:'#c4ecfa', l:'#ffffff', d:'#86c4e4'}, RED = {b:'#d8403a', l:'#ff7a6a', d:'#9a2a24'};
const kelpOf = (col, bl, glow) => (c,x,y,t) => { for (const [dx,ph] of [[-4,0],[3,1.7],[0,3.1]]) { const h = y - 8 - (ph>3?10:0), top = plantBlade(c, x+dx, y, h, col, t*.7, ph, 4, 2); for (let i=8;i<h;i+=7) { const k=i/h, ox = Math.sin(t*.9+ph+i*.18)*4*k*k; box_(c, mixC(col,'#ffffff',.25), x+dx+ox+(i%14?2:-4), y-i, 3, 2); if (glow) { c.globalAlpha = .5+.5*Math.sin(t*2+i); box_(c, bl, x+dx+ox+1, y-i-1, 1, 1); c.globalAlpha = 1; } else circ(c, x+dx+ox+1, y-i-2, 1, bl); } } };
Object.assign(DRAW, {
  bigcastle:(c,x,y,t) => { tower(c,x-24,y,10,34,STONE,0,'#20182c'); tower(c,x+14,y,10,34,STONE,0,'#20182c'); tower(c,x-14,y,28,22,STONE,0,'#20182c'); tower(c,x-5,y,10,44,STONE,'#4a5aa8','#ffe06a'); box_(c,'#3a3448',x-4,y-11,8,11); box_(c,'#20182c',x-3,y-10,6,10); for (let i=-3;i<3;i++) box_(c,'#6a5a3a',x+i,y-4+(i%2),1,1); flag(c,x-20,y-36,t,'#e0503a'); flag(c,x+18,y-36,t,'#3a7ae0'); flag(c,x,y-61,t,'#ffd04a'); },
  pinkcastle:(c,x,y,t) => { tower(c,x-15,y,7,26,PINK,'#a86ad8','#ff6aa8'); tower(c,x+8,y,7,26,PINK,'#a86ad8','#ff6aa8'); tower(c,x-9,y,18,16,PINK,0,'#ff6aa8'); tower(c,x-4,y,8,34,PINK,'#e05aa0','#fff0a0'); box_(c,'#7a2a5a',x-3,y-8,6,8); box_(c,'#ffd6ea',x-2,y-7,4,7); for (const [hx,hy] of [[-12,-42],[11,-42],[0,-52]]) { box_(c,'#ff4a8a',x+hx-1,y+hy,2,2); box_(c,'#ff4a8a',x+hx+1,y+hy,2,2); box_(c,'#ff4a8a',x+hx-1,y+hy+2,4,1); box_(c,'#ff4a8a',x+hx,y+hy+3,2,1); } },
  wizard:(c,x,y,t) => { const lit = (t*.7|0)%2 ? '#ffd86a' : '#ffbf3a'; box_(c,'#3c3a50',x-28,y-8,56,8); tower(c,x-26,y-8,8,28,DARK,'#2a3048',lit); tower(c,x-16,y-8,6,40,DARK,'#2a3048',lit); tower(c,x-8,y-8,12,30,DARK,0,lit); tower(c,x+4,y-8,7,52,DARK,'#2a3048',lit); tower(c,x+13,y-8,6,36,DARK,'#2a3048',lit); tower(c,x+21,y-8,7,24,DARK,'#2a3048',lit); for (let i=0;i<3;i++) box_(c,'#c8c0ff',x-20+i*17+((t*3|0)%2),y-60+i*6,1,1); },
  icepalace:(c,x,y,t) => { tower(c,x-18,y,8,24,ICE,'#ffffff','#5aa8e0'); tower(c,x+10,y,8,24,ICE,'#ffffff','#5aa8e0'); tower(c,x-10,y,20,16,ICE,0,'#5aa8e0'); tower(c,x-4,y,8,36,ICE,'#e8faff','#5aa8e0'); if ((t*2|0)%4===0) box_(c,'#ffffff',x-14+((t*9|0)%28),y-30,1,1); },
  lighthouse:(c,x,y,t) => { for (let i=0;i<34;i++) { const w = 9 - i*.09; box_(c,'#3a2a2a',x-w/2-1,y-i-1,w+2,1); box_(c,(i/5|0)%2?'#f4f0e8':'#d8403a',x-w/2,y-i-1,w,1); box_(c,'#ffffff',x-w/2,y-i-1,1,1); } box_(c,'#3a3448',x-5,y-36,10,2); box_(c,'#3a3448',x-4,y-42,8,6); box_(c,'#ffe06a',x-3,y-41,6,4); box_(c,'#d8403a',x-4,y-45,8,3); const a = Math.sin(t*.9); c.globalAlpha = .18; c.fillStyle = '#fff6b0'; c.beginPath(); c.moveTo(x,y-39); c.lineTo(x+a*40,y-55); c.lineTo(x+a*40,y-25); c.fill(); c.globalAlpha = 1; },
  pirate:(c,x,y,t) => { const ol='#2a1a10'; for (let i=0;i<54;i++) { const top = y-15 + Math.abs(i-27)*.08 - (i>44 ? 6 : 0); box_(c,ol,x-27+i,top-1,1,y-top+1); box_(c,(i%6)?'#7a4a2a':'#9a6a3a',x-27+i,top,1,y-top); if (i%9===4) box_(c,'#1a0f08',x-27+i,top+5,2,2); } box_(c,'#c8a040',x-27,y-11,54,1); for (const [mx,mh] of [[-8,40],[10,34]]) { box_(c,ol,x+mx,y-15-mh,2,mh); const sw = Math.sin(t*1.2+mx)*1.5; for (let j=0;j<14;j++) { const w = 14 - Math.abs(j-7); if ((j*7+mx)%11===3) continue; box_(c,'#e8dcc0',x+mx-w/2+1+sw*(j/14),y-13-mh+j*2,w,2); } } box_(c,'#1a1a22',x+11,y-52,8,5); box_(c,'#ffffff',x+14,y-51,2,2); },
  sub:(c,x,y,t) => { for (let j=-5;j<=5;j++) { const w = Math.round(13*Math.sqrt(1-(j/6)**2)); box_(c,'#6a5a0a',x-w-1,y-8+j,w*2+2,1); box_(c,j<-2?'#ffe86a':'#f4c83a',x-w,y-8+j,w*2,1); } box_(c,'#6a5a0a',x-3,y-19,7,6); box_(c,'#f4c83a',x-2,y-18,5,5); box_(c,'#3a3448',x,y-23,1,4); box_(c,'#3a3448',x,y-23,3,1); for (const px of [-7,0,7]) { circ(c,x+px,y-8,2,'#3a4a5a'); box_(c,'#8fd8f0',x+px-1,y-9,1,1); } const f = (t*12|0)%2; box_(c,'#5a5a6a',x+13,y-10+f,2,5-f*2); box_(c,'#8a8a9a',x+15,y-9,1,3); },
  pagoda:(c,x,y,t) => { for (const [w,h,yy] of [[22,8,0],[16,7,9],[10,6,17]]) { box_(c,'#5a1a14',x-w/2,y-yy-h,w,h); box_(c,'#c8382a',x-w/2+1,y-yy-h,w-2,h); box_(c,'#ffd86a',x-1,y-yy-h+2,2,3); box_(c,'#2a2a3a',x-w/2-3,y-yy-h-2,w+6,2); box_(c,'#2a2a3a',x-w/2-4,y-yy-h-3,2,1); box_(c,'#2a2a3a',x+w/2+2,y-yy-h-3,2,1); } box_(c,'#c8a040',x,y-30,1,5); },
  tiki:(c,x,y) => { box_(c,'#3a3a44',x-6,y-20,12,20); box_(c,'#7a7a86',x-5,y-19,10,19); box_(c,'#9a9aa6',x-5,y-19,2,19); box_(c,'#3a3a44',x-5,y-15,10,2); box_(c,'#2a2a34',x-4,y-13,3,2); box_(c,'#2a2a34',x+1,y-13,3,2); box_(c,'#5a5a66',x-1,y-12,2,5); box_(c,'#2a2a34',x-3,y-5,6,1); box_(c,'#4fa04a',x-5,y-20,4,1); },
  mushroom:(c,x,y,t) => { box_(c,'#c8b890',x-4,y-10,8,10); box_(c,'#e8dcc0',x-3,y-10,2,10); box_(c,'#5a3a20',x-1,y-5,3,5); box_(c,(t|0)%3?'#ffd86a':'#ffbf3a',x+2,y-8,1,2); for (let j=0;j<8;j++) { const w = Math.round(11*Math.sqrt(1-(j/8)**2)); box_(c,'#7a1a1a',x-w-1,y-10-j,w*2+2,1); box_(c,'#e03a3a',x-w,y-10-j,w*2,1); } for (const [dx,dy] of [[-6,-12],[2,-14],[6,-11],[-2,-16]]) { box_(c,'#ffffff',x+dx,y+dy,2,2); } },
  temple:(c,x,y) => { box_(c,'#8a826a',x-18,y-3,36,3); box_(c,'#a89e84',x-16,y-5,32,2); for (const cx of [-13,-6,2,9]) { box_(c,'#6a624a',x+cx,y-21,5,16); box_(c,'#d8ceb0',x+cx,y-21,4,16); box_(c,'#b8ae90',x+cx+2,y-21,1,16); } for (let i=0;i<7;i++) box_(c,i<1?'#6a624a':'#c8bea0',x-17+i*2.4,y-22-i,34-i*4.8,1); box_(c,'#4f9a4a',x-15,y-6,3,1); box_(c,'#4f9a4a',x+10,y-23,2,1); },
  anchor:(c,x,y) => { box_(c,'#2a2a34',x-1,y-18,3,16); circ(c,x,y-20,2,'#2a2a34'); box_(c,'#7a7a8a',x,y-21,1,1); box_(c,'#2a2a34',x-5,y-14,11,2); for (let i=0;i<7;i++) { box_(c,'#2a2a34',x-7+i*.4,y-6+Math.abs(i-3)*.0-i*.3,2,2); box_(c,'#2a2a34',x+6-i*.4,y-6-i*.3,2,2); } box_(c,'#2a2a34',x-8,y-3,17,2); box_(c,'#5a5a6a',x,y-17,1,12); for (let i=0;i<5;i++) box_(c,'#4a4a56',x+3+i*2,y-20+i*3,2,1); },
  wheel:(c,x,y,t) => { const a = Math.sin(t*.3)*.3; for (let r=7;r>=5;r--) for (let k=0;k<40;k++) { const q = k/40*6.283; box_(c,r===6?'#a86a32':'#5a3a20',x+Math.cos(q)*r,y-9+Math.sin(q)*r,1,1); } for (let k=0;k<8;k++) { const q = k*.785+a; for (let r=0;r<10;r++) box_(c,'#7a4a2a',x+Math.cos(q)*r,y-9+Math.sin(q)*r,1,1); } circ(c,x,y-9,1,'#c8a040'); },
  barrel:(c,x,y) => { for (const [bx,by] of [[-6,0],[5,0],[0,-11]]) { box_(c,'#3a2210',x+bx-5,y+by-11,10,11); box_(c,'#8a5a2a',x+bx-4,y+by-11,8,11); box_(c,'#a86a32',x+bx-4,y+by-11,2,11); box_(c,'#5a5a66',x+bx-5,y+by-9,10,1); box_(c,'#5a5a66',x+bx-5,y+by-3,10,1); } },
  cannon:(c,x,y) => { for (let i=0;i<16;i++) box_(c,'#1e1e28',x-8+i,y-9-i*.35,1,5); box_(c,'#3a3a4a',x-8,y-9,16,1); circ(c,x-4,y-3,3,'#5a3a20'); circ(c,x+4,y-3,3,'#5a3a20'); circ(c,x-4,y-3,1,'#2a1a10'); circ(c,x+4,y-3,1,'#2a1a10'); for (const [bx,by] of [[10,-2],[13,-2],[11.5,-4]]) circ(c,x+bx,y+by,1,'#2a2a34'); },
  bones:(c,x,y) => { box_(c,'#f4f0e4',x-8,y-4,16,1); for (let i=-6;i<6;i+=2) { box_(c,'#e4e0d4',x+i,y-7,1,6); } box_(c,'#f4f0e4',x+8,y-7,4,6); box_(c,'#2a2a34',x+10,y-6,1,1); box_(c,'#f4f0e4',x-12,y-7,3,2); box_(c,'#f4f0e4',x-12,y-2,3,2); },
  geode:(c,x,y,t) => { blob(c,x,y,9,5,'#6a6a7a',3); const g = .6+.4*Math.sin(t*1.5); for (const [dx,h,col] of [[-5,9,'#9a5ae0'],[-1,13,'#b87af0'],[3,10,'#8a4ad0'],[6,7,'#c89af8']]) { for (let i=0;i<h;i++) box_(c, i>h-3?'#f0e0ff':col, x+dx-(i>h-3?0:1), y-3-i, i>h-3?1:3, 1); } c.globalAlpha = .2*g; circ(c,x,y-9,10,'#d8a8ff'); c.globalAlpha = 1; },
  crystals:(c,x,y,t) => { [[-6,12,'#5ae8f0',0],[0,17,'#f07ad8',1],[6,10,'#f8e05a',2]].forEach(([dx,h,col,p]) => { const g = .55+.45*Math.sin(t*1.8+p*2); for (let i=0;i<h;i++) box_(c, mixC(col,'#ffffff',i>h-4?.6:0), x+dx-Math.max(0,2-i/h*3|0), y-i-1, Math.max(1,3-(i/h*3|0)), 1); c.globalAlpha = .22*g; circ(c,x+dx,y-h/2,6,col); c.globalAlpha = 1; }); },
  egg:(c,x,y,t) => { const w = (t%7) > 6.2 ? Math.round(Math.sin(t*30)) : 0; for (let j=0;j<13;j++) { const r = j<6 ? 5.5*Math.sqrt(j/6+.15) : 5.5*Math.sqrt(1-((j-6)/7.5)**2)+.5; box_(c,'#6a6a58',x-r-1+w*(j/13),y-13+j,r*2+2,1); box_(c,'#fbf4dc',x-r+w*(j/13),y-13+j,r*2,1); } for (const [dx,dy] of [[-3,-10],[2,-7],[-2,-4],[3,-12]]) box_(c,'#6ac05a',x+dx+w,y+dy,2,2); box_(c,'#ffffff',x-3+w,y-11,1,2); },
  berrytree:(c,x,y,t) => { box_(c,'#5a3a20',x-1,y-12,3,12); for (const [dx,dy,r] of [[-5,-14,5],[4,-15,5],[0,-19,5]]) { const s = Math.round(Math.sin(t*1.1+dx)*.6); circ(c,x+dx+s,y+dy,r,'#3f8a3a'); box_(c,'#5ab04a',x+dx-2+s,y+dy-3,3,1); } for (const [dx,dy,col] of [[-6,-12,'#3a6ae0'],[5,-13,'#f080b0'],[0,-20,'#3a6ae0'],[-3,-17,'#f080b0'],[7,-17,'#3a6ae0']]) { box_(c,col,x+dx,y+dy,2,2); box_(c,'#ffffff',x+dx,y+dy,1,1); } },
  tallgrass:(c,x,y,t) => { const gust = Math.max(0, Math.sin(t*.5))**8*3; for (let i=0;i<16;i++) plantBlade(c, x-12+i*1.6, y, 12+((i*7)%6), ['#3f9a3a','#5ab84a','#2f7a2a'][i%3], t*1.4, i*.4, 1.4+gust, 1); },
  bubblewall:(c,x,y) => { box_(c,'#5a5a6a',x-15,y-2,30,2); for (let i=-14;i<15;i+=4) box_(c,'#2a2a34',x+i,y-2,1,1); },
  sign:(c,x,y) => { box_(c,'#5a3a20',x-1,y-12,2,12); box_(c,'#3a2210',x-8,y-20,16,9); box_(c,'#b8844a',x-7,y-19,14,7); for (const r of [-17,-15]) box_(c,'#5a3a20',x-5,y+r,10,1); },
  bluekelp:kelpOf('#3a5ac8','#8ab8ff'), redkelp:kelpOf('#a8283a','#ff8a8a'), glowkelp:kelpOf('#1f8a8a','#8ffff0',1),
  bamboo:(c,x,y,t) => { for (const [dx,h,ph] of [[-4,30,0],[0,38,1],[4,26,2]]) { let px = x+dx; for (let i=0;i<h;i++) { const ox = Math.sin(t*.9+ph+i*.1)*1.2*(i/h)**2; px = x+dx+ox; box_(c, i%8===0 ? '#3f7a2a' : '#7ac04a', px, y-i, 2, 1); if (i%8===4) box_(c,'#5aa03a',px+(i%16?2:-3),y-i,3,1); } } },
  sword:(c,x,y,t) => { for (let k=0;k<7;k++) { const a = -1.1 + k*.37, len = 14 + (k%3)*4; for (let i=0;i<len;i++) { const sw = Math.sin(t+k+i*.15)*.8*(i/len); const px = x + Math.sin(a)*i + sw, py = y - Math.cos(a)*i; const w = i<2 ? 1 : Math.round(2.2*Math.sin(i/len*3.14)) + 1; box_(c, i%4 ? '#4ab05a' : '#7ad88a', px - w/2, py, w, 1); } } },
  java:(c,x,y,t) => { box_(c,'#5a3a20',x-6,y-2,12,2); for (let k=0;k<9;k++) { const bx = x - 5 + k*1.3, len = 8+(k*5)%7; for (let i=0;i<len;i++) { const sw = Math.sin(t*1.2+k+i*.2)*1.1*(i/len); box_(c, (i+k)%3 ? '#2f6a3a' : '#4f8a4a', bx + sw + (k-4)*i*.12, y-2-i, 2, 1); } } },
  cabomba:(c,x,y,t) => { for (const [dx,h,ph] of [[-3,24,0],[2,30,1.5]]) { for (let i=0;i<h;i+=3) { const ox = Math.sin(t*1.1+ph+i*.15)*2*(i/h)**1.5; box_(c,'#2f7a3a',x+dx+ox,y-i,1,3); for (let s=1;s<4;s++) { box_(c,'#7ad86a',x+dx+ox-s,y-i-s*.4,1,1); box_(c,'#7ad86a',x+dx+ox+s,y-i-s*.4,1,1); } } } },
  lotus:(c,x,y,t) => { DRAW.lily(c,x,y,t); const b = Math.round(Math.sin(t*.7)); for (const [dx,col] of [[-9,'#f8f8ff'],[10,'#ffb0d8']]) { box_(c,col,x+dx-2+b,y-3,5,3); box_(c,'#ffe06a',x+dx+b,y-3,1,1); box_(c,mixC(col,'#c0508a',.3),x+dx-1+b,y-4,3,1); } },
  bubblecoral:(c,x,y) => { for (const [dx,dy] of [[-5,-3],[-2,-6],[1,-3],[4,-6],[-3,-9],[2,-9],[6,-3],[0,-12]]) { circ(c,x+dx,y+dy,2,'#c8d8c0'); box_(c,'#ffffff',x+dx-1,y+dy-1,1,1); } },
  staghorn:(c,x,y,t) => { const B = (bx,by,a,l,d) => { let px=bx, py=by; for (let i=0;i<l;i++) { px += Math.sin(a); py -= Math.cos(a); box_(c, d>1?'#3a8ae0':'#6ab0ff', px, py, 2, 1); } if (d<3) { B(px,py,a-.6,l*.7,d+1); B(px,py,a+.45,l*.65,d+1); } else box_(c,'#d8f0ff',px,py-1,2,1); }; B(x-3,y,-.3,6,1); B(x+3,y,.35,7,1); },
  mushcoral:(c,x,y) => { box_(c,'#8a4a1a',x-1,y-4,3,4); for (let j=0;j<4;j++) { const w = 9-j; box_(c,'#a85a1a',x-w,y-5-j,w*2,1); box_(c,'#f0904a',x-w+1,y-5-j,w*2-2,1); } for (let i=-6;i<7;i+=2) box_(c,'#c86a2a',x+i,y-6,1,2); },
  softcoral:(c,x,y,t) => { const B = (bx,by,a,l,d) => { let px=bx, py=by; for (let i=0;i<l;i++) { px += Math.sin(a + Math.sin(t*1.3+d+i*.2)*.15); py -= Math.cos(a); box_(c, d>1?'#f07ab8':'#d85a9a', px, py, 2, 1); } if (d<4) { B(px,py,a-.5,l*.7,d+1); B(px,py,a+.5,l*.7,d+1); } else { box_(c,'#ffd0e8',px-1,py-1,3,2); } }; B(x,y,0,7,1); },
  tubeworm:(c,x,y,t) => { [[-4,10,0],[0,14,2],[4,8,4]].forEach(([dx,h,p]) => { box_(c,'#6a5a4a',x+dx-1,y-h,3,h); box_(c,'#9a8a7a',x+dx-1,y-h,1,h); const open = (t*.4+p) % 4 < 3; if (open) for (let k=0;k<7;k++) { const a = -1.4 + k*.47, r = 4 + Math.sin(t*2+k)*.5; for (let i=1;i<r;i++) box_(c, i>r-2 ? '#ffe0f0' : ['#f05a8a','#f8a03a','#5ad0e0'][((dx+12)/4|0)%3], x+dx + Math.sin(a)*i, y-h - Math.cos(a)*i, 1, 1); } }); },
  seapen:(c,x,y,t) => { box_(c,'#c8a06a',x,y-16,1,16); for (let i=0;i<12;i++) { const g = .5+.5*Math.sin(t*2-i*.5), w = 1 + Math.round(Math.sin(i/12*3.14)*3); c.globalAlpha = .55+.45*g; box_(c,'#f8c890',x-w,y-16+i,w*2+1,1); } c.globalAlpha = 1; },
  pillar:(c,x,y) => { [[-4,16],[0,22],[4,13]].forEach(([dx,h]) => { box_(c,'#6a4a2a',x+dx-1,y-h,3,h); box_(c,'#b8885a',x+dx,y-h,1,h); for (let i=1;i<h;i+=2) box_(c,'#f0d0a0',x+dx+(i%4?1:-1),y-i,1,1); }); }
});
Object.assign(EMIT, { bubblewall:[0,-3,3, 0, 30], lighthouse:[0,-46,.05] });
const DEC2 = [
  ['bigcastle','Grand castle',900,'floor',50,64,'perch'],['pinkcastle','Fairy castle',700,'floor',32,52,'perch'],['wizard','Wizard school castle',1200,'floor',56,64,'perch'],['icepalace','Ice palace',900,'floor',38,48,'perch'],
  ['lighthouse','Sunken lighthouse',600,'floor',10,46,''],['pirate','Pirate ship',1400,'floor',56,56,'perch'],['sub','Little submarine',650,'floor',30,24,''],['pagoda','Underwater pagoda',550,'floor',28,32,'perch'],['temple','Ancient temple',800,'floor',36,30,'perch'],
  ['tiki','Stone head',300,'floor',12,20,''],['mushroom','Mushroom house',350,'floor',22,26,''],['anchor','Old anchor',200,'floor',16,22,''],['wheel','Ship’s wheel',180,'floor',16,18,''],['barrel','Barrels',200,'floor',22,22,'perch'],['cannon','Cannon',260,'floor',20,12,''],
  ['bones','Fish skeleton',120,'floor',24,8,''],['geode','Glowing geode',450,'floor',20,16,''],['crystals','Glow crystals',400,'floor',18,18,''],['egg','Mystery egg',500,'floor',12,14,''],['berrytree','Berry bush',300,'floor',18,24,'plant'],['tallgrass','Tall grass',150,'floor',26,16,'plant'],
  ['bubblewall','Bubble curtain',350,'floor',30,3,''],['sign','Route sign',120,'floor',16,20,''],
  ['bluekelp','Blue kelp',200,'floor',14,0,'plant'],['redkelp','Crimson kelp',200,'floor',14,0,'plant'],['glowkelp','Glowing kelp',450,'floor',14,0,'plant'],['bamboo','Water bamboo',180,'floor',12,38,'plant'],['sword','Amazon sword',150,'floor',24,20,'plant'],['java','Java fern',120,'floor',16,14,'plant'],['cabomba','Fanwort',130,'floor',10,30,'plant'],
  ['lotus','Lotus blossoms',300,'surface',26,10,''],['bubblecoral','Bubble coral',180,'floor',16,14,'plant'],['staghorn','Staghorn coral',220,'floor',20,18,'plant'],['mushcoral','Mushroom coral',160,'floor',18,9,'perch'],['softcoral','Soft coral tree',260,'floor',20,22,'plant'],['tubeworm','Feather dusters',240,'floor',14,18,'plant'],['seapen','Glowing sea pen',260,'floor',8,16,'plant'],['pillar','Pillar coral',200,'floor',12,22,'plant']
].map(([id,n,p,k,w,h,f]) => ({id, n, p, k, w, h, f}));
/* pictures from the games: small trinkets, giant versions in the back, and statues of Pokémon carved from their sprites */
const ITEMS2 = [['timer-ball','Timer Ball',220],['repeat-ball','Repeat Ball',220],['nest-ball','Nest Ball',220],['heal-ball','Heal Ball',220],['quick-ball','Quick Ball',220],['dusk-ball','Dusk Ball',260],['safari-ball','Safari Ball',260],['love-ball','Love Ball',300],['lure-ball','Lure Ball',260],['moon-ball','Moon Ball',300],['beast-ball','Beast Ball',450],['cherish-ball','Cherish Ball',500],
  ['helix-fossil','Helix Fossil',350],['dome-fossil','Dome Fossil',350],['old-amber','Old Amber',400],['root-fossil','Root Fossil',300],['claw-fossil','Claw Fossil',300],['cover-fossil','Cover Fossil',300],['water-stone','Water Stone',250],['moon-stone','Moon Stone',250],['shiny-stone','Shiny Stone',300],['kings-rock','King’s Rock',350],['dragon-scale','Dragon Scale',350],['lucky-egg','Lucky Egg',300],['soul-dew','Soul Dew',600],['blue-orb','Blue Orb',700],['jade-orb','Jade Orb',700],['wailmer-pail','Wailmer Pail',200],['old-rod','Old Rod',150],['super-rod','Super Rod',350]].map(([i,n,p]) => ({id:'i:'+i, n, p, k:'item', w:12, h:12, f:''}));
const GIANTS = [['poke-ball','Giant Poké Ball',1500,2.8],['master-ball','Giant Master Ball',4000,2.6],['dive-ball','Giant Dive Ball',1800,2.6],['helix-fossil','Giant Helix Fossil',2200,2.6],['rare-candy','Giant Rare Candy',1600,2.4],['oran-berry','Giant Oran Berry',1200,2.4],['water-stone','Giant Water Stone',1800,2.4]].map(([i,n,p,z]) => ({id:'g:'+i, n, p, k:'giant', z, w:30, h:30, f:''}));
const MAT = { stone:['#3c3a44','#66646e','#8e8c96','#b8b6c0'], marble:['#7a7a86','#b4b4c0','#dcdce6','#ffffff'], gold:['#6a4a08','#b8860b','#e8b830','#fff0a0'], jade:['#0c4a32','#1f7a50','#3fb07a','#9ff0c0'], bronze:['#4a2a10','#8a5a2a','#c08048','#f0c090'], crystal:['#2a5a8a','#5aa0d8','#9fd8f8','#ffffff'], rose:['#7a2a4a','#c85a8a','#f09ac0','#fff0f6'], ice:['#4a7aa0','#8ac0e0','#c8ecfa','#ffffff'], ruby:['#5a0a14','#a01a2a','#e04a50','#ffb0a8'], obsidian:['#0a0a12','#1e1e2e','#3a3a52','#6a6a8a'] };
const STATUES = [[384,'jade','Giant jade Rayquaza statue',6000,1.35],[249,'marble','Marble Lugia statue',4500,1.1],[382,'obsidian','Obsidian Kyogre statue',4500,1.1],[129,'gold','Golden Magikarp statue',2500,.8],[130,'ruby','Ruby Gyarados statue',3500,1.05],[131,'crystal','Crystal Lapras statue',3000,.95],
  [151,'rose','Rose quartz Mew statue',3500,.75],[143,'stone','Sleeping Snorlax statue',2800,.95],[25,'gold','Golden Pikachu statue',2500,.7],[350,'marble','Marble Milotic statue',3200,1],[149,'bronze','Bronze Dragonite statue',3200,1],[134,'ice','Ice Vaporeon statue',2600,.85],[245,'crystal','Crystal Suicune statue',3800,.95],[321,'stone','Stone Wailord statue',2400,1.1],[730,'marble','Marble Primarina statue',3000,.9]
].map(([m,mat,n,p,z]) => ({id:'u:'+m+':'+mat, mon:m, mat, n, p, k:'statue', z, w:40, h:40, f:''}));
for (const d of [...DEC2, ...ITEMS2, ...GIANTS, ...STATUES]) { DEC.push(d); DBY.set(d.id, d); }
const stat = new Map(), statDim = new Map();
function statueUrl(D, done) { if (stat.has(D.id)) { const v = stat.get(D.id); if (typeof v==='string') return v; v.push(done); return ''; } const waiting = [done]; stat.set(D.id, waiting);
  const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = h + 10; x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, h), pal = MAT[D.mat].map(hex); let x0 = w, x1 = 0, y1 = 0;
    for (let i=0;i<w*h;i++) { const o = i*4; if (d.data[o+3] < 128) { d.data[o+3] = 0; continue; } const l = (d.data[o]*.3 + d.data[o+1]*.59 + d.data[o+2]*.11)/255, k = l < .22 ? 0 : l < .48 ? 1 : l < .72 ? 2 : 3, px = i%w, py = i/w|0; d.data.set([...pal[k], 255], o); if (px < x0) x0 = px; if (px > x1) x1 = px; if (py > y1) y1 = py; }
    x.clearRect(0,0,w,h+10); x.putImageData(d, 0, 0); const base = MAT.stone, bw = Math.max(12, x1 - x0 + 6), bx = Math.round((x0 + x1)/2 - bw/2), by = y1 + 1; const f = (col, a, b, ww, hh) => { x.fillStyle = col; x.fillRect(a, b, ww, hh); };
    f(base[0], bx-1, by, bw+2, 9); f(base[2], bx, by+1, bw, 3); f(base[1], bx, by+4, bw, 4); f(base[3], bx, by+1, bw, 1); f(base[0], bx+2, by+4, bw-4, 1);
    const L0 = Math.max(0, Math.min(x0, bx-1)), R1 = Math.min(w, Math.max(x1+1, bx+bw+1)), y0 = (() => { for (let i=0;i<w*h;i++) if (d.data[i*4+3]) return i/w|0; return 0; })(), c2 = document.createElement('canvas'); c2.width = R1-L0; c2.height = by+9-y0; c2.getContext('2d').drawImage(c, -L0, -y0); statDim.set(D.id, [c2.width, c2.height]); const u = c2.toDataURL(); stat.set(D.id, u); waiting.forEach(fn => fn && fn(u)); if (T) placeItems(); };
  im.onerror = () => stat.delete(D.id); im.src = SPR + D.mon + '.png'; return ''; }
const domSize = D => D.k==='giant' ? Math.round(30*P*D.z) : D.k==='statue' ? Math.round((statDim.get(D.id)||[60])[0]*P*.62*D.z) : Math.round(P*.75*30);
const domSrc = D => D.k==='statue' ? statueUrl(D) : IPIC(D.id.slice(2));
STY.push(
  {id:'beach', n:'Sunny Shallows', p:700, w:['#cbf9f2','#90e9e1','#5ed0d9','#3ba9c9'], s:['#f9e9b5','#efd595','#d6b874'], ray:'#ffffff', back:'dunes'},
  {id:'gym', n:'Water Gym Pool', p:1100, w:['#a8ecff','#6cd2f6','#3cb0e8','#2088cc'], s:['#e8f4fb','#bcd8ea','#8ab4d0'], ray:'#ffffff', back:'gym', tiles:1},
  {id:'whirl', n:'Whirlpool Isles', p:1300, w:['#5a8ad8','#3a68c0','#2a4ea0','#1c3478'], s:['#c8c0a8','#a89e84','#887e64'], ray:'#e0ecff', back:'whirl'},
  {id:'cavern', n:'Seafloor Cavern', p:1500, w:['#21507f','#173f6b','#0f2e55','#081e3c'], s:['#4a4a5a','#3a3a4a','#2a2a38'], ray:'', back:'cavern', glow:1},
  {id:'abyss', n:'Abyssal Ruins', p:1700, w:['#2c7a7a','#1f5e63','#16454c','#0d2e36'], s:['#7a8a7a','#5e6e5e','#445444'], ray:'#c8fff0', back:'abyss', glow:1},
  {id:'aurora', n:'Northern Lights', p:1900, w:['#1e2a5a','#18224a','#121a3a','#0a1028'], s:['#e8f0f8','#c8d8e8','#a8b8d0'], ray:'', back:'aurora'}
);
FRM.push({id:'poke', n:'Red and white', p:800},{id:'neon', n:'Neon glow', p:1000},{id:'shell', n:'Pearl seashell', p:1200});

/* ---------- background scenery per style, drawn once */
function scenery(ctx, st) {
  const back = mixC(st.w[2], '#000000', .18), back2 = mixC(st.w[1], '#000000', .12), F = FLOOR;
  const hill = (col, base, amp, per, ph) => { for (let x=0;x<GW;x++) { const h = base + amp*Math.sin(x/per+ph) + amp*.5*Math.sin(x/(per*.37)+ph*2); box_(ctx, col, x, F-h, 1, h); } };
  if (st.back==='plants') { hill(back2, 10, 4, 9, 1); for (let x=4;x<GW;x+=9) { const h = 14+((x*7)%13); for (let i=0;i<h;i++) box_(ctx, back, x+Math.sin(i*.3+x)*1.5, F-i, 2, 1); } }
  if (st.back==='coral') { hill(back2, 7, 3, 7, 2); for (let x=6;x<GW;x+=14) { const r = 4+(x%5); blob(ctx, x, F, r, r+2, mixC(['#b86ab8','#e88a6a','#5ab8b8'][(x/14|0)%3], st.w[2], .55), x); } }
  if (st.back==='kelp') for (let x=3;x<GW;x+=7) { const h = F-6-((x*11)%20); for (let i=0;i<h;i++) box_(ctx, mixC('#6a5a2a', st.w[2], .5), x+Math.sin(i*.12+x)*2, F-i, 2, 1); }
  if (st.back==='dunes') { hill(mixC(st.s[1], st.w[2], .5), 9, 5, 14, 0); hill(mixC(st.s[0], st.w[2], .4), 5, 3, 10, 2); }
  if (st.back==='wreck') { hill(back2, 6, 2, 9, 0); const cx = GW*.62; for (let i=-30;i<30;i++) { const top = F-16-Math.abs(i)*.18 + (Math.abs(i)>26?(Math.abs(i)-26)*3:0); box_(ctx, back, cx+i, top, 1, F-top); } box_(ctx, back, cx-6, F-48, 2, 34); box_(ctx, back, cx-16, F-40, 22, 1); }
  if (st.back==='ruins') { hill(back2, 5, 2, 9, 1); for (const fx of [.15,.32,.7,.88]) { const x = GW*fx, h = 22 + (fx*37%12); box_(ctx, back, x-3, F-h, 6, h); box_(ctx, back, x-4, F-h-2, 8, 2); } box_(ctx, back, GW*.32-4, F-38, GW*.38, 3); }
  if (st.back==='ice') { for (let x=0;x<GW;x++) { const h = 4 + ((x*13)%5) + (x%6===0 ? (x*7)%9 : 0); box_(ctx, '#ffffff', x, 0, 1, h); box_(ctx, '#d8f0fb', x, h, 1, 1); } hill('#d6ecf8', 6, 3, 8, 0); }
  if (st.back==='clouds') for (let i=0;i<6;i++) blob(ctx, (i*29+10)%GW, F, 7+i%3*2, 6+i%2*3, mixC(['#ffffff','#ffd8ec','#e0d0ff'][i%3], st.w[2], .35), i);
  if (st.back==='night') { hill(back, 8, 3, 10, 2); circ(ctx, GW*.78, 9, 4, '#e8eeff'); }
  if (st.back==='deep') { hill(back, 14, 6, 11, 1); for (let i=0;i<40;i++) box_(ctx, i%5?'#3a5a8a':'#7af0ff', (i*37)%GW, (i*53)%F, 1, 1); }
  if (st.back==='lava') { hill('#1c0c14', 12, 5, 10, 0); for (const fx of [.2,.55,.85]) { const x = GW*fx|0; for (let i=0;i<8;i++) box_(ctx, '#2a1218', x-6+i*.8, F-i-2, 12-i*1.6, 1); box_(ctx, '#ff6a2a', x-1, F-10, 2, 2); box_(ctx, '#ffb04a', x, F-10, 1, 1); } }
  if (st.back==='gym') { for (let y=0;y<F;y+=6) box_(ctx, mixC(st.w[Math.min(3, y/F*4|0)],'#ffffff',.18), 0, y, GW, 1); for (let x=0;x<GW;x+=6) box_(ctx, mixC(st.w[2],'#ffffff',.12), x, 0, 1, F); for (const fy of [.3,.55]) for (let x=0;x<GW;x+=4) box_(ctx, (x/4)%2 ? '#e0403a' : '#ffffff', x, F*fy, 3, 1); }
  if (st.back==='whirl') { hill(back, 6, 3, 8, 1); for (let a=0;a<26;a+=.05) { const r = a*1.6; box_(ctx, mixC(st.w[1],'#ffffff',.25), GW*.55 + Math.cos(a)*r, F*.42 + Math.sin(a)*r*.45, 1, 1); } }
  if (st.back==='cavern') { for (let y=0;y<F;y++) { const l = 6 + Math.sin(y*.13)*4 + Math.sin(y*.41)*2, r_ = 6 + Math.sin(y*.11+2)*4 + Math.sin(y*.37)*2; box_(ctx, '#0a1428', 0, y, l, 1); box_(ctx, '#0a1428', GW-r_, y, r_, 1); box_(ctx, '#1c2c48', l, y, 1, 1); box_(ctx, '#1c2c48', GW-r_-1, y, 1, 1); } for (let i=0;i<10;i++) box_(ctx, ['#7af0ff','#ff8af0','#c0ff8a'][i%3], (i%2 ? 3 : GW-4) + (i%3), 10 + i*F/11, 1, 2); }
  if (st.back==='abyss') { for (let y=F-40;y<F;y+=5) for (let x=(y/5%2)*6;x<GW;x+=12) { box_(ctx, '#0f3036', x, y, 11, 4); if ((x*y)%7===0) { box_(ctx, '#5af0c8', x+4, y+1, 3, 1); box_(ctx, '#5af0c8', x+5, y+2, 1, 1); } } for (let a=0;a<6.3;a+=.05) box_(ctx, '#3ab898', GW*.5 + Math.cos(a)*12, F-24 + Math.sin(a)*12, 2, 2); }
  if (st.back==='aurora') { for (const [col,y0,ph] of [['#3fe0a0',10,0],['#f07ad8',16,2],['#7ab8ff',6,4]]) { ctx.globalAlpha = .35; for (let x=0;x<GW;x++) box_(ctx, col, x, y0 + Math.sin(x/9+ph)*4, 1, 6 + Math.sin(x/5+ph)*2); ctx.globalAlpha = 1; } for (let i=0;i<30;i++) box_(ctx, '#ffffff', (i*41)%GW, (i*17)%30, 1, 1); hill('#16204a', 8, 3, 9, 1); }
  // sand
  for (let x=0;x<GW;x++) { const top = F - 1 + Math.round(Math.sin(x/7)*1.2 + Math.sin(x/3.1)*.6); box_(ctx, mixC(st.s[0],'#ffffff',.3), x, top, 1, 1); box_(ctx, st.s[0], x, top+1, 1, GH); }
  for (let i=0;i<GW*1.6;i++) { const x = (i*47)%GW, y = F + 2 + ((i*31)%(GH-F)); box_(ctx, i%3 ? st.s[1] : st.s[2], x, y, (i%7===0)?2:1, 1); }
  if (st.tiles) { for (let x=0;x<GW;x+=5) box_(ctx, st.s[2], x, F, 1, GH); for (let y=F+2;y<GH;y+=4) box_(ctx, st.s[2], 0, y, GW, 1); }
}
function frontSand(ctx, st) { const top = FLOOR + 4; if (st.tiles) { box_(ctx, st.s[1], 0, top, GW, GH); for (let x=0;x<GW;x+=5) box_(ctx, st.s[2], x, top, 1, GH); for (let y=top+3;y<GH;y+=4) box_(ctx, st.s[2], 0, y, GW, 1); return; } for (let x=0;x<GW;x++) box_(ctx, st.s[1], x, top + ((x%9===0)?-1:0), 1, GH); for (let x=0;x<GW;x++) box_(ctx, st.s[0], x, top+1, 1, GH); for (let i=0;i<GW;i++) box_(ctx, i%2?st.s[2]:st.s[1], (i*29)%GW, top+2+((i*13)%Math.max(1,GH-top-2)), 1, 1); }

/* ---------- the live tank */
let T = null; // everything about the running tank
const DECOR_IMG = new Map();
function itemImg(n) { if (!DECOR_IMG.has(n)) { const im = new Image(); im.crossOrigin = 'anonymous'; im.src = IPIC(n); DECOR_IMG.set(n, im); } return DECOR_IMG.get(n); }

function screen() {
  const a = A(), st = styleNow(), fr = frameNow(), nb = newCount();
  return `<div id="tank" class="tank fr-${fr.id} ${st.gb?'gb':''}" data-style="${st.id}">
  <div class="tk-in"><canvas class="tk-bg"></canvas><div class="tk-gback"></div><div class="tk-back"></div><canvas class="tk-mid"></canvas><div class="tk-items"></div><div class="tk-fish"></div><div class="tk-bur"></div><canvas class="tk-fx"></canvas><canvas class="tk-fg"></canvas><div class="tk-tags"></div></div>
  <div class="tk-hud"><span class="tk-coins" title="Coins"><i class="coin"></i><b id="tkc">${fmt(balance())}</b>${coinRate().all>1?`<small>×${coinRate().all}</small>`:''}</span><div class="tk-btns"><button data-a="tk" data-v="feed">Feed</button><button data-a="tk" data-v="shop">Shop${nb?`<em>${nb}</em>`:''}</button><button data-a="tk" data-v="fish">Fish</button><button data-a="tk" data-v="arrange">Decor</button><button data-a="tk" data-v="full" aria-label="Full screen">⛶</button></div></div>
  <div class="tk-panel" hidden></div></div>`;
}
function mount() {
  stop(); const el = q('#tank'); if (!el) return; document.documentElement.classList.add('tanking'); const nav = q('#nav'); document.documentElement.style.setProperty('--navh', (nav ? nav.offsetHeight : 70) + 'px');
  T = {el, fish:[], food:[], bub:[], parts:[], t:0, last:performance.now(), mid:0, fxT:0, run:true, arrange:false, idle:0};
  T.ro = new ResizeObserver(() => build()); T.ro.observe(q('.tk-in')); build(); wake(); T.raf = requestAnimationFrame(loop);
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', moveP); el.addEventListener('pointerup', upP); el.addEventListener('pointercancel', upP);
  if (!S.aq) setTimeout(welcome, 400);
}
function stop() { if (!T) return; T.run = false; cancelAnimationFrame(T.raf); T.ro && T.ro.disconnect(); if (T.lock) { T.lock.release().catch(()=>{}); } T = null; document.documentElement.classList.remove('tanking'); }
async function wake() { try { if (T && 'wakeLock' in navigator && document.visibilityState==='visible') T.lock = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (T && !document.hidden) { wake(); T.last = performance.now(); } });

function build() {
  if (!T) return; const box = q('.tk-in').getBoundingClientRect(); if (!box.width || !box.height) return; const W = box.width, H = box.height;
  P = Math.max(2, Math.round(Math.min(W, H) / 105)); GW = Math.ceil(W/P); GH = Math.ceil(H/P); FLOOR = GH - Math.max(9, Math.round(GH*.09)); const st = styleNow();
  T.W = W; T.H = H; T.k = clampN(Math.min(W, H*1.25) / 300, .9, 2.6); T.floorPx = (FLOOR+5)*P; T.surfPx = 3*P; T.st = st;
  for (const c of qa('#tank canvas')) { c.width = GW; c.height = GH; c.style.width = GW*P+'px'; c.style.height = GH*P+'px'; }
  const bg = q('.tk-bg').getContext('2d'); water(bg, st.w); scenery(bg, st); frontSand(q('.tk-fg').getContext('2d'), st);
  q('.tk-bur').style.height = T.floorPx + P*2 + 'px';
  placeItems(); syncFish(true); drawMid(0);
}
function placeItems() { const front = q('.tk-items'), back = q('.tk-gback'); if (!front) return; const L = layout(), html = {f:'', b:''};
  for (const id of Object.keys(L).sort((a,b) => L[a][1]-L[b][1])) { const D = DBY.get(id); if (!D || !['item','giant','statue'].includes(D.k) || !own(id)) continue; const [x,d] = L[id], s_ = domSize(D), src = domSrc(D) || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==', sink = D.k==='giant' ? .3 : D.k==='statue' ? .04 : .22;
    const tag = `<img class="px tk-item ${D.k}" alt="" crossorigin="anonymous" data-id="${id}" src="${src}" style="width:${s_}px;left:${x*T.W - s_/2}px;bottom:${T.H - (FLOOR+1+d*6)*P - s_*sink}px">`; if (D.k==='item') html.f += tag; else html.b += tag; }
  front.innerHTML = html.f; back.innerHTML = html.b; }
const decorY = (d, id) => DBY.get(id).k==='surface' ? 3 : FLOOR + 1 + Math.round(d*6);
function perches() { const L = layout(), out = []; for (const id in L) { const D = DBY.get(id); if (!D || !own(id) || !D.f.includes('perch')) continue; const [x,d] = L[id], gx = x*GW, gy = decorY(d,id); const top = {rock:8, brain:8, pile:13, arch:20, wood:7, castle:14, ship:14, bigcastle:22, pinkcastle:16, wizard:8, icepalace:16, pirate:15, pagoda:10, temple:22, barrel:22, mushcoral:9}[id] || D.h; out.push([gx*P, (gy-top)*P, id, Math.min(D.w, 40)*P*.7]); } return out; }

/* ---------- fish */
function syncFish(resize) {
  const keys = inTank(), all = new Map(insts().map(i => [i.k, i])), have = new Map(T.fish.map(f => [f.key, f]));
  for (const f of T.fish) if (!keys.includes(f.key) || all.get(f.key).s !== f.shiny) f.el.remove();
  T.fish = keys.map(k => { const o = have.get(k); return o && o.shiny===all.get(k).s ? o : makeFish(all.get(k)); });
  for (const f of T.fish) { if (resize && f.b!=='stick') { f.x = clampN(f.x, 20, T.W-20); f.y = clampN(f.y, 30, T.floorPx); f.tg = null; } sizeFish(f); }
  spreadSticky();
}
function makeFish(inst) {
  const id = inst.id, d = FBY.get(id), shiny = inst.s, el = document.createElement('img'); el.className = 'tkf px'; el.alt = nameOf(id); el.crossOrigin = 'anonymous'; el.draggable = false;
  const f = {id, key:inst.k, shiny, b:d.b, d, el, x:R0(.15,.85)*T.W, y:R0(.2,.7)*T.floorPx, vx:0, vy:0, face:Math.random()<.5?-1:1, sx:1, w:40, h:40, t:R0(0,9), seed:Math.random()*9, st:'', stT:0, tg:null, tt:0, ph:0, step:0, extra:0, dir:Math.random()<.5 ? -1 : 1};
  f.sx = f.face; el.onload = () => sizeFish(f); el.onerror = () => { if (el.src.includes('/showdown/')) el.src = BW(id); else if (el.src.endsWith('.gif')) el.src = SPR + id + '.png'; };
  el.src = shiny ? SHINY(id) : SHOW(id); (d.b==='big' ? q('.tk-back') : d.b==='burrow' ? q('.tk-bur') : q('.tk-fish')).appendChild(el);
  if (['crawl','walk','roll','flat'].includes(d.b)) f.y = T.floorPx; if (d.b==='surface') f.y = T.surfPx + 10; if (d.b==='burrow') { f.st = 'hidden'; f.stT = R0(1,4); }
  return f;
}
const CLAMS = new Set([90,91,366]);
function spreadSticky() { const slots = []; for (const [x, y, id, w] of perches()) { const n = Math.max(1, Math.floor(w/56)); for (let j=0;j<n;j++) slots.push([x + (j-(n-1)/2)*56, y]); }
  const st = T.fish.filter(f => f.b==='stick'), rock = st.filter(f => !CLAMS.has(f.id)), sand = st.filter(f => CLAMS.has(f.id));
  rock.forEach((f,i) => { if (i < slots.length) f.anchor = slots[i]; else sand.push(f); });
  const used = rock.filter(f => f.anchor && slots.includes(f.anchor)).map(f => f.anchor[0]), n = sand.length;
  sand.forEach((f,i) => { let x = (.1 + .8*(i+.5)/n)*T.W; for (let k=0;k<8 && used.some(u => Math.abs(u-x) < 40);k++) x = (x + 47) % (T.W*.9) + T.W*.05; used.push(x); f.anchor = [x, T.floorPx]; });
  for (const f of st) { f.x = f.anchor[0]; f.y = f.anchor[1]; } }
/* Official heights in decimetres (PokéAPI). Sprites are scaled so their longest side follows the square root of the real height:
   big Pokémon really are bigger, but the gap is squeezed so nothing is tiny or swallows the tank (0.7x to 2.9x of a 1 m Pokémon). */
const HEIGHT = {7:5,54:8,60:6,72:9,73:16,86:11,87:17,90:3,91:15,98:4,99:13,116:4,117:12,118:6,119:13,120:8,121:11,129:9,130:65,131:25,134:10,138:4,139:10,140:5,141:13,147:18,148:40,158:6,170:5,171:12,183:4,194:4,195:14,211:5,222:6,223:6,224:9,226:21,230:18,249:52,258:4,270:5,318:8,319:18,320:20,321:145,339:4,340:9,341:6,342:11,345:10,346:15,347:7,349:6,350:62,363:8,366:4,367:17,368:18,369:10,370:6,382:45,393:4,418:7,419:11,422:3,423:9,456:4,457:12,458:10,489:4,490:3,501:5,535:5,550:10,564:7,565:12,580:5,592:12,593:22,594:12,602:2,603:12,604:21,618:7,686:4,687:15,688:5,689:13,690:5,691:18,692:5,693:13,728:4,730:18,746:2,747:4,748:7,751:3,767:5,771:3,779:9,781:39,816:3,833:3,834:10,846:5,847:13,871:3,902:30,904:25,960:12,961:12,963:13,964:13,976:25,977:120,978:3};
const sizeOf = id => clampN(Math.sqrt((HEIGHT[id] || 10) / 10), .7, 2.9);
function sizeFish(f) { const el = f.el; if (!el.naturalWidth) return; const side = Math.max(el.naturalWidth, el.naturalHeight), target = 60 * T.k * sizeOf(f.id); let k = target / side; const big = f.b==='big' || sizeOf(f.id) > 1.6; k = Math.min(k, T.W*(big?.62:.4)/el.naturalWidth, T.H*(big?.42:.3)/el.naturalHeight); f.w = el.naturalWidth*k; f.h = el.naturalHeight*k; el.style.width = f.w+'px'; el.style.height = f.h+'px'; el.style.visibility = 'visible'; }
const ZONE = { swim:[.12,.82], dart:[.15,.8], eel:[.15,.8], hover:[.15,.75], flop:[.15,.8], big:[.2,.62], puff:[.2,.8], bottom:[.72,.92], drift:[.1,.8] };
function newTarget(f, food) {
  const z = ZONE[f.b] || [.15,.8], m = f.w*.6 + 8;
  if (food) { f.tg = [food.x*P, food.y*P]; f.tt = 3; return; }
  f.tg = [R0(m, T.W-m), R0(z[0]*T.floorPx + f.h/2, z[1]*T.floorPx)]; f.tt = R0(3,8); if (Math.random()<.2) f.idle = R0(1,3);
}
function nearFood(f, mode) { let best = null, bd = 1e9; for (const p of T.food) { if (p.eaten || (mode===true && p.st!=='floor') || (mode==='water' && p.st==='floor') || (mode!==true && f.b==='surface' && p.y*P > T.surfPx + 30)) continue; const d = Math.hypot(p.x*P - f.x, p.y*P - f.y); if (d < bd) { bd = d; best = p; } } return best; }
function eat(f, p) { p.eaten = true; f.happy = 1.2; f.tg = null; f.idle = 0; heart(f.x, f.y - f.h*.5); if (p.type==='candy') { f.spin = 1; for (let i=0;i<14;i++) T.parts.push({k:'spark', x:f.x/P + R0(-6,6), y:(f.y - f.h*.5)/P + R0(-6,6), vx:R0(-6,6), vy:R0(-8,2), life:1.4}); } }
const mouth = f => [f.x + f.face*f.w*.35, f.y];
function update(f, dt) {
  if (!isFinite(f.x)) f.x = R0(.2,.8)*T.W; if (!isFinite(f.y)) f.y = T.floorPx*.6; if (!isFinite(f.step)) f.step = 0;
  f.t += dt; const sp = Math.max(T.W, T.H) * .11; let rot = 0, sy = 1, sxk = 1, yo = 0;
  const B = f.b;
  if (B==='swim' || B==='flop' || B==='dart' || B==='eel' || B==='hover' || B==='bottom' || B==='big' || B==='puff') {
    const food = nearFood(f, B==='bottom' ? null : 'water');
    if (food && !f.puffT) newTarget(f, food); else if (!f.tg || (f.tt -= dt) < 0 || Math.hypot(f.tg[0]-f.x, f.tg[1]-f.y) < 12) newTarget(f);
    let speed = sp * ({swim:1, flop:.9, dart:1.5, eel:.7, hover:.35, bottom:.6, big:.3, puff:.8}[B]) * (food ? 1.7 : 1) * (f.scare > 0 ? 2.6 : 1);
    if (f.idle > 0 && !food) { f.idle -= dt; speed *= .08; }
    if (B==='dart') { f.burst = (f.burst||0) - dt; if (f.burst < -R0(.6,2)) f.burst = .35; speed *= f.burst > 0 ? 2.4 : .25; }
    if (f.puffT > 0) speed = 0;
    const dx = f.tg[0]-f.x, dy = f.tg[1]-f.y, dd = Math.hypot(dx,dy) || 1, ax = dx/dd*speed, ay = dy/dd*speed*(B==='hover'?.6:.8), r = Math.min(1, dt*(B==='dart'?4:1.6));
    f.vx += (ax - f.vx)*r; f.vy += (ay - f.vy)*r; f.x += f.vx*dt; f.y += f.vy*dt;
    if (Math.abs(f.vx) > 5) f.face = Math.sign(f.vx);
    if (B==='hover') { yo = Math.sin(f.t*1.3 + f.seed)*6; rot = Math.sin(f.t*1.1)*3; }
    else if (B==='eel') { f.ph += dt*2.4; yo = Math.sin(f.ph)*10; rot = clampN(Math.atan2(f.vy + Math.cos(f.ph)*24, Math.abs(f.vx)+1)*57, -24, 24)*f.face; }
    else { rot = clampN(Math.atan2(f.vy, Math.abs(f.vx)+1)*40, -12, 12)*f.face + Math.sin(f.t*(B==='big'?2:5))*1.2; sy = 1 + Math.sin(f.t*3 + f.seed)*.025; }
    if (f.id===129) { if (!f.flopT && Math.random() < dt/70) f.flopT = .8; if (f.flopT > 0) { f.flopT -= dt; const p = 1 - f.flopT/.8; rot += Math.sin(p*Math.PI*4)*14; yo -= Math.sin(p*Math.PI)*12; if (f.flopT <= 0) { f.flopT = 0; splash(f.x, f.y); } } }
    if (B==='puff') { if (!f.puffT && Math.random() < dt/18) f.puffT = 2.6; if (f.puffT > 0) { f.puffT -= dt; const p = f.puffT; const s = p > 2.3 ? 1 + (2.6-p)/.3*.38 : p < .3 ? 1 + p/.3*.38 : 1.38; sy *= s; sxk = s; if (f.puffT <= 0) f.puffT = 0; } }
    if (B==='bottom') { if (!f.dig && Math.random() < dt/10 && f.y > T.floorPx - f.h) f.dig = 1.3; if (f.dig > 0) { f.dig -= dt; rot = 28*f.face; if (Math.random() < dt*8) T.parts.push({k:'sand', x:(f.x+f.face*f.w*.4)/P, y:T.floorPx/P - 1, vx:R0(-4,4), vy:R0(-6,-2), life:.9}); f.vx *= .9; } }
    f.y = clampN(f.y, f.h*.5 + T.surfPx + 2, T.floorPx - f.h*.45);
    if (food) { const [mx,my] = mouth(f); if (Math.hypot(food.x*P - mx, food.y*P - my) < Math.max(14, f.w*.32, B==='bottom' ? f.h*.65 : 0)) eat(f, food); }
    if (Math.random() < dt/14 && B!=='big') T.bub.push({x:mouth(f)[0]/P, y:(f.y-f.h*.2)/P, r:1, vy:-R0(6,10), w:R0(0,6)});
  }
  else if (B==='surface') {
    const food = nearFood(f); if (food && food.y*P < T.surfPx + 40) f.tg = [food.x*P, 0]; else if (!f.tg || (f.tt -= dt) < 0 || Math.abs(f.tg[0]-f.x) < 10) { f.tg = [R0(f.w, T.W-f.w), 0]; f.tt = R0(4,9); if (Math.random()<.3) f.idle = R0(2,5); }
    let speed = sp*.4*(f.idle>0 ? .05 : 1); if (f.idle > 0) f.idle -= dt; const dx = f.tg[0]-f.x; f.vx += (Math.sign(dx)*speed - f.vx)*Math.min(1, dt); f.x += f.vx*dt; if (Math.abs(f.vx) > 4) f.face = Math.sign(f.vx);
    f.y = T.surfPx + f.h*.32; yo = Math.sin(f.t*1.6 + f.seed)*3; rot = Math.sin(f.t*1.2)*3;
    if (food && Math.abs(food.x*P - f.x) < f.w*.4 && food.y*P < T.surfPx + 40) eat(f, food);
    if (Math.random() < dt*.6 && Math.abs(f.vx) > 6) T.parts.push({k:'ripple', x:f.x/P - f.face*f.w/P*.4, y:4, life:.8});
  }
  else if (B==='drift') {
    f.cyc = (f.cyc || R0(0,3)) + dt; const per = f.per || (f.per = R0(2.6,3.6)), p = (f.cyc % per)/per;
    if (!f.tg || (f.tt -= dt) < 0) { f.tg = [R0(f.w, T.W-f.w), 0]; f.tt = R0(6,12); }
    const food = nearFood(f); if (food) f.tg = [food.x*P, 0];
    f.x += (Math.sign(f.tg[0]-f.x) * sp*.18 - 0) * dt * (Math.abs(f.tg[0]-f.x) > 6 ? 1 : 0);
    const nearTop = f.y < T.surfPx + f.h*.8;
    if (p < .14) { sy = 1 - p/.14*.18; sxk = 1 + p/.14*.12; }
    else if (p < .36) { const k = (p-.14)/.22; sy = .82 + k*.3; sxk = 1.12 - k*.2; if (!nearTop) f.vy = -sp*.9*(1-k); }
    else { const k = Math.min(1,(p-.36)/.3); sy = 1.12 - k*.12; sxk = .92 + k*.08; f.vy += (sp*.12 - f.vy)*dt*1.5; }
    f.y += f.vy*dt; f.y = clampN(f.y, T.surfPx + f.h*.5, T.floorPx - f.h*.6); rot = Math.sin(f.t*.8 + f.seed)*4;
    if (food && Math.hypot(food.x*P - f.x, food.y*P - f.y) < f.w*.45) eat(f, food);
  }
  else if (B==='crawl' || B==='walk' || B==='roll') {
    const food = nearFood(f, true);
    if (food) { f.st = 'go'; f.dir = Math.sign(food.x*P - f.x) || 1; if (Math.abs(food.x*P - f.x) < f.w*.35) { eat(f, food); f.st = 'pause'; f.stT = 1.5; } }
    else if ((f.stT -= dt) < 0) { const r = Math.random(); f.st = r < .45 ? 'go' : r < .7 && B==='crawl' ? 'dash' : 'pause'; f.stT = f.st==='pause' ? R0(.8,3.5) : f.st==='dash' ? R0(.3,.7) : R0(.8,2.4); f.dir = Math.random()<.5 ? -1 : 1; if (f.st==='pause' && B==='crawl' && Math.random()<.4) f.face = -f.face; }
    let speed = f.st==='pause' ? 0 : sp*({crawl:.45, walk:.22, roll:.5}[B])*(f.st==='dash' ? 2.6 : 1)*(food ? 1.6 : 1)*(f.scare > 0 ? 3 : 1);
    if (f.scare > 0 && f.st==='pause') speed = sp;
    const m = f.w*.5 + 4; if (f.x < m) f.dir = 1; if (f.x > T.W - m) f.dir = -1;
    const dx = speed*f.dir*dt; f.x += dx; f.step += Math.abs(dx);
    if (B==='walk' && speed) f.face = f.dir;
    if (B==='roll') { if (speed) f.face = f.dir; f.rollA = (f.rollA||0) + dx/(f.h*.45)*57; rot = f.rollA; yo = speed ? 0 : -Math.abs(Math.sin(f.t*5))*3*(f.stT>2?0:1); }
    else { yo = speed ? -Math.abs(Math.sin(f.step*(B==='crawl' ? .5 : .25)))*P*(B==='crawl' ? .9 : .6) : 0; rot = speed ? Math.sin(f.step*.5)*(B==='crawl' ? 2.5 : 1.5) : Math.sin(f.t*1.4)*.8; sy = speed ? 1 : 1 + Math.sin(f.t*2.4)*.02; }
    f.y = T.floorPx;
  }
  else if (B==='flat') {
    const food = nearFood(f, true); if (food && Math.abs(food.x*P - f.x) < f.w*.6) eat(f, food);
    if (!f.hop && Math.random() < dt/9) { f.hop = .7; f.dir = Math.random()<.5 ? -1 : 1; } if (food && !f.hop && Math.random() < dt) { f.hop = .7; f.dir = Math.sign(food.x*P - f.x); }
    if (f.hop > 0) { f.hop -= dt; const p = 1 - f.hop/.7; yo = -Math.sin(p*Math.PI)*16; rot = Math.sin(p*Math.PI*3)*14; f.x = clampN(f.x + f.dir*sp*.6*dt, f.w*.5, T.W - f.w*.5); if (f.hop <= 0) { f.hop = 0; splash(f.x, f.y, 1); } } else { sy = 1 + Math.sin(f.t*1.2)*.015; }
    f.y = T.floorPx; if (f.dir) f.face = f.dir;
  }
  else if (B==='stick') {
    const [ax, ay] = f.anchor || [f.x, f.y]; f.x = ax; f.y = ay;
    const food = T.food.find(p => !p.eaten && Math.hypot(p.x*P - ax, p.y*P - (ay - f.h*.5)) < Math.max(24, f.w*.6)); if (food) eat(f, food);
    const star = f.id===120 || f.id===121; rot = Math.sin(f.t*.45 + f.seed)*(star ? 9 : 2.5);
    if (star) { if (!f.spinT && Math.random() < dt/22) f.spinT = 3.2; if (f.spinT > 0) { f.spinT -= dt; rot += (1 - f.spinT/3.2)*360; if (f.spinT <= 0) f.spinT = 0; } }
    else sy = 1 + Math.sin(f.t*1.1 + f.seed)*.03;
    if (Math.random() < dt/20) T.bub.push({x:ax/P, y:(ay-f.h)/P, r:1, vy:-R0(5,8), w:R0(0,6)});
  }
  else if (B==='burrow') {
    f.stT -= dt; const H_ = f.h;
    const food = nearFood(f, true);
    if (f.st==='hidden') { yo = H_ + 6; if (food && f.stT > .3) { f.x = food.x*P; f.stT = .3; } if (f.stT <= 0) { f.st = 'rise'; f.stT = .55; puff(f.x); } }
    else if (f.st==='rise') { yo = H_*(f.stT/.55); if (f.stT <= 0) { f.st = 'peek'; f.stT = R0(3,6); } }
    else if (f.st==='peek') { yo = Math.sin(f.t*3)*1.5; if ((f.t % 1.3) < dt) f.face = -f.face; if (food && Math.abs(food.x*P - f.x) < f.w*.6) eat(f, food); if (f.stT <= 0 || f.scare > 0) { f.st = 'sink'; f.stT = f.scare > 0 ? .25 : .5; } }
    else if (f.st==='sink') { yo = H_*(1 - f.stT/(f.scare > 0 ? .25 : .5)); if (f.stT <= 0) { f.st = 'hidden'; f.stT = R0(2,6); puff(f.x); f.x = R0(.1,.9)*T.W; } }
    f.y = T.floorPx - P*1;
  }
  if (f.scare > 0) f.scare -= dt;
  if (f.happy > 0) { f.happy -= dt; rot += Math.sin(f.happy*18)*6; }
  if (f.spin > 0) { f.spin -= dt*.8; rot += (1 - f.spin)*720*f.face; }
  // turning: scale passes through zero instead of snapping, like the fish turns around
  f.sx += clampN(f.face - f.sx, -dt*5, dt*5);
  const sxv = (Math.abs(f.sx) < .12 ? .12*Math.sign(f.sx||1) : f.sx);
  const grounded = ['crawl','walk','roll','flat','stick','burrow'].includes(B);
  const cx = f.x - f.w/2, cy = (grounded ? f.y - f.h : f.y - f.h/2) + yo;
  f.el.style.transformOrigin = grounded && B!=='roll' && B!=='stick' ? '50% 100%' : '50% 50%';
  f.el.style.transform = `translate(${cx.toFixed(1)}px,${cy.toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(${(-sxv*sxk).toFixed(3)},${sy.toFixed(3)})`;
}

/* ---------- bubbles, food, little effects */
const heart = (x, y) => T.parts.push({k:'heart', x:x/P, y:y/P, vx:0, vy:-6, life:1.3});
const splash = (x, y, sand) => { for (let i=0;i<6;i++) T.parts.push({k:sand ? 'sand' : 'bub', x:x/P + R0(-3,3), y:y/P, vx:R0(-6,6), vy:R0(-10,-3), life:.8}); };
const puff = x => { for (let i=0;i<8;i++) T.parts.push({k:'sand', x:x/P + R0(-4,4), y:FLOOR + 3, vx:R0(-8,8), vy:R0(-9,-2), life:.9}); };
function drop(type) {
  const fd = FOOD.find(f => f.id===type), n = type==='candy' ? 1 : type==='berry' ? 2 : 6;
  for (let i=0;i<n;i++) T.food.push({type, x:R0(.15,.85)*GW, y:3, vy:0, st:'float', t:fd.float ? R0(fd.float*.6, fd.float) : 0, life:25, sink:fd.sink, w:R0(0,6), img:fd.img && itemImg(fd.img)});
  for (const f of T.fish) { f.tg = null; f.idle = 0; if (f.b==='burrow' && f.st==='hidden') f.stT = Math.min(f.stT, 2); }
}
function stepFx(dt) {
  const st = T.st;
  // bubbles from decorations
  const L = layout(), t = T.t;
  for (const id in L) { const e = EMIT[id]; if (!e || !own(id)) continue; const open = id==='chest' ? (t%11) > 8.5 : true; const rate = id==='chest' ? 4 : e[2]; if (open && Math.random() < rate*dt) T.bub.push({x:L[id][0]*GW + e[0] + R0(-1,1), y:decorY(L[id][1], id) + e[1], r:Math.random()<.3 ? 2 : 1, vy:-R0(8,14), w:R0(0,6)}); }
  if (st.back==='lava' && Math.random() < dt*3) T.bub.push({x:GW*pick([.2,.55,.85]) + R0(-1,1), y:FLOOR-10, r:1, vy:-R0(10,16), w:R0(0,6), hot:1});
  if (Math.random() < dt*.5) T.bub.push({x:R0(0,GW), y:FLOOR, r:1, vy:-R0(5,9), w:R0(0,6)});
  for (const b of T.bub) { b.y += b.vy*dt; b.w += dt*3; b.x += Math.sin(b.w)*dt*2; } T.bub = T.bub.filter(b => b.y > 3).slice(-160);
  for (const p of T.food) { if (p.st==='float') { p.t -= dt; p.x += Math.sin(T.t*2 + p.w)*dt*1.2; if (p.t <= 0) p.st = 'sink'; } else if (p.st==='sink') { p.w += dt*2; p.x += Math.sin(p.w)*dt*(p.type==='flakes' ? 4 : 1.2); p.y += p.sink*dt; if (p.y >= FLOOR + 3) { p.y = FLOOR + 3; p.st = 'floor'; } } else { p.life -= dt; } }
  T.food = T.food.filter(p => !p.eaten && p.life > 0);
  for (const p of T.parts) { p.life -= dt; p.x += (p.vx||0)*dt; p.y += (p.vy||0)*dt; if (p.k==='sand') p.vy += 20*dt; } T.parts = T.parts.filter(p => p.life > 0);
}
const HEART = ['.x.x.','xxxxx','xxxxx','.xxx.','..x..'];
function drawFx() {
  const c = q('.tk-fx').getContext('2d'), st = T.st, t = T.t, lights = layout(); c.clearRect(0,0,GW,GH);
  if (lights['l:rays'] && st.ray) { c.globalAlpha = .09; c.fillStyle = st.ray; for (let i=0;i<4;i++) { const x0 = ((i*GW*.31 + t*2.2) % (GW*1.3)) - GW*.15, w = 5 + (i%2)*4; c.beginPath(); c.moveTo(x0,0); c.lineTo(x0+w,0); c.lineTo(x0+w-FLOOR*.35,FLOOR); c.lineTo(x0-FLOOR*.35,FLOOR); c.fill(); } c.globalAlpha = 1; }
  if (lights['l:moon'] && own('l:moon')) { c.globalAlpha = .13 + .03*Math.sin(t); c.fillStyle = '#dfe8ff'; c.beginPath(); c.moveTo(GW*.7,0); c.lineTo(GW*.86,0); c.lineTo(GW*.62,FLOOR); c.lineTo(GW*.36,FLOOR); c.fill(); c.globalAlpha = 1; }
  // surface shimmer
  for (let x=0;x<GW;x++) { const y = 2 + Math.round(Math.sin(x*.35 + t*2)*.6); box_(c, (x + (t*6|0))%7 < 3 ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.35)', x, y, 1, 1); }
  if ((lights['l:plankton'] && own('l:plankton')) || st.glow) for (let i=0;i<26;i++) { const x = (i*37.3 + Math.sin(t*.3+i)*6) % GW, y = (i*23.7 + t*1.5*(1+i%3)) % FLOOR, a = .5 + .5*Math.sin(t*2 + i); c.globalAlpha = a; box_(c, i%3 ? '#8ff8ff' : '#c0ff8a', x, y, 1, 1); } c.globalAlpha = 1;
  for (const b of T.bub) { const col = b.hot ? '#ffb07a' : '#ffffff'; if (b.r > 1) { c.globalAlpha = .8; box_(c, col, b.x-1, b.y-2, 2, 1); box_(c, col, b.x-2, b.y-1, 1, 2); box_(c, col, b.x+1, b.y-1, 1, 2); box_(c, col, b.x-1, b.y+1, 2, 1); } else { c.globalAlpha = .85; box_(c, col, b.x, b.y, 1, 1); } } c.globalAlpha = 1;
  for (const p of T.food) { if (p.img && p.img.complete && p.img.naturalWidth) { c.imageSmoothingEnabled = false; c.drawImage(p.img, Math.round(p.x-5), Math.round(p.y-6), 10, 10); } else if (p.type==='flakes') { box_(c, ['#ff8a4a','#ffd04a','#6ad06a'][Math.floor(p.w)%3], p.x, p.y, 2, 1); } else { box_(c, '#6a3a1a', p.x, p.y, 2, 2); box_(c, '#b8743a', p.x, p.y, 1, 1); } }
  for (const p of T.parts) { c.globalAlpha = Math.min(1, p.life*1.5);
    if (p.k==='heart') HEART.forEach((r,j) => [...r].forEach((ch,i) => ch==='x' && box_(c, '#ff5a7a', p.x-2+i, p.y-2+j, 1, 1)));
    else if (p.k==='spark') { box_(c, '#fff6a0', p.x, p.y, 1, 1); box_(c, '#ffffff', p.x-1, p.y, 1, 1); }
    else if (p.k==='sand') box_(c, st.s[1], p.x, p.y, 1, 1);
    else if (p.k==='ripple') { const r = (1 - p.life/.8)*5; box_(c, '#ffffff', p.x - r, p.y, r*2, 1); }
    else box_(c, '#ffffff', p.x, p.y, 1, 1); } c.globalAlpha = 1;
  if (lights['l:rainbow'] && own('l:rainbow')) { for (let x=0;x<GW;x++) { const h = ((x*4 + t*60) % 360); c.fillStyle = `hsl(${h},90%,65%)`; c.fillRect(x,0,1,1); } c.globalAlpha = .06; c.fillStyle = `hsl(${(t*30)%360},90%,60%)`; c.fillRect(0,0,GW,FLOOR); c.globalAlpha = 1; }
  if (T.arrange) { const L = layout(); for (const id in L) { const D = DBY.get(id); if (!D || ['light','item','giant','statue'].includes(D.k) || !own(id)) continue; const [x,d] = L[id], gx = x*GW, gy = decorY(d,id), w = D.k==='item' ? 12 : D.w, h = D.k==='item' ? 12 : (id==='kelp' ? 30 : D.h); c.strokeStyle = id===T.drag ? '#ffe04a' : 'rgba(255,255,255,.7)'; c.lineWidth = 1; c.strokeRect(Math.round(gx-w/2)+.5, Math.round(gy-h)+.5, w, h); } }
}
function drawMid(t) {
  const c = q('.tk-mid').getContext('2d'), L = layout(); c.clearRect(0,0,GW,GH);
  const items = Object.keys(L).filter(id => DRAW[id] && own(id)).sort((a,b) => L[a][1]-L[b][1]);
  for (const id of items) { const [x,d] = L[id]; DRAW[id](c, Math.round(x*GW), decorY(d,id), t + x*7); }
}
function loop(now) {
  if (!T || !T.run) return; if (!document.body.contains(T.el)) return stop();
  const dt = clampN((now - T.last)/1000, 0, .05); T.last = now; if (document.hidden) { T.raf = requestAnimationFrame(loop); return; } T.t += dt;
  for (const f of T.fish) update(f, dt); stepFx(dt);
  T.fxT += dt; if (T.fxT > 1/30) { T.fxT = 0; drawFx(); }
  T.mid += dt; if (T.mid > 1/12) { T.mid = 0; drawMid(T.t); }
  if (T.tagT > 0) { T.tagT -= dt; if (T.tagT <= 0) q('.tk-tags').innerHTML = ''; }
  if (document.fullscreenElement) { T.idle += dt; T.el.classList.toggle('calm', T.idle > 4 && q('.tk-panel').hidden); }
  T.raf = requestAnimationFrame(loop);
}

/* ---------- touching the tank: tap a fish to see its name, tap the water to startle them, drag decorations while decorating */
function local(e) { const b = q('.tk-in').getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
function down(e) {
  if (!T) return; T.idle = 0; T.el.classList.remove('calm'); if (e.target.closest('.tk-hud,.tk-panel')) return; const [x, y] = local(e);
  if (T.arrange) { const pic = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList && el.classList.contains('tk-item')); if (pic) { T.drag = T.sel = pic.dataset.id; T.dragL = JSON.parse(JSON.stringify(layout())); e.preventDefault(); return; } const L = layout(); let best = null, bd = 1e9; for (const id in L) { const D = DBY.get(id); if (!D || ['light','item','giant','statue'].includes(D.k) || !own(id)) continue; const gx = L[id][0]*GW*P, gy = decorY(L[id][1], id)*P, hh = (D.k==='item' ? 12 : id==='kelp' ? 30 : D.h)*P/2, d = Math.hypot(gx - x, gy - hh - y); if (d < bd) { bd = d; best = id; } } if (best && bd < 70) { T.drag = T.sel = best; T.dragL = JSON.parse(JSON.stringify(L)); e.preventDefault(); } return; }
  const hit = T.fish.slice().reverse().find(f => { const b = f.el.getBoundingClientRect(), p = q('.tk-in').getBoundingClientRect(); return x >= b.left-p.left && x <= b.right-p.left && y >= b.top-p.top && y <= b.bottom-p.top; });
  if (hit) { hit.happy = 1; heart(hit.x, hit.y - hit.h*.6); if (hit.b==='puff' && !hit.puffT) hit.puffT = 2.6; if (hit.b==='burrow' && hit.st==='peek') hit.scare = .5; const d = FBY.get(hit.id); q('.tk-tags').innerHTML = `<span class="tk-tag" style="left:${clampN(hit.x,70,T.W-70)}px;top:${Math.max(40, hit.y - hit.h - 10)}px"><b>${nameOf(hit.id)}</b>${BEH[d.b]}</span>`; T.tagT = 2.6; beep(SND.tap); return; }
  T.parts.push({k:'ripple', x:x/P, y:y/P, life:.8});
  for (const f of T.fish) { const d = Math.hypot(f.x - x, f.y - y); if (d < 120) { f.scare = .8; if (!['stick','crawl','walk','roll','flat','burrow','surface','drift'].includes(f.b)) { const a = Math.atan2(f.y - y, f.x - x); f.tg = [clampN(f.x + Math.cos(a)*160, 30, T.W-30), clampN(f.y + Math.sin(a)*120, 40, T.floorPx-20)]; f.tt = 2; } if (f.b==='puff' && !f.puffT) f.puffT = 2.6; if (f.b==='crawl' || f.b==='walk') { f.st = 'dash'; f.stT = .5; f.dir = Math.sign(f.x - x) || 1; } } }
}
function moveP(e) { if (!T) return; T.idle = 0; if (!T.drag) return; const [x, y] = local(e), D = DBY.get(T.drag), L = T.dragL; const nx = clampN(x/T.W, .03, .97), nd = D.k==='surface' ? 0 : clampN((y/P - FLOOR - 1)/6, 0, 1); L[T.drag] = [+nx.toFixed(3), +nd.toFixed(3)]; S.aq = {...A(), lay:L}; placeItems(); selMark(); }
function upP() { if (!T || !T.drag) return; T.drag = null; edit(a => { a.lay = T.dragL; touch(a); }); syncFish(); if (T.arrange) arrange(); }

/* ---------- panels */
function panel(html) { const p = q('.tk-panel'); p.innerHTML = `<div class="win stack">${html}</div>`; p.hidden = false; p.scrollTop = 0; }
const close = () => { const p = q('.tk-panel'); if (p) { p.hidden = true; p.innerHTML = ''; } if (p) p.classList.remove('dock','top'); if (T) { T.arrange = false; T.sel = null; T.el.classList.remove('arranging'); const m = q('.tk-sel'); if (m) m.hidden = true; } refreshHud(); };
function refreshHud() { const c = q('#tkc'); if (c) c.textContent = fmt(balance()); const s = q('[data-a=tk][data-v=shop]'); if (s) s.innerHTML = 'Shop' + (newCount() ? `<em>${newCount()}</em>` : ''); }
const newCount = () => FISH.filter(f => f.r && reqOk(f) && !countOf(f.id) && !(A().sh||{})[f.id]).length;
const coin = n => `<span class="price"><i class="coin"></i>${fmt(n)}</span>`;
let shopTab = 'fish', confirmId = null;
function shop(tab) {
  shopTab = tab || shopTab; confirmId = null; const b = balance();
  const tabs = [['fish','Fish'],['food','Food'],['decor','Decor'],['tanks','Tanks'],['frames','Frames']].map(([k,l]) => `<button class="chip" data-a="tk" data-v="shop:${k}" aria-pressed="${k===shopTab}">${l}</button>`).join('');
  let body = '';
  if (shopTab==='fish') {
    const ready = FISH.filter(f => !countOf(f.id) && reqOk(f)), mine = FISH.filter(f => countOf(f.id)), locked = FISH.filter(f => !f.ret && !countOf(f.id) && !reqOk(f));
    const card = f => { const n = countOf(f.id), ok = reqOk(f), nw = !n && ok && f.r && !(A().sh||{})[f.id], sOk = ok && shinyOk(f.id), sOwned = insts().some(i => i.id===f.id && i.s); return `<div class="sitem ${ok||n?'':'lock'}">${nw?'<em class="dotn">New</em>':''}<img class="px" loading="lazy" alt="" crossorigin="anonymous" src="${SHOW(f.id)}" onerror="this.onerror=null;this.src='${SPR}${f.id}.png'"><b>${nameOf(f.id)}</b><small>${BEH[f.b]}</small>${n?`<span class="small">You have ${n}${sOwned?', with a shiny':''}</span>`:''}${ok ? `<button class="btn ${n?'':'go'}" data-a="tk" data-v="buy:f:${f.id}">${n?'Buy another':'Buy'} ${coin(f.p)}</button>` : `<span class="small">${reqText(f)}</span>`}${sOk ? `<button class="btn shy" data-a="tk" data-v="buy:s:${f.id}">✦ Buy shiny ${coin(shinyPrice(f))}</button>` : ok ? `<span class="small">Master its shiny in training to buy a shiny one.</span>` : ''}</div>`; };
    const back = refund() ? `<p class="small">Pokémon that don’t really swim, like Squirtle and Psyduck, have left the shop so the tank looks right. Any you bought were refunded: <b>${fmt(refund())} coins</b> are back in your balance.</p>` : '';
    body = `${back}${ready.length?`<h3>Ready to buy</h3><div class="sgrid">${ready.map(card).join('')}</div>`:''}<h3>Your fish (${insts().length})</h3><p class="small">You can own as many of each as you like. Up to ${CAP} swim at once.</p><div class="sgrid">${mine.map(card).join('')}</div><h3>Still to unlock (${locked.length})</h3><p class="small">Learn these Pokémon in training, raise their medals, and level up to open them.</p><div class="sgrid">${locked.map(card).join('')}</div>`;
    setTimeout(() => edit(a => { for (const f of FISH) if (reqOk(f)) a.sh[f.id] = 1; }), 50);
  }
  if (shopTab==='food') body = `<p class="small">Tap Feed in the tank to drop food in. Everyone swims over for it.</p><div class="sgrid">${FOOD.map(f => `<div class="sitem">${f.img?`<img class="px" alt="" src="${IPIC(f.img)}">`:`<span class="fdot ${f.id}"></span>`}<b>${f.n}</b><small>${f.d}</small><span class="small">You have ${foodLeft(f.id)}</span><button class="btn go" data-a="tk" data-v="food:${f.id}">${f.pack} for ${coin(f.p)}</button></div>`).join('')}</div>`;
  if (shopTab==='decor') { const big = ['castle','bigcastle','pinkcastle','wizard','icepalace','lighthouse','pirate','ship','sub','pagoda','temple','mushroom','tiki'], groups = [['Statues of Pokémon', d => d.k==='statue'],['Giant decorations', d => d.k==='giant'],['Castles, ships and buildings', d => big.includes(d.id)],['Plants', d => d.f==='plant' && !/coral|anemone|fan|dusters|sea pen/i.test(d.n) || ['moss','lily','lotus'].includes(d.id)],['Coral', d => /coral|anemone|fan|dusters|sea pen/i.test(d.n)],['Rocks and treasures', d => (d.k==='floor' && !big.includes(d.id) && d.f!=='plant' && !/coral/i.test(d.n) && !['moss','lily'].includes(d.id))],['Poké Balls', d => d.k==='item' && /Ball/.test(d.n)],['Fossils, stones and keepsakes', d => d.k==='item' && !/Ball/.test(d.n)],['Lights', d => d.k==='light']];
    body = `<p class="small">Bought decorations go straight into your tank. Tap Decor to move them around or put them away.</p>${groups.map(([n,f]) => `<h3>${n}</h3><div class="sgrid">${DEC.filter(f).map(d => `<div class="sitem"><img class="px" alt="" crossorigin="anonymous" data-pic="${d.id}" src="${decorPic(d)}"><b>${d.n}</b>${own(d.id)?'<span class="small">Owned</span>':`<button class="btn go" data-a="tk" data-v="buy:${d.id}">${coin(d.p)}</button>`}</div>`).join('')}</div>`).join('')}`; }
  if (shopTab==='tanks') body = `<div class="sgrid wide">${STY.map(s => `<div class="sitem"><img class="px tkprev" alt="" src="${stylePic(s)}"><b>${s.n}</b>${own('st:'+s.id) ? (styleNow().id===s.id ? '<span class="small">Showing now</span>' : `<button class="btn" data-a="tk" data-v="style:${s.id}">Use this</button>`) : `<button class="btn go" data-a="tk" data-v="buy:st:${s.id}">${coin(s.p)}</button>`}</div>`).join('')}</div>`;
  if (shopTab==='frames') body = `<div class="sgrid">${FRM.map(f => `<div class="sitem"><span class="frprev fr-${f.id}"><span></span></span><b>${f.n}</b>${own('fr:'+f.id) ? (frameNow().id===f.id ? '<span class="small">Showing now</span>' : `<button class="btn" data-a="tk" data-v="frame:${f.id}">Use this</button>`) : `<button class="btn go" data-a="tk" data-v="buy:fr:${f.id}">${coin(f.p)}</button>`}</div>`).join('')}</div>`;
  panel(`<div class="row between"><h2>Shop</h2><span class="tk-coins"><i class="coin"></i><b>${fmt(b)}</b></span></div><div class="chips">${tabs}</div>${body}<p class="small">You earn 1 coin for every 2 XP, plus bonuses for achievements and medals. ${rateLine()} Streaks of 3, 7, 14 and 30 days, and long days past 150, 400 and 800 XP, raise the rate.</p><button class="btn full" data-a="tk" data-v="close">Back to the tank</button>`);
}
const picCache = new Map();
function decorPic(d) { if (d.k==='item' || d.k==='giant') return IPIC(d.id.slice(2)); if (d.k==='statue') return statueUrl(d, u => qa(`[data-pic="${d.id}"]`).forEach(e => e.src = u)) || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; if (picCache.has(d.id)) return picCache.get(d.id); const c = document.createElement('canvas'); const tall = d.h > 30 || d.h===0, W2 = d.w > 40 ? 64 : 44, H2 = tall ? 70 : 40; c.width = W2; c.height = H2; const x = c.getContext('2d'); x.fillStyle = '#5ab8e6'; x.fillRect(0,0,W2,H2); x.fillStyle = '#e0cc98'; x.fillRect(0,H2-6,W2,6);
  if (d.k==='light') { x.fillStyle = {'l:rays':'#ffffff','l:rainbow':'#ff7ad0','l:plankton':'#8ff8ff','l:moon':'#dfe8ff'}[d.id]; for (let i=0;i<9;i++) x.fillRect((i*13)%40+2, (i*7)%30+2, 2, 2); }
  else { const sP = P, sG = FLOOR; FLOOR = 34; DRAW[d.id](x, W2/2, d.k==='surface' ? 6 : H2-4, 1.2); FLOOR = sG; P = sP; }
  const u = c.toDataURL(); picCache.set(d.id, u); return u; }
function stylePic(s) { const k = 'st:'+s.id; if (picCache.has(k)) return picCache.get(k); const c = document.createElement('canvas'), sv = [GW,GH,FLOOR]; GW = 64; GH = 44; FLOOR = 38; c.width = GW; c.height = GH; const x = c.getContext('2d'); water(x, s.w); scenery(x, s); [GW,GH,FLOOR] = sv; const u = c.toDataURL(); picCache.set(k, u); return u; }
function myFish() { const tank = inTank(), mine = insts().sort((a,b) => a.id-b.id || a.s-b.s);
  panel(`<h2>My fish</h2><p class="small">${tank.length} of ${CAP} swimming. Tap a fish to move it in or out of the tank.</p><div class="sgrid">${mine.map(f => { const on = tank.includes(f.k); return `<button class="sitem ${on?'on':''}" data-a="tk" data-v="toggle:${f.k}" aria-pressed="${on}"><img class="px" alt="" crossorigin="anonymous" src="${f.s?SHINY(f.id):SHOW(f.id)}"><b>${f.s?'✦ ':''}${nameOf(f.id)}</b><small>${on?'In the tank':'Resting'}</small></button>`; }).join('')}</div><button class="btn" data-a="tk" data-v="shop:fish">Get more fish</button><button class="btn go full" data-a="tk" data-v="close">Done</button>`); }
function feedMenu() { const l = FOOD.filter(f => foodLeft(f.id) > 0);
  panel(`<h2>Feed</h2>${l.length ? `<div class="sgrid">${l.map(f => `<button class="sitem" data-a="tk" data-v="drop:${f.id}">${f.img?`<img class="px" alt="" src="${IPIC(f.img)}">`:`<span class="fdot ${f.id}"></span>`}<b>${f.n}</b><small>${foodLeft(f.id)} left</small></button>`).join('')}</div>` : '<p>You’re out of food.</p>'}<button class="btn" data-a="tk" data-v="shop:food">Buy food</button><button class="btn full" data-a="tk" data-v="close">Close</button>`); }
function arrange() { T.arrange = true; T.el.classList.add('arranging'); const L = layout(), mine = DEC.filter(d => own(d.id)), on = mine.filter(d => L[d.id]), off = mine.filter(d => !L[d.id]), sel = T.sel && L[T.sel] ? DBY.get(T.sel) : null;
  panel(`<div class="row between"><h2>Decorate</h2><button class="btn go" data-a="tk" data-v="close">Done</button></div>
  ${sel ? `<p class="small">Moving <b>${sel.n}</b>. Drag it in the tank, or use the buttons.</p><div class="row nudge"><button class="btn" data-a="tk" data-v="nudge:l">◀</button><button class="btn" data-a="tk" data-v="nudge:r">▶</button>${sel.k==='surface'||sel.k==='light'?'':'<button class="btn" data-a="tk" data-v="nudge:b">Back</button><button class="btn" data-a="tk" data-v="nudge:f">Front</button>'}<button class="btn" data-a="tk" data-v="place:${sel.id}">Put away</button></div>` : `<p class="small">Tap a decoration in the tank to pick it up, then drag it or use the arrows.</p>`}
  <div class="row"><button class="btn" data-a="tk" data-v="tidy">Tidy up</button><button class="btn" data-a="tk" data-v="shop:decor">Buy more</button></div>
  ${on.length?`<h3>In the tank (${on.length})</h3><div class="dlist">${on.map(d => `<button class="chip" data-a="tk" data-v="pick:${d.id}" aria-pressed="${T.sel===d.id}">${d.n}</button>`).join('')}</div>`:''}
  ${off.length?`<h3>Put away (${off.length}). Tap to add</h3><div class="dlist">${off.map(d => `<button class="chip" data-a="tk" data-v="place:${d.id}">${d.n}</button>`).join('')}</div>`:''}`); q('.tk-panel').classList.add('dock','top'); selMark(); }
/* the outline around the decoration being moved */
function decorBox(id) { const D = DBY.get(id), L = layout()[id]; if (!D || !L) return null; if (['item','giant','statue'].includes(D.k)) { const e = q(`.tk-item[data-id="${id}"]`); if (!e) return null; const b = e.getBoundingClientRect(), p = q('.tk-in').getBoundingClientRect(); return [b.left-p.left, b.top-p.top, b.width, b.height]; } if (D.k==='light') return null; const w = Math.max(10, D.w)*P, h = Math.max(10, id==='kelp' ? 30 : D.h||12)*P, gx = L[0]*GW*P, gy = decorY(L[1], id)*P; return D.k==='surface' ? [gx-w/2, 0, w, h] : [gx-w/2, gy-h, w, h]; }
function selMark() { let m = q('.tk-sel'); if (!m) { m = document.createElement('div'); m.className = 'tk-sel'; q('.tk-in').appendChild(m); } const b = T.arrange && T.sel ? decorBox(T.sel) : null; m.hidden = !b; if (b) Object.assign(m.style, {left:b[0]-4+'px', top:b[1]-4+'px', width:b[2]+8+'px', height:b[3]+8+'px'}); }
/* the emptiest spot on the floor, so new things don't land on top of old ones */
function freeSpot(id) { const L = layout(), xs = Object.keys(L).filter(k => k!==id && DBY.get(k) && DBY.get(k).k!=='light' && DBY.get(k).k!=='surface').map(k => L[k][0]); let best = .5, bd = -1; for (let x = .08; x <= .92; x += .02) { const d = Math.min(1, ...xs.map(v => Math.abs(v-x))); if (d > bd) { bd = d; best = x; } } return [+best.toFixed(3), DBY.get(id).k==='surface' ? 0 : +R0(.3,.8).toFixed(3)]; }
function tidy() { const L = {...layout()}, ids = Object.keys(L).filter(k => DBY.get(k) && !['light','surface'].includes(DBY.get(k).k)).sort((a,b) => L[a][0]-L[b][0]), big = k => ['giant','statue'].includes(DBY.get(k).k) || DBY.get(k).w >= 20 || DBY.get(k).h >= 20;
  const back = ids.filter(big), front = ids.filter(k => !big(k)); const wOf = k => { const D = DBY.get(k); return D.k==='statue' || D.k==='giant' ? 34*(D.z||1) : D.w; }, tw = back.reduce((n,k) => n + wOf(k), 0); let acc = 0; back.forEach(k => { const w = wOf(k); L[k] = [+(.06 + .88*(acc + w/2)/tw).toFixed(3), .05]; acc += w; }); front.forEach((k,i) => L[k] = [+(.06 + .88*(i+.5)/front.length).toFixed(3), +(.45 + (i%3)*.25).toFixed(3)]);
  const sf = Object.keys(L).filter(k => DBY.get(k) && DBY.get(k).k==='surface'); sf.forEach((k,i) => L[k] = [+(.15 + .7*(i+.5)/sf.length).toFixed(3), 0]); return L; }
function welcome() { const e = coinsEarned();
  const html = `<h2>Welcome to your fish tank!</h2><p>Every bit of practice now earns coins: 1 for every 2 XP, plus bonuses for achievements and medals. All the practice you’ve already done counts, so you’re starting with <b>${fmt(e)} coins</b>.</p><p>A Magikarp is already swimming around to keep you company. Spend your coins in the shop on more fish, food, decorations and new tanks. More fish unlock as you learn Pokémon and earn medals.</p><button class="btn go" data-a="tk" data-v="shop:fish">Go shopping</button><button class="btn" data-a="close">Just watch for now</button>`;
  edit(a => { a.t = a.t || Date.now(); }); modal(html); }

function act(v) {
  if (!T) return; const [k, ...rest] = v.split(':'), id = rest.join(':');
  if (k==='close') return close();
  if (k==='shop') return shop(id || null);
  if (k==='feed') return feedMenu();
  if (k==='fish') return myFish();
  if (k==='arrange') return arrange();
  if (k==='full') { const el = T.el; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen({navigationUI:'hide'}).then(() => { try { screen_.orientation.lock('any').catch(()=>{}); } catch (e) {} }).catch(() => toast('Full screen isn’t available here.')); return; }
  if (k==='drop') { if (foodLeft(id) <= 0) return; edit(a => { a.fu[DEV] = a.fu[DEV] || {}; a.fu[DEV][id] = (a.fu[DEV][id]||0) + 1; }); drop(id); close(); return; }
  if (k==='food') { const f = FOOD.find(x => x.id===id); if (buy(null, f.p, a => { a.fb[DEV] = a.fb[DEV] || {}; a.fb[DEV][id] = (a.fb[DEV][id]||0) + f.pack; })) { toast(`${f.pack} ${f.n} added.`); shop('food'); } return; }
  if (k==='buy') { const kind = rest[0], key = id; let price, name; if (kind==='s' && !shinyOk(+rest[1])) return;
    if (kind==='f' || kind==='s') { const f = FBY.get(+rest[1]); price = kind==='f' ? f.p : shinyPrice(f); name = kind==='f' ? nameOf(f.id) : 'Shiny ' + nameOf(f.id); if (kind==='f' && !reqOk(f)) return; }
    else { const it = DBY.get(key) || STY.find(s => 'st:'+s.id===key) || FRM.find(s => 'fr:'+s.id===key); if (!it) return; price = it.p; name = it.n; }
    if (confirmId !== key) { confirmId = key; const b = q(`[data-v="buy:${key}"]`); if (b) { b.innerHTML = `Buy for ${coin(price)}?`; b.classList.add('sure'); } setTimeout(() => { if (confirmId===key) confirmId = null; }, 4000); return; }
    confirmId = null;
    if (buy(key, price, a => { if (kind==='f' || kind==='s') { const ik = DEV + '-' + Date.now().toString(36), l = (a.in || inTank()).map(x => typeof x==='number' ? 'o'+x : x); a.fi[ik] = {id:+rest[1], s:kind==='s'?1:0, t:Date.now()}; if (l.length < CAP) a.in = [...l, ik]; else { a.in = l; setTimeout(() => toast(`The tank is full (${CAP}), so your new fish is resting. Swap it in from My fish.`), 900); } touch(a); return; } a.own[key] = Date.now(); const d = DBY.get(key); if (d) { a.lay = {...layout(), [key]:freeSpot(key)}; touch(a); } if (key.startsWith('st:')) { a.style = key.slice(3); touch(a); } if (key.startsWith('fr:')) { a.frame = key.slice(3); touch(a); } })) { toast(`${name} is yours!`); if (key.startsWith('st:') || key.startsWith('fr:')) return reopen(key.startsWith('st:') ? 'tanks' : 'frames'); syncFish(); placeItems(); shop(kind==='f'||kind==='s' ? 'fish' : 'decor'); }
    return; }
  if (k==='toggle') { edit(a => { const l = (a.in || inTank()).map(x => typeof x==='number' ? 'o'+x : x).filter(x => insts().some(i => i.k===x)); if (l.includes(id)) a.in = l.filter(x => x!==id); else if (l.length < CAP) a.in = [...l, id]; else { a.in = l; toast(`The tank holds ${CAP} at once.`); } touch(a); }); syncFish(); myFish(); return; }
  if (k==='place') { const was = !!layout()[id]; edit(a => { const L = {...layout()}; if (L[id]) delete L[id]; else L[id] = freeSpot(id); a.lay = L; touch(a); }); T.sel = was ? null : id; placeItems(); syncFish(); arrange(); return; }
  if (k==='pick') { T.sel = T.sel===id ? null : id; arrange(); return; }
  if (k==='nudge' && T.sel && layout()[T.sel]) { const sel = T.sel, D = DBY.get(sel); edit(a => { const L = {...layout()}, v = [...L[sel]]; if (id==='l') v[0] = Math.max(.03, v[0]-.04); if (id==='r') v[0] = Math.min(.97, v[0]+.04); if (id==='b' && D.k!=='surface') v[1] = Math.max(0, v[1]-.2); if (id==='f' && D.k!=='surface') v[1] = Math.min(1, v[1]+.2); L[sel] = v.map(n => +n.toFixed(3)); a.lay = L; touch(a); }); placeItems(); syncFish(); selMark(); return; }
  if (k==='tidy') { edit(a => { a.lay = tidy(); touch(a); }); placeItems(); syncFish(); arrange(); toast('All spread out.'); return; }
  if (k==='style' || k==='frame') { edit(a => { a[k] = id; touch(a); }); return reopen(k==='style' ? 'tanks' : 'frames'); }
}
function reopen(tab) { const app_ = q('#app'); app_.innerHTML = screen(); mount(); setTimeout(() => shop(tab), 60); }
const screen_ = window.screen;

/* nav dot: new fish ready to buy */
const badge = () => newCount();
return {screen, mount, stop, act, badge, FISH, DEC, STY, FRM, FOOD, balance, dbg:() => T};
})();
