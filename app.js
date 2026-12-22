'use strict';
/* ============================================================ data */
const D = window.POKEDATA, TYPES = D.types, EFF = D.eff, MONS = D.mons.slice(), GENS = D.gens.slice();
const BUNDLED = MONS.length, BY = new Map(MONS.map(m => [m.i, m]));
const TCOL = {normal:'#7d7d62',fighting:'#b92c25',flying:'#7f6fd0',poison:'#95399a',ground:'#a8812f',rock:'#8f7d2c',bug:'#7c8c16',ghost:'#65508c',steel:'#73738f',fire:'#d9641a',water:'#3f70d8',grass:'#458c33',electric:'#b58a00',psychic:'#d93a6b',ice:'#3f8f8f',dragon:'#6130e0',dark:'#5b4738',fairy:'#c45c78'};
const SPR = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const API = 'https://pokeapi.co/api/v2/', API2 = 'https://raw.githubusercontent.com/PokeAPI/api-data/master/data/api/v2/';
const UPCOMING = {g:10, title:'Pokémon Winds and Waves', mons:[['Browt','grass'],['Pombon','fire'],['Gecqua','water']]};
const STAGES = ['Not met','Learning','Learning','Familiar','Familiar','Known well','Mastered'];
const DAY = 864e5, WAIT = [0,0,1,3,7,16,45]; // days until a Pokémon in box N is due again
const MODES = {
  name:  {n:'Name it', d:'See the full picture, type the name.', xp:20, hard:1},
  pick:  {n:'Pick the name', d:'See the full picture, choose from 4 names.', xp:10},
  nameS: {n:'Shadow: name it', d:'See only the silhouette, type the name.', xp:25, hard:1},
  pickS: {n:'Shadow: pick the name', d:'See only the silhouette, choose from 4 names.', xp:15},
  types: {n:'What type?', d:'See the Pokémon, select its type or types.', xp:15},
  match: {n:'Type matchups', d:'Given a type, select what it is strong or weak against.', xp:20},
  duel:  {n:'Quick matchups', d:'One type attacks another. What happens?', xp:8},
  gen:   {n:'Which generation?', d:'See the Pokémon, pick the generation it comes from.', xp:15},
  shiny: {n:'Spot the shiny', d:'See the Pokémon, pick its real shiny colors out of 4.', xp:15},
  zoom:  {n:'Close-up', d:'See one zoomed-in patch, type the name.', xp:30, hard:1},
  find:  {n:'Find the Pokémon', d:'Read the name, tap the right picture out of 4.', xp:10},
  evo:   {n:'Evolutions', d:'See the Pokémon, pick what it evolves into or from.', xp:15},
  ball:  {n:'Poké Balls', d:'Learn every kind of Poké Ball, a few at a time.', xp:12},
  cards: {n:'Flashcards', d:'Flip the card and grade yourself. No pressure.', xp:5},
  mixed: {n:'Surprise mix', d:'A shuffle of every quiz above.', xp:0}
};
const KINDS = {
  strong:{q:t=>`Which types are ${t} moves super effective against?`, f:t=>TYPES.filter((_,d)=>EFF[t][d]===2), l:'Strong against', none:'None of them'},
  weak:  {q:t=>`Which types are ${t} Pokémon weak to?`, f:t=>TYPES.filter((_,a)=>EFF[a][t]===2), l:'Weak to'},
  poor:  {q:t=>`Which types resist ${t} moves, or ignore them completely?`, f:t=>TYPES.filter((_,d)=>EFF[t][d]<1), l:'Poor against'},
  resist:{q:t=>`Which types do ${t} Pokémon resist, or ignore completely?`, f:t=>TYPES.filter((_,a)=>EFF[a][t]<1), l:'Resists'}
};

/* one-line memory hooks: attacker>defender */
const WHY = {'fire>grass':'Flames burn plants.','fire>ice':'Heat melts ice.','fire>bug':'Bugs get singed by flames.','fire>steel':'A hot forge melts metal.',
'water>fire':'Water puts out fire.','water>ground':'Rain turns soil to mud.','water>rock':'Water wears rock away.','electric>water':'Water carries a shock.','electric>flying':'Lightning strikes things in the sky.',
'grass>water':'Plants drink water up.','grass>ground':'Roots break up the soil.','grass>rock':'Roots crack rocks apart.','ice>grass':'Frost kills plants.','ice>ground':'Frozen ground goes hard and cracks.','ice>flying':'Ice weighs down wings.','ice>dragon':'Dragons are cold-blooded, like reptiles.',
'fighting>normal':'Trained fighters beat everyday folks.','fighting>ice':'A punch shatters ice.','fighting>rock':'Karate chops break stone.','fighting>dark':'The hero beats the sneaky villain.','fighting>steel':'Strong hands bend metal.',
'poison>grass':'Weed killer.','poison>fairy':'Pollution ruins pure, magical places.','ground>fire':'Dirt smothers a fire.','ground>electric':'Grounding a wire stops the current.','ground>poison':'Soil soaks up and filters toxins.','ground>rock':'Earthquakes crumble rock.','ground>steel':'Earthquakes topple steel buildings.',
'flying>grass':'Birds pick plants apart.','flying>fighting':'You can’t punch what’s overhead.','flying>bug':'Birds eat bugs.','psychic>fighting':'Brains beat brawn.','psychic>poison':'A clear mind resists poison.',
'bug>grass':'Bugs eat leaves.','bug>psychic':'Bugs are a common fear, and fear breaks focus.','bug>dark':'Bugs swarm in the dark.','rock>fire':'Rocks smother a campfire.','rock>ice':'A rock smashes ice.','rock>flying':'A thrown stone downs a bird.','rock>bug':'A rock squashes a bug.',
'ghost>psychic':'Ghosts are what the mind fears.','ghost>ghost':'Only a ghost can touch a ghost.','dragon>dragon':'Only a dragon matches a dragon.','dark>psychic':'Dirty tricks beat careful thinking.','dark>ghost':'Darkness swallows spirits.',
'steel>ice':'An ice pick chips ice.','steel>rock':'A pickaxe breaks rock.','steel>fairy':'In folklore, iron wards off fairies.','fairy>fighting':'Kindness disarms a fighter.','fairy>dragon':'Fairy tales end with the dragon beaten.','fairy>dark':'Good magic beats evil.',
'normal>ghost':'An ordinary hit passes through a ghost.','ghost>normal':'Ghosts can’t touch the living.','electric>ground':'The current goes into the ground.','fighting>ghost':'A punch passes through a ghost.','poison>steel':'Metal can’t be poisoned.','ground>flying':'It isn’t touching the ground.','psychic>dark':'A dark mind can’t be read.','dragon>fairy':'Fairies are immune to dragons.'};
const why = (x,y) => WHY[x+'>'+y] || '';

