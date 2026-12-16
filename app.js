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
  zoom:  {n:'Close-up', d:'See one zoomed-in patch, type the name.', xp:30, hard:1},
  find:  {n:'Find the Pokémon', d:'Read the name, tap the right picture out of 4.', xp:10},
  cards: {n:'Flashcards', d:'Flip the card and grade yourself. No pressure.', xp:5},
  mixed: {n:'Surprise mix', d:'A shuffle of every quiz above.', xp:0}
};
const KINDS = {
  strong:{q:t=>`Which types are ${t} moves super effective against?`, f:t=>TYPES.filter((_,d)=>EFF[t][d]===2), l:'Strong against', none:'None of them'},
  weak:  {q:t=>`Which types are ${t} Pokémon weak to?`, f:t=>TYPES.filter((_,a)=>EFF[a][t]===2), l:'Weak to'},
  poor:  {q:t=>`Which types resist ${t} moves, or ignore them completely?`, f:t=>TYPES.filter((_,d)=>EFF[t][d]<1), l:'Poor against'},
  resist:{q:t=>`Which types do ${t} Pokémon resist, or ignore completely?`, f:t=>TYPES.filter((_,a)=>EFF[a][t]<1), l:'Resists'}
};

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
const DEFAULT = {art:'official', spelling:'kind', sound:true, night:'auto', cart:'berry', goal:150, fresh:5, start:1};
const fresh = () => ({v:1, epoch:0, name:'', partner:0, set:{...DEFAULT}, t:0, mons:{}, types:{}, dev:{}, days:{}, ach:{}});
const tidy = s => { const f = fresh(); s = {...f, ...s}; s.set = {...f.set, ...s.set}; return s; };
let SLOT = store.get('slot') || 'guest', S = tidy(store.get('save:'+SLOT) || {});
const hasProgress = s => s && Object.keys(s.mons||{}).length + Object.keys(s.dev||{}).length > 0;
/* Two devices can each earn progress offline; merging never loses either side's work. */
function merge(a, b) {
  a = tidy(a); b = tidy(b);
  if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
  const o = fresh(), n = a.t >= b.t ? a : b; Object.assign(o, {epoch:a.epoch, name:n.name||a.name||b.name, partner:n.partner, set:n.set, t:n.t});
  for (const k of ['mons','types']) { o[k] = {...a[k]}; for (const i in b[k]) if (!o[k][i] || b[k][i].l > o[k][i].l) o[k][i] = b[k][i]; }
  for (const k of ['dev','days']) for (const s of [a,b]) for (const i in s[k]) { const r = o[k][i] = {...o[k][i]}; for (const j in s[k][i]) r[j] = Math.max(r[j]||0, s[k][i][j]); }
  o.ach = {...a.ach}; for (const i in b.ach) o.ach[i] = Math.min(o.ach[i]||Infinity, b.ach[i]);
  return o;
}
let saveWarned = false;
function save() { if (!store.set('save:'+SLOT, S) && !saveWarned) { saveWarned = true; toast('This browser is blocking storage, so progress can’t be saved here.'); } }
function setPref(fn) { fn(S); S.t = Date.now(); save(); look(); sync(); }
const tot = k => Object.values(S.dev).reduce((n,d) => n + (d[k]||0), 0), best = k => Math.max(0, ...Object.values(S.dev).map(d => d[k]||0));
const bump = (k,n=1) => { const d = S.dev[DEV] = S.dev[DEV] || {}; d[k] = (d[k]||0) + n; };
const peak = (k,v) => { const d = S.dev[DEV] = S.dev[DEV] || {}; d[k] = Math.max(d[k]||0, v); };
const xpFor = L => 30*(L-1)*L;
const levelOf = xp => { let L = 1; while (L<100 && xp >= xpFor(L+1)) L++; return L; };
const level = () => levelOf(tot('xp'));
const RANKS = [[1,'New trainer'],[5,'Route walker'],[10,'Tall grass regular'],[20,'Gym challenger'],[35,'Badge collector'],[50,'Gym leader'],[65,'Elite trainer'],[80,'Champion'],[100,'Pokédex master']];
const rank = L => RANKS.filter(r => r[0] <= L).pop()[1];
const dayXp = k => Object.values(S.days[k]||{}).reduce((a,b)=>a+b,0);
function streak() { let n = 0; const d = new Date(); if (!dayXp(dayKey(d))) d.setDate(d.getDate()-1); while (dayXp(dayKey(d))) { n++; d.setDate(d.getDate()-1); } return n; }
const rec = id => S.mons[id] || {b:0,d:0,l:0,c:0,w:0,t:0,i:0}, box = id => S.mons[id] ? S.mons[id].b : 0;
const isDue = id => box(id) > 0 && rec(id).d <= Date.now();
const dueList = () => MONS.filter(m => isDue(m.i)).sort((a,b) => rec(a.i).d - rec(b.i).d);
const newList = () => { const st = S.set.start, rot = g => (g - st + 100) % 100; return MONS.filter(m => !box(m.i)).sort((a,b) => rot(a.g)-rot(b.g) || a.i-b.i); };
function count(list) { const c = {all:list.length,met:0,learn:0,known:0,master:0}; for (const m of list) { const b = box(m.i); if (b) c.met++; if (b>=6) c.master++; else if (b===5) c.known++; else if (b) c.learn++; } return c; }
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
  else if (r.d <= now) { if (r.b < 3 || hard) r.b = Math.min(6, r.b+1); r.d = plusDays(r.b===from && r.b<6 ? 1 : WAIT[r.b]); }
  putRec(id, r); return [from, r.b];
}
function addXp(n) { const before = level(); bump('xp', n); const k = dayKey(); (S.days[k] = S.days[k]||{})[DEV] = (S.days[k][DEV]||0) + n; const L = level(); if (L > before && sess) sess.levelUp = L; return L > before; }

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
  const st = Math.max(best('streak'), streak()); [[3,'Warming up'],[7,'One full week'],[14,'Two weeks strong'],[30,'Monthly habit'],[100,'Hundred-day trek'],[365,'All year round']].forEach(([n,t])=>add('st'+n,t,`Practice ${n} days in a row`,'flame','#d1541c',n,st));
  const lv = level(); [[5,'Level 5'],[10,'Level 10'],[25,'Level 25'],[50,'Level 50'],[75,'Level 75'],[100,'Level 100']].forEach(([n,t])=>add('lv'+n,t,`Reach trainer level ${n}`,'bolt','#8a6a00',n,lv));
  const cb = best('combo'); [[10,'Ten in a row'],[25,'On fire'],[50,'Unstoppable']].forEach(([n,t])=>add('cb'+n,t,`Answer ${n} in a row correctly`,'hit','#a8322c',n,cb));
  add('perf1','Flawless','Finish a 10+ question quiz with no mistakes','star','#7a4cc0',1,tot('perfect')); add('perf10','Flawless ×10','Finish 10 perfect quizzes','star','#7a4cc0',10,tot('perfect'));
  add('sh50','Shadow reader','Name 50 Pokémon from silhouette','moon','#40456e',50,tot('m_nameS')+tot('m_pickS')); add('sh500','Shadow master','Name 500 Pokémon from silhouette','moon','#40456e',500,tot('m_nameS')+tot('m_pickS'));
  add('zm25','Eye for detail','Solve 25 close-ups','eye','#0f7f86',25,tot('m_zoom')); add('zm250','Microscope','Solve 250 close-ups','eye','#0f7f86',250,tot('m_zoom'));
  add('ty100','Type reader','Get 100 “What type?” questions right','leaf','#458c33',100,tot('m_types'));
  add('mt36','Matchup expert','Get every type’s strengths and weaknesses right 3 times running','sun','#c46a12',36,TYPES.reduce((n,t)=>n+['strong','weak'].filter(k=>(S.types[t+'-'+k]||{}).s>=3).length,0));
  add('q1000','Thousand answers','Answer 1,000 questions','drop','#3566c4',1000,tot('q')); add('q10000','Ten thousand answers','Answer 10,000 questions','drop','#3566c4',10000,tot('q'));
  return L;
}
function checkAch() { const got = achievements().filter(a => a.val >= a.goal && !S.ach[a.id]); for (const a of got) { S.ach[a.id] = Date.now(); if (sess) sess.ach.push(a); } return got; }

