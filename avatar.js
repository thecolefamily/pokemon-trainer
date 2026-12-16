'use strict';
/* Trainer and buddy art. Everything is drawn in code at 48x64 pixels, in layers, so any
   piece can be recolored. Item ids are saved in people's progress: never rename or delete one. */
const AV = (() => {
/* ---------- tiny pixel-art engine ---------- */
const hex = h => [1,3,5].map(i => parseInt(h.substr(i,2),16)), toHex = a => '#' + a.map(v => Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix = (a,b,t) => { const x = hex(a), y = hex(b); return toHex(x.map((v,i) => v+(y[i]-v)*t)); };
const ramps = {}, ramp = c => ramps[c] || (ramps[c] = {o:mix(c,'#1c1633',.68), s:mix(c,'#3a2a6b',.27), b:c, l:mix(c,'#fffbe8',.32)});
function Engine(W, H, P=0, Q=0) { // P and Q are spare room at the sides and top, for wings and tall hats
  const FW = W+2*P, N = FW*(H+Q), ix = (x,y) => (y+Q)*FW+x+P, inb = (x,y) => x>=-P && y>=-Q && x<W+P && y<H;
  const scan = f => { for (let y=-Q;y<H;y++) for (let x=-P;x<W+P;x++) f(x,y); };
  class M {
    constructor() { this.a = new Uint8Array(N); }
    has(x,y) { return inb(x,y) && this.a[ix(x,y)]===1; }
    p(x,y,v=1) { if (inb(x,y)) this.a[ix(x,y)] = v; return this; }
    box(x,y,w,h,v=1) { for (let j=y;j<y+h;j++) for (let i=x;i<x+w;i++) this.p(i,j,v); return this; }
    rows(y,hw,cx=W/2) { hw.forEach((h,j) => { for (let i=Math.round(cx-h);i<cx+h;i++) this.p(i,y+j); }); return this; }
    ell(cx,cy,rx,ry,v=1) { for (let j=Math.floor(cy-ry);j<=cy+ry;j++) for (let i=Math.floor(cx-rx);i<=cx+rx;i++) if (((i+.5-cx)/rx)**2+((j+.5-cy)/ry)**2<=1) this.p(i,j,v); return this; }
    poly(pts,v=1) { scan((i,j) => { let c=false; const x=i+.5,y=j+.5; for (let a=0,b=pts.length-1;a<pts.length;b=a++) { const [ax,ay]=pts[a],[bx,by]=pts[b]; if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) c=!c; } if (c) this.p(i,j,v); }); return this; }
    px(l,v=1) { l.forEach(([x,y]) => this.p(x,y,v)); return this; }
    cut(m) { for (let i=0;i<N;i++) if (m.a[i]) this.a[i]=0; return this; }
    and(m) { for (let i=0;i<N;i++) if (!m.a[i]) this.a[i]=0; return this; }
    or(m) { for (let i=0;i<N;i++) if (m.a[i]) this.a[i]=1; return this; }
    mir() { const b = this.a.slice(); scan((x,y) => { if (b[ix(x,y)]) this.p(W-1-x,y); }); return this; }
    art(x,y,rows) { rows.forEach((r,j) => [...r].forEach((c,i) => c!=='.' && c!==' ' && this.p(x+i,y+j))); return this; }
  }
  const G = new Array(N).fill(null);
  const set = (x,y,c) => { if (inb(x,y)) G[ix(x,y)] = c; };
  /* fill a shape: outline around it, light on the upper left, shade on the lower right */
  function fill(m, c, o={}) {
    const r = ramp(c);
    if (o.line!==false) scan((x,y) => { if (!m.has(x,y) && (m.has(x+1,y)||m.has(x-1,y)||m.has(x,y+1)||m.has(x,y-1))) set(x,y,r.o); });
    scan((x,y) => { if (m.has(x,y)) { let k = r.b; if (o.flat!==true) { if (!m.has(x+1,y)||!m.has(x,y+1)||!m.has(x+2,y)&&o.deep) k = r.s; else if (!m.has(x-1,y)||!m.has(x,y-1)) k = r.l; } set(x,y,k); } });
  }
  const dots = (l,c) => l.forEach(([x,y]) => set(x,y,c));
  const on = (m,l,c) => l.forEach(([x,y]) => m.has(x,y) && set(x,y,c));
  const each = (m,f) => scan((x,y) => { if (m.has(x,y)) { const c = f(x,y,G[ix(x,y)]); if (c) set(x,y,c); } });
  const art = (x,y,rows,pal) => rows.forEach((r,j) => [...r].forEach((c,i) => pal[c] && set(x+i,y+j,pal[c])));
  function bounds() { let a=1e9,b=1e9,c=-1e9,d=-1e9; scan((x,y) => { if (G[ix(x,y)]) { a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=Math.max(d,y); } }); return a>c ? [0,0,1,1] : [a,b,c-a+1,d-b+1]; }
  function canvas(cv, box) { const [bx,by,bw,bh] = box || [-P,-Q,FW,H+Q]; cv = cv || document.createElement('canvas'); cv.width=bw; cv.height=bh; const g = cv.getContext('2d'); g.clearRect(0,0,bw,bh); for (let y=0;y<bh;y++) for (let x=0;x<bw;x++) { if (!inb(x+bx,y+by)) continue; const c = G[ix(x+bx,y+by)]; if (c) { g.fillStyle=c; g.fillRect(x,y,1,1); } } return cv; }
  const under = (K,y0) => scan((x,y) => { const c = K.G[ix(x,y)]; if (c && y>=y0) set(x,y,c); });
  return {W,H,G,M:()=>new M(),fill,set,dots,on,each,art,canvas,bounds,under,ramp};
}

/* ---------- palettes ---------- */
const SKIN = ['#ffe3d0','#fbd0ae','#f0b98d','#dfa070','#c68453','#a5683c','#83502e','#633a24','#472a1c'];
const HAIRC = ['#2b2430','#4a3026','#6e4327','#94592c','#c08038','#e8bd5e','#f6e3a4','#b8432a','#e0702e','#a9a9b8','#f2f2f7','#f285b8','#d23f7c','#8e5bd0','#4d7be0','#35b0b8','#4fae5a'];
const EYEC = ['#4b2e1e','#8a5a2b','#4f8a3c','#2f74c0','#6c7688','#7a4cc0','#c23a5e','#c98a12'];
const CLOTH = ['#f5f6fa','#a3a9bd','#4c5168','#2b2d40','#d8343f','#ef7d2d','#f4c03a','#8bc34a','#3a9150','#2ea6a0','#5cb8ee','#3563c9','#7b4fc4','#f58fbd','#d6407f','#8f5a36','#d9b88a'];
const BUILD = { f:{t:[5,6,6,6,6,5,5,5,5,6,6,6,6],ax:14,aw:4,lx:18,lw:5}, m:{t:[6,7,7,7,7,7,6,6,6,6,6,6,6],ax:12,aw:5,lx:17,lw:6}, n:{t:[5,6,7,6,6,6,6,6,6,6,6,6,6],ax:13,aw:4,lx:18,lw:5} };

/* ---------- catalog: [id, name, level needed, painter] ---------- */
const HEAD = [6,8,10,11,11,12,12,12,12,12,12,12,12,12,11,11,10,9,7,5];
const list = {};
const reg = (slot, items) => { list[slot] = items.map(([id,n,u,d,x]) => ({id, n, u:typeof u==='number'?u:0, a:typeof u==='string'?u:'', d, ...x})); };

/* hair: back(E,c) goes behind the body, front(E,c) over the face */
const cap = (E, side=26, big=0) => E.M().rows(9-big,[...(big?[4]:[]),6,9,11,12,13,...new Array(Math.max(1,side-13)).fill(13+(big?1:0))]);
const FR = { // the opening the face shows through
  bang: E => { const f = E.M().box(13,22,22,26); [14,18,19,23,24,28,29,33].forEach(x=>f.p(x,21)); return f; },
  side: E => E.M().poly([[13,48],[13,23],[16,21],[22,20],[28,17],[31,16],[35,20],[35,48],[13,48]]),
  mid:  E => E.M().poly([[24,14.5],[30,18],[35,24],[35,48],[13,48],[13,24],[18,18]]),
  back: E => E.M().ell(24,29,11.4,13),
  wisp: E => E.M().poly([[13,48],[13,22],[17,19],[19,21],[22,18],[25,21],[28,18],[31,21],[33,19],[35,22],[35,48],[13,48]]),
  high: E => E.M().ell(24,28,12.2,14.5) };
const shine = (E,m,c) => { const l = E.ramp(c).l, s = E.ramp(c).s; E.on(m,[[16,15],[17,14],[18,14],[19,13],[20,13],[21,13],[15,16],[27,13],[28,13]],l); E.on(m,[[31,16],[32,17],[33,19],[33,20]],s); };
const front = (fr,side,o={}) => (E,c) => { const m = cap(E,side,o.big).cut(FR[fr](E)); if (o.add) o.add(E,m); E.fill(m,c); shine(E,m,c); if (o.post) o.post(E,c,m); };
const tail = (E,c,pts,mir) => { const m = E.M().poly(pts); if (mir) m.mir(); E.fill(m,c,{deep:1}); return m; };
const strands = (E,m,c,xs,y0,y1) => xs.forEach(x => { for (let y=y0;y<y1;y++) E.on(m,[[x,y]],E.ramp(c).s); });
const longBack = (y1,hw=14,wave) => (E,c) => { const r=[]; for (let y=16;y<y1;y++) r.push(hw+(wave?[0,1,1,0,-1,-1][(y>>0)%6]*.9:0)-(y>y1-3?(y-(y1-3)):0)); const m = E.M().rows(16,r.map(Math.round)); E.fill(m,c,{deep:1}); strands(E,m,c,[12,15,32,35],28,y1-1); };
const curls = (E,m,c) => E.each(m,(x,y,k)=>{ const q=(x*7+y*5+(y>>1)*3)%11; return q===0?E.ramp(c).l:q===5||q===6?E.ramp(c).s:null; });
const tie = (E,x,y,w=3) => E.fill(E.M().box(x,y,w,2),'#d6407f');
reg('hair', [
 ['bob','Bob',0,{front:front('bang',32),back:longBack(34,13)}],
 ['long','Long and straight',0,{front:front('side',36),back:longBack(50)}],
 ['waves','Long waves',0,{front:front('mid',34),back:longBack(50,14,1)}],
 ['pony','High ponytail',0,{front:front('wisp',25),back:(E,c)=>{ tail(E,c,[[29,9],[36,4],[43,9],[45,20],[43,32],[39,38],[38,28],[36,18],[31,14]]); tie(E,31,10); }}],
 ['lowpony','Side ponytail',0,{front:(E,c)=>{ front('side',28)(E,c); tail(E,c,[[10,28],[15,28],[17,36],[15,46],[12,49],[9,42]]); tie(E,11,31); },back:longBack(30,13)}],
 ['pigtails','Pigtails',0,{front:(E,c)=>{ front('bang',26)(E,c); },back:(E,c)=>{ tail(E,c,[[11,16],[5,15],[1,22],[2,34],[6,40],[8,30],[12,24]],1); tie(E,9,18); tie(E,36,18); }}],
 ['braids','Two braids',0,{front:(E,c)=>{ front('mid',28)(E,c); for (const x of [12,33]) { for (let i=0;i<4;i++) E.fill(E.M().ell(x+1.5,32+i*4.2,2.6,2.4),c); tie(E,x,48); } },back:longBack(30,13)}],
 ['buns','Space buns',0,{front:front('bang',29),back:(E,c)=>{ const m=E.M().ell(12.5,10,5.2,5).mir(); E.fill(m,c,{deep:1}); longBack(31,13)(E,c); }}],
 ['topbun','Top bun',0,{front:front('back',24),back:(E,c)=>{ E.fill(E.M().ell(24,6.5,6,5),c,{deep:1}); tie(E,21,10,6); }}],
 ['halfup','Half up, half down',0,{front:front('wisp',32),back:(E,c)=>{ longBack(46)(E,c); E.fill(E.M().ell(24,8,5,4),c); }}],
 ['pixie','Pixie cut',0,{front:front('side',27,{add:(E,m)=>m.px([[12,27],[34,27],[35,27],[11,25],[36,25]])})}],
 ['part','Side part',0,{front:front('side',24)}],
 ['crop','Short crop',0,{front:front('back',22,{add:(E,m)=>m.box(17,16,14,2)})}],
 ['messy','Messy',0,{front:front('wisp',25,{add:(E,m)=>m.poly([[12,14],[9,10],[15,11],[16,6],[21,10],[25,5],[28,10],[34,7],[33,11],[39,12],[35,16]])})}],
 ['spiky','Spiky',0,{front:front('wisp',24,{add:(E,m)=>m.poly([[11,20],[7,13],[12,13],[11,5],[18,9],[21,1],[26,8],[32,2],[33,9],[40,7],[36,14],[41,17],[36,21]])})}],
 ['quiff','Quiff',0,{front:front('high',22,{add:(E,m)=>m.poly([[14,16],[13,8],[19,4],[29,3],[36,7],[35,15],[30,13],[22,15]])})}],
 ['buzz','Buzz cut',0,{front:(E,c)=>{ const m=E.M().rows(13,[7,9,11,11,12,12,12,12]).cut(FR.high(E)); E.fill(m,c); E.each(m,(x,y)=>(x+y)%2?E.ramp(c).s:null); }}],
 ['afro','Afro',0,{back:(E,c)=>{ const m=E.M().ell(24,17.5,18.5,15.5); E.fill(m,c,{deep:1}); curls(E,m,c); },front:(E,c)=>{ const m=E.M().ell(24,16,15.5,13).cut(FR.back(E)).cut(E.M().box(0,26,48,20)); E.fill(m,c,{line:false,flat:true}); curls(E,m,c); }}],
 ['puffs','Afro puffs',0,{back:(E,c)=>{ const m=E.M().ell(9.5,13,7,7).mir(); E.fill(m,c,{deep:1}); curls(E,m,c); },front:front('back',23,{post:(E,c,m)=>{ curls(E,m,c); tie(E,13,13,2); tie(E,33,13,2); }})}],
 ['curly','Curly',0,{back:(E,c)=>{ const m=E.M(); for (const [x,y] of [[10,18],[8,24],[9,30],[11,35],[14,12],[19,9]]) m.ell(x,y,4.6,4.4); m.mir(); E.fill(m,c,{deep:1}); curls(E,m,c); },front:front('wisp',30,{post:(E,c,m)=>curls(E,m,c)})}],
 ['locs','Locs',0,{back:(E,c)=>{ for (let x=8;x<38;x+=4) E.fill(E.M().box(x,18,3,27-(x%3)),c); },front:(E,c)=>{ front('mid',24)(E,c); for (const x of [10,35]) { const m=E.M().box(x,22,3,20); E.fill(m,c); E.on(m,[[x,26],[x+1,26],[x,32],[x+1,32],[x,38],[x+1,38]],'#f4c03a'); } }}],
 ['mohawk','Mohawk',6,{front:(E,c)=>{ const b=E.M().rows(13,[7,9,11,11,12,12,12]).cut(FR.high(E)); E.fill(b,E.ramp(c).s); E.fill(E.M().poly([[20,18],[19,8],[21,0],[24,3],[27,0],[29,8],[28,18]]),c,{deep:1}); }}],
 ['shag','Wolf cut',9,{front:front('wisp',30,{big:1,add:(E,m)=>m.poly([[10,24],[7,28],[11,28],[8,34],[14,32],[13,22]]).mir()}),back:longBack(42,12,1)}],
 ['hime','Princess cut',14,{front:(E,c)=>{ front('bang',34)(E,c); },back:longBack(56,14)}],
 ['drills','Ringlets',20,{front:front('bang',27),back:(E,c)=>{ longBack(30,13)(E,c); for (const x of [8,40]) for (let i=0;i<5;i++) E.fill(E.M().ell(x,24+i*4.6,4.6-i*.55,2.7),c); }}],
 ['comet','Comet tail',32,{front:front('side',26),back:(E,c)=>{ tail(E,c,[[30,10],[40,2],[47,8],[46,24],[47,40],[42,54],[40,40],[38,24],[33,16]]); for (const [x,y] of [[41,10],[43,22],[42,34],[43,46]]) E.art(x-1,y-1,['.w.','www','.w.'],{w:'#fff3b0'}); }}],
 ['bald','No hair',0,{}]
]);

/* tops: len = last row of the body, sl = sleeve rows */
const SL = {0:0,s:5,m:8,l:11};
function torso(E,b,len,wide=0) { const r=[]; for (let y=35;y<=len;y++) r.push((b.t[y-35]||6)+wide); return E.M().rows(35,r); }
function sleeve(E,b,n,wide=0) { return E.M().poly([[b.ax+b.aw+1,35],[b.ax+1.5,35.5],[b.ax-wide,38],[b.ax-wide,36+n],[b.ax+b.aw,36+n],[b.ax+b.aw+1,39]]).mir(); }
const top = (len,sl,f,o={}) => (E,c,b) => { if (sl) { const s=sleeve(E,b,SL[sl],o.wide||0); E.fill(s,o.sc||c); if (o.cuff) E.each(E.M().box(0,34+SL[sl],48,2).and(s),()=>E.ramp(c).s); if (o.sf) o.sf(E,s,c); } const m=torso(E,b,len,o.wide||0); if (!sl) m.cut(E.M().box(20,35,8,o.low||1)); E.fill(m,c); if (f) f(E,c,m,b); };
const neckV = (E,skin) => E.dots([[22,35],[23,35],[24,35],[25,35],[23,36],[24,36]],skin);
const stripes = (c2,n=3) => (E,c,m) => E.each(m,(x,y)=>(y%n===0)?c2:null);
const motif = (rows,pal) => (E,c,m) => E.art(24-Math.ceil(rows[0].length/2),38,rows,pal);
const dress = (hem,flare,sl,f,o={}) => (E,c,b) => { const sk=[]; for (let y=43;y<=hem;y++) sk.push(Math.round(6+(y-43)*flare)); if (sl) E.fill(sleeve(E,b,SL[sl]),o.sc||c); const m=torso(E,b,43).or(E.M().rows(43,sk)); if (!sl) m.cut(E.M().box(20,35,8,1)); E.fill(m,c); for (let y=46;y<=hem;y++) E.on(m,[[20-((y-43)*flare/2|0),y],[27+((y-43)*flare/2|0),y]],E.ramp(c).s); if (f) f(E,c,m,b,hem); };
const belt = (col,y=43) => (E,c,m) => E.each(m,(x,yy)=>yy===y?col:null);
const plaid = (E,c,m) => E.each(m,(x,y)=>(x%4===1&&y%4===1)?E.ramp(c).l:(x%4===1||y%4===1)?E.ramp(c).s:null);
const sprinkle = (pal,k=13) => (E,c,m) => E.each(m,(x,y)=>{ const q=(x*5+y*9)%k; return q===0?pal[(x+y)%pal.length]:null; });
const glass = (E,c,m) => { const p=['#d8343f','#f4c03a','#2ea6a0','#5c86ee','#9a6fe0','#f58fbd']; E.each(m,(x,y)=>(x+y)%5===0||(x-y+60)%5===0?'#2b2d40':p[(((x+y)/5|0)*2+((x-y+60)/5|0))%6]); };
reg('top', [
 ['tee','T-shirt',0,top(47,'s')],
 ['tank','Tank top',0,top(47,0,null,{low:2})],
 ['longtee','Long-sleeve tee',0,top(47,'l')],
 ['stripe','Striped tee',0,top(47,'s',stripes('#f5f6fa'))],
 ['ringer','Ringer tee',0,top(47,'s',(E,c,m)=>E.dots([[21,35],[22,36],[23,36],[24,36],[25,36],[26,35]],'#f5f6fa'),{cuff:1})],
 ['crop','Crop top',0,top(40,'s')],
 ['button','Button-up shirt',0,top(47,'l',(E,c)=>{ E.dots([[22,35],[21,36],[25,35],[26,36]],E.ramp(c).l); for (let y=37;y<47;y++) E.set(24,y,y%3===0?'#ffffff':E.ramp(c).s); })],
 ['flannel','Flannel',0,top(47,'l',(E,c,m)=>{ plaid(E,c,m); for (let y=36;y<47;y++) E.set(24,y,E.ramp(c).o); },{sf:(E,s,c)=>plaid(E,c,s)})],
 ['hoodie','Hoodie',0,top(48,'l',(E,c,m)=>{ E.fill(E.M().rows(34,[7,7,5]),c); E.dots([[22,37],[22,38],[22,39],[25,37],[25,38]],'#ffffff'); E.each(E.M().rows(43,[4,5,5]),()=>E.ramp(c).s); },{cuff:1,wide:1})],
 ['sweater','Cozy sweater',0,top(48,'l',(E,c,m)=>{ E.each(m,(x,y)=>y>=47||(x+y*2)%5===0&&y>37?E.ramp(c).s:null); E.fill(E.M().rows(34,[4,4]),c); },{cuff:1,wide:1})],
 ['heart','Heart tee',0,top(47,'s',motif(['.h.h.','hhhhh','hhhhh','.hhh.','..h..'],{h:'#ffffff'}))],
 ['paw','Cat face tee',0,top(47,'s',motif(['k...k','kk.kk','kkkkk','kykyk','kkkkk','.kkk.'],{k:'#2b2d40',y:'#f4c03a'}))],
 ['sundress','Sundress',0,dress(52,.55,0,belt('#ffffff',42))],
 ['shirtdress','T-shirt dress',0,dress(51,.3,'s')],
 ['turtle','Turtleneck',2,top(47,'l',(E,c)=>E.fill(E.M().rows(33,[4,4,4]),c))],
 ['sailor','Sailor top',3,top(47,'l',(E,c)=>{ E.fill(E.M().poly([[17,35],[31,35],[25,41],[23,41]]),'#3563c9'); E.dots([[23,35],[24,35],[23,36],[24,36]],'#f5f6fa'); E.fill(E.M().box(22,40,4,2),'#d8343f'); })],
 ['star','Star tee',4,top(47,'s',motif(['..s..','sssss','.sss.','.s.s.'],{s:'#f4c03a'}))],
 ['tiedye','Tie-dye tee',5,top(47,'s',(E,c,m)=>{ const p=['#f58fbd','#f4c03a','#5cb8ee','#8bc34a','#7b4fc4']; E.each(m,(x,y)=>p[(Math.round(Math.hypot(x-24,y-41)))%5]); },{sf:(E,s)=>E.each(s,(x,y)=>['#f58fbd','#f4c03a','#5cb8ee','#8bc34a','#7b4fc4'][(Math.round(Math.hypot(x-24,y-41)))%5])})],
 ['dino','Dinosaur tee',7,top(47,'s',motif(['...ggg','...gwg','g..ggg','gggg..','.gggg.','.g..g.'],{g:'#3a9150',w:'#ffffff'}))],
 ['jersey','Gym jersey',8,top(47,'s',(E,c,m)=>{ E.each(m,(x,y)=>x<20||x>27?'#f5f6fa':null); E.art(22,39,['nnn','n.n','..n','.n.','.n.'],{n:'#f5f6fa'}); })],
 ['pinafore','Pinafore dress',10,dress(52,.5,'l',(E,c,m)=>{ E.each(E.M().box(17,35,14,5),()=>null); E.fill(E.M().rows(35,[5,5]),'#f5f6fa',{line:false}); E.dots([[19,35],[19,36],[28,35],[28,36]],E.ramp(c).b); },{sc:'#f5f6fa'})],
 ['polka','Polka dot dress',12,dress(53,.6,'s',(E,c,m)=>{ E.each(m,(x,y)=>x%4===0&&y%4===(x%8?0:2)?'#ffffff':null); belt('#2b2d40',43)(E,c,m); })],
 ['knit','Winter knit',15,top(48,'l',(E,c,m)=>{ E.each(m,(x,y)=>y===38||y===44?'#f5f6fa':y===41?(x%2?'#f5f6fa':null):(y===40||y===42)&&x%4===0?'#f5f6fa':null); E.fill(E.M().rows(34,[4,4]),c); },{cuff:1,wide:1})],
 ['stained','Stained glass top',18,top(47,'l',(E,c,m)=>{ glass(E,c,m); },{sf:(E,s,c)=>glass(E,c,s)})],
 ['gown','Ball gown',24,dress(59,.75,0,(E,c,m,b)=>{ E.each(m,(x,y)=>y>44&&(x*3+y*7)%17===0?'#ffffff':null); belt('#f4c03a',43)(E,c,m); })],
 ['sequin','Sequin gown',30,dress(59,.3,'l',(E,c,m)=>E.each(m,(x,y)=>(x+y)%2===0&&(x*7+y*3)%5<2?E.ramp(c).l:(x*3+y)%7===0?'#ffffff':null))],
 ['galaxy','Galaxy top',42,top(48,'l',(E,c,m)=>{ E.each(m,(x,y)=>['#2b2360','#3b2f86','#5a3fa8'][(x+y>>2)%3]); sprinkle(['#ffffff','#f4c03a','#f58fbd'],9)(E,c,m); },{sf:(E,s)=>{ E.each(s,()=>'#2b2360'); sprinkle(['#ffffff','#f58fbd'],9)(E,0,s); },wide:1})],
 ['aurora','Aurora gown',70,dress(59,.75,'l',(E,c,m)=>{ E.each(m,(x,y)=>['#35d0a8','#3fb6d8','#6f7df0','#b06bf0','#f285d8'][Math.max(0,Math.min(4,(y-35+Math.round(2*Math.sin(x/2)))/5|0))]); sprinkle(['#ffffff'],15)(E,c,m); })]
]);
list.top.forEach(t => { if (/dress|gown|sequin|polka|pinafore|aurora/.test(t.id)) t.dress = true; });

const legs = (E,b,y1,wide=0,fl=0) => { const m=E.M(); for (let y=47;y<=y1;y++) { const w=wide+(fl&&y>52?Math.round((y-52)*fl):0); m.box(b.lx-w,y,b.lw+w*1+0,1); } m.mir(); return m; };
const pants = (y1,f,o={}) => (E,c,b) => { const m=E.M().rows(45,[6,6,b.lw>5?7:6,b.lw>5?7:6].map(v=>v+(o.wide?1:0))).or(legs(E,b,y1,o.wide||0,o.fl)); E.fill(m,c); if (f) f(E,c,m,b); };
const skirt = (hem,flare,f) => (E,c,b) => { const r=[]; for (let y=44;y<=hem;y++) r.push(Math.round(6+(y-44)*flare)); const m=E.M().rows(44,r); E.fill(m,c); if (f) f(E,c,m,b,hem); };
const pleat = (E,c,m) => E.each(m,(x,y)=>y>45&&x%3===0?E.ramp(c).s:null);
reg('bot', [
 ['jeans','Jeans',0,pants(57,(E,c,m)=>E.on(m,[[19,48],[20,49],[28,48],[27,49]],E.ramp(c).l))],
 ['shorts','Shorts',0,pants(51)],
 ['leggings','Leggings',0,pants(58)],
 ['joggers','Joggers',0,pants(57,(E,c,m)=>E.each(m,(x,y)=>y>=56?E.ramp(c).s:null),{wide:1})],
 ['skirt','Skirt',0,skirt(51,.5)],
 ['pleated','Pleated skirt',0,skirt(51,.7,pleat)],
 ['midi','Midi skirt',0,skirt(56,.45)],
 ['cargo','Cargo pants',0,pants(57,(E,c,m,b)=>{ E.fill(E.M().box(b.lx-1,50,3,3).mir(),c); },{wide:1})],
 ['rolled','Rolled jeans',3,pants(55,(E,c,m)=>E.each(m,(x,y)=>y>=54?E.ramp(c).l:null))],
 ['plaidskirt','Plaid skirt',5,skirt(51,.7,plaid)],
 ['flares','Flared jeans',7,pants(59,null,{fl:.45})],
 ['stripepants','Striped trousers',9,pants(57,(E,c,m)=>E.each(m,(x,y)=>x%3===0&&y>46?'#f5f6fa':null))],
 ['overshorts','Hiking shorts',11,pants(52,(E,c,m)=>{ E.each(m,(x,y)=>y===45?'#8f5a36':null); E.set(23,45,'#f4c03a'); E.set(24,45,'#f4c03a'); },{wide:1})],
 ['tutu','Tutu',13,(E,c,b)=>{ const m=E.M().rows(44,[6,9,12,13,13,12]); E.fill(m,c); E.each(m,(x,y)=>(x+y)%3===0?E.ramp(c).l:null); }],
 ['camo','Camo pants',17,pants(57,(E,c,m)=>E.each(m,(x,y)=>{ const q=(Math.sin(x*1.3+y*.7)+Math.sin(y*1.1-x*.4)); return q>.8?E.ramp(c).s:q<-.9?E.ramp(c).o:null; }),{wide:1})],
 ['wrap','Flower skirt',21,skirt(57,.55,sprinkle(['#ffffff','#f4c03a','#f58fbd'],11))],
 ['sparkle','Sparkle pants',27,pants(58,(E,c,m)=>E.each(m,(x,y)=>(x*5+y*3)%8===0?'#ffffff':(x+y)%3===0?E.ramp(c).l:null))],
 ['lava','Lava pants',38,pants(57,(E,c,m)=>E.each(m,(x,y)=>{ const q=Math.sin(x*1.7)+Math.sin(y*.9+x); return q>.7?'#f4c03a':q>0?'#ef7d2d':'#3a1f2b'; }))],
 ['rainbow','Rainbow skirt',48,skirt(55,.6,(E,c,m)=>E.each(m,(x,y)=>y>44?['#d8343f','#ef7d2d','#f4c03a','#3a9150','#3563c9','#7b4fc4'][(y-45)/2|0]:null))]
]);

const shoe = (h,f,o={}) => (E,c,b) => { const x=b.lx, w=b.lw; const m=E.M().box(x,60-h,w,h); m.box(x-1-(o.wide||0),59,w+1+(o.wide||0),3); m.mir(); E.fill(m,c); if (o.sole!==0) E.each(E.M().box(0,61,48,1).and(m),()=>o.sole||'#f5f6fa'); if (f) f(E,c,m,b); };
reg('shoe', [
 ['sneakers','Sneakers',0,shoe(2,(E,c,m,b)=>E.on(m,[[b.lx+1,59],[b.lx+3,59],[46-b.lx,59],[44-b.lx,59]],'#ffffff'))],
 ['hightops','High-tops',0,shoe(5,(E,c,m,b)=>E.on(m,[56,58].flatMap(y=>[[b.lx+2,y],[b.lx+3,y],[45-b.lx,y],[44-b.lx,y]]),'#ffffff'))],
 ['boots','Boots',0,shoe(7,(E,c,m)=>E.each(E.M().box(0,53,48,1).and(m),()=>E.ramp(c).l),{sole:'#3b2a2a'})],
 ['flats','Flats',0,shoe(1,null,{sole:0})],
 ['sandals','Sandals',0,(E,c,b)=>{ E.each(E.M().box(b.lx-1,61,b.lw+1,1).mir(),()=>E.ramp(c).s); E.each(E.M().box(b.lx-1,59,b.lw+1,1).mir(),()=>c); E.each(E.M().box(b.lx+2,57,1,3).mir(),()=>c); }],
 ['rain','Rain boots',4,shoe(8,(E,c,m,b)=>{ E.each(E.M().box(0,52,48,2).and(m),()=>E.ramp(c).l); E.on(m,[[b.lx+1,56],[b.lx+1,57]],'#ffffff'); },{sole:'#4c5168'})],
 ['socks','Loafers and socks',6,(E,c,b)=>{ E.fill(E.M().box(b.lx,53,b.lw,6).mir(),'#f5f6fa'); shoe(1,null,{sole:'#2b2d40'})(E,c,b); }],
 ['cowboy','Cowboy boots',11,shoe(8,(E,c,m,b)=>{ E.on(m,[[b.lx+2,54],[b.lx+1,55],[b.lx+3,55],[b.lx+2,56],[45-b.lx,54],[46-b.lx,55],[44-b.lx,55],[45-b.lx,56]],'#f5f6fa'); },{sole:'#3b2a2a'})],
 ['skates','Roller skates',16,(E,c,b)=>{ shoe(6,null,{sole:0})(E,c,b); E.fill(E.M().px([[b.lx,62],[b.lx+1,62],[b.lx+b.lw-2,62],[b.lx+b.lw-1,62]]).mir(),'#f4c03a',{line:false}); E.each(E.M().box(0,55,48,1).and(E.M().box(b.lx,55,b.lw,1).mir()),()=>'#ffffff'); }],
 ['platform','Platform boots',22,shoe(9,(E,c,m,b)=>{ E.each(E.M().box(0,60,48,2).and(m),()=>'#2b2d40'); [53,55,57].forEach(y=>E.on(m,[[b.lx+2,y],[45-b.lx,y]],'#f4c03a')); },{sole:'#2b2d40',wide:1})],
 ['winged','Winged boots',35,(E,c,b)=>{ E.fill(E.M().poly([[b.lx+1,59],[b.lx-7,57],[b.lx-4,55.5],[b.lx-9,52],[b.lx-5,51.5],[b.lx-8,47],[b.lx+1,53]]).mir(),'#ffffff'); shoe(7,null,{sole:'#f4c03a'})(E,c,b); }],
 ['glass','Crystal slippers',55,shoe(2,(E,c,m,b)=>{ E.each(m,(x,y)=>(x+y)%2?'#bfeaff':'#e6f8ff'); E.on(m,[[b.lx+1,59],[46-b.lx,59]],'#ffffff'); },{sole:'#8fd0f0'})]
]);

/* jackets go over the top, open at the front */
const coat = (len,sl,f,o={}) => (E,c,b) => { if (sl) { const s=sleeve(E,b,SL[sl],1); E.fill(s,o.sc||c); if (o.cuff) E.each(E.M().box(0,45,48,2).and(s),()=>o.cuff); if (o.sf) o.sf(E,s,c); } const g=o.gap===undefined?3:o.gap, m=torso(E,b,len,1); if (len>47) m.or(E.M().rows(47,new Array(len-46).fill(8))); if (g) m.cut(E.M().box(24-g,34,g*2,30)); E.fill(m,c); if (f) f(E,c,m,b); };
reg('over', [
 ['none','None',0,null],
 ['denim','Denim jacket',0,coat(45,'l',(E,c,m)=>{ E.on(m,[[18,39],[19,39],[20,39],[28,39],[29,39],[30,39]],E.ramp(c).l); E.on(m,[[20,42],[20,45],[27,42]],'#f4c03a'); })],
 ['cardigan','Cardigan',0,coat(49,'l',(E,c,m)=>E.on(m,[[20,40],[20,43],[20,46]],'#ffffff'),{cuff:'#ffffff'})],
 ['vest','Explorer vest',2,coat(47,0,(E,c,m)=>{ E.on(m,[[17,39],[18,39],[19,39],[29,39],[30,39],[17,43],[18,43],[19,43],[29,43],[30,43]],E.ramp(c).o); })],
 ['bomber','Bomber jacket',4,coat(46,'l',(E,c,m)=>E.each(m,(x,y)=>y>=45?E.ramp(c).o:null),{cuff:'#2b2d40'})],
 ['raincoat','Raincoat',6,coat(52,'l',(E,c,m)=>{ E.fill(E.M().rows(34,[7,7,5]),c); for (const y of [39,43,47]) E.set(24,y,'#ffffff'); },{gap:0})],
 ['varsity','Varsity jacket',8,coat(46,'l',(E,c,m)=>{ E.each(m,(x,y)=>y>=45?(y%2?'#f5f6fa':c):null); E.art(18,38,['g','g','gg'],{g:'#f4c03a'}); },{sc:'#f5f6fa'})],
 ['puffer','Puffer vest',10,coat(47,0,(E,c,m)=>E.each(m,(x,y)=>(y-35)%3===2?E.ramp(c).s:(y-35)%3===0?E.ramp(c).l:null),{gap:1})],
 ['leather','Leather jacket',12,coat(45,'l',(E,c,m)=>{ E.on(m,[[20,37],[19,38],[27,37],[28,38]],'#c9cfdf'); for (let y=39;y<45;y++) E.on(m,[[20,y]],y%2?'#c9cfdf':E.ramp(c).o); })],
 ['lab','Professor coat',16,coat(55,'l',(E,c,m)=>{ E.on(m,[[18,41],[19,41],[28,46],[29,46],[18,46],[19,46]],E.ramp(c).s); E.set(19,39,'#d8343f'); E.set(18,39,'#3563c9'); })],
 ['parka','Fur-trim parka',19,coat(50,'l',(E,c,m)=>{ const f=E.M().rows(33,[8,9,8]); E.fill(f,'#f3e4c8'); E.each(f,(x,y)=>(x+y)%3===0?'#d9b88a':null); E.each(m,(x,y)=>y>=49?'#f3e4c8':null); },{gap:1,cuff:'#f3e4c8'})],
 ['kimono','Flower robe',23,coat(55,'l',(E,c,m)=>{ sprinkle(['#ffffff','#f58fbd'],12)(E,c,m); E.each(E.M().box(16,42,16,3),()=>'#2b2d40'); },{gap:1,sf:(E,s,c)=>sprinkle(['#ffffff','#f58fbd'],12)(E,c,s)})],
 ['cape','Traveler’s cape',26,(E,c,b)=>{ E.fill(E.M().rows(34,[7,9,10]),c); E.set(23,36,'#f4c03a'); E.set(24,36,'#f4c03a'); },{back:(E,c)=>{ const m=E.M().poly([[16,34],[32,34],[40,57],[8,57]]); E.fill(m,c,{deep:1}); strands(E,m,c,[13,17,30,34],42,57); }}],
 ['champ','Champion coat',50,coat(56,'l',(E,c,m)=>{ E.fill(E.M().rows(34,[8,9]),'#ffffff'); E.each(m,(x,y)=>y>=55||x===20||x===27?'#f4c03a':null); E.fill(E.M().box(14,36,3,2).mir(),'#f4c03a'); },{cuff:'#f4c03a'})],
 ['star','Starlight cloak',80,(E,c,b)=>{ E.fill(E.M().rows(34,[7,9,11,11]),'#3b2f86'); E.art(22,35,['.yy.','yyyy','.yy.'],{y:'#ffe98a'}); },{back:(E,c)=>{ const m=E.M().poly([[15,34],[33,34],[43,60],[5,60]]); E.fill(m,'#2b2360',{deep:1}); E.each(m,(x,y)=>y>56?'#f4c03a':(x*7+y*11)%23===0?'#ffffff':(x*3+y*5)%31===0?'#f58fbd':null); }}]
]);

/* hats; hide = how far down the hair's volume is squashed under the hat */
const brimCap = (E,c,o) => { const m=E.M().rows(8,[6,9,11,13,13,14,14,14,14]); E.fill(m,c); return m; };
reg('hat', [
 ['none','None',0,null],
 ['cap','Baseball cap',0,(E,c)=>{ const m=brimCap(E,c); E.each(m,(x,y)=>x>=19&&x<=28&&y>9?'#f5f6fa':null); E.fill(E.M().rows(17,[12,13,11]),c); E.set(23,7,E.ramp(c).o); E.set(24,7,E.ramp(c).o); },{hide:17}],
 ['beanie','Beanie',0,(E,c)=>{ const m=E.M().rows(7,[6,9,11,12,13,14,14,14]); E.fill(m,c); E.each(m,(x,y)=>x%3===0?E.ramp(c).s:null); E.fill(E.M().rows(15,[14,14,14,14]),E.ramp(c).l); },{hide:17}],
 ['bow','Hair bow',0,(E,c)=>{ E.fill(E.M().poly([[24,9],[16,4],[16,15]]).mir(),c); E.fill(E.M().box(22,7,4,5),c); }],
 ['band','Headband',0,(E,c)=>{ const m=E.M().rows(12,[12,13,13]); m.cut(E.M().rows(15,[14])); E.fill(E.M().poly([[11,19],[12,13],[17,10],[31,10],[36,13],[37,19],[35,19],[34,15],[30,12.5],[18,12.5],[14,15],[13,19]]),c); }],
 ['bucket','Bucket hat',2,(E,c)=>{ E.fill(E.M().rows(7,[9,11,12,12,12,12]),c); const b=E.M().rows(13,[13,15,17,18,18]); E.fill(b,c); E.each(b,(x,y)=>y===15?E.ramp(c).s:null); },{hide:17}],
 ['catears','Cat ears',3,(E,c)=>{ E.fill(E.M().poly([[12,14],[12,2],[21,10]]).mir(),c); E.fill(E.M().poly([[14,11],[14,6],[18,10]]).mir(),'#f9a8c8',{line:false}); }],
 ['beret','Beret',5,(E,c)=>{ E.fill(E.M().ell(22,10.5,16,6.5),c,{deep:1}); E.fill(E.M().box(21,2,2,3),c); },{hide:13}],
 ['visor','Sun visor',6,(E,c)=>{ E.fill(E.M().rows(14,[14,14]),'#f5f6fa'); E.fill(E.M().rows(16,[14,16,15]),c); }],
 ['straw','Straw hat',7,(E,c)=>{ const s='#eac477'; E.fill(E.M().rows(5,[8,10,11,11,11,11,11]),s); E.fill(E.M().rows(11,[11,11]),c); const b=E.M().rows(13,[18,20,20,17]); E.fill(b,s); E.each(b,(x,y)=>(x+y)%3===0?'#c99a4a':null); },{hide:16}],
 ['flowers','Flower crown',9,(E,c)=>{ E.each(E.M().rows(14,[13,13]),()=>'#3a9150'); [[12,15],[17,13],[23,12],[29,13],[34,15]].forEach(([x,y],i)=>{ const k=[c,'#ffffff',c,'#f4c03a',c][i]; E.fill(E.M().ell(x+.5,y+.5,2.6,2.5),k); E.set(x,y,i===3?'#8f5a36':'#f4c03a'); }); }],
 ['phones','Headphones',10,(E,c)=>{ E.fill(E.M().poly([[10,24],[10,14],[16,7],[32,7],[38,14],[38,24],[36,24],[36,15],[31,9.5],[17,9.5],[12,15],[12,24]]),'#4c5168'); E.fill(E.M().box(8,21,4,8).mir(),c); }],
 ['party','Party hat',12,(E,c)=>{ const m=E.M().poly([[24,-2],[32,13],[16,13]]); E.fill(m,c); E.each(m,(x,y)=>(x+y)%5===0?'#ffffff':null); E.fill(E.M().ell(24,1.5,2.6,2.5),'#f4c03a'); }],
 ['santa','Snow day hat',13,(E,c)=>{ E.fill(E.M().poly([[12,14],[16,5],[26,2],[37,6],[40,14],[36,12],[36,15]]),c); E.fill(E.M().ell(40,15.5,3,3),'#ffffff'); E.fill(E.M().rows(13,[14,14,14,14]),'#ffffff'); },{hide:15}],
 ['cowboy','Cowboy hat',14,(E,c)=>{ E.fill(E.M().poly([[15,14],[16,4],[21,3],[24,6],[27,3],[32,4],[33,14]]),c); E.fill(E.M().rows(11,[9,9]),'#3b2a2a'); E.fill(E.M().poly([[3,9],[9,13],[39,13],[45,9],[43,15],[36,18],[12,18],[5,15]]),c); },{hide:16}],
 ['antlers','Antlers',15,(E,c)=>{ E.fill(E.M().poly([[16,13],[12,8],[6,7],[4,1],[7,4],[9,0],[11,5],[14,2],[14,7],[19,12]]).mir(),'#8f5a36'); }],
 ['explorer','Expedition helmet',17,(E,c)=>{ const k='#d9b88a'; E.fill(E.M().rows(6,[7,10,12,13,13,14,14,14]),c==='#f5f6fa'?k:c); E.fill(E.M().rows(14,[17,18,16]),c==='#f5f6fa'?k:c); E.fill(E.M().ell(24,10.5,3.5,3.3),'#fff3b0'); },{hide:16}],
 ['wizard','Wizard hat',20,(E,c)=>{ const m=E.M().poly([[14,14],[20,4],[25,-4],[34,-2],[30,4],[34,14]]); E.fill(m,c); E.art(21,7,['.y.','yyy','.y.'],{y:'#ffe98a'}); E.set(28,4,'#ffe98a'); E.set(29,10,'#ffe98a'); E.fill(E.M().rows(13,[17,21,20,14]),c); },{hide:16}],
 ['dinohood','Dinosaur hood',22,(E,c)=>{ E.fill(E.M().poly([[19,9],[20,3],[23,6],[24,-1],[27,6],[30,2],[30,9]]),'#f4c03a'); const m=E.M().rows(7,[8,11,13,14,15,...new Array(21).fill(15),14,12]).cut(E.M().ell(24,25,11.6,10)); E.fill(m,c,{deep:1}); E.fill(E.M().ell(15,11,2.2,2.2).mir(),'#ffffff'); E.dots([[15,11],[32,11]],'#2b2d40'); for (let x=14;x<34;x+=3) E.set(x,16,'#ffffff'); },{hide:33}],
 ['tiara','Tiara',25,(E,c)=>{ E.fill(E.M().poly([[14,15],[14,10],[18,12],[20,7],[23,10],[24,4],[25,10],[28,7],[30,12],[34,10],[34,15]]),'#f4d160'); E.fill(E.M().box(23,9,2,3),c); E.dots([[18,13],[29,13]],c); }],
 ['tophat','Top hat',28,(E,c)=>{ E.fill(E.M().rows(-2,new Array(16).fill(10)),c); E.fill(E.M().rows(10,[10,10]),'#d6407f'); E.fill(E.M().rows(13,[16,17,15]),c); },{hide:16}],
 ['astro','Space helmet',33,(E,c)=>{ const r=E.M().ell(24,21,19,18).cut(E.M().ell(24,22,15.5,14)); E.fill(r,'#f5f6fa'); E.each(E.M().ell(24,22,15.5,14),(x,y,k)=>(x+y>27&&x+y<31)||(x+y===33)?(k?mix(k,'#ffffff',.6):'#dff2ff'):k?null:'#cfe6ff55'); E.fill(E.M().box(3,20,4,7).mir(),c); },{hide:10}],
 ['halo','Halo',40,(E,c)=>{ E.fill(E.M().ell(24,3.5,10,3.5).cut(E.M().ell(24,3.5,6.5,1.4)),'#ffe98a'); }],
 ['crown','Champion crown',60,(E,c)=>{ E.fill(E.M().poly([[13,15],[11,3],[17,8],[20,1],[24,7],[28,1],[31,8],[37,3],[35,15]]),'#f4c03a'); E.fill(E.M().box(23,10,2,3),c); E.dots([[17,12],[30,12]],'#5cb8ee'); for (let x=14;x<34;x++) E.set(x,15,'#b8801a'); }],
 ['comet','Comet crown',90,(E,c)=>{ [[10,9],[16,4],[24,1],[32,4],[38,9]].forEach(([x,y],i)=>E.art(x-2,y-2,['..w..','..w..','wwwww','.www.','.w.w.'],{w:i%2?'#8fe3ff':'#ffe98a'})); E.fill(E.M().poly([[12,17],[13,13],[18,10],[30,10],[35,13],[36,17],[33,15],[29,12.5],[19,12.5],[15,15]]),'#c9b8ff'); }]
]);

reg('face', [
 ['none','None',0,null],
 ['round','Round glasses',0,(E,c)=>{ for (const x of [17,30]) { const m=E.M().ell(x+.5,26.5,4.6,4.6).cut(E.M().ell(x+.5,26.5,3.5,3.5)); E.each(m,()=>c); } E.dots([[22,26],[23,25],[24,25],[25,26],[12,25],[35,25]],c); }],
 ['square','Square glasses',0,(E,c)=>{ for (const x of [13,26]) E.each(E.M().box(x,23,9,7).cut(E.M().box(x+1,24,7,5)),()=>c); E.dots([[22,25],[23,25],[24,25],[25,25],[12,24],[35,24]],c); }],
 ['shades','Sunglasses',0,(E,c)=>{ for (const x of [13,26]) { E.fill(E.M().rows(24,[4,4,4,3],x+4),c==='#f5f6fa'?'#2b2d40':c); E.dots([[x+2,24],[x+1,25]],'#ffffff'); } E.dots([[22,24],[23,24],[24,24],[25,24]],'#2b2d40'); }],
 ['stars','Star stickers',3,(E,c)=>{ for (const x of [15,30]) E.art(x,28,['.s.','sss','s.s'],{s:c==='#f5f6fa'?'#f4c03a':c}); }],
 ['bandage','Bandage',5,(E)=>{ E.art(21,28,['.bbbb.','bbwwbb','.bbbb.'],{b:'#d99b6a',w:'#fff3df'}); }],
 ['heartglass','Heart glasses',8,(E,c)=>{ for (const x of [13,26]) { const m=E.M().art(x,23,['.hh.hh.','hhhhhhh','hhhhhhh','.hhhhh.','..hhh..','...h...']); E.fill(m,c==='#f5f6fa'?'#f58fbd':c); E.dots([[x+1,24],[x+2,24]],'#ffffff'); } E.dots([[21,25],[22,25],[23,25],[24,25],[25,25]],'#2b2d40'); }],
 ['whiskers','Whisker paint',11,(E)=>{ E.dots([[12,28],[13,28],[14,28],[12,30],[13,30],[14,30],[33,28],[34,28],[35,28],[33,30],[34,30],[35,30],[23,28],[24,28]],'#4c3040'); }],
 ['goggles','Flight goggles',18,(E,c)=>{ E.each(E.M().rows(18,[13,13]),()=>'#5a3a2a'); for (const x of [18.5,29.5]) { E.fill(E.M().ell(x,18.5,4.5,3.6),'#c98a12'); E.fill(E.M().ell(x,18.5,3,2.2),c==='#f5f6fa'?'#8fd0f0':c,{line:false}); } }],
 ['monocle','Monocle',29,(E,c)=>{ E.each(E.M().ell(30.5,26.5,4.6,4.6).cut(E.M().ell(30.5,26.5,3.5,3.5)),()=>'#f4c03a'); for (let y=30;y<37;y++) E.set(34,y,y%2?'#f4c03a':'#b8801a'); }],
 ['gems','Face gems',45,(E,c)=>{ E.dots([[14,22],[33,22],[13,24],[34,24],[16,30],[31,30]],'#ff8fd0'); E.dots([[14,23],[33,23],[18,30],[29,30]],'#fff3b0'); E.dots([[23,19],[24,19],[23,20],[24,20]],c==='#f5f6fa'?'#f58fbd':c); }]
]);
reg('neck', [
 ['none','None',0,null],
 ['scarf','Scarf',0,(E,c)=>{ E.fill(E.M().rows(33,[8,9,8]),c); const t=E.M().box(27,36,4,9); E.fill(t,c); E.each(t,(x,y)=>y===42||y===40?E.ramp(c).l:null); }],
 ['bandana','Bandana',0,(E,c)=>{ E.fill(E.M().poly([[16,34],[32,34],[24,42]]),c); E.dots([[21,36],[26,36],[24,38]],'#ffffff'); }],
 ['necklace','Necklace',2,(E,c)=>{ E.dots([[20,35],[21,36],[22,37],[25,37],[26,36],[27,35]],'#f4c03a'); E.fill(E.M().box(23,37,2,2),c); }],
 ['bowtie','Bow tie',4,(E,c)=>{ E.fill(E.M().poly([[24,36.5],[19,34],[19,39]]).mir(),c); E.set(23,36,E.ramp(c).o); E.set(24,36,E.ramp(c).o); }],
 ['tie','Necktie',7,(E,c)=>{ E.fill(E.M().poly([[22,35],[26,35],[25,37],[26.5,43],[24,45],[21.5,43],[23,37]]),c); }],
 ['pearls','Pearls',13,(E)=>{ [[18,35],[20,36],[22,37],[25,37],[27,36],[29,35]].forEach(([x,y])=>{ E.set(x,y,'#ffffff'); E.set(x+1,y,'#e6dcec'); }); }],
 ['lei','Flower garland',16,(E,c)=>{ [[17,35],[19,38],[22,40],[26,40],[29,38],[31,35]].forEach(([x,y],i)=>{ E.fill(E.M().ell(x,y+.5,2,2),i%2?'#ffffff':c); E.set(x,y,'#f4c03a'); }); }],
 ['medal','Gold medal',21,(E,c)=>{ E.each(E.M().poly([[19,35],[21,35],[25,41],[23,41]]).mir(),()=>c); E.fill(E.M().ell(24,42.5,3,3),'#f4c03a'); E.set(23,42,'#fff3b0'); }],
 ['boa','Feather boa',31,(E,c)=>{ const m=E.M(); [[14,36],[17,34],[21,36],[27,36],[31,34],[34,36],[13,40],[12,45],[35,40],[36,45],[13,50],[35,50]].forEach(([x,y])=>m.ell(x,y,2.9,2.9)); E.fill(m,c); E.each(m,(x,y)=>(x*3+y*5)%7===0?E.ramp(c).l:null); }]
]);
const strapY = [35,36,37,38,39,40,41,42,43,44];
reg('bag', [
 ['none','None',0,null],
 ['backpack','Backpack',0,(E,c,b)=>{ const m=E.M().box(18,35,2,10).mir(); E.fill(m,c); },{back:(E,c)=>E.fill(E.M().rows(34,[9,11,11,11,11,11,11,11,11,11,11,11,10]),c,{deep:1})}],
 ['satchel','Crossbody bag',0,(E,c,b)=>{ strapY.forEach((y,i)=>E.dots([[17+i*1.2|0,y],[18+i*1.2|0,y]],E.ramp(c).o)); E.fill(E.M().box(28,44,8,7),c); E.fill(E.M().box(28,44,8,3),c); E.set(32,47,'#f4c03a'); }],
 ['belt','Belt bag',3,(E,c)=>{ E.each(E.M().rows(45,[7]),()=>E.ramp(c).o); E.fill(E.M().rows(44,[4,5,5,4]),c); E.dots([[21,45],[22,45],[23,45],[24,45],[25,45]],'#f5f6fa'); }],
 ['catpack','Cat backpack',9,(E,c)=>{ E.fill(E.M().box(18,35,2,10).mir(),c); },{back:(E,c)=>{ E.fill(E.M().poly([[10,36],[9,28],[16,33]]).mir(),c); E.fill(E.M().rows(33,[12,14,14,14,14,14,14,14,14,14,13,12]),c,{deep:1}); }}],
 ['butterfly','Butterfly wings',19,null,{back:(E,c)=>{ const m=E.M().ell(9,30,8,9).ell(11,45,6.5,7).mir(); E.fill(m,c,{deep:1}); const i=E.M().ell(8.5,29,4,5).ell(11,45,3,3.5).mir(); E.fill(i,E.ramp(c).l,{line:false}); E.dots([[4,24],[43,24],[3,30],[44,30],[8,49],[39,49]],'#ffffff'); }}],
 ['jetpack','Jetpack',34,(E,c)=>{ E.fill(E.M().box(18,35,2,10).mir(),'#4c5168'); },{back:(E,c)=>{ E.fill(E.M().poly([[8,51],[12,51],[10,61]]).mir(),'#ef7d2d'); E.fill(E.M().poly([[9,51],[11,51],[10,57]]).mir(),'#ffe98a',{line:false}); const m=E.M().box(7,32,6,18).ell(10,32,3,4).mir(); E.fill(m,c,{deep:1}); E.each(m,(x,y)=>y===36||y===47?'#f5f6fa':null); E.fill(E.M().box(12,38,24,4),'#4c5168'); }}],
 ['angel','Feather wings',44,null,{back:(E,c)=>{ const m=E.M().poly([[20,42],[12,45],[1,41],[-5,31],[-6,16],[-1,23],[2,17],[5,25],[9,23],[12,30],[19,36]]).mir(); E.fill(m,'#ffffff',{deep:1}); E.each(m,(x,y)=>(Math.min(x,47-x)+y*2)%7===0?'#c9d4f0':null); }}],
 ['dragon','Dragon wings',65,null,{back:(E,c)=>{ const m=E.M().poly([[20,40],[14,32],[8,15],[-2,6],[-5,14],[-7,32],[-2,29],[1,40],[6,36],[10,46],[15,42]]).mir(); E.fill(m,c,{deep:1}); for (let i=0;i<14;i++) E.on(m,[[18-i,38-i*1.4|0],[47-(18-i),38-i*1.4|0],[14-i*.7|0,36+i*.6|0],[47-(14-i*.7|0),36+i*.6|0]],E.ramp(c).o); }}]
]);
const stick = (E,x,y0,y1,c='#8f5a36') => E.fill(E.M().box(x,y0,2,y1-y0),c);
reg('hold', [
 ['none','Nothing',0,null],
 ['flower','Flower',0,(E,c)=>{ stick(E,35,41,51,'#3a9150'); for (const [x,y] of [[33,37],[38,37],[35.5,34.5],[35.5,40]]) E.fill(E.M().ell(x+.5,y+.5,2.3,2.3),c); E.fill(E.M().ell(36,38,1.8,1.8),'#f4c03a',{line:false}); }],
 ['book','Field guide',0,(E,c)=>{ E.fill(E.M().box(32,41,10,10),c); E.fill(E.M().box(34,50,8,2),'#f5f6fa',{line:false}); E.art(35,43,['.ww.','wwww','.ww.'],{w:'#fff3b0'}); }],
 ['boba','Bubble tea',2,(E,c)=>{ E.set(37,38,'#d6407f'); E.set(37,39,'#d6407f'); E.set(37,40,'#d6407f'); E.fill(E.M().poly([[33,42],[41,42],[40,52],[34,52]]),c==='#f5f6fa'?'#d9b88a':c); E.fill(E.M().box(33,41,8,2),'#ffffff'); E.dots([[35,50],[37,50],[39,50],[36,48],[38,48]],'#3b2a2a'); }],
 ['net','Bug net',4,(E,c)=>{ stick(E,38,22,56); const m=E.M().ell(45,16,8,8); E.fill(m.cut(E.M().ell(45,16,6,6)),'#c9cfdf'); E.each(E.M().ell(45,16,6,6),(x,y)=>(x+y)%2?'#ffffff':null); }],
 ['icecream','Ice cream',6,(E,c)=>{ E.fill(E.M().poly([[33,42],[40,42],[36.5,52]]),'#d9a05a'); E.fill(E.M().ell(36.5,39,4.2,4),c); E.fill(E.M().ell(36.5,34.5,3,3),'#fff3df'); E.set(36,31,'#d8343f'); E.set(37,31,'#d8343f'); }],
 ['camera','Camera',8,(E,c)=>{ E.fill(E.M().box(31,42,12,8).box(34,40,5,2),c==='#f5f6fa'?'#4c5168':c); E.fill(E.M().ell(37,46,3,3),'#2b2d40'); E.set(36,45,'#8fd0f0'); E.set(41,43,'#f4c03a'); }],
 ['balloon','Balloon',10,(E,c)=>{ for (let y=24;y<48;y++) E.set(36+Math.round((48-y)/4),y,'#f5f6fa'); const m=E.M().ell(46,14,7.5,9); E.fill(m,c,{deep:1}); E.dots([[42,10],[42,11],[43,9]],'#ffffff'); E.fill(E.M().box(45,24,2,1),c); }],
 ['umbrella','Umbrella',12,(E,c)=>{ stick(E,38,10,50,'#c9cfdf'); const m=E.M().ell(39,9,17,12).cut(E.M().box(0,9,60,20)); E.fill(m,c,{deep:1}); strands(E,m,c,[30,35,43,48],-1,9); }],
 ['lantern','Lantern',14,(E,c)=>{ E.fill(E.M().box(34,49,7,9),'#ffe98a'); E.fill(E.M().box(33,48,9,2),'#4c5168'); E.fill(E.M().box(33,57,9,2),'#4c5168'); E.dots([[35,47],[36,46],[37,46],[38,46],[39,47]],'#4c5168'); E.fill(E.M().box(36,52,3,4),'#ef7d2d',{line:false}); }],
 ['wand','Star wand',18,(E,c)=>{ stick(E,35,38,53,'#f5f6fa'); E.fill(E.M().art(30,27,['.....s.....','....sss....','....sss....','sssssssssss','.sssssssss.','..sssssss..','..sssssss..','.ssss.ssss.','.ss.....ss.']),'#ffd84d'); }],
 ['bouquet','Bouquet',22,(E,c)=>{ E.fill(E.M().poly([[31,42],[43,42],[38,54],[36,54]]),'#f5f6fa'); [[32,40],[36,37],[41,40],[34,36],[39,36],[37,41]].forEach(([x,y],i)=>{ E.fill(E.M().ell(x,y,2.7,2.7),[c,'#ffffff','#f4c03a','#f58fbd',c,'#7b4fc4'][i]); E.set(x,y,'#fff3b0'); }); }],
 ['telescope','Spyglass',26,(E,c)=>{ E.fill(E.M().poly([[31,50],[33,52],[40,45],[37,42]]),'#c98a12'); E.fill(E.M().poly([[37,42],[40,45],[46,39],[42,35]]),c); }],
 ['staff','Crystal staff',36,(E,c)=>{ stick(E,39,16,60,'#8f5a36'); E.fill(E.M().poly([[40,0],[46,8],[40,18],[34,8]]),c==='#f5f6fa'?'#8fe3ff':c,{deep:1}); E.dots([[38,6],[39,4],[37,8]],'#ffffff'); }],
 ['trophy','Trophy',52,(E,c)=>{ E.fill(E.M().box(30,37,14,3).box(30,37,2,6).box(42,37,2,6),'#c98a12'); E.fill(E.M().rows(36,[5,5,5,5,4,3,2,1,1,3],37),'#f4c03a'); E.dots([[34,38],[34,39],[34,40]],'#fff3b0'); E.fill(E.M().box(33,47,8,4),'#4c5168'); }],
 ['rainbowflag','Rainbow flag',5,(E)=>{ stick(E,38,12,56,'#c9cfdf'); const m=E.M().box(40,13,14,12); E.fill(m,'#d8343f'); E.each(m,(x,y)=>['#d8343f','#ef7d2d','#f4c03a','#3a9150','#3563c9','#7b4fc4'][(y-13)/2|0]); }]
]);

/* ---------- face ---------- */
const EYES = {
  round: (E,c) => { for (const [x,d] of [[16,1],[29,1]]) { E.dots([[x,23],[x+1,23],[x+2,23]],'#241a2e'); for (let y=24;y<29;y++) for (let i=0;i<3;i++) E.set(x+i,y,y<26?mix(c,'#1c1633',.45):c); E.dots([[x,24],[x+1,24],[x,25]],'#ffffff'); E.set(x+2,28,mix(c,'#ffffff',.5)); } },
  lash: (E,c) => { EYES.round(E,c); E.dots([[15,23],[14,22],[15,24],[32,23],[33,22],[32,24]],'#241a2e'); },
  sleepy: (E,c) => { for (const x of [16,29]) { E.dots([[x-1,25],[x,25],[x+1,25],[x+2,25],[x+3,25]],'#241a2e'); for (let i=0;i<3;i++) { E.set(x+i,26,mix(c,'#1c1633',.4)); E.set(x+i,27,c); } E.set(x,26,'#ffffff'); } },
  happy: E => { for (const x of [15,28]) E.dots([[x,26],[x+1,25],[x+2,24],[x+3,25],[x+4,26]],'#241a2e'); },
  wink: (E,c) => { EYES.round(E,c); for (let y=22;y<29;y++) for (let x=28;x<33;x++) E.set(x,y,E.skinC); E.dots([[28,26],[29,25],[30,24],[31,25],[32,26]],'#241a2e'); },
  sharp: (E,c) => { for (const [x,f] of [[15,0],[29,1]]) { E.dots(f?[[x,24],[x+1,24],[x+2,23],[x+3,23]]:[[x,23],[x+1,23],[x+2,24],[x+3,24]],'#241a2e'); for (let y=25;y<28;y++) for (let i=0;i<3;i++) E.set(x+i+(f?0:1),y,y<26?mix(c,'#1c1633',.4):c); E.set(x+(f?0:1),25,'#ffffff'); } }
};
const MOUTH = { smile:(E,o)=>E.dots([[21,30],[22,31],[23,31],[24,31],[25,31],[26,30]],o), grin:(E,o)=>{ E.dots([[21,30],[22,30],[23,30],[24,30],[25,30],[26,30]],o); E.dots([[22,31],[23,31],[24,31],[25,31]],'#c23a4e'); E.dots([[23,32],[24,32]],o); }, small:(E,o)=>E.dots([[23,31],[24,31]],o), cat:(E,o)=>E.dots([[21,30],[22,31],[23,30],[24,30],[25,31],[26,30]],o), smirk:(E,o)=>E.dots([[22,31],[23,31],[24,31],[25,30],[26,29]],o) };
const BEARD = { none:null, stubble:(E,c)=>E.each(E.M().rows(28,[12,12,11,10,8,5]).cut(E.M().ell(24,27,9,4.6)),(x,y,k)=>(x+y)%2?mix(k,c,.4):null), mustache:(E,c)=>E.fill(E.M().rows(28,[4,5]).px([[23,29],[24,29]],0),c,{flat:true,line:false}), goatee:(E,c)=>E.fill(E.M().rows(32,[3,3,2]),c,{line:false}), beard:(E,c)=>{ const m=E.M().rows(25,[13,13,13,13,13,12,11,10,8,6]).cut(E.M().ell(24,25.5,10.3,5.2)).cut(E.M().box(21,30,6,2)); E.fill(m,c); } };
const FACES = { eyes:[['round','Round'],['lash','Lashes'],['sharp','Sharp'],['sleepy','Sleepy'],['happy','Happy'],['wink','Wink']], mouth:[['smile','Smile'],['grin','Big smile'],['small','Calm'],['cat','Cat smile'],['smirk','Smirk']], beard:[['none','None'],['stubble','Stubble'],['mustache','Mustache'],['goatee','Goatee'],['beard','Beard']] };

const BASE = {g:'f',skin:1,eyes:'round',eyeC:1,mouth:'smile',beard:'none',freck:0,blush:1,hair:'bob',hairC:2,top:'tee',topC:11,over:'none',overC:11,bot:'jeans',botC:11,shoe:'sneakers',shoeC:4,hat:'none',hatC:4,face:'none',faceC:3,neck:'none',neckC:4,bag:'none',bagC:15,hold:'none',holdC:4,scene:'route'};
const START = { f:{...BASE,hair:'pony',top:'stripe',topC:14,eyes:'lash'}, m:{...BASE,g:'m',hair:'messy',top:'tee',topC:4,hat:'none'}, n:{...BASE,g:'n',hair:'pixie',top:'hoodie',topC:9} };
const find = (slot,id) => list[slot].find(i => i.id===id) || list[slot][0];

const EARLESS = new Set(['bob','long','waves','lowpony','braids','buns','halfup','curly','locs','shag','hime','drills']);
function draw(av, cv, box, opt={}) {
  const a = {...BASE, ...av}, E = Engine(48,64,8,6), b = BUILD[a.g] || BUILD.n, sk = SKIN[a.skin] || SKIN[1], hc = HAIRC[a.hairC] || HAIRC[0], C = k => CLOTH[a[k+'C']] || CLOTH[0], it = k => find(k, a[k]);
  E.skinC = sk; const hair = it('hair'), hat = it('hat'), topI = it('top'), over = it('over'), bag = it('bag'), hide = hat.hide || 0;
  const clipHair = f => { if (!f) return; if (!hide) return f(E,hc); const K = Engine(48,64,8,6); K.skinC = sk; f(K,hc); E.under(K,hide-2); };
  if (over.back) over.back(E,C('over')); if (bag.back) bag.back(E,C('bag'));
  if (!(hat.id==='astro' && hair.id==='afro')) clipHair(hair.d && hair.d.back);
  // body
  E.fill(E.M().box(b.lx,46,b.lw,15).box(b.lx-1,60,b.lw+1,2).mir(), sk);
  E.fill(E.M().poly([[b.ax+b.aw+1,35],[b.ax+1.5,36],[b.ax,39],[b.ax,49],[b.ax+b.aw,49],[b.ax+b.aw+1,39]]).mir(), sk);
  E.fill(torso(E,b,47), sk); E.each(E.M().rows(45,[6,6,6]),()=>'#f5f6fa');
  if (it('shoe').id!=='boots') { if (it('shoe').d) it('shoe').d(E,C('shoe'),b); }
  if (!topI.dress && it('bot').d) it('bot').d(E,C('bot'),b);
  if (it('shoe').id==='boots' || ['cowboy','platform','rain','winged','skates'].includes(it('shoe').id) && !/flares/.test(a.bot)) { if (!(topI.dress && /gown|sequin|aurora/.test(topI.id))) it('shoe').d(E,C('shoe'),b); }
  if (topI.d) topI.d(E,C('top'),b); if (over.d) over.d(E,C('over'),b);
  E.fill(E.M().rows(33,[5,5]),sk,{line:false}); E.each(E.M().rows(34,[5]),()=>E.ramp(sk).s);
  if (over.id==='raincoat'||['turtle','hoodie','sweater','knit'].includes(topI.id)) { E.fill(E.M().rows(34,[topI.id==='hoodie'||over.id==='raincoat'?7:4,topI.id==='hoodie'||over.id==='raincoat'?6:4]),over.id==='raincoat'?C('over'):C('top')); }
  if (bag.d) bag.d(E,C('bag'),b); if (it('hold').d && ['umbrella','staff','net','balloon','rainbowflag'].includes(a.hold)) it('hold').d(E,C('hold'),b);
  if (it('neck').d) it('neck').d(E,C('neck'),b);
  // head
  if (!EARLESS.has(hair.id) && !['astro','dinohood'].includes(hat.id)) E.fill(E.M().ell(11.6,26,2.2,3).mir(), sk); E.fill(E.M().rows(14,HEAD), sk); E.each(E.M().rows(14,HEAD),(x,y,c)=>c===E.ramp(sk).l?sk:null);
  if (a.blush) E.dots([[14,29],[15,29],[14,30],[15,30],[32,29],[33,29],[32,30],[33,30]],mix(sk,'#f0506e',.34));
  if (a.freck) E.dots([[15,28],[17,30],[19,29],[28,29],[30,30],[32,28],[22,28],[25,28]],mix(sk,'#7a3a18',.45));
  E.dots([[24,28]],E.ramp(sk).s); (MOUTH[a.mouth]||MOUTH.smile)(E,mix(sk,'#5a1020',.75)); if (BEARD[a.beard]) { BEARD[a.beard](E,hc); if (a.beard!=='stubble') (MOUTH[a.mouth]||MOUTH.smile)(E,'#5a1020'); }
  (EYES[a.eyes]||EYES.round)(E,EYEC[a.eyeC]||EYEC[0]); const bc = mix(hc,'#1c1633',.25); E.dots([[16,21],[17,21],[18,21],[29,21],[30,21],[31,21]],bc);
  clipHair(hair.d && hair.d.front); if (it('neck').d && ['scarf','boa'].includes(a.neck)) it('neck').d(E,C('neck'),b);
  if (a.hat==='astro') { if (it('face').d) it('face').d(E,C('face')); hat.d(E,C('hat')); } else if (a.face==='goggles') { if (hat.d) hat.d(E,C('hat')); it('face').d(E,C('face')); } else { if (it('face').d) it('face').d(E,C('face')); if (hat.d) hat.d(E,C('hat')); }
  if (it('hold').d) { if (!['umbrella','staff','net','balloon','rainbowflag'].includes(a.hold)) it('hold').d(E,C('hold'),b); E.fill(E.M().box(47-b.ax-b.aw+1,46,b.aw,3),sk); }
  return E.canvas(cv, box);
}
const CROP = {hair:[-2,-2,52,50],hat:[0,-5,48,44],face:[6,8,36,30],neck:[8,24,32,28],top:[7,30,34,32],over:[4,28,40,34],bot:[8,40,32,24],shoe:[10,46,28,18],bag:[-8,4,64,58],hold:[6,-4,50,66]};

/* ---------- buddy items: worn pieces are placed by hand, so they fit any Pokémon ---------- */
const bi = {};
const breg = (slot, items) => { bi[slot] = items.map(([id,n,u,d,c]) => ({id, n, u, d, c:c===undefined?4:c})); };
breg('wear', [
 ['bow','Bow',1,(E,c)=>{ E.fill(E.M().poly([[16,16],[4,8],[4,25]]).mir(),c,{deep:1}); E.fill(E.M().box(13,12,6,8),c); },14],
 ['bandana','Bandana',1,(E,c)=>{ const m=E.M().poly([[2,8],[30,8],[16,25]]); E.fill(m,c,{deep:1}); E.each(m,(x,y)=>x%6===3&&y%6===4?'#ffffff':null); },4],
 ['cap','Little cap',2,(E,c)=>{ const m=E.M().ell(15,17,10,10).cut(E.M().box(0,18,32,14)); E.fill(m,c,{deep:1}); E.fill(E.M().box(14,17,17,3),c); E.fill(E.M().ell(15,12.5,3.4,3.4),'#ffffff'); },11],
 ['flower','Flower',3,(E,c)=>{ for (const [x,y] of [[16,9],[23,14],[20,22],[12,22],[9,14]]) E.fill(E.M().ell(x,y,5,5),c); E.fill(E.M().ell(16,16,3.6,3.6),'#f4c03a'); },13],
 ['party','Party hat',4,(E,c)=>{ const m=E.M().poly([[16,3],[26,28],[6,28]]); E.fill(m,c,{deep:1}); E.each(m,(x,y)=>(x+y)%7<2?'#ffffff':null); E.fill(E.M().ell(16,4,3.4,3.4),'#f4c03a'); },12],
 ['scarf','Scarf',5,(E,c)=>{ const t=E.M().box(20,14,7,14); E.fill(t,c); E.each(t,(x,y)=>y%5===1?'#ffffff':null); E.fill(E.M().ell(16,12,14,4.6),c,{deep:1}); },4],
 ['collar','Bell collar',6,(E,c)=>{ E.fill(E.M().ell(16,10,14,6).cut(E.M().ell(16,7,12,4.6)),c); E.fill(E.M().ell(16,19,4.4,4.4),'#f4c03a'); E.dots([[16,20],[16,21],[15,18]],'#7a4a10'); },4],
 ['shades','Sunglasses',7,(E,c)=>{ for (const x of [8.5,23.5]) { E.fill(E.M().rows(12,[6,6,6,6,5,4],x),c); E.dots([[x-4|0,13],[x-5|0,14],[x-3|0,13]],'#ffffff'); } E.fill(E.M().box(14,12,4,2),c); },3],
 ['beanie','Beanie',8,(E,c)=>{ const m=E.M().ell(16,19,11,12).cut(E.M().box(0,20,32,12)); E.fill(m,c); E.each(m,(x)=>x%4===0?E.ramp(c).s:null); E.fill(E.M().box(4,19,24,6),E.ramp(c).l); E.fill(E.M().ell(16,6,4,4),'#ffffff'); },9],
 ['leaf','Leaf hat',9,(E,c)=>{ const m=E.M().poly([[3,21],[9,12],[18,9],[28,13],[30,21],[17,24]]); E.fill(m,c,{deep:1}); for (let x=5;x<29;x++) E.set(x,18+Math.round(Math.abs(x-16)/8),E.ramp(c).s); E.fill(E.M().box(16,3,2,7),'#8f5a36'); },8],
 ['berry','Berry clip',10,(E,c)=>{ E.fill(E.M().poly([[15,12],[8,5],[20,4],[26,8]]),'#3a9150'); E.fill(E.M().ell(11,19,6.4,6.4),c,{deep:1}); E.fill(E.M().ell(22,18,5.4,5.4),c,{deep:1}); E.dots([[8,16],[9,15],[20,15]],'#ffffff'); },4],
 ['straw','Straw hat',11,(E,c)=>{ E.fill(E.M().ell(16,16,8,9).cut(E.M().box(0,17,32,15)),'#eac477'); E.fill(E.M().box(8,15,16,3),c); const b=E.M().ell(16,20,15,4); E.fill(b,'#eac477'); E.each(b,(x,y)=>(x+y)%4===0?'#c99a4a':null); },4],
 ['heartglass','Heart glasses',13,(E,c)=>{ for (const x of [1,17]) { const m=E.M().art(x,9,['..hhh..hhh..','.hhhhhhhhhh.','hhhhhhhhhhhh','hhhhhhhhhhhh','.hhhhhhhhhh.','..hhhhhhhh..','...hhhhhh...','....hhhh....','.....hh.....']); E.fill(m,c,{deep:1}); E.dots([[x+2,11],[x+3,10]],'#ffffff'); } },13],
 ['flowers','Flower crown',15,(E,c)=>{ E.fill(E.M().ell(16,17,14,5).cut(E.M().ell(16,14,12,4)),'#3a9150'); [[4,17],[10,20],[16,21],[22,20],[28,17]].forEach(([x,y],i)=>{ E.fill(E.M().ell(x,y,3.4,3.4),i%2?'#ffffff':c); E.set(x,y,'#f4c03a'); E.set(x-1,y,'#f4c03a'); }); },13],
 ['wizard','Wizard hat',17,(E,c)=>{ const m=E.M().poly([[7,23],[13,8],[20,1],[27,4],[22,9],[25,23]]); E.fill(m,c,{deep:1}); E.fill(E.M().ell(16,24,15,3.8),c); E.art(13,13,['..y..','.yyy.','yyyyy','.yyy.','..y..'],{y:'#ffe98a'}); },12],
 ['phones','Headphones',19,(E,c)=>{ E.fill(E.M().ell(16,16,13,13).cut(E.M().ell(16,16,10.5,10.5)).cut(E.M().box(0,17,32,15)),'#4c5168'); E.fill(E.M().box(1,15,5,10).mir(),c); },4],
 ['santa','Snow day hat',21,(E,c)=>{ E.fill(E.M().poly([[5,20],[10,8],[20,4],[29,11],[28,15],[24,13],[26,20]]),c,{deep:1}); E.fill(E.M().ell(28,16,3.4,3.4),'#ffffff'); E.fill(E.M().box(4,19,23,5),'#ffffff'); },4],
 ['tophat','Top hat',23,(E,c)=>{ E.fill(E.M().box(8,4,16,18),c,{deep:1}); E.fill(E.M().box(8,16,16,4),'#d6407f'); E.fill(E.M().ell(16,23,14,3),c); },3],
 ['medal','Best buddy medal',25,(E,c)=>{ E.fill(E.M().poly([[8,2],[14,2],[18,14],[14,14]]).mir(),c); E.fill(E.M().ell(16,21,8,8),'#f4c03a',{deep:1}); E.art(13,18,['.h.h.','hhhhh','hhhhh','.hhh.','..h..'],{h:'#d8343f'}); },11],
 ['monocle','Monocle',27,(E,c)=>{ E.fill(E.M().ell(14,13,9,9).cut(E.M().ell(14,13,6.6,6.6)),'#f4c03a'); E.each(E.M().ell(14,13,6.6,6.6),(x,y)=>(x+y)%9<2?'#ffffffaa':null); for (let y=18;y<31;y++) E.set(23+(y%4<2?0:1),y,'#c98a12'); },3],
 ['unicorn','Star horn',29,(E,c)=>{ const m=E.M().poly([[16,1],[22,28],[10,28]]); E.fill(m,c,{deep:1}); E.each(m,(x,y)=>(x+y*2)%8<2?'#ffffff':null); },13],
 ['tiara','Tiara',32,(E,c)=>{ E.fill(E.M().poly([[2,24],[3,14],[8,18],[11,9],[14,15],[16,5],[18,15],[21,9],[24,18],[29,14],[30,24]]),'#f4d160'); E.fill(E.M().ell(16,18.5,2.5,3),c); E.dots([[8,21],[9,21],[23,21],[24,21]],c); },13],
 ['cape','Little cape',35,(E,c)=>{ const m=E.M().poly([[10,4],[22,4],[31,29],[1,29]]); E.fill(m,c,{deep:1}); for (const x of [9,16,23]) for (let y=12;y<28;y++) E.on(m,[[x,y]],E.ramp(c).s); E.fill(E.M().box(9,2,14,4),'#f4c03a'); },4],
 ['wings','Feather wings',39,(E)=>{ const m=E.M().poly([[14,22],[7,25],[1,19],[0,6],[4,11],[6,5],[9,12],[14,15]]).mir(); E.fill(m,'#ffffff',{deep:1}); },0],
 ['halo','Halo',43,(E)=>{ E.fill(E.M().ell(16,14,14,6).cut(E.M().ell(16,14,10,3)),'#ffe98a'); },6],
 ['jet','Jetpack',47,(E,c)=>{ E.fill(E.M().poly([[4,22],[12,22],[8,31]]).mir(),'#ef7d2d'); E.fill(E.M().box(4,8,8,14).ell(8,8,4,5).mir(),c,{deep:1}); E.fill(E.M().box(12,12,8,5),'#4c5168'); },1],
 ['crown','Champion crown',56,(E,c)=>{ E.fill(E.M().poly([[3,25],[1,7],[9,15],[16,3],[23,15],[31,7],[29,25]]),'#f4c03a',{deep:1}); E.fill(E.M().ell(16,18,3,3.6),c); E.fill(E.M().ell(8,20,1.8,1.8).mir(),'#5cb8ee'); },4],
 ['astro','Space helmet',68,(E,c)=>{ E.fill(E.M().ell(16,16,15,15).cut(E.M().ell(16,16.5,11.8,11)),'#f5f6fa'); E.each(E.M().ell(16,16.5,11.8,11),(x,y)=>(x+y>18&&x+y<22)||x+y===24?'#ffffffcc':'#bfe6ff44'); E.fill(E.M().box(0,13,3,7).mir(),c); },4],
 ['stars','Orbiting stars',85,(E)=>{ [[2,12],[8,3],[20,2],[27,10],[25,22],[6,23]].forEach(([x,y],i)=>E.art(x-2,y-2,['..w..','..w..','wwwww','.www.','.w.w.'],{w:['#ffe98a','#8fe3ff','#f58fbd'][i%3]})); },6]
]);
const mat = f => (E,c) => f(E, c, E.M().ell(24,9,23,7.5));
breg('mat', [
 ['none','None',0,null],
 ['cushion','Cushion',1,mat((E,c,m)=>{ E.fill(m,c,{deep:1}); E.each(E.M().ell(24,8,16,4),()=>E.ramp(c).l); E.dots([[24,8],[23,8]],E.ramp(c).o); }),14],
 ['picnic','Picnic blanket',3,(E,c)=>{ const m=E.M().poly([[8,3],[40,3],[47,16],[1,16]]); E.fill(m,c); E.each(m,(x,y)=>((x>>2)+(y>>2))%2?'#ffffff':null); },4],
 ['flowers','Flower patch',6,mat((E,c,m)=>{ E.fill(m,'#4fa83e'); [[6,9],[12,5],[19,12],[26,4],[32,11],[39,7],[43,10],[24,9],[10,13]].forEach(([x,y],i)=>{ E.fill(E.M().ell(x,y,2,2),[c,'#ffffff','#f4c03a'][i%3],{line:false}); }); }),13],
 ['nest','Cozy nest',10,mat((E,c,m)=>{ E.fill(m,'#a8743c',{deep:1}); E.each(m,(x,y)=>(x*3+y*7)%5===0?'#d9a860':(x*5-y*3+90)%7===0?'#6b4320':null); E.each(E.M().ell(24,7,15,4),()=>c); }),16],
 ['snow','Snow pile',14,mat((E,c,m)=>{ E.fill(m.ell(12,7,7,5).ell(34,6,8,5),'#ffffff',{deep:1}); }),0],
 ['star','Starry rug',18,mat((E,c,m)=>{ E.fill(m,'#2b2360'); E.each(m,(x,y)=>(x*7+y*11)%19===0?'#ffe98a':(x*3+y*5)%23===0?'#ffffff':null); }),12],
 ['cloud','Cloud',24,(E)=>E.fill(E.M().ell(10,11,9,6).ell(21,8,10,8).ell(33,8,9,7).ell(40,12,7,5),'#ffffff',{deep:1}),0],
 ['gold','Golden stage',37,(E,c)=>{ E.fill(E.M().box(3,9,42,8),'#c98a12'); E.fill(E.M().ell(24,8,22,5),'#f4c03a'); E.each(E.M().box(3,12,42,2),()=>c); },4],
 ['rainbow','Rainbow stage',62,mat((E,c,m)=>{ E.fill(m,'#ffffff'); ['#d8343f','#ef7d2d','#f4c03a','#3a9150','#3563c9','#7b4fc4'].forEach((k,i)=>E.each(E.M().ell(24,9,22-i*3.4,7-i*1.05),()=>k)); }),0]
]);
breg('toy', [
 ['none','None',0,null],
 ['ball','Bouncy ball',1,(E,c)=>{ const m=E.M().ell(16,20,10,10); E.fill(m,c,{deep:1}); E.each(m,(x,y)=>x>13&&x<18?'#ffffff':null); },10],
 ['bowl','Berry bowl',2,(E,c)=>{ for (const [x,y,k] of [[10,17,'#d8343f'],[16,15,'#7b4fc4'],[22,17,'#f4c03a']]) E.fill(E.M().ell(x,y,4.4,4.4),k); E.fill(E.M().poly([[3,19],[29,19],[24,30],[8,30]]),c,{deep:1}); },10],
 ['yarn','Ball of yarn',5,(E,c)=>{ const m=E.M().ell(14,20,10,10); E.fill(m,c); E.each(m,(x,y)=>(x+y)%4===0||((x-y+40)%5===0&&x>14)?E.ramp(c).s:null); for (let x=22;x<31;x++) E.set(x,29-(x%4<2?0:1),c); },13],
 ['plush','Plush cat',8,(E,c)=>{ E.fill(E.M().poly([[8,9],[8,2],[14,7]]).mir(),c); E.fill(E.M().ell(16,23,7,7.5),c,{deep:1}); E.fill(E.M().ell(16,12,9,7.5),c,{deep:1}); E.dots([[12,11],[12,12],[19,11],[19,12]],'#2b2d40'); E.dots([[15,14],[16,14]],'#d6407f'); },1],
 ['books','Study books',12,(E,c)=>{ [[c,24,4],['#f4c03a',18,6],['#3a9150',12,3]].forEach(([k,y,x])=>{ E.fill(E.M().box(x,y,22,5),k); E.each(E.M().box(x+19,y+1,3,3),()=>'#f5f6fa'); }); },11],
 ['kite','Kite',16,(E,c)=>{ const m=E.M().poly([[19,1],[29,11],[19,24],[9,11]]); E.fill(m,c); E.each(m,(x,y)=>(x<19)!==(y<11)?'#ffffff':null); for (let y=24;y<31;y++) E.set(18-(y%4),y,'#d6407f'); },10],
 ['fire','Campfire',20,(E)=>{ E.fill(E.M().poly([[16,3],[24,15],[23,25],[9,25],[8,15],[12,12]]),'#ef7d2d',{deep:1}); E.fill(E.M().poly([[16,12],[20,19],[19,25],[12,25],[12,19]]),'#ffe98a',{line:false}); E.fill(E.M().poly([[4,25],[28,29],[28,31],[4,28]]),'#8f5a36'); E.fill(E.M().poly([[28,25],[4,29],[4,31],[28,28]]),'#8f5a36'); },5],
 ['chest','Treasure chest',26,(E,c)=>{ E.fill(E.M().ell(16,14,13,8).cut(E.M().box(0,15,32,20)),'#8f5a36'); E.fill(E.M().box(3,16,26,14),'#8f5a36',{deep:1}); E.each(E.M().box(3,15,26,3),()=>'#f4c03a'); E.each(E.M().box(6,9,2,21).mir(),(x,y,k)=>k&&'#f4c03a'); E.fill(E.M().box(14,17,4,5),'#fff3b0'); },5],
 ['telescope','Telescope',31,(E,c)=>{ E.fill(E.M().poly([[15,18],[17,18],[25,31],[22,31]]).mir(),'#8f5a36'); E.fill(E.M().poly([[3,18],[6,23],[28,10],[24,2]]),c,{deep:1}); E.fill(E.M().poly([[24,2],[28,10],[31,8],[27,0]]),'#f4c03a'); },11],
 ['balloons','Balloons',41,(E,c)=>{ for (const [x,y,k] of [[8,9,c],[23,8,'#f4c03a'],[16,12,'#5cb8ee']]) { for (let i=y+6;i<31;i++) E.set(Math.round(x+(16-x)*(i-y)/(31-y)),i,'#f5f6fa'); E.fill(E.M().ell(x,y,6.4,7.6),k,{deep:1}); E.set(x-3,y-3,'#ffffff'); } },4],
 ['crystal','Giant crystal',51,(E,c)=>{ E.fill(E.M().poly([[6,30],[4,18],[9,12],[13,30]]),c,{deep:1}); E.fill(E.M().poly([[11,30],[10,10],[17,1],[23,10],[22,30]]),c,{deep:1}); E.fill(E.M().poly([[21,30],[24,16],[29,20],[27,30]]),c,{deep:1}); E.dots([[13,10],[13,11],[13,12],[14,9],[7,18]],'#ffffff'); },12],
 ['trophy','Champion trophy',72,(E,c)=>{ E.fill(E.M().box(2,5,28,3).box(2,5,3,9).box(27,5,3,9),'#c98a12'); E.fill(E.M().rows(3,[9,9,9,9,9,8,8,7,6,5,4,3,2,2,2,2,5]),'#f4c03a',{deep:1}); E.fill(E.M().box(8,21,16,9),c,{deep:1}); E.dots([[10,6],[10,7],[10,8],[10,9]],'#ffffff'); },3]
]);
const fx = (rows,pal) => E => E.art(16-Math.ceil(rows[0].length/2),16-Math.ceil(rows.length/2),rows,pal);
breg('fx', [
 ['none','None',0,null],
 ['hearts','Hearts',2,fx(['.hh.hh.','hwhhhhh','hhhhhhh','.hhhhh.','..hhh..','...h...'],{h:'#e83e6b',w:'#ffffff'})],
 ['sparkles','Sparkles',4,fx(['...y...','...y...','..yyy..','yyywyyy','..yyy..','...y...','...y...'],{y:'#ffd84d',w:'#ffffff'})],
 ['leaves','Drifting leaves',7,fx(['....gg','..gggg','.ggdgg','ggdgg.','gdgg..','d.....'],{g:'#5cb84a',d:'#2f7d3a'})],
 ['bubbles','Bubbles',11,fx(['..bbb..','.b...b.','b.w...b','b.....b','b.....b','.b...b.','..bbb..'],{b:'#5cb8ee',w:'#ffffff'})],
 ['notes','Music notes',15,fx(['..nnnn','..n..n','..n..n','..n..n','nnn.nn','nnn.nn'],{n:'#7b4fc4'})],
 ['snow','Snowflakes',20,fx(['...s...','.s.s.s.','..sss..','sssssss','..sss..','.s.s.s.','...s...'],{s:'#ffffff'})],
 ['petals','Petals',25,fx(['.ppp.','pplpp','ppppp','.ppp.','..p..'],{p:'#f58fbd',l:'#ffd9ea'})],
 ['flames','Embers',30,fx(['..o..','..oo.','.ooo.','ooyoo','oyyyo','.oyo.'],{o:'#ef5d2d',y:'#ffe98a'})],
 ['bolts','Sparks',36,fx(['...yy','..yy.','.yyyy','..yy.','.yy..','.y...'],{y:'#ffd21f'})],
 ['stars','Shooting stars',46,fx(['..s..','..s..','sssss','.sss.','.s.s.'],{s:'#fff3b0'})],
 ['rainbow','Rainbow sparkles',66,fx(['..r..','.ror.','ryyyr','.gbg.','..p..'],{r:'#d8343f',o:'#ef7d2d',y:'#f4c03a',g:'#3a9150',b:'#3563c9',p:'#7b4fc4'})]
]);
const bfind = (slot,id) => bi[slot].find(i=>i.id===id) || bi[slot][0];
const bcache = {};
function bdraw(slot, id, ci) { const it = bfind(slot,id), k = [slot,it.id,ci].join(); if (bcache[k]) return bcache[k]; const E = slot==='mat' ? Engine(48,20,1,2) : Engine(32,32,3,3); if (it.d) it.d(E, CLOTH[ci===undefined||ci===null?it.c:ci] || CLOTH[4]); const b = E.bounds(), c = E.canvas(null,b); return bcache[k] = {url:c.toDataURL(), w:b[2], h:b[3]}; }

/* one reward for every level that had none above 48: a hoodie or a buddy charm for each of the 18 types */
const TYPEART = {fire:['#d9641a','..#....|..##...|.###.#.|.#####.|#######|##.#.##|.##.##.'],water:['#3f70d8','...#...|..###..|..###..|.#####.|#######|#.#####|.#####.'],grass:['#458c33','.....##|..#####|.####.#|.###.##|.##.##.|.#.##..|#......'],electric:['#b58a00','...###.|..###..|.###...|.#####.|...##..|..##...|..#....'],normal:['#7d7d62','..###..|.#...#.|#.....#|#.....#|#.....#|.#...#.|..###..'],ground:['#a8812f','.......|...#...|..###..|.##.##.|.#...#.|##...##|#######'],rock:['#8f7d2c','..###..|.#####.|###.###|##.####|#######|.####..|.......'],flying:['#7f6fd0','......#|...####|.######|#####..|..####.|.###...|##.....'],bug:['#7c8c16','#.....#|.#.#.#.|..###..|###.###|.##.##.|###.###|..###..'],fighting:['#b92c25','.##.##.|.##.###|.######|#######|######.|.#####.|..###..'],psychic:['#d93a6b','.#####.|#.....#|#.###.#|#.#.#.#|#.#...#|#..###.|.#.....'],poison:['#95399a','..###..|.#...#.|.#.#.#.|..###..|##...##|##.#.##|...#...'],ice:['#3f8f8f','...#...|.#.#.#.|..###..|#######|..###..|.#.#.#.|...#...'],ghost:['#65508c','..###..|.#####.|##.#.##|##.#.##|#######|#######|#.#.#.#'],dark:['#5b4738','..####.|.##....|##.....|##.....|##.....|.##....|..####.'],steel:['#73738f','.#.#.#.|#######|.##.##.|##...##|.##.##.|#######|.#.#.#.'],fairy:['#c45c78','...#...|...#...|..###..|#######|..###..|.##.##.|.#...#.'],dragon:['#6130e0','#..#..#|#..#..#|##.#.##|.#####.|.#####.|..###..|...#...']};
const FREE = [49,53,54,57,58,59,61,63,64,67,69,71,73,74,76,77,78,79,81,82,83,84,86,87,88,89,91,92,93,94,95,96,97,98,99,100], CAP = t => t[0].toUpperCase()+t.slice(1);
Object.keys(TYPEART).forEach((t,i) => { const [col,g] = TYPEART[t], rows = g.split('|');
  list.top.push({id:'type-'+t, n:CAP(t)+' hoodie', u:FREE[i*2], plain:1, d:(E,c,b) => top(48,'l',(E,c,m)=>{ E.fill(E.M().rows(34,[7,7,5]),c); E.each(m,(x,y)=>y>=47?E.ramp(c).s:null); E.art(20,38,rows,{'#':'#ffffff'}); },{cuff:1,wide:1,sf:(E,s)=>E.each(s,(x,y)=>y===38||y===40?'#ffffff':null)})(E,col,b)});
  bi.wear.push({id:'charm-'+t, n:CAP(t)+' charm', u:FREE[i*2+1], c:4, d:E => { E.fill(E.M().ell(16,9,11,7).cut(E.M().ell(16,7,9,6)),'#f4c03a'); E.fill(E.M().ell(16,21,9,9),col,{deep:1}); E.art(12,17,rows,{'#':'#ffffff'}); }}); });
list.top.sort((a,b)=>a.u-b.u); bi.wear.sort((a,b)=>a.u-b.u);

/* ---------- backdrops, 180x130 ---------- */
const SCENES = [['route','Route',0],['beach','Beach',2],['blossom','Blossom grove',4],['forest','Deep forest',6],['desert','Desert sunset',9],['snow','Snowfield',12],['cave','Crystal cave',16],['city','City night',20],['sea','Under the sea',24],['glass','Stained glass hall',28],['volcano','Volcano',34],['sky','Above the clouds',42],['space','Outer space',55],['aurora','Aurora peak',75]].map(([id,n,u])=>({id,n,u}));
const sceneCache = {};
function scene(id) {
  if (id==='route' || !SCENES.some(s=>s.id===id)) return 'var(--scene)'; if (sceneCache[id]) return sceneCache[id];
  const c = document.createElement('canvas'); c.width=180; c.height=130; const x = c.getContext('2d'); let seed = 11; const R = () => (seed=(seed*16807)%2147483647)/2147483647;
  const B = (k,a,b,w,h) => { x.fillStyle=k; x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h)); }, sky = (l,h=80) => l.forEach((k,i)=>B(k,0,i*h/l.length,180,h/l.length+1));
  const ell = (k,cx,cy,rx,ry) => { for (let y=-ry;y<=ry;y++) { const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y/ry)**2))); B(k,cx-w,cy+y,w*2,1); } };
  const hills = (k,y,a,f,p=0) => { for (let i=0;i<180;i++) { const h=a*Math.sin(i/f+p)+a*.5*Math.sin(i/(f*.37)+p); B(k,i,y-h,1,130); } }, ground = (a,b,y=82) => { B(a,0,y,180,130); for (let i=0;i<6;i++) B(b,0,y+4+i*8,180,3); }, specks = (l,n,y0,y1,s=1) => { for (let i=0;i<n;i++) B(l[i%l.length],R()*180,y0+R()*(y1-y0),s,s); };
  const cloud = (k,a,b,s=1) => { B(k,a,b,22*s,4*s); B(k,a+4*s,b-3*s,12*s,3*s); }, tri = (k,cx,top,base,hw) => { for (let y=top;y<base;y++) { const w=hw*(y-top)/(base-top); B(k,cx-w,y,w*2,1); } };
  const S = {
    beach(){ sky(['#7fd0f5','#9fdcf8','#c3ebfb','#e6f7fd']); ell('#fff3b0',148,20,9,9); cloud('#fff',20,22); cloud('#fff',84,14); B('#3f9fd8',0,62,180,30); for (let i=0;i<14;i++) B('#8fd0f0',R()*170,64+R()*20,10,1); B('#eafaff',0,82,180,2); ground('#f6dfa4','#efd28c',84); for (const [a,b] of [[14,98],[150,108],[60,122]]) { ell('#fff3df',a,b,3,2); B('#e0a080',a,b-1,1,3); } for (let i=0;i<30;i++) B('#6b4320',158+Math.round(i/6),46+i,4,1); for (const [dx,dy] of [[-16,4],[-12,-4],[0,-8],[12,-4],[17,5]]) for (let t=0;t<=8;t++) B('#3a9150',158+dx*t/8,46+dy*t/8+t*t/20,5,2); },
    blossom(){ sky(['#f9c9dc','#fbd9e6','#fde7ef','#fff3f7']); hills('#e9b3cb',66,6,20); hills('#c9d88f',76,4,14,2); ground('#a6d977','#97cd68'); for (const a of [16,64,122,168]) { B('#6b4340',a-2,48,5,38); for (const [dx,dy,r] of [[-12,0,10],[10,-2,11],[0,-10,12]]) ell('#f58fbd',a+dx,44+dy,r,r*.8|0); for (let i=0;i<14;i++) B('#ffd0e4',a-18+R()*36,28+R()*22,2,2); } specks(['#f58fbd','#ffd0e4'],60,84,128,2); },
    forest(){ sky(['#1f5a4a','#2a6e54','#37815c','#4a9664']); for (let i=0;i<16;i++) { const a=i*12+R()*6; B('#1b4a3a',a,0,6,90); } for (const a of [8,44,104,150,172]) { B('#5a3a28',a,0,9,92); B('#7a5238',a+1,0,2,92); } for (let i=0;i<40;i++) ell(i%2?'#2f7d3a':'#3f9448',R()*180,R()*16,10,6); ground('#4f9448','#458840',88); for (let i=0;i<5;i++) { const a=20+i*36; B('#f3e4c8',a,106,3,5); ell('#d8343f',a+1,104,5,3); B('#fff',a-1,103,1,1); B('#fff',a+3,104,1,1); } specks(['#ffe98a'],16,20,90); },
    desert(){ sky(['#6b3f86','#b5527f','#ea7b5e','#f6a94f','#fbd071']); ell('#fff0b8',92,66,15,15); hills('#a8502f',70,7,26); B('#8f4030',20,34,26,50); B('#8f4030',24,28,18,8); B('#a8502f',22,36,4,46); ground('#e0a050','#d39244',80); for (const [a,b,h] of [[140,96,22],[60,92,14]]) { B('#3a7a48',a,b-h,5,h); B('#3a7a48',a-6,b-h+6,3,7); B('#3a7a48',a-6,b-h+11,7,3); B('#3a7a48',a+8,b-h+3,3,7); B('#3a7a48',a+4,b-h+8,7,3); } },
    snow(){ sky(['#a9c8ea','#c0d8f1','#d7e7f7','#ebf4fc']); tri('#93b0d4',50,24,84,50); tri('#fff',50,24,42,15); tri('#a8c1e0',128,34,84,54); tri('#fff',128,34,50,17); ground('#f5faff','#e2eefa',80); for (const a of [12,32,152,170]) { B('#6b4340',a-1,82,3,7); tri('#2f6e5c',a,50,84,11); tri('#f5faff',a,50,60,4); } specks(['#ffffff'],70,0,128,2); },
    cave(){ B('#2a2148',0,0,180,130); for (let i=0;i<24;i++) tri('#1c1633',i*8+R()*4,90,60+R()*10,5); for (let i=0;i<15;i++) { const a=i*13+R()*6,h=10+R()*22; for (let y=0;y<h;y++) B('#3d3064',a-(h-y)/5,y,(h-y)/2.5,1); } ground('#4a3b78','#42346c',86); for (const [a,b,h,k] of [[18,96,30,'#5ce0e8'],[34,98,18,'#f58fd0'],[150,94,34,'#b78cff'],[166,100,20,'#5ce0e8'],[92,88,16,'#f58fd0']]) { for (let y=0;y<h;y++) B(k,a-Math.min(y,5),b-h+y,Math.min(y,5)*2,1); B('#ffffff',a-2,b-h+6,1,h/2); } specks(['#8fe3ff','#ffd0f0'],26,10,84); },
    city(){ sky(['#1b1d4a','#2b2d66','#45407f','#6f5296']); ell('#fdf6c8',150,18,8,8); specks(['#fff'],30,0,40); for (let i=0;i<13;i++) { const a=i*14,h=26+R()*38; B(i%2?'#23244f':'#2d2e60',a,86-h,13,h); for (let y=88-h;y<84;y+=5) for (let u=a+2;u<a+11;u+=4) if (R()>.45) B('#ffd77a',u,y,2,2); } ground('#5a5f80','#50557a',84); for (let i=0;i<8;i++) B('#f5f6fa',i*26,104,14,2); for (const a of [24,150]) { B('#2b2d40',a,62,2,34); ell('#ffe98a',a+1,60,4,4); } },
    sea(){ sky(['#2f9fd0','#2589bf','#1d74ac','#175f96','#124c80'],100); for (let i=0;i<5;i++) for (let y=0;y<80;y++) B('#ffffff18',20+i*36+y/3,y,8,1); ground('#d9c48a','#cdb678',96); for (const [a,k] of [[14,'#f0607f'],[160,'#f4a03a'],[38,'#b06bf0']]) for (const d of [-7,0,7]) { B(k,a+d,78+Math.abs(d),4,24); ell(k,a+d+2,78+Math.abs(d),4,4); } for (const a of [62,120,140]) for (let y=0;y<34;y++) B('#3fae6a',a+2*Math.sin(y/4),98-y,3,1); for (let i=0;i<20;i++) { const a=R()*176,b=R()*80; B('#bfeaff',a,b,3,3); B('#1d74ac',a+1,b+1,1,1); } for (const [a,b,k] of [[40,30,'#f4c03a'],[120,20,'#f58fbd'],[150,52,'#ef7d2d']]) { ell(k,a,b,6,3); tri(k,a+9,b-3,b+3,3); B('#1c1633',a-4,b-1,1,1); } },
    glass(){ B('#3a3150',0,0,180,130); const p=['#d8343f','#f4c03a','#2ea6a0','#3563c9','#7b4fc4','#f58fbd','#5cb8ee','#3a9150']; for (const cx of [32,90,148]) for (let y=4;y<80;y++) { const w=y<24?Math.sqrt(Math.max(0,1-((24-y)/20)**2))*21:21; for (let u=-w|0;u<w;u++) { const r=Math.hypot(u,y-26), a=Math.atan2(y-26,u); let k; if (r<5) k='#ffe98a'; else if (r<18) k=Math.abs(r-5)<1||Math.abs(((a+3.15)/.785)%1)<.09?'#1c1633':p[((a+3.15)/.785|0)%8]; else k=Math.abs(r-18)<1||(u+y+200)%9===0||(u-y+200)%9===0?'#1c1633':p[(((u+y+200)/9|0)+((u-y+200)/9|0)*3)%8]; B(k,cx+u,y,1,1); } } ground('#b8a6c8','#a893ba',86); for (const [cx,k] of [[32,'#f58fbd55'],[90,'#ffe98a66'],[148,'#5cb8ee55']]) for (let y=90;y<126;y++) B(k,cx-18+(y-90)/3,y,36,1); },
    volcano(){ sky(['#3a1f3b','#5f2a42','#8f3a3f','#c9563a']); tri('#3b2a3a',90,16,92,84); tri('#ef7d2d',90,16,26,11); for (const [a,d] of [[88,0],[94,1],[84,-1]]) for (let y=20;y<86;y++) B(y%7<3?'#ffd84d':'#ef7d2d',a+d*y/4+2*Math.sin(y/5),y,3,1); for (let i=0;i<9;i++) ell(i%2?'#6b5060':'#59404f',90+Math.sin(i)*12,12-i*2,9+i,5); ground('#4a3540','#412e3a',86); for (const b of [98,116]) for (let i=0;i<180;i++) B(i%9<4?'#ffd84d':'#ef5d2d',i,b+3*Math.sin(i/11),1,3); specks(['#ffb04d','#ffe98a'],34,0,90); },
    sky(){ sky(['#4b86e0','#6a9fec','#8db9f5','#b5d4fb','#dcebff'],100); ell('#fff3b0',30,22,10,10); for (const [a,b,s] of [[8,52,2],[110,38,1.6],[64,24,1],[140,66,2]]) cloud('#fff',a,b,s); B('#ffffff',0,96,180,40); for (let i=0;i<14;i++) ell('#ffffff',i*14,96+R()*4,13,8); for (let i=0;i<16;i++) ell('#e3eeff',R()*180,108+R()*20,12,3); for (const [a,b] of [[46,74],[138,30]]) { ell('#6fbb5c',a,b,15,4); for (let y=0;y<10;y++) B('#8f6a46',a-13+y*1.2,b+3+y,26-y*2.4,1); } },
    space(){ B('#120f2e',0,0,180,130); specks(['#fff','#bfe6ff','#ffe98a'],130,0,90); ell('#b06bf0',140,26,15,15); ell('#c98cf7',136,22,9,8); for (let i=-24;i<25;i++) B('#ffe0a0',140+i,26+i*.25,1,2); ell('#5cb8ee',34,40,9,9); ell('#3a9150',31,38,4,3); ell('#3a9150',38,44,3,2); B('#8d8aa8',0,90,180,40); for (let i=0;i<180;i++) B('#8d8aa8',i,90-3*Math.sin(i/14),1,5); for (let i=0;i<12;i++) { const a=R()*176,b=98+R()*28; ell('#75729a',a,b,7,3); ell('#66638a',a,b+1,5,2); } },
    aurora(){ sky(['#0e1638','#142150','#1c3168','#274a80']); specks(['#fff'],60,0,60); ['#35d0a8','#3fb6d8','#8f7df0','#e07be0'].forEach((k,j)=>{ for (let i=0;i<180;i++) { const t=14+j*7+7*Math.sin(i/17+j*.7); for (let y=0;y<16;y+=2) { x.globalAlpha=.55*(1-y/16); B(k,i,t+y,1,2); } } }); x.globalAlpha=1; tri('#5a78a8',40,34,88,52); tri('#eaf4ff',40,34,52,17); tri('#4a6696',136,26,88,62); tri('#eaf4ff',136,26,48,22); ground('#dcebfa','#c6dcf2',84); }
  };
  S[id](); return sceneCache[id] = `url(${c.toDataURL()})`;
}

return {bi, bfind, bdraw, SCENES, scene, Engine, draw, list, find, SKIN, HAIRC, EYEC, CLOTH, FACES, BASE, START, CROP, mix};
})();