/* ============================================================ helpers */
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap = s => s[0].toUpperCase() + s.slice(1), num = i => 'No. ' + String(i).padStart(4,'0'), fmt = n => n.toLocaleString('en-US');
const rnd = n => Math.floor(Math.random()*n);
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--) { const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const dayKey = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const dayStart = () => new Date().setHours(0,0,0,0);
const plusDays = n => { const d = new Date(dayStart()); d.setDate(d.getDate()+n); return d.getTime(); };
const store = { get(k){ try { return JSON.parse(localStorage.getItem('pkt:'+k)); } catch { return null; } },
  set(k,v){ try { localStorage.setItem('pkt:'+k, JSON.stringify(v)); return true; } catch { return false; } }, del(k){ try { localStorage.removeItem('pkt:'+k); } catch {} } };
const typeTag = t => `<span class="type" style="background:${TCOL[typeof t==='number'?TYPES[t-1]:t]}">${cap(typeof t==='number'?TYPES[t-1]:t)}</span>`;
const tags = ts => `<span class="row" style="gap:5px;display:inline-flex">${ts.map(typeTag).join('')}</span>`;

const art = (id, kind) => SPR + ({official:'other/official-artwork/',home:'other/home/',pixel:'',shiny:'other/official-artwork/shiny/'}[kind]) + id + '.png';
function pickArt(id) { const a = S.set.art; return a==='mix' ? (Math.random()<.5?'home':'official') : a; }
function img(id, kind, cls='mon', alt='') {
  const order = kind==='pixel' ? ['pixel','official','home'] : [kind, ...['official','home','pixel'].filter(k=>k!==kind)];
  return `<img class="${cls}" crossorigin="anonymous" draggable="false" alt="${esc(alt)}" src="${art(id,order[0])}" data-fb="${order.slice(1).map(k=>art(id,k)).join('|')}">`;
}
document.addEventListener('error', e => { // if one picture fails, try the next source
  const t = e.target; if (t.tagName!=='IMG' || t.dataset.fb===undefined) return;
  const l = t.dataset.fb.split('|').filter(Boolean), n = l.shift(); t.dataset.fb = l.join('|');
  if (n) t.src = n; else { t.removeAttribute('data-fb'); const sc = t.closest('.q .scene'); if (sc && !$('.imgfail',sc)) sc.insertAdjacentHTML('beforeend','<div class="win imgfail" style="z-index:2">Picture didn’t load. Check your connection, or skip this one.<br><button class="btn" data-a="skip" style="margin-top:8px">Skip</button></div>'); }
}, true);

/* ============================================================ progress */
const DEV = store.get('dev') || (() => { const d = Math.random().toString(36).slice(2,8); store.set('dev', d); return d; })();
const DEFAULT = {art:'official', spelling:'kind', sound:true, night:'auto', cart:'berry', theme:'classic', goal:150, qg:10, fresh:5, start:1, freeze:true};
const fresh = () => ({v:1, epoch:0, name:'', partner:0, set:{...DEFAULT}, t:0, mons:{}, types:{}, dev:{}, days:{}, ach:{}, gd:{}, av:null, bud:null});
const tidy = s => { const f = fresh(); s = {...f, ...s}; s.set = {...f.set, ...s.set}; return s; };
const APPV = 13; // raise by 1 with every release; a copy of everyone's progress is kept before the new version touches it
const hasProgress = s => s && Object.keys(s.mons||{}).length + Object.keys(s.dev||{}).length > 0;
const copies = () => store.get('copies') || [];
function keepCopy(why, s, slot) { if (!hasProgress(s)) return; const l = [{at:Date.now(), why, slot, s}, ...copies()]; for (let n=Math.min(6,l.length); n>0 && !store.set('copies', l.slice(0,n)); n--); }
let SLOT = store.get('slot') || 'guest', S = tidy(loadSave(SLOT) || {});
function loadSave(slot) { const s = store.get('save:'+slot); if (s) return s; let raw = null; try { raw = localStorage.getItem('pkt:save:'+slot); } catch {} if (!raw) return null; const c = copies().find(x => x.slot===slot); return c ? c.s : null; } // damaged save: fall back to the newest copy
if (store.get('ver') !== APPV) { keepCopy('Before an app update', S, SLOT); store.set('ver', APPV); store.set('copyday', dayKey()); }
else if (store.get('copyday') !== dayKey()) { keepCopy('Daily copy', S, SLOT); store.set('copyday', dayKey()); }
/* Two devices can each earn progress offline; merging never loses either side's work. */
function merge(a, b) {
  a = tidy(a); b = tidy(b);
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  const n = a.t >= b.t ? a : b, o = {...fresh(), ...(n===a?b:a), ...n}; Object.assign(o, {epoch:a.epoch, name:n.name||a.name||b.name, partner:n.partner, set:n.set, t:n.t});
  for (const k of ['av','bud']) o[k] = a[k] && b[k] ? (a[k].t >= b[k].t ? a[k] : b[k]) : a[k] || b[k];
  for (const k of ['mons','types','balls']) { if (k==='balls' && !a.balls && !b.balls) continue; o[k] = {...a[k]}; for (const i in b[k]) if (!o[k][i] || b[k][i].l > o[k][i].l) o[k][i] = b[k][i]; }
  for (const k of ['dev','days']) o[k] = {};
  for (const k of ['dev','days']) for (const s of [a,b]) for (const i in s[k]) { const r = o[k][i] = {...o[k][i]}; for (const j in s[k][i]) r[j] = Math.max(r[j]||0, s[k][i][j]); }
  for (const i in o.mons) { const p = a.mons[i], q = b.mons[i]; if (p && q) { const hs = Math.max(p.hs||0, q.hs||0), ti = Math.max(p.ti||0, q.ti||0), m = Math.min(p.m||Infinity, q.m||Infinity); if (hs > (o.mons[i].hs||0) || ti > (o.mons[i].ti||0) || (m<Infinity && o.mons[i].m !== m)) o.mons[i] = {...o.mons[i], ...(hs?{hs}:{}), ...(ti?{ti}:{}), ...(m<Infinity?{m}:{})}; } }
  o.gd = {...a.gd}; for (const i in b.gd) o.gd[i] = Math.max(o.gd[i]||0, b.gd[i]); if (a.seen || b.seen) o.seen = {...a.seen, ...b.seen}; if (a.thn || b.thn) o.thn = {...b.thn, ...a.thn}; // themes already announced
  if (a.ms || b.ms) { o.ms = {...a.ms}; for (const k in b.ms) { const x = o.ms[k], y = b.ms[k]; o.ms[k] = !x ? y : {...(y.u>x.u?y:x), n:Math.max(x.n,y.n)}; } } // miss log
  for (const k of ['fz','fe']) if (a[k] || b[k]) { o[k] = {...a[k]}; for (const i in b[k]) o[k][i] = Math.min(o[k][i]||Infinity, b[k][i]); } // streak freezes used and earned
  for (const k of ['dc','md']) if (a[k] || b[k]) { o[k] = {...a[k]}; for (const d in b[k]) { const x = o[k][d] = {...o[k][d]}; for (const i in b[k][d]) if (k==='md') x[i] = Math.min(x[i]||Infinity, b[k][d][i]); else { x[i] = {...x[i]}; for (const j in b[k][d][i]) x[i][j] = Math.max(x[i][j]||0, b[k][d][i][j]); } } } // today's counters, finished missions
  if (a.gt || b.gt) { o.gt = {...a.gt}; for (const t in b.gt) { const x = o.gt[t], y = b.gt[t]; o.gt[t] = x ? {n:Math.max(x.n,y.n), best:Math.max(x.best,y.best), d:x.d>y.d?x.d:y.d} : y; } } // gauntlet wins
  if (a.aq || b.aq) { const x = a.aq||{}, y = b.aq||{}, n = (x.t||0) >= (y.t||0) ? x : y, w = {...n}, keys = (p,q) => new Set([...Object.keys(p||{}),...Object.keys(q||{})]); // fish tank: purchases add up, settings come from the newer copy
    w.own = {}; for (const i of keys(x.own,y.own)) w.own[i] = Math.min((x.own||{})[i]||Infinity, (y.own||{})[i]||Infinity);
    w.sp = {}; for (const d of keys(x.sp,y.sp)) w.sp[d] = Math.max((x.sp||{})[d]||0, (y.sp||{})[d]||0);
    for (const k of ['fb','fu']) { w[k] = {}; for (const d of keys(x[k],y[k])) { const p = (x[k]||{})[d]||{}, q = (y[k]||{})[d]||{}; w[k][d] = {}; for (const f of keys(p,q)) w[k][d][f] = Math.max(p[f]||0, q[f]||0); } }
    w.sh = {...x.sh, ...y.sh}; w.fi = {...x.fi, ...y.fi}; o.aq = w; } // fi: each fish bought since v11, kept from both copies
  o.ach = {...a.ach}; for (const i in b.ach) o.ach[i] = Math.min(o.ach[i]||Infinity, b.ach[i]);
  return o;
}
let saveWarned = false;
function save() { if (!store.set('save:'+SLOT, S) && !saveWarned) { saveWarned = true; toast('This browser is blocking storage, so progress can’t be saved here.'); } }
function setPref(fn) { fn(S); S.t = Date.now(); save(); look(); sync(); }
let soon; const syncSoon = () => { clearTimeout(soon); soon = setTimeout(sync, 2500); };
const tot = k => Object.values(S.dev).reduce((n,d) => n + (d[k]||0), 0), best = k => Math.max(0, ...Object.values(S.dev).map(d => d[k]||0));
const bump = (k,n=1) => { const d = S.dev[DEV] = S.dev[DEV] || {}; d[k] = (d[k]||0) + n; };
const peak = (k,v) => { const d = S.dev[DEV] = S.dev[DEV] || {}; d[k] = Math.max(d[k]||0, v); };
/* No top level. Each level costs a bit more until 50; from there on every level is 3,000 XP. */
const xpFor = L => L<=50 ? 30*(L-1)*L : 73500 + (L-50)*3000;
const levelOf = xp => xp >= 73500 ? 50 + Math.floor((xp-73500)/3000) : Math.max(1, Math.floor((1+Math.sqrt(1+xp/7.5))/2 + 1e-9));
const level = () => levelOf(tot('xp'));
/* Coins are worked out from everything you've done, so all past practice counts: 1 per 2 XP, 50 per achievement, and a bonus for each Pokémon's best medal. Spending is saved separately (S.aq.sp). */
const MEDALC = [0,15,40,100,250];
const coinsEarned = () => Math.floor(tot('xp')/2) + coinBonus() + 50*Object.keys(S.ach||{}).length + Object.keys(S.mons).reduce((n,i) => n + MEDALC[topTier(+i)], 0);
/* Coin boosts. Long practice days and streaks pay more per XP. Worked out from each day's XP history, so past days count too, and it only ever adds. */
const STREAKX = [[30,2,'30-day streak'],[14,1.6,'2-week streak'],[7,1.35,'1-week streak'],[3,1.15,'3-day streak']];
const VOLX = [[0,150,1],[150,400,1.25],[400,800,1.5],[800,Infinity,2]];
const streakX = n => (STREAKX.find(([d]) => n>=d) || [0,1])[1];
const dayCoins = (xp, st) => VOLX.reduce((c,[a,b,m]) => c + Math.max(0, Math.min(xp,b)-a)*m, 0) * .5 * streakX(st);
const nextDay = k => { const d = new Date(k+'T12:00'); d.setDate(d.getDate()+1); return dayKey(d); };
function coinBonus() { const days = Object.keys(S.days||{}).filter(k => dayXp(k) > 0).sort(); let extra = 0, run = 0, prev = null;
  for (const k of days) { let ok = !!prev, d = prev && nextDay(prev); while (ok && d < k) { if (!(S.fz||{})[d]) ok = false; d = nextDay(d); } run = ok ? run+1 : 1; const xp = dayXp(k); extra += dayCoins(xp, run) - xp*.5; prev = k; }
  return Math.max(0, Math.floor(extra)); }
function coinRate() { const xp = dayXp(dayKey()), st = streak() + (dayXp(dayKey()) ? 0 : 1), sx = streakX(st), tier = VOLX.find(([a,b]) => xp < b), nx = VOLX[VOLX.indexOf(tier)+1];
  return {sx, vx:tier[2], all:+(sx*tier[2]).toFixed(2), st:(STREAKX.find(([d]) => st>=d)||[])[2], next:nx ? nx[0]-xp : 0, nvx:nx ? nx[2] : 0}; }
const rateLine = () => { const r = coinRate(); return `You’re earning <b>×${r.all}</b> coins per XP right now${r.st||r.vx>1?` (${[r.st?`${r.st} ×${r.sx}`:'', r.vx>1?`a long day ×${r.vx}`:''].filter(Boolean).join(', ')})`:''}.${r.next?` ${fmt(r.next)} more XP today raises it to ×${+(r.sx*r.nvx).toFixed(2)}.`:''}`; };
const RANKS = [[1,'New trainer'],[5,'Route walker'],[10,'Tall grass regular'],[20,'Gym challenger'],[35,'Badge collector'],[50,'Gym leader'],[65,'Elite trainer'],[80,'Champion'],[100,'Pokédex master'],[150,'Hall of Famer'],[200,'Living legend'],[300,'Timeless trainer'],[500,'Mythical trainer'],[1000,'One in a million']];
const rank = L => RANKS.filter(r => r[0] <= L).pop()[1];
const dayXp = k => Object.values(S.days[k]||{}).reduce((a,b)=>a+b,0);
function streak() { let n = 0; const d = new Date(); if (!dayXp(dayKey(d))) d.setDate(d.getDate()-1); for (;;) { const k = dayKey(d); if (dayXp(k)) n++; else if (!(S.fz||{})[k]) break; d.setDate(d.getDate()-1); } return n; } // frozen days keep a streak alive but don't add to it
const rec = id => S.mons[id] || {b:0,d:0,l:0,c:0,w:0,t:0,i:0}, box = id => S.mons[id] ? S.mons[id].b : 0;
const isDue = id => box(id) > 0 && rec(id).d <= Date.now();
const dueList = () => MONS.filter(m => isDue(m.i)).map(m => [m, troubleOf(m.i), rec(m.i).d]).sort((a,b) => b[1]-a[1] || a[2]-b[2]).map(x => x[0]); // the ones you miss most come first
const newList = () => { const st = S.set.start, rot = g => (g - st + 100) % 100; return MONS.filter(m => !box(m.i)).sort((a,b) => rot(a.g)-rot(b.g) || a.i-b.i); };
function count(list) { const c = {all:list.length,met:0,learn:0,known:0,master:0}; for (const m of list) { const b = stage(m.i); if (b) c.met++; if (b>=6) c.master++; else if (b===5) c.known++; else if (b) c.learn++; } return c; }
function putRec(id, r) { r.l = Date.now(); S.mons[id] = r; }
function introduce(id) { const r = {...rec(id)}; if (!r.b) { r.b = 1; r.d = Date.now(); r.i = Date.now(); putRec(id, r); } }
/* Multiple choice can carry a Pokémon to Familiar. Only typing the name from memory goes further,
   and only when enough days have passed for it to count as remembering. */
function grade(id, ok, hard) {
  const r = {...rec(id)}, from = r.b, now = Date.now();
  ok ? r.c++ : r.w++;
  if (!ok) { r.b = Math.max(1, r.b-2); r.d = now; if (!r.i) r.i = now; }
  else if (hard && r.b < 3 && now - (r.i||0) > 20*36e5) { r.b = 3; r.d = plusDays(WAIT[3]); if (!r.i) r.i = now - DAY; }
  else if (!r.b) { r.b = 1; r.d = now; r.i = now; }
  else if (r.d <= now) { if (r.b < 3 || hard) r.b = Math.min(6, r.b+1); r.d = plusDays(r.b===from && r.b<6 ? 1 : waitFor(WAIT[r.b], 'n:'+id, r.c, r.w)); }
  putRec(id, r); return [from, r.b];
}
/* Types are the hardest part to memorize, so they have their own, slower track: eight steps, at most one
   step per Pokémon or matchup per day, longer and longer waits, and a miss only costs one step. */
const TWAIT = [0,1,1,2,3,5,7,14,30], TSTEPS = 8, GSTEPS = 5;
const LADDER = [['fire','water','grass'],['electric','normal'],['ground','rock'],['flying','bug'],['fighting','psychic'],['poison','ice'],['ghost','dark'],['steel','fairy'],['dragon']];
const mkey = (t,k) => t+'-'+k, mrec = (t,k) => S.types[mkey(t,k)], mbox = (t,k) => { const r = mrec(t,k); return !r ? 0 : r.b===undefined ? Math.min(2, r.s||0) : r.b; }, mdue = (t,k) => { const r = mrec(t,k); return !!r && (r.d||0) <= Date.now(); };
const tbox = id => { const r = S.mons[id]; return !r ? 0 : r.tb===undefined ? Math.min(2, r.t||0) : r.tb; }, tdue = id => ((S.mons[id]||{}).td||0) <= Date.now();
const basics = t => ['strong','weak'].filter(k => KINDS[k].f(TYPES.indexOf(t)).length);
const slow = (b, ok, due, max=TSTEPS) => ok ? (due ? Math.min(max, b+1) : b) : Math.max(0, b-1);
/* one answer on a slow track: returns [new step, when it's due]. A right answer straight after seeing the solution earns no step. */
/* Poké Balls: 28 of them, opened a few at a time in the order the games added them. Memory lives in S.balls, one entry per ball. */
const BALLS = [['poke-ball','Poké Ball','The standard ball every trainer starts with.'],['great-ball','Great Ball','Catches better than a Poké Ball.'],['ultra-ball','Ultra Ball','Catches better than a Great Ball.'],['master-ball','Master Ball','Catches any wild Pokémon without fail.'],
 ['safari-ball','Safari Ball','Only used inside the Safari Zone.'],['premier-ball','Premier Ball','A bonus ball for buying ten Poké Balls at once.'],['net-ball','Net Ball','Works best on Water and Bug types.'],['dive-ball','Dive Ball','Works best on Pokémon found in the water.'],['nest-ball','Nest Ball','Works best on low-level Pokémon.'],['repeat-ball','Repeat Ball','Works best on a species you’ve caught before.'],['timer-ball','Timer Ball','Works better the longer the battle goes on.'],['luxury-ball','Luxury Ball','The Pokémon inside grows friendly faster.'],
 ['fast-ball','Fast Ball','Works best on fast Pokémon that tend to run away.'],['level-ball','Level Ball','Works best when your Pokémon is a higher level than the wild one.'],['lure-ball','Lure Ball','Works best on Pokémon hooked with a fishing rod.'],['heavy-ball','Heavy Ball','Works best on very heavy Pokémon.'],['love-ball','Love Ball','Works best on the opposite gender of your own Pokémon of the same species.'],['friend-ball','Friend Ball','The Pokémon inside starts out friendly.'],['moon-ball','Moon Ball','Works best on Pokémon that evolve with a Moon Stone.'],['sport-ball','Sport Ball','Used in the Bug-Catching Contest.'],['park-ball','Park Ball','Used to bring Pokémon over in Pal Park.'],
 ['dusk-ball','Dusk Ball','Works best at night or in caves.'],['heal-ball','Heal Ball','Heals the Pokémon it catches.'],['quick-ball','Quick Ball','Works best on the very first turn of a battle.'],['cherish-ball','Cherish Ball','A rare ball that holds special event Pokémon.'],['dream-ball','Dream Ball','Linked to dreams; later games make it best on sleeping Pokémon.'],['beast-ball','Beast Ball','Made for Ultra Beasts, and weak on anything else.'],['strange-ball','Strange Ball','Holds Pokémon that came from somewhere unusual.']].map(([id,n,d],i) => ({id, n, d, i}));
const BALLBY = new Map(BALLS.map(b => [b.id, b])), BSTEPS = 6, BSTART = 4, BADD = 3;
const brec = id => (S.balls||{})[id], bbox = id => (brec(id)||{}).b||0, bdue = id => { const r = brec(id); return !r || !r.d || r.d <= Date.now(); };
const ballsOpen = () => { let n = BSTART; while (n < BALLS.length && BALLS.slice(0,n).every(b => bbox(b.id) >= 2)) n = Math.min(BALLS.length, n + BADD); return BALLS.slice(0, n); };
const lev = (a, b) => { const d = Array.from({length:a.length+1}, (_,i) => [i]); for (let j=1;j<=b.length;j++) d[0][j] = j; for (let i=1;i<=a.length;i++) for (let j=1;j<=b.length;j++) d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[a.length][b.length]; };
const ballPic = id => ITEMPIC + id + '.png';
function ballItems(len) { const open = ballsOpen(), out = [], met = new Set(); const order = [...open].sort((a,b) => (!!brec(a.id)) - (!!brec(b.id)) || (bdue(b.id)-bdue(a.id)) || bbox(a.id)-bbox(b.id) || Math.random()-.5);
  for (let i=0; out.filter(x=>x.k==='ball').length < (len||Math.max(10, open.length*2)) && i < 400; i++) { const b = order[i % order.length]; if (!brec(b.id) && !met.has(b.id)) { met.add(b.id); out.push({k:'ballintro', b:b.id}); } const x = bbox(b.id); out.push({k:'ball', b:b.id, v: x>=4 ? 'type' : x>=2 ? (Math.random()<.5?'type':'find') : (Math.random()<.5?'pick':'find')}); }
  return out; }
const ballDecoys = id => shuffle(ballsOpen().length >= 4 ? ballsOpen().filter(b=>b.id!==id) : BALLS.slice(0,6).filter(b=>b.id!==id)).slice(0,3);
const climb = (b, d, due, ok, again, max, f=x=>x) => again && ok ? [b, plusDays(1)] : [slow(b,ok,due,max), !ok ? Date.now() : due ? plusDays(f(TWAIT[slow(b,ok,due,max)])) : d];
/* Generations: locked until training has gone through Gen 1 and 2 and reached Gen 3. */
const gbox = id => rec(id).gb || 0, gdue = id => (rec(id).gd||0) <= Date.now();
const genOpen = () => { let g3 = false; for (const m of MONS) { if (m.g<3) { if (!box(m.i)) return false; } else if (m.g===3 && box(m.i)) g3 = true; } return g3; };
/* A Pokémon is mastered only when every part is: name, type, shadow, shiny, the matchups of its types, and its generation once that's unlocked.
   Anything mastered before generations unlock keeps its crown. */
const matchFull = t => basics(t).every(k => mbox(t,k) >= TSTEPS), monTypes = id => BY.get(id).t.map(t => TYPES[t-1]);
const mastered = id => box(id)>=6 && tbox(id)>=TSTEPS && monTypes(id).every(matchFull) && (!!rec(id).m || (sbox(id)>=SSTEPS && ybox(id)>=SSTEPS && (gbox(id)>=GSTEPS || !genOpen())));
const stage = id => { const b = box(id); return b<5 ? b : mastered(id) ? 6 : tbox(id)>=4 ? 5 : 4; };
/* finishing a matchup can complete several Pokémon at once, so every one gets checked */
const crown = () => MONS.filter(m => box(m.i)>=6 && !rec(m.i).m && mastered(m.i)).map(m => { putRec(m.i,{...rec(m.i), m:Date.now()}); return m; });
const working = () => MONS.filter(m => { const s = stage(m.i); return s>0 && s<6; });
function openTypes() { const out = []; for (const g of LADDER) { const past = out.every(t => basics(t).every(k => mbox(t,k) >= 2)), begun = g.some(t => basics(t).some(k => mrec(t,k))); if (out.length && !past && !begun) break; out.push(...g); } return out; }
function nextMatch() { // reviews that are due come first; a new matchup is taught only when nothing is waiting
  const all = openTypes().flatMap(t => basics(t).map(k => [t,k])), due = all.filter(([t,k]) => mrec(t,k) && mdue(t,k)).sort((x,y) => (mrec(...x).d||0)-(mrec(...y).d||0)); const today = Object.values(S.types).some(r => r.n===dayKey()), neu = all.find(([t,k]) => !mrec(t,k)), add = neu && !today ? [neu] : [];
  if (due.length) return [...due.slice(0,4), ...(due.length<=4?add:[])];
  if (add.length) return add; const known = all.filter(([t,k]) => mrec(t,k)); return known.length ? [known[rnd(known.length)]] : []; }
function addXp(n) { const before = level(); bump('xp', n); const k = dayKey(); (S.days[k] = S.days[k]||{})[DEV] = (S.days[k][DEV]||0) + n; const L = level(); if (L > before && sess) sess.levelUp = L;
  checkGift(); return L > before; }
const qToday = () => dayN('q'), qGoal = () => S.set.qg || 10;
function checkGift() { const k = dayKey(); if (qToday() >= qGoal() && !(S.gd||(S.gd={}))[k]) { const n = S.gd[k] = streak()%7===0 ? 3 : 1, l = giftItems().slice(-n); if (sess) sess.gift = l; toast(n>1 ? `A full week! Today’s gift is 3 items.` : `Daily gift: ${TNAME.get(l[0])||'a surprise'}!`); } }

/* ============================================================ achievements */
const G8 = {star:'...##...|...##...|########|.######.|..####..|.######.|.##..##.|.#....#.',bolt:'....###.|...###..|..###...|.######.|...###..|..###...|.###....|.#......',flame:'...#....|...##...|..####..|.##.###.|.######.|######.#|.##..##.|..####..',leaf:'.....###|...#####|..####.#|.####.##|.###.##.|.##.###.|.#.###..|#.......',drop:'...#....|...##...|..####..|.######.|.######.|.##.###.|.###.##.|..####..',crown:'#..##..#|#..##..#|##.##.##|########|########|.######.|........|.######.',eye:'........|..####..|.######.|##.##.##|##.##.##|.######.|..####..|........',book:'........|###..###|####.###|#.#.#.#.|####.###|#.#.#.#.|####.###|...##...',moon:'..###...|.##.....|##......|##......|##......|###....#|.######.|..####..',sun:'#..##..#|.#....#.|..####..|#.####.#|#.####.#|..####..|.#....#.|#..##..#',hit:'##....##|###..###|.######.|..####..|..####..|.######.|###..###|##....##',flag:'##......|######..|########|########|######..|##......|##......|##......'};
const badge = (g, c) => { const r = []; const px = (x,y,w,h,f) => r.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`);
  px(4,0,8,16,'#282c48');px(0,4,16,8,'#282c48');px(2,2,12,12,'#282c48');px(4,1,8,14,c);px(1,4,14,8,c);px(3,3,10,10,c);px(4,1,7,1,'#ffffff88');px(1,4,1,7,'#ffffff88');
  G8[g].split('|').forEach((l,y)=>[...l].forEach((ch,x)=>ch==='#'&&px(x+4,y+4,1,1,'#fff'))); return `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${r.join('')}</svg>`; };
function achievements() {
  const c = count(MONS), L = [], add = (id,n,d,g,col,goal,val) => L.push({id,n,d,g,col,goal,val});
  [[1,'First encounter'],[25,'Getting around'],[100,'Crowded party'],[251,'Two regions deep'],[500,'Halfway there'],[750,'Long road'],[1025,'Seen them all']].forEach(([n,t])=>add('met'+n,t,`Meet ${fmt(n)} Pokémon`,'eye','#2b7fb8',n,c.met));
  const kn = c.known + c.master; [[10,'Good memory'],[50,'Sharp memory'],[151,'Original count'],[400,'Walking Pokédex'],[1025,'Professor']].forEach(([n,t])=>add('known'+n,t,`Reach “Known well” with ${fmt(n)} Pokémon`,'book','#3f8a3f',n,kn));
  [[1,'First master'],[25,'Mastermind'],[151,'Mastery machine'],[500,'Half mastered'],[1025,'Gotta know ’em all']].forEach(([n,t])=>add('mas'+n,t,`Master ${fmt(n)} Pokémon`,'crown','#b37a00',n,c.master));
  for (const [g,r] of GENS) { const k = count(MONS.filter(m=>m.g===g)); if (!k.all) continue; add('gm'+g,`${r} explorer`,`Meet every Pokémon from ${r}`,'flag','#4a62b8',k.all,k.met); add('gx'+g,`${r} champion`,`Master every Pokémon from ${r}`,'star','#b8336a',k.all,k.master); }
  const st = Math.max(best('streak'), streak()); [[3,'Warming up'],[7,'One full week'],[14,'Two weeks strong'],[30,'Monthly habit'],[60,'Two-month march'],[100,'Hundred-day trek'],[180,'Half a year'],[365,'All year round']].forEach(([n,t])=>add('st'+n,t,`Practice ${n} days in a row`,'flame','#d1541c',n,st));
  const lv = level(); [[5,'Level 5'],[10,'Level 10'],[25,'Level 25'],[50,'Level 50'],[75,'Level 75'],...[100,150,200,250,300,400,500,750,1000].map(n=>[n,'Level '+fmt(n)])].forEach(([n,t])=>add('lv'+n,t,`Reach trainer level ${n}`,'bolt','#8a6a00',n,lv));
  const cb = best('combo'); [[10,'Ten in a row'],[25,'On fire'],[50,'Unstoppable'],[100,'Untouchable']].forEach(([n,t])=>add('cb'+n,t,`Answer ${n} in a row correctly`,'hit','#a8322c',n,cb));
  add('perf1','Flawless','Finish a 10+ question quiz with no mistakes','star','#7a4cc0',1,tot('perfect')); add('perf10','Flawless ×10','Finish 10 perfect quizzes','star','#7a4cc0',10,tot('perfect'));
  add('sh50','Shadow reader','Name 50 Pokémon from silhouette','moon','#40456e',50,tot('m_nameS')+tot('m_pickS')); add('sh500','Shadow master','Name 500 Pokémon from silhouette','moon','#40456e',500,tot('m_nameS')+tot('m_pickS'));
  add('zm25','Eye for detail','Solve 25 close-ups','eye','#0f7f86',25,tot('m_zoom')); add('zm250','Microscope','Solve 250 close-ups','eye','#0f7f86',250,tot('m_zoom'));
  add('ty100','Type reader','Get 100 “What type?” questions right','leaf','#458c33',100,tot('m_types'));
  const mts = TYPES.flatMap(t=>basics(t).map(k=>mbox(t,k))), tys = MONS.map(m=>tbox(m.i));
  add('mt5','Type student','Get 5 type matchups halfway memorized','sun','#c46a12',5,mts.filter(b=>b>=3).length); add('mt36','Matchup expert','Fully memorize every type’s strengths and weaknesses','sun','#c46a12',mts.length,mts.filter(b=>b>=TSTEPS).length);
  add('tk25','Type casting','Get the types of 25 Pokémon halfway memorized','leaf','#458c33',25,tys.filter(b=>b>=3).length); add('tk151','Type scholar','Fully memorize the types of 151 Pokémon','leaf','#458c33',151,tys.filter(b=>b>=TSTEPS).length);
  add('gen3','Time traveler','Reach Gen 3 and unlock the generation quiz','flag','#3f7f5a',1,genOpen()?1:0); add('gn100','Historian','Get 100 generation questions right','book','#3f7f5a',100,tot('m_gen'));
  add('perf50','Perfectionist','Finish 50 perfect quizzes','star','#7a4cc0',50,tot('perfect')); add('ty1000','Type professor','Get 1,000 “What type?” questions right','leaf','#458c33',1000,tot('m_types'));
  add('du100','Sparring partner','Get 100 quick matchups right','hit','#a8322c',100,tot('m_duel')); add('du1000','Battle tactician','Get 1,000 quick matchups right','hit','#a8322c',1000,tot('m_duel')); add('gn1000','Time lord','Get 1,000 generation questions right','book','#3f7f5a',1000,tot('m_gen')); add('q50000','Fifty thousand answers','Answer 50,000 questions','drop','#3566c4',50000,tot('q'));
  const stk = MONS.filter(m=>topStage(m.i)>=3).length; [[10,'Sticker starter'],[50,'Sticker collector'],[151,'Sticker album']].forEach(([n,t])=>add('pl'+n,t,`Earn ${n} Pokémon stickers`,'eye','#c0567a',n,stk));
  const gdn = Object.keys(S.gd||{}).length; [[7,'Gift getter'],[30,'Gift lover'],[100,'Gift hoarder']].forEach(([n,t])=>add('gf'+n,t,`Open your daily gift on ${n} days`,'star','#b37a00',n,gdn));
  [[10,'In training'],[100,'Training veteran'],[500,'Training legend']].forEach(([n,t])=>add('tr'+n,t,`Finish ${n} training sessions`,'bolt','#8a6a00',n,tot('train')));
  for (const t of LADDER.flat()) { const v = Math.min(...basics(t).map(k=>mbox(t,k))), T = cap(t); add('ts-'+t,T+' student',`Get ${T}’s matchups halfway memorized`,'sun',TCOL[t],TSTEPS/2,v); add('tm-'+t,T+' master',`Fully memorize ${T}’s matchups`,'crown',TCOL[t],TSTEPS,v); }
  add('sy25','Shiny spotter','Spot 25 real shinies','star','#b8860b',25,tot('m_shiny')); add('sy250','Shiny hunter','Spot 250 real shinies','star','#b8860b',250,tot('m_shiny'));
  const tr = MONS.map(m=>topTier(m.i)); for (const [i,k,nm,gl] of [[1,'br','Bronze','sun'],[2,'si','Silver','moon'],[3,'go','Gold','star']]) for (const [n,t] of [[10,'collector'],[100,'hoard']]) add('md-'+k+n,nm+' '+t,`Earn a ${nm.toLowerCase()} medal or better with ${n} Pokémon`,gl,['#a35a28','#62708c','#a87a00'][i-1],n,tr.filter(x=>x>=i).length);
  const pw = MONITEMS.filter(x=>x.k!=='aura'||x.it.id==='twin'), pg = pw.filter(x=>unlocked(x.it)).length; add('pi5','Kitted out','Earn 5 Pokémon items','leaf','#458c33',5,pg); add('pi25','Wardrobe wonder','Earn 25 Pokémon items','leaf','#458c33',25,pg); add('piall','Dressed by everyone','Earn every Pokémon item','crown','#b37a00',pw.length,pg);
  const gw = TYPES.filter(t=>gwin(t).n).length; add('ga1','First badge','Win a type gauntlet','hit','#a8322c',1,gw); add('ga8','Eight badges','Win gauntlets for 8 types','hit','#a8322c',8,gw); add('ga18','Undefeated','Win a gauntlet for all 18 types','crown','#a8322c',18,gw);
  [[10,'Quick eyes'],[20,'Shadow sprinter'],[30,'Faster than light']].forEach(([n,t])=>add('rs'+n,t,`Score ${n} in Shadow Rush`,'bolt','#40456e',n,best('rush')));
  [[1,'Mission accomplished'],[10,'On assignment'],[50,'Special agent']].forEach(([n,t])=>add('ms'+n,t,n>1?`Finish all 3 daily missions on ${n} days`:'Finish all 3 daily missions in one day','flag','#2b7fb8',n,missionGifts()));
  add('ev50','Evolution expert','Get 50 evolution questions right','leaf','#3f7f5a',50,tot('m_evo')); add('ev500','Evolution professor','Get 500 evolution questions right','leaf','#3f7f5a',500,tot('m_evo'));
  add('fx25','Learning from it','Fix 25 mistakes','book','#7a4cc0',25,tot('fix')); add('fx250','No mistake left behind','Fix 250 mistakes','book','#7a4cc0',250,tot('fix'));
  add('q1000','Thousand answers','Answer 1,000 questions','drop','#3566c4',1000,tot('q')); add('q10000','Ten thousand answers','Answer 10,000 questions','drop','#3566c4',10000,tot('q'));
  return L;
}
function checkAch() { const got = achievements().filter(a => a.val >= a.goal && !S.ach[a.id]); for (const a of got) { S.ach[a.id] = Date.now(); if (sess) sess.ach.push(a); } return got; }

/* ============================================================ look & sound */
const NAVI = {home:'.....##.....|....####....|...######...|..########..|.##########.|############|.##########.|.###....###.|.###....###.|.###....###.|.###....###.|............',tank:'............|....####....|..#######..#|.##.######.#|############|############|.#########.#|..#######..#|....####....|............|..#...#.....|............',practice:'............|..########..|.##########.|##.#####..##|#...####..##|##.###..####|######..####|.##########.|.###....###.|.##......##.|............|............',dex:'............|#####..#####|######.#####|#....#.#...#|######.#####|#....#.#...#|######.#####|#....#.#...#|######.#####|######.#####|.....##.....|............',trainer:'....####....|...######...|...######...|...######...|....####....|............|..########..|.##########.|.##########.|.##########.|.##########.|............'};
const icon = g => `<svg viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${NAVI[g].split('|').map((l,y)=>[...l].map((c,x)=>c==='#'?`<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`:'').join('')).join('')}</svg>`;
const CARTS = {berry:'#c9306c',red:'#c62828',blue:'#2459c4',teal:'#0b7a80',grape:'#6b3fb5',kiwi:'#3f7d16'};
/* ---- themes: each has its own colors, pattern, battle scene, menu marker, window shape and sound pitch */
const MOTIF = {
  note:['...##','...#.#','...#..#','...#','.###','####','.##'], flame:['...#','..##','..###','.####.#','.######','#######','##oo###','.#ooo#.','..###..'],
  orb:['..###..','.#...#.','#..o..#','#.ooo.#','#..o..#','.#...#.','..###..'], bubble:['..###..','.#...#.','#.o...#','#o....#','#.....#','.#...#.','..###..'],
  gem:['...#...','..###..','.##o##.','##ooo##','.##o##.','..###..','...#...'], shell:['.#.#.#.','#######','#.#.#.#','#.#.#.#','.#####.','..###..','..#.#..'],
  wisp:['...#..','..##..','..###.','.####.','#o##o#','######','.####.'], zzz:['#####..','...#...','..#....','.#.....','#####.#','.....#.','....###'],
  bow:['#.....#','##...##','###o###','##ooo##','###o###','##...##','#.....#'], star4:['...#...','...#...','..#o#..','##ooo##','..#o#..','...#...','...#...'],
  feather:['.....##','....###','...###.','..##o#.','.##o#..','##o#...','#o.....'], ring:['..###..','.#ooo#.','#o...o#','#o...o#','#o...o#','.#ooo#.','..###..'],
  moon:['..####.','.##....','##.....','##.....','##.....','.##...#','..####.'], bolt:['...###','..###.','.###..','######','..###.','.###..','.#....']
};
const THEMES = [
  {id:'classic', n:'Classic', sw:['#7cc766','#282c48','#14301a']},
  {id:'jigglypuff', n:'Jigglypuff', mon:39, m:'note', pitch:1.26, sw:['#ffd3e6','#c2297a','#4a1a38'], bg:'#f9a9cb', mk:['#ffc9de','#fff0f7'], pal:{sky:['#ffc2dc','#ffd2e6','#ffe2ef','#fff1f8'],cloud:'#ffffff',far:'#f3a3c8',mid:'#ee8fbb',g:['#f9b6d2','#f5a6c7','#ffd0e3'],edge:'#d9679c',plat:'#fff0f7',pe:'#ee8fbb',fl:'#ffffff'}},
  {id:'charizard', n:'Charizard', mon:6, dark:1, m:'flame', pitch:.8, sw:['#7d1f0e','#f08a35','#ffeeda'], bg:'#7d1f0e', mk:['#b5350f','#f08a1f'], pal:{sky:['#3a0d12','#6e1a14','#b23a16','#f07a22'],cloud:'#8a2a1a',far:'#5a1614',mid:'#3f0f10',g:['#6b2416','#5c1d12','#ff9a2e'],edge:'#ffb02e',plat:'#d9641a',pe:'#8f2c10',fl:'#ffd84d'}},
  {id:'mewtwo', n:'Mewtwo', mon:150, dark:1, m:'orb', pitch:.64, sw:['#2c1c52','#a67cf0','#f1eaff'], bg:'#1b1036', mk:['#4a2f85','#6fe3d6'], pal:{sky:['#0e0824','#1f1246','#37206f','#5a38a0'],cloud:'#4a2f85',far:'#2d1a5c',mid:'#221349',g:['#3b2575','#33206a','#6fe3d6'],edge:'#8f6cf0',plat:'#8f6cf0',pe:'#4d2f96',fl:'#6fe3d6'}},
  {id:'vaporeon', n:'Vaporeon', mon:134, m:'bubble', pitch:1.06, sw:['#c4ecf8','#0b6fa8','#0c3350'], bg:'#4aa9d4', mk:['#7cc9e8','#d9f5ff'], pal:{sky:['#2f9fd0','#57b8df','#86d0ec','#bfe9f7'],cloud:'#e6fbff',far:'#4aa3c8',mid:'#3587b0',g:['#f3e2ae','#e9d596','#fff3cf'],edge:'#eafcff',plat:'#8fdcf0',pe:'#4fb3d4',fl:'#f58fbd'}},
  {id:'umbreon', n:'Umbreon', mon:197, dark:1, m:'moon', pitch:.9, sw:['#1b1c26','#e8b923','#f7f1d8'], bg:'#0f1017', mk:['#2b2c3a','#e8b923'], pal:{sky:['#07080e','#10121d','#1b1e30','#2a2f49'],cloud:'#23273b',far:'#191b29',mid:'#11131d',g:['#23262f','#1d2029','#3a3f4c'],edge:'#e8b923',plat:'#4a4632',pe:'#2a291f',fl:'#e8b923'}},
  {id:'pikachu', n:'Pikachu', mon:25, m:'bolt', pitch:1.12, sw:['#ffe04a','#c4281c','#33240d'], bg:'#f7cf33', mk:['#ffe47a','#e3a90c'], pal:{sky:['#fff0a0','#fff4b8','#fff8d2','#fffcea'],cloud:'#ffffff',far:'#f2cf5a',mid:'#e6b93a',g:['#c9dc6a','#bcd05c','#e0ee94'],edge:'#8f9c38',plat:'#fff3a8',pe:'#d9b02e',fl:'#e0402e'}},
  {id:'eon', n:'Latias & Latios', mon:380, mon2:381, m:'gem', pitch:1.1, u:{lv:10}, sw:['#ffe0d8','#3f5fd0','#2a2350'], bg:'#8a9ee8', mk:['#a8b8f0','#ffd0d8'], pal:{sky:['#2c3274','#5d4590','#c25a7c','#f59e6c'],cloud:'#f7b8a8',far:'#4a4488',mid:'#38366e',g:['#3f6fc4','#3462b0','#9cc8f5'],edge:'#f5d2a0',plat:'#f0d6a8',pe:'#b08458',fl:'#ffd0e0'}},
  {id:'lapras', n:'Lapras', mon:131, m:'shell', pitch:.95, u:{lv:20}, sw:['#fde3b0','#2f7fb0','#173d5c'], bg:'#f5b98a', mk:['#f8cba0','#fff2dc'], pal:{sky:['#d8667a','#f2906c','#f8bc7c','#fde2ae'],cloud:'#ffe4c8',far:'#9a6a9c',mid:'#7c5a8c',g:['#2f80b2','#2970a2','#8fd2f2'],edge:'#ffe4b4',plat:'#f3e2ae',pe:'#d4b070',fl:'#fff6dc'}},
  {id:'gengar', n:'Gengar', mon:94, dark:1, m:'wisp', pitch:.72, u:{lv:35}, sw:['#2a1640','#b98af5','#f1e8ff'], bg:'#1c1030', mk:['#3a2258','#b98af5'], pal:{sky:['#100822','#22113c','#38195a','#562878'],cloud:'#3a2258',far:'#2a1642',mid:'#1c0f2e',g:['#2a1d3d','#231833','#4a3a66'],edge:'#8a4fe0',plat:'#3a2a5a',pe:'#8a4fe0',fl:'#b98af5'}},
  {id:'snorlax', n:'Snorlax', mon:143, m:'zzz', pitch:.7, u:{mon:143,t:2}, sw:['#e0f4ec','#2f8a8a','#1f4a52'], bg:'#9fd4c8', mk:['#b8e2d8','#ffffff'], pal:{sky:['#8acccc','#a6dad6','#c4e8e0','#e2f4ec'],cloud:'#ffffff',far:'#8cc4a2',mid:'#74b48c',g:['#9ad48a','#8cc87c','#bae6a2'],edge:'#5f9a5a',plat:'#f7efd8',pe:'#d86a5a',fl:'#fff3a8'}},
  {id:'sylveon', n:'Sylveon', mon:700, m:'bow', pitch:1.22, u:{mon:700,t:3}, sw:['#fde8f2','#e05f9a','#5a3478'], bg:'#f6c4dc', mk:['#f9d6e6','#bfe4f8'], pal:{sky:['#f4b0d4','#f8cbe2','#d2e8fa','#ecf6ff'],cloud:'#ffffff',far:'#f2bcd8',mid:'#eaa6cc',g:['#fde6f0','#f8d6e6','#ffffff'],edge:'#e8a0c8',plat:'#ffffff',pe:'#8fd0f0',fl:'#ffd84d'}},
  {id:'mew', n:'Mew', mon:151, m:'star4', pitch:1.34, u:{n:25,t:3}, sw:['#f4ecff','#ef6fae','#3a2a5a'], bg:'#b8e4cc', mk:['#cdeedb','#ffc8e4'], pal:{sky:['#ffbce2','#f6d4f0','#dee6ff','#f4f0ff'],cloud:'#ffffff',far:'#6fb89a',mid:'#4f9a7a',g:['#7fcf8f','#6fbf80','#aae8b2'],edge:'#3f8a5a',plat:'#e8dcc8',pe:'#b0a080',fl:'#ff8fc8'}},
  {id:'lugia', n:'Lugia', mon:249, dark:1, m:'feather', pitch:.84, u:{ach:'ga8'}, sw:['#16294a','#c8d6f0','#eaf2ff'], bg:'#13223e', mk:['#22385e','#c8d6f0'], pal:{sky:['#07122a','#112042','#1c325c','#2c4876'],cloud:'#34466a',far:'#1a2a44',mid:'#142238',g:['#0f2e55','#0c264a','#4a7ab8'],edge:'#c8d6f0',plat:'#c8d6f0',pe:'#5f8fe0',fl:'#c8d6f0'}},
  {id:'rayquaza', n:'Rayquaza', mon:384, dark:1, m:'ring', pitch:.66, u:{mon:384,t:4}, sw:['#0f2a22','#f2c14a','#eafff4'], bg:'#0a1f1a', mk:['#173a30','#f2c14a'], pal:{sky:['#020a1a','#06223a','#0a3f4a','#10604f'],cloud:'#b8d4e0',far:'#9fc0d2',mid:'#bcd6e2',g:['#d8e8f0','#c8dce8','#ffffff'],edge:'#ffffff',plat:'#1f4a3c',pe:'#f2c14a',fl:'#f2c14a'}}
];
const themeNow = () => THEMES.find(t => t.id===S.set.theme) || THEMES[0];
/* Unlockable themes. Each rule only ever goes up (levels, achievements, medals), so a theme never locks again, and anything already earned counts. */
const metTier = t => Object.keys(S.mons).reduce((n,i) => n + (topTier(+i)>=t ? 1 : 0), 0);
const themeProg = T => { const u = T.u; if (!u) return [1,1]; if (u.lv) return [Math.min(level(),u.lv), u.lv]; if (u.ach) { const a = achievements().find(x=>x.id===u.ach); return S.ach[u.ach] ? [1,1] : a ? [Math.min(a.val,a.goal)/a.goal, 1] : [0,1]; } if (u.mon) return [Math.min(topTier(u.mon),u.t), u.t]; return [Math.min(metTier(u.t),u.n), u.n]; };
const themeOpen = T => { const [v,g] = themeProg(T); return v>=g; };
const themeReq = (T, done) => { const u = T.u, nm = u.mon && (BY.get(u.mon)||{}).n; return u.lv ? `${done?'reaching':'Reach'} level ${u.lv}` : u.ach ? `${done?'winning':'Win'} 8 type gauntlets` : u.mon ? (u.t===4 ? `${done?'fully mastering':'Fully master'} ${nm} (Platinum medal)` : `${done?'earning':'Earn'} a ${TIERS[u.t]} medal for ${nm}`) : `${done?'earning':'Earn'} ${TIERS[u.t]} medals for ${u.n} Pokémon`; };
const themeShort = T => { const u = T.u; return u.lv ? `Lv${u.lv}` : u.ach ? '8 badges' : u.mon ? `${TIERS[u.t]}` : `${u.n} ${TIERS[u.t]}`; };
const themePic = (T, cls='mon') => `<img class="${cls}" crossorigin="anonymous" alt="" loading="lazy" src="${art(T.mon,'official')}" data-fb="${art(T.mon,'home')}">${T.mon2?`<img class="${cls} two" crossorigin="anonymous" alt="" loading="lazy" src="${art(T.mon2,'official')}" data-fb="${art(T.mon2,'home')}">`:''}`;
function checkThemes() { if (sess || !$('#modal').hidden || !S.name) return; const fresh = THEMES.filter(T => T.u && !(S.thn||{})[T.id] && themeOpen(T)); if (!fresh.length) return; S.thn = {...S.thn}; for (const T of fresh) S.thn[T.id] = Date.now(); save(); syncSoon(); beep(SND.up);
  modal(`<h2>${fresh.length>1?`${fresh.length} new themes unlocked!`:'New theme unlocked!'}</h2>${fresh.map(T=>`<div class="thnew" style="background:${T.sw[0]};color:${T.sw[2]};border-color:${T.sw[1]}"><div class="thpic">${themePic(T)}</div><div><b>${T.n}</b><p class="small" style="color:inherit">For ${themeReq(T,true)}.</p><button class="btn" data-a="usetheme" data-v="${T.id}">Use it now</button></div></div>`).join('')}<button class="btn go" data-a="close">${fresh.length>1?'Close':'Maybe later'}</button><p class="small">Find every theme on your Trainer page.</p>`); }
const iconFile = () => themeNow().id==='classic' ? 'icon-192.png' : `icon-${themeNow().id}-192.png`;
function iconHelp() { const n = themeNow().n, ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints>1), safe = !!user; modal(`<h2>Put the ${n} icon on your home screen</h2>${ios?`<p>Your iPhone copies the icon when you add it, so a new theme needs a new icon.${safe?'':' Each home screen icon keeps <b>its own progress</b>, so bring yours along in this order:'}</p><ol>${safe?'':'<li>In the app you use now, go to Settings and tap <b>Save backup</b>. Save it to Files.</li>'}<li>Open this site in Safari, pick the same theme, then tap Share and <b>Add to Home Screen</b>.</li><li>Open the new icon${safe?' and log in.':', go to Settings and tap <b>Load backup</b>.'}</li><li>Check that your progress is there. Only then remove the old icon.</li></ol>`:`<p>Open the browser menu and choose <b>Add to Home screen</b> or <b>Install app</b>. If the app is already installed, Android may switch to the new icon by itself after a few days, or keep the old one.</p><p class="small">${safe?'Your progress is in your account.':'Before you remove an old icon, go to Settings and tap <b>Save backup</b>.'}</p>`}<div class="row">${safe?'':'<button class="btn" data-a="export">Save backup</button>'}<button class="btn go" data-a="close">Got it</button></div>`); }
const motifUrl = (k, c1, c2, s=1) => { const a = MOTIF[k], w = Math.max(...a.map(r=>r.length)), c = document.createElement('canvas'); c.width = w*s; c.height = a.length*s; const x = c.getContext('2d'); a.forEach((r,j)=>[...r].forEach((q,i)=>{ if (q!=='.') { x.fillStyle = q==='o'?c2:c1; x.fillRect(i*s,j*s,s,s); } })); return c.toDataURL(); };
function look() {
  const r = document.documentElement, T = themeNow(), classic = T.id==='classic', night = classic ? S.set.night==='on' || (S.set.night==='auto' && matchMedia('(prefers-color-scheme:dark)').matches) : !!T.dark;
  r.dataset.cart = S.set.cart; r.dataset.theme = T.id; r.toggleAttribute('data-night', night);
  if (look.last === T.id+night) return; look.last = T.id+night;
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = getComputedStyle(r).getPropertyValue('--ink').trim() || '#282c48'; // Android colors its bottom bar with this, so it matches the menu bar
  const ic = T.id==='classic'?'':T.id; $('link[rel=icon]').href = iconFile(); $('link[rel=apple-touch-icon]').href = iconFile(); $('link[rel=manifest]').href = ic ? `manifest-${ic}.webmanifest` : 'manifest.webmanifest';
  let fl = $('#float'); if (!fl) { fl = document.createElement('div'); fl.id = 'float'; fl.setAttribute('aria-hidden','true'); document.body.prepend(fl); }
  fl.innerHTML = classic ? '' : Array.from({length:9},(_,i)=>`<img alt="" class="px" src="${motifUrl(T.m,T.mk[1],T.mk[0])}" style="left:${(i*37+5)%96}%;width:${18+(i*7)%16}px;animation-delay:${-i*2.3}s;animation-duration:${15+(i*5)%9}s">`).join('');
  r.style.setProperty('--mark', classic ? 'none' : `url(${motifUrl(T.m, night?T.mk[1]:T.sw[1], night?T.sw[2]:T.sw[0])})`);
  let seed = 7; const R = () => (seed = (seed*16807)%2147483647)/2147483647;
  const c = document.createElement('canvas'), x = c.getContext('2d'), B = (col,a,b,w,h) => { x.fillStyle = col; x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h)); };
  const P = !classic ? T.pal : night ? {sky:['#39407a','#4a5594','#6170ae','#8291c6'],cloud:'#7280b8',far:'#3f6a78',mid:'#35705c',g:['#4a9468','#418559','#57a374'],edge:'#2d5f48',plat:'#7fc08c',pe:'#5aa06c',fl:'#d8dcff'}
                  : {sky:['#8fd3f4','#a9dff7','#c4eafa','#def5fd'],cloud:'#ffffff',far:'#8ccbb0',mid:'#6fbb74',g:['#8fd46a','#7fc95c','#a2e07c'],edge:'#4f9c4a',plat:'#c8ee9a',pe:'#68b552',fl:'#ffffff'};
  const stamp = (k,a,b,c1,c2) => MOTIF[k].forEach((l,j)=>[...l].forEach((q,i)=>{ if (q!=='.') B(q==='o'?c2:c1,a+i,b+j,1,1); }));
  // battle scene, drawn at handheld resolution
  c.width = 180; c.height = 130; P.sky.forEach((k,i)=>B(k,0,i*20,180,50));
  const cloud = (a,b,s) => { B(P.cloud,a,b,22*s,4*s); B(P.cloud,a+4*s,b-3*s,12*s,3*s); B(P.cloud,a+14*s,b-2*s,5*s,2*s); };
  const ell = (col,cx,cy,rx,ry) => { for (let y=-ry;y<=ry;y++) { const w = Math.round(rx*Math.sqrt(1-(y/ry)**2)); B(col,cx-w,cy+y,w*2,1); } };
  if (!['mewtwo','umbreon','gengar','lugia','rayquaza'].includes(T.id)) { cloud(14,20,1); cloud(122,12,1); cloud(84,34,.8); }
  if (classic && night) { B('#fdf6c8',146,24,12,12); B('#fdf6c8',148,22,8,16); B('#fdf6c8',144,26,16,8); for (let i=0;i<26;i++) B('#fff',R()*180,R()*46,1,1); }
  if (T.id==='jigglypuff') { ell('#fff6c9',150,24,9,9); for (const [a,b] of [[30,40],[66,16],[104,44],[132,46],[52,52]]) stamp('note',a,b,'#e0569a','#fff'); }
  if (T.id==='charizard') { for (let y=20;y<66;y++) { const w=(y-18)*.95; B('#2a0a0e',136-w,y,w*2,1); } B('#ff9a2e',129,19,14,3); for (let y=22;y<64;y++) B(y%6<3?'#ffd84d':'#f0641f',134+3*Math.sin(y/5),y,3,1); for (let i=0;i<46;i++) B(i%3?'#ffb04d':'#ffe98a',R()*180,R()*74,1,1); }
  if (T.id==='mewtwo') { for (let i=0;i<60;i++) B(i%4?'#cbb8ff':'#6fe3d6',R()*180,R()*62,1,1); ell('#6fe3d6',40,26,12,12); ell('#1f1246',40,26,10,10); ell('#a67cf0',40,26,5,5); for (const a of [78,112,146]) { B('#8f6cf0',a,24,12,46); B('#1a0f3a',a+1,25,10,44); B('#57d6c8',a+2,34,8,34); B('#a5f5ea',a+3,36,2,30); for (let i=0;i<5;i++) B('#eafffb',a+3+R()*5,36+R()*28,1,1); } }
  if (T.id==='umbreon') { ell('#f7e7a0',140,24,13,13); ell('#10121d',146,20,11,11); for (let i=0;i<50;i++) B(i%5?'#8d90a8':'#e8b923',R()*180,R()*58,1,1); }
  if (T.id==='vaporeon') for (const [a,b] of [[30,40],[58,14],[100,48],[160,36],[78,56]]) stamp('bubble',a,b,'#eafcff','#ffffff');
  if (T.id==='pikachu') { ell('#ffffff',150,22,10,10); ell('#ffd21f',150,22,8,8); for (const [a,b] of [[32,42],[70,14],[104,46]]) stamp('bolt',a,b,'#e8a90c','#fff'); }
  const ln = (col,x0,y0,x1,y1,w=1) => { const n = Math.max(Math.abs(x1-x0),Math.abs(y1-y0)); for (let i=0;i<=n;i++) B(col,x0+(x1-x0)*i/n,y0+(y1-y0)*i/n,w,w); };
  if (T.id==='eon') { for (let i=0;i<40;i++) B(i%3?'#ffe6c8':'#ffffff',R()*180,R()*30,1,1); for (const [c1,c2,ph,y0,d] of [['#e0404e','#ffb0b8',0,30,1],['#3a62e0','#b0c8ff',2.2,22,-1]]) { let lx, ly; for (let k=0;k<150;k++) { const x = d>0 ? k : 180-k, y = y0 + 12*Math.sin(k/26+ph) + k*.06; B(k%9<6?c2:c1,x,y,1,1); B(c1,x,y+1,1,1); lx=x; ly=y; } for (let q=0;q<4;q++) B(c1,lx-d*q,ly-q+1,1,q*2); B('#ffffff',lx,ly,2,1); } }
  if (T.id==='lapras') { for (let y=-14;y<=0;y++) { const w=Math.round(Math.sqrt(196-y*y)); B(y%4===-1?'#f9c07c':'#ffe08a',112-w,62+y,w*2,1); } }
  if (T.id==='gengar') { ell('#efe0ff',38,24,13,13); ell('#d6c2f2',34,20,3,2); ell('#d6c2f2',43,28,2,2); for (let i=0;i<34;i++) B('#b8a8e0',R()*180,R()*50,1,1); B('#120a20',138,10,14,64); B('#120a20',134,24,22,4); B('#120a20',140,4,10,8); B('#120a20',143,0,4,5); for (const [a,b] of [[141,16],[147,30],[141,44],[147,56]]) B('#c49af8',a,b,3,3); for (const [a,b] of [[70,14],[100,30],[22,48]]) { B('#120a20',a,b,6,2); B('#120a20',a-3,b-2,3,2); B('#120a20',a+6,b-2,3,2); } }
  if (T.id==='snorlax') { for (const [a,b,z] of [[96,10,3],[118,20,2],[134,28,1]]) { for (let i=0;i<5*z;i++) { B('#ffffff',a+i,b,1,z); B('#ffffff',a+i,b+5*z-z,1,z); B('#ffffff',a+5*z-1-i,b+i,z,1); } } }
  if (T.id==='sylveon') { for (const [c1,y0,ph] of [['#f58fbd',22,0],['#8fd0f0',34,2],['#ffffff',14,4]]) for (let x=0;x<180;x++) { const y = y0+7*Math.sin(x/19+ph); B(c1,x,y,1,3); } for (const [a,b] of [[24,48],[150,12],[120,50],[60,10]]) { B('#ff6fa8',a,b,2,2); B('#ff6fa8',a+3,b,2,2); B('#ff6fa8',a,b+2,5,2); B('#ff6fa8',a+1,b+4,3,1); B('#ff6fa8',a+2,b+5,1,1); } for (let i=0;i<20;i++) B('#ffffff',R()*180,R()*60,1,1); }
  if (T.id==='mew') { for (let i=0;i<9;i++) { const a=10+R()*160,b=6+R()*50,q=3+R()*5|0; ell('#ffd6ee',a,b,q,q); ell('#fff4fb',a,b,q-1,q-1); B('#ffffff',a-q+2,b-q+2,2,2); B('#f5a6d4',a+q-1,b,1,2); } }
  if (T.id==='lugia') { for (let i=0;i<70;i++) { const a=R()*190,b=R()*80; ln('#3c5684',a,b,a-4,b+7); } for (const [a,w] of [[26,1],[150,2]]) { let x=a,y=0; while (y<62) { const nx=x+(R()*8-4), ny=y+6+R()*4; ln('#eaf2ff',x,y,nx,ny,w); x=nx; y=ny; } } for (const [a,b,s2] of [[14,22,1.4],[84,14,1.2],[130,30,1]]) { B('#2a3a5c',a,b,30*s2,6); B('#2a3a5c',a+6,b-4,16*s2,4); B('#3a4c74',a+8,b-4,8*s2,2); } }
  if (T.id==='rayquaza') { for (let i=0;i<70;i++) B(i%6?'#cfe8ff':'#f2c14a',R()*180,R()*60,1,1); for (const [c1,x0,ph] of [['#3fe0a0',20,0],['#2fc07f',70,1.4],['#f2c14a',120,2.6],['#7ff0c8',160,.7]]) for (let y=0;y<56;y++) { const x = x0 + 8*Math.sin(y/9+ph); B(c1,x,y,2,1); if (y%3) B(c1+'80',x+2,y,2,1); } ln('#ffffff',138,14,160,6); ln('#fff3b0',146,11,162,5); B('#ffffff',137,14,3,2); B('#1c3a34',80,34,20,48); B('#1c3a34',76,44,28,40); B('#1c3a34',84,26,12,10); B('#f2c14a',76,44,28,1); B('#f2c14a',80,34,20,1); B('#f2c14a',84,26,12,1); for (const y of [50,60,70]) B('#3fe0a0',88,y,4,3); }
  const flat = ['vaporeon','lapras','lugia','rayquaza'].includes(T.id); for (let i=0;i<180;i++) { B(P.far,i,66-(flat?2:1)*Math.round((flat?1:9)*Math.sin(i/21)+(flat?1:5)*Math.sin(i/8.5)),1,40); B(P.mid,i,74-Math.round((flat?1:5)*Math.sin(i/13+2)+2*Math.sin(i/4)),1,30); }
  if (T.id==='eon') for (let i=0;i<180;i+=22) { const h = 10+(i*7)%9; B('#2c2a5c',i,66-h,18,h+14); B('#2c2a5c',i+5,62-h,8,4); for (let k=0;k<3;k++) B('#ffd88a',i+3+k*5,70-h+4,2,3); B('#4a4888',i+2,78,14,4); B('#2c2a5c',i+5,76,8,6); }
  if (T.id==='lapras') { B('#5a3f6c',150,46,5,26); B('#fff4dc',150,40,5,6); B('#e0503a',150,46,5,3); B('#e0503a',150,54,5,3); B('#5a3f6c',149,38,7,2); B('#fff6b0',156,41,14,1); }
  if (T.id==='gengar') for (let i=6;i<180;i+=26) { B('#5a5078',i,64-(i%3),8,12); B('#5a5078',i+1,63-(i%3),6,1); B('#3a3456',i+2,67-(i%3),4,1); }
  B(P.edge,0,80,180,2); B(P.g[0],0,82,180,48); for (let i=0;i<6;i++) B(P.g[1],0,86+i*8,180,3);
  if (T.id==='lapras') for (let i=0;i<40;i++) B(i%2?'#ffe9c0':'#c4ecff',90+(R()-.5)*60*(1+i/30),84+R()*30,3+R()*5,1);
  if (T.id==='lugia') for (let t=0;t<14;t+=.08) B(t<7?'#5f8fe0':'#c8d6f0',140+Math.cos(t)*t*2.4,100+Math.sin(t)*t*.9,2,1);
  if (T.id==='rayquaza') for (let i=-6;i<190;i+=14) ell(i%28?'#ffffff':'#e6f0f6',i,84,10,6);
  if (T.id==='sylveon') for (let i=0;i<180;i+=12) B('#ffd2e6',i+(i%24?0:6),90+(i*5)%30,6,1);
  if (T.id==='snorlax') for (const [a,b] of [[18,60],[160,58]]) { B('#7a5034',a+5,b,4,22); ell('#4f9a5a',a+7,b-2,12,9); for (const [x,y] of [[-4,-3],[4,-6],[8,1],[-6,3],[1,1]]) { B('#3f6fd0',a+7+x,b-2+y,2,2); B('#e0503a',a+9+x,b+y,2,2); } }
  if (T.id==='mew') for (const a of [10,152]) { B('#d8cdb4',a,30,16,52); B('#bfb296',a+12,30,4,52); B('#ece2cc',a-2,26,20,5); B('#ece2cc',a-2,78,20,4); for (let y=32;y<80;y+=5) B('#4f9a5a',a+(y%10?2:9),y,3,4); }
  if (classic || ['pikachu','snorlax','mew'].includes(T.id)) for (let i=0;i<46;i++) { const a=R()*178,b=85+R()*42; B(P.edge,a,b,1,3); B(P.edge,a+2,b+1,1,2); B(P.g[2],a+1,b+1,1,2); }
  else if (T.id==='charizard') for (let i=0;i<16;i++) { const a=R()*170,b=86+R()*38; for (let q=0;q<9;q++) B(q%2?'#ffb02e':'#f0641f',a+q,b+2*Math.sin(q),1,1); } else if (T.id==='mewtwo') { for (let i=0;i<180;i+=15) for (let y=0;y<46;y++) B('#5a3fa8',90+(i-90)*(1+y/28),84+y,1,1); }
  for (let i=0;i<9;i++) { const a=R()*176,b=88+R()*36; B(P.fl,a,b,3,1); B(P.fl,a+1,b-1,1,3); B(classic?'#f0b429':P.g[0],a+1,b,1,1); }
  ell(P.pe,90,117,66,9); ell(P.plat,90,115,64,8); if (T.id==='umbreon') { ell('#e8b923',90,115,52,6); ell('#4a4632',90,115,47,5); } if (T.id==='mewtwo') { ell('#6fe3d6',90,115,50,6); ell('#4d2f96',90,115,46,5); } if (T.id==='gengar') { ell('#b98af5',90,115,50,6); ell('#24163c',90,115,46,5); } if (T.id==='rayquaza') { ell('#f2c14a',90,115,52,6); ell('#173a30',90,115,47,5); for (let k=0;k<8;k++) B('#3fe0a0',90+Math.cos(k*.785)*40,115+Math.sin(k*.785)*4,3,1); } if (T.id==='snorlax') for (let a=-60;a<60;a+=8) for (let b=-6;b<7;b+=3) if (((a/8|0)+(b/3|0))%2 && (a/62)**2+(b/8)**2<1) B('#e8806e',90+a,115+b,8,3); if (T.id==='mew') { ell('#b0a080',90,115,44,5); ell('#e8dcc8',90,115,40,4); } if (T.id==='sylveon') ell('#f5b8d6',90,115,40,4);
  r.style.setProperty('--scene', `url(${c.toDataURL()})`);
  // pattern behind the windows
  if (classic) { c.width = c.height = 16; B(night?'#2f5a4a':'#7cc766',0,0,16,16); const e = night?'#274d40':'#68b552', h = night?'#3a6a57':'#92d878';
    for (const [a,b] of [[2,3],[10,11]]) { B(e,a,b,1,3); B(e,a+2,b-1,1,4); B(e,a+4,b,1,3); B(h,a+1,b+1,1,2); B(h,a+3,b+1,1,2); } }
  else { c.width = c.height = 32; B(T.bg,0,0,32,32); if (T.id==='mewtwo') for (let i=0;i<32;i+=16) { B('#241547',i,0,1,32); B('#241547',0,i,32,1); } if (T.id==='vaporeon') for (let i=0;i<32;i++) { B('#419ec9',i,15+Math.round(1.6*Math.sin(i/32*6.283)),1,2); B('#419ec9',i,30+Math.round(1.6*Math.sin(i/32*6.283+2)),1,2); } if (T.id==='pikachu') for (let i=0;i<32;i++) for (let j=0;j<32;j++) if ((i+j)%16<3) B('#f2c522',i,j,1,1);
    if (T.id==='eon') for (let i=0;i<32;i++) { B('#7c90e0',i,(i*5)%32,1,1); B('#f0a0b0',i,(i*3+16)%32,1,1); } if (T.id==='lapras') for (let i=0;i<32;i++) B('#eeab7c',i,22+Math.round(1.4*Math.sin(i/32*12.57)),1,1); if (T.id==='gengar') for (let i=0;i<32;i+=8) for (let j=0;j<32;j+=8) B('#28183e',i+(j%16?4:0),j,2,2);
    if (T.id==='snorlax') for (let i=0;i<32;i+=4) B('#93cabd',i,i,2,2); if (T.id==='sylveon') for (let i=0;i<32;i+=8) { B('#fbd8e8',i,0,4,32); } if (T.id==='mew') for (let i=0;i<32;i++) for (let j=0;j<32;j++) if ((i*i+j*j)%23===0) B('#a8d8bf',i,j,1,1); if (T.id==='lugia') for (let i=0;i<32;i++) B('#1a2c4c',i,(i*2)%32,1,1); if (T.id==='rayquaza') for (let i=0;i<32;i+=2) B('#123228',i,16+Math.round(4*Math.sin(i/32*6.283)),2,1); stamp(T.m,3,4,T.mk[0],T.mk[0]); stamp(T.m,19,20,T.mk[0],T.mk[0]); }
  r.style.setProperty('--tile', `url(${c.toDataURL()})`); r.style.setProperty('--tsize', classic?'64px':'96px'); r.style.setProperty('--bg', classic ? (night?'#2f5a4a':'#69b85c') : T.bg);
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', look);
let AC; function beep(notes) { if (!S.set.sound) return; try { AC = AC || new (window.AudioContext||window.webkitAudioContext)(); if (AC.state==='suspended') AC.resume(); let t = AC.currentTime; for (const [f,d] of notes) { const o = AC.createOscillator(), g = AC.createGain(); o.type='square'; o.frequency.value=f*(themeNow().pitch||1); g.gain.setValueAtTime(.04,t); g.gain.setValueAtTime(0,t+d*.9); o.connect(g).connect(AC.destination); o.start(t); o.stop(t+d); t += d; } } catch {} }
const SND = {ok:[[660,.07],[880,.11]],no:[[220,.12],[165,.18]],up:[[523,.08],[659,.08],[784,.08],[1047,.2]],tap:[[520,.03]]};
function toast(t, svg='') { const e = document.createElement('div'); e.className='toast'; e.innerHTML = svg + `<span>${esc(t)}</span>`; $('#toasts').append(e); setTimeout(()=>e.remove(), 4200); }
let modalBack; function modal(html) { modalBack = document.activeElement; const m = $('#modal'); m.innerHTML = `<div class="win stack" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const f = $('input,button',m); f && f.focus(); }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML=''; modalBack && modalBack.isConnected && modalBack.focus(); }
const ask = (title, text, yes, act) => modal(`<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn go" data-a="${act}">${yes}</button><button class="btn" data-a="close">Cancel</button></div>`);