/* ============================================================ look & sound */
const NAVI = {home:'.....##.....|....####....|...######...|..########..|.##########.|############|.##########.|.###....###.|.###....###.|.###....###.|.###....###.|............',practice:'............|..########..|.##########.|##.#####..##|#...####..##|##.###..####|######..####|.##########.|.###....###.|.##......##.|............|............',dex:'............|#####..#####|######.#####|#....#.#...#|######.#####|#....#.#...#|######.#####|#....#.#...#|######.#####|######.#####|.....##.....|............',trainer:'....####....|...######...|...######...|...######...|....####....|............|..########..|.##########.|.##########.|.##########.|.##########.|............'};
const icon = g => `<svg viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${NAVI[g].split('|').map((l,y)=>[...l].map((c,x)=>c==='#'?`<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`:'').join('')).join('')}</svg>`;
const CARTS = {berry:'#c9306c',red:'#c62828',blue:'#2459c4',teal:'#0b7a80',grape:'#6b3fb5',kiwi:'#3f7d16'};
function look() {
  const r = document.documentElement, night = S.set.night==='on' || (S.set.night==='auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  r.dataset.cart = S.set.cart; r.toggleAttribute('data-night', night);
  if (look.last === night) return; look.last = night;
  let seed = 7; const R = () => (seed = (seed*16807)%2147483647)/2147483647;
  const c = document.createElement('canvas'), x = c.getContext('2d'), B = (col,a,b,w,h) => { x.fillStyle = col; x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h)); };
  const P = night ? {sky:['#39407a','#4a5594','#6170ae','#8291c6'],cloud:'#7280b8',far:'#3f6a78',mid:'#35705c',g:['#4a9468','#418559','#57a374'],edge:'#2d5f48',plat:'#7fc08c',pe:'#5aa06c',fl:'#d8dcff'}
                  : {sky:['#8fd3f4','#a9dff7','#c4eafa','#def5fd'],cloud:'#ffffff',far:'#8ccbb0',mid:'#6fbb74',g:['#8fd46a','#7fc95c','#a2e07c'],edge:'#4f9c4a',plat:'#c8ee9a',pe:'#68b552',fl:'#ffffff'};
  // battle scene, drawn at handheld resolution
  c.width = 180; c.height = 130; P.sky.forEach((k,i)=>B(k,0,i*20,180,50));
  const cloud = (a,b,s) => { B(P.cloud,a,b,22*s,4*s); B(P.cloud,a+4*s,b-3*s,12*s,3*s); B(P.cloud,a+14*s,b-2*s,5*s,2*s); }; cloud(14,20,1); cloud(122,12,1); cloud(84,34,.8);
  if (night) { B('#fdf6c8',146,24,12,12); B('#fdf6c8',148,22,8,16); B('#fdf6c8',144,26,16,8); for (let i=0;i<26;i++) B('#fff',R()*180,R()*46,1,1); }
  for (let i=0;i<180;i++) { B(P.far,i,66-Math.round(9*Math.sin(i/21)+5*Math.sin(i/8.5)),1,40); B(P.mid,i,74-Math.round(5*Math.sin(i/13+2)+2*Math.sin(i/4)),1,30); }
  B(P.edge,0,80,180,2); B(P.g[0],0,82,180,48); for (let i=0;i<6;i++) B(P.g[1],0,86+i*8,180,3);
  for (let i=0;i<46;i++) { const a=R()*178,b=85+R()*42; B(P.edge,a,b,1,3); B(P.edge,a+2,b+1,1,2); B(P.g[2],a+1,b+1,1,2); }
  for (let i=0;i<9;i++) { const a=R()*176,b=88+R()*36; B(P.fl,a,b,3,1); B(P.fl,a+1,b-1,1,3); B('#f0b429',a+1,b,1,1); }
  const ell = (col,cx,cy,rx,ry) => { for (let y=-ry;y<=ry;y++) { const w = Math.round(rx*Math.sqrt(1-(y/ry)**2)); B(col,cx-w,cy+y,w*2,1); } }; ell(P.pe,90,117,66,9); ell(P.plat,90,115,64,8);
  r.style.setProperty('--scene', `url(${c.toDataURL()})`);
  // route tile behind the windows
  c.width = c.height = 16; B(night?'#2f5a4a':'#7cc766',0,0,16,16); const e = night?'#274d40':'#68b552', h = night?'#3a6a57':'#92d878';
  for (const [a,b] of [[2,3],[10,11]]) { B(e,a,b,1,3); B(e,a+2,b-1,1,4); B(e,a+4,b,1,3); B(h,a+1,b+1,1,2); B(h,a+3,b+1,1,2); }
  r.style.setProperty('--tile', `url(${c.toDataURL()})`);
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', look);
let AC; function beep(notes) { if (!S.set.sound) return; try { AC = AC || new (window.AudioContext||window.webkitAudioContext)(); if (AC.state==='suspended') AC.resume(); let t = AC.currentTime; for (const [f,d] of notes) { const o = AC.createOscillator(), g = AC.createGain(); o.type='square'; o.frequency.value=f; g.gain.setValueAtTime(.04,t); g.gain.setValueAtTime(0,t+d*.9); o.connect(g).connect(AC.destination); o.start(t); o.stop(t+d); t += d; } } catch {} }
const SND = {ok:[[660,.07],[880,.11]],no:[[220,.12],[165,.18]],up:[[523,.08],[659,.08],[784,.08],[1047,.2]],tap:[[520,.03]]};
function toast(t, svg='') { const e = document.createElement('div'); e.className='toast'; e.innerHTML = svg + `<span>${esc(t)}</span>`; $('#toasts').append(e); setTimeout(()=>e.remove(), 4200); }
let modalBack; function modal(html) { modalBack = document.activeElement; const m = $('#modal'); m.innerHTML = `<div class="win stack" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const f = $('input,button',m); f && f.focus(); }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML=''; modalBack && modalBack.isConnected && modalBack.focus(); }
const ask = (title, text, yes, act) => modal(`<h2>${title}</h2><p>${text}</p><div class="row"><button class="btn go" data-a="${act}">${yes}</button><button class="btn" data-a="close">Cancel</button></div>`);

/* ============================================================ screens */
const app = $('#app');
const barFor = c => { const p = n => n/c.all*100; return `<span class="bar" role="img" aria-label="${c.master} mastered, ${c.known} known well, ${c.learn} learning, of ${c.all}"><i class="m" style="width:${p(c.master)}%"></i><i class="k" style="width:${p(c.known)}%"></i><i class="l" style="width:${p(c.learn)}%"></i></span>`; };
const LEGEND = `<div class="legend"><span style="--c:var(--mid)">Mastered</span><span style="--c:var(--hp)">Known well</span><span style="--c:#6fa8f5">Learning</span></div>`;
function xpBar() { const x = tot('xp'), L = level(), a = xpFor(L), b = xpFor(L+1); return {L, pct: L>=100?100:(x-a)/(b-a)*100, left: L>=100?0:b-x}; }
function home() {
  const x = xpBar(), c = count(MONS), due = dueList().length, fr = due > 30 ? 0 : Math.min(S.set.fresh, c.all-c.met), today = dayXp(dayKey()), st = streak();
  const say = !c.met ? `You don’t know any Pokémon yet. Your first ${fr} are waiting in the tall grass.`
    : due && fr ? `${due} Pokémon ${due>1?'are':'is'} ready for review, and ${fr} new ones are waiting.`
    : due ? `${due} Pokémon are ready for review. New ones will show up once you catch up.`
    : fr ? `You’re all caught up on reviews. Want to meet ${fr} new Pokémon?` : `You’ve met every single one. Next reviews unlock as days pass.`;
  const pid = S.partner || 0;
  return `<section class="scene home-scene">${pid ? img(pid, S.set.art==='home'?'home':'official', 'mon', 'Your partner, '+(BY.get(pid)||{}).n) : ''}
    <div class="win hud"><div class="row between"><b>${esc(S.name||'Trainer')}</b><span class="num">Lv${x.L}</span></div><div class="bar"><i style="width:${x.pct}%;background:#4b93f0"></i></div><span class="small">${x.L>=100?'Top level':fmt(x.left)+' XP to next level'}</span></div></section>
  <section class="win stack dialog"><p>${say}</p><button class="btn go big full" data-a="train">${c.met?'Continue training':'Start training'}</button>
    ${!pid && c.met ? '<p class="small">Tip: open any Pokémon in the Pokédex to make it your partner up here.</p>' : ''}</section>
  <section class="win stack"><div class="row between"><h2>Today</h2><span>${st ? st+'-day streak' : 'No streak yet'}</span></div><div class="bar"><i style="width:${clamp(today/S.set.goal*100,0,100)}%"></i></div><p class="small">${today>=S.set.goal ? `Daily goal reached: ${fmt(today)} XP` : `${fmt(today)} of ${S.set.goal} XP`}</p></section>
  <section class="win stack"><div class="row between"><h2>Your Pokédex</h2><span>${fmt(c.met)} of ${fmt(c.all)} met</span></div><div>${GENS.map(([g,r])=>{ const k = count(MONS.filter(m=>m.g===g)); return k.all ? `<button class="region" data-a="go" data-v="dex/gen/${g}"><b>${r}</b>${barFor(k)}<span>${k.met}/${k.all}</span></button>` : ''; }).join('')}</div>${LEGEND}</section>`;
}
function practice() { return `<h1 class="win">Practice</h1><section class="win menu">${Object.entries(MODES).map(([k,m])=>`<button data-a="setup" data-v="${k}"><b>${m.n}</b><small>${m.d}</small></button>`).join('')}</section>
  <section class="win menu"><button data-a="go" data-v="chart"><b>Type chart</b><small>Look up what each type is strong and weak against.</small></button></section>`; }

let cfg = {gens:[1], pool:'all', len:10, depth:'basic', ...(store.get('cfg')||{})};
function poolFor(c) { let l = MONS.filter(m => c.gens.includes(m.g)); if (c.pool==='met') l = l.filter(m=>box(m.i)); if (c.pool==='weak') l = l.filter(m=>box(m.i) && (box(m.i)<3 || isDue(m.i))); if (c.pool==='new') l = l.filter(m=>!box(m.i)); if (c.pool==='master') l = l.filter(m=>box(m.i)>=5); return l; }
function setup(mode) {
  const m = MODES[mode], chips = (key, opts, multi) => `<div class="chips" role="group">${opts.map(([v,l]) => { const on = multi ? cfg[key].includes(v) : cfg[key]===v; return `<button class="chip" data-a="cfg" data-k="${key}" data-v="${v}" aria-pressed="${on}">${l}</button>`; }).join('')}</div>`;
  const isM = mode==='match', n = isM ? 1 : poolFor(cfg).length;
  return `<h1 class="win">${m.n}</h1><section class="win stack" data-mode="${mode}"><p>${m.d}</p>
   ${isM ? `<h3>Questions about</h3>${chips('depth',[['basic','Strong and weak'],['all','Also resistances and immunities']])}` : `
   <h3>Regions</h3>${chips('gens',GENS.filter(g=>MONS.some(x=>x.g===g[0])),true)}<button class="link" data-a="allgens" style="justify-self:start">${cfg.gens.length>=GENS.length?'Clear to one region':'Select every region'}</button>
   <h3>Which Pokémon</h3>${chips('pool',[['all','All'],['met','Ones I’ve met'],['weak','Needs work'],['new','Not met yet'],['master','Known well']])}`}
   <h3>Questions</h3>${chips('len',[[10,'10'],[20,'20'],[50,'50'],[0,'No limit']])}
   <button class="btn go big full" data-a="begin" ${n?'':'disabled'}>Start</button>
   <p class="small">${isM ? 'Pick every type that fits. If none do, choose “None of them”.' : n ? `${fmt(n)} Pokémon to draw from.${m.hard&&cfg.pool==='new'?' Name one correctly on sight and it skips ahead to Familiar.':''}` : 'No Pokémon match. Try another region or group.'}</p></section>
   <button class="btn" data-a="go" data-v="practice">Back to all quizzes</button>`;
}
let dex = {g:1, q:'', stage:'', type:''};
const pips = b => `<span class="pips${b>=6?' m':''}" title="${STAGES[b]}">${[1,2,3,4,5,6].map(i=>`<i class="${i<=b?'on':''}"></i>`).join('')}</span>`;
function dexCells() {
  const q = norm(dex.q), n = parseInt(dex.q,10); let l = MONS;
  l = q ? l.filter(m => norm(m.n).includes(q) || m.i===n) : l.filter(m => m.g===dex.g);
  if (dex.type) l = l.filter(m => m.t.includes(TYPES.indexOf(dex.type)+1));
  if (dex.stage) l = l.filter(m => ({new:box(m.i)===0,learn:box(m.i)>0&&box(m.i)<5,known:box(m.i)===5,master:box(m.i)>=6})[dex.stage]);
  return l.length ? `<div class="dex">${l.map(m=>`<a class="cell" href="#dex/${m.i}"><img loading="lazy" crossorigin="anonymous" alt="" width="80" height="80" src="${art(m.i,'pixel')}" data-fb="${art(m.i,'official')}"><span class="tiny">${String(m.i).padStart(4,'0')}</span><span>${m.n}</span>${pips(box(m.i))}</a>`).join('')}</div>` : `<p class="win">No Pokémon match those filters.</p>`;
}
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
  <section class="win stack"><h2>Your progress</h2><div class="row between"><b>${STAGES[b]}</b>${pips(b)}</div><p class="small">${b?`${r.c} right, ${r.w} wrong. ${next}`:'You haven’t met this one in training yet.'}</p>
   <div class="row"><button class="btn go" data-a="quizme" data-v="${id}">Quiz me on this line</button><button class="btn" data-a="partner" data-v="${id}" ${S.partner===id?'disabled':''}>${S.partner===id?'Your partner':'Make partner'}</button></div></section>`;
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

let chartT = 'fire';
function chart() { const t = TYPES.indexOf(chartT), name = cap(chartT);
  const row = (k,l) => { const a = KINDS[k].f(t); return `<div class="stack" style="gap:6px"><h3>${l}</h3><div class="row" style="gap:5px">${a.length?a.map(x=>typeTag(x)+((k==='poor'?EFF[t][TYPES.indexOf(x)]:k==='resist'?EFF[TYPES.indexOf(x)][t]:1)===0?'<span class="small">(no damage)</span>':'')).join(''):'None'}</div></div>`; };
  return `<h1 class="win">Type chart</h1><section class="win stack"><div class="types18">${TYPES.map(x=>`<button class="tbtn" data-a="chart" data-v="${x}" aria-pressed="${x===chartT}" style="background:${TCOL[x]}">${cap(x)}</button>`).join('')}</div></section>
  <section class="win stack"><h2>${name} attacking</h2>${row('strong','Super effective against')}${row('poor','Weak or useless against')}</section><section class="win stack"><h2>${name} defending</h2>${row('weak','Takes extra damage from')}${row('resist','Resists')}</section>
  <button class="btn go big" data-a="matchnow">Quiz me on matchups</button>`; }

function trainer() {
  const x = xpBar(), c = count(MONS), q = tot('q'), A = achievements(), got = A.filter(a=>S.ach[a.id]), open = A.filter(a=>!S.ach[a.id]).sort((a,b)=>b.val/b.goal-a.val/a.goal), row = a => { const on = S.ach[a.id]; return `<div class="ach ${on?'':'locked'}">${badge(a.g,a.col)}<div><b>${a.n}</b><p>${a.d}</p>${on?`<p>Earned ${new Date(on).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</p>`:`<div class="bar"><i style="width:${clamp(a.val/a.goal*100,0,100)}%"></i></div><p>${fmt(a.val)} of ${fmt(a.goal)}</p>`}</div></div>`; };
  return `<section class="win stack"><div class="row between"><h1>${esc(S.name||'Trainer')}</h1><span class="num">Lv${x.L}</span></div><p>${rank(x.L)}</p><div class="bar"><i style="width:${x.pct}%;background:#4b93f0"></i></div>
   <div class="statgrid"><div><b>${fmt(c.met)}</b><span>met</span></div><div><b>${fmt(c.known+c.master)}</b><span>known well</span></div><div><b>${fmt(c.master)}</b><span>mastered</span></div><div><b>${fmt(tot('xp'))}</b><span>total XP</span></div><div><b>${q?Math.round(tot('c')/q*100)+'%':'–'}</b><span>accuracy</span></div><div><b>${Math.max(best('streak'),streak())}</b><span>best streak</span></div></div>
   <a class="btn" href="#settings" style="text-decoration:none">Settings and account</a></section>
  <section class="win"><div class="row between"><h2>Achievements</h2><span>${got.length} of ${A.length}</span></div>${got.sort((a,b)=>S.ach[b.id]-S.ach[a.id]).map(row).join('')}${open.map(row).join('')}</section>`;
}
function settings() {
  const pick = (k,opts) => `<div class="chips" role="group">${opts.map(([v,l])=>`<button class="chip" data-a="pref" data-k="${k}" data-v="${v}" aria-pressed="${String(S.set[k])===String(v)}">${l}</button>`).join('')}</div>`;
  return `<h1 class="win">Settings</h1><section class="win stack" id="account">${accountHtml()}</section>
  <section class="win stack"><label class="f"><span>Trainer name</span><input type="text" id="tname" maxlength="14" value="${esc(S.name)}" autocomplete="off"></label>
   <h3>Color</h3><div class="swatches" role="radiogroup" aria-label="Color">${Object.entries(CARTS).map(([k,c])=>`<button class="sw" role="radio" style="--c:${c}" aria-label="${cap(k)}" aria-checked="${S.set.cart===k}" data-a="pref" data-k="cart" data-v="${k}"></button>`).join('')}</div>
   <h3>Time of day</h3>${pick('night',[['auto','Match my phone'],['off','Day'],['on','Night']])}
   <h3>Pictures in quizzes</h3>${pick('art',[['official','Artwork'],['home','3D models'],['mix','Mix of both']])}
   <h3>Spelling</h3>${pick('spelling',[['kind','Forgive small typos'],['strict','Exact spelling']])}
   <h3>Sound</h3>${pick('sound',[[true,'On'],[false,'Off']])}</section>
  <section class="win stack"><h3>Start learning from</h3>${pick('start',GENS.filter(g=>hasGen(g[0])))}<h3>New Pokémon per training</h3>${pick('fresh',[[3,'3'],[5,'5'],[8,'8'],[12,'12']])}<h3>Daily goal</h3>${pick('goal',[[50,'50 XP'],[150,'150 XP'],[300,'300 XP'],[600,'600 XP']])}</section>
  <section class="win stack"><h3>Backup</h3><p class="small">Save a copy of your progress as a file, or load one back in.</p><div class="row"><button class="btn" data-a="export">Save backup</button><button class="btn" data-a="import">Load backup</button></div><input type="file" id="file" accept=".json,application/json" hidden><h3>Start over</h3><button class="btn" data-a="askreset" style="justify-self:start">Erase all progress</button></section>
  <p class="win small">${fmt(MONS.length)} Pokémon loaded. Pictures and Pokédex entries come from PokéAPI. Pokémon belongs to Nintendo, Creatures and Game Freak; this is an unofficial study tool for personal use.</p>`;
}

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
function useSlot(n) { if (SLOT===n) return; save(); SLOT = n; store.set('slot', n); S = tidy(store.get('save:'+n) || {}); look(); }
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
function addMons(l) { let n = 0; for (const m of l) if (!BY.has(m.i) && m.i>BUNDLED) { MONS.push(m); BY.set(m.i,m); n++; } MONS.sort((a,b)=>a.i-b.i); return n; }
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
const MIX = ['pick','pickS','name','nameS','types','zoom','find'];
const item = (k,m) => k==='match' ? matchItem(m) : {k, id:m.i, kind:pickArt(m.i)};
const matchItem = depth => { const ks = depth==='all'?['strong','weak','poor','resist']:['strong','weak']; const c = []; TYPES.forEach((t,i)=>ks.forEach(k=>c.push([t,i,k,((S.types[t+'-'+k]||{}).s||0)+Math.random()*3]))); c.sort((a,b)=>a[3]-b[3]); const x = c[rnd(6)]; return {k:'match',t:x[0],ti:x[1],kind:x[2]}; };
function quizItems(mode, pool, len) {
  if (mode==='match') { const l = []; const seen = new Set(); let guard = 0; while (l.length<(len||200) && guard++<3000) { const x = matchItem(cfg.depth), k = x.t+x.kind; if (seen.has(k)) { if (seen.size>=(cfg.depth==='all'?60:30)) seen.clear(); continue; } seen.add(k); l.push(x); } return l; }
  const l = shuffle(pool); const out = []; const want = len || Math.max(l.length,1); for (let i=0;i<Math.min(want, len? Math.max(l.length,Math.min(len,l.length*3)) : l.length);i++) { const m = l[i%l.length]; if (mode==='mixed') { const k = rnd(10)===0?'match':MIX[rnd(MIX.length)]; out.push(k==='match'?matchItem('basic'):item(k,m)); } else out.push(item(mode,m)); } return out; }
const reviewMode = id => { const b = box(id), o = b<=1?['pick','find']:b===2?['pickS','pick','name']:b===3?['name','name','nameS']:b===4?['nameS','name']:['zoom','nameS','name']; return o[rnd(o.length)]; };
function trainItems() {
  const due = dueList(), fr = due.length>30 ? [] : newList().slice(0,S.set.fresh), rev = due.slice(0,fr.length?14:20), out = [];
  for (let i=0;i<fr.length;i+=3) { const g = fr.slice(i,i+3); g.forEach(m=>out.push(item('intro',m))); shuffle(g).forEach(m=>out.push(item('pick',m))); }
  const rest = [...fr.map(m=>item(Math.random()<.5?'pickS':'find',m)), ...rev.map(m=>item(reviewMode(m.i),m))];
  const met = MONS.filter(m=>box(m.i) || fr.includes(m)); shuffle(met).sort((a,b)=>rec(a.i).t-rec(b.i).t).slice(0,2).forEach(m=>rest.push(item('types',m))); rest.push(matchItem('basic'));
  return [...out, ...shuffle(rest)];
}
let sess = null, cur = null;
function start(items, title, opt={}) { if (!items.length) return toast('Nothing to practice there yet.'); sess = {items, title, i:0, n:0, ok:0, xp:0, combo:0, missed:new Map(), moves:new Map(), ach:[], levelUp:0, t0:level(), ...opt}; $('#quiz').hidden = false; app.inert = $('#nav').inert = true; history.pushState({quiz:1},''); ask1(); }
function endQuiz(pop) { const was = sess; sess = cur = null; $('#quiz').hidden = true; $('#quiz').innerHTML = ''; app.inert = $('#nav').inert = false; if (!pop && history.state && history.state.quiz) history.back(); route(); if (was) sync(); }
const preload = it => { if (!it || !it.id) return; const i = new Image(); i.crossOrigin='anonymous'; i.src = art(it.id,it.kind); };
const top1 = () => `<div class="qtop"><button data-a="quit" aria-label="Stop this quiz">X</button><div class="bar" role="img" aria-label="Question ${sess.i+1} of ${sess.items.length}"><i style="width:${sess.i/sess.items.length*100}%"></i></div><span class="num">${sess.i+1}/${sess.items.length}</span></div>`;
const frame = (scene, panel) => { $('#quiz').innerHTML = `<div class="q">${top1()}${scene}<div class="panel">${panel}</div></div>`; };
const typeForm = `<form class="ans" id="typed"><input type="text" id="guess" aria-label="Pokémon name" placeholder="Type its name" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"><button class="btn go" type="submit">Enter</button></form><div class="row"><button class="btn" data-a="hint">Hint</button><button class="btn" data-a="dunno">I don’t know</button></div>`;
const grid18 = none => `<div class="types18" id="tg">${TYPES.map(t=>`<button class="tbtn" data-a="tog" data-v="${t}" aria-pressed="false" style="background:${TCOL[t]}">${cap(t)}</button>`).join('')}${none?`<button class="tbtn none" data-a="tog" data-v="none" aria-pressed="false">None of them</button>`:''}</div><button class="btn go full" data-a="types">Check answer</button>`;
function ask1() {
  if (sess.i>=sess.items.length) return results();
  const it = cur = sess.items[sess.i], m = it.id && BY.get(it.id); it.done = false; it.hint = 0; preload(sess.items[sess.i+1]);
  const sc = cls => `<div class="scene">${img(m.i,it.kind,'mon '+cls,'Mystery Pokémon')}</div>`, opts = l => `<div class="grid2">${l.map(x=>`<button class="opt" data-a="opt" data-v="${x.i}">${x.n}</button>`).join('')}</div>`;
  if (it.k==='intro') { const from = m.e && BY.get(m.e); frame(`<div class="scene">${img(m.i,it.kind,'mon',m.n)}</div>`,`<section class="win stack"><div class="row between"><h1>${m.n}</h1><span class="num">${num(m.i)}</span></div><div class="row between">${tags(m.t)}<span>${m.k}</span></div>${from?`<p>Evolves from ${from.n}.</p>`:''}<p class="small" id="ib"></p></section><button class="btn go big full" data-a="met">Nice to meet you</button>`); species(m.i).then(l=>{ const e=$('#ib'); if (e && cur===it && l && l[0]) e.textContent = l[0].t; }); $('[data-a=met]').focus({preventScroll:true}); return; }
  const shadow = it.k==='nameS'||it.k==='pickS';
  if (it.k==='name'||it.k==='nameS') { frame(sc(shadow?'shadow':''),`<h2 class="win">${shadow?'Who’s hiding in this shadow?':'Who is this?'}</h2>${typeForm}`); focusIn(); }
  else if (it.k==='pick'||it.k==='pickS') frame(sc(shadow?'shadow':''),`<h2 class="win">${shadow?'Who’s hiding in this shadow?':'Who is this?'}</h2>${opts(shuffle([m,...decoys(m)]))}`);
  else if (it.k==='types') frame(sc(''),`<h2 class="win">What type is ${m.n}? Pick one or two.</h2>${grid18()}`);
  else if (it.k==='find') { $('#quiz').innerHTML = `<div class="q">${top1()}<h2 class="win">Which one is ${m.n}?</h2><div class="grid2">${shuffle([m,...decoys(m)]).map((x,i)=>`<button class="opt pic" data-a="opt" data-v="${x.i}" aria-label="Picture ${i+1}">${img(x.i,it.kind)}</button>`).join('')}</div><div class="panel"></div></div>`; }
  else if (it.k==='match') { $('#quiz').innerHTML = `<div class="q">${top1()}<div class="panel"><section class="win stack"><h2>${KINDS[it.kind].q(cap(it.t))}</h2><p class="small">Select every one that fits.</p></section>${grid18(true)}</div></div>`; }
  else if (it.k==='cards') frame(sc(''),`<h2 class="win">Say the name out loud, then flip.</h2><button class="btn go big full" data-a="flip">Flip the card</button>`);
  else if (it.k==='zoom') { frame(`<div class="scene"><canvas class="zoom" width="300" height="300" role="img" aria-label="Close-up of part of a Pokémon"></canvas></div>`,`<h2 class="win">Whose patch is this?</h2>${typeForm}`); zoomIn(it); focusIn(); }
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
  let mv = null, gain = 0; sess.n++; bump('q');
  if (ok) { sess.ok++; sess.combo++; bump('c'); bump('m_'+it.k); gain = Math.round(mode.xp*(it.hint?.5:1)) + Math.min(10,sess.combo-1); if (it.again) gain = Math.ceil(gain/2); } else { sess.combo = 0; }
  peak('combo', sess.combo);
  if (it.k==='match') { const k = it.t+'-'+it.kind, s = S.types[k]||{s:0}; S.types[k] = {s: ok?s.s+1:0, l:Date.now()}; }
  else if (it.k==='types') { const r = {...rec(it.id)}; if (r.b) { r.t = ok?Math.min(9,r.t+1):0; putRec(it.id,r); } }
  else { mv = grade(it.id, ok, mode.hard && !it.hint); const o = sess.moves.get(it.id); sess.moves.set(it.id,[o?o[0]:mv[0],mv[1]]); }
  if (!ok) { const key = m ? m.i : it.t+it.kind; sess.missed.set(key, it); if (it.k!=='cards' && (sess.train || sess.n<60) && (it.again||0)<2) sess.items.push({...it, again:(it.again||0)+1, z:null, k:it.k==='zoom'?'name':it.k}); }
  if (gain) { sess.xp += gain; addXp(gain); } peak('streak', streak());
  const got = checkAch(); save(); beep(sess.levelUp && !sess.lvShown ? SND.up : ok?SND.ok:SND.no); got.forEach(a=>toast('Achievement: '+a.n, badge(a.g,a.col))); if (sess.levelUp && sess.lvShown!==sess.levelUp) { sess.lvShown = sess.levelUp; toast(`Level up! You’re now level ${sess.levelUp}.`); }
  const im = $('#quiz .scene .mon'); if (im) { im.classList.add('reveal'); im.classList.remove('shadow'); if (ok) im.classList.add('hop'); } if (it.k==='zoom') $('#quiz .scene').innerHTML = img(it.id,it.kind,'mon',m.n);
  const st = mv && STAGES[mv[0]]!==STAGES[mv[1]] ? `<p>${mv[1]>mv[0]?'Moved up to':'Back to'} <b>${STAGES[mv[1]]}</b></p>` : '';
  const p = $('#quiz .panel'); p.innerHTML = `<section class="win stack ${ok?'':'shake'}" style="gap:8px" aria-live="assertive"><div class="row between"><p class="verdict ${ok?'ok':'no'}">${ok?(close?'Close enough!':['Correct!','You got it!','That’s the one!'][rnd(3)]):'Not quite'}</p>${gain?`<span class="num">+${gain} XP</span>`:''}</div>${m?`<div class="row between"><h1>${m.n}</h1><span class="num">${num(m.i)}</span></div>${it.k==='types'?'':`<div class="row between">${tags(m.t)}<span>${m.k}</span></div>`}`:''}${html}${st}</section><button class="btn go big full" data-a="next">Next</button>`;
  if (it.k==='match') p.insertAdjacentHTML('afterbegin',`<h2 class="win">${KINDS[it.kind].q(cap(it.t))}</h2>`); $('[data-a=next]',p).focus({preventScroll:true}); p.scrollTop = 0;
}
function markTypes(right, picked) { const hit = right.filter(t=>picked.includes(t)), miss = right.filter(t=>!picked.includes(t)), wrong = picked.filter(t=>t!=='none'&&!right.includes(t)), r = (l,a) => a.length?`<div class="weak"><span>${l}</span><div>${a.map(typeTag).join('')}</div></div>`:''; return `<div class="marks">${right.length?'':'<p>The answer was “None of them”.</p>'}${r('You got',hit)}${r('You missed',miss)}${r('Wrong picks',wrong)}</div>`; }
function results() {
  const s = sess, acc = s.n?Math.round(s.ok/s.n*100):0, real = [...s.moves].filter(([,v])=>STAGES[v[0]]!==STAGES[v[1]]), up = real.filter(([,v])=>v[1]>v[0]), c = count(MONS); bump('sess'); if (s.n>=10 && s.ok===s.n) bump('perfect'); checkAch(); save(); sync(); cur = null; const x = xpBar();
  if (s.ok) beep(SND.up);
  const miss = [...s.missed.values()];
  $('#quiz').innerHTML = `<div class="q" style="overflow:auto;display:block"><div class="stack"><section class="win stack"><h1>${s.train?'Training complete':'Quiz complete'}</h1><div class="statgrid"><div><b>${s.ok}/${s.n}</b><span>right</span></div><div><b>${acc}%</b><span>accuracy</span></div><div><b>+${fmt(s.xp)}</b><span>XP</span></div></div><div class="row between"><span>Level ${x.L}</span><span class="small">${x.L>=100?'':fmt(x.left)+' XP to go'}</span></div><div class="bar"><i style="width:${x.pct}%;background:#4b93f0"></i></div>${s.levelUp?`<p><b>You reached level ${s.levelUp}: ${rank(s.levelUp)}.</b></p>`:''}</section>
  ${s.ach.length?`<section class="win"><h2>New achievements</h2>${s.ach.map(a=>`<div class="ach">${badge(a.g,a.col)}<div><b>${a.n}</b><p>${a.d}</p></div></div>`).join('')}</section>`:''}
  ${up.length?`<section class="win stack"><h2>Moving up</h2>${up.map(([id,v])=>`<div class="row between"><span class="picked"><img class="px" style="width:48px;height:48px" alt="" crossorigin="anonymous" src="${art(id,'pixel')}">${BY.get(id).n}</span><b>${STAGES[v[1]]}</b></div>`).join('')}</section>`:''}
  ${miss.length?`<section class="win stack"><h2>To go over again</h2><p>${miss.map(it=>it.id?BY.get(it.id).n:`${cap(it.t)} (${KINDS[it.kind].l.toLowerCase()})`).join(', ')}</p></section>`:''}
  ${miss.length?'<button class="btn big full" data-a="redo">Practice the ones I missed</button>':''}<button class="btn big full" data-a="more">${s.train?'Train again':'Same quiz again'}</button><button class="btn go big full" data-a="quit">Done</button></div></div>`; $('#quiz [data-a=quit]').focus({preventScroll:true});
}

/* ============================================================ routing & actions */
function route() {
  const h = location.hash.slice(1) || 'home', [a,b,c] = h.split('/'); let html, wide = false;
  if (a==='practice') html = b && MODES[b] ? setup(b) : practice(); else if (a==='chart') html = chart(); else if (a==='trainer') html = trainer(); else if (a==='settings') html = settings();
  else if (a==='dex') { if (b==='gen') dex = {g:+c||1,q:'',stage:'',type:''}; if (b && b!=='gen') html = dexMon(+b); else { html = dexScreen(); wide = true; } } else html = home();
  app.className = wide?'wide':''; app.innerHTML = html; if (a==='dex' && b && b!=='gen') loadBlurb(+b); const tb = $('.tabs [aria-pressed=true]'); if (tb) tb.parentNode.scrollLeft = tb.offsetLeft - tb.parentNode.offsetLeft - 40;
  const tab = a==='chart'?'practice':a==='settings'?'trainer':['practice','dex','trainer'].includes(a)?a:'home';
  $('#nav').innerHTML = [['home','Home'],['practice','Practice'],['dex','Pokédex'],['trainer','Trainer']].map(([k,l])=>`<a href="#${k}" ${k===tab?'aria-current="page"':''}>${icon(k)}${l}</a>`).join('');
  document.title = 'PokéTrainer';
}
const scrollAt = {}; let lastHash = location.hash;
const keep = fn => { const y = scrollY, f = document.activeElement && document.activeElement.dataset, k = f && f.a && `[data-a="${f.a}"]${f.k?`[data-k="${f.k}"]`:''}${f.v!==undefined?`[data-v="${f.v}"]`:''}`, sx = ($('.tabs')||{}).scrollLeft||0; fn(); scrollTo(0,y); const e = k && $(k,app); e && e.focus({preventScroll:true}); if ($('.tabs') && sx) $('.tabs').scrollLeft = sx; };
addEventListener('hashchange', () => { route(); scrollTo(0, location.hash==='#dex' && /^#dex\/\d/.test(lastHash) ? scrollAt.dex||0 : 0); lastHash = location.hash; });
addEventListener('popstate', () => { if (sess) endQuiz(true); });
const go = h => { location.hash = h; };
const ACT = {
  go:v=>go(v), close:closeModal, train(){ start(trainItems(),'Training',{train:true}); }, setup:v=>go('practice/'+v),
  cfg(v,e){ const k=e.dataset.k; if (k==='gens') { v=+v; cfg.gens = cfg.gens.includes(v) ? (cfg.gens.length>1?cfg.gens.filter(x=>x!==v):cfg.gens) : [...cfg.gens,v]; } else cfg[k] = k==='len'?+v:v; store.set('cfg',cfg); keep(route); },
  allgens(){ cfg.gens = cfg.gens.length>=GENS.length?[1]:GENS.map(g=>g[0]); store.set('cfg',cfg); keep(route); },
  begin(){ const mode = location.hash.split('/')[1], mk = () => quizItems(mode,poolFor(cfg),cfg.len); start(mk(),MODES[mode].n,{again:mk}); },
  matchnow(){ const mk=()=>quizItems('match',[],10); start(mk(),'Matchups',{again:mk}); },
  quizme(v){ let r = BY.get(+v); while (r.e && BY.get(r.e)) r = BY.get(r.e); const l=[]; (function w(x){ l.push(x); kids(x.i).forEach(w); })(r); const mk=()=>shuffle(l.flatMap(m=>[item('pickS',m),item('name',m),item('types',m)])).slice(0,15); start(mk(),'Evolution line',{again:mk}); },
  gen(v){ dex.g=+v; dex.q=''; if (location.hash!=='#dex') { history.replaceState(null,'','#dex'); lastHash='#dex'; } keep(route); }, chart(v){ chartT=v; keep(route); },
  kind(v){ dv.kind=v; drawArt(); $$('[data-a=kind]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v)); },
  form(v,e){ const m=BY.get(dv.id), on=e.getAttribute('aria-pressed')==='true', f=on?[m.i,m.n,m.t]:m.f[+v]; dv.pid=f[0]; $('#mname').textContent=f[1]; $('#mtypes').innerHTML=tags(f[2]); $$('[data-a=form]').forEach(b=>b.setAttribute('aria-pressed',!on&&b===e)); drawArt(f[1]); $('#art').scrollIntoView({block:'center'}); },
  flav(v){ dv.f=(dv.f+ +v+dv.list.length)%dv.list.length; drawBlurb(); $(`[data-a=flav][data-v="${v}"]`).focus(); },
  partner(v){ setPref(s=>s.partner=+v); toast(BY.get(+v).n+' is now your partner.'); keep(route); },
  pref(v,e){ const k=e.dataset.k; setPref(s=>s.set[k]= v==='true'?true:v==='false'?false:['goal','fresh','start'].includes(k)?+v:v); if (k==='sound') beep(SND.ok); keep(route); },
  askreset(){ ask('Erase all progress?','This clears every Pokémon, level and achievement'+(user?' on all your devices':'')+'. It can’t be undone.','Erase everything','reset'); },
  reset(){ const n=fresh(); n.epoch=S.epoch+1; n.name=S.name; n.set=S.set; n.t=Date.now(); S=n; save(); sync(); closeModal(); go('home'); route(); toast('Progress erased.'); },
  export(){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'})); a.download=`poketrainer-backup-${dayKey()}.json`; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),5e3); }, import(){ $('#file').click(); },
  syncnow(){ syncMsg='Syncing…'; drawAccount(); sync(); }, logout(){ const out = () => FB.M.signOut(FB.auth); sync().then(out,out); },
  signup(){ const c=cred(); c && authDo(()=>FB.M.createUserWithEmailAndPassword(FB.auth,...c)); }, google(){ authDo(()=>FB.M.signInWithPopup(FB.auth,new FB.M.GoogleAuthProvider())); },
  forgot(){ const e=$('#em'); if (!e.value) { $('#lerr').textContent='Type your email above first.'; e.focus(); return; } authDo(async()=>{ await FB.M.sendPasswordResetEmail(FB.auth,e.value.trim()); toast('Check your email for a link to set a new password.'); }); },
  begin1(){ const n=$('#n1').value.trim(), g=+$('#g1').value; setPref(s=>{ s.name=n||'Trainer'; s.set.start=g; }); cfg.gens=[g]; store.set('cfg',cfg); closeModal(); route(); }, tologin(){ closeModal(); go('settings'); },
  // in a quiz
  quit(){ endQuiz(); }, more(){ const s=sess; s.train ? again1(trainItems(),{train:true}) : again1(s.again(),{again:s.again}); },
  redo(){ again1(shuffle([...sess.missed.values()]).map(it=>({...it,again:0,z:null})), {train:sess.train,again:sess.again}); },
  met(){ introduce(cur.id); checkAch(); save(); sess.i++; ask1(); }, next(){ sess.i++; ask1(); }, skip(){ if (!cur.done) { sess.i++; ask1(); } },
  opt(v,e){ if (cur.done) return; const ok=+v===cur.id, w=BY.get(+v); if (cur.k==='find') { $$('.opt.pic').forEach(b=>{ b.disabled=true; if (+b.dataset.v===cur.id) b.classList.add('ok'); else if (b===e) b.classList.add('no'); }); } answer(ok, ok?'':`<div class="picked"><img alt="" crossorigin="anonymous" src="${art(w.i,cur.kind)}"><p>You picked ${w.n}.</p></div>`); },
  tog(v,e){ const on=e.getAttribute('aria-pressed')!=='true', max=cur.k==='types'?2:99; if (on && v==='none') $$('#tg .tbtn').forEach(b=>b.setAttribute('aria-pressed',false)); else if (on) { const n=$('#tg .none'); n&&n.setAttribute('aria-pressed',false); if ($$('#tg [aria-pressed=true]').length>=max) return toast('A Pokémon has two types at most. Tap one to remove it.'); } e.setAttribute('aria-pressed',on); },
  types(){ const p=$$('#tg [aria-pressed=true]').map(b=>b.dataset.v); if (!p.length) return toast('Pick at least one.'); const r=cur.k==='types'?BY.get(cur.id).t.map(t=>TYPES[t-1]):KINDS[cur.kind].f(cur.ti), ok=r.length?r.length===p.length&&r.every(t=>p.includes(t)):p[0]==='none'; answer(ok, markTypes(r,p)); },
  hint(v,e){ if (cur.done) return; cur.hint++; const m=BY.get(cur.id); if (cur.k==='zoom' && cur.hint===1 && cur.z) { cur.z.z*=1.9; drawZoom(cur); toast('Zoomed out. Half XP for this one.'); $('#guess').focus({preventScroll:true}); return; }
    const n = cur.k==='zoom'?cur.hint-1:cur.hint, L=[...m.n]; let k=0; const show = L.map((ch)=>{ if (!/[\p{L}\d]/u.test(ch)) return ch===' '?'  ':ch; k++; return k===1 || (n>1 && k%3===0) || (n>2 && k%2===0) ? ch : '_'; }).join(' '); let h=$('.pattern'); if (!h) { $('#typed').insertAdjacentHTML('beforebegin','<p class="win pattern"></p>'); h=$('.pattern'); } h.textContent=show; if (n>=3) e.disabled=true; $('#guess').focus({preventScroll:true}); },
  dunno(){ answer(false); },
  flip(){ const m=BY.get(cur.id); $('#quiz .panel').innerHTML=`<section class="win stack"><div class="row between"><h1>${m.n}</h1><span class="num">${num(m.i)}</span></div><div class="row between">${tags(m.t)}<span>${m.k}</span></div></section><div class="grid2"><button class="btn big" data-a="self" data-v="0">Didn’t know it</button><button class="btn go big" data-a="self" data-v="1">Knew it</button></div>`; $('[data-v="1"]',$('#quiz')).focus({preventScroll:true}); },
  self(v){ const ok=v==='1'; answer(ok); if (sess && cur) ACT.next(); }
};
function again1(items,opt) { Object.assign(sess,{items,i:0,n:0,ok:0,xp:0,combo:0,missed:new Map(),moves:new Map(),ach:[],levelUp:0,lvShown:0,train:false},opt); if (items.length) ask1(); else endQuiz(); }
function drawArt(n) { $('#art').innerHTML = img(dv.pid,dv.kind,'mon'+(dv.kind==='pixel'?' px':''),n||BY.get(dv.id).n); }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { ACT[b.dataset.a](b.dataset.v, b); } if (e.target.closest('a.cell')) scrollAt.dex = scrollY; });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id==='login') { const c=cred(); c && authDo(()=>FB.M.signInWithEmailAndPassword(FB.auth,...c)); }
  if (e.target.id==='typed') { const g=$('#guess').value; if (!norm(g)) return $('#guess').focus(); sess.typedOnce=true; const m=BY.get(cur.id), r=judge(g,m); let x=''; if (r==='no') { const w=MONS.find(q=>norm(q.n)===norm(g)); x = w?`<div class="picked"><img alt="" crossorigin="anonymous" src="${art(w.i,cur.kind)}"><p>${w.n} looks like this.</p></div>`:`<p>You typed “${esc(g)}”.</p>`; } answer(r!=='no', x, r==='close'); } if (e.target.id==='first') ACT.begin1(); });
document.addEventListener('input', e => { if (e.target.id==='dexq') { dex.q=e.target.value; $('#cells').innerHTML=dexCells(); } });
document.addEventListener('change', async e => { const t=e.target; if (t.id==='dexs') { dex.stage=t.value; $('#cells').innerHTML=dexCells(); } if (t.id==='dext') { dex.type=t.value; $('#cells').innerHTML=dexCells(); } if (t.id==='tname') setPref(s=>s.name=t.value.trim()||'Trainer');
  if (t.id==='file' && t.files[0]) { try { const j=JSON.parse(await t.files[0].text()); if (!j || !j.mons || !j.set) throw 0; j.epoch=S.epoch; S=merge(S,j); save(); look(); sync(); route(); toast('Backup loaded.'); } catch { toast('That file isn’t a PokéTrainer backup.'); } } });
document.addEventListener('keydown', e => { if (e.key==='Escape' && !$('#modal').hidden && $('#modal [data-a=close]')) closeModal(); if (sess && cur && !cur.done && /^[1-4]$/.test(e.key) && e.target.tagName!=='INPUT') { const o=$$('#quiz .opt')[e.key-1]; o && o.click(); } });
const vv = window.visualViewport, fit = () => { const r=document.documentElement.style; r.setProperty('--vvh',vv.height+'px'); r.setProperty('--vvt',vv.offsetTop+'px'); }; if (vv) { vv.addEventListener('resize',fit); vv.addEventListener('scroll',fit); fit(); }
document.addEventListener('visibilitychange', () => { if (user) sync(); });
function welcome() { if (S.name || sess) { if (!$('#modal').hidden && $('#first')) { closeModal(); } return; } if (!$('#modal').hidden) return;
  modal(`<form class="stack" id="first"><h2>Hello there, trainer!</h2><p>There are ${fmt(MONS.length)} Pokémon to learn. You’ll meet a few at a time, and each one comes back for review until you’ve mastered it.</p><label class="f"><span>What’s your name?</span><input type="text" id="n1" maxlength="14" autocomplete="off"></label><label class="f"><span>Where do you want to start?</span><select id="g1">${GENS.filter(g=>hasGen(g[0])).map(([g,r])=>`<option value="${g}">${r} (Gen ${g})</option>`).join('')}</select></label><button class="btn go big" type="submit">Let’s go</button></form>${syncState!=='off'&&!user?'<button class="link" data-a="tologin">I already have an account</button>':''}`); }
look(); if (history.state && history.state.quiz) history.replaceState(null,''); route();
initLogin().finally(() => { if (syncState!=='wait') welcome(); else setTimeout(welcome, 1500); }); checkNew();
if ('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