/* ============================================================ screens */
const app = $('#app');
const barFor = c => { const p = n => n/c.all*100; return `<span class="bar" role="img" aria-label="${c.master} mastered, ${c.known} known well, ${c.learn} learning, of ${c.all}"><i class="m" style="width:${p(c.master)}%"></i><i class="k" style="width:${p(c.known)}%"></i><i class="l" style="width:${p(c.learn)}%"></i></span>`; };
const LEGEND = `<div class="legend"><span style="--c:var(--mid)">Mastered</span><span style="--c:var(--hp)">Known well</span><span style="--c:#6fa8f5">Learning</span></div>`;
function xpBar() { const x = tot('xp'), L = level(), a = xpFor(L), b = xpFor(L+1); return {L, pct:(x-a)/(b-a)*100, left:b-x}; }
function home() {
  const x = xpBar(), c = count(MONS), due = dueList().length, td = typeDue().length, hold = onHold(), fr = hold ? 0 : Math.min(S.set.fresh, c.all-c.met), wk = working().length, today = dayXp(dayKey()), tq = qToday(), qg = qGoal(), st = streak(), ms = mistakes().length, mi = missions();
  const say = !c.met ? `You don’t know any Pokémon yet. Your first ${fr} are waiting in the tall grass.`
    : (due||td ? `Ready for review: ${[due?`${due} ${due>1?'names':'name'}`:'', td?`${td} ${td>1?'types':'type'}`:''].filter(Boolean).join(' and ')}.` : 'You’re all caught up on reviews.') + (fr ? ` ${fr} new Pokémon ${fr>1?'are':'is'} waiting.` : hold ? ' New Pokémon are on hold until you catch up.' : S.set.fresh===0 ? ' New Pokémon are paused.' : '');
  const pid = S.partner || 0;
  return `<section class="scene home-scene" style="background-image:${AV.scene(myAv().scene)}">${trainerHtml()}${pid ? buddyHtml(pid) : '<a class="nobud" href="#buddy/pick">Choose a buddy</a>'}
    <div class="win hud"><div class="row between"><b>${esc(S.name||'Trainer')}</b><span class="num">Lv${x.L}</span></div><div class="bar"><i style="width:${x.pct}%;background:#4b93f0"></i></div><span class="small">${fmt(x.left)} XP to next level</span></div></section>
  <section class="win stack dialog"><p>${say}</p><button class="btn go big full" data-a="train">${c.met?'Continue training':'Start training'}</button>
    ${wk?`<button class="btn big full" data-a="mine">Practice my ${wk} Pokémon</button><p class="small">Only ones you’ve already met. Nothing new gets added. <button class="link inl" data-a="pausenew">${S.set.fresh===0?'Bring new Pokémon back to training':'Pause new Pokémon in training too'}</button></p>`:''}
    ${ms?`<button class="btn full" data-a="deck">Review this week’s mistakes (${ms})</button>`:''}<div class="grid2"><a class="btn" href="#closet">${S.av?'Closet'+newCount('av'):'Create your trainer'}</a><a class="btn" href="#buddy${pid?'':'/pick'}">${pid?'Buddy':'Choose a buddy'}${newCount('bud')}</a></div></section>
  <section class="win stack"><div class="row between"><h2>Today</h2><span>${st ? st+'-day streak' : 'No streak yet'}</span></div><div class="bar"><i style="width:${clamp(tq/qg*100,0,100)}%"></i></div><p class="small">${tq>=qg ? `${fmt(tq)} questions today. Today’s gift is open${giftItems().length?`: ${TNAME.get(giftItems().at(-1))}`:''}.` : `${tq} of ${qg} questions to open today’s gift${(st+(today?0:1))%7===0?' (a 3-item one, for a full week)':''}. Any practice at all keeps your streak going.`}</p><p class="small">${rateLine()}</p>${S.set.freeze===false?'':`<p class="small">${frozen(back(1))?'A streak freeze covered yesterday. ':''}${freezes()===1?'1 streak freeze':freezes()+' streak freezes'} ready.</p>`}</section>
  <section class="win stack"><div class="row between"><h2>Daily missions</h2><span>${mi.filter(m=>m.done).length} of 3</span></div>${mi.map(m=>`<button class="mis ${m.done?'done':''}" data-a="go" data-v="${m.go}"><span>${m.n}</span><b>${m.done?'Done':`${m.val}/${m.goal}`}</b><span class="bar"><i style="width:${m.val/m.goal*100}%"></i></span></button>`).join('')}<p class="small">${mi.every(m=>m.done)?'All done. Your bonus gift is in your collection.':'25 XP each, and a bonus gift for finishing all three. New ones every day.'}</p></section>
  <section class="win stack"><div class="row between"><h2>Your Pokédex</h2><span>${fmt(c.met)} of ${fmt(c.all)} met</span></div><div>${GENS.map(([g,r])=>{ const k = count(MONS.filter(m=>m.g===g)); return k.all ? `<button class="region" data-a="go" data-v="dex/gen/${g}"><b>${r}</b>${barFor(k)}<span>${k.met}/${k.all}</span></button>` : ''; }).join('')}</div>${LEGEND}</section>`;
}
const genLock = () => { const l = MONS.filter(m=>m.g<3), n = l.filter(m=>box(m.i)).length; return n<l.length ? `Unlocks when you reach Gen 3. You’ve met ${n} of the ${l.length} Pokémon in Gen 1 and 2.` : 'Unlocks when you meet your first Gen 3 Pokémon.'; };
const PGROUPS = [['Names',['pick','name','find','zoom','cards']],['Shadows and shinies',['pickS','nameS','shiny']],['Types',['types','match','duel']],['Facts',['evo','gen','ball']],['Everything',['mixed']]];
function practice() { const ms = mistakes().length, b = best('rush'), gw = TYPES.filter(t=>gwin(t).n).length, ready = TYPES.filter(t=>metOf(t).length>=GMIN).length, mode = k => { const m = MODES[k]; return k==='gen'&&!genOpen()?`<button data-a="genlock"><b>${m.n} (locked)</b><small>${genLock()}</small></button>`:`<button data-a="setup" data-v="${k}"><b>${m.n}</b><small>${m.d}</small></button>`; };
  return `<h1 class="win">Practice</h1><section class="win menu"><button data-a="deck"><b>Mistake deck${ms?` (${ms})`:''}</b><small>${ms?'What you missed this week, most-missed first. Get one right twice and it leaves the deck.':'Nothing missed this week. Anything you get wrong will wait for you here.'}</small></button><button data-a="go" data-v="rush"><b>Shadow Rush</b><small>Name as many shadows as you can in ${RUSH} seconds. ${b?`High score: ${b}.`:''}</small></button><button data-a="go" data-v="gauntlet"><b>Type gauntlets</b><small>Boss rounds, one for each type. ${gw?`${gw} of 18 badges earned.`:ready?`${ready} ready to take on.`:`Meet ${GMIN} Pokémon of a type to open its gauntlet.`}</small></button></section>
  ${PGROUPS.map(([n,l])=>`<section class="win"><h2>${n}</h2><div class="menu">${l.map(mode).join('')}</div></section>`).join('')}
  <section class="win menu"><button data-a="go" data-v="chart"><b>Type chart</b><small>Look up what each type is strong and weak against.</small></button></section>`; }

let cfg = {gens:[1], pool:'all', len:10, depth:'basic', scope:'mine', ...(store.get('cfg')||{})};
if (cfg.v !== 3) { cfg.v = 3; cfg.pool = 'work'; store.set('cfg', cfg); }
function poolFor(c) { if (c.pool==='work') return working(); let l = MONS.filter(m => c.gens.includes(m.g)); if (c.pool==='met') l = l.filter(m=>box(m.i)); if (c.pool==='weak') l = l.filter(m=>box(m.i) && (box(m.i)<3 || isDue(m.i))); if (c.pool==='new') l = l.filter(m=>!box(m.i)); if (c.pool==='master') l = l.filter(m=>stage(m.i)>=5); return l; }
function setup(mode) {
  if (mode==='gen' && !genOpen()) return practice(); if (cfg.pool==='work' && !working().length) cfg.pool = 'all';
  const m = MODES[mode], chips = (key, opts, multi) => `<div class="chips" role="group">${opts.map(([v,l]) => { const on = multi ? cfg[key].includes(v) : cfg[key]===v; return `<button class="chip" data-a="cfg" data-k="${key}" data-v="${v}" aria-pressed="${on}">${l}</button>`; }).join('')}</div>`;
  if (mode==='ball') { const open = ballsOpen(), got = BALLS.filter(b => bbox(b.id) >= BSTEPS).length, met = BALLS.filter(b => brec(b.id)).length;
    return `<h1 class="win">${m.n}</h1><section class="win stack" data-mode="ball"><p>${m.d} You start with the four everyone knows. Once those have stuck for a couple of days, three more join, until you know all ${BALLS.length}.</p><p><b>${met}</b> met, <b>${got}</b> mastered, <b>${open.length}</b> of ${BALLS.length} open.</p><div class="ballrow">${BALLS.map(b => `<img class="ball ${brec(b.id)?'':'unk'}" alt="${brec(b.id)?b.n:'Not met yet'}" title="${brec(b.id)?b.n:'Not met yet'}" crossorigin="anonymous" src="${ballPic(b.id)}">`).join('')}</div>
    <h3>Questions</h3>${chips('len',[[10,'10'],[20,'20'],[50,'50'],[0,'No limit']])}<button class="btn go big full" data-a="begin">Start</button><p class="small">New balls show up as a card first. Later you’ll type their names.</p></section><button class="btn" data-a="go" data-v="practice">Back to all quizzes</button>`; }
  const isM = mode==='match'||mode==='duel', n = isM ? 1 : poolFor(cfg).filter(x=>mode!=='evo'||canEvo(x)).length;
  return `<h1 class="win">${m.n}</h1><section class="win stack" data-mode="${mode}"><p>${m.d}</p>
   ${isM ? `<h3>Which types</h3>${chips('scope',[['mine',`Ones I’m learning (${openTypes().length})`],['work','Types of my Pokémon'],['all','All 18']])}<p class="small">You start with Fire, Water and Grass. More types join once those have stuck for a couple of days.</p>
   ${mode==='duel'?'':`<h3>Questions about</h3>${chips('depth',[['basic','Strong and weak'],['all','Also resistances and immunities']])}`}` : `
   <h3>Which Pokémon</h3>${chips('pool',[['work','Ones I’m working on'],['all','All'],['met','Ones I’ve met'],['weak','Needs work'],['new','Not met yet'],['master','Known well']])}
   ${cfg.pool==='work'?'':`<h3>Regions</h3>${chips('gens',GENS.filter(g=>MONS.some(x=>x.g===g[0])),true)}<button class="link" data-a="allgens" style="justify-self:start">${cfg.gens.length>=GENS.length?'Clear to one region':'Select every region'}</button>`}`}
   <h3>Questions</h3>${chips('len',[[10,'10'],[20,'20'],[50,'50'],[0,'No limit']])}
   <button class="btn go big full" data-a="begin" ${n?'':'disabled'}>Start</button>
   <p class="small">${isM ? (mode==='duel'?'A gentler way in. These don’t move your memory bars.':'Each question tells you exactly how many types to pick.') : n ? `${fmt(n)} Pokémon to draw from.${m.hard&&cfg.pool==='new'?' Name one correctly on sight and it skips ahead to Familiar.':''}` : 'No Pokémon match. Try another region or group.'}</p></section>
   <button class="btn" data-a="go" data-v="practice">Back to all quizzes</button>`;
}
let dex = {g:1, q:'', stage:'', type:''};
const pips = b => `<span class="pips${b>=6?' m':''}" title="${STAGES[b]}">${[1,2,3,4,5,6].map(i=>`<i class="${i<=b?'on':''}"></i>`).join('')}</span>`;
function dexCells() {
  const q = norm(dex.q), n = parseInt(dex.q,10); let l = MONS;
  l = q ? l.filter(m => norm(m.n).includes(q) || m.i===n) : l.filter(m => m.g===dex.g);
  if (dex.type) l = l.filter(m => m.t.includes(TYPES.indexOf(dex.type)+1));
  if (dex.stage) l = l.filter(m => ({new:stage(m.i)===0,learn:stage(m.i)>0&&stage(m.i)<5,known:stage(m.i)===5,master:stage(m.i)>=6})[dex.stage]);
  return l.length ? `<div class="dex">${l.map(m=>`<a class="cell" href="#dex/${m.i}"><img loading="lazy" crossorigin="anonymous" alt="" width="80" height="80" src="${art(m.i,'pixel')}" data-fb="${art(m.i,'official')}"><span class="tiny">${String(m.i).padStart(4,'0')}</span><span>${m.n}</span>${pips(stage(m.i))}${topTier(m.i)?`<i class="tdm" style="--c:${TCOLS[topTier(m.i)]}" title="${TIERS[topTier(m.i)]}"></i>`:''}</a>`).join('')}</div>` : `<p class="win">No Pokémon match those filters.</p>`;
}
const steps = (b, max=TSTEPS) => `<span class="pips${b>=max?' m':''}" role="img" aria-label="${b} of ${max} steps">${Array.from({length:max},(_,i)=>i+1).map(i=>`<i class="${i<=b?'on':''}"></i>`).join('')}</span>`;
const hasGen = g => MONS.some(m => m.g===g);
function dexScreen() {
  const reg = GENS.find(g=>g[0]===dex.g), up = !hasGen(UPCOMING.g);
  const body = dex.g===UPCOMING.g && up && !dex.q ? `<section class="win stack"><h2>${UPCOMING.title}</h2><p>Generation 10 is due in 2027. Three Pokémon have been officially revealed so far:</p><dl class="facts">${UPCOMING.mons.map(([n,t])=>`<dt style="color:inherit">${n}</dt><dd>${typeTag(t)}</dd>`).join('')}</dl><p>This app checks the public Pokémon database every day it’s opened. When the new Pokémon are added there, with pictures, they’ll appear here and in your training by themselves.</p></section>` : dexCells();
  return `<section class="win stack"><h1>Pokédex</h1><div class="tabs" role="group" aria-label="Generation">${GENS.filter(g=>hasGen(g[0])).map(([g,r])=>`<button class="chip" data-a="gen" data-v="${g}" aria-pressed="${dex.g===g}">Gen ${g}: ${r}</button>`).join('')}${up?`<button class="chip" data-a="gen" data-v="10" aria-pressed="${dex.g===10}">Gen 10: coming</button>`:''}</div>
   <input type="search" id="dexq" placeholder="Search name or number" aria-label="Search Pokémon" value="${esc(dex.q)}" autocomplete="off">
   <div class="grid2"><select id="dexs" aria-label="Filter by progress">${[['','Progress'],['new','Not met'],['learn','Learning or familiar'],['known','Known well'],['master','Mastered']].map(o=>`<option value="${o[0]}" ${dex.stage===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select>
   <select id="dext" aria-label="Filter by type"><option value="">Type</option>${TYPES.map(t=>`<option value="${t}" ${dex.type===t?'selected':''}>${cap(t)}</option>`).join('')}</select></div></section><div id="cells">${body}</div>`;
}
const kids = id => MONS.filter(m => m.e===id);
function evoTree(m) {
  let root = m; while (root.e && BY.get(root.e)) root = BY.get(root.e);
  if (!kids(root.i).length) return `<p>${m.n} doesn’t evolve.</p>`;
  const node = x => `<a href="#dex/${x.i}" ${x.i===m.i?'aria-current="true"':''}>${img(x.i,'official','mon')}<span>${x.n}</span></a>`;
  const walk = x => { const k = kids(x.i); return node(x) + (k.length ? `<div class="evo-step">${k.map(y=>`<div class="branch"><span class="how">${esc(y.m||'Evolves')} ▶</span>${walk(y)}</div>`).join('')}</div>` : ''); };
  return `<div class="evo">${walk(root)}</div>`;
}
let dv = {};
function dexMon(id) {
  const m = BY.get(id); if (!m) return `<p class="win">That Pokémon isn’t in the Pokédex.</p>`;
  dv = {id, pid:id, kind:S.set.art==='home'?'home':'official', f:0, list:[]};
  const reg = (GENS.find(g=>g[0]===m.g)||[])[1], i = MONS.indexOf(m), b = box(id), r = rec(id), ft = Math.round(m.h/10/.0254), g = {4:[],2:[],.5:[],.25:[],0:[]};
  TYPES.forEach((t,a) => { const e = m.t.reduce((x,d)=>x*EFF[a][d-1],1); if (e!==1) (g[e]=g[e]||[]).push(t); });
  const W = [[4,'4× weak to'],[2,'2× weak to'],[.5,'½ damage'],[.25,'¼ damage'],[0,'No damage']], SN = ['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed'], sum = m.s.reduce((x,y)=>x+y,0);
  const next = b && b<6 ? (isDue(id) ? 'Ready for review now' : 'Next review '+new Date(r.d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})) : '';
  return `<div class="row between"><a class="btn" href="#dex" style="text-decoration:none">Back to list</a><div class="row">${i>0?`<a class="btn" aria-label="Previous Pokémon" href="#dex/${MONS[i-1].i}" style="text-decoration:none">◀</a>`:''}${MONS[i+1]?`<a class="btn" aria-label="Next Pokémon" href="#dex/${MONS[i+1].i}" style="text-decoration:none">▶</a>`:''}</div></div>
  <section class="scene art" id="art">${img(id,dv.kind,'mon',m.n)}</section>
  <section class="win stack"><div class="row between"><h1 id="mname">${m.n}</h1><span class="num">${num(id)}</span></div><div class="row between"><span id="mtypes">${tags(m.t)}</span><span>${m.k}</span></div>
   <div class="chips" role="group" aria-label="Picture style">${[['official','Artwork'],['home','3D'],['shiny','Shiny'],['pixel','Pixel']].map(([k,l])=>`<button class="chip" data-a="kind" data-v="${k}" aria-pressed="${dv.kind===k}">${l}</button>`).join('')}</div></section>
  <section class="win stack" id="blurb" aria-live="polite"><h2>Pokédex entry</h2><p class="small">Loading the entry…</p></section>
  <section class="win stack"><h2>Evolution</h2>${evoTree(m)}</section>
  <section class="win stack"><h2>Facts</h2><dl class="facts"><dt>Generation</dt><dd>${m.g} (${reg})</dd>${m.r?`<dt>Group</dt><dd>${['','Legendary','Mythical','Baby'][m.r]}</dd>`:''}<dt>Height</dt><dd>${Math.floor(ft/12)}′${ft%12}″ (${m.h/10} m)</dd><dt>Weight</dt><dd>${(m.w/10*2.20462).toFixed(1)} lb (${m.w/10} kg)</dd><dt>Abilities</dt><dd>${m.a.map(a=>a.endsWith('*')?a.slice(0,-1)+' (hidden)':a).join(', ')||'Not listed'}</dd></dl></section>
  <section class="win stack"><h2>Taking hits</h2>${W.filter(w=>g[w[0]]&&g[w[0]].length).map(w=>`<div class="weak"><span>${w[1]}</span><div>${g[w[0]].map(typeTag).join('')}</div></div>`).join('')}</section>
  <section class="win stack"><div class="row between"><h2>Base stats</h2><span>Total ${sum}</span></div>${m.s.map((v,k)=>`<div class="stat"><span>${SN[k]}</span><b>${v}</b><span class="bar"><i style="width:${v/255*100}%;background:${v<60?'#e8603c':v<90?'var(--mid)':'var(--hp)'}"></i></span></div>`).join('')}</section>
  ${m.f?`<section class="win stack"><h2>Other forms</h2><div class="forms">${m.f.map((f,k)=>`<button data-a="form" data-v="${k}" aria-pressed="false">${img(f[0],'official','mon')}<span>${f[1]}</span>${tags(f[2])}</button>`).join('')}</div></section>`:''}
  <section class="win stack"><h2>Your progress</h2><div class="row between"><b>${STAGES[stage(id)]}</b>${pips(stage(id))}</div>${b?`<div class="row between"><span>Medal</span>${medalTag(topTier(id))}</div>${topTier(id)<4?`<p class="small">${nextMedal(id)}</p>`:''}<div class="row between"><span>Name</span>${steps(Math.min(6,b),6)}</div><div class="row between"><span>Type</span>${steps(tbox(id))}</div>${[['Shadow',sbox(id)],['Shiny',ybox(id)]].map(([l,v])=>`<div class="row between"><span>${l}</span>${r.m&&v<SSTEPS?'<span class="small">Mastered before this was added</span>':steps(v,SSTEPS)}</div>`).join('')}${monTypes(id).map(t=>`<div class="row between"><span>${cap(t)} matchups</span>${steps(Math.min(...basics(t).map(k=>mbox(t,k))))}</div>`).join('')}<div class="row between"><span>Generation</span>${r.m&&gbox(id)<GSTEPS?'<span class="small">Mastered before this unlocked</span>':genOpen()?steps(gbox(id),GSTEPS):'<span class="small">Unlocks at Gen 3</span>'}</div>`:''}<p class="small">${b?`${r.c} right, ${r.w} wrong. ${next}`:'You haven’t met this one in training yet.'}</p>${THEMES.filter(T=>T.u&&T.u.mon===id).map(T=>`<p class="small">${themeOpen(T)?`You unlocked the ${T.n} theme with ${m.n}.`:`${themeReq(T)} to unlock the ${T.n} theme.`}</p>`).join('')}${itemsFor(id).length?`<h3>Items to earn</h3><div class="gifts">${itemsFor(id).map(x=>{ const on = unlocked(x.it); return `<span class="eitem ${on?'':'lock'}">${rewardTile(x,on)}${on?'':medalTag(x.it.p[1])}</span>`; }).join('')}</div>`:''}
   <div class="row"><button class="btn go" data-a="quizme" data-v="${id}">Quiz me on this line</button><button class="btn" data-a="partner" data-v="${id}" ${S.partner===id?'disabled':''}>${S.partner===id?'Your buddy':'Make buddy'}</button></div></section>`;
}
/* Pokédex blurbs are read live from the public database, so nothing needs updating by hand. */
const specCache = new Map();
async function species(id) {
  if (specCache.has(id)) return specCache.get(id);
  for (const u of [`${API}pokemon-species/${id}/`, `${API2}pokemon-species/${id}/index.json`]) try {
    const r = await fetch(u); if (!r.ok) continue; const j = await r.json(), seen = new Map();
    for (const f of j.flavor_text_entries) if (f.language.name==='en') { const t = f.flavor_text.replace(/­\s*/g,'').replace(/[\f\n\r\s]+/g,' ').replace(/POK[éÉ]MON/g,'Pokémon').trim(), k = t.toLowerCase(); seen.has(k) ? seen.get(k).v.push(f.version.name) : seen.set(k,{t,v:[f.version.name]}); }
    const l = [...seen.values()].reverse(); specCache.set(id,l); return l;
  } catch {}
  return null;
}
const ver = v => v.split('-').map(cap).join(' ').replace('Lets Go','Let’s Go');
async function loadBlurb(id) { const l = await species(id); if (dv.id!==id || !$('#blurb')) return; dv.list = l||[]; dv.f = 0; drawBlurb(l===null); }
function drawBlurb(fail) { const e = $('#blurb'), l = dv.list; e.innerHTML = `<h2>Pokédex entry</h2>` + (l.length ? `<p>${esc(l[dv.f].t)}</p><div class="row between"><span class="small">From ${esc(l[dv.f].v.map(ver).join(', '))}</span>${l.length>1?`<span class="row"><button class="btn" data-a="flav" data-v="-1" aria-label="Previous entry">◀</button><span>${dv.f+1}/${l.length}</span><button class="btn" data-a="flav" data-v="1" aria-label="Next entry">▶</button></span>`:''}</div>` : `<p>${fail?'The entry didn’t load. Check your connection and reopen this page.':'No entry has been published for this Pokémon yet.'}</p>`); }

const whyList = (t, k, only) => `<div class="whys">${KINDS[k].f(TYPES.indexOf(t)).filter(x=>!only||only.includes(x)).map(x=>`<div>${typeTag(x)}<span>${k==='strong'?why(t,x):why(x,t)}</span></div>`).join('')}</div>`;
let chartT = 'fire';
function chart() { const t = TYPES.indexOf(chartT), name = cap(chartT);
  const row = (k,l) => { const a = KINDS[k].f(t); return `<div class="stack" style="gap:6px"><div class="row between"><h3>${l}</h3>${a.length&&(k==='strong'||k==='weak')?steps(mbox(chartT,k)):''}</div>${a.length&&(k==='strong'||k==='weak')?whyList(chartT,k):`<div class="row" style="gap:5px">${a.length?a.map(x=>typeTag(x)+((k==='poor'?EFF[t][TYPES.indexOf(x)]:k==='resist'?EFF[TYPES.indexOf(x)][t]:1)===0?'<span class="small">(no damage)</span>':'')).join(''):'None'}</div>`}</div>`; };
  return `<h1 class="win">Type chart</h1><section class="win stack"><div class="types18">${TYPES.map(x=>`<button class="tbtn" data-a="chart" data-v="${x}" aria-pressed="${x===chartT}" style="background:${TCOL[x]}">${cap(x)}</button>`).join('')}</div></section>
  <section class="win stack"><h2>${name} attacking</h2>${row('strong','Super effective against')}${row('poor','Weak or useless against')}</section><section class="win stack"><h2>${name} defending</h2>${row('weak','Takes extra damage from')}${row('resist','Resists')}</section>
  <button class="btn go big" data-a="matchnow">Quiz me on matchups</button>`; }

let achAll = false;
function trainer() {
  const x = xpBar(), c = count(MONS), q = tot('q'), A = achievements(), got = A.filter(a=>S.ach[a.id]), open = A.filter(a=>!S.ach[a.id]).sort((a,b)=>b.val/b.goal-a.val/a.goal), row = a => { const on = S.ach[a.id]; return `<div class="ach ${on?'':'locked'}">${badge(a.g,a.col)}<div><b>${a.n}</b><p>${a.d}</p>${on?`<p>Earned ${new Date(on).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</p>`:`<div class="bar"><i style="width:${clamp(a.val/a.goal*100,0,100)}%"></i></div><p>${fmt(a.val)} of ${fmt(a.goal)}</p>`}</div>${achRewards(a.id).length?`<div class="achr">${achRewards(a.id).map(u=>rewardTile(u,on)).join('')}</div>`:''}</div>`; };
  const lvls = [1,2,3,4,5].map(d=>x.L+d), shownA = achAll ? A.length : 12;
  return `<section class="scene home-scene card" style="background-image:${AV.scene(myAv().scene)}">${trainerHtml()}${S.partner?buddyHtml(S.partner):'<a class="nobud" href="#buddy/pick">Choose a buddy</a>'}</section>
  <a class="btn" href="#earn">Items earned from Pokémon</a><div class="grid2"><a class="btn" href="#closet">Closet${newCount('av')}</a><a class="btn" href="#buddy${S.partner?'':'/pick'}">Buddy${newCount('bud')}</a></div>
  <section class="win stack"><div class="row between"><h1>${esc(S.name||'Trainer')}</h1><span class="num">Lv${x.L}</span></div><p>${rank(x.L)}</p><div class="bar"><i style="width:${x.pct}%;background:#4b93f0"></i></div>
   <div class="statgrid"><div><b>${fmt(c.met)}</b><span>met</span></div><div><b>${fmt(c.known+c.master)}</b><span>known well</span></div><div><b>${fmt(c.master)}</b><span>mastered</span></div><div><b>${fmt(tot('xp'))}</b><span>total XP</span></div><div><b>${q?Math.round(tot('c')/q*100)+'%':'–'}</b><span>accuracy</span></div><div><b>${Math.max(best('streak'),streak())}</b><span>best streak</span></div><div><b>${fmt(TANK.balance())}</b><span>coins</span></div></div>
   <a class="btn" href="#settings" style="text-decoration:none">Settings and account</a></section>
  <section class="win stack"><h2>Theme</h2><div class="themes">${THEMES.map(t=>{ const on = themeOpen(t); return `<button class="theme ${on?'':'lock'}" data-a="theme" data-v="${t.id}" aria-pressed="${S.set.theme===t.id}" ${on?'':`aria-label="${t.n}, locked. ${themeReq(t)}."`} style="background:${t.sw[0]};color:${t.sw[2]};border-color:${t.sw[1]}"><span class="thpic">${t.mon?themePic(t):'<span class="cls"></span>'}</span><b>${t.n}</b>${on?'':`<em>${themeShort(t)}</em>`}</button>`; }).join('')}</div><p class="small">${THEMES.filter(t=>!themeOpen(t)).length?'Faded themes are still locked. Tap one to see how to earn it.':'You’ve unlocked every theme!'}</p><div class="icrow"><img class="px" alt="App icon for this theme" width="72" height="72" src="${iconFile()}"><div><h3>App icon</h3><p class="small">It matches your theme. The browser tab changes right away; a home screen icon is set when you add it.</p></div></div><button class="btn" data-a="iconhow">Put this icon on my home screen</button></section>
  <section class="win stack"><h2>Next rewards</h2>${lvls.map(l=>`<div class="rw"><span class="num">Lv${l}</span><div>${levelRewards(l).map(u=>rewardTile(u)).join('')}</div></div>`).join('')}</section>
  <section class="win"><div class="row between"><h2>Achievements</h2><span>${got.length} of ${A.length}</span></div>${got.sort((a,b)=>S.ach[b.id]-S.ach[a.id]).slice(0,achAll?999:5).map(row).join('')}${open.slice(0,achAll?999:shownA).map(row).join('')}<button class="btn full" data-a="achall">${achAll?'Show fewer':`Show all ${A.length}`}</button></section>`;
}
function settings() {
  const pick = (k,opts) => `<div class="chips" role="group">${opts.map(([v,l])=>`<button class="chip" data-a="pref" data-k="${k}" data-v="${v}" aria-pressed="${String(S.set[k])===String(v)}">${l}</button>`).join('')}</div>`;
  return `<h1 class="win">Settings</h1><section class="win stack" id="account">${accountHtml()}</section>
  <section class="win stack"><label class="f"><span>Trainer name</span><input type="text" id="tname" maxlength="14" value="${esc(S.name)}" autocomplete="off"></label>
   <h3>Theme</h3><a class="btn" href="#trainer">Choose a theme on your trainer page</a>
   ${S.set.theme==='classic'?`<h3>Classic color</h3><div class="swatches" role="radiogroup" aria-label="Color">${Object.entries(CARTS).map(([k,c])=>`<button class="sw" role="radio" style="--c:${c}" aria-label="${cap(k)}" aria-checked="${S.set.cart===k}" data-a="pref" data-k="cart" data-v="${k}"></button>`).join('')}</div>
   <h3>Time of day</h3>${pick('night',[['auto','Match my phone'],['off','Day'],['on','Night']])}`:''}
   <h3>Pictures in quizzes</h3>${pick('art',[['official','Artwork'],['home','3D models'],['mix','Mix of both']])}
   <h3>Spelling</h3>${pick('spelling',[['kind','Forgive small typos'],['strict','Exact spelling']])}
   <h3>Sound</h3>${pick('sound',[[true,'On'],[false,'Off']])}</section>
  <section class="win stack"><h3>Start learning from</h3>${pick('start',GENS.filter(g=>hasGen(g[0])))}<h3>New Pokémon per training</h3>${pick('fresh',[[0,'0 (paused)'],[3,'3'],[5,'5'],[8,'8'],[12,'12']])}<h3>Streak freeze</h3><p class="small">Covers a day you miss. You earn one every 7-day streak and can hold 2.</p>${pick('freeze',[[true,'On'],[false,'Off']])}<h3>Daily goal</h3><p class="small">Questions to answer each day to open your daily gift.</p>${pick('qg',[[5,'5'],[10,'10'],[20,'20'],[30,'30'],[50,'50']])}</section>
  <section class="win stack"><h3>Backup</h3><p class="small">Save a copy of your progress as a file, or load one back in.</p><div class="row"><button class="btn" data-a="export">Save backup</button><button class="btn" data-a="import">Load backup</button></div><input type="file" id="file" accept=".json,application/json" hidden>${copies().length?`<h3>Automatic copies</h3><p class="small">The app keeps a copy every day and before every update. Restoring adds back anything that’s missing; it never removes progress.</p>${copies().map((c,i)=>`<div class="row between"><span>${new Date(c.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}<br><span class="small">${esc(c.why)}: ${fmt(Object.values(c.s.mons||{}).filter(m=>m.b).length)} met</span></span><button class="btn" data-a="recopy" data-v="${i}">Restore</button></div>`).join('')}`:''}<h3>Start over</h3><button class="btn" data-a="askreset" style="justify-self:start">Erase all progress</button></section>
  <p class="win small">${fmt(MONS.length)} Pokémon loaded. Pictures and Pokédex entries come from PokéAPI. Pokémon belongs to Nintendo, Creatures and Game Freak; this is an unofficial study tool for personal use.</p>`;
}

/* ============================================================ trainer closet & buddy */
const myAv = () => ({...AV.BASE, ...AV.START.f, ...(S.av||{}), bloom:Math.max(1, topTier(1))});
const setAv = o => { S.av = {...myAv(), ...o, t:Date.now()}; delete S.av.bloom; save(); syncSoon(); };
const myBud = () => ({kind:'official', mat:'none', toy:'none', fx:'none', wear:{}, nick:{}, ...(S.bud||{})});
const setBud = f => { const b = myBud(); b.wear = {...b.wear}; b.nick = {...b.nick}; f(b); b.t = Date.now(); S.bud = b; save(); syncSoon(); };
const paint = () => { const l = $$('canvas[data-av]'); if (l.length) { const a = myAv(); l.forEach(c => AV.draw(a, c, undefined, c.dataset.av==='twin' ? TWIN : undefined)); } };
const TWIN = '#58d6b4';
const AVSLOTS = ['hair','top','over','bot','shoe','hat','face','neck','bag','hold','aura'], BUDSLOTS = ['wear','mat','toy','fx'];
const ALLITEMS = [...AVSLOTS.flatMap(k => AV.list[k].map(it => ({k, it}))), ...AV.SCENES.map(it => ({k:'scene', it})), ...BUDSLOTS.flatMap(k => AV.bi[k].map(it => ({k, it, bud:1})))].sort((a,b) => a.it.u - b.it.u);
/* ---- collectibles: "it:" real items, "px:" stickers, "pl:" plushes, "sh:" shiny plushes, "lv:" level medals */
const TR = window.TREASURES, TNAME = new Map([...TR.level, ...TR.gift, ...Object.values(TR.ach)]), ITEMPIC = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/';
const topStage = id => Math.max(rec(id).hs||0, stage(id));
const levelPieces = L => [L-2 < TR.level.length ? 'it:'+TR.level[L-2][0] : 'lv:'+L, ...(L%25===0 && L-2 < TR.level.length ? ['lv:'+L] : [])];
const giftItems = () => TR.gift.slice(0, Object.values(S.gd||{}).reduce((a,b)=>a+b,0) + missionGifts()).map(x=>x[0]);
function owned() { const o = []; for (let L=2, n=level(); L<=n; L++) o.push(...levelPieces(L)); for (const s of giftItems()) o.push('it:'+s); for (const id in S.ach) if (TR.ach[id]) o.push('it:'+TR.ach[id][0]); for (const m of MONS) if (box(m.i)) { const s = topStage(m.i); if (s>=3) o.push('px:'+m.i); if (s>=5) o.push('pl:'+m.i); if (s>=6) o.push('sh:'+m.i); } for (const t of TYPES) if (gwin(t).n) o.push('gb:'+t); return o; }
const isPiece = i => /^(it|px|pl|sh|lv|gb):/.test(i);
function pieceName(i) { if (!isPiece(i)) return AV.bfind('wear',i).n; const [k,v] = i.split(':'), m = BY.get(+v); return k==='gb' ? cap(v)+' gauntlet badge' : k==='it' ? TNAME.get(v)||v : k==='lv' ? `Level ${v} medal` : m ? m.n + {px:' sticker',pl:' plush',sh:' shiny plush'}[k] : 'Collectible'; }
const medals = {};
function medal(n) { if (medals[n]) return medals[n]; const c = document.createElement('canvas'); c.width = 32; c.height = 36; const x = c.getContext('2d'), h = (n*47)%360, B = (k,a,b,w,q) => { x.fillStyle = k; x.fillRect(a,b,w,q); }; B('#282c48',7,0,18,13); B(`hsl(${h} 70% 48%)`,8,0,16,12); B(`hsl(${h} 80% 68%)`,14,0,4,12); for (let y=-12;y<=12;y++) { const w = Math.round(13*Math.sqrt(1-(y/12.6)**2)); B('#6b4708',16-w-1,23+y,w*2+2,1); } for (let y=-11;y<=11;y++) { const w = Math.round(12*Math.sqrt(1-(y/11.6)**2)); B('#f4c03a',16-w,23+y,w*2,1); B('#ffe98a',16-w,23+y,2,1); } x.fillStyle = '#5a3a06'; x.font = `${n>999?9:n>99?11:14}px Title, monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n,16,24); return medals[n] = c.toDataURL(); }
function pieceSrc(i, col) { if (!isPiece(i)) return {u:AV.bdraw('wear',i,col).url, px:1}; const [k,v] = i.split(':'); return k==='gb' ? {u:gBadge(v), px:1} : k==='it' ? {u:ITEMPIC+v+'.png', px:1, x:1} : k==='lv' ? {u:medal(+v), px:1} : k==='px' ? {u:art(v,'pixel'), px:1, x:1} : {u:SPR+(k==='sh'?'other/home/shiny/':'other/home/')+v+'.png', x:1}; }
const pieceImg = (i, col, cls='', lazy) => { const p = pieceSrc(i,col); return `<img class="${p.px?'px':''} ${cls}" alt="" draggable="false" ${lazy?'loading="lazy"':''} ${p.x?'crossorigin="anonymous"':''} src="${p.u}">`; };
/* ---- what's unlocked, and what's new */
const unlocked = it => it.p ? topTier(it.p[0])>=it.p[1] : it.a ? !!S.ach[it.a] : it.u <= level();
let goalMap; const goals = () => goalMap || (goalMap = new Map(achievements().map(a=>[a.id,a]))), real = it => !it.a || goals().has(it.a);
const levelRewards = L => [...ALLITEMS.filter(x => !x.it.a && x.it.u===L), ...levelPieces(L).map(i => ({k:'x', it:{id:i, n:pieceName(i)}}))];
const achRewards = id => [...ALLITEMS.filter(x => x.it.a===id && x.k!=='aura'), ...(TR.ach[id] ? [{k:'x', it:{id:'it:'+TR.ach[id][0], n:TR.ach[id][1]}}] : [])];
const ikey = x => (x.bud?'b-':'')+x.k+'/'+x.it.id;
const seenAll = () => { if (S.seen) return S.seen; const s = {}, la = store.get('seenav')||1, lb = store.get('seenbud')||1; for (const x of ALLITEMS) if (!x.it.a && !x.it.p && x.it.u <= (x.bud?lb:la)) s[ikey(x)] = 1; return s; };
const basic = x => !x.it.a && !x.it.p && x.it.u <= 1 && x.k!=='x';
let shown = new Set();
const isNew = x => !basic(x) && !seenAll()[ikey(x)];
const newItems = w => { const s = seenAll(); return [...owned().map(i=>({k:'x', it:{id:i, n:pieceName(i)}})).filter(x=>!s[ikey(x)]), ...ALLITEMS.filter(x => !!x.bud===(w==='bud') && !basic(x) && unlocked(x.it) && !s[ikey(x)])]; };
const markSeen = keys => { const s = {...seenAll()}; let n = 0; for (const k of keys) if (!s[k]) { s[k] = 1; n++; } if (n || !S.seen) { S.seen = s; save(); syncSoon(); } };
const newCount = w => { const n = newItems(w).length; return n ? `<span class="dotn">${n} new</span>` : ''; };
const thumbs = new Map();
function thumb(k, id, col) { // a picture of one item, drawn on your own trainer where that makes sense
  if (k==='x') return pieceImg(id, undefined, 'pth', 1);
  if (k==='scene') return `<span class="sth" style="background-image:${AV.scene(id)}"></span>`; if (k==='aura' && id!=='twin') k = 'fx';
  if (BUDSLOTS.includes(k)) { if (id==='none') return '<span class="nth"></span>'; const d = AV.bdraw(k, id, col); return `<img class="px bth" alt="" src="${d.url}" style="width:${k==='mat'?88:Math.min(72,d.w*(k==='fx'?5:2))}px">`; }
  const twin = k==='aura', pose = k==='pose', a = {...myAv(), ...(twin?{}:{[k]:id})}, full = pose || twin || AV.find(k,id).full; delete a.extra; delete a.aura; if (k!=='hold' && !pose && !twin) a.pose = 'stand'; if (col!==undefined) a[k+'C'] = col; if (k==='hair' || (!twin && !pose && AV.find(k,id).hood)) a.hat = 'none'; if (k==='top'||k==='neck') { a.over = 'none'; a.bag = 'none'; } if (k==='top') a.neck = 'none'; if ((k==='bot' || k==='hair' || k==='hat') && AV.find('top',a.top).dress) a.top = 'tee'; if (k==='bag' || full) a.hold = 'none';
  const key = JSON.stringify([twin?'twin':k, {...a, t:0, scene:0}]), box_ = pose&&id==='nap' ? [-14,20,92,64] : full ? [4,-13,58,98] : AV.CROP[k]; if (thumbs.has(key)) return `<img class="px ath" alt="" src="${thumbs.get(key)}">`;
  let n = tjob.get(key); if (!n) { n = ++tjobs; tjob.set(key, n); todo.set(n, () => { if (thumbs.size > 900) thumbs.clear(); const u = AV.draw(a, null, box_, twin?TWIN:undefined).toDataURL(); thumbs.set(key, u); tjob.delete(key); return u; }); } return `<img class="px ath" alt="" src="${BLANK}" data-th="${n}">`; }
/* pictures of clothes are drawn a few at a time, the ones on screen first, so the closet opens instantly */
const tjob = new Map(), todo = new Map(), BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; let tjobs = 0, tbusy = false;
function drawThumbs() { if (tbusy) return; tbusy = true; const step = () => { const l = $$('img[data-th]'); if (!l.length) { tbusy = false; todo.clear(); tjob.clear(); return; } const h = innerHeight, see = e => { const b = e.getBoundingClientRect(); return b.top<h && b.bottom>0 ? 0 : Math.abs(b.top - h/2); }, o = l.slice(0,400).map(e=>[see(e),e]).sort((x,y)=>x[0]-y[0]), t = performance.now(); let k = 0;
    do { const e = o[k][1], n = +e.dataset.th, f = todo.get(n); if (f) { const u = f(); todo.delete(n); l.forEach(q => { if (+q.dataset.th===n) { q.src = u; q.removeAttribute('data-th'); } }); } else e.removeAttribute('data-th'); k++; } while (k<o.length && performance.now()-t<14); requestAnimationFrame(step); }; requestAnimationFrame(step); }
new MutationObserver(() => { if (!tbusy && $('img[data-th]')) drawThumbs(); }).observe(document.body, {childList:true, subtree:true});
const rewardTile = (x, live) => live ? `<button class="rtile" data-a="wearnow" data-k="${x.k}" data-v="${x.it.id}" data-b="${x.bud||''}">${thumb(x.k, x.it.id)}<span>${x.it.n}${x.bud?' (buddy)':''}</span></button>` : `<span class="rtile">${thumb(x.k, x.it.id)}<span>${x.it.n}${x.bud?' (buddy)':''}</span></span>`;
const tile = (act, k, it, on, bud) => { const lock = k!=='x' && !unlocked(it), x = {k, it, bud}, nw = !lock && isNew(x); if (nw) shown.add(ikey(x)); if (!real(it)) return ''; return `<button class="tile ${lock?'lock':''}" data-a="${act}" data-k="${k}" data-v="${it.id}" aria-pressed="${on}" ${lock?`aria-label="${it.n}, ${it.p?`earned with a ${TIERS[it.p[1]]} medal for ${(BY.get(it.p[0])||{}).n}`:it.a?'unlocked by an achievement':'unlocks at level '+it.u}"`:''}>${thumb(k, it.id)}<span>${it.n}${it.p?`<small>${(BY.get(it.p[0])||{}).n}</small>`:''}</span>${lock?`<em ${it.p?`style="background:${TCOLS[it.p[1]]};color:#16182b"`:''}>${it.p?TIERS[it.p[1]]:it.a?'Goal':'Lv'+it.u}</em>`:nw?'<em class="new">New</em>':''}</button>`; };
const sw = (act, k, list, cur, names) => `<div class="swatches small-sw" role="group" aria-label="${names}">${list.map((c,i)=>`<button class="sw" style="--c:${c}" data-a="${act}" data-k="${k}" data-v="${i}" aria-checked="${cur===i}" role="radio" aria-label="${names} ${i+1}"></button>`).join('')}</div>`;
const TABS = [['body','Body'],['hair','Hair'],['looks','Face'],['top','Tops'],['over','Jackets'],['bot','Bottoms'],['shoe','Shoes'],['hat','Hats'],['face','Glasses'],['neck','Neck'],['bag','Bags'],['hold','Holding'],['extra','Collection'],['aura','Sparkle'],['scene','Backdrop']];
const PLAIN = {bandage:1,whiskers:1,pearls:1,angel:1,star:1,trophy:0,rainbowflag:1,wand:1,astro:0,halo:1,antlers:1,monocle:1,none:1,route:1,aurora:1,tiedye:1,stained:1,galaxy:1,lava:1,rainbow:1,glass:1,crystal:1}; // pieces whose color is part of the design
function closet(tab) {
  const fresh_ = newItems('av'); tab = tab==='new' || TABS.some(t=>t[0]===tab) ? tab : S.av && fresh_.length ? 'new' : 'body'; const a = myAv(), w = (a.extra||[])[bsel], tabs = fresh_.length || tab==='new' ? [['new','New'],...TABS] : TABS, dot = k => { const n = k==='new' ? fresh_.length : fresh_.filter(x=>x.k===(k==='extra'?'x':k)).length; return n ? `<i class="tdot">${n}</i>` : ''; };
  const chips = (k, o) => `<div class="chips" role="group">${o.map(([v,l])=>`<button class="chip" data-a="avset" data-k="${k}" data-v="${v}" aria-pressed="${String(a[k])===String(v)}">${l}</button>`).join('')}</div>`;
  let h;
  if (tab==='body') h = `<h3>I am</h3>${chips('g',[['f','A woman'],['m','A man'],['n','Nonbinary']])}<p class="small">This sets body shape. Every hairstyle and outfit works with all three.</p><h3>Pose</h3>${chips('pose',AV.POSES.map(([v,l,m,t])=>[v, l+(m&&topTier(m)<t?` (${BY.get(m).n}, ${TIERS[t]})`:'')]))}<h3>Skin</h3>${sw('avset','skin',AV.SKIN,a.skin,'Skin tone')}<h3>Cheeks</h3><div class="chips">${[['blush','Blush'],['freck','Freckles']].map(([k,l])=>`<button class="chip" data-a="avtog" data-k="${k}" aria-pressed="${!!a[k]}">${l}</button>`).join('')}</div>`;
  else if (tab==='looks') h = `<h3>Eyes</h3>${chips('eyes',AV.FACES.eyes)}<h3>Eye color</h3>${sw('avset','eyeC',AV.EYEC,a.eyeC,'Eye color')}<h3>Mouth</h3>${chips('mouth',AV.FACES.mouth)}<h3>Facial hair</h3>${chips('beard',AV.FACES.beard)}`;
  else if (tab==='new') h = newHtml(fresh_, 'av');
  else if (tab==='extra') h = extraHtml('av');
  else if (tab==='scene') h = `<div class="tiles wide">${AV.SCENES.map(i=>tile('avset','scene',i,a.scene===i.id)).join('')}</div>`;
  else { const id = a[tab], plain = tab!=='hair' && (tab==='aura' || (PLAIN[id] && !(tab==='top'&&id==='star')) || AV.find(tab,id).plain); h = `${plain?'':`<h3>${tab==='hair'?'Hair color':'Color'}</h3>${sw('avset',tab+'C',tab==='hair'?AV.HAIRC:AV.CLOTH,a[tab+'C'],tab==='hair'?'Hair color':'Color')}`}${tab==='bot'&&AV.find('top',a.top).dress?'<p class="small">You’re wearing a dress or onesie, so bottoms are hidden. Pick a different top to see them.</p>':''}<div class="tiles">${AV.list[tab].map(i=>tile('avset',tab,i,(id||'none')===i.id)).join('')}</div>`; }
  return `<div class="stick"><section class="scene av-scene" style="background-image:${AV.scene(a.scene)}">${trainerHtml(true)}<div class="av-btns"><button class="btn" data-a="avrand">Surprise me</button><a class="btn go" href="#home">Done</a></div></section>
   <div class="tabs win" role="group" aria-label="Closet sections">${tabs.map(([k,l])=>`<button class="chip ${k==='new'?'isnew':''}" data-a="avtab" data-v="${k}" aria-pressed="${k===tab}">${l}${dot(k)}</button>`).join('')}</div></div>${w?pieceCtl(w):''}<section class="win stack" id="avopts">${h}</section>`;
}
/* worn buddy pieces are stored per Pokémon as {i:item, c:color, x, y:center in %, s:size in %, r:degrees, f:flipped, b:behind} */
const WHERE = {...Object.fromEntries(TYPES.map(t=>['charm-'+t,'neck'])),shades:'eye',heartglass:'eye',monocle:'eye',bandana:'neck',scarf:'neck',collar:'neck',medal:'neck',cape:'back',wings:'back',jet:'back',astro:'all',stars:'all'};
let bsel = -1, btab = 'wear';
const pieceHtml = (w, i, edit) => { const st = `left:${w.x}%;top:${w.y}%;width:${w.s}%;transform:translate(-50%,-50%) rotate(${w.r||0}deg) scaleX(${w.f?-1:1});z-index:${w.b?1:3}`, im = pieceImg(w.i, w.c); return edit ? `<button class="wp ${bsel===i?'sel':''}" data-a="bsel" data-v="${i}" aria-label="${pieceName(w.i)}, drag to move" style="${st}">${im}</button>` : `<span class="wp" style="${st}">${im}</span>`; };
const glowOf = id => ((AV.bi.fx.find(x=>x.id===id)||{}).glow||''), glow = id => glowOf(id) ? `style="filter:drop-shadow(0 0 7px ${glowOf(id)}) drop-shadow(0 0 2px ${glowOf(id)})"` : '';
const fxHtml = id => id && id!=='none' && id!=='twin' ? `<div class="bfx" aria-hidden="true">${[[8,30],[84,18],[94,55],[2,66],[30,6],[66,2],[78,78]].map(([x,y],i)=>`<img class="px" alt="" src="${AV.bdraw('fx',id).url}" style="left:${x}%;top:${y}%;animation-delay:${-i*.7}s">`).join('')}</div>` : '';
const trainerHtml = edit => { const a = myAv(); return `<div class="avc ${a.pose==='nap'?'nap':''}" ${edit?'id="avbox"':''}>${a.aura==='twin'?'<canvas class="px twin" data-av="twin" aria-hidden="true"></canvas>':''}<canvas class="px" data-av ${glow(a.aura)} role="img" aria-label="Your trainer"></canvas>${(a.extra||[]).map((w,i)=>pieceHtml(w,i,edit)).join('')}${fxHtml(a.aura)}</div>`; };
/* the same drag-and-place tools work on the trainer and the buddy */
const host = () => /^#closet/.test(location.hash) ? 'av' : 'bud', piecesOf = h => h==='av' ? myAv().extra||[] : myBud().wear[S.partner]||[];
const setPieces = (h, l) => h==='av' ? setAv({extra:l}) : setBud(b => { b.wear[S.partner] = l; });
const MAXP = 8;
async function addPiece(h, v) {
  const l = piecesOf(h); if (l.length >= MAXP) { toast(`That’s ${MAXP} already. Take something off first.`); return false; } let p; const t = isPiece(v) ? v.slice(0,2) : '';
  if (h==='av') p = {it:[73,62,15], px:[50,47,14], pl:[80,82,34], sh:[80,82,34], lv:[50,48,11], gb:[46,46,9]}[t];
  else if (t) { const s = await headSpot(S.partner, myBud().kind); p = {it:[82,80,26], px:[84,20,30], pl:[86,78,42], sh:[86,78,42], lv:[s.x, s.y+s.h*.5, 20], gb:[s.x, s.y+s.h*.5, 18]}[t]; }
  else { const id = S.partner, s = await headSpot(id, myBud().kind), w = WHERE[v] || 'head'; if (S.partner!==id) return false; p = {head:[s.x,s.y+s.h*.03,32],eye:[s.x,s.y+s.h*.2,30],neck:[s.x,s.y+s.h*.42,34],back:[50,s.y+s.h*.5,70],all:[s.x,s.y+s.h*.2,56]}[w]; if (AV.bfind('wear',v).big) p = [p[0],p[1]-3,44]; }
  const n = {i:v, x:Math.round(p[0]), y:Math.round(p[1]), s:p[2], r:0, ...(WHERE[v]==='back'?{b:1}:{})}; setPieces(h, [...piecesOf(h), n]); return true;
}
const pieceCtl = w => `<section class="win stack" id="bctl"><div class="row between"><h3>${pieceName(w.i)}</h3><button class="btn" data-a="bmove" data-v="off">Take off</button></div><div class="ctl">${[['big','Bigger'],['small','Smaller'],['left','Tilt left'],['right','Tilt right'],['flip','Flip'],['back',w.b?'Bring in front':'Put behind']].map(([v,n])=>`<button class="btn" data-a="bmove" data-v="${v}">${n}</button>`).join('')}</div>${isPiece(w.i)||AV.bfind('wear',w.i).plain?'':sw('bcol','wear',AV.CLOTH,w.c===undefined?AV.bfind('wear',w.i).c:w.c,'Color')}</section>`;
const newHtml = (l, h) => l.length ? `<div class="row between"><h3>Just unlocked</h3><button class="link inl" data-a="allseen">Mark all as seen</button></div><p class="small">Tap anything to try it on.</p><div class="tiles">${l.slice(0,120).map(x=>tile(x.k==='x'?'pitem':h==='av'?'avset':'bitem', x.k, x.it, wearing(h,x), x.bud)).join('')}</div>` : '<p>You’ve seen everything you’ve unlocked. Level up, finish achievements and open daily gifts for more.</p>';
const wearing = (h, x) => x.k==='x' || x.k==='wear' ? piecesOf(h).some(p=>p.i===x.it.id) : h==='av' ? myAv()[x.k]===x.it.id : myBud()[x.k]===x.it.id;
let openGroup = 'it';
function extraHtml(h) {
  const o = owned(), on = new Set(piecesOf(h).map(p=>p.i)), G_ = [['it','Items','Earn one every level, a daily gift, and one for each achievement.'],['px','Stickers','Get a Pokémon to Familiar to earn its sticker.'],['pl','Plushes','Get a Pokémon to Known well to earn its plush.'],['sh','Shiny plushes','Master a Pokémon to earn its shiny plush.'],['lv','Level medals','A medal every 25 levels.'],['gb','Badges','Win a type gauntlet to earn its badge.']], g = G_.find(x=>x[0]===openGroup), l = o.filter(i=>i.startsWith(openGroup+':')).reverse();
  return `<p class="small">Put anything anywhere: in ${h==='av'?'your hand, on your shirt, on your head':'front of your buddy or on its head'}. Tap to add it, then drag it into place.</p><div class="chips" role="group">${G_.map(([k,n])=>`<button class="chip" data-a="pgroup" data-v="${k}" aria-pressed="${k===openGroup}">${n} ${o.filter(i=>i.startsWith(k+':')).length}</button>`).join('')}</div><p class="small">${g[2]}</p><div class="tiles">${l.map(i=>tile('pitem','x',{id:i,n:pieceName(i)},on.has(i))).join('')}</div>`;
}
function buddyHtml(id, edit) {
  const b = myBud(), l = b.wear[id] || [], nm = b.nick[id] || (BY.get(id)||{}).n || '', pic = (k) => { const d = AV.bdraw(k, b[k], b[k+'C']); return `<img class="px b${k}" alt="" src="${d.url}">`; };
  return `<div class="bud" ${edit?'id="budbox"':''}>${b.mat!=='none'?pic('mat'):''}${fxHtml(b.fx)}${img(id, b.kind, 'mon bart'+(b.kind==='pixel'?' px':''), 'Your buddy, '+nm)}${l.map((w,i)=>pieceHtml(w,i,edit)).join('')}${b.toy!=='none'?pic('toy'):''}</div>`;
}
const spots = new Map();
async function headSpot(id, kind) { // find the top of the Pokémon in its picture, so hats start out in a sensible place
  const k = id+kind; if (spots.has(k)) return spots.get(k); let o = {x:50,y:12,h:76};
  try { const im = await new Promise((r,j)=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>r(i); i.onerror=j; i.src=art(id,kind); }), N=64, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0,N,N); const d=x.getImageData(0,0,N,N).data; let t=N,e=0,sx=0,n=0; for (let i=0;i<N*N;i++) if (d[i*4+3]>128) { t=Math.min(t,i/N|0); e=Math.max(e,i/N|0); } for (let y=t;y<t+(e-t)*.16;y++) for (let u=0;u<N;u++) if (d[(y*N+u)*4+3]>128) { sx+=u; n++; } if (n) o = {x:6+sx/n/N*88, y:4+t/N*88, h:(e-t)/N*88}; } catch {}
  spots.set(k,o); return o;
}
const BTABS = [['wear','Wear'],['extra','Collection'],['mat','Rug'],['toy','Toy'],['fx','Sparkle'],['more','Name and look']];
function buddyScreen() {
  const id = S.partner; if (!id || !BY.get(id)) return buddyPick(); const b = myBud(), m = BY.get(id), l = b.wear[id] || [], w = l[bsel], fresh_ = newItems('bud'), btabs = fresh_.length || btab==='new' ? [['new','New'],...BTABS] : BTABS, dot = k => { const n = k==='new' ? fresh_.length : fresh_.filter(x=>x.k===(k==='extra'?'x':k)).length; return n ? `<i class="tdot">${n}</i>` : ''; }; let h;
  if (btab==='more') h = `<label class="f"><span>Nickname</span><input type="text" id="bnick" maxlength="14" placeholder="${m.n}" value="${esc(b.nick[id]||'')}" autocomplete="off"></label><h3>Picture</h3><div class="chips" role="group">${[['official','Artwork',0],['home','3D',0],['pixel','Pixel',0],['shiny','Shiny',10]].map(([v,n,u])=>`<button class="chip" data-a="bkind" data-v="${v}" data-u="${u}" aria-pressed="${b.kind===v}">${n}${u>level()?` (Lv${u})`:''}</button>`).join('')}</div><h3>Buddy</h3><a class="btn" href="#buddy/pick">Choose a different buddy</a><a class="btn" href="#dex/${id}">Open its Pokédex page</a>`;
  else if (btab==='new') h = newHtml(fresh_, 'bud'); else if (btab==='extra') h = extraHtml('bud');
  else { const cur = btab==='wear' ? null : b[btab]; h = `${btab!=='wear'&&cur!=='none'&&btab!=='fx'?`<h3>Color</h3>${sw('bcol',btab,AV.CLOTH,b[btab+'C']===undefined?AV.bfind(btab,cur).c:b[btab+'C'],'Color')}`:''}<div class="tiles">${AV.bi[btab].map(i=>tile('bitem',btab,i,btab==='wear'?l.some(x=>x.i===i.id):cur===i.id,1)).join('')}</div>`; }
  const ctl = w ? pieceCtl(w) : '';
  return `<div class="stick"><section class="scene bud-scene" style="background-image:${AV.scene(myAv().scene)}">${buddyHtml(id,true)}<div class="av-btns"><span class="win bname">${esc(b.nick[id]||m.n)}</span><a class="btn go" href="#home">Done</a></div></section>
   <div class="tabs win" role="group" aria-label="Buddy sections">${btabs.map(([k,n])=>`<button class="chip ${k==='new'?'isnew':''}" data-a="btab" data-v="${k}" aria-pressed="${k===btab}">${n}${dot(k)}</button>`).join('')}</div></div>${ctl}
   <section class="win stack">${btab==='wear'&&!w?`<p class="small">${l.length?'Drag a piece to move it. Tap it to resize, tilt or recolor it.':'Tap something to put it on, then drag it into place. You can wear up to 8 at once.'}</p>`:''}${h}</section>`;
}
let bq = '';
function pickCells() { const q = norm(bq), n = parseInt(bq,10), l = MONS.filter(m => !q || norm(m.n).includes(q) || m.i===n), met = l.filter(m=>box(m.i)), rest = l.filter(m=>!box(m.i)), cell = m => `<button class="cell" data-a="partner" data-v="${m.i}"><img loading="lazy" crossorigin="anonymous" alt="" width="80" height="80" src="${art(m.i,'pixel')}" data-fb="${art(m.i,'official')}"><span class="tiny">${String(m.i).padStart(4,'0')}</span><span>${m.n}</span></button>`; return (met.length?`<h2 class="win">Ones you’ve met</h2><div class="dex">${met.map(cell).join('')}</div>`:'')+(rest.length?`<h2 class="win">${met.length?'Everyone else':'Every Pokémon'}</h2><div class="dex">${rest.map(cell).join('')}</div>`:'')+(l.length?'':'<p class="win">No Pokémon match that.</p>'); }
const buddyPick = () => `<section class="win stack"><h1>Choose a buddy</h1><p>Any Pokémon can be your buddy, even one you haven’t met in training. You can switch whenever you like, and each one remembers its outfit.</p><input type="search" id="bq" placeholder="Search name or number" aria-label="Search Pokémon" value="${esc(bq)}" autocomplete="off"></section><div id="bcells" class="stack">${pickCells()}</div>`;
const piece1 = f => { const h = host(), l = piecesOf(h).map(x=>({...x})); if (!l[bsel]) return; f(l, l[bsel]); setPieces(h, l); };
let drag = null;
document.addEventListener('pointerdown', e => { const p = e.target.closest('#budbox .wp, #avbox .wp'); if (!p) return; const r = p.parentNode.getBoundingClientRect(), i = +p.dataset.v, w = piecesOf(host())[i]; drag = {p, i, r, x:e.clientX, y:e.clientY, ox:w.x, oy:w.y, moved:false}; try { p.setPointerCapture(e.pointerId); } catch {} });
document.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX-drag.x, dy = e.clientY-drag.y; if (!drag.moved && Math.hypot(dx,dy)<5) return; drag.moved = true; drag.nx = clamp(drag.ox+dx/drag.r.width*100,-15,115); drag.ny = clamp(drag.oy+dy/drag.r.height*100,-15,115); drag.p.style.left = drag.nx+'%'; drag.p.style.top = drag.ny+'%'; });
const drop = () => { if (!drag) return; const d = drag; drag = null; if (d.moved) { bsel = d.i; piece1((l,w) => { w.x = Math.round(d.nx*10)/10; w.y = Math.round(d.ny*10)/10; }); keep(route); } };
document.addEventListener('pointerup', drop); document.addEventListener('pointercancel', drop);
document.addEventListener('keydown', e => { const p = e.target.closest && e.target.closest('#budbox .wp, #avbox .wp'), d = {ArrowLeft:[-2,0],ArrowRight:[2,0],ArrowUp:[0,-2],ArrowDown:[0,2]}[e.key]; if (!p || !d) return; e.preventDefault(); bsel = +p.dataset.v; piece1((l,w) => { w.x = clamp(w.x+d[0],-15,115); w.y = clamp(w.y+d[1],-15,115); }); keep(route); });
const locked = it => { if (typeof it==='number') it = {u:it}; if (unlocked(it)) return false; if (it.p) { toast(`Earn it with a ${TIERS[it.p[1]]} medal for ${BY.get(it.p[0]).n}.`); return true; } const g = it.a && goals().get(it.a); toast(g ? `Earn it with “${g.n}”: ${g.d}.` : `That unlocks at level ${it.u}. You’re level ${level()}.`); return true; };
async function togglePiece(h, v) { const l = piecesOf(h), at = l.findIndex(x=>x.i===v); if (at>=0) { bsel = -1; setPieces(h, l.filter((_,i)=>i!==at)); } else if (await addPiece(h, v)) bsel = piecesOf(h).length-1; if (!sess) keep(route); }
const CLOSET = {
  avtab(v){ history.replaceState(null,'','#closet/'+v); lastHash = location.hash; route(); const st = $('.stick'); if (scrollY > st.offsetTop) scrollTo(0, 0); },
  avset(v,e){ const k = e.dataset.k; if (AVSLOTS.includes(k) && locked(AV.find(k,v))) return; if (k==='pose') { const q = AV.POSES.find(x=>x[0]===v); if (q[2] && locked({p:[q[2],q[3]]})) return; } if (k==='scene' && locked(AV.SCENES.find(s=>s.id===v))) return; const num = /C$|^skin$/.test(k), o = {[k]: num ? +v : v}; if (k==='g' && !S.av) Object.assign(o, AV.START[v]); if (k==='top' && AV.find(k,v).hood) o.hat = 'none'; setAv(o); beep(SND.tap); keep(route); },
  avtog(v,e){ const k = e.dataset.k; setAv({[k]: myAv()[k]?0:1}); keep(route); },
  avrand(){ const pick = l => l[rnd(l.length)], o = {}; for (const k of AVSLOTS) { const ok = AV.list[k].filter(i=>unlocked(i) && real(i) && i.id!=='bald' && i.id!=='twin'); o[k] = ['over','hat','face','neck','bag','hold','aura'].includes(k) && Math.random()<.55 ? 'none' : pick(ok).id; o[k+'C'] = rnd(k==='hair'?AV.HAIRC.length:AV.CLOTH.length); } o.hairC = myAv().hairC; setAv(o); beep(SND.ok); keep(route); },
  btab(v){ btab = v; bsel = -1; keep(route); },
  bsel(v){ bsel = bsel===+v ? -1 : +v; keep(route); },
  async bitem(v,e){ const k = e.dataset.k, it = AV.bfind(k,v); if (locked(it)) return; beep(SND.tap);
    if (k!=='wear') { setBud(b => { b[k] = v; delete b[k+'C']; }); return keep(route); }
    togglePiece('bud', v); },
  pitem(v){ beep(SND.tap); togglePiece(host(), v); }, pgroup(v){ openGroup = v; keep(route); }, achall(){ achAll = !achAll; keep(route); },
  allseen(){ markSeen([...newItems(host())].map(ikey)); shown.clear(); if (host()==='av') go('closet/body'); else { btab = 'wear'; keep(route); } },
  async wearnow(v,e){ const k = e.dataset.k, bud = e.dataset.b; beep(SND.ok); if (bud && !S.partner) return toast('Choose a buddy first, on the home screen.'); let n;
    if (k==='x') { n = pieceName(v); if (piecesOf('av').some(p=>p.i===v)) return toast('Your trainer already has that one.'); if (!await addPiece('av', v)) return; } else if (bud) { n = AV.bfind(k,v).n; if (k==='wear') { if (piecesOf('bud').some(p=>p.i===v)) return toast('Your buddy is already wearing that.'); if (!await addPiece('bud', v)) return; } else setBud(b => { b[k] = v; delete b[k+'C']; }); } else { const o = {[k]:v}; if (k==='top' && AV.find(k,v).hood) o.hat = 'none'; setAv(o); n = k==='pose' ? 'Napping pose' : (k==='scene'?AV.SCENES.find(s=>s.id===v):AV.find(k,v)).n; }
    markSeen([(bud?'b-':'')+k+'/'+v]); e.classList.add('worn'); toast(`${n}: ${bud?'your buddy has it':'your trainer has it'} now.`); if (!sess) keep(route); },
  theme(v){ const T = THEMES.find(t=>t.id===v); if (!themeOpen(T)) { const [a,b] = themeProg(T); beep(SND.no); return toast(`${themeReq(T)} to unlock the ${T.n} theme.${T.u.ach?'':` You’re at ${Math.floor(a)} of ${b}.`.replace('at 0 of 1.','not there yet.')}`); } setPref(s=>s.set.theme=v); beep(SND.ok); keep(route); },
  usetheme(v){ setPref(s=>s.set.theme=v); closeModal(); beep(SND.ok); keep(route); toast(`Theme changed to ${THEMES.find(t=>t.id===v).n}.`); },
  bmove(v){ if (v==='off') { const i = bsel, h = host(); bsel = -1; setPieces(h, piecesOf(h).filter((_,j)=>j!==i)); return keep(route); } piece1((l,w) => { if (v==='big') w.s = Math.min(130,Math.round(w.s*1.15)); if (v==='small') w.s = Math.max(6,Math.round(w.s/1.15)); if (v==='left') w.r = (w.r||0)-10; if (v==='right') w.r = (w.r||0)+10; if (v==='flip') w.f = w.f?0:1; if (v==='back') w.b = w.b?0:1; }); keep(route); },
  bcol(v,e){ const k = e.dataset.k; if (k==='wear') piece1((l,w) => w.c = +v); else setBud(b => b[k+'C'] = +v); keep(route); },
  bkind(v,e){ if (locked(+e.dataset.u)) return; setBud(b => b.kind = v); keep(route); }
};

/* ============================================================ medals, missions, mistakes */
/* Medals per Pokémon. Each needs several different skills, each remembered over several days. A medal is never taken away (r.ti). */
const TIERS = ['No medal','Bronze','Silver','Gold','Platinum'], TCOLS = ['#8a8fa8','#b8703a','#9aa6bd','#e0a81c','#5fc4cf'], SSTEPS = 4;
const sbox = id => rec(id).sb || 0, sdue = id => (rec(id).sd||0) <= Date.now(), ybox = id => rec(id).yb || 0, ydue = id => (rec(id).yd||0) <= Date.now();
const TNEED = [null, [3,2,0,0], [5,4,2,0], [6,8,4,2]]; // steps needed in name, type, shadow, shiny
const tierNow = id => { if (!box(id)) return 0; if (mastered(id)) return 4; const v = [box(id),tbox(id),sbox(id),ybox(id)]; for (let t=3;t>0;t--) if (TNEED[t].every((n,i)=>v[i]>=n)) return t; return 0; };
const topTier = id => S.mons[id] ? Math.max(rec(id).ti||0, rec(id).m?4:0, tierNow(id)) : 0;
const medalTag = t => `<span class="mdl" style="--c:${TCOLS[t]}">${TIERS[t]}</span>`;
const MONITEMS = ALLITEMS.filter(x => x.it.p);
const itemsFor = id => { const l = MONITEMS.filter(x => x.it.p[0]===+id && x.k!=='aura').concat(MONITEMS.filter(x => x.it.p[0]===+id && x.it.id==='twin')); if (+id===143) l.push({k:'pose', it:{id:'nap', n:'Napping pose', p:[143,3]}}); return l.sort((a,b)=>a.it.p[1]-b.it.p[1]); };
const itemMons = () => [...new Set(MONITEMS.map(x=>x.it.p[0]))].sort((a,b)=>a-b);
function nextMedal(id) { const t = topTier(id); if (t>=4) return ''; if (t===3) return 'Next: <b>Platinum</b>. Fill every bar below.'; const n = TNEED[t+1], v = [box(id),tbox(id),sbox(id),ybox(id)], left = ['name','type','shadow','shiny'].map((l,i)=>v[i]<n[i]?`${l} ${v[i]}/${n[i]}`:'').filter(Boolean); return `Next: <b>${TIERS[t+1]}</b>. Still to go: ${left.join(', ')}.`; }

/* Miss log: one entry per skill. n = misses ever, l = last miss, r = right answers since, u = last change */
const skillOf = it => it.k==='ball' ? `b:${it.b}` : it.k==='match' ? `m:${it.t}-${it.kind}` : it.k==='duel' ? `d:${it.x}-${it.y}` : (({types:'t:',gen:'g:',shiny:'y:',evo:'e:',nameS:'s:',pickS:'s:'})[it.k]||'n:') + it.id;
function logMiss(it, ok) { const l = S.ms || (S.ms = {}), k = skillOf(it), o = l[k], now = Date.now(); if (!ok) l[k] = {n:((o||{}).n||0)+1, l:now, r:0, u:now}; else if (o && !it.again) { if (o.r===1) { bump('fix'); dayBump('fix'); } l[k] = {...o, r:(o.r||0)+1, u:now}; } }
const trouble = k => { const o = (S.ms||{})[k]; return o ? Math.max(0, o.n - o.r) : 0; }, troubleOf = id => ['n:','s:','t:','y:','g:','e:'].reduce((n,p)=>n+trouble(p+id),0);
/* waits shrink for things you keep missing and stretch for things you've never missed */
const spacing = (k, right, wrong) => { const t = trouble(k); return t ? Math.max(.35, 1 - t*.2) : !wrong && right>=4 ? 1.4 : 1; };
const waitFor = (days, k, right, wrong) => days<=1 ? days : Math.max(1, Math.round(days*spacing(k,right,wrong)));
function mistakes() { const out = []; for (const k in S.ms||{}) { const o = S.ms[k]; if (o.r>=2 || Date.now()-o.l > 7*DAY) continue; const v = k.slice(2); let it;
    if (k[0]==='b') { if (!BALLBY.has(v)) continue; it = {k:'ball', b:v, v:bbox(v)>=2?'type':'pick'}; } else if (k[0]==='m') { const [t,kind] = v.split('-'); it = {k:'match',t,ti:TYPES.indexOf(t),kind}; } else if (k[0]==='d') { const [x,y] = v.split('-'); it = {k:'duel',x:+x,y:+y}; }
    else { const m = BY.get(+v); if (!m) continue; it = k[0]==='e' ? evoItem(m) : item(k[0]==='t'?'types':k[0]==='g'?'gen':k[0]==='y'?'shiny':k[0]==='s'?(sbox(m.i)<2?'pickS':'nameS'):box(m.i)<3?'pick':'name', m); }
    if (it) out.push([o.n-o.r, o.l, it]); } return out.sort((a,b)=>b[0]-a[0]||b[1]-a[1]).map(x=>x[2]); }

/* counters for today, per device, so missions add up across devices */
const dayBump = (k, n=1) => { const d = S.dc || (S.dc = {}), t = dayKey(), x = d[t] || (d[t] = {}), y = x[DEV] || (x[DEV] = {}); y[k] = (y[k]||0)+n; for (const q of Object.keys(d).sort().slice(0,-7)) delete d[q]; };
const dayPeak = (k, v) => { dayBump(k,0); const y = S.dc[dayKey()][DEV]; y[k] = Math.max(y[k]||0, v); };
const dayN = k => Object.values((S.dc||{})[dayKey()]||{}).reduce((n,d)=>k==='combo'||k==='rush'?Math.max(n,d[k]||0):n+(d[k]||0),0);
const MIS = [
  [['train',1,'Finish a training session','home'],['c',25,'Get 25 answers right','practice'],['c',40,'Get 40 answers right','practice'],['train',2,'Finish 2 training sessions','home']],
  [['k_types',8,'Get 8 “What type?” questions right','practice/types'],['shadow',6,'Solve 6 shadows','practice/pickS'],['k_shiny',5,'Spot 5 shinies','practice/shiny'],['mu',8,'Get 8 type matchups right','practice/duel'],['k_evo',6,'Get 6 evolution questions right','practice/evo']],
  [['combo',12,'Get 12 right in a row','practice'],['rush',8,'Score 8 in Shadow Rush','rush'],['k_zoom',3,'Solve 3 close-ups','practice/zoom'],['k_find',10,'Find 10 Pokémon by name','practice/find'],['typed',6,'Type 6 names from memory','practice/name']]
];
const missions = () => { const d = dayKey(); let h = 7; for (const c of d) h = (h*31 + c.charCodeAt(0)) >>> 0; return MIS.map((l,i) => { const m = l[(h >>> (i*5+3)) % l.length], v = Math.min(m[1], dayN(m[0])); return {id:m[0]+m[1], goal:m[1], n:m[2], go:m[3], val:v, done:!!((S.md||{})[d]||{})[m[0]+m[1]]}; }); };
const missionGifts = () => Object.values(S.md||{}).filter(d=>d.all).length;
function checkMissions() { const d = dayKey(); for (const m of missions()) if (!m.done && m.val>=m.goal) { const o = S.md || (S.md = {}); (o[d] = o[d]||{})[m.id] = Date.now(); if (sess) sess.xp += 25; addXp(25); toast(`Mission complete: ${m.n}. +25 XP`); }
  const l = missions(), o = (S.md||{})[d]; if (o && !o.all && l.every(m=>m.done)) { const before = giftItems().length; o.all = Date.now(); const g = giftItems().slice(before); if (sess) sess.gift = [...(sess.gift||[]), ...g]; toast(`All 3 missions done! Bonus gift: ${TNAME.get(g[0])||'a surprise'}.`); } }

/* Streak freeze: you start with one, earn another every 7-day streak, hold up to 2, and one is used automatically for a missed day. */
const frozen = k => !!(S.fz||{})[k] && !dayXp(k), freezes = () => clamp(1 + Object.keys(S.fe||{}).length - Object.keys(S.fz||{}).filter(frozen).length, 0, 2);
const back = n => { const d = new Date(); d.setDate(d.getDate()-n); return dayKey(d); };
function checkFreeze() { if (S.set.freeze===false) return; let gap = 0; while (gap<3 && !dayXp(back(gap+1)) && !frozen(back(gap+1))) gap++; if (!gap || gap>freezes() || !(dayXp(back(gap+1)) || frozen(back(gap+1)))) return;
  for (let i=1;i<=gap;i++) (S.fz || (S.fz = {}))[back(i)] = Date.now(); save(); syncSoon(); toast(`${gap>1?'2 streak freezes':'A streak freeze'} kept your ${streak()}-day streak safe.`); }
function earnFreeze() { const k = dayKey(), n = streak(); if (n && n%7===0 && dayXp(k) && !(S.fe||{})[k] && freezes()<2) { (S.fe || (S.fe = {}))[k] = Date.now(); toast('You earned a streak freeze.'); } }

/* ============================================================ evolution questions */
const canEvo = m => !!(m.e && BY.get(m.e)) || kids(m.i).length>0;
function evoItem(m) { const k = kids(m.i), p = m.e && BY.get(m.e); if (!k.length && !p) return null; const into = k.length && (!p || Math.random()<.6); return {k:'evo', id:m.i, kind:pickArt(m.i), dir:into?'into':'from', ans:into ? k[rnd(k.length)].i : p.i}; }
const family = m => { let r = m; while (r.e && BY.get(r.e)) r = BY.get(r.e); const l = []; (function w(x){ l.push(x.i); kids(x.i).forEach(w); })(r); return l; };
const evoDecoys = it => { const m = BY.get(it.id), a = BY.get(it.ans), fam = family(m), ok = x => !fam.includes(x.i); return shuffle(MONS.filter(x => ok(x) && Math.abs(x.g-a.g)<=1 && (it.dir==='into' ? !!x.e : kids(x.i).length))).map(x=>[x,(x.t.some(t=>a.t.includes(t))?2:0)+Math.random()*2]).sort((p,q)=>q[1]-p[1]).slice(0,3).map(x=>x[0]); };

/* ============================================================ type gauntlets */
const metOf = t => MONS.filter(m => box(m.i) && m.t.includes(TYPES.indexOf(t)+1)), GMIN = 5, gwin = t => (S.gt||{})[t] || {n:0,best:0};
const bossOf = t => metOf(t).sort((a,b)=>b.s.reduce((x,y)=>x+y,0)-a.s.reduce((x,y)=>x+y,0))[0];
function gauntItems(t) {
  const ti = TYPES.indexOf(t), l = shuffle(metOf(t)).sort((a,b)=>troubleOf(b.i)-troubleOf(a.i)).slice(0,25), out = l.map(m => { const b = box(m.i), o = ['types', b>=3?'name':'pick', b>=4?'nameS':'pickS', ...(b>=3?['shiny']:[]), ...(canEvo(m)?['evo']:[])], k = o[rnd(o.length)]; return k==='evo' ? evoItem(m) : item(k,m); });
  for (const k of basics(t)) out.push({k:'match',t,ti,kind:k}); for (let i=0;i<3;i++) { const flip = rnd(2), j = rnd(18); out.push(flip?{k:'duel',x:j,y:ti}:{k:'duel',x:ti,y:j}); }
  let x = 0; while (out.length<12) { const m = l[x++%l.length]; out.push(item(x%2?'types':'pickS',m)); } return shuffle(out);
}
function startGaunt(t) { const l = gauntItems(t), h = l.length>20 ? 4 : 3, need = l.length; for (let i=0;i<h-1;i++) l.push(item(rnd(2)?'types':'pick', metOf(t)[rnd(metOf(t).length)])); start(l, cap(t)+' gauntlet', {gaunt:{t, hp:need, max:need, h, hm:h, size:metOf(t).length, boss:bossOf(t).i}}); }
function gauntDone(win) { const g = sess.gaunt; if (g.over) return; g.over = win ? 'win' : 'lose'; if (!win) return; const o = gwin(g.t), first = !o.n, fresh_ = o.d!==dayKey(), xp = (first?150:fresh_?60:15) + Math.min(100, g.size*2); S.gt = {...S.gt, [g.t]:{n:o.n+1, best:Math.max(o.best,g.size), d:dayKey()}}; sess.xp += xp; addXp(xp); g.xp = xp; g.first = first; }
const GBADGE = {normal:'star',fire:'flame',water:'drop',grass:'leaf',electric:'bolt',fighting:'hit',psychic:'eye',dark:'moon',fairy:'sun',dragon:'crown'};
const GGLYPH = {poison:'..####..|.######.|.#.##.#.|.######.|..####..|.#.##.#.|..#..#..|.#.##.#.',ice:'...##...|.#.##.#.|..####..|########|########|..####..|.#.##.#.|...##...',ground:'........|...##...|..####..|.##..##.|##....##|########|........|########',flying:'#.......|###.....|.####...|..#####.|...#####|..#####.|.####...|###.....',bug:'.#....#.|..#..#..|..####..|.######.|#.####.#|.######.|#.####.#|..####..',rock:'........|..####..|.######.|###.####|##.#####|#####.##|.######.|........',ghost:'..####..|.######.|##.##.##|##.##.##|########|########|########|#.##.##.',steel:'..####..|.##..##.|##....##|#..##..#|#..##..#|##....##|.##..##.|..####..'};
const badgeSrc = {}; function gBadge(t) { const best = gwin(t).best, rim = best>=40?'#5fc4cf':best>=25?'#f4c03a':best>=12?'#c3cbdb':'#c98a52', key = t+rim; if (badgeSrc[key]) return badgeSrc[key]; const c = document.createElement('canvas'); c.width = c.height = 36; const x = c.getContext('2d'), hex = (r,col) => { x.fillStyle = col; for (let y=-r;y<=r;y++) { const w = Math.round(Math.min(r, (r*1.5 - Math.abs(y))*1.05)*.92); x.fillRect(18-w,18+y,w*2,1); } };
  hex(17,'#282c48'); hex(16,rim); hex(13,'#282c48'); hex(12,TCOL[t]); x.fillStyle = '#ffffff55'; x.fillRect(10,9,14,2); (GGLYPH[t]||G8[GBADGE[t]]).split('|').forEach((l,j)=>[...l].forEach((q,i)=>{ if (q==='#') { x.fillStyle = '#00000055'; x.fillRect(11+i*2,11+j*2,2,2); x.fillStyle = '#fff'; x.fillRect(10+i*2,10+j*2,2,2); } })); return badgeSrc[key] = c.toDataURL(); }
function gauntlets() { const wins = TYPES.filter(t=>gwin(t).n).length; return `<h1 class="win">Type gauntlets</h1><section class="win stack"><p>Face a mixed run of every Pokémon you know of one type, plus its matchups. You have 3 or 4 hearts, and each miss costs one. Empty the boss’s HP bar before they run out to win its badge.</p><p class="small">${wins} of 18 badges earned. Come back as you meet more Pokémon of a type: the badge’s rim goes from bronze to silver at 12, gold at 25 and platinum at 40.</p></section>
  <section class="win gnts">${TYPES.map(t=>{ const n = metOf(t).length, w = gwin(t), ok = n>=GMIN; return `<button class="gnt ${w.n?'won':''}" data-a="gaunt" data-v="${t}" ${ok?'':'data-lock="1"'}><img class="px" alt="" src="${gBadge(t)}">${typeTag(t)}<small>${!ok?`Meet ${GMIN-n} more`:w.n?`Won ${w.n}×, best ${w.best}`:`${n} Pokémon`}</small></button>`; }).join('')}</section><button class="btn" data-a="go" data-v="practice">Back to all quizzes</button>`; }

/* ============================================================ Shadow Rush: 60 seconds of silhouettes */
const RUSH = 60; let rush = null;
const rushPool = () => { const met = MONS.filter(m=>box(m.i)); return met.length>=12 ? met : MONS.filter(m=>m.g===1); };
const rushHome = () => { const b = best('rush'), p = rushPool(), met = p.some(m=>box(m.i)); return `<h1 class="win">Shadow Rush</h1><section class="win stack"><h2>High score: ${b||'none yet'}</h2><p>How many shadows can you name in ${RUSH} seconds? Pick from 4 names. A miss costs you 3 seconds, and the clock waits while a picture loads.</p><p class="small">${met?`Drawn from the ${fmt(p.length)} Pokémon you’ve met.`:'Drawn from Gen 1 until you’ve met 12 Pokémon.'} Every right answer earns XP, and misses go to your mistake deck.</p><button class="btn go big full" data-a="rushgo">Start the clock</button></section><button class="btn" data-a="go" data-v="practice">Back to all quizzes</button>`; };
function startRush() {
  const p = rushPool(); sess = {rush:1, items:[1], n:0, ok:0, xp:0, combo:0, missed:new Map(), moves:new Map(), ach:[], levelUp:0, t0:level(), own0:new Set(owned()), p0:pSet(), tiers:new Map(), c0:coinsEarned()}; cur = null;
  rush = {left:RUSH*1000, score:0, on:false, last:0, bag:shuffle(p), pool:p, old:best('rush')}; $('#quiz').hidden = false; app.inert = $('#nav').inert = true; history.pushState({quiz:1},''); rushNext(); requestAnimationFrame(rushTick);
}
const rushDraw = () => rush.bag.length ? rush.bag.pop() : (rush.bag = shuffle(rush.pool)).pop();
function rushNext() {
  if (!rush || !sess) return; const m = rush.next || rushDraw(); rush.next = rushDraw(); const im2 = new Image(); im2.crossOrigin = 'anonymous'; im2.src = art(rush.next.i,'official'); rush.m = m; rush.on = false; rush.lock = false;
  $('#quiz').innerHTML = `<div class="q rush"><div class="qtop"><button data-a="quit" aria-label="Stop">X</button><div class="bar"><i id="rbar" style="width:${rush.left/RUSH/10}%"></i></div><span class="num" id="rsc">${rush.score}</span></div><div class="scene">${img(m.i,'official','mon shadow','Mystery Pokémon')}</div><div class="panel"><div class="grid2">${shuffle([m,...decoys(m)]).map(x=>`<button class="opt" data-a="rushpick" data-v="${x.i}">${x.n}</button>`).join('')}</div></div></div>`;
  const im = $('#quiz .scene .mon'), go_ = () => { if (rush && rush.m===m) { rush.on = true; rush.last = performance.now(); } }; if (im.complete && im.naturalWidth) go_(); else { im.addEventListener('load', go_, {once:true}); const me = rush; setTimeout(() => { if (rush===me && rush.m===m && !rush.on && !im.naturalWidth) rushNext(); }, 6000); }
}
function rushTick(t) { if (!rush) return; if (rush.on && !document.hidden) { rush.left -= Math.min(200, Math.max(0, t-rush.last)); const b = $('#rbar'); if (b) { b.style.width = Math.max(0, rush.left/RUSH/10)+'%'; b.style.background = rush.left<10000 ? '#e8603c' : ''; } if (rush.left<=0) return rushEnd(); } rush.last = t; requestAnimationFrame(rushTick); }
function rushEnd() {
  const r = rush; rush = null; const s = sess, rec_ = r.score>r.old; peak('rush', r.score); dayPeak('rush', r.score); const xp = r.score*6 + s.n + (rec_&&r.score?20:0); if (xp) { s.xp += xp; addXp(xp); } bump('rushes'); checkMissions(); earnFreeze(); const a = checkAch(); save(); sync(); beep(rec_?SND.up:SND.ok);
  const own1 = owned(), gifts = [...own1.filter(i=>!s.own0.has(i)).map(i=>({k:'x', it:{id:i, n:pieceName(i)}}))], miss = [...s.missed.values()];
  $('#quiz').innerHTML = `<div class="q" style="overflow:auto;display:block"><div class="stack"><section class="win stack"><h1>Time’s up!</h1><div class="bigscore">${r.score}</div><p>${rec_&&r.score?`<b>New high score!</b> ${r.old?`Your old best was ${r.old}.`:''}`:`Your best is ${Math.max(r.old,r.score)}.`}</p><div class="row between"><span>${s.ok} right, ${s.n-s.ok} missed</span><span class="num">+${xp} XP</span></div>${coinsEarned()-s.c0>0?`<div class="row between"><span>Coins for your fish tank</span><b class="price"><i class="coin"></i>+${fmt(coinsEarned()-s.c0)}</b></div>`:''}</section>${gifts.length?`<section class="win stack"><h2>New items</h2><div class="gifts">${gifts.slice(0,12).map(q=>rewardTile(q,true)).join('')}</div></section>`:''}${miss.length?`<section class="win stack"><h2>The ones that got away</h2><div class="misses">${miss.map(it=>`<span><img class="mon" alt="" crossorigin="anonymous" src="${art(it.id,'home')}">${BY.get(it.id).n}</span>`).join('')}</div></section>`:''}<button class="btn big full" data-a="rushagain">Play again</button><button class="btn go big full" data-a="quit">Done</button></div></div>`; a.slice(0,2).forEach(x=>toast('Achievement: '+x.n, badge(x.g,x.col)));
}
function rushPick(v, e) { if (!rush || rush.lock || !rush.on) return; rush.lock = true; rush.on = false; const m = rush.m, ok = +v===m.i, it = {k:'pickS', id:m.i, kind:'official'}; sess.n++; bump('q'); dayBump('q'); logMiss(it, ok);
  if (ok) { sess.ok++; rush.score++; sess.combo++; bump('c'); bump('m_pickS'); dayBump('c'); dayBump('shadow'); } else { sess.combo = 0; rush.left -= 3000; sess.missed.set(m.i, it); } peak('combo', sess.combo); dayPeak('combo', sess.combo);
  $$('#quiz .opt').forEach(b => { b.disabled = true; if (+b.dataset.v===m.i) b.classList.add('ok'); else if (b===e) b.classList.add('no'); }); $('#rsc').textContent = rush.score; const im = $('#quiz .scene .mon'); im.classList.remove('shadow'); im.classList.add('reveal'); beep(ok?SND.tap:SND.no); const me = rush; setTimeout(() => { if (rush!==me) return; rush.left<=0 ? rushEnd() : rushNext(); }, ok?420:1000); }

/* ============================================================ the collection of Pokémon-earned items */
const pSet = () => new Set(MONITEMS.filter(x=>unlocked(x.it)).map(ikey));
const monItemCard = id => { const m = BY.get(id), t = topTier(id), l = itemsFor(id), got = l.filter(x=>unlocked(x.it)).length; return `<section class="win stack earn"><div class="row between"><a class="earnh" href="#dex/${id}"><img class="px" alt="" loading="lazy" crossorigin="anonymous" src="${art(id,'pixel')}" data-fb="${art(id,'official')}"><b>${m.n}</b></a>${box(id)?medalTag(t):'<span class="small">Not met yet</span>'}</div><div class="gifts">${l.map(x=>{ const on = unlocked(x.it); return `<span class="eitem ${on?'':'lock'}">${rewardTile(x,on)}${on?'':medalTag(x.it.p[1])}</span>`; }).join('')}</div>${got<l.length?`<p class="small">${nextMedal(id)}</p><button class="btn" data-a="quizme" data-v="${id}">Practice ${m.n}’s line</button>`:''}</section>`; };
function earn() { const l = itemMons(), all = l.flatMap(itemsFor), got = all.filter(x=>unlocked(x.it)).length; return `<section class="win stack"><h1>Pokémon items</h1><p>Each of these is earned by getting to know one Pokémon. ${got} of ${all.length} so far.</p><p class="small">${medalTag(1)} its name and type are starting to stick. ${medalTag(2)} add its shadow. ${medalTag(3)} add its shiny, with name, type and shadow all solid. ${medalTag(4)} everything mastered, matchups included.</p></section>${l.map(monItemCard).join('')}`; }

/* ============================================================ login & sync */
let FB = null, user = null, syncState = 'off', syncing = false, again = false;
function accountHtml() {
  if (syncState==='off') return `<h2>Account</h2><p>Progress is saving on this device only. Login isn’t connected yet: follow “Part 2” in README.md to turn it on, and what you’ve done so far will move into your account.</p>`;
  if (syncState==='broken') return `<h2>Account</h2><p>The login service didn’t load. You can keep playing; progress is saved on this device and will sync next time.</p>`;
  if (syncState==='wait') return `<h2>Account</h2><p>Checking your login…</p>`;
  if (user) return `<h2>Account</h2><p>Logged in as ${esc(user.email||'you')}.</p><p class="small" id="syncmsg">${syncMsg}</p><div class="row"><button class="btn" data-a="syncnow">Sync now</button><button class="btn" data-a="logout">Log out</button></div>`;
  return `<h2>Log in</h2><p class="small">Logging in saves your progress across devices. Anything you’ve done on this device comes with you.</p><form class="stack" id="login"><label class="f"><span>Email</span><input type="email" id="em" required autocomplete="email"></label><label class="f"><span>Password</span><input type="password" id="pw" required minlength="6" autocomplete="current-password"></label><p class="err" id="lerr" role="alert"></p><div class="row"><button class="btn go" type="submit">Log in</button><button class="btn" type="button" data-a="signup">Create account</button></div></form><button class="btn" data-a="google">Log in with Google</button><button class="link" data-a="forgot" style="justify-self:start">Forgot password</button>`;
}
let syncMsg = '';
function drawAccount() { const e = $('#account'); if (e) e.innerHTML = accountHtml(); }
async function initLogin() {
  let txt = ''; try { const r = await fetch('firebase-config.txt',{cache:'no-cache'}); if (r.ok) txt = await r.text(); } catch {}
  if (!txt) txt = store.get('fbcfg') || '';
  const c = {}; for (const k of ['apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId']) { const m = txt.match(new RegExp('["\']?'+k+'["\']?\\s*:\\s*["\'`]([^"\'`]+)')); if (m) c[k] = m[1]; }
  if (!c.apiKey || !c.projectId) return; store.set('fbcfg', txt); syncState = 'wait'; drawAccount();
  try {
    const M = await import('./firebase-sdk.js'), a = M.initializeApp(c);
    const auth = M.initializeAuth(a,{persistence:[M.indexedDBLocalPersistence,M.browserLocalPersistence],popupRedirectResolver:M.browserPopupRedirectResolver}), db = M.getFirestore(a);
    if (window.PKT_TEST) window.PKT_TEST(M, auth, db);
    FB = {M, auth, db}; M.onAuthStateChanged(auth, onUser);
  } catch (e) { console.error(e); syncState = 'broken'; drawAccount(); }
}
function useSlot(n) { if (SLOT===n) return; save(); SLOT = n; store.set('slot', n); S = tidy(loadSave(n) || {}); look(); }
async function onUser(u) { user = u; syncState = 'on'; if (u) { useSlot('u:'+u.uid); syncMsg = 'Syncing…'; } else if (SLOT!=='guest') useSlot('guest'); if (!sess) route(); if (u) { await sync(); if (!sess) { route(); welcome(); } } }
async function sync() {
  if (!user || !FB) return; if (syncing) { again = true; return; } syncing = true; const who = user.uid;
  try {
    const {M,db} = FB, ref = M.doc(db,'trainers',who), snap = await M.getDoc(ref); if (!user || user.uid!==who) return;
    const raw = snap.exists() ? snap.data().data : ''; if (raw) S = merge(S, JSON.parse(raw));
    const g = store.get('save:guest'); if (hasProgress(g)) { g.epoch = S.epoch; if (S.name) g.t = 0; S = merge(S, g); store.del('save:guest'); }
    save(); look(); const out = JSON.stringify(S); if (out!==raw) await M.setDoc(ref,{data:out,updated:Date.now()});
    syncMsg = 'Synced at '+new Date().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})+'.';
  } catch (e) { console.error(e); syncMsg = e.code==='permission-denied' ? 'The database refused the save. Check the rules in README.md, Part 2.' : e.code==='not-found' ? 'The database isn’t created yet. See README.md, Part 2.' : 'Couldn’t reach the server. Progress is safe on this device and will sync later.'; }
  finally { syncing = false; const m = $('#syncmsg'); if (m) m.textContent = syncMsg; if (again) { again = false; sync(); } }
}
const AUTHERR = {'auth/wrong-password':'That email and password don’t match an account.','auth/user-not-found':'That email and password don’t match an account.','auth/invalid-credential':'That email and password don’t match an account.','auth/email-already-in-use':'That email already has an account. Log in instead.','auth/weak-password':'Use at least 6 characters for the password.','auth/invalid-email':'That email address doesn’t look right.','auth/operation-not-allowed':'This login method isn’t turned on in Firebase. See README.md, Part 2.','auth/unauthorized-domain':'Firebase doesn’t recognize this web address yet. Add it under Authorized domains (README.md, Part 2).','auth/popup-blocked':'Your browser blocked the Google window. Allow pop-ups, or use email and password.','auth/network-request-failed':'No connection. Try again when you’re online.','auth/too-many-requests':'Too many tries. Wait a few minutes.','auth/admin-restricted-operation':'New accounts are turned off for this app.'};
async function authDo(fn) { const e = $('#lerr'); if (e) e.textContent = ''; try { await fn(); } catch (x) { if (x.code==='auth/popup-closed-by-user'||x.code==='auth/cancelled-popup-request') return; const l = $('#lerr'); if (l) l.textContent = AUTHERR[x.code] || 'Login failed ('+(x.code||x.message)+').'; } }
const cred = () => { const f = $('#login'); return f.reportValidity() ? [$('#em').value.trim(), $('#pw').value] : null; };

/* ============================================================ new generations */
function addMons(l) { goalMap = null; let n = 0; for (const m of l) if (!BY.has(m.i) && m.i>BUNDLED) { MONS.push(m); BY.set(m.i,m); n++; } MONS.sort((a,b)=>a.i-b.i); return n; }
async function checkNew() {
  const x = store.get('extra'); if (x) { addMons(x.mons); for (const g of x.gens) if (!GENS.some(h=>h[0]===g[0])) GENS.push(g); }
  if (x && x.at===dayKey()) return; const J = async u => { const r = await fetch(u); if (!r.ok) throw r.status; return r.json(); }, idOf = u => +u.match(/\/(\d+)\/?$/)[1];
  try {
    const all = (await J(API+'pokemon-species?limit=5000')).results.map(r=>idOf(r.url)).filter(i=>i>BUNDLED && i<10000), out = [], gens = x?x.gens.slice():[], chains = {};
    const one = async i => { try {
      const s = await J(`${API}pokemon-species/${i}/`), p = await J(`${API}pokemon/${i}/`), en = a => (a.find(y=>y.language.name==='en')||{}), o = p.sprites.other; if (!p.types.length || !(o['official-artwork'].front_default || o.home.front_default)) return;
      const g = idOf(s.generation.url); if (!GENS.some(h=>h[0]===g) && !gens.some(h=>h[0]===g)) { gens.push([g,'Gen '+g]); try { const r = await J(s.generation.url); if (r.main_region) gens.find(h=>h[0]===g)[1] = cap(r.main_region.name); } catch {} }
      const m = {i, n:en(s.names).name||cap(s.name), g, t:p.types.map(t=>idOf(t.type.url)), k:en(s.genera).genus||'', h:p.height, w:p.weight, s:p.stats.map(t=>t.base_stat), a:p.abilities.map(a=>a.ability.name.split('-').map(cap).join(' ')+(a.is_hidden?'*':''))};
      if (s.is_legendary) m.r=1; if (s.is_mythical) m.r=2; if (s.is_baby) m.r=3;
      if (s.evolves_from_species) { m.e = idOf(s.evolves_from_species.url); m.m = 'Evolves'; try { const u = s.evolution_chain.url, c = await (chains[u] = chains[u]||J(u)), f = n => idOf(n.species.url)===i ? n : n.evolves_to.map(f).find(Boolean), d = (f(c.chain).evolution_details||[])[0]; if (d) m.m = d.min_level ? 'Level '+d.min_level : d.item ? 'Use '+d.item.name.split('-').map(cap).join(' ') : d.trigger.name==='trade' ? 'Trade' : d.min_happiness ? 'Level up with high friendship' : 'Level up'; } catch {} }
      out.push(m); } catch {} };
    for (let k=0;k<all.length;k+=6) await Promise.all(all.slice(k,k+6).map(one));
    const keep = new Map([...(x?x.mons:[]),...out].map(m=>[m.i,m])); store.set('extra',{at:dayKey(),mons:[...keep.values()],gens});
    for (const g of gens) if (!GENS.some(h=>h[0]===g[0])) GENS.push(g); const n = addMons(out); if (n) { toast(`${n} new Pokémon just joined the Pokédex.`); if (!sess) route(); }
  } catch {}
}

/* ============================================================ quiz engine */
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/♀/g,'f').replace(/♂/g,'m').replace(/[^a-z0-9]/g,'');
const NAMES = () => MONS.map(m=>[m.i,norm(m.n)]);
function dist(a,b) { const d = Array.from({length:a.length+1},(_,i)=>[i]); for (let j=0;j<=b.length;j++) d[0][j]=j; for (let i=1;i<=a.length;i++) for (let j=1;j<=b.length;j++) { d[i][j] = Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); if (i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1); } return d[a.length][b.length]; }
function judge(text, m) { // 'yes' | 'close' | 'no'
  const g = norm(text), t = norm(m.n); if (g===t) return 'yes';
  if (m.i===29 && /^nidoran(female|girl)?$/.test(g)) return 'yes'; if (m.i===32 && /^nidoran(male|boy)?$/.test(g)) return 'yes';
  if (S.set.spelling==='strict' || g.length<3) return 'no'; const d = dist(g,t), ok = t.length<5?0:t.length<7?1:2; if (d>ok) return 'no';
  for (const [i,n] of NAMES()) if (i!==m.i && Math.abs(n.length-g.length)<=d && dist(g,n)<=d) return 'no'; return 'close';
}
function decoys(m, n=3) { const same = x => x.t.some(t=>m.t.includes(t)), hard = box(m.i)>=2; return shuffle(MONS.filter(x=>x.i!==m.i && Math.abs(x.g-m.g)<=(hard?0:1))).map(x=>[x,(hard&&same(x)?2:0)+(box(x.i)?1:0)+Math.random()*2.5]).sort((a,b)=>b[1]-a[1]).slice(0,n).map(x=>x[0]); }
const MIX = ['pick','pickS','name','nameS','types','types','zoom','find','shiny','evo'];
const item = (k,m) => k==='match' ? matchItem(m) : k==='evo' ? evoItem(m) || item('pick',m) : {k, id:m.i, kind:pickArt(m.i)};
const matchItem = (depth, scope) => { const ks = depth==='all'?['strong','weak','poor','resist']:['strong','weak'], ts = scope==='all' ? TYPES : scope==='work' ? workTypes() : openTypes(), c = []; ts.forEach(t => { const i = TYPES.indexOf(t); ks.forEach(k => KINDS[k].f(i).length && c.push([t,i,k,mbox(t,k)+Math.random()*3-(mdue(t,k)?1:0)])); }); c.sort((a,b)=>a[3]-b[3]); const x = c[rnd(Math.min(5,c.length))]; return {k:'match',t:x[0],ti:x[1],kind:x[2]}; };
const duelItem = scope => { const ts = scope==='all'?TYPES:scope==='work'?workTypes():openTypes(), t = ts[rnd(ts.length)], i = TYPES.indexOf(t), flip = Math.random()<.5, l = TYPES.map((_,j)=>j).filter(j=>(flip?EFF[j][i]:EFF[i][j])!==1), any = rnd(5)===0||!l.length, j = any ? rnd(18) : l[rnd(l.length)]; return flip ? {k:'duel',x:j,y:i} : {k:'duel',x:i,y:j}; };
const workTypes = () => { const s = new Set(working().flatMap(m=>monTypes(m.i))); return s.size ? TYPES.filter(t=>s.has(t)) : openTypes(); };
const thisMatch = ([t,k]) => ({k:'match', t, ti:TYPES.indexOf(t), kind:k});
function quizItems(mode, pool, len) {
  if (mode==='duel') { const l = []; let g = 0; while (l.length<(len||100) && g++<2000) { const d = duelItem(cfg.scope); if (!l.slice(-12).some(q=>q.x===d.x&&q.y===d.y)) l.push(d); } return l; }
  if (mode==='match') { const l = [], ks = cfg.depth==='all'?['strong','weak','poor','resist']:['strong','weak'], ts = cfg.scope==='all'?TYPES:cfg.scope==='work'?workTypes():openTypes(), total = ts.reduce((n,t)=>n+ks.filter(k=>KINDS[k].f(TYPES.indexOf(t)).length).length,0); let seen = new Set(), guard = 0; const taught = new Set();
    while (l.filter(x=>x.k==='match').length<(len||100) && guard++<5000) { const x = matchItem(cfg.depth,cfg.scope), k = x.t+x.kind; if (seen.has(k)) { if (seen.size>=total) seen = new Set(); continue; } seen.add(k); if (cfg.scope!=='all' && !taught.has(x.t) && basics(x.t).some(y=>!mrec(x.t,y))) { taught.add(x.t); l.push({k:'teach',t:x.t}); } l.push(x); } return l; }
  const l = shuffle(mode==='evo' ? pool.filter(canEvo) : pool); const out = []; const want = len || Math.max(l.length,1); for (let i=0;i<Math.min(want, len? Math.max(l.length,Math.min(len,l.length*3)) : l.length);i++) { const m = l[i%l.length]; if (mode==='mixed') { const mx = genOpen()?[...MIX,'gen']:MIX, z = rnd(12), k = z===0?'match':z===1?'duel':mx[rnd(mx.length)]; out.push(k==='match'?matchItem('basic'):k==='duel'?duelItem():item(k,m)); } else out.push(item(mode,m)); } return out; }
const reviewMode = id => { const b = box(id), o = b<=1?['pick','find']:b===2?['pickS','pick','name']:b===3?['name','name','nameS']:b===4?['nameS','name']:['zoom','nameS','name']; return o[rnd(o.length)]; };
/* types waiting for review: ones already started come first, then single-type Pokémon */
const typeDue = () => MONS.filter(m => box(m.i) && tbox(m.i)<TSTEPS && tdue(m.i)).sort((x,y) => (tbox(y.i)>0)-(tbox(x.i)>0) || x.t.length-y.t.length || (rec(x.i).td||0)-(rec(y.i).td||0));
const onHold = () => dueList().length>30 || typeDue().length>40; // no new Pokémon while reviews are piled up
function trainItems(mine) {
  const due = dueList(), fr = mine||onHold() ? [] : newList().slice(0,S.set.fresh), rev = due.slice(0,fr.length?10:16), out = [], rest = [];
  for (let i=0;i<fr.length;i+=3) { const g = fr.slice(i,i+3); g.forEach(m=>out.push(item('intro',m))); shuffle(g).forEach(m=>out.push(item('pick',m))); }
  const weak = l => shuffle(l).sort((x,y)=>stage(x.i)-stage(y.i)||rec(x.i).l-rec(y.i).l), wk = mine ? weak(working()) : [];
  if (mine) for (const m of wk) { if (rev.length>=12) break; if (!rev.includes(m)) rev.push(m); } // nothing due? keep practicing the weakest ones
  fr.forEach(m=>rest.push(item(Math.random()<.5?'pickS':'find',m))); rev.forEach(m=>rest.push(item(reviewMode(m.i),m)));
  const ready = MONS.filter(m=>box(m.i)>=3), by = f => (x,y) => troubleOf(y.i)-troubleOf(x.i) || f(y.i)-f(x.i), seen = new Set(rev.map(m=>m.i)); // shadows, shinies and evolutions join once the name is familiar
  shuffle(ready.filter(m=>sbox(m.i)<SSTEPS && sdue(m.i) && !seen.has(m.i))).sort(by(sbox)).slice(0,fr.length?3:5).forEach(m=>rest.push(item(sbox(m.i)<2?'pickS':'nameS',m))); shuffle(ready.filter(m=>ybox(m.i)<SSTEPS && ydue(m.i))).sort(by(ybox)).slice(0,3).forEach(m=>rest.push(item('shiny',m))); shuffle(ready.filter(canEvo)).slice(0,1).forEach(m=>rest.push(evoItem(m)));
  const has = new Set(rest.map(skillOf)); mistakes().filter(it=>!has.has(skillOf(it))).slice(0,3).forEach(it=>rest.push(it)); // a few of this week's misses, even if they aren't due
  const n = fr.length?6:10, tq = [...typeDue().slice(0,n)]; if (mine) for (const m of shuffle(wk).sort((x,y)=>tbox(x.i)-tbox(y.i))) { if (tq.length>=8) break; if (!tq.includes(m)) tq.push(m); } tq.forEach(m=>rest.push(item('types',m)));
  if (genOpen()) shuffle(MONS.filter(m=>box(m.i) && gbox(m.i)<GSTEPS && gdue(m.i))).sort((x,y)=>gbox(y.i)-gbox(x.i)).slice(0,5).forEach(m=>rest.push(item('gen',m)));
  if (S.types && Object.keys(S.types).length) for (let i=0;i<3;i++) rest.push(duelItem());
  const tail = nextMatch().flatMap(x => mrec(...x) ? [thisMatch(x)] : [{k:'teach',t:x[0]}, thisMatch(x)]);
  return [...out, ...shuffle(rest), ...tail];
}
let sess = null, cur = null;
function start(items, title, opt={}) { if (!items.length) return toast('Nothing to practice there yet.'); sess = {items, title, i:0, n:0, ok:0, xp:0, combo:0, missed:new Map(), moves:new Map(), ach:[], levelUp:0, t0:level(), own0:new Set(owned()), p0:pSet(), tiers:new Map(), c0:coinsEarned(), ...opt}; $('#quiz').hidden = false; app.inert = $('#nav').inert = true; history.pushState({quiz:1},''); ask1(); }
function endQuiz(pop) { const was = sess; sess = cur = rush = null; $('#quiz').hidden = true; $('#quiz').innerHTML = ''; app.inert = $('#nav').inert = false; if (!pop && history.state && history.state.quiz) history.back(); route(); if (was) sync(); }
const preload = it => { if (!it || !it.id) return; if (it.k==='shiny') new Image().src = art(it.id,'shiny'); const i = new Image(); i.crossOrigin='anonymous'; i.src = art(it.id,it.kind); };
const top1 = () => sess.gaunt ? `<div class="qtop boss"><button data-a="quit" aria-label="Stop this gauntlet">X</button><img class="px" alt="" crossorigin="anonymous" src="${art(sess.gaunt.boss,'pixel')}"><div><div class="row between"><span>${cap(sess.gaunt.t)} boss</span><span class="hearts" role="img" aria-label="${sess.gaunt.h} of ${sess.gaunt.hm} hearts left">${Array.from({length:sess.gaunt.hm},(_,i)=>`<i class="${i<sess.gaunt.h?'on':''}"></i>`).join('')}</span></div><div class="bar" role="img" aria-label="Boss HP ${sess.gaunt.hp} of ${sess.gaunt.max}"><i style="width:${sess.gaunt.hp/sess.gaunt.max*100}%;background:${sess.gaunt.hp/sess.gaunt.max<.25?'#e8603c':sess.gaunt.hp/sess.gaunt.max<.55?'var(--mid)':'var(--hp)'}"></i></div></div></div>` : `<div class="qtop"><button data-a="quit" aria-label="Stop this quiz">X</button><div class="bar" role="img" aria-label="Question ${sess.i+1} of ${sess.items.length}"><i style="width:${sess.i/sess.items.length*100}%"></i></div><span class="num">${sess.i+1}/${sess.items.length}</span></div>`;
const frame = (scene, panel) => { $('#quiz').innerHTML = `<div class="q">${top1()}${scene}<div class="panel">${panel}</div></div>`; };
const typeForm = `<form class="ans" id="typed"><input type="text" id="guess" aria-label="Pokémon name" placeholder="Type its name" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn go" type="submit">Enter</button></form><div class="row"><button class="btn" data-a="hint">Hint</button><button class="btn" data-a="dunno">I don’t know</button></div>`;
const grid18 = n => `<div class="types18" id="tg">${TYPES.map(t=>`<button class="tbtn" data-a="tog" data-v="${t}" aria-pressed="false" style="background:${TCOL[t]}">${cap(t)}</button>`).join('')}</div><button class="btn go full" data-a="types" disabled>Pick ${n} ${n===1?'type':'types'}</button>`;
function ask1() {
  if (sess.gaunt && (sess.gaunt.hp<=0 || sess.gaunt.h<=0)) { gauntDone(sess.gaunt.hp<=0); return results(); }
  if (sess.i>=sess.items.length) return results();
  const it = cur = sess.items[sess.i], m = it.id && BY.get(it.id); it.done = false; it.hint = 0; preload(sess.items[sess.i+1]);
  const sc = cls => `<div class="scene">${img(m.i,it.kind,'mon '+cls,'Mystery Pokémon')}</div>`, opts = l => `<div class="grid2">${l.map(x=>`<button class="opt" data-a="opt" data-v="${x.i}">${x.n}</button>`).join('')}</div>`;
  if (it.k==='intro') { const from = m.e && BY.get(m.e); frame(`<div class="scene">${img(m.i,it.kind,'mon',m.n)}</div>`,`<section class="win stack"><div class="row between"><h1>${m.n}</h1><span class="num">${num(m.i)}</span></div><div class="row between">${tags(m.t)}<span>${m.k}</span></div>${from?`<p>Evolves from ${from.n}.</p>`:''}<p class="small" id="ib"></p></section><button class="btn go big full" data-a="met">Nice to meet you</button>`); species(m.i).then(l=>{ const e=$('#ib'); if (e && cur===it && l && l[0]) e.textContent = l[0].t; }); $('[data-a=met]').focus({preventScroll:true}); return; }
  if (it.k==='ballintro') { const B = BALLBY.get(it.b); $('#quiz').innerHTML = `<div class="q">${top1()}<div class="scene"><img class="mon ball" alt="${B.n}" crossorigin="anonymous" src="${ballPic(B.id)}"></div><div class="panel"><section class="win stack"><h1>${B.n}</h1><p>${B.d}</p><p class="small">Ball ${B.i+1} of ${BALLS.length}.</p></section><button class="btn go big full" data-a="ballmet">Got it</button></div></div>`; $('[data-a=ballmet]').focus({preventScroll:true}); return; }
  if (it.k==='ball') { const B = BALLBY.get(it.b), pic = `<div class="scene"><img class="mon ball" alt="A Poké Ball" crossorigin="anonymous" src="${ballPic(B.id)}"></div>`;
    if (it.v==='find') { $('#quiz').innerHTML = `<div class="q">${top1()}<h2 class="win">Which one is the ${B.n}?</h2><div class="grid2">${shuffle([B,...ballDecoys(B.id)]).map((x,i)=>`<button class="opt pic" data-a="ballpick" data-v="${x.id}" aria-label="Ball ${i+1}"><img class="ball" alt="" crossorigin="anonymous" src="${ballPic(x.id)}"></button>`).join('')}</div><div class="panel"></div></div>`; return; }
    if (it.v==='pick') { frame(pic, `<h2 class="win">Which ball is this?</h2><div class="grid2">${shuffle([B,...ballDecoys(B.id)]).map(x=>`<button class="opt" data-a="ballpick" data-v="${x.id}">${x.n}</button>`).join('')}</div>`); return; }
    frame(pic, `<h2 class="win">Which ball is this?</h2><form class="ans" id="btyped"><input type="text" id="guess" aria-label="Ball name" placeholder="Type its name, like Great Ball" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn go" type="submit">Enter</button></form><div class="row"><button class="btn" data-a="ballhint">Hint</button><button class="btn" data-a="dunno">I don’t know</button></div>`); focusIn(); return; }
  if (it.k==='teach') { const i = TYPES.indexOf(it.t), T = cap(it.t), row = (k,l,none) => { const f = KINDS[k].f(i); return `<h3>${l}</h3>${f.length?whyList(it.t,k):`<p>${none}</p>`}`; };
    $('#quiz').innerHTML = `<div class="q">${top1()}<div class="panel"><section class="win stack"><div class="row between"><h1>Meet a type</h1>${typeTag(it.t)}</div>${row('strong',`${T} moves are strong against`,`Nothing. ${T} isn’t super effective against anything.`)}${row('weak',`${T} Pokémon are weak to`,'Nothing.')}<p class="small">Take your time. You’ll see this again over the next few days until it sticks.</p></section><button class="btn go big full" data-a="learnt">Got it</button></div></div>`; $('[data-a=learnt]').focus({preventScroll:true}); return; }
  if (it.k==='shiny') { $('#quiz').innerHTML = `<div class="q shq">${top1()}<div class="scene">${img(m.i,it.kind,'mon',m.n)}</div><h2 class="win">Which one is the real shiny ${m.n}?</h2><div class="grid2" id="shg"><p class="win" style="grid-column:1/-1">Mixing the colors…</p></div><div class="panel"></div></div>`; shinySet(it); return; }
  const shadow = it.k==='nameS'||it.k==='pickS';
  if (it.k==='name'||it.k==='nameS') { frame(sc(shadow?'shadow':''),`<h2 class="win">${shadow?'Who’s hiding in this shadow?':'Who is this?'}</h2>${typeForm}`); focusIn(); }
  else if (it.k==='pick'||it.k==='pickS') frame(sc(shadow?'shadow':''),`<h2 class="win">${shadow?'Who’s hiding in this shadow?':'Who is this?'}</h2>${opts(shuffle([m,...decoys(m)]))}`);
  else if (it.k==='types') frame(sc(''),`<h2 class="win">What type is ${m.n}?<br>Pick <b>${m.t.length===1?'1 type':'2 types'}</b>.</h2>${grid18(m.t.length)}`);
  else if (it.k==='evo') frame(sc(''),`<h2 class="win">${it.dir==='from'?`What does ${m.n} evolve from?`:kids(m.i).length>1?`Which of these can ${m.n} evolve into?`:`What does ${m.n} evolve into?`}</h2><div class="grid2">${shuffle([BY.get(it.ans),...evoDecoys(it)]).map(x=>`<button class="opt" data-a="evopick" data-v="${x.i}">${x.n}</button>`).join('')}</div>`);
  else if (it.k==='gen') { const top = Math.max(m.g, ...MONS.filter(x=>box(x.i)).map(x=>x.g), 3); frame(sc(''),`<h2 class="win">Which generation is ${m.n} from?</h2><div class="grid2 gens">${GENS.filter(g=>hasGen(g[0])&&g[0]<=top).map(([g,n])=>`<button class="opt" data-a="genpick" data-v="${g}">Gen ${g}<small>${n}</small></button>`).join('')}</div>`); }
  else if (it.k==='duel') { const A=TYPES[it.x], D=TYPES[it.y]; $('#quiz').innerHTML = `<div class="q">${top1()}<div class="panel"><section class="win stack duel"><div class="vs"><div>${typeTag(A)}<span>attack</span></div><b>hits</b><div>${typeTag(D)}<span>Pokémon</span></div></div><h2>What happens?</h2></section><div class="grid2">${DUEL.map(([v,l,s])=>`<button class="opt" data-a="duelpick" data-v="${v}">${l}<small>${s}</small></button>`).join('')}</div></div></div>`; }
  else if (it.k==='find') { $('#quiz').innerHTML = `<div class="q">${top1()}<h2 class="win">Which one is ${m.n}?</h2><div class="grid2">${shuffle([m,...decoys(m)]).map((x,i)=>`<button class="opt pic" data-a="opt" data-v="${x.i}" aria-label="Picture ${i+1}">${img(x.i,it.kind)}</button>`).join('')}</div><div class="panel"></div></div>`; }
  else if (it.k==='match') { $('#quiz').innerHTML = `<div class="q">${top1()}<div class="panel"><section class="win stack"><h2>${KINDS[it.kind].q(cap(it.t))}</h2><p>Pick <b>${KINDS[it.kind].f(it.ti).length===1?'1 type':KINDS[it.kind].f(it.ti).length+' types'}</b>.</p></section>${grid18(KINDS[it.kind].f(it.ti).length)}</div></div>`; }
  else if (it.k==='cards') frame(sc(''),`<h2 class="win">Say the name out loud, then flip.</h2><button class="btn go big full" data-a="flip">Flip the card</button>`);
  else if (it.k==='zoom') { frame(`<div class="scene"><canvas class="zoom" width="300" height="300" role="img" aria-label="Close-up of part of a Pokémon"></canvas></div>`,`<h2 class="win">Whose patch is this?</h2>${typeForm}`); zoomIn(it); focusIn(); }
}
const DUEL = [[2,'Super effective','double damage'],[1,'Normal','regular damage'],[.5,'Not very effective','half damage'],[0,'No effect','no damage']];
/* Spot the shiny: the three fakes recolor exactly the parts that really change, so nothing gives them away. */
const loadPic = u => new Promise((r,j)=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>r(i); i.onerror=j; i.src=u; });
const toHsl = (r,g,b) => { r/=255;g/=255;b/=255; const M=Math.max(r,g,b), m=Math.min(r,g,b), l=(M+m)/2, d=M-m; if (!d) return [0,0,l]; const s=d/(1-Math.abs(2*l-1)), h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4; return [h*60,s,l]; };
const toRgb = (h,s,l) => { const c=(1-Math.abs(2*l-1))*s, f=n=>{ const k=(n+h/30)%12, q=s*Math.min(l,1-l); return Math.round(255*(l-q*Math.max(-1,Math.min(k-3,9-k,1)))); }; return [f(0),f(8),f(4)]; };
async function shinySet(it) {
  const home = it.kind==='home', tries = home ? [['other/home/','other/home/shiny/'],['other/official-artwork/','other/official-artwork/shiny/']] : [['other/official-artwork/','other/official-artwork/shiny/'],['other/home/','other/home/shiny/']]; let A, B;
  for (const [p,q] of tries) try { [A,B] = await Promise.all([loadPic(SPR+p+it.id+'.png'),loadPic(SPR+q+it.id+'.png')]); break; } catch {}
  const g = $('#shg'); if (!g || cur!==it) return; if (!A || !B) { g.innerHTML = '<div class="win imgfail" style="grid-column:1/-1">The pictures didn’t load. Check your connection, or skip this one. <button class="btn" data-a="skip">Skip</button></div>'; return; }
  const N = 300, px = im => { const c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',{willReadFrequently:true}); x.imageSmoothingQuality='high'; x.drawImage(im,0,0,N,N); return x.getImageData(0,0,N,N); }, a = px(A), b = px(B), ch = new Uint8Array(N*N); let n=0, solid=0;
  for (let i=0;i<N*N;i++) { const o=i*4; if (b.data[o+3]<40) continue; solid++; if (Math.abs(a.data[o]-b.data[o])+Math.abs(a.data[o+1]-b.data[o+1])+Math.abs(a.data[o+2]-b.data[o+2])>36) { ch[i]=1; n++; } }
  // recolor whole color regions, not loose pixels: find which hues of the shiny are the ones that changed
  const Q=24, all=new Float32Array(Q), chg=new Float32Array(Q), bin = h => Math.floor(h/360*Q)%Q;
  for (let i=0;i<N*N;i++) { const o=i*4; if (b.data[o+3]<40) continue; const [h,s]=toHsl(b.data[o],b.data[o+1],b.data[o+2]); if (s<.14) continue; all[bin(h)]++; if (ch[i]) chg[bin(h)]++; }
  const wt = new Float32Array(Q); let any=0; for (let k=0;k<Q;k++) if (all[k]>solid*.004) { wt[k] = chg[k]/all[k]>.4?1:0; any += wt[k]*all[k]; }
  if (any < solid*.05) { const top=[...all].map((v,k)=>[v,k]).sort((p,q)=>q[0]-p[0])[0][1]; for (const k of [top-1,top,top+1]) wt[(k+Q)%Q]=1; }
  const weight = h => { const p=h/360*Q-.5, k=Math.floor(p), f=p-k; return wt[(k+Q)%Q]*(1-f)+wt[(k+1+Q)%Q]*f; }, sat = any >= solid*.05 || n < solid*.04;
  if (sat) for (let i=0;i<N*N;i++) { const o=i*4; if (b.data[o+3]<40) { ch[i]=0; continue; } const [h,s]=toHsl(b.data[o],b.data[o+1],b.data[o+2]); ch[i] = s>=.14 && weight(h)>.5 ? 1 : 0; }
  const mean = d => { let x=0,y=0,s=0,k=0; for (let i=0;i<N*N;i+=3) if (ch[i]) { const [h,q]=toHsl(d[i*4],d[i*4+1],d[i*4+2]); x+=q*Math.cos(h*Math.PI/180); y+=q*Math.sin(h*Math.PI/180); s+=q; k++; } return {h:(Math.atan2(y,x)*180/Math.PI+360)%360, s:k?s/k:0}; }, ma = mean(a.data), mb = mean(b.data), gap = (p,q) => Math.abs(((p-q)%360+540)%360-180), gray = !sat && mb.s<.18, ms = Math.min(ma.s||.5,.85), used = [...(ma.s>.15?[ma.h]:[]), ...(gray?[]:[mb.h])], hues = [];
  for (let k=0;hues.length<3 && k<400;k++) { const h = Math.random()*360, lim = k<200?50:28; if ([...used,...hues].every(u=>gap(u,h)>lim)) hues.push(h); } while (hues.length<3) hues.push(Math.random()*360);
  const paintOne = (hue, dull) => { const c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d'), d=x.createImageData(N,N); d.data.set(b.data); if (hue!==null) for (let i=0;i<N*N;i++) if (ch[i]) { const o=i*4; let [h,s,l]=toHsl(b.data[o],b.data[o+1],b.data[o+2]); if (gray) { h=hue; s=Math.max(s,.38); } else { h=(h+hue-mb.h+720)%360; s=Math.min(s, .3+ms*.35); if (h>70&&h<200) l*=.9; } if (dull) s*=.12; const q=toRgb(h,Math.min(1,s),l); d.data[o]=q[0]; d.data[o+1]=q[1]; d.data[o+2]=q[2]; } x.putImageData(d,0,0); return c.toDataURL(); };
  const gr = !gray && Math.random()<.3, set = shuffle([[1,paintOne(null)], ...hues.map((h,i)=>[0,paintOne(h, gr&&i===0)])]);
  g.innerHTML = set.map(([ok,u],i)=>`<button class="opt pic" data-a="shiny" data-v="${ok}" aria-label="Color choice ${i+1}"><img class="mon" alt="" draggable="false" src="${u}"></button>`).join('');
}
const focusIn = () => { if (matchMedia('(hover:hover)').matches || sess.typedOnce) $('#guess').focus({preventScroll:true}); };
async function zoomIn(it) {
  const load = u => new Promise((r,j)=>{ const i=new Image(); i.crossOrigin='anonymous'; i.onload=()=>r(i); i.onerror=j; i.src=u; }); let im;
  for (const k of [it.kind,'official','home','pixel']) try { im = await load(art(it.id,k)); break; } catch {}
  const cv = $('#quiz canvas.zoom'); if (!cv || cur!==it) return; if (!im) return cv.insertAdjacentHTML('afterend','<div class="win imgfail">Picture didn’t load. <button class="btn" data-a="skip">Skip</button></div>');
  const N = 160, c = document.createElement('canvas'); c.width=c.height=N; const x = c.getContext('2d',{willReadFrequently:true}); x.drawImage(im,0,0,N,N); const d = x.getImageData(0,0,N,N).data;
  let a=N,b=N,e=0,f=0; for (let i=0;i<N*N;i++) if (d[i*4+3]>128) { const px=i%N,py=i/N|0; a=Math.min(a,px);e=Math.max(e,px);b=Math.min(b,py);f=Math.max(f,py); }
  const z = Math.max(16,Math.round(Math.max(e-a,f-b)*.3)), best = []; // favour patches that are mostly Pokémon and have some detail
  for (let k=0;k<90;k++) { const X = a+rnd(Math.max(1,e-a-z)), Y = b+rnd(Math.max(1,f-b-z)); let n=0,cov=0,s=[0,0,0],q=[0,0,0]; for (let v=Y;v<Y+z;v+=2) for (let u=X;u<X+z;u+=2) { const o=(v*N+u)*4; n++; if (d[o+3]>200) { cov++; for (let h=0;h<3;h++) { s[h]+=d[o+h]; q[h]+=d[o+h]**2; } } } const va = cov? s.reduce((t,v,h)=>t+q[h]/cov-(v/cov)**2,0) : 0; best.push([cov/n>.8 ? va : (cov/n-1)*1e4,X,Y]); }
  best.sort((p,q)=>q[0]-p[0]); const g = best[rnd(8)]; it.z = {im, s:im.width/N, x:g[1]+z/2, y:g[2]+z/2, z}; drawZoom(it);
}
function drawZoom(it, full) { const cv = $('#quiz canvas.zoom'), z = it.z; if (!cv||!z) return; const x = cv.getContext('2d'), w = z.z*z.s; x.clearRect(0,0,300,300); x.imageSmoothingQuality='high'; x.drawImage(z.im, z.x*z.s-w/2, z.y*z.s-w/2, w, w, 0,0,300,300); }
function answer(ok, html='', close) {
  const it = cur; if (!it || it.done) return; it.done = true; const m = it.id && BY.get(it.id), mode = MODES[it.k];
  let mv = null, gain = 0; const st0 = m ? stage(m.i) : 0, ti0 = m ? topTier(m.i) : 0, key_ = skillOf(it); sess.n++; bump('q'); dayBump('q'); logMiss(it, ok); if (sess.gaunt) ok ? sess.gaunt.hp-- : sess.gaunt.h--;
  if (ok) { sess.ok++; sess.combo++; bump('c'); bump('m_'+it.k); dayBump('c'); dayBump('k_'+it.k); if (it.k==='nameS'||it.k==='pickS') dayBump('shadow'); if (it.k==='match'||it.k==='duel') dayBump('mu'); if (mode.hard) dayBump('typed'); gain = Math.round(mode.xp*(it.hint?.5:1)) + Math.min(10,sess.combo-1); if (it.again) gain = Math.ceil(gain/2); } else { sess.combo = 0; gain = 2; } // trying always counts for something
  peak('combo', sess.combo); dayPeak('combo', sess.combo);
  let tstep = null;
  if (it.k==='match') { const o = mrec(it.t,it.kind), b = mbox(it.t,it.kind), due = !o || mdue(it.t,it.kind), [nb,nd] = climb(b,(o||{}).d,due,ok,it.again,TSTEPS,d=>waitFor(d,key_,0,0)); S.types[mkey(it.t,it.kind)] = {...o, s: ok?((o||{}).s||0)+1:0, b:nb, d:nd, l:Date.now(), n:(o||{}).n||dayKey()}; tstep = [b,nb,due]; }
  else if (it.k==='types') { const r = {...rec(it.id)}; if (r.b) { const b = tbox(it.id), due = tdue(it.id), [nb,nd] = climb(b,r.td,due,ok,it.again,TSTEPS,d=>waitFor(d,key_,0,0)); r.t = ok?Math.min(9,(r.t||0)+1):0; r.tb = nb; r.td = nd; putRec(it.id,r); tstep = [b,nb,due]; } }
  else if (it.k==='gen') { const r = {...rec(it.id)}; if (r.b) { const b = gbox(it.id), due = gdue(it.id), [nb,nd] = climb(b,r.gd,due,ok,it.again,GSTEPS); r.gb = nb; r.gd = nd; putRec(it.id,r); tstep = [b,nb,due,GSTEPS]; } }
  else if (it.k==='ball') { const o = brec(it.b), b = bbox(it.b), due = bdue(it.b), top = it.v==='type' && !it.hint ? BSTEPS : Math.max(b,3), [nb,nd] = climb(b,(o||{}).d,due,ok,it.again,top,d=>waitFor(d,key_,0,0)); const n0 = ballsOpen().length; S.balls = {...S.balls, [it.b]: {...o, b:nb, d:nd, l:Date.now()}}; tstep = [b,nb,due,BSTEPS]; const n1 = ballsOpen().length; if (n1 > n0) toast(`New Poké Balls to learn: ${BALLS.slice(n0,n1).map(x=>x.n).join(', ')}!`); }
  else if (it.k==='duel') { /* practice only */ }
  else if (it.k==='evo') { /* practice only */ }
  else if (it.k==='shiny') { const r = rec(it.id); if (r.b) { const b = ybox(it.id), due = ydue(it.id), [nb,nd] = climb(b,r.yd,due,ok,it.again,SSTEPS,d=>waitFor(d,key_,0,0)); putRec(it.id,{...r, sy: ok?Math.min(9,(r.sy||0)+1):0, yb:nb, yd:nd}); tstep = [b,nb,due,SSTEPS]; } }
  else { mv = grade(it.id, ok, mode.hard && !it.hint);
    if (it.k==='nameS'||it.k==='pickS') { const r = {...rec(it.id)}, b = sbox(it.id), due = sdue(it.id), top = it.k==='nameS' && !it.hint ? SSTEPS : Math.max(b,2), [nb,nd] = climb(b,r.sd,due,ok,it.again,top,d=>waitFor(d,key_,0,0)); r.sb = nb; r.sd = nd; putRec(it.id,r); tstep = [b,nb,due,SSTEPS]; } } // choosing from 4 fills half the shadow bar; naming it fills the rest
  const st1 = m ? stage(m.i) : 0; if (m && st1 > (rec(m.i).hs||0)) putRec(m.i,{...rec(m.i), hs:st1}); const cr = crown(); for (const q of [...(m?[m]:[]),...cr]) { const t1 = Math.max(q===m?ti0:0, topTier(q.i)); if (t1 > (rec(q.i).ti||0)) { putRec(q.i,{...rec(q.i), ti:t1}); } if (q===m ? t1>ti0 : true) { sess.tiers.set(q.i,t1); if (t1<4) toast(`${q.n} earned a ${TIERS[t1]} medal!`); const w = itemsFor(q.i).filter(x=>x.it.p[1]<=t1 && x.it.p[1]>(q===m?ti0:3)); if (w.length) toast(`New for your trainer: ${w.map(x=>x.it.n).join(', ')}!`); } } if (cr.length) toast(cr.length>2 ? `${cr.length} Pokémon are mastered!` : `${cr.map(q=>q.n).join(' and ')} mastered!`);
  if (m && st0!==st1) { const o = sess.moves.get(m.i); sess.moves.set(m.i,[o?o[0]:st0,st1]); }
  if (!ok) { const key = it.k==='ball' ? 'ball'+it.b : m ? m.i+(['types','gen','evo','shiny'].includes(it.k)?it.k:'') : it.k==='duel' ? it.x+'>'+it.y : it.t+it.kind; sess.missed.set(key, it); if (it.k!=='cards' && !sess.gaunt && (sess.train || sess.n<60) && (it.again||0)<2) sess.items.push({...it, again:(it.again||0)+1, z:null, k:it.k==='zoom'?'name':it.k}); }
  if (gain) { sess.xp += gain; addXp(gain); } peak('streak', streak()); checkMissions(); earnFreeze();
  const got = checkAch(); save(); beep(sess.levelUp && !sess.lvShown ? SND.up : ok?SND.ok:SND.no); got.slice(0,2).forEach(a=>toast('Achievement: '+a.n, badge(a.g,a.col))); if (got.length>2) toast(`And ${got.length-2} more achievements`); if (sess.levelUp && sess.lvShown!==sess.levelUp) { sess.lvShown = sess.levelUp; toast(`Level up! You’re now level ${sess.levelUp}.`); }
  const im = it.k!=='shiny' && $('#quiz .scene .mon'); if (im) { im.classList.add('reveal'); im.classList.remove('shadow'); if (ok) im.classList.add('hop'); } if (it.k==='zoom') $('#quiz .scene').innerHTML = img(it.id,it.kind,'mon',m.n);
  const st = (tstep ? `<div class="row between"><span>${it.k==='gen'?'Generation memory':it.k==='shiny'?'Shiny memory':it.k==='nameS'||it.k==='pickS'?'Shadow memory':it.k==='types'?'Type memory':it.k==='ball'?'Ball memory':'Matchup memory'}</span>${steps(tstep[1],tstep[3])}</div>${ok && it.again ? '<p class="small">Right this time. It’ll come back tomorrow to see if it stuck.</p>' : ok && !tstep[2] ? '<p class="small">Already counted for now. It moves up again after a break.</p>' : ''}` : '')
    + (m && STAGES[st0]!==STAGES[st1] ? `<p>${st1>st0?'Moved up to':'Back to'} <b>${STAGES[st1]}</b></p>` : m && mv && mv[1]>=5 && st1<6 && mv[1]>mv[0] ? '<p class="small">You know the name. Its type and matchups still need to be mastered too.</p>' : '');
  const p = $('#quiz .panel'); p.innerHTML = `<section class="win stack ${ok?'':'shake'}" style="gap:8px" aria-live="assertive"><div class="row between"><p class="verdict ${ok?'ok':'no'}">${ok?(close?'Close enough!':['Correct!','You got it!','That’s the one!'][rnd(3)]):'Not quite'}</p>${gain?`<span class="num">+${gain} XP</span>`:''}</div>${m?`<div class="row between"><h1>${m.n}</h1><span class="num">${num(m.i)}</span></div>${it.k==='types'?'':`<div class="row between">${tags(m.t)}<span>${m.k}</span></div>`}`:''}${html}${st}</section><button class="btn go big full" data-a="next">Next</button>`;
  if (it.k==='match') p.insertAdjacentHTML('afterbegin',`<h2 class="win">${KINDS[it.kind].q(cap(it.t))}</h2>`); $('[data-a=next]',p).focus({preventScroll:true}); p.scrollTop = 0; if (it.k==='shiny') p.parentNode.scrollTop = 0;
}
const rightTypes = () => cur.k==='types' ? BY.get(cur.id).t.map(t=>TYPES[t-1]) : KINDS[cur.kind].f(cur.ti), need = () => rightTypes().length;
function markTypes(right, picked) { const hit = right.filter(t=>picked.includes(t)), miss = right.filter(t=>!picked.includes(t)), wrong = picked.filter(t=>t!=='none'&&!right.includes(t)), r = (l,a) => a.length?`<div class="weak"><span>${l}</span><div>${a.map(typeTag).join('')}</div></div>`:''; return `<div class="marks">${right.length?'':'<p>The answer was “None of them”.</p>'}${r('You got',hit)}${r('You missed',miss)}${r('Wrong picks',wrong)}</div>`; }
function results() {
  const s = sess, acc = s.n?Math.round(s.ok/s.n*100):0, real = [...s.moves].filter(([,v])=>STAGES[v[0]]!==STAGES[v[1]]), up = real.filter(([,v])=>v[1]>v[0]), c = count(MONS); const bonus = s.n>=5 ? 10 + (s.ok===s.n?15:0) : 0; if (bonus) { s.xp += bonus; addXp(bonus); } bump('sess'); if (s.train && s.n) { bump('train'); dayBump('train'); } checkMissions(); earnFreeze(); checkGift(); if (s.n>=10 && s.ok===s.n) bump('perfect'); checkAch(); save(); sync(); cur = null; const cn = s.c0===undefined ? 0 : coinsEarned() - s.c0; s.c0 = coinsEarned(); const g = s.gaunt, p1 = MONITEMS.filter(q=>unlocked(q.it) && !s.p0.has(ikey(q)) && (q.k!=='aura'||q.it.id==='twin')), x = xpBar(), own1 = owned(), gifts = [...p1, ...own1.filter(i=>!s.own0.has(i)).map(i=>({k:'x', it:{id:i, n:pieceName(i)}})), ...ALLITEMS.filter(q=>!q.it.a && !q.it.p && q.it.u>s.t0 && q.it.u<=x.L), ...s.ach.flatMap(q=>achRewards(q.id).filter(z=>z.k!=='x'))]; s.t0 = x.L; s.own0 = new Set(own1); s.p0 = pSet();
  if (s.ok) beep(SND.up);
  const miss = [...s.missed.values()];
  $('#quiz').innerHTML = `<div class="q" style="overflow:auto;display:block"><div class="stack">${g?`<section class="win stack gend"><img class="px" alt="" src="${gBadge(g.t)}" style="${g.over==='win'?'':'filter:grayscale(1);opacity:.5'}"><div><h1>${g.over==='win'?`You beat the ${cap(g.t)} gauntlet!`:'The boss held on'}</h1><p>${g.over==='win'?`${g.first?`The ${cap(g.t)} badge is yours. Find it in your closet’s Collection. `:''}+${g.xp} XP for the win, with ${g.h} ${g.h===1?'heart':'hearts'} left.`:`It had ${g.hp} of ${g.max} HP left. Your misses are in the mistake deck; go over them and try again.`}</p></div></section>`:''}<section class="win stack"><h1>${g?'How it went':s.train?'Training complete':'Quiz complete'}</h1><div class="statgrid"><div><b>${s.ok}/${s.n}</b><span>right</span></div><div><b>${acc}%</b><span>accuracy</span></div><div><b>+${fmt(s.xp)}</b><span>XP${bonus?` (${bonus} bonus)`:''}</span></div></div><div class="row between"><span>Level ${x.L}</span><span class="small">${fmt(x.left)} XP to go</span></div><div class="bar"><i style="width:${x.pct}%;background:#4b93f0"></i></div>${s.levelUp?`<p><b>You reached level ${s.levelUp}: ${rank(s.levelUp)}.</b></p>`:''}${cn>0?`<div class="row between"><span>Coins for your fish tank</span><b class="price"><i class="coin"></i>+${fmt(cn)}</b></div>`:''}</section>
  ${s.ach.length?`<section class="win"><h2>New achievements</h2>${s.ach.map(a=>`<div class="ach">${badge(a.g,a.col)}<div><b>${a.n}</b><p>${a.d}</p></div></div>`).join('')}</section>`:''}
  ${gifts.length?`<section class="win stack"><h2>${gifts.length===1?'1 new item':gifts.length+' new items'}</h2><p class="small">${s.gift?'Including today’s gift! ':''}Tap one to wear it right now.</p><div class="gifts">${gifts.slice(0,24).map(q=>rewardTile(q,true)).join('')}</div>${gifts.length>24?`<p class="small">And ${gifts.length-24} more, waiting under New.</p>`:''}<div class="grid2"><button class="btn" data-a="leave" data-v="closet">Open closet</button><button class="btn" data-a="leave" data-v="buddy">Dress buddy</button></div></section>`:''}
  ${s.tiers.size?`<section class="win stack"><h2>New medals</h2>${[...s.tiers].map(([id,t])=>`<div class="row between"><span class="picked"><img class="px" style="width:48px;height:48px" alt="" crossorigin="anonymous" src="${art(id,'pixel')}">${BY.get(id).n}</span>${medalTag(t)}</div>`).join('')}</section>`:''}
  ${up.length?`<section class="win stack"><h2>Moving up</h2>${up.map(([id,v])=>`<div class="row between"><span class="picked"><img class="px" style="width:48px;height:48px" alt="" crossorigin="anonymous" src="${art(id,'pixel')}">${BY.get(id).n}</span><b>${STAGES[v[1]]}</b></div>`).join('')}</section>`:''}
  ${miss.length?`<section class="win stack"><h2>To go over again</h2><p>${miss.map(it=>it.k==='ball'?BALLBY.get(it.b).n:it.id?BY.get(it.id).n+(it.k==='types'?' (type)':it.k==='gen'?' (generation)':it.k==='evo'?' (evolution)':it.k==='shiny'?' (shiny)':''):it.k==='duel'?`${cap(TYPES[it.x])} against ${cap(TYPES[it.y])}`:`${cap(it.t)} (${KINDS[it.kind].l.toLowerCase()})`).join(', ')}</p></section>`:''}
  ${miss.length?'<button class="btn big full" data-a="redo">Practice the ones I missed</button>':''}<button class="btn big full" data-a="more" ${s.deck&&!mistakes().length?'hidden':''}>${g?'Fight again':s.train?'Train again':s.deck?'Keep going':'Same quiz again'}</button><button class="btn go big full" data-a="quit">Done</button></div></div>`; $('#quiz [data-a=quit]').focus({preventScroll:true});
}

/* ============================================================ routing & actions */
function route() {
  const h = location.hash.slice(1) || 'home', [a,b,c] = h.split('/'); let html, wide = false;
  if (a==='practice') html = b && MODES[b] ? setup(b) : practice(); else if (a==='chart') html = chart(); else if (a==='trainer') html = trainer(); else if (a==='closet') html = closet(b); else if (a==='buddy') html = b==='pick' ? buddyPick() : buddyScreen(); else if (a==='settings') html = settings(); else if (a==='rush') html = rushHome(); else if (a==='gauntlet') html = gauntlets(); else if (a==='earn') html = earn(); else if (a==='tank') html = TANK.screen();
  else if (a==='dex') { if (b==='gen') dex = {g:+c||1,q:'',stage:'',type:''}; if (b && b!=='gen') html = dexMon(+b); else { html = dexScreen(); wide = true; } } else html = home();
  app.className = a==='tank' ? 'tankmode' : wide?'wide':''; app.innerHTML = html; paint(); if (a==='tank') TANK.mount(); else TANK.stop(); if (a==='dex' && b && b!=='gen') loadBlurb(+b); const tb = $('.tabs [aria-pressed=true]'); if (tb) tb.parentNode.scrollLeft = tb.offsetLeft - tb.parentNode.offsetLeft - 40;
  const tab = ['chart','rush','gauntlet'].includes(a)?'practice':['settings','closet','buddy','earn'].includes(a)?'trainer':['practice','dex','trainer','tank'].includes(a)?a:'home'; const tb_ = TANK.badge();
  $('#nav').innerHTML = [['home','Home'],['practice','Practice'],['dex','Pokédex'],['tank','Tank'],['trainer','Trainer']].map(([k,l])=>`<a href="#${k}" ${k===tab?'aria-current="page"':''}>${icon(k)}${l}${k==='tank'&&tb_?`<em class="nb">${tb_}</em>`:''}</a>`).join('');
  document.title = 'PokéTrainer';
  if (!sess) setTimeout(checkThemes, 700);
}
const scrollAt = {}; let lastHash = location.hash;
const keep = fn => { const y = scrollY, f = document.activeElement && document.activeElement.dataset, k = f && f.a && `[data-a="${f.a}"]${f.k?`[data-k="${f.k}"]`:''}${f.v!==undefined?`[data-v="${f.v}"]`:''}`, sx = ($('.tabs')||{}).scrollLeft||0; fn(); scrollTo(0,y); const e = k && $(k,app); e && e.focus({preventScroll:true}); if ($('.tabs') && sx) $('.tabs').scrollLeft = sx; };
addEventListener('hashchange', () => { const ed = h => /^#closet/.test(h) ? 1 : /^#buddy/.test(h) ? 2 : 0; if (ed(lastHash) && ed(lastHash)!==ed(location.hash) && shown.size) { markSeen(shown); shown.clear(); } if (ed(location.hash)===2 && ed(lastHash)!==2) btab = newItems('bud').length ? 'new' : 'wear'; bsel = -1; route(); scrollTo(0, location.hash==='#dex' && /^#dex\/\d/.test(lastHash) ? scrollAt.dex||0 : 0); lastHash = location.hash; });
addEventListener('popstate', () => { if (sess) endQuiz(true); });
const go = h => { location.hash = h; };
const ACT = {
  go:v=>go(v), close:closeModal, train(){ const l=trainItems(); start(l.length?l:trainItems(true),'Training',{train:true}); }, mine(){ start(trainItems(true),'My Pokémon',{train:true,mine:true}); },
  deck(){ const mk = () => mistakes().slice(0,20); if (!mistakes().length) return toast('Nothing to review. Your misses from the last 7 days show up here.'); start(mk(),'Mistake deck',{again:mk,deck:true}); },
  gaunt(v,e){ if (e.dataset.lock) return toast(`Meet ${GMIN-metOf(v).length} more ${cap(v)} Pokémon in training to open this one.`); startGaunt(v); }, rushgo(){ startRush(); }, rushagain(){ endQuizQuiet(); startRush(); }, rushpick(v,e){ rushPick(v,e); },
  evopick(v,e){ if (cur.done) return; const ok = +v===cur.ans, m = BY.get(cur.id), a = BY.get(cur.ans), w = BY.get(+v), lo = cur.dir==='into'?m:a, hi = cur.dir==='into'?a:m; answer(ok, `${ok?'':`<p>You picked ${w.n}.</p>`}<div class="evoline"><span>${img(lo.i,'official','mon')}${lo.n}</span><b>${esc(hi.m||'Evolves')} ▶</b><span>${img(hi.i,'official','mon')}${hi.n}</span></div>`); },
  iconhow(){ iconHelp(); },
  tk(v){ TANK.act(v); },
  pausenew(){ setPref(s=>{ if (s.set.fresh===0) s.set.fresh = s.set.freshWas||5; else { s.set.freshWas = s.set.fresh; s.set.fresh = 0; } }); toast(S.set.fresh===0?'New Pokémon are paused.':'New Pokémon are back in training.'); keep(route); }, genlock(){ toast(genLock()); }, setup:v=>go('practice/'+v),
  cfg(v,e){ const k=e.dataset.k; if (k==='gens') { v=+v; cfg.gens = cfg.gens.includes(v) ? (cfg.gens.length>1?cfg.gens.filter(x=>x!==v):cfg.gens) : [...cfg.gens,v]; } else cfg[k] = k==='len'?+v:v; store.set('cfg',cfg); keep(route); },
  allgens(){ cfg.gens = cfg.gens.length>=GENS.length?[1]:GENS.map(g=>g[0]); store.set('cfg',cfg); keep(route); },
  begin(){ const mode = location.hash.split('/')[1], mk = () => mode==='ball' ? ballItems(cfg.len) : quizItems(mode,poolFor(cfg),cfg.len); start(mk(),MODES[mode].n,{again:mk}); },
  matchnow(){ const mk=()=>quizItems('match',[],10); start(mk(),'Matchups',{again:mk}); },
  quizme(v){ let r = BY.get(+v); while (r.e && BY.get(r.e)) r = BY.get(r.e); const l=[]; (function w(x){ l.push(x); kids(x.i).forEach(w); })(r); const mk=()=>shuffle(l.flatMap(m=>[item('pickS',m),item('name',m),item('types',m),item('shiny',m),...(canEvo(m)?[evoItem(m)]:[]),...(genOpen()?[item('gen',m)]:[])])).slice(0,15); start(mk(),'Evolution line',{again:mk}); },
  gen(v){ dex.g=+v; dex.q=''; if (location.hash!=='#dex') { history.replaceState(null,'','#dex'); lastHash='#dex'; } keep(route); }, chart(v){ chartT=v; keep(route); },
  kind(v){ dv.kind=v; drawArt(); $$('[data-a=kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v)); },
  form(v,e){ const m=BY.get(dv.id), on=e.getAttribute('aria-pressed')==='true', f=on?[m.i,m.n,m.t]:m.f[+v]; dv.pid=f[0]; $('#mname').textContent=f[1]; $('#mtypes').innerHTML=tags(f[2]); $$('[data-a=form]').forEach(b=>b.setAttribute('aria-pressed',!on&&b===e)); drawArt(f[1]); $('#art').scrollIntoView({block:'center'}); },
  flav(v){ dv.f=(dv.f+ +v+dv.list.length)%dv.list.length; drawBlurb(); $(`[data-a=flav][data-v="${v}"]`).focus(); },
  partner(v){ setPref(s=>s.partner=+v); toast(BY.get(+v).n+' is now your buddy.'); if (location.hash==='#buddy/pick') go('buddy'); else keep(route); },
  pref(v,e){ const k=e.dataset.k; setPref(s=>s.set[k]= v==='true'?true:v==='false'?false:['goal','qg','fresh','start'].includes(k)?+v:v); if (k==='sound') beep(SND.ok); keep(route); },
  askreset(){ ask('Erase all progress?','This clears every Pokémon, level and achievement'+(user?' on all your devices':'')+'. Your trainer’s look stays. A copy is kept in Settings on this device in case you change your mind.','Erase everything','reset'); },
  recopy(v){ const c=copies()[+v]; if (!c) return; const j=tidy(JSON.parse(JSON.stringify(c.s))); j.epoch=S.epoch; keepCopy('Before a restore',S,SLOT); S=merge(S,j); save(); look(); sync(); route(); toast('Progress restored.'); },
  reset(){ keepCopy('Before erasing',S,SLOT); const n=fresh(); n.av=S.av; n.bud=S.bud; n.partner=S.partner; n.epoch=S.epoch+1; n.name=S.name; n.set=S.set; n.t=Date.now(); S=n; save(); sync(); closeModal(); go('home'); route(); toast('Progress erased.'); },
  async export(){ const b=JSON.stringify(S), n=`poketrainer-backup-${dayKey()}.json`; if (matchMedia('(pointer:coarse)').matches && navigator.canShare) { const f=new File([b],n,{type:'application/json'}); if (navigator.canShare({files:[f]})) { try { await navigator.share({files:[f]}); return; } catch (e) { if (e.name==='AbortError') return; } } } const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([b],{type:'application/json'})); a.download=n; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5e3); }, import(){ $('#file').click(); },
  syncnow(){ syncMsg='Syncing…'; drawAccount(); sync(); }, logout(){ const out = () => FB.M.signOut(FB.auth); sync().then(out,out); },
  signup(){ const c=cred(); c && authDo(()=>FB.M.createUserWithEmailAndPassword(FB.auth,...c)); }, google(){ authDo(()=>FB.M.signInWithPopup(FB.auth,new FB.M.GoogleAuthProvider())); },
  forgot(){ const e=$('#em'); if (!e.value) { $('#lerr').textContent='Type your email above first.'; e.focus(); return; } authDo(async()=>{ await FB.M.sendPasswordResetEmail(FB.auth,e.value.trim()); toast('Check your email for a link to set a new password.'); }); },
  begin1(){ const n=$('#n1').value.trim(), g=+$('#g1').value; setPref(s=>{ s.name=n||'Trainer'; s.set.start=g; }); cfg.gens=[g]; store.set('cfg',cfg); closeModal(); if (!S.av) go('closet'); else route(); }, tologin(){ closeModal(); go('settings'); },
  // in a quiz
  quit(){ endQuiz(); }, leave(v){ endQuiz(); setTimeout(()=>go(v),60); }, more(){ const s=sess; if (s.gaunt) { const t=s.gaunt.t; endQuizQuiet(); return startGaunt(t); } s.train ? again1(trainItems(s.mine),{train:true,mine:s.mine}) : again1(s.again(),{again:s.again,deck:s.deck}); },
  redo(){ again1(shuffle([...sess.missed.values()]).map(it=>({...it,again:0,z:null})), {train:sess.train,mine:sess.mine,again:sess.again||(()=>mistakes().slice(0,20)),gaunt:null}); },
  met(){ introduce(cur.id); sess.xp += 5; addXp(5); checkAch(); save(); sess.i++; ask1(); }, next(){ sess.i++; ask1(); }, skip(){ if (!cur.done) { sess.i++; ask1(); } },
  opt(v,e){ if (!cur || cur.done) return; const ok=+v===cur.id, w=BY.get(+v); if (cur.k==='find') { $$('.opt.pic').forEach(b=>{ b.disabled=true; if (+b.dataset.v===cur.id) b.classList.add('ok'); else if (b===e) b.classList.add('no'); }); } answer(ok, ok?'':`<div class="picked"><img alt="" crossorigin="anonymous" src="${art(w.i,cur.kind)}"><p>You picked ${w.n}.</p></div>`); },
  tog(v,e){ if (cur.done) return; const n = need(), on = e.getAttribute('aria-pressed')!=='true', sel = $$('#tg [aria-pressed=true]'); if (on && sel.length>=n) { if (n>1) return toast(`Just ${n} for this one. Tap one to take it off first.`); sel.forEach(b=>b.setAttribute('aria-pressed',false)); } e.setAttribute('aria-pressed',on); const left = n-$$('#tg [aria-pressed=true]').length, b = $('#quiz [data-a=types]'); b.disabled = left>0; b.textContent = left>0 ? (left===n ? `Pick ${n} ${n===1?'type':'types'}` : `Pick ${left} more`) : 'Check answer'; },
  types(){ if (cur.done) return; const p=$$('#tg [aria-pressed=true]').map(b=>b.dataset.v), r=rightTypes(), ok=r.length===p.length&&r.every(t=>p.includes(t)); answer(ok, markTypes(r,p)+(cur.k==='match'&&!ok&&(cur.kind==='strong'||cur.kind==='weak')?`<h3>How to remember the ones you missed</h3>${whyList(cur.t,cur.kind,r.filter(t=>!p.includes(t)))}`:'')); },
  genpick(v){ if (cur.done) return; const m=BY.get(cur.id), l=MONS.filter(x=>x.g===m.g), g=GENS.find(x=>x[0]===m.g); answer(+v===m.g, `<p>${m.n} is from <b>Gen ${m.g}, ${g[1]}</b>. That’s No. ${l[0].i} to ${l[l.length-1].i}.</p>`); },
  duelpick(v){ if (cur.done) return; const A=TYPES[cur.x], D=TYPES[cur.y], e=EFF[cur.x][cur.y], w=why(A,D); answer(+v===e, `<div class="vs"><div>${typeTag(A)}<span>attack</span></div><b>hits</b><div>${typeTag(D)}<span>Pokémon</span></div></div><p><b>${DUEL.find(d=>d[0]===e)[1]}</b>, ${DUEL.find(d=>d[0]===e)[2]}.${w?' '+w:''}</p>`); },
  ballmet(){ S.balls = {...S.balls, [cur.b]: {b:0, d:Date.now(), l:Date.now()}}; sess.xp += 5; addXp(5); save(); sess.i++; ask1(); },
  ballpick(v,e){ if (!cur || cur.done) return; const ok = v===cur.b, w = BALLBY.get(v), B = BALLBY.get(cur.b); $$('.opt').forEach(b=>{ b.disabled=true; if (b.dataset.v===cur.b) b.classList.add('ok'); else if (b===e) b.classList.add('no'); }); answer(ok, ok ? `<p>${B.d}</p>` : `<div class="picked"><img class="ball" alt="" crossorigin="anonymous" src="${ballPic(w.id)}"><p>You picked the ${w.n}. This is the ${B.n}: ${B.d}</p></div>`); },
  ballhint(){ if (!cur || cur.done) return; cur.hint = 1; const B = BALLBY.get(cur.b); toast(`It starts with “${B.n.split(' ')[0].slice(0,2)}”. Half XP for this one.`); $('#guess').focus({preventScroll:true}); },
  learnt(){ sess.xp += 5; addXp(5); save(); sess.i++; ask1(); },
  shiny(v,e){ if (cur.done) return; const ok = v==='1'; $$('.opt.pic').forEach(b=>{ b.disabled=true; if (b.dataset.v==='1') b.classList.add('ok'); else if (b===e) b.classList.add('no'); }); const h=$('.q.shq .scene'); if (h) h.remove(); answer(ok, ok?'':'<p>The green frame is the real shiny.</p>'); },
  hint(v,e){ if (cur.done) return; cur.hint++; const m=BY.get(cur.id); if (cur.k==='zoom' && cur.hint===1 && cur.z) { cur.z.z*=1.9; drawZoom(cur); toast('Zoomed out. Half XP for this one.'); $('#guess').focus({preventScroll:true}); return; }
    const n = cur.k==='zoom'?cur.hint-1:cur.hint, L=[...m.n]; let k=0; const show = L.map((ch)=>{ if (!/[\p{L}\d]/u.test(ch)) return ch===' '?'  ':ch; k++; return k===1 || (n>1 && k%3===0) || (n>2 && k%2===0) ? ch : '_'; }).join(' '); let h=$('.pattern'); if (!h) { $('#typed').insertAdjacentHTML('beforebegin','<p class="win pattern"></p>'); h=$('.pattern'); } h.textContent=show; if (n>=3) e.disabled=true; $('#guess').focus({preventScroll:true}); },
  dunno(){ answer(false); },
  flip(){ const m=BY.get(cur.id); $('#quiz .panel').innerHTML=`<section class="win stack"><div class="row between"><h1>${m.n}</h1><span class="num">${num(m.i)}</span></div><div class="row between">${tags(m.t)}<span>${m.k}</span></div></section><div class="grid2"><button class="btn big" data-a="self" data-v="0">Didn’t know it</button><button class="btn go big" data-a="self" data-v="1">Knew it</button></div>`; $('[data-v="1"]',$('#quiz')).focus({preventScroll:true}); },
  self(v){ const ok=v==='1'; answer(ok); if (sess && cur) ACT.next(); }
};
Object.assign(ACT, CLOSET);
function again1(items,opt) { Object.assign(sess,{items,i:0,n:0,ok:0,xp:0,combo:0,missed:new Map(),moves:new Map(),tiers:new Map(),ach:[],levelUp:0,lvShown:0,gift:null,train:false},opt); if (items.length) ask1(); else endQuiz(); }
/* close one round and open another without stacking up browser history */
function endQuizQuiet() { sess = cur = rush = null; if (history.state && history.state.quiz) history.replaceState(null,''); }
function drawArt(n) { $('#art').innerHTML = img(dv.pid,dv.kind,'mon'+(dv.kind==='pixel'?' px':''),n||BY.get(dv.id).n); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { ACT[b.dataset.a](b.dataset.v, b); } if (e.target.closest('a.cell')) scrollAt.dex = scrollY; });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id==='login') { const c=cred(); c && authDo(()=>FB.M.signInWithEmailAndPassword(FB.auth,...c)); }
  if (e.target.id==='btyped') { const g = $('#guess').value; if (!norm(g)) return $('#guess').focus(); const B = BALLBY.get(cur.b), t = norm(B.n), x = norm(g), ok = x===t || x+'ball'===t, close = !ok && x.length>2 && (t.startsWith(x) || lev(x,t)<=2); const w = !ok && BALLS.find(b => norm(b.n)===x || norm(b.n)===x+'ball'); answer(ok || close, ok ? `<p>${B.d}</p>` : close ? `<p>Close enough: it’s the ${B.n}. ${B.d}</p>` : w ? `<div class="picked"><img class="ball" alt="" crossorigin="anonymous" src="${ballPic(w.id)}"><p>The ${w.n} looks like this. This one is the ${B.n}.</p></div>` : `<p>It’s the ${B.n}. ${B.d}</p>`, close); return; }
  if (e.target.id==='typed') { const g=$('#guess').value; if (!norm(g)) return $('#guess').focus(); sess.typedOnce=true; const m=BY.get(cur.id), r=judge(g,m); let x=''; if (r==='no') { const w=MONS.find(q=>norm(q.n)===norm(g)); x = w?`<div class="picked"><img alt="" crossorigin="anonymous" src="${art(w.i,cur.kind)}"><p>${w.n} looks like this.</p></div>`:`<p>You typed “${esc(g)}”.</p>`; } answer(r!=='no', x, r==='close'); } if (e.target.id==='first') ACT.begin1(); });
document.addEventListener('input', e => { if (e.target.id==='bq') { bq=e.target.value; $('#bcells').innerHTML=pickCells(); } if (e.target.id==='dexq') { dex.q=e.target.value; $('#cells').innerHTML=dexCells(); } });
document.addEventListener('change', async e => { const t=e.target; if (t.id==='dexs') { dex.stage=t.value; $('#cells').innerHTML=dexCells(); } if (t.id==='dext') { dex.type=t.value; $('#cells').innerHTML=dexCells(); } if (t.id==='bnick') { setBud(b=>{ const n=t.value.trim(); if (n) b.nick[S.partner]=n; else delete b.nick[S.partner]; }); keep(route); } if (t.id==='tname') setPref(s=>s.name=t.value.trim()||'Trainer');
  if (t.id==='file' && t.files[0]) { try { const j=JSON.parse(await t.files[0].text()); if (!j || !j.mons || !j.set) throw 0; j.epoch=S.epoch; keepCopy('Before loading a backup',S,SLOT); S=merge(S,j); save(); look(); sync(); route(); toast('Backup loaded.'); } catch { toast('That file isn’t a PokéTrainer backup.'); } } });
document.addEventListener('keydown', e => { if (e.key==='Escape' && !$('#modal').hidden && $('#modal [data-a=close]')) closeModal(); if (sess && cur && !cur.done && /^[1-4]$/.test(e.key) && e.target.tagName!=='INPUT') { const o=$$('#quiz .opt')[e.key-1]; o && o.click(); } });
const vv = window.visualViewport, fit = () => { const r=document.documentElement.style; r.setProperty('--vvh',vv.height+'px'); r.setProperty('--vvt',vv.offsetTop+'px'); }; if (vv) { vv.addEventListener('resize',fit); vv.addEventListener('scroll',fit); fit(); }
let openDay = dayKey(); document.addEventListener('visibilitychange', () => { if (!document.hidden && openDay!==dayKey()) { openDay = dayKey(); checkFreeze(); if (!sess) route(); } if (user) sync(); });
function welcome() { if (S.name || sess) { if (!$('#modal').hidden && $('#first')) { closeModal(); } return; } if (!$('#modal').hidden) return;
  modal(`<form class="stack" id="first"><h2>Hello there, trainer!</h2><p>There are ${fmt(MONS.length)} Pokémon to learn. You’ll meet a few at a time, and each one comes back for review until you’ve mastered it. First, you’ll create your trainer.</p><label class="f"><span>What’s your name?</span><input type="text" id="n1" maxlength="14" autocomplete="off"></label><label class="f"><span>Where do you want to start?</span><select id="g1">${GENS.filter(g=>hasGen(g[0])).map(([g,r])=>`<option value="${g}">${r} (Gen ${g})</option>`).join('')}</select></label><button class="btn go big" type="submit">Let’s go</button></form>${syncState!=='off'&&!user?'<button class="link" data-a="tologin">I already have an account</button>':''}`); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(()=>{});
if (location.hash==='#buddy' && newItems('bud').length) btab = 'new';
checkFreeze(); look(); if (history.state && history.state.quiz) history.replaceState(null,''); route(); setTimeout(checkThemes, 1400);
initLogin().finally(() => { if (syncState!=='wait') welcome(); else setTimeout(welcome, 1500); }); checkNew();
if ('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
