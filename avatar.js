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

/* ---------- HD engine: same drawing calls as above, but every unit is 2x2 fine pixels, so curves, strands and faces can be detailed ---------- */
const up2 = rows => { const at = (x,y) => (rows[y]||'')[x]||'.', w = Math.max(...rows.map(r=>r.length)), o = []; for (let y=0;y<rows.length;y++) { let a='',b=''; for (let x=0;x<w;x++) { const p=at(x,y), u=at(x,y-1), r=at(x+1,y), l=at(x-1,y), d=at(x,y+1); a += (l===u&&l!==d&&u!==r?u:p) + (u===r&&u!==l&&r!==d?r:p); b += (d===l&&d!==r&&l!==u?l:p) + (r===d&&r!==u&&d!==l?d:p); } o.push(a,b); } return o; };
const rgba = {}, RGBA = c => rgba[c] || (rgba[c] = [1,3,5].map(i=>parseInt(c.substr(i,2),16)).concat(c.length>7?parseInt(c.substr(7,2),16):255));
function EngineHD(W, H, P=0, Q=0) {
  const FW=(W+2*P)*2, FH=(H+Q)*2, N=FW*FH, G=new Array(N).fill(null); let ox=0, oy=0;
  const X = x => Math.round((x+P+ox)*2), Y = y => Math.round((y+Q+oy)*2), inn = (x,y) => x>=0&&y>=0&&x<FW&&y<FH;
  class M {
    constructor() { this.a=new Uint8Array(N); this.x0=FW; this.y0=FH; this.x1=-1; this.y1=-1; }
    f(x,y,v=1) { if (!inn(x,y)) return; this.a[y*FW+x]=v; if (v) { if (x<this.x0) this.x0=x; if (x>this.x1) this.x1=x; if (y<this.y0) this.y0=y; if (y>this.y1) this.y1=y; } }
    h(x,y) { return inn(x,y) && this.a[y*FW+x]===1; }
    has(x,y) { return this.h(X(x),Y(y)); }
    p(x,y,v=1) { const a=X(x), b=Y(y); this.f(a,b,v); this.f(a+1,b,v); this.f(a,b+1,v); this.f(a+1,b+1,v); return this; }
    box(x,y,w,h,v=1) { for (let j=Y(y),e=Y(y+h);j<e;j++) for (let i=X(x),r=X(x+w);i<r;i++) this.f(i,j,v); return this; }
    rows(y,hw,cx=W/2) { const n=hw.length, g=i=>hw[Math.max(0,Math.min(n-1,i))]; for (let r=0;r<n*2;r++) { const q=(r+.5)/2-.5, i=Math.floor(q), a=g(i), b=g(i+1), h=Math.abs(a-b)>2.6?g(Math.round(q)):a+(b-a)*(q-i); for (let x=X(cx-h),e=X(cx+h);x<e;x++) this.f(x,Y(y)+r); } return this; }
    ell(cx,cy,rx,ry,v=1) { for (let j=Y(cy-ry)-1;j<=Y(cy+ry)+1;j++) for (let i=X(cx-rx)-1;i<=X(cx+rx)+1;i++) if ((((i+.5)/2-P-ox-cx)/rx)**2+(((j+.5)/2-Q-oy-cy)/ry)**2<=1) this.f(i,j,v); return this; }
    poly(pts,v=1) { const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]); for (let j=Y(Math.min(...ys))-1;j<=Y(Math.max(...ys))+1;j++) for (let i=X(Math.min(...xs))-1;i<=X(Math.max(...xs))+1;i++) { let c=false; const x=(i+.5)/2-P-ox, y=(j+.5)/2-Q-oy; for (let a=0,b=pts.length-1;a<pts.length;b=a++) { const [ax,ay]=pts[a],[bx,by]=pts[b]; if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) c=!c; } if (c) this.f(i,j,v); } return this; }
    px(l,v=1) { l.forEach(([x,y])=>this.p(x,y,v)); return this; }
    cut(m) { for (let i=0;i<N;i++) if (m.a[i]) this.a[i]=0; return this; }
    and(m) { for (let i=0;i<N;i++) if (!m.a[i]) this.a[i]=0; return this; }
    or(m) { for (let i=0;i<N;i++) if (m.a[i]) this.a[i]=1; this.x0=Math.min(this.x0,m.x0); this.y0=Math.min(this.y0,m.y0); this.x1=Math.max(this.x1,m.x1); this.y1=Math.max(this.y1,m.y1); return this; }
    mir() { const b=this.a.slice(); for (let i=0;i<N;i++) if (b[i]) this.f(FW-1-i%FW,(i/FW)|0); return this; }
    art(x,y,rows) { up2(rows).forEach((r,j)=>[...r].forEach((c,i)=>c!=='.'&&c!==' '&&this.f(X(x)+i,Y(y)+j))); return this; }
  }
  const sf = (x,y,c) => { if (inn(x,y)) G[y*FW+x]=c; };
  const set = (x,y,c) => { const a=X(x), b=Y(y); sf(a,b,c); sf(a+1,b,c); sf(a,b+1,c); sf(a+1,b+1,c); };
  const dots = (l,c) => l.forEach(([x,y])=>set(x,y,c));
  const on = (m,l,c) => l.forEach(([x,y])=>{ const a=X(x), b=Y(y); for (const [i,j] of [[0,0],[1,0],[0,1],[1,1]]) if (m.h(a+i,b+j)) sf(a+i,b+j,c); });
  const each = (m,f) => { for (let y=m.y0;y<=m.y1;y++) for (let x=m.x0;x<=m.x1;x++) if (m.a[y*FW+x]) { const c=f(Math.floor(x/2-P-ox),Math.floor(y/2-Q-oy),G[y*FW+x],x,y); if (c) G[y*FW+x]=c; } };
  const art = (x,y,rows,pal) => up2(rows).forEach((r,j)=>[...r].forEach((c,i)=>pal[c]&&sf(X(x)+i,Y(y)+j,pal[c])));
  const fine = (x,y,rows,pal) => rows.forEach((r,j)=>[...r].forEach((c,i)=>pal[c]&&sf(X(x)+i,Y(y)+j,pal[c]))); // one character = one fine pixel
  function bounds() { let a=FW,b=FH,c=-1,d=-1; for (let i=0;i<N;i++) if (G[i]) { const x=i%FW,y=(i/FW)|0; if (x<a) a=x; if (x>c) c=x; if (y<b) b=y; if (y>d) d=y; } return c<0?[0,0,1,1]:[a/2-P,b/2-Q,(c-a+1)/2,(d-b+1)/2]; }
  function canvas(cv, box, src=G) { const [bx,by,bw,bh]=box||[-P,-Q,W+2*P,H+Q], w=Math.round(bw*2), h=Math.round(bh*2), x0=Math.round((bx+P)*2), y0=Math.round((by+Q)*2); cv=cv||document.createElement('canvas'); cv.width=w; cv.height=h; const g=cv.getContext('2d'), im=g.createImageData(w,h); for (let y=0;y<h;y++) for (let x=0;x<w;x++) { const a=x+x0, b=y+y0; if (!inn(a,b)) continue; const c=src[b*FW+a]; if (c) im.data.set(RGBA(c),(y*w+x)*4); } g.putImageData(im,0,0); return cv; }
  const under = (K,y0) => { for (let i=Math.max(0,Y(y0))*FW;i<N;i++) if (K.G[i]) G[i]=K.G[i]; };
  const E = {W,H,G,FW,FH,P,Q,hd:1,M:()=>new M(),set,sf,X,Y,dots,on,each,art,fine,canvas,bounds,under,ramp,shift:(a,b)=>{ ox=a; oy=b; },off:()=>[ox,oy]};
  E.fill = (m,c,o) => ink(E,m,c,o); return E;
}

/* ---------- palettes ---------- */
const SKIN = ['#ffe3d0','#fbd0ae','#f0b98d','#dfa070','#c68453','#a5683c','#83502e','#633a24','#472a1c'];
const HAIRC = ['#2b2430','#4a3026','#6e4327','#94592c','#c08038','#e8bd5e','#f6e3a4','#b8432a','#e0702e','#a9a9b8','#f2f2f7','#f285b8','#d23f7c','#8e5bd0','#4d7be0','#35b0b8','#4fae5a'];
/* skin is shaded warm, never grey; black hair gets a blue sheen */
SKIN.forEach((c,i) => { const k = i/8; ramps[c] = {o:mix(c,'#4a1a22',.7), s:mix(c,mix('#e0603c','#4a1424',k),.24), b:c, l:mix(c,'#fff4e2',.34-k*.16), d:mix(c,mix('#b8402e','#36101e',k),.36)}; });
ramps[HAIRC[0]] = {o:'#14111f', s:'#1f1a2b', b:HAIRC[0], l:'#4b4a6e'};
const shine = (c,q) => { const [x,y,z]=RGBA(c); return mix(c, x+y+z<190 ? '#a9b4f2' : '#fffdf4', q); };
const EYEC = ['#4b2e1e','#8a5a2b','#4f8a3c','#2f74c0','#6c7688','#7a4cc0','#c23a5e','#c98a12'];
const CLOTH = ['#f5f6fa','#a3a9bd','#4c5168','#2b2d40','#d8343f','#ef7d2d','#f4c03a','#8bc34a','#3a9150','#2ea6a0','#5cb8ee','#3563c9','#7b4fc4','#f58fbd','#d6407f','#8f5a36','#d9b88a'];
/* ---------- the trainer: a battle-sprite figure, drawn at 184 x 196 fine pixels ----------
   R is the skeleton. Clothes are cut from the same arms, legs and torso, so everything fits every pose and build. */
const POSES = [['battle','Battle ready'],['stand','Relaxed'],['hip','Hand on hip'],['cheer','Cheering'],['wave','Waving'],['throw','Big throw'],['crossed','Arms crossed'],['hero','Hero stance'],['stride','On the move'],['peace','Peace sign'],['sit','Sitting'],['nap','Napping',143,3]];
const BUILDS = { f:{sh:[25.6,38.2],wa:[27.8,36.2],hi:[25.8,38.6],ar:[2.1,1.75,1.35],lr:[3.5,2.55,1.8]}, m:{sh:[23.4,40.2],wa:[26,37.8],hi:[26.2,38.4],ar:[2.7,2.3,1.75],lr:[3.6,2.9,2.25]}, n:{sh:[24.6,39],wa:[27,37],hi:[26,38.4],ar:[2.3,2,1.55],lr:[3.5,2.7,2.05]} };
function rig(a) {
  const b = BUILDS[a.g]||BUILDS.n, L0=[b.sh[0]+1.7,31], R0=[b.sh[1]-1.7,31], p = a.pose==='nap' ? 'stand' : a.pose;
  const rest = [[41.8,40],[43,49]], A = {
    battle:[[[17.5,28.4],[9,24.6]],[[43.5,38],[49.5,44.5]]], stand:[[[22.2,40],[21.4,49]],rest], hip:[[[17.2,38.5],[25,44.5]],[[42.4,40],[44,48.5]]], cheer:[[[17.5,25],[15.5,13.5]],[[43.5,38],[49.5,44.5]]],
    wave:[[[17,34.5],[14.5,23]],rest], throw:[[[17.5,34],[9.5,35.5]],[[47,27],[45.5,15.5]]], crossed:[[[21,40],[36,37.6]],[[42.8,40],[28,39.4]]], hero:[[[17.2,38.5],[25,44.5]],[[46.6,38.5],[38.8,44.5]]], stride:[[[20.5,38.5],[14.5,43.5]],[[43.5,39],[50.5,36.5]]], peace:[[[17.2,38.5],[25,44.5]],[[45.5,38.5],[44.6,27]]], sit:[[[21,39.5],[21.5,50]],[[42.8,39.5],[42.4,50]]] }[p] || [[[22.2,40],[21.4,49]],rest];
  const legs = { wide:[[[27,61.5],[25.2,76]],[[39.4,61],[43.4,75.5]]], stride:[[[25,60.5],[18.5,73]],[[39.6,60.5],[42,75.5]]], sit:[[[17.5,54.5],[33.5,60.5]],[[47,54.5],[30,61.5]]] }[p==='stride'||p==='sit'?p:/battle|cheer|throw|hero/.test(p)?'wide':''] || [[[28.6,61],[28.4,76]],[[37.6,61],[40,75.5]]];
  const L=[L0,...A[0]], Rr=[R0,...A[1]], e=Rr[1], w=Rr[2], d=Math.hypot(w[0]-e[0],w[1]-e[1]);
  return {...b, pose:p, L, R:Rr, sit:p==='sit', fr:p==='crossed'||p==='hero'||p==='peace', fl:p==='crossed'||p==='hip'||p==='hero'||p==='peace', hl:[[b.hi[0]+3.5,48],...legs[0]], hr:[[b.hi[1]-3.5,48],...legs[1]], hand:[w[0]+(w[0]-e[0])/d*1.7, w[1]+(w[1]-e[1])/d*1.7]};
}
const lerp = (a,b,t) => a+(b-a)*t;
/* a tapered limb; t0..t1 is how much of its length to take, g0..g1 how loose the cloth is */
function limb(E, pts, rad, t0=0, t1=1, g0=0, g1=g0) {
  const m = E.M(), seg = [], n = pts.length-1, [ox,oy] = E.off(); let tot = 0; for (let i=0;i<n;i++) { const l = Math.hypot(pts[i+1][0]-pts[i][0], pts[i+1][1]-pts[i][1]); seg.push([tot,l]); tot += l; }
  const pad = Math.max(...rad)+Math.max(g0,g1)+1, xs = pts.map(p=>p[0]), ys = pts.map(p=>p[1]);
  for (let fy=E.Y(Math.min(...ys)-pad);fy<=E.Y(Math.max(...ys)+pad);fy++) for (let fx=E.X(Math.min(...xs)-pad);fx<=E.X(Math.max(...xs)+pad);fx++) { const x=(fx+.5)/2-E.P-ox, y=(fy+.5)/2-E.Q-oy; let bd=1e9, bt=0; for (let i=0;i<n;i++) { const [ax,ay]=pts[i],[bx,by]=pts[i+1], l=seg[i][1], u=Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/(l*l))), d=Math.hypot(x-ax-(bx-ax)*u, y-ay-(by-ay)*u), t=(seg[i][0]+u*l)/tot, r=lerp(rad[i],rad[i+1],u)+lerp(g0,g1,Math.max(0,Math.min(1,(t-t0)/(t1-t0||1)))); if (d-r<bd) { bd=d-r; bt=t; } } if (bd<=0 && bt>=t0 && bt<=t1 && !(t1<1 && bt>t1-.0001)) m.f(fx,fy); }
  return m;
}
const EDGE = R => [[28,29,34],[29,R.sh[0]+1.6,R.sh[1]-1.6],[30.5,R.sh[0],R.sh[1]],[35,R.sh[0]+1,R.sh[1]-1],[40,R.wa[0],R.wa[1]],[46,R.hi[0],R.hi[1]],[50,R.hi[0]+.2,R.hi[1]-.2]];
const span = (R,y) => { const e=EDGE(R); for (let i=0;i<e.length-1;i++) if (y<=e[i+1][0]) { const t=Math.max(0,(y-e[i][0])/(e[i+1][0]-e[i][0])); return [lerp(e[i][1],e[i+1][1],t), lerp(e[i][2],e[i+1][2],t)]; } return e[e.length-1].slice(1); };
const body = (E,R,y0,y1,g=0) => { const m=E.M(); for (let y=y0;y<y1+1;y+=.5) { const [l,r]=span(R,y+.25); m.box(l-g,y,r-l+2*g,.5); } return m; };
/* cloth that hangs from the waist */
const drape = (E,R,y0,y1,fl,g=.4) => { const m=E.M(); if (R.sit) { y1=Math.min(y1,60); fl=Math.max(fl,.8); } for (let y=y0;y<y1+1;y+=.5) { const [l,r]=span(R,Math.min(y+.25,47)), k=Math.max(0,y-43)*fl; m.box(l-g-k*.85,y,r-l+2*g+k*1.95,.5); } return m; };
/* a hairline, one fine pixel wide */
const line = (E,m,x0,y0,x1,y1,c) => { const a=E.X(x0),b=E.Y(y0),d=E.X(x1),e=E.Y(y1),n=Math.max(1,Math.abs(d-a),Math.abs(e-b)); for (let i=0;i<=n;i++) { const x=Math.round(a+(d-a)*i/n),y=Math.round(b+(e-b)*i/n); if (!m||m.h(x,y)) E.sf(x,y,c); } };
/* sprite shading: light from the upper left, dark colored outline, near-black on the underside */
function ink(E, m, c, o={}) {
  const r = E.ramp(c), k = mix(r.o,'#0b0716',.5), d = r.d||mix(c,'#34235f',.46), ms = mix(r.b,r.s,.5), ml = mix(r.b,r.l,.5), h = (x,y) => m.h(x,y), big = o.deep||o.round;
  if (o.line!==false) for (let y=m.y0-1;y<=m.y1+1;y++) for (let x=m.x0-1;x<=m.x1+1;x++) if (!h(x,y) && (h(x+1,y)||h(x-1,y)||h(x,y+1)||h(x,y-1))) E.sf(x,y, h(x,y-1)||h(x-1,y) ? k : r.o);
  for (let y=m.y0;y<=m.y1;y++) for (let x=m.x0;x<=m.x1;x++) { if (!h(x,y)) continue; let q = r.b;
    if (!o.flat) { if (!h(x+1,y)||!h(x,y+1)) q = big ? d : r.s; else if (!h(x+2,y)||!h(x,y+2)||!h(x+1,y+1)) q = r.s; else if (big && (!h(x+3,y)||!h(x+2,y+2)||(o.deep&&!h(x,y+4)))) q = r.s; else if (big && (!h(x+5,y)||(o.deep&&!h(x,y+6)))) q = ms;
      else if (!h(x-1,y)||!h(x,y-1)) q = big ? r.b : r.l; else if (!h(x-2,y)||!h(x,y-2)||!h(x-1,y-1)) q = r.l; else if (big && !h(x-3,y)) q = r.l; else if (big && !h(x-5,y)) q = ml; }
    E.sf(x,y,q); }
}
const hx = 32; // middle of the head

/* ---------- hair ---------- */
const FACEHOLE = {
  bang: E => E.M().poly([[25.4,44],[25.4,17.6],[26.6,14.6],[27.8,17.8],[29,14.2],[30.6,17.4],[32,13.8],[33.4,17.6],[34.8,14.2],[36,17.6],[37.5,15.4],[37.6,44]]), // a light, see-through fringe
  side: E => E.M().poly([[25.4,44],[25.4,20],[27,17],[30.6,15],[34.4,12.4],[37.2,17],[37.6,44]]),
  mid:  E => E.M().poly([[30.6,12],[34,14.6],[37.2,19],[37.6,44],[25.4,44],[25.4,19.4],[27.6,15]]),
  back: E => E.M().ell(31.4,22.8,6.8,9.8),
  wisp: E => E.M().poly([[25.4,44],[25.4,16.6],[26.8,18.4],[28.2,14.8],[30,17.8],[31.6,14],[33.4,17.4],[35,14.4],[37.2,18.6],[37.6,44]]),
  high: E => E.M().ell(31.4,22.6,7,9.8),
  open: E => E.M().poly([[31.5,12.6],[34.6,14],[37.2,17.4],[38.1,23],[38,44],[25,44],[24.9,23],[25.6,17.4],[28.2,14]]), // center part, forehead showing
  curtain: E => E.M().poly([[31.5,12.4],[32.8,14.8],[35.4,17.4],[37.9,22],[37.9,44],[25.1,44],[25.1,22],[27.4,17.4],[30.2,14.8]]),
  swept: E => E.M().poly([[35.4,12.2],[37.4,15.6],[38.1,23],[38,44],[25,44],[25,21.6],[26.2,17.8],[29.8,14.6]]), // deep side part, no fringe
  slick: E => E.M().ell(31.5,24,7.1,11)
};
const hcap = (E, side, o={}) => { const m=E.M().rows(6.6,[3.3,5.1,6.3,7.1,7.7],hx); for (let y=11.5;y<side+1;y+=.5) { const k=y>side-3?(y-side+3)*.35:0; m.box(24+k,y,16-k*2,.5); } if (o.big) m.rows(6,[4,7,8,9,9,9,9],hx); return m; };
const gleam = (E,m,c,o={}) => { const r=E.ramp(c), hi=shine(c,.5), part=o.part||31.5; // a few clean strands fanning from the part, and one band of light
  for (const i of [-8,-5.4,-2.6,2.6,5.4,8]) { const k=i*.86; line(E,m,part+k*.5,9+Math.abs(k)*.2,part+k*1.02,14+Math.abs(k)*.5,r.s); line(E,m,part+k*1.02,14+Math.abs(k)*.5,part+k*1.08,21+Math.abs(k)*.6,r.s); }
  for (let x=25.5;x<=37.5;x+=.5) { const n=Math.round((x-25.5)*2), q=n%6, y=10.6+((x-31.5)/6)**2*1.7; if (q<5) line(E,m,x,y+(q===0||q===4?.5:0),x,y+[.5,1,1.6,1,.5][q],q>0&&q<4&&x<34?hi:r.l); } };
const hairShade = (E,m) => { if (!E.skinC) return; const s=E.ramp(E.skinC).s, sk=new Set([E.skinC,E.ramp(E.skinC).l,mix(E.skinC,E.ramp(E.skinC).l,.5)]); for (let y=m.y0;y<=m.y1+3;y++) for (let x=m.x0;x<=m.x1;x++) if (!m.h(x,y) && (m.h(x,y-2)||m.h(x,y-3)) && sk.has(E.G[y*E.FW+x])) E.sf(x,y,s); };
const hfront = (hole, side, o={}) => (E,c) => { const m=hcap(E,side,o); if (o.add) o.add(E,m); m.cut(FACEHOLE[hole](E)); ink(E,m,c); gleam(E,m,c,o); hairShade(E,m); if (o.wisps) { const r=E.ramp(c); for (const [a,b,d,e] of o.wisps) { line(E,null,a,b,(a+d)/2+.6,(b+e)/2,r.b); line(E,null,(a+d)/2+.6,(b+e)/2,d,e,r.s); } } if (o.post) o.post(E,c,m); };
const lock = (E,c,pts,lines=[]) => { const m=E.M().poly(pts), r=E.ramp(c), hi=mix(c,'#fffdf4',.4); ink(E,m,c,{deep:1}); lines.forEach(([a,b,d,e,k],i) => { line(E,m,a,b,d,e,k==='l'?hi:r.s); line(E,m,a+1.1,b,d+1.3,e,k==='l'?r.l:mix(c,r.s,.5)); line(E,m,a-1,b+1,d-1.4,e-2,i%2?r.l:r.s); }); return m; };
const frizz = (E,m,c) => { const r=E.ramp(c); E.each(m,(x,y,k,fx,fy)=>{ const q=(((fx>>1)*7+(fy>>1)*5+(fy>>2)*3+(fx&1)*2+(fy&1)*5)%13+13)%13; return q===0||q===4?r.l:q===7||q===8||q===2?r.s:q===11?mix(c,r.o,.5):null; }); };
const band = (E,x,y,w=3,c='#d6407f') => ink(E,E.M().box(x,y,w,2),c);
const sweep = (E,c) => { // long hair caught by the wind
  lock(E,c,[[27,18],[25,28],[20,36],[14,44],[12,54],[15,51],[15,60],[20,55],[21,63],[27,52],[30,34]],[[24,32,16,50],[26,36,20,56,'l'],[28,36,24,54]]);
  lock(E,c,[[35,14],[41,22],[46,32],[52,42],[54,52],[51,60],[48,56],[46,64],[41,60],[37,50],[33,32]],[[40,24,49,46,'l'],[38,28,46,56],[37,34,41,56],[43,30,52,50]]); };
const shortBack = (y1,w=8.6) => (E,c) => { const r=[]; for (let y=14;y<=y1;y++) r.push(y>y1-2?w-(y-y1+2):w); ink(E,E.M().rows(14,r,hx),c,{deep:1}); };
const H = {
 bob:{f:hfront('bang',26),b:shortBack(28,9)},
 long:{f:hfront('side',30),b:sweep},
 waves:{f:hfront('mid',29),b:(E,c)=>{ const m=E.M(); for (let y=16;y<58;y++) { const w=9+(y-16)*.09+1.4*Math.sin(y/2.6), k=2*Math.sin(y/9); m.box(Math.round(32-w+k*.3),y,Math.round(w*2+k),1); } for (let y=56;y<61;y++) m.box(24+(y-56),y,16-(y-56)*2,1); ink(E,m,c,{deep:1}); for (const x of [25,28,36,39]) for (let y=26;y<57;y++) E.on(m,[[x+Math.round(1.4*Math.sin(y/2.6+x)),y]],x%2?E.ramp(c).s:E.ramp(c).l); }},
 pony:{f:hfront('wisp',21),b:(E,c)=>{ lock(E,c,[[35,9],[40,4],[46,7],[50,16],[51,28],[55,40],[50,38],[49,48],[45,38],[42,24],[39,15]],[[42,8,47,26,'l'],[41,12,46,36],[46,14,51,34]]); band(E,36,8,3); }},
 lowpony:{f:(E,c)=>{ hfront('side',25)(E,c); lock(E,c,[[24,24],[28,26],[27,36],[25,46],[21,50],[21,38]],[[25,28,23,44]]); band(E,23,27,4); },b:shortBack(26)},
 pigtails:{f:hfront('bang',22),b:(E,c)=>{ lock(E,c,[[26,13],[18,12],[12,22],[9,36],[4,44],[11,44],[14,50],[18,38],[22,24]],[[19,16,12,38,'l'],[21,18,15,42]]); lock(E,c,[[38,13],[46,12],[52,22],[54,36],[60,44],[53,44],[50,50],[46,38],[42,24]],[[46,16,51,38,'l'],[43,18,49,42]]); band(E,22,14,2); band(E,40,14,2); }},
 braids:{f:(E,c)=>{ hfront('mid',24)(E,c); for (const x of [24,39.5]) { for (let i=0;i<7;i++) ink(E,E.M().ell(x+(i%2?.5:-.3),27+i*3.2,2.3,2.2),c); band(E,Math.round(x-1.5),48,3); } },b:shortBack(26)},
 buns:{f:hfront('bang',25),b:(E,c)=>{ ink(E,E.M().ell(24.5,8,4,4).ell(39.5,8,4,4),c,{deep:1}); shortBack(27)(E,c); }},
 topbun:{f:hfront('back',20),b:(E,c)=>{ ink(E,E.M().ell(33,4.5,4.6,4.2),c,{deep:1}); band(E,30,7,6); }},
 halfup:{f:hfront('wisp',28),b:(E,c)=>{ sweep(E,c); ink(E,E.M().ell(34,5.5,3.6,3.2),c); }},
 pixie:{f:hfront('side',22,{add:(E,m)=>m.px([[24,23],[25,23],[38,23],[39,23],[38,24],[23,19],[40,20]])})},
 part:{f:hfront('side',19)},
 crop:{f:hfront('back',18,{add:(E,m)=>m.box(27,14,9,2)})},
 messy:{f:hfront('wisp',21,{add:(E,m)=>m.poly([[24,14],[20,11],[24.5,9.5],[24,4],[29,7.5],[32,2],[35,6.5],[40,4],[39.5,9],[44,10],[40,15]])})},
 spiky:{f:hfront('wisp',21,{add:(E,m)=>m.poly([[24,18],[17,14],[23,12],[18,4],[27,7],[29,-1],[34,6],[41,0],[40.5,8],[48,7],[42,14],[46,19],[40,20]])})},
 quiff:{f:hfront('high',18,{add:(E,m)=>m.poly([[24,14],[22,7],[26,3],[34,2],[41,5],[40,14],[36,11],[30,13]])})},
 buzz:{f:(E,c)=>{ const m=E.M().rows(10,[4.5,6,7,7,7,7,7]).box(37,16,2,4).cut(FACEHOLE.high(E)); ink(E,m,c,{flat:true}); E.each(m,(x,y)=>(x+y)%2?E.ramp(c).s:null); }},
 afro:{b:(E,c)=>{ const m=E.M().ell(32,14.5,13.5,12.5); ink(E,m,c,{deep:1}); frizz(E,m,c); },f:(E,c)=>{ const m=E.M().ell(32,12.5,11.5,9.5).cut(FACEHOLE.back(E)).cut(E.M().box(0,20,64,20)); ink(E,m,c,{line:false,flat:true}); frizz(E,m,c); }},
 puffs:{b:(E,c)=>{ const m=E.M().ell(21.5,9.5,5.6,5.6).ell(42.5,9.5,5.6,5.6); ink(E,m,c,{deep:1}); frizz(E,m,c); },f:hfront('back',19,{post:(E,c,m)=>{ frizz(E,m,c); band(E,24,11,2); band(E,39,11,2); }})},
 curly:{b:(E,c)=>{ const m=E.M(); for (const [x,y] of [[22.5,14],[21,19],[21,24],[22,29],[25,32],[26,9]]) m.ell(x,y,3.8,3.6).ell(64-x,y,3.8,3.6); ink(E,m,c,{deep:1}); frizz(E,m,c); },f:hfront('wisp',26,{post:(E,c,m)=>frizz(E,m,c)})},
 locs:{b:(E,c)=>{ for (let i=0;i<8;i++) ink(E,limb(E,[[25+i*2,16],[21.5+i*3,32],[20+i*3.6,44+(i%3)*2]],[1.3,1.3,1.1]),c); },f:(E,c)=>{ hfront('mid',21)(E,c); for (const x of [24.5,39.5]) { const m=limb(E,[[x,20],[x,36]],[1.4,1.3]); ink(E,m,c); for (const y of [25,31]) E.on(m,[[x-1|0,y],[x|0,y],[x+1|0,y]],'#f4c03a'); } }},
 mohawk:{f:(E,c)=>{ H.buzz.f(E,E.ramp(c).s); ink(E,E.M().poly([[29,15],[27,6],[25,0],[30,2],[32,-5],[36,0],[42,-2],[39,7],[36,13]]),c,{deep:1}); }},
 shag:{f:hfront('wisp',26,{big:1,add:(E,m)=>m.poly([[25,18],[20,23],[24,23],[20,29],[26,27]]).poly([[39,18],[44,23],[40,23],[45,30],[38,27]])}),b:(E,c)=>lock(E,c,[[26,18],[22,32],[18,42],[23,40],[24,48],[29,42],[33,50],[37,42],[42,48],[42,39],[47,42],[42,30],[38,18]],[[26,28,24,42],[37,28,40,42,'l']])},
 hime:{f:hfront('bang',29),b:(E,c)=>{ const m=E.M().poly([[24,14],[40,14],[44,40],[46,66],[19,66],[21,40]]); ink(E,m,c,{deep:1}); for (const [x,d,k] of [[25,-3,'s'],[28,-2,'l'],[36,2,'s'],[39,4,'l']]) line(E,m,x,24,x+d,64,E.ramp(c)[k]); }},
 drills:{f:hfront('bang',23),b:(E,c)=>{ shortBack(26)(E,c); for (const s of [-1,1]) for (let i=0;i<7;i++) ink(E,E.M().ell(32+s*(12+i*.5),19+i*4,4.2-i*.42,2.5),c); }},
 comet:{f:hfront('side',22),b:(E,c)=>{ const m=lock(E,c,[[35,8],[44,1],[52,5],[54,18],[60,30],[62,46],[56,42],[56,58],[50,48],[46,30],[41,16]],[[44,5,53,30,'l'],[43,10,52,46],[50,12,59,40]]); for (const [x,y] of [[48,8],[51,20],[55,32],[54,46]]) E.art(x-1,y-1,['.w.','www','.w.'],{w:'#fff3b0'}); }},
 bald:{}
};
const EARS = new Set(['pony','topbun','pixie','part','crop','messy','spiky','quiff','buzz','puffs','mohawk','comet','pigtails','bald']);

/* ---------- tops ---------- */
/* Shoulders. An arm always tucks in behind the chest at the shoulder, and only its forearm and hand can cross in front.
   m is the chest, a the arm or sleeve, f draws it. The outline between them softens to a seam above the armpit. */
const FORE = .46;
const joint = (E,R,p,m,a,c,f,seam) => { const {G,FW,FH}=E, G0=G.slice(), z=limb(E,p,R.ar,FORE,1,2).or(E.M().ell(p[2][0],p[2][1],5,5)), q=E.ramp(c), edge=new Set([q.o,mix(q.o,'#0b0716',.5)]), pit=E.Y(33.2), yt=E.Y(29), shade=new Set([q.l,q.s,mix(q.b,q.s,.5),mix(q.b,q.l,.5),q.d||mix(c,'#34235f',.46)]), x0=Math.max(1,a.x0-7), x1=Math.min(FW-2,a.x1+7), y0=Math.max(1,a.y0-7), y1=Math.min(FH-2,a.y1+7); f();
  for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) { const rim=!m.h(x,y)&&(m.h(x+1,y)||m.h(x-1,y)||m.h(x,y+1)||m.h(x,y-1)); if ((m.h(x,y)||rim) && !z.h(x,y)) { const i=y*FW+x, g=G0[i]; if (!g) continue; if (y<pit && y>yt && a.h(x,y) && m.h(x,y) && shade.has(g)) { G[i]=q.b; continue; } G[i] = rim && a.h(x,y) && y<pit && edge.has(g) ? (seam||q.s) : g; } } };
const SLV = {0:0, s:.3, m:.6, l:.95};
const sleeves = (E,R,sl,g,ge=g) => [limb(E,R.R,R.ar,0,SLV[sl],g,ge), limb(E,R.L,R.ar,0,SLV[sl],g,ge)];
const paintTop = (E,c,R,o) => { // body, then both sleeves set into the shoulders
  const g=o.wide?1:.5, S=o.sl?sleeves(E,R,o.sl,g,o.bell||g+(o.sl==='s'?.3:0)):[], sv=s=>{ ink(E,s,o.sc||c,{round:1}); crease(E,s,s===S[0]?R.R:R.L,E.ramp(o.sc||c).s); if (o.sf) o.sf(E,s,o.sc||c,R); if (o.cuff) cuffs(E,s,R,SLV[o.sl],o.cuff===1?E.ramp(o.sc||c).s:o.cuff); };
  const m=o.mask?o.mask(E,R):body(E,R,o.y0||28,o.len||46,o.wide?1:.3); if (!o.sl&&!o.mask) m.cut(E.M().box(28,28,8,o.low||2)); ink(E,m,c,{deep:1}); const z=E.ramp(c).s; for (const [a,b,d,e] of [[R.sh[0]+1.6,33,R.sh[0]+4.4,35],[R.sh[1]-1.8,33,R.sh[1]-4.4,35.4],[R.wa[0],40.4,R.wa[0]+3.6,39],[R.wa[1],40,R.wa[1]-3.4,41.4],[R.wa[0]+.4,42,R.wa[0]+2.8,43]]) line(E,m,a,b,d,e,z); if (o.f) o.f(E,c,m,R); if (S[0]) { joint(E,R,R.R,m,S[0],c,()=>sv(S[0])); joint(E,R,R.L,m,S[1],c,()=>sv(S[1])); } };
const crease = (E,s,p,c) => { const [x,y]=p[1]; line(E,s,x-1.6,y-.8,x+1,y+.4,c); line(E,s,x-1.2,y+.8,x+1.4,y-1,c); };
const cuffs = (E,s,R,t,c) => { for (const p of [R.R,R.L]) E.each(limb(E,p,R.ar,t-.09,t,1.2).and(s),()=>c); };
const T = (len,sl,f,o={}) => { const q={len,sl,f,...o}; const d=(E,c,R)=>paintTop(E,c,R,q); d.sl=sl; return d; };
const rowsOf = (c2,n=4,w=1) => (E,c,m) => E.each(m,(x,y)=>((y+x*.12|0)%n)<w?c2:null);
const chest = (rows,pal) => (E,c,m) => E.art(31-Math.floor(rows[0].length/2),32,rows,pal);
const check = (E,c,m) => E.each(m,(x,y)=>(x%4===1&&y%4===1)?E.ramp(c).o:(x%4===1||y%4===1)?E.ramp(c).s:null);
const specks = (pal,k=13) => (E,c,m) => E.each(m,(x,y)=>{ const q=((x*5+y*9)%k+k)%k; return q===0?pal[((x+y)%pal.length+pal.length)%pal.length]:null; });
const mosaic = (E,c,m) => { const p=['#d8343f','#f4c03a','#2ea6a0','#5c86ee','#9a6fe0','#f58fbd']; E.each(m,(x,y)=>(x+y)%5===0||(x-y+100)%5===0?'#2b2d40':p[(((x+y)/5|0)*2+((x-y+100)/5|0))%6]); };
const G = (hem,fl,sl,f,o={}) => T(46,sl,(E,c,m,R)=>{ const r=E.ramp(c); for (const [a,b] of [[28,-.45],[32,.05],[35.5,.5]]) line(E,m,a,46,a+(hem-46)*b*fl*1.6,hem,r.s); if (f) f(E,c,m,R,hem); },{...o,mask:(E,R)=>{ const m=body(E,R,28,44,.3).or(drape(E,R,43,hem,fl)); if (!sl) m.cut(E.M().box(28,28,8,2)); for (let x=14;x<52;x+=4) m.p(x,hem,0); return m; }});
const sash = (col,y=41) => (E,c,m) => E.each(m,(x,yy)=>yy===y||yy===y+1?col:null);
const hood = (E,c) => { ink(E,E.M().rows(26,[4.5,5.5,4.5],31.5),c); };
const TD = ['#f58fbd','#f4c03a','#5cb8ee','#8bc34a','#7b4fc4'], tie_ = (E,m) => E.each(m,(x,y)=>TD[Math.round(Math.hypot(x-31,y-37)/1.5)%5]), GX = (E,s) => { E.each(s,(x,y)=>['#2b2360','#3b2f86','#5a3fa8'][((x+y>>2)%3+3)%3]); specks(['#ffffff','#f4c03a','#f58fbd'],9)(E,0,s); };
const top = {
 tee:T(46,'s'), tank:T(46,0,null,{low:3}), longtee:T(46,'l'), stripe:T(46,'s',rowsOf('#f5f6fa',4,2),{sf:(E,s)=>E.each(s,(x,y)=>(y%4)<2?'#f5f6fa':null)}),
 ringer:T(46,'s',(E,c,m)=>E.dots([[29,28],[30,29],[31,29],[32,29],[33,28]],'#f5f6fa'),{cuff:'#f5f6fa'}), crop:T(38,'s',(E,c,m,R)=>E.each(m,(x,y)=>y===38?E.ramp(c).s:null)),
 button:T(46,'l',(E,c,m)=>{ E.dots([[29,28],[28,29],[29,29],[33,28],[34,29],[33,29]],E.ramp(c).l); for (let y=30;y<46;y++) E.set(31,y,y%4===0?'#ffffff':E.ramp(c).s); }),
 flannel:T(47,'l',(E,c,m)=>{ check(E,c,m); for (let y=29;y<47;y++) E.set(31,y,E.ramp(c).o); },{sf:(E,s,c)=>check(E,c,s)}),
 hoodie:T(47,'l',(E,c,m,R)=>{ hood(E,c); E.dots([[30,30],[30,31],[30,32],[33,30],[33,31]],'#ffffff'); ink(E,E.M().rows(40,[3,4,4.5],31.5),E.ramp(c).s,{line:false}); },{cuff:1,wide:1}),
 sweater:T(47,'l',(E,c,m)=>{ E.each(m,(x,y)=>y>=46?E.ramp(c).s:(x+y*2)%5===0&&y>31?E.ramp(c).s:null); ink(E,E.M().rows(26,[3,3],31.5),c); },{cuff:1,wide:1}),
 heart:T(46,'s',chest(['.h.h.','hhhhh','hhhhh','.hhh.','..h..'],{h:'#ffffff'})), paw:T(46,'s',chest(['k...k','kk.kk','kkkkk','kykyk','kkkkk','.kkk.'],{k:'#2b2d40',y:'#f4c03a'})),
 sundress:G(55,.55,0,sash('#ffffff',40)), shirtdress:G(54,.28,'s'),
 turtle:T(46,'l',(E,c)=>ink(E,E.M().rows(25,[2.6,3,3],31.5),c)),
 sailor:T(46,'l',(E,c)=>{ ink(E,E.M().poly([[26,28.5],[37,28.5],[32.5,36],[30.5,36]]),'#3563c9'); E.dots([[30,28],[31,28],[32,28],[31,29],[32,29],[31,30]],'#f5f6fa'); ink(E,E.M().poly([[31.5,36],[28,34],[28,39]]).poly([[31.5,36],[35,34],[35,39]]),'#d8343f'); }),
 star:T(46,'s',chest(['...s...','..sss..','sssssss','.sssss.','.ss.ss.'],{s:'#f4c03a'})), tiedye:T(46,'s',(E,c,m)=>tie_(E,m),{sf:(E,s)=>tie_(E,s)}),
 dino:T(46,'s',chest(['....ggg','....gwg','g..gggg','gg.ggg.','.ggggg.','..g.g..'],{g:'#3a9150',w:'#ffffff'})),
 jersey:T(46,'s',(E,c,m,R)=>{ E.each(m,(x,y)=>{ const [l,r]=span(R,y+.5); return x<l+1.5||x>r-2.5?'#f5f6fa':null; }); E.art(29,32,['nnnn','n..n','..nn','.nn.','.n..','.n..'],{n:'#f5f6fa'}); },{cuff:'#f5f6fa'}),
 pinafore:G(54,.5,'l',(E,c,m,R)=>{ E.each(body(E,R,28,33,.3),()=>'#f5f6fa'); for (let y=28;y<34;y++) E.dots([[28,y],[35,y]],c); E.dots([[28,34],[35,34]],'#f4c03a'); },{sc:'#f5f6fa'}),
 polka:G(55,.6,'s',(E,c,m,R)=>{ E.each(m,(x,y)=>x%4===0&&y%4===(x%8?0:2)?'#ffffff':null); sash('#2b2d40',40)(E,c,m); }),
 knit:T(47,'l',(E,c,m)=>{ E.each(m,(x,y)=>y===32||y===40?'#f5f6fa':y===36?(x%2?'#f5f6fa':null):(y===35||y===37)&&x%4===0?'#f5f6fa':y===34||y===38?(x%4===2?'#f5f6fa':null):null); ink(E,E.M().rows(26,[3,3],31.5),c); },{cuff:1,wide:1}),
 stained:T(46,'l',mosaic,{sf:(E,s,c)=>mosaic(E,c,s)}),
 gown:G(78,.42,0,(E,c,m)=>{ E.each(m,(x,y)=>y>46&&(x*3+y*7)%17===0?'#ffffff':null); sash('#f4c03a',40)(E,c,m); }),
 sequin:G(78,.2,'l',(E,c,m)=>E.each(m,(x,y)=>(x+y)%2===0&&(x*7+y*3)%5<2?E.ramp(c).l:(x*3+y)%7===0?'#ffffff':null)),
 galaxy:T(47,'l',(E,c,m)=>GX(E,m),{sf:(E,s)=>GX(E,s),wide:1}),
 aurora:G(78,.44,'l',(E,c,m)=>{ E.each(m,(x,y)=>['#35d0a8','#3fb6d8','#6f7df0','#b06bf0','#f285d8'][Math.max(0,Math.min(4,(y-28+Math.round(3*Math.sin(x/3)))/10|0))]); specks(['#ffffff'],15)(E,c,m); })
};

/* ---------- bottoms ---------- */
const legsOf = (E,R,t1,g=.5,ge=g) => [limb(E,R.hr,R.lr,0,t1,g,ge), limb(E,R.hl,R.lr,0,t1,g,ge)];
const P_ = (t1,f,o={}) => (E,c,R) => { const g=o.wide?1.1:.35, [a,b]=legsOf(E,R,t1,g,o.fl===undefined?g:o.fl), w=body(E,R,43,49,o.wide?.6:.2); ink(E,a,c,{round:1}); const m=b.or(w).or(a.and(E.M().box(0,0,64,51))); ink(E,m,c,{round:1}); line(E,m,32,48,32,51,E.ramp(c).o); const all=E.M().or(m).or(limb(E,R.hr,R.lr,0,t1,g,o.fl===undefined?g:o.fl)); line(E,all,28,52,30,50,E.ramp(c).s); line(E,all,36,52,34,50,E.ramp(c).s); for (const p of [R.hl,R.hr]) { const [x,y]=p[1]; line(E,all,x-2.4,y-1,x+.4,y,E.ramp(c).s); line(E,all,x-2,y+1.2,x+1.2,y+.4,E.ramp(c).s); line(E,all,x+2.2,y-1.4,x-.2,y-.6,E.ramp(c).s); const [u,v]=p[2]; line(E,all,u-1.6,v-4,u+.8,v-3.2,E.ramp(c).s); } if (o.belt) E.each(all,(x,y)=>y===43||y===44?o.belt:null); if (f) f(E,c,all,R); };
const S_ = (hem,fl,f,o={}) => (E,c,R) => { const m=drape(E,R,43,hem,fl); for (let x=10;x<56;x+=4) m.p(x,hem,0); ink(E,m,c,{deep:1}); const r=E.ramp(c); for (const [a,b] of [[28,-.5],[32,.05],[36,.55]]) line(E,m,a,45,a+(hem-45)*b*fl*1.7,hem,r.s); E.each(m,(x,y)=>y===43?r.o:y===44?r.l:null); if (f) f(E,c,m,R); };
const hemBand = (R,E,t0,t1,g,fn) => [R.hl,R.hr].forEach(p=>E.each(limb(E,p,R.lr,t0,t1,g),fn));
const bot = {
 jeans:P_(.96,(E,c,m)=>{ E.each(m,(x,y)=>y===43?E.ramp(c).o:null); E.on(m,[[27,55],[28,56],[28,57],[37,55],[37,56],[27,62],[38,62]],E.ramp(c).l); }), shorts:P_(.3), leggings:P_(1,null), joggers:P_(.95,(E,c,m,R)=>hemBand(R,E,.88,.95,1.1,()=>E.ramp(c).s),{wide:1}),
 skirt:S_(55,.42), pleated:S_(55,.62,(E,c,m)=>E.each(m,(x,y)=>y>45&&x%3===0?E.ramp(c).s:y>45&&x%3===1?E.ramp(c).l:null)), midi:S_(67,.32),
 cargo:P_(.96,(E,c,m,R)=>{ ink(E,E.M().box(Math.round(R.hl[1][0]-5.4),55,4,5),c); ink(E,E.M().box(Math.round(R.hr[1][0]+1.4),55,4,5),c); },{wide:1,belt:'#4c5168'}),
 rolled:P_(.86,(E,c,m,R)=>hemBand(R,E,.8,.86,.7,()=>E.ramp(c).l)), plaidskirt:S_(55,.62,check), flares:P_(1,null,{fl:2.9}),
 stripepants:P_(.96,(E,c,m)=>E.each(m,(x,y)=>x%3===0&&y>45?'#f5f6fa':null)), overshorts:P_(.36,(E,c,m)=>E.dots([[31,43],[32,43],[31,44],[32,44]],'#f4c03a'),{wide:1,belt:'#8f5a36'}),
 tutu:(E,c,R)=>{ const m=drape(E,R,44,51,1.35); for (let x=10;x<56;x+=3) m.p(x,51,0); ink(E,m,c,{deep:1}); E.each(m,(x,y)=>(x+y)%3===0?E.ramp(c).l:null); E.each(body(E,R,43,44,.4),()=>E.ramp(c).s); },
 camo:P_(.96,(E,c,m)=>E.each(m,(x,y)=>{ const q=Math.sin(x*1.1+y*.6)+Math.sin(y*.9-x*.4); return q>.8?E.ramp(c).s:q<-.9?E.ramp(c).o:null; }),{wide:1,belt:'#2b2d40'}),
 wrap:S_(68,.4,specks(['#ffffff','#f4c03a','#f58fbd'],11)), sparkle:P_(1,(E,c,m)=>E.each(m,(x,y)=>(x*5+y*3)%8===0?'#ffffff':(x+y)%3===0?E.ramp(c).l:null)),
 lava:P_(.96,(E,c,m)=>E.each(m,(x,y)=>{ const q=Math.sin(x*1.4)+Math.sin(y*.7+x*.8); return q>.8?'#f4c03a':q>.1?'#ef7d2d':'#3a1f2b'; })),
 rainbow:S_(66,.42,(E,c,m)=>E.each(m,(x,y)=>y>44?['#d8343f','#ef7d2d','#f4c03a','#3a9150','#3563c9','#7b4fc4'][Math.min(5,(y-45)/3.6|0)]:null))
};

/* ---------- shoes ---------- */
const FOOT = g => [[[37.6,74],[42,74],[44.4,77.4],[44.9,79.6],[44.6,81],[37.6-g,81]],[[26.4,74],[30.8,74],[30.6,81],[22.6-g,81],[22.6-g,79.6],[23.4,78],[26,76.6]]], BASEA = [[40,75.5],[28.4,76]];
const footShift = (R,i) => { const p=(i?R.hl:R.hr)[2]; return [p[0]-BASEA[i][0], p[1]-BASEA[i][1]]; };
const feet = (E,R,g=0) => FOOT(g).map((p,i) => { const [a,b]=footShift(R,i); return E.M().poly(p.map(([x,y])=>[x+a,y+b])); });
const K = (t0,f,o={}) => (E,c,R) => { [R.hr,R.hl].forEach((p,i) => { const [a,b]=footShift(R,i), q=p.map(([x,y])=>[x-a,y-b]); E.shift(a,b); const m=E.M().poly(FOOT(o.wide||0)[i]); if (t0<1) m.or(limb(E,q,R.lr,t0,1,o.g===undefined?.55:o.g)); ink(E,m,c,{round:1}); if (o.sole) E.each(m,(x,y)=>y>=(o.thick?79:80)?o.sole:null); const z=E.ramp(c); line(E,m,i?23.4:39.4,79.4,i?30:44.2,79.4,z.o); line(E,m,i?25.4:41,76.8,i?27:43,77.6,z.s); if (f) f(E,c,m,BASEA[i],i); E.shift(0,0); }); };
const laces = (col,ys) => (E,c,m,a,i) => ys.forEach(y=>E.on(m,[[Math.round(a[0]-.6+(i?0:(y-76)*.16)),y]],col));
const shoe = {
 sneakers:K(.95,(E,c,m,a,i)=>{ E.on(m,(i?[[-3.4,78],[-2.4,77],[-1.4,78]]:[[1,77],[2,78],[0,78]]).map(([x,y])=>[Math.round(a[0]+x),y]),'#ffffff'); },{sole:'#f5f6fa'}), hightops:K(.88,laces('#ffffff',[72,74,76,78]),{sole:'#f5f6fa'}), boots:K(.72,laces('#cfe9ff',[65,69,73]),{sole:'#1c1830'}), flats:K(1.1,null),
 sandals:(E,c,R)=>{ feet(E,R).forEach((m,i)=>{ E.each(m,(x,y)=>y>=80?E.ramp(c).o:y===77||y===78&&x%2?c:null); }); hemBand(R,E,.93,.96,.1,()=>c); },
 rain:K(.68,(E,c,m,a,i)=>{ E.each(m,(x,y)=>y===64||y===65?E.ramp(c).l:null); E.on(m,[[Math.round(a[0]-1),70],[Math.round(a[0]-1),71],[Math.round(a[0]-1),72]],'#ffffff'); },{sole:'#4c5168',g:.9}),
 socks:(E,c,R)=>{ [R.hr,R.hl].forEach(p=>ink(E,limb(E,p,R.lr,.76,1,.2),'#f5f6fa',{round:1})); K(1.1,null,{sole:'#1c1830'})(E,c,R); },
 cowboy:K(.68,(E,c,m,a)=>{ const x=Math.round(a[0]-.5); E.on(m,[[x,66],[x-1,67],[x+1,67],[x,68],[x-1,70],[x+1,70],[x,71]],'#f5f6fa'); },{sole:'#3b2a2a',g:.8}),
 skates:(E,c,R)=>{ K(.82,(E,c,m)=>E.each(m,(x,y)=>y===72?'#ffffff':null))(E,c,R); for (const x of [R.hl[2][0]-4.4,R.hl[2][0]+.4,R.hr[2][0]-1.4,R.hr[2][0]+3]) ink(E,E.M().ell(x,82.3+(x<34?R.hl[2][1]-76:R.hr[2][1]-75.5),1.6,1.6),'#f4c03a'); },
 platform:K(.6,laces('#f4c03a',[60,63,66,69,72,75]),{sole:'#1c1830',thick:1,wide:.6,g:.7}),
 winged:(E,c,R)=>{ for (const [x,s,q] of [[R.hl[2][0]-2.4,-1,R.hl[2][1]-76],[R.hr[2][0]+3,1,R.hr[2][1]-75.5]]) ink(E,E.M().poly([[x,76],[x+s*8,73],[x+s*5,71.5],[x+s*10,67],[x+s*5,67.5],[x+s*7,62],[x,69]].map(([a,b])=>[a,b+q])),'#ffffff',{deep:1}); K(.74,null,{sole:'#f4c03a'})(E,c,R); },
 glass:K(1.05,(E,c,m)=>{ E.each(m,(x,y)=>(x+y)%3?'#bfeaff':'#ffffff'); })
};
const OVERPANTS = new Set(['boots','rain','cowboy','skates','platform','winged']);

/* ---------- jackets ---------- */
const J = (len,sl,f,o={}) => { const d=(E,c,R)=>{ const S=sl?sleeves(E,R,sl,1.1,o.bell||1.1):[], sv=s=>{ ink(E,s,o.sc||c,{round:1}); crease(E,s,s===S[0]?R.R:R.L,E.ramp(o.sc||c).s); if (o.sf) o.sf(E,s,o.sc||c); if (o.cuff) cuffs(E,s,R,SLV[sl],o.cuff); }; const m=body(E,R,28,Math.min(len,47),1.1), mb=body(E,R,28,Math.min(len,47),1.1); if (len>47) m.or(drape(E,R,46,len,o.fl||.3,1.1)); const g=o.gap===undefined?2.4:o.gap; if (g) { m.cut(E.M().poly([[29,26],[34,26],[31.5+g,34],[32+g+(len-40)*.06,len+2],[31-g-(len-40)*.1,len+2],[31.5-g,34]])); } ink(E,m,c,{deep:1}); const z=E.ramp(c).s; line(E,m,R.sh[0]+1,34,R.sh[0]+3.4,36,z); line(E,m,R.sh[1]-1,34,R.sh[1]-3.4,36,z); line(E,m,R.wa[0]-.6,41,R.wa[0]+1.8,40,z); if (f) f(E,c,m,R); if (S[0]) { joint(E,R,R.R,mb,S[0],c,()=>sv(S[0])); joint(E,R,R.L,mb,S[1],c,()=>sv(S[1])); } }; d.sl=sl; return d; };
const lapel = (E,m,c) => { line(E,m,28,29,28,36,c); line(E,m,35,29,35,36,c); };
const over = {
 denim:J(43,'l',(E,c,m)=>{ lapel(E,m,E.ramp(c).l); E.each(m,(x,y)=>y===33||y===42?E.ramp(c).s:null); E.on(m,[[28,38],[28,41],[35,38]],'#f4c03a'); }),
 cardigan:J(49,'l',(E,c,m)=>E.on(m,[[28,36],[28,40],[28,44]],'#ffffff'),{cuff:'#ffffff'}),
 vest:J(46,0,(E,c,m)=>{ for (const x of [25,36]) { ink(E,E.M().box(x,32,3,2),E.ramp(c).s); ink(E,E.M().box(x,39,3,4),E.ramp(c).s); } }),
 bomber:J(45,'l',(E,c,m)=>{ E.each(m,(x,y)=>y>=44?E.ramp(c).o:null); lapel(E,m,E.ramp(c).l); },{cuff:'#2b2d40'}),
 raincoat:J(58,'l',(E,c,m)=>{ hood(E,c); for (const y of [33,38,43,48]) E.set(31,y,'#ffffff'); line(E,m,32,30,33,57,E.ramp(c).s); },{gap:0}),
 varsity:J(45,'l',(E,c,m)=>{ E.each(m,(x,y)=>y>=44?(y%2?'#f5f6fa':c):null); E.art(26,32,['g.','g.','gg'],{g:'#f4c03a'}); },{sc:'#f5f6fa'}),
 puffer:J(46,0,(E,c,m)=>E.each(m,(x,y)=>(y-28)%4===3?E.ramp(c).s:(y-28)%4===0?E.ramp(c).l:null),{gap:1.2}),
 leather:J(43,'l',(E,c,m)=>{ lapel(E,m,'#c9cfdf'); E.on(m,[[27,33],[36,33]],'#c9cfdf'); E.each(m,(x,y)=>y===42?E.ramp(c).o:null); }),
 lab:J(64,'l',(E,c,m)=>{ lapel(E,m,E.ramp(c).s); E.on(m,[[25,48],[26,48],[27,48],[37,48],[38,48],[39,48]],E.ramp(c).s); E.dots([[36,33]],'#d8343f'); E.dots([[37,33]],'#3563c9'); },{fl:.28}),
 parka:J(54,'l',(E,c,m)=>{ const f=E.M().rows(26,[6,7,6],31.5); ink(E,f,'#f3e4c8'); E.each(f,(x,y)=>(x+y)%3===0?'#d9b88a':null); E.each(m,(x,y)=>y>=52?'#f3e4c8':null); },{gap:1,cuff:'#f3e4c8'}),
 kimono:J(64,'m',(E,c,m)=>{ specks(['#ffffff','#f58fbd'],12)(E,c,m); E.each(m,(x,y)=>y>=39&&y<=42?'#2b2d40':y===40?'#f4c03a':null); },{gap:1,bell:3.4,sf:(E,s,c)=>specks(['#ffffff','#f58fbd'],12)(E,c,s)}),
 cape:(E,c,R)=>{ ink(E,E.M().poly([[28,27],[35,27],[R.sh[1]+2,31],[R.sh[1]+1,35],[31.5,32],[R.sh[0]-1,35],[R.sh[0]-2,31]]),c); E.dots([[31,30],[32,30],[31,31],[32,31]],'#f4c03a'); },
 champ:J(66,'l',(E,c,m)=>{ ink(E,E.M().rows(26,[5,6,5.5],31.5),'#ffffff'); E.each(m,(x,y)=>y>=64?'#f4c03a':null); line(E,m,28,30,26,64,'#f4c03a'); line(E,m,35,30,38,64,'#f4c03a'); ink(E,E.M().box(24,29,3,2),'#f4c03a'); ink(E,E.M().box(37,29,3,2),'#f4c03a'); },{cuff:'#f4c03a'}),
 star:(E,c,R)=>{ ink(E,E.M().poly([[28,26],[35,26],[R.sh[1]+3,31],[R.sh[1]+2,37],[31.5,33],[R.sh[0]-2,37],[R.sh[0]-3,31]]),'#3b2f86'); E.art(30,29,['.y.','yyy','.y.'],{y:'#ffe98a'}); }
};
const wrapBack = (E,c,f) => { const m=E.M().poly([[27,28],[37,28],[46,44],[55,66],[50,72],[44,69],[38,75],[31,70],[24,74],[17,66],[21,46]]); ink(E,m,c,{deep:1}); for (const [a,b,d,e] of [[28,40,22,68],[36,40,44,66],[33,44,34,68]]) line(E,m,a,b,d,e,E.ramp(c).s); if (f) f(m); };
const overBack = { cape:(E,c)=>wrapBack(E,c), star:(E)=>wrapBack(E,'#2b2360',m=>E.each(m,(x,y)=>y>70?'#f4c03a':(x*7+y*11)%23===0?'#ffffff':(x*3+y*5)%31===0?'#f58fbd':null)) };

/* ---------- hats; hide = hair above this row is tucked under ---------- */
const hat = {
 cap:[14,(E,c)=>{ const m=E.M().rows(5,[4,6,7.5,8.5,8.5,8.5,8.5,8.5,8.5],hx); ink(E,m,c,{deep:1}); E.each(m,(x,y)=>x===31||x===32?E.ramp(c).s:null); ink(E,E.M().poly([[38,12.5],[38,16],[22,17.5],[19,16],[23,12.8]]),c); E.set(32,4,E.ramp(c).o); }],
 beanie:[14,(E,c)=>{ const m=E.M().rows(3,[4,6,7.5,8.5,8.5,8.5,8.5,8.5],hx); ink(E,m,c,{deep:1}); E.each(m,(x,y)=>x%3===0?E.ramp(c).s:null); ink(E,E.M().rows(11,[9,9,9,9],hx),E.ramp(c).l); }],
 bow:[0,(E,c)=>{ ink(E,E.M().poly([[31,8],[27,1],[23,-4],[21,0],[23,6]]).poly([[31,8],[36,1],[40,-5],[42,-1],[40,6]]),c,{deep:1}); ink(E,E.M().box(30,6,3,4),c); }],
 band:[0,(E,c)=>ink(E,E.M().poly([[23.6,16],[24,11],[28,8],[36,8],[40,11],[40.4,16],[38.6,16],[38,13],[35,10.6],[29,10.6],[26,13],[25.4,16]]),c)],
 bucket:[14,(E,c)=>{ ink(E,E.M().rows(4,[6,7.5,8,8,8,8],hx),c); const b=E.M().rows(10,[9,10.5,12,12.5,12],hx-.5); ink(E,b,c,{deep:1}); E.each(b,(x,y)=>y===12?E.ramp(c).s:null); }],
 catears:[0,(E,c)=>{ ink(E,E.M().poly([[24,12],[23,1],[30,8]]).poly([[40,12],[41,1],[34,8]]),c); ink(E,E.M().poly([[25.4,9],[25,4.4],[28.4,8]]).poly([[38.6,9],[39,4.4],[35.6,8]]),'#f9a8c8',{line:false,flat:true}); }],
 beret:[11,(E,c)=>{ ink(E,E.M().ell(34,8,11,4.6),c,{deep:1}); ink(E,E.M().box(33,2,2,2),c); }],
 visor:[0,(E,c)=>{ ink(E,E.M().rows(11,[8.5,8.5],hx),'#f5f6fa'); ink(E,E.M().poly([[38,13],[38,16],[21,17],[18,15.4],[24,12.6]]),c); }],
 straw:[13,(E,c)=>{ const s='#eac477'; ink(E,E.M().rows(2,[5,6.5,7.5,7.5,7.5,7.5,7.5],hx),s); ink(E,E.M().rows(8,[7.6,7.6],hx),c); const b=E.M().ell(31.5,12,15,3.4); ink(E,b,s); E.each(b,(x,y)=>(x+y)%3===0?'#c99a4a':null); }],
 flowers:[0,(E,c)=>{ E.each(E.M().poly([[24,14],[25,11],[29,9],[35,9],[39,11],[40,14],[37,11.4],[27,11.4]]),()=>'#3a9150'); [[24.5,13],[27.5,10.5],[32,9.5],[36.5,10.5],[39.5,13]].forEach(([x,y],i)=>{ ink(E,E.M().ell(x,y,2.1,2.1),[c,'#ffffff',c,'#f58fbd',c][i]); E.set(x|0,y|0,'#f4c03a'); }); }],
 phones:[0,(E,c)=>{ ink(E,E.M().poly([[23,19],[23,11],[27,6],[37,6],[41,11],[41,19],[39.4,19],[39.4,12],[36,8],[28,8],[24.6,12],[24.6,19]]),'#4c5168'); ink(E,E.M().box(22,17,3,6).box(39,17,3,6),c); }],
 party:[0,(E,c)=>{ const m=E.M().poly([[34,-8],[39,9],[27,8]]); ink(E,m,c,{deep:1}); E.each(m,(x,y)=>((x+y)%5+5)%5===0?'#ffffff':null); ink(E,E.M().ell(34,-8,2.4,2.4),'#f4c03a'); }],
 santa:[12,(E,c)=>{ ink(E,E.M().poly([[24,12],[27,3],[34,-1],[43,4],[46,12],[42,9],[40,12]]),c,{deep:1}); ink(E,E.M().ell(46,13.5,2.5,2.5),'#ffffff'); ink(E,E.M().rows(11,[9,9,9],hx),'#ffffff'); }],
 cowboy:[13,(E,c)=>{ ink(E,E.M().poly([[25.5,12],[26,3],[29,1.6],[32,4],[35,1.6],[38,3],[38.5,12]]),c,{deep:1}); ink(E,E.M().rows(9,[6.8,6.8],hx),'#3b2a2a'); ink(E,E.M().poly([[16,7],[21,11],[42,11],[48,7],[46,13],[39,15],[24,15],[18,13]]),c); }],
 antlers:[0,(E)=>ink(E,E.M().poly([[28,9],[25,4],[20,3],[18,-3],[21,0],[23,-5],[24.6,0],[27,-3],[27,3],[30,8]]).poly([[36,9],[39,4],[44,3],[46,-3],[43,0],[41,-5],[39.4,0],[37,-3],[37,3],[34,8]]),'#8f5a36')],
 explorer:[13,(E,c)=>{ const k=c==='#f5f6fa'?'#d9b88a':c; ink(E,E.M().rows(3,[5,7,8,8.5,8.5,8.5,8.5,8.5],hx),k,{deep:1}); ink(E,E.M().ell(31.5,12,12.5,2.8),k); ink(E,E.M().ell(31,7.5,2.5,2.4),'#fff3b0'); }],
 wizard:[13,(E,c)=>{ const m=E.M().poly([[25,12],[29,0],[34,-9],[42,-12],[38,-6],[39,12]]); ink(E,m,c,{deep:1}); E.art(30,3,['.y.','yyy','.y.'],{y:'#ffe98a'}); E.set(35,-2,'#ffe98a'); E.set(36,7,'#ffe98a'); ink(E,E.M().ell(32,12.5,15.5,3),c); }],
 dinohood:[40,(E,c)=>{ ink(E,E.M().poly([[28,7],[28,1],[31,4],[32,-3],[35,3],[38,-1],[38,7]]),'#f4c03a'); const m=E.M().rows(5,[5,7,8.5,9.5,10,10,10,10,10,10,10,10,10,10,10,10,10,10,9.5,9,8,7],hx).cut(E.M().ell(31,20.5,6.9,7.4)); ink(E,m,c,{deep:1}); ink(E,E.M().ell(26.5,8.5,1.8,1.8).ell(37.5,8.5,1.8,1.8),'#ffffff'); E.dots([[26,8],[37,8]],'#2b2d40'); for (let x=26;x<37;x+=2) E.set(x,13,'#ffffff'); }],
 tiara:[0,(E,c)=>{ ink(E,E.M().poly([[25,12],[25,8],[28,9.5],[29,5.5],[31,8],[32,3],[33,8],[35,5.5],[36,9.5],[39,8],[39,12]]),'#f4d160'); E.dots([[32,9],[32,10],[31,9],[31,10]],c); E.dots([[28,11],[36,11]],c); }],
 tophat:[13,(E,c)=>{ ink(E,E.M().box(26,-5,13,17),c,{deep:1}); ink(E,E.M().box(26,7,13,3),'#d6407f'); ink(E,E.M().ell(32,12.4,11.5,2.4),c); }],
 astro:[4,(E,c)=>{ const r=E.M().ell(32,17,13.5,13.5).cut(E.M().ell(31,17.5,10.6,10.2)); E.each(E.M().ell(31,17.5,10.6,10.2),(x,y,k)=>(x+y>38&&x+y<42)||x+y===44?(k?mix(k,'#ffffff',.6):'#dff2ff'):k?null:'#cfe6ff66'); ink(E,r,'#f5f6fa',{deep:1}); ink(E,E.M().box(17,15,3,6).box(44,15,3,6),c); }],
 halo:[0,(E)=>ink(E,E.M().ell(32,2.5,8,2.6).cut(E.M().ell(32,2.5,5.2,1)),'#ffe98a')],
 crown:[0,(E,c)=>{ ink(E,E.M().poly([[24,12],[22.6,2],[27,6.5],[29,0],[32,5.5],[35,0],[37,6.5],[41.4,2],[40,12]]),'#f4c03a',{deep:1}); E.dots([[31,8],[32,8],[31,9],[32,9]],c); E.dots([[27,9],[36,9]],'#5cb8ee'); }],
 comet:[0,(E)=>{ ink(E,E.M().poly([[23.6,14],[24.4,10],[28,7.6],[36,7.6],[39.6,10],[40.4,14],[38,11.6],[35,9.8],[29,9.8],[26,11.6]]),'#c9b8ff'); [[22,6],[27,1],[32,-2],[37,1],[42,6]].forEach(([x,y],i)=>E.art(x-2,y-2,['..w..','..w..','wwwww','.www.','.w.w.'],{w:i%2?'#8fe3ff':'#ffe98a'})); }]
};

/* ---------- glasses, neck, bags, things to hold ---------- */
const gl = c => c==='#f5f6fa'?'#2b2d40':c;
const face = {
 round:(E,c)=>{ for (const x of [27.5,34]) E.each(E.M().ell(x,19,2.9,2.9).cut(E.M().ell(x,19,1.9,1.9)),()=>c); E.dots([[30,18],[31,18],[37,18],[38,18]],c); },
 square:(E,c)=>{ for (const x of [25,32]) E.each(E.M().box(x,17,5,5).cut(E.M().box(x+1,18,3,3)),()=>c); E.dots([[30,18],[31,18],[37,18],[38,18]],c); },
 shades:(E,c)=>{ for (const x of [25,32]) { E.each(E.M().box(x,17,5,3).box(x+1,20,3,1),()=>gl(c)); E.dots([[x+1,17],[x,18]],'#ffffff'); } E.dots([[30,17],[31,17],[37,17],[38,17]],'#1c1633'); },
 stars:(E,c)=>{ for (const x of [25,34]) E.art(x,21,['.s.','sss'],{s:c==='#f5f6fa'?'#f4c03a':c}); },
 bandage:(E)=>E.art(28,20,['bbbbb','bwwwb'],{b:'#d99b6a',w:'#fff3df'}),
 heartglass:(E,c)=>{ const k=c==='#f5f6fa'?'#f58fbd':c; for (const x of [25,32]) { E.art(x,17,['hh.hh','hhhhh','hhhhh','.hhh.','..h..'],{h:k}); E.set(x,17,'#ffffff'); E.set(x+1,18,'#ffffff'); } E.dots([[30,18],[31,18],[37,18]],'#1c1633'); },
 whiskers:(E)=>E.dots([[24,21],[25,21],[26,21],[24,23],[25,23],[36,21],[37,21],[38,21],[37,23],[38,23],[30,21]],'#4c3040'),
 goggles:(E,c)=>{ E.each(E.M().rows(12,[8,8],hx),()=>'#5a3a2a'); for (const x of [28,35]) { ink(E,E.M().ell(x,12.5,3.2,2.6),'#c98a12'); E.each(E.M().ell(x,12.5,2,1.5),(x,y)=>(x+y)%4===0?'#ffffff':c==='#f5f6fa'?'#8fd0f0':c); } },
 monocle:(E)=>{ E.each(E.M().ell(34,19,2.9,2.9).cut(E.M().ell(34,19,1.9,1.9)),()=>'#f4c03a'); for (let y=22;y<30;y++) E.set(36,y,y%2?'#f4c03a':'#b8801a'); },
 gems:(E,c)=>{ E.dots([[25,16],[36,16],[25,21],[36,21]],'#ff8fd0'); E.dots([[30,14],[31,14]],gl(c)); }
};
const neck = {
 scarf:(E,c,R)=>{ const t=E.M().poly([[35,28],[39,29],[46,38],[43,41],[41,38],[34,32]]); ink(E,t,c,{deep:1}); line(E,t,41,38,45,36,E.ramp(c).l); ink(E,E.M().rows(26,[5,6,5.5,4],31.5),c,{deep:1}); },
 bandana:(E,c)=>{ ink(E,E.M().poly([[26,27.4],[37,27.4],[31.5,34.5]]),c); E.dots([[29,29],[33,29],[31,31]],'#ffffff'); },
 necklace:(E,c)=>{ E.dots([[29,28],[29,29],[30,30],[31,31],[32,31],[33,30],[34,29],[34,28]],'#f4c03a'); ink(E,E.M().box(31,32,2,2),c); },
 bowtie:(E,c)=>{ ink(E,E.M().poly([[31.5,29],[27,26.6],[27,31.6]]).poly([[31.5,29],[36,26.6],[36,31.6]]),c); E.dots([[31,28],[31,29]],E.ramp(c).o); },
 tie:(E,c)=>ink(E,E.M().poly([[30,28],[33,28],[32.4,30],[33.6,38],[31.6,41],[29.6,38],[30.6,30]]),c),
 pearls:(E)=>[[28,28],[29,29],[30,30],[32,30],[33,29],[35,28],[31,31]].forEach(([x,y])=>E.set(x,y,'#ffffff')),
 lei:(E,c)=>[[27,28],[28,32],[31,34.5],[34.5,32],[36,28]].forEach(([x,y],i)=>{ ink(E,E.M().ell(x,y,1.9,1.9),i%2?'#ffffff':c); E.set(x|0,y|0,'#f4c03a'); }),
 medal:(E,c)=>{ const m=E.M().poly([[28,28],[30,28],[32.4,36],[31,36]]).poly([[33.4,28],[35.4,28],[32.6,36],[31.2,36]]); E.each(m,()=>c); ink(E,E.M().ell(31.8,38,2.8,2.8),'#f4c03a'); E.set(31,37,'#fff3b0'); },
 boa:(E,c)=>{ const m=E.M(); [[25,31],[28,28],[32,29],[36,28],[39,31],[40,36],[41,41],[42,46],[24,36],[23,41]].forEach(([x,y])=>m.ell(x,y,2.5,2.5)); ink(E,m,c); E.each(m,(x,y)=>(x*3+y*5)%7===0?E.ramp(c).l:null); }
};
const straps = (E,c,R) => { for (const [x,k] of [[R.sh[0]+2.2,27],[R.sh[1]-3.6,36]]) { const m=E.M().poly([[x,29],[x+2,29],[k+1.4,41],[k-.6,41]]); ink(E,m,c); } };
const bag = {
 backpack:[straps,(E,c)=>{ ink(E,E.M().rows(27,[8,10.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11.5,11,10],32.5),c,{deep:1}); }],
 satchel:[(E,c,R)=>{ const m=E.M().poly([[R.sh[0]+2.5,29],[R.sh[0]+4.4,29],[40.5,46],[38.5,46]]); E.each(m,()=>E.ramp(c).o); ink(E,E.M().box(36,45,9,8),c,{deep:1}); ink(E,E.M().box(36,45,9,3),c); E.set(40,48,'#f4c03a'); }],
 belt:[(E,c,R)=>{ E.each(body(E,R,43,44,.6),()=>E.ramp(c).o); ink(E,E.M().rows(42,[3.5,4.5,4.5,3.5],31),c); E.dots([[29,43],[30,43],[31,43],[32,43]],'#f5f6fa'); }],
 catpack:[straps,(E,c)=>{ ink(E,E.M().poly([[21.5,30],[20,22],[27,27]]).poly([[43.5,30],[45,22],[38,27]]),c); ink(E,E.M().rows(27,[10,12,12.5,12.5,12.5,12.5,12.5,12.5,12.5,12.5,12.5,12.5,12.5,12,11],32.5),c,{deep:1}); }],
 butterfly:[null,(E,c)=>{ for (const s of [-1,1]) { const f=p=>p.map(([x,y])=>[32+s*x,y]); ink(E,E.M().poly(f([[3,36],[8,22],[18,14],[26,16],[27,26],[20,34],[8,38]])).poly(f([[4,38],[16,38],[22,46],[18,56],[11,54],[6,44]])),c,{deep:1}); ink(E,E.M().poly(f([[9,30],[14,22],[21,19],[22,25],[16,31]])).poly(f([[9,41],[15,42],[17,48],[13,50]])),E.ramp(c).l,{line:false,flat:true}); E.dots(f([[23,18],[25,22],[19,51]]).map(([x,y])=>[x|0,y]),'#ffffff'); } }],
 jetpack:[(E,c,R)=>straps(E,'#4c5168',R),(E,c)=>{ for (const x of [20,42]) { ink(E,E.M().poly([[x,50],[x+4,50],[x+2,62]]),'#ef7d2d'); E.each(E.M().poly([[x+1,50],[x+3,50],[x+2,57]]),()=>'#ffe98a'); const m=E.M().box(x-1,28,6,20).ell(x+2,28,3,4); ink(E,m,c,{deep:1}); E.each(m,(q,y)=>y===32||y===45?'#f5f6fa':null); } }],
 angel:[null,(E)=>{ for (const s of [-1,1]) { const f=p=>p.map(([x,y])=>[32+s*x,y]), m=E.M().poly(f([[3,32],[9,22],[20,14],[33,8],[31,16],[34,18],[30,24],[32,27],[26,32],[27,36],[19,39],[8,42]])); ink(E,m,'#ffffff',{deep:1}); for (const [a,b,d,e] of [[8,32,29,13],[9,35,31,20],[9,38,28,28]]) { const [p,q]=f([[a,b],[d,e]]); line(E,m,p[0],p[1],q[0],q[1],'#bcc9ea'); } } }],
 dragon:[null,(E,c)=>{ for (const s of [-1,1]) { const f=p=>p.map(([x,y])=>[32+s*x,y]), m=E.M().poly(f([[3,34],[10,20],[20,10],[27,2],[31,14],[34,30],[28,27],[26,38],[20,33],[16,43],[11,38]])); ink(E,m,c,{deep:1}); for (const [a,b,d,e] of [[6,32,26,6],[14,18,33,28],[12,21,26,36],[11,24,16,41]]) { const [p,q]=f([[a,b],[d,e]]); line(E,m,p[0],p[1],q[0],q[1],E.ramp(c).o); } } }]
};
const rod = (E,x,y0,y1,c='#8f5a36') => ink(E,E.M().box(x,y0,2,y1-y0),c);
const hold = { // x, y is the hand
 flower:(E,c,x,y)=>{ rod(E,x-1,y-9,y+4,'#3a9150'); for (const [a,b] of [[-3,-12],[3,-12],[0,-15],[0,-9.5]]) ink(E,E.M().ell(x+a,y+b,2.2,2.2),c); ink(E,E.M().ell(x,y-12,1.7,1.7),'#f4c03a',{line:false}); },
 book:(E,c,x,y)=>{ ink(E,E.M().poly([[x-3,y-8],[x+7,y-9],[x+8,y+2],[x-2,y+3]]),c,{deep:1}); E.art(x|0,y-6,['.ww.','wwww','.ww.'],{w:'#fff3b0'}); line(E,E.M().box(x-3,y-9,12,13),x-1,y+2,x+7,y+1,'#f5f6fa'); },
 boba:(E,c,x,y)=>{ rod(E,x+1,y-11,y-6,'#d6407f'); ink(E,E.M().poly([[x-3,y-6],[x+5,y-6],[x+4,y+4],[x-2,y+4]]),c==='#f5f6fa'?'#d9b88a':c); ink(E,E.M().box(x-3,y-7,8,2),'#ffffff'); E.dots([[x-1,y+2],[x+1,y+2],[x+3,y+2],[x,y],[x+2,y]].map(p=>p.map(Math.round)),'#3b2a2a'); },
 net:(E,c,x,y)=>{ ink(E,limb(E,[[x-3,y+16],[x+7,y-24]],[1,1]),'#8f5a36'); const o=E.M().ell(x+9,y-32,7.5,7.5), i=E.M().ell(x+9,y-32,5.8,5.8); ink(E,E.M().or(o).cut(i),'#c9cfdf'); E.each(i,(a,b)=>(a+b)%2?'#ffffff':null); },
 icecream:(E,c,x,y)=>{ ink(E,E.M().poly([[x-3,y-5],[x+4,y-5],[x+.5,y+4]]),'#d9a05a'); ink(E,E.M().ell(x+.5,y-7.5,3.9,3.6),c); ink(E,E.M().ell(x+.5,y-12,2.8,2.6),'#fff3df'); E.set(x|0,y-15|0,'#d8343f'); },
 camera:(E,c,x,y)=>{ ink(E,E.M().box(x-4,y-6,12,8).box(x-1,y-8,5,2),c==='#f5f6fa'?'#4c5168':c,{deep:1}); ink(E,E.M().ell(x+2,y-2,2.8,2.8),'#2b2d40'); E.set(x+1|0,y-3|0,'#8fd0f0'); E.set(x+6|0,y-5|0,'#f4c03a'); },
 balloon:(E,c,x,y)=>{ for (let j=0;j<26;j++) E.set(Math.round(x+j*.22),Math.round(y-j),'#f5f6fa'); const m=E.M().ell(x+6,y-34,6.8,8.2); ink(E,m,c,{deep:1}); E.dots([[x+2|0,y-38|0],[x+2|0,y-37|0],[x+3|0,y-39|0]],'#ffffff'); },
 umbrella:(E,c,x,y)=>{ rod(E,x|0,y-36,y+5,'#c9cfdf'); const m=E.M().ell(x-3,y-35,17,12).cut(E.M().box(-20,Math.round(y-35),100,40)); for (let a=-20;a<20;a+=8) m.ell(x-3+a+4,y-34,3.6,2,0); ink(E,m,c,{deep:1}); for (const d of [-9,-3,4]) line(E,m,x-3,y-47,x-3+d*1.2,y-36,E.ramp(c).s); },
 lantern:(E,c,x,y)=>{ E.dots([[x-1|0,y+2|0],[x|0,y+1|0],[x+1|0,y+2|0]],'#4c5168'); ink(E,E.M().box(x-3,y+4,7,8),'#ffe98a'); ink(E,E.M().box(x-4,y+3,9,2),'#4c5168'); ink(E,E.M().box(x-4,y+12,9,2),'#4c5168'); E.each(E.M().box(x-1,y+7,3,4),()=>'#ef7d2d'); },
 wand:(E,c,x,y)=>{ ink(E,limb(E,[[x-2,y+6],[x+4,y-9]],[.9,.9]),'#f5f6fa'); ink(E,E.M().art(Math.round(x),Math.round(y-19),['.....s.....','....sss....','....sss....','sssssssssss','.sssssssss.','..sssssss..','..sssssss..','.ssss.ssss.','.ss.....ss.']),'#ffd84d'); },
 bouquet:(E,c,x,y)=>{ ink(E,E.M().poly([[x-5,y-8],[x+7,y-8],[x+2,y+6],[x,y+6]]),'#f5f6fa'); [[-4,-10],[1,-13],[6,-10],[-1.5,-15],[4,-15],[1,-9]].forEach(([a,b],i)=>{ ink(E,E.M().ell(x+a,y+b,2.5,2.5),[c,'#ffffff','#f4c03a','#f58fbd',c,'#7b4fc4'][i]); E.set(x+a|0,y+b|0,'#fff3b0'); }); },
 telescope:(E,c,x,y)=>{ ink(E,limb(E,[[x-3,y+3],[x+4,y-5]],[1.7,2]),'#c98a12'); ink(E,limb(E,[[x+4,y-5],[x+11,y-13]],[2.3,2.8]),c,{deep:1}); },
 staff:(E,c,x,y)=>{ rod(E,x|0,y-34,y+34,'#8f5a36'); ink(E,E.M().poly([[x+1,y-52],[x+6,y-43],[x+1,y-34],[x-4,y-43]]),c==='#f5f6fa'?'#8fe3ff':c,{deep:1}); },
 trophy:(E,c,x,y)=>{ ink(E,E.M().box(x-6,y-12,14,2).box(x-6,y-12,2,6).box(x+6,y-12,2,6),'#c98a12'); ink(E,E.M().rows(Math.round(y-13),[4.5,4.5,4.5,4.5,4,3,2,1,1,3],x+1),'#f4c03a',{deep:1}); ink(E,E.M().box(x-3,y-3,8,4),'#4c5168'); },
 rainbowflag:(E,c,x,y)=>{ rod(E,x|0,y-34,y+10,'#c9cfdf'); const m=E.M().poly([[x+2,y-34],[x+17,y-32],[x+15,y-26],[x+17,y-20],[x+2,y-21]]); ink(E,m,'#d8343f'); E.each(m,(a,b)=>['#d8343f','#ef7d2d','#f4c03a','#3a9150','#3563c9','#7b4fc4'][Math.max(0,Math.min(5,(b-y+34)/2.2|0))]); }
};

/* ---------- catalog ---------- */
const list = {};
const META = {"hair":[["bob","Bob",0],["long","Long and straight",0],["waves","Long waves",0],["pony","High ponytail",0],["lowpony","Side ponytail",0],["pigtails","Pigtails",0],["braids","Two braids",0],["buns","Space buns",0],["topbun","Top bun",0],["halfup","Half up, half down",0],["pixie","Pixie cut",0],["part","Side part",0],["crop","Short crop",0],["messy","Messy",0],["spiky","Spiky",0],["quiff","Quiff",0],["buzz","Buzz cut",0],["afro","Afro",0],["puffs","Afro puffs",0],["curly","Curly",0],["locs","Locs",0],["mohawk","Mohawk",6],["shag","Wolf cut",9],["hime","Princess cut",14],["drills","Ringlets",20],["comet","Comet tail",32],["bald","No hair",0]],"top":[["tee","T-shirt",0],["tank","Tank top",0],["longtee","Long-sleeve tee",0],["stripe","Striped tee",0],["ringer","Ringer tee",0],["crop","Crop top",0],["button","Button-up shirt",0],["flannel","Flannel",0],["hoodie","Hoodie",0],["sweater","Cozy sweater",0],["heart","Heart tee",0],["paw","Cat face tee",0],["sundress","Sundress",0,1],["shirtdress","T-shirt dress",0,1],["turtle","Turtleneck",2],["sailor","Sailor top",3],["star","Star tee",4],["tiedye","Tie-dye tee",5],["dino","Dinosaur tee",7],["jersey","Gym jersey",8],["pinafore","Pinafore dress",10,1],["polka","Polka dot dress",12,1],["knit","Winter knit",15],["stained","Stained glass top",18],["gown","Ball gown",24,1],["sequin","Sequin gown",30,1],["galaxy","Galaxy top",42],["aurora","Aurora gown",70,1]],"bot":[["jeans","Jeans",0],["shorts","Shorts",0],["leggings","Leggings",0],["joggers","Joggers",0],["skirt","Skirt",0],["pleated","Pleated skirt",0],["midi","Midi skirt",0],["cargo","Cargo pants",0],["rolled","Rolled jeans",3],["plaidskirt","Plaid skirt",5],["flares","Flared jeans",7],["stripepants","Striped trousers",9],["overshorts","Hiking shorts",11],["tutu","Tutu",13],["camo","Camo pants",17],["wrap","Flower skirt",21],["sparkle","Sparkle pants",27],["lava","Lava pants",38],["rainbow","Rainbow skirt",48]],"shoe":[["sneakers","Sneakers",0],["hightops","High-tops",0],["boots","Boots",0],["flats","Flats",0],["sandals","Sandals",0],["rain","Rain boots",4],["socks","Loafers and socks",6],["cowboy","Cowboy boots",11],["skates","Roller skates",16],["platform","Platform boots",22],["winged","Winged boots",35],["glass","Crystal slippers",55]],"over":[["none","None",0],["denim","Denim jacket",0],["cardigan","Cardigan",0],["vest","Explorer vest",2],["bomber","Bomber jacket",4],["raincoat","Raincoat",6],["varsity","Varsity jacket",8],["puffer","Puffer vest",10],["leather","Leather jacket",12],["lab","Professor coat",16],["parka","Fur-trim parka",19],["kimono","Flower robe",23],["cape","Traveler’s cape",26],["champ","Champion coat",50],["star","Starlight cloak",80]],"hat":[["none","None",0],["cap","Baseball cap",0],["beanie","Beanie",0],["bow","Hair bow",0],["band","Headband",0],["bucket","Bucket hat",2],["catears","Cat ears",3],["beret","Beret",5],["visor","Sun visor",6],["straw","Straw hat",7],["flowers","Flower crown",9],["phones","Headphones",10],["party","Party hat",12],["santa","Snow day hat",13],["cowboy","Cowboy hat",14],["antlers","Antlers",15],["explorer","Expedition helmet",17],["wizard","Wizard hat",20],["dinohood","Dinosaur hood",22],["tiara","Tiara",25],["tophat","Top hat",28],["astro","Space helmet",33],["halo","Halo",40],["crown","Champion crown",60],["comet","Comet crown",90]],"face":[["none","None",0],["round","Round glasses",0],["square","Square glasses",0],["shades","Sunglasses",0],["stars","Star stickers",3],["bandage","Bandage",5],["heartglass","Heart glasses",8],["whiskers","Whisker paint",11],["goggles","Flight goggles",18],["monocle","Monocle",29],["gems","Face gems",45]],"neck":[["none","None",0],["scarf","Scarf",0],["bandana","Bandana",0],["necklace","Necklace",2],["bowtie","Bow tie",4],["tie","Necktie",7],["pearls","Pearls",13],["lei","Flower garland",16],["medal","Gold medal",21],["boa","Feather boa",31]],"bag":[["none","None",0],["backpack","Backpack",0],["satchel","Crossbody bag",0],["belt","Belt bag",3],["catpack","Cat backpack",9],["butterfly","Butterfly wings",19],["jetpack","Jetpack",34],["angel","Feather wings",44],["dragon","Dragon wings",65]],"hold":[["none","Nothing",0],["flower","Flower",0],["book","Field guide",0],["boba","Bubble tea",2],["net","Bug net",4],["icecream","Ice cream",6],["camera","Camera",8],["balloon","Balloon",10],["umbrella","Umbrella",12],["lantern","Lantern",14],["wand","Star wand",18],["bouquet","Bouquet",22],["telescope","Spyglass",26],["staff","Crystal staff",36],["trophy","Trophy",52],["rainbowflag","Rainbow flag",5]]};
const DRAW = {hair:H, top, over, bot, shoe, hat, face, neck, bag, hold};
for (const k in META) list[k] = META[k].map(([id,n,u,dr]) => ({id, n, u, a:'', ...(dr?{dress:true}:{}), d:DRAW[k][id]||null}));

/* ---------- face ---------- */
const lid = '#2a1a2e';
/* eyes are drawn one fine pixel per character: L lash, w white, H glint, D dark iris, C iris, c light iris, s soft lower lid.
   Big, low on the face, looking straight at you; both glints on the same side. The middle of the face is x = 31.5. */
const eyePair = (E,c,l,r,y=17.5,x0=26,x1=33) => { const p={L:lid,w:'#ffffff',H:'#ffffff',D:mix(c,'#150c26',.68),C:mix(c,'#ffd9a0',.12),c:mix(c,'#fff2cc',.42),s:mix(E.skinC,'#8a2f3a',.3)}; if (l) E.fine(x0,y,l,p); if (r) E.fine(x1,y,r,p); };
const EL = ['..LLLL..','.LLLLLL.','LLDDDDLL','.wDHHDDw','.wDHHDDw','.wCDDDCw','.wCCDCCw','..CccCC.','...ccc..'], ER = ['..LLLL..','.LLLLLL.','LLDDDDLL','wDHHDDw.','wDHHDDw.','wCDDDCw.','wCCDCCw.','.CCccC..','..ccc...'];
const UP = ['...LL...','.LLLLLL.','LL....LL','L......L'], DOWN = ['L......L','LL....LL','.LLLLLL.','..L..L..'], flick = (E,l,y=17.5) => { E.fine(25.5,y,l,{L:lid}); E.fine(36,y,l.map(q=>[...q].reverse().join('')),{L:lid}); };
const EYES = {
  round:(E,c)=>eyePair(E,c,EL,ER),
  lash:(E,c)=>{ eyePair(E,c,EL,ER); flick(E,['L...','LL..','.LL.','LL..'],17); },
  doe:(E,c)=>{ eyePair(E,c,['..LLLL..','.LLLLLL.','LLDDDDLL','LwDHHDDw','.wDHHDDw','.wDDDDDw','.wCDDDCw','.wCCDHCw','.wCccCCw','..ccccc.','...sss..'],['..LLLL..','.LLLLLL.','LLDDDDLL','wDHHDDwL','wDHHDDw.','wDDDDDw.','wCDDDCw.','wCCDHCw.','wCCccCw.','.ccccc..','..sss...'],17); },
  liner:(E,c)=>{ eyePair(E,c,['........','..LLLLL.','.LLLLLLL','LLDHHDDL','.wDHHDDw','.wCDDDCw','..CccCC.','..LLLL..'],['........','.LLLLL..','LLLLLLL.','LDHHDDLL','wDHHDDw.','wCDDDCw.','.CCccC..','..LLLL..']); flick(E,['L...','LL..','.LL.','..LL'],17); },
  sleepy:(E,c)=>eyePair(E,c,['........','........','..ssss..','.LLLLLL.','LLDDDDLL','.wDHDDCw','.wCDDCCw','..cccc..'],['........','........','..ssss..','.LLLLLL.','LLDDDDLL','wDHDDCw.','wCDDCCw.','..cccc..']),
  happy:(E)=>eyePair(E,'#000000',UP,UP,19), closed:(E)=>eyePair(E,'#000000',DOWN,DOWN,19.5),
  wink:(E,c)=>{ eyePair(E,c,EL,null); eyePair(E,c,null,UP,19); },
  sharp:(E,c)=>eyePair(E,c,['........','LLL.....','.LLLLLL.','..DDDDLL','.wDHDDCw','.wCDDCCw','..CccC..'],['........','.....LLL','.LLLLLL.','LLDDDD..','wDHDDCw.','wCDDCCw.','..CccC..'])
};
const BROWS = { round:['..BBBB.','BB.....'], sharp:['BBB....','...BBBB'], doe:['..BBB..','BB.....'], liner:['..BBBB.','BB.....'] };
const brow = (E,k,c) => { const b=mix(c,'#3a1a28',.42), r=BROWS[k]||BROWS.round, y=k==='doe'?14.5:15; E.fine(26,y,r,{B:b}); E.fine(33.5,y,r.map(q=>[...q].reverse().join('')),{B:b}); };
const MOUTH = { // small, close under the nose. o line, r inside, p tongue
  smile:(E,o)=>E.fine(30,23.5,['o....o','.oooo.'],{o}), grin:(E,o)=>E.fine(30,23,['oooooo','orrrro','.oppo.','..oo..'],{o,r:'#a8283c',p:'#f58a94'}), small:(E,o)=>E.fine(30.5,23.5,['oooo'],{o}),
  cat:(E,o)=>E.fine(29.5,23,['o..oo..o','.oo..oo.'],{o}), smirk:(E,o)=>E.fine(30,23,['.....oo','ooooo..'],{o}), tongue:(E,o)=>E.fine(30,23,['o....o','oooooo','..pp..','..pp..'],{o,p:'#f58a94'}) };
const headMask = E => E.M().rows(10.5,[4,6,7,7.2,7.2,7.2,7.2,7.2,7.2,7.2,7.1,6.9],31.7).rows(22.5,[6.5,5.5,4.2,2.3],31.5);
const jaw = E => E.M().rows(21,[7,6.8],31.7).rows(22.5,[6.5,5.7,4.5,2.7],31.5);
const BEARD = { none:null, stubble:(E,c)=>E.each(jaw(E).cut(E.M().ell(31.5,20.4,5.4,2.4)).cut(E.M().box(29.5,23,4,1.6)),(x,y,k,fx,fy)=>(fx+fy)%2&&k?mix(k,c,.3):null), mustache:(E,c)=>ink(E,E.M().poly([[31.5,22.2],[33.6,22.4],[35.2,23.8],[31.5,23.4],[27.8,23.8],[29.4,22.4]]),c,{line:false}), goatee:(E,c)=>ink(E,E.M().rows(24.8,[1.9,1.5],31.5),c,{line:false}), beard:(E,c)=>{ const m=jaw(E).box(24.6,18,1.2,4).box(37.6,18,1.2,4).cut(E.M().ell(31.5,20,6.5,3.1)).cut(E.M().ell(31.5,23.7,2.2,.9)); ink(E,m,c); } };
const FACES = { eyes:[['round','Round'],['lash','Lashes'],['doe','Big and bright'],['liner','Winged liner'],['sharp','Sharp'],['sleepy','Sleepy'],['happy','Happy'],['closed','Closed'],['wink','Wink']], mouth:[['smile','Smile'],['grin','Big smile'],['small','Calm'],['cat','Cat smile'],['smirk','Smirk'],['tongue','Tongue out']], beard:[['none','None'],['stubble','Stubble'],['mustache','Mustache'],['goatee','Goatee'],['beard','Beard']] };

const BASE = {g:'f',pose:'battle',skin:1,eyes:'round',eyeC:1,mouth:'smile',beard:'none',freck:0,blush:1,hair:'bob',hairC:2,top:'tee',topC:11,over:'none',overC:11,bot:'jeans',botC:11,shoe:'sneakers',shoeC:4,hat:'none',hatC:4,face:'none',faceC:3,neck:'none',neckC:4,bag:'none',bagC:15,hold:'none',holdC:4,scene:'route'};
const START = { f:{...BASE,hair:'pony',top:'stripe',topC:14,eyes:'lash'}, m:{...BASE,g:'m',hair:'messy',top:'tee',topC:4,hat:'none'}, n:{...BASE,g:'n',hair:'pixie',top:'hoodie',topC:9} };
const find = (slot,id) => list[slot].find(i => i.id===id) || list[slot][0];

function draw(av, cv, box, tint) {
  const a = {...BASE, ...av}, nap = a.pose==='nap', E = EngineHD(64,84,14,14), R = rig(a), sk = SKIN[a.skin]||SKIN[1], hc = HAIRC[a.hairC]||HAIRC[0], C = k => CLOTH[a[k+'C']]||CLOTH[0], it = k => find(k,a[k]), S2 = E.ramp(sk);
  E.skinC = sk; E.bloom = a.bloom||1; const hair = it('hair').d||{}, hatI = it('hat'), hd = hatI.d, tp = it('top'), ov = it('over'), bg = it('bag').d, hoodOn = tp.hood && !hd, hide = hoodOn ? 40 : hd ? hd[0] : 0, gown = /^(gown|sequin|aurora|river|sheet)$/.test(tp.id), nk = it('neck'), late2 = nk.over || a.neck==='scarf' || a.neck==='boa';
  const clip = f => { if (!f) return; if (!hide) return f(E,hc); const Q = EngineHD(64,84,14,14); Q.skinC = null; f(Q,hc); E.under(Q,hide-2); };
  if (ov.back) ov.back(E,C('over'),R); else if (overBack[a.over]) overBack[a.over](E,C('over')); if (tp.back) tp.back(E,C('top')); if (bg && bg[1]) bg[1](E,C('bag')); if (nk.back) nk.back(E,C('neck')); clip(hair.b);
  const arm = (p,t0=0) => { const m=limb(E,p,R.ar,t0,1), L=p===R.L, [w,e]=[p[2],p[1]], d=Math.hypot(w[0]-e[0],w[1]-e[1]), ux=(w[0]-e[0])/d, uy=(w[1]-e[1])/d, open=L&&/^(battle|cheer|wave)$/.test(R.pose), two=!L&&R.pose==='peace', k=R.ar[2];
    m.ell(w[0]+ux*1.7,w[1]+uy*1.7,k+.45,k+.45); const X=w[0]+ux*2.3,Y=w[1]+uy*2.3, fan=(l,q)=>l.forEach(([s,n])=>m.or(limb(E,[[X-uy*s*1.1,Y+ux*s*1.1],[X+ux*n-uy*s*n*q,Y+uy*n+ux*s*n*q]],[.72,.52])));
    if (open) { fan([[-.95,3],[-.35,3.7],[.25,3.7],[.8,3]],.55); m.or(limb(E,[[X-ux*1.4,Y-uy*1.4],[X+uy*3.2+ux*.3,Y-ux*3.2+uy*.3]],[.85,.55])); } else if (two) fan([[-.5,4.2],[.5,4.2]],.5);
    return [m,()=>{ const c=S2.s; if (open) for (const s of [-.6,0,.5]) line(E,m,X-uy*s*1.2,Y+ux*s*1.2,X+ux*1.2-uy*s*1.6,Y+uy*1.2+ux*s*1.6,c); else for (const s of [-.6,.15,.8]) line(E,m,X-uy*s+ux*.1,Y+ux*s+uy*.1,X+ux*1.1-uy*s,Y+uy*1.1+ux*s,c); line(E,m,e[0]-uy*.8,e[1]+ux*.8,e[0]+uy*.4+ux*.6,e[1]-ux*.4+uy*.6,c); }]; };
  const top_ = (tp.d||{}).sl, ovs = (ov.d||{}).sl, bareArm = (p,sl) => { const t=SLV[sl||0]||0, [m,f]=arm(p,t); joint(E,R,p,body(E,R,28,48,ovs?1.1:.3),m,sk,()=>{ ink(E,m,sk,{round:1}); f(); },sk); };
  for (const p of [R.hr,R.hl]) { const m=limb(E,p,R.lr); ink(E,m,sk,{round:1}); const [kx,ky]=p[1]; line(E,m,kx-1.4,ky-.6,kx-.6,ky+.8,S2.s); line(E,m,kx+1,ky-.8,kx+.4,ky+.8,S2.s); } feet(E,R).forEach(m=>ink(E,m,sk,{round:1}));
  ink(E,limb(E,[[31.4,23],[31.6,29]],[2.1,2.3]),sk); E.each(E.M().box(29,24.5,6,2.4),(x,y,c)=>c===sk||c===S2.l?S2.s:null); const bd=body(E,R,28,48); ink(E,bd,sk,{deep:1}); line(E,bd,28.4,30.4,31,31.2,S2.s); line(E,bd,35.2,30.4,32.6,31.2,S2.s); E.each(body(E,R,44,49),()=>'#f5f6fa');
  const sh = it('shoe').d, late = OVERPANTS.has(a.shoe) && a.bot!=='flares'; if (!late && sh) sh(E,C('shoe'),R);
  if (!tp.dress && it('bot').d) it('bot').d(E,C('bot'),R); if (late && sh && !gown) sh(E,C('shoe'),R);
  if (tp.d) tp.d(E,C('top'),R); const both = sl => { if (a.top==='sheet' && !ovs) return; bareArm(R.R,sl); bareArm(R.L,sl); };
  if (ovs) { ov.d(E,C('over'),R); both(SLV[ovs]>=(SLV[top_]||0)?ovs:top_); } else { both(top_); if (ov.d) { const GA=E.G.slice(); ov.d(E,C('over'),R); for (const [p,on] of [[R.R,R.fr],[R.L,R.fl]]) if (on) E.each(limb(E,p,R.ar,FORE,1,(SLV[top_]||0)>.5?1:.5),(x,y,k,fx,fy)=>GA[fy*E.FW+fx]); } } // a vest or cape goes over the shoulders, but not over a forearm in front
  if (bg && bg[0]) bg[0](E,C('bag'),R); if (nk.d && !late2) nk.d(E,C('neck'),R);
  // head
  if (EARS.has(a.hair) && !hoodOn && a.hat!=='dinohood' && a.hat!=='astro') { const m=E.M().ell(39.2,20.6,1.5,2); ink(E,m,sk); line(E,m,39.2,20,39.4,21.2,S2.s); }
  if (hoodOn) E.each(E.M().ell(31.5,20,7.4,8),(x,y,k)=>k?null:E.ramp(C('top')).o); // inside of the hood
  const h = headMask(E); ink(E,h,sk); E.each(h,(x,y,c,fx,fy)=>!h.h(fx+1,fy)||!h.h(fx,fy+1)||(!h.h(fx+2,fy+1)&&fy>E.Y(19))?S2.s:sk);
  if (a.blush) { const q=mix(sk,'#f2566a',.36), q2=mix(sk,'#f2566a',.2); E.fine(25,22,['.bbb.','abbba','.aaa.'],{a:q2,b:q}); E.fine(35.5,22,['.bbb.','abbba','.aaa.'],{a:q2,b:q}); } if (a.freck) { const q=mix(sk,'#8a3a1c',.5); E.fine(26,22,['.q..q','q..q.'],{q}); E.fine(34.5,22,['q..q.','.q..q'],{q}); }
  E.fine(31,21.8,['.s','ss'],{s:S2.s}); const ml=mix(sk,'#5a1424',.74), mo=nap?'small':a.mouth; if (BEARD[a.beard]) BEARD[a.beard](E,hc); (MOUTH[mo]||MOUTH.smile)(E,a.beard==='beard'?'#5a1424':ml);
  const ey = nap?'closed':a.eyes; (EYES[ey]||EYES.round)(E,EYEC[a.eyeC]||EYEC[0]); brow(E,ey,hc);
  clip(hair.f); if (nk.d && late2) nk.d(E,C('neck'),R);
  const fc = () => { const d=it('face').d; if (!d) return; E.shift(.5, /^(goggles|browgem)$/.test(a.face)?0:1); d(E,C('face')); E.shift(0,0); }, // glasses follow the eyes
    ht = () => hoodOn ? tp.hood(E,C('top')) : hd && hd[1](E,C('hat')); if (a.face==='goggles') { ht(); fc(); } else { fc(); ht(); }
  if (it('hold').d) { it('hold').d(E,C('hold'),Math.round(R.hand[0]*2)/2,Math.round(R.hand[1]*2)/2); const m=E.M().ell(R.hand[0],R.hand[1],R.ar[2]+.6,R.ar[2]+.5); ink(E,m,sk,{round:1}); for (const s of [-.8,0,.8]) line(E,m,R.hand[0]-.9,R.hand[1]+s,R.hand[0]+.7,R.hand[1]+s+.2,S2.s); }
  let G2 = E.G; const {FW,FH} = E;
  if (R.sit || nap) { G2 = new Array(FW*FH).fill(null); for (let y=0;y<FH;y++) for (let x=0;x<FW;x++) { const c=E.G[y*FW+x]; if (!c) continue; const nx = nap ? FW+26-y : x, ny = nap ? FH-76+(x-FW/2)*1+18 : y+28; const X=Math.round(nx), Y=Math.round(ny); if (X>=0&&Y>=0&&X<FW&&Y<FH) G2[Y*FW+X]=c; }
    if (nap) { const Z = (x,y,s) => { for (let i=0;i<s;i++) for (const [p,q] of [[x+i,y],[x+i,y+s-1],[x+s-1-i,y+i]]) for (const [u,v] of [[0,0],[1,0],[0,1]]) if (p+u<FW) G2[(q+v)*FW+p+u]='#ffffff'; }; Z(FW-30,66,8); Z(FW-46,48,10); Z(FW-34,26,13); } }
  if (tint) { const t=RGBA(tint), lum=c=>{ const [r,g,b]=RGBA(c); return (r*.35+g*.5+b*.15)/255; }, m=new Map(); G2 = G2.map(c=>{ if (!c) return c; if (!m.has(c)) { const l=.28+lum(c)*.9; m.set(c, toHex([t[0]*l+lum(c)*40, t[1]*l+lum(c)*40, t[2]*l+lum(c)*40])); } return m.get(c); }); }
  return E.canvas(cv, box || [-14,-14,92,98], G2);
}
const CROP = {hair:[8,-4,50,56],hat:[14,-13,36,40],face:[20,7,24,22],neck:[18,18,30,28],top:[14,24,36,36],over:[10,22,44,52],bot:[16,40,34,44],shoe:[16,58,34,26],bag:[-4,0,72,66],hold:[18,-12,56,96]};

/* ---------- more hairstyles: foreheads showing, center and side parts, swept back ---------- */
const straight = (y1,w=9) => (E,c) => { const m=E.M().poly([[24.4,13],[39.6,13],[41.4,24],[32+w+1,y1-8],[32+w,y1],[35,y1+2],[32,y1-1],[28,y1+2],[32-w,y1],[32-w-1,y1-8],[22.6,24]]); ink(E,m,c,{deep:1}); const r=E.ramp(c); for (let i=-7;i<=7;i++) line(E,m,32+i*1.05,16,32+i*(w/7.6),y1+1,i%3===0?r.l:i%2?r.s:mix(c,r.s,.4)); };
const wavy = (y1,w,amp=1.6,per=5) => (E,c) => { const m=E.M(), r=E.ramp(c); for (let y=13;y<y1;y+=.5) { const t=Math.min(1,(y-13)/8), q=w*(.78+.22*t)+amp*Math.sin(y/per*3.14)*t, q2=w*(.78+.22*t)+amp*Math.sin(y/per*3.14+1.6)*t, e=y>y1-5?(y-y1+5)*.9:0; m.box(32-q+e,y,q+q2-e*2,.5); } ink(E,m,c,{deep:1}); for (let i=-6;i<=6;i++) { let px=32+i*w/6.6; for (let y=15;y<y1;y+=1) { const nx=32+i*w/6.6+amp*.8*Math.sin(y/per*3.14+(i<0?0:1.6)); line(E,m,px,y,nx,y+1,i%3===0?r.l:r.s); px=nx; } } };
const braid = (E,c,pts,r0=2.2,tieC='#d6407f') => { const n=pts.length-1; let k=0; for (let i=0;i<n;i++) { const [a,b]=pts[i],[d,e]=pts[i+1], l=Math.hypot(d-a,e-b), s=Math.max(1,Math.round(l/2.5)); for (let j=0;j<s;j++,k++) { const x=lerp(a,d,j/s), y=lerp(b,e,j/s), q=r0*(1-.3*(i+j/s)/n), m=E.M().ell(x-.55,y,q*.8,q*.85).ell(x+.55,y+.9,q*.8,q*.85); ink(E,m,c,{round:1}); line(E,m,x,y-1.2,x+(k%2?1.3:-1.3),y+1.4,E.ramp(c).s); } } const [x,y]=pts[n]; ink(E,E.M().box(x-1.2,y-.4,2.4,1.4),tieC); ink(E,E.M().poly([[x-1,y+1],[x+1,y+1],[x+1.8,y+4],[x-1.4,y+4]]),c); };
const HOLE = (h,s,o) => hfront(h,s,o);
Object.assign(H, {
 sleek:{f:HOLE('open',34),b:straight(54)}, curtain:{f:HOLE('curtain',30),b:sweep}, swept:{f:HOLE('swept',28,{part:35}),b:wavy(54,10)}, lob:{f:HOLE('open',29),b:straight(33,8.6)}, sidebob:{f:HOLE('swept',26,{part:35}),b:shortBack(28,9)}, wavybob:{f:HOLE('curtain',26),b:wavy(32,9.4,1.2,4)},
 sleekpony:{f:HOLE('slick',18),b:(E,c)=>{ lock(E,c,[[33,6],[38,2],[44,5],[48,14],[49,28],[52,42],[47,40],[46,50],[43,40],[41,26],[38,14]],[[40,6,45,28,'l'],[39,10,44,38],[44,12,48,36]]); band(E,35,6,3); }}, lowbun:{f:HOLE('open',20),b:(E,c)=>{ const m=E.M().ell(38.6,25.6,4.2,3.8); ink(E,m,c,{deep:1}); const r=E.ramp(c); for (const q of [3,2,1]) for (let t=0;t<6.3;t+=.16) E.sf(E.X(38.6+Math.cos(t)*q),E.Y(25.6+Math.sin(t)*q),q%2?r.s:r.l); shortBack(22,8)(E,c); }},
 messybun:{f:HOLE('open',21,{wisps:[[27,13,25.6,22],[35.6,13,37.6,23],[28.4,12,26.6,18]]}),b:(E,c)=>{ const m=E.M().ell(32.5,4.4,5.8,5).ell(28.6,2.6,2.6,2.4).ell(36.6,2.2,2.8,2.6).ell(32,0,2.8,2.2); ink(E,m,c,{deep:1}); const q=E.ramp(c); for (const [x,y,a,w] of [[32,4.6,0,3.6],[33.4,3.4,1.6,2.6],[30.6,3.8,3,2.4],[35.6,5.4,4,2]]) for (let t=0;t<3.6;t+=.12) E.sf(E.X(x+Math.cos(a+t)*w),E.Y(y+Math.sin(a+t)*w*.8),t<1.4?q.l:q.s); line(E,null,27.4,1,25,-1.6,q.o); line(E,null,37.8,0.4,40.6,-1,q.o); line(E,null,38,6.4,40.6,8.6,q.o); band(E,29.5,8,6); }},
 crownbraid:{f:(E,c)=>{ HOLE('slick',22)(E,c); for (let i=0;i<9;i++) { const t=3.14+i*3.14/8; const x=31.8+Math.cos(t)*7.6, y=15+Math.sin(t)*6.4, m=E.M().ell(x,y,1.9,1.6); ink(E,m,c,{round:1}); line(E,m,x-1,y-.6,x+1,y+.6,E.ramp(c).s); } for (const [x,y,k] of [[25.6,11,'#ffffff'],[31.8,7.6,'#f58fbd'],[38,11,'#ffffff']]) { ink(E,E.M().ell(x,y,1,1),k); } },b:wavy(48,9.4)},
 sidebraid:{f:(E,c)=>{ HOLE('swept',24,{part:35})(E,c); braid(E,c,[[26,25],[25,31],[26.5,38],[26,46]],2.3); },b:shortBack(25)},
 bubble:{f:HOLE('slick',18),b:(E,c)=>{ for (const [x,y,q] of [[47,38,2.6],[46,31,3.2],[44.4,23.6,3.7],[42,15.6,4],[38.6,7.6,3.8]]) { ink(E,E.M().ell(x,y,q,q),c,{deep:1}); } for (const [x,y] of [[46.2,34],[45,27],[43,19],[40,11],[36,6.6]]) ink(E,E.M().box(x-1.2,y,2.6,1.1),'#f4c03a'); }},
 halfbow:{f:HOLE('open',30),b:(E,c)=>{ wavy(52,10,1.2,7)(E,c); ink(E,E.M().poly([[33,7],[27,1],[25.6,8]]).poly([[33,7],[39,1],[40.4,8]]),'#e8488a',{deep:1}); ink(E,E.M().ell(33,6.4,1.5,1.7),'#e8488a'); }},
 boxbraids:{f:(E,c)=>{ HOLE('open',20)(E,c); for (const x of [24.6,39.4]) { const m=limb(E,[[x,18],[x+(x<32?-1:1),40]],[1.2,1]); ink(E,m,c); for (let y=20;y<40;y+=1.5) line(E,m,x-1.6,y,x+1.2,y+1,E.ramp(c).s); ink(E,E.M().box(x+(x<32?-2:0),36,2,1.6),'#f4c03a'); } },b:(E,c)=>{ for (let i=0;i<10;i++) { const x=24.5+i*1.65, e=19.5+i*2.75, m=limb(E,[[x,12],[lerp(x,e,.5),32],[e,52+(i%3)*2]],[1.2,1.2,1]); ink(E,m,c); for (let y=16;y<52;y+=1.6) { const t=(y-12)/40, q=lerp(x,e,t); line(E,m,q-1.2,y,q+1.2,y+1,E.ramp(c).s); } if (i%3===1) ink(E,E.M().box(e-1,48,2,1.6),'#f4c03a'); } }},
 coils:{f:HOLE('open',24,{post:(E,c,m)=>frizz(E,m,c)}),b:(E,c)=>{ const m=E.M(); for (const [x,y] of [[21,15],[19,21],[18,28],[18.5,35],[21,41],[26,45],[25,8],[28,5]]) m.ell(x,y,4.6,4.4).ell(64-x,y,4.6,4.4); m.ell(32,26,13,19); ink(E,m,c,{deep:1}); frizz(E,m,c); }},
 openbuns:{f:HOLE('open',22,{wisps:[[26,13,25,22],[37,13,38,22]]}),b:(E,c)=>{ for (const x of [24,40]) { const m=E.M().ell(x,7.4,4.4,4.2); ink(E,m,c,{deep:1}); const r=E.ramp(c); for (const q of [3,1.6]) for (let t=0;t<6.3;t+=.16) E.sf(E.X(x+Math.cos(t)*q),E.Y(7.4+Math.sin(t)*q),r.s); } }},
 lowpigs:{f:(E,c)=>{ HOLE('curtain',22)(E,c); lock(E,c,[[24,24],[27,25],[27.4,34],[25.4,44],[22.4,47],[21.6,36]],[[25,27,23.6,42,'l']]); lock(E,c,[[37,25],[40,24],[42.4,36],[41.6,47],[38.6,44],[36.6,34]],[[38.6,27,40.4,42,'l']]); band(E,23.6,25,3.4); band(E,37,25,3.4); },b:shortBack(24)},
 pixie2:{f:HOLE('swept',18,{part:35,add:(E,m)=>m.poly([[24.6,13],[23,8],[28,4.6],[35,4],[40,7.6],[39.6,13],[36,10]])})}, beach:{f:HOLE('curtain',28),b:wavy(46,10.6,1.8,6)},
 vintage:{f:HOLE('swept',27,{part:36}),b:wavy(36,10.4,2,5.4)}, layers:{f:HOLE('open',31),b:(E,c)=>{ lock(E,c,[[25,14],[21,26],[17,38],[21,37],[18,48],[24,45],[25,54],[32,48],[38,55],[40,45],[46,49],[43,37],[47,38],[43,26],[39,14]],[[26,22,21,42,'l'],[29,24,27,50],[36,24,39,50,'l'],[39,22,43,42]]); }},
 cornrows:{f:(E,c)=>{ const m=hcap(E,18).cut(FACEHOLE.slick(E)); ink(E,m,c); const r=E.ramp(c); for (let i=-4;i<=4;i++) { line(E,m,31.5+i*.5,7.6,31.5+i*1.75,18,r.o); line(E,m,32.1+i*.5,7.6,32.3+i*1.75,18,r.l); } },b:(E,c)=>{ for (const [a,b] of [[37,46],[39,51],[35,42]]) { const m=limb(E,[[34,8],[a+3,18],[b,38]],[1.6,1.5,1.1]); ink(E,m,c,{round:1}); for (let y=12;y<38;y+=1.6) line(E,m,a-4,y,b+3,y+1.4,E.ramp(c).s); } }},
 curl:{f:(E,c)=>{ HOLE('high',22)(E,c); const m=E.M().ell(29,9.6,5.6,5).ell(25.6,13,3.6,3.4); ink(E,m,c,{deep:1}); const r=E.ramp(c); for (let t=0;t<15;t+=.1) E.sf(E.X(28.8+Math.cos(t)*t*.3),E.Y(9.8+Math.sin(t)*t*.27),r.s); },b:shortBack(24)}
});
for (const k of ['sleekpony','lowbun','messybun','bubble','openbuns','lowpigs','pixie2','crownbraid','cornrows','curl']) EARS.add(k);
list.hair.push(...[['sleek','Sleek center part'],['curtain','Curtain bangs'],['swept','Side-swept waves'],['beach','Beach waves'],['layers','Long layers'],['halfbow','Half up with ribbon'],['lob','Center-part lob'],['sidebob','Side-part bob'],['wavybob','Wavy bob'],['vintage','Vintage waves'],['sleekpony','Sleek ponytail'],['bubble','Bubble ponytail'],['lowbun','Low bun'],['messybun','Messy bun'],['openbuns','Space buns, no bangs'],['lowpigs','Low pigtails'],['crownbraid','Flower crown braid'],['sidebraid','Side braid'],['boxbraids','Box braids'],['cornrows','Cornrow ponytail'],['coils','Long coils'],['pixie2','Swept pixie']].map(([id,n])=>({id,n,u:0,a:'',d:H[id]})));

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
function bdraw(slot, id, ci) { const it = bfind(slot,id), k = [slot,it.id,ci].join(); if (bcache[k]) return bcache[k]; const E = it.big ? EngineHD(64,30,14,14) : slot==='mat' ? Engine(48,20,1,2) : Engine(32,32,3,3); if (it.big) E.skinC = '#fff'; if (it.d) it.d(E, CLOTH[ci===undefined||ci===null?it.c:ci] || CLOTH[4]); const b = E.bounds(), c = E.canvas(null,b); return bcache[k] = {url:c.toDataURL(), w:b[2], h:b[3], big:it.big}; }

/* one reward for every level that had none above 48: a hoodie or a buddy charm for each of the 18 types */
const TYPEART = {fire:['#d9641a','..#....|..##...|.###.#.|.#####.|#######|##.#.##|.##.##.'],water:['#3f70d8','...#...|..###..|..###..|.#####.|#######|#.#####|.#####.'],grass:['#458c33','.....##|..#####|.####.#|.###.##|.##.##.|.#.##..|#......'],electric:['#b58a00','...###.|..###..|.###...|.#####.|...##..|..##...|..#....'],normal:['#7d7d62','..###..|.#...#.|#.....#|#.....#|#.....#|.#...#.|..###..'],ground:['#a8812f','.......|...#...|..###..|.##.##.|.#...#.|##...##|#######'],rock:['#8f7d2c','..###..|.#####.|###.###|##.####|#######|.####..|.......'],flying:['#7f6fd0','......#|...####|.######|#####..|..####.|.###...|##.....'],bug:['#7c8c16','#.....#|.#.#.#.|..###..|###.###|.##.##.|###.###|..###..'],fighting:['#b92c25','.##.##.|.##.###|.######|#######|######.|.#####.|..###..'],psychic:['#d93a6b','.#####.|#.....#|#.###.#|#.#.#.#|#.#...#|#..###.|.#.....'],poison:['#95399a','..###..|.#...#.|.#.#.#.|..###..|##...##|##.#.##|...#...'],ice:['#3f8f8f','...#...|.#.#.#.|..###..|#######|..###..|.#.#.#.|...#...'],ghost:['#65508c','..###..|.#####.|##.#.##|##.#.##|#######|#######|#.#.#.#'],dark:['#5b4738','..####.|.##....|##.....|##.....|##.....|.##....|..####.'],steel:['#73738f','.#.#.#.|#######|.##.##.|##...##|.##.##.|#######|.#.#.#.'],fairy:['#c45c78','...#...|...#...|..###..|#######|..###..|.##.##.|.#...#.'],dragon:['#6130e0','#..#..#|#..#..#|##.#.##|.#####.|.#####.|..###..|...#...']};
const LISTSORT = l => l.sort((a,b)=>(a.p?2e6:a.a?1e6:a.u)-(b.p?2e6:b.a?1e6:b.u));
const FREE = [49,53,54,57,58,59,61,63,64,67,69,71,73,74,76,77,78,79,81,82,83,84,86,87,88,89,91,92,93,94,95,96,97,98,99,100], CAP = t => t[0].toUpperCase()+t.slice(1);
Object.keys(TYPEART).forEach((t,i) => { const [col,g] = TYPEART[t], rows = g.split('|');
  const hd = T(47,'l',(E,c,m)=>{ hood(E,c); E.each(m,(x,y)=>y>=46?E.ramp(c).s:null); E.art(28,32,rows,{'#':'#ffffff'}); },{cuff:'#ffffff',wide:1}), dr = (E,c,R) => hd(E,col,R); dr.sl = 'l';
  list.top.push({id:'type-'+t, n:CAP(t)+' hoodie', u:FREE[i*2], plain:1, a:'', d:dr});
  bi.wear.push({id:'charm-'+t, n:CAP(t)+' charm', u:FREE[i*2+1], c:4, d:E => { E.fill(E.M().ell(16,9,11,7).cut(E.M().ell(16,7,9,6)),'#f4c03a'); E.fill(E.M().ell(16,21,9,9),col,{deep:1}); E.art(12,17,rows,{'#':'#ffffff'}); }}); });
list.top.sort((a,b)=>a.u-b.u); bi.wear.sort((a,b)=>a.u-b.u);

/* ---------- achievement outfits: hoods, ears, onesies, region gear ---------- */
const two = f => { f(1); f(-1); }, mx = (s,x) => s>0 ? x : 64-x; // draw on both sides of the head
const FEAT = {
  cat:(E,c)=>two(s=>{ ink(E,E.M().poly([[mx(s,23),13],[mx(s,21),-1],[mx(s,31),6]]),c); ink(E,E.M().poly([[mx(s,24.4),8],[mx(s,23.4),2.6],[mx(s,28),6]]),'#f9a8c8',{line:false,flat:true}); }),
  bunny:(E,c)=>two(s=>{ ink(E,limb(E,[[mx(s,28),7],[mx(s,25.5),-2],[mx(s,23),-9]],[2.2,2.7,1.8]),c,{round:1}); ink(E,limb(E,[[mx(s,27),2],[mx(s,24),-6]],[.9,.8]),'#f9c0d6',{line:false,flat:true}); }),
  bear:(E,c)=>two(s=>{ ink(E,E.M().ell(mx(s,24),5,3.8,3.8),c); ink(E,E.M().ell(mx(s,24),5.4,1.8,1.8),mix(c,'#fff3df',.6),{line:false,flat:true}); }),
  fox:(E,c)=>two(s=>{ ink(E,E.M().poly([[mx(s,22.5),13],[mx(s,18.5),-3],[mx(s,31),5]]),c); ink(E,E.M().poly([[mx(s,23.6),9],[mx(s,21),1],[mx(s,28),5.6]]),'#fff3df',{line:false,flat:true}); }),
  frog:(E,c)=>two(s=>{ ink(E,E.M().ell(mx(s,26),5,3.6,3.6),c); ink(E,E.M().ell(mx(s,26),5,2.1,2.1),'#ffffff',{flat:true}); E.set(mx(s,26)|0,5,'#1c1830'); }),
  unicorn:(E,c)=>{ FEAT.cat(E,c); const m=E.M().poly([[30,7],[32,-9],[34.5,7]]); ink(E,m,'#ffe08a',{round:1}); E.each(m,(x,y)=>((x+y*2)%6+6)%6<2?'#f58fbd':null); for (const [i,k] of ['#f58fbd','#b18cf0','#8fd0f0'].entries()) ink(E,E.M().ell(40.5+i*.8,9+i*4.4,2.6,2.6),k); },
  dino:(E,c)=>{ ink(E,E.M().poly([[25,8],[25,2],[28.5,5],[30,-3],[33.5,3],[37,-1],[38,8]]),'#f4c03a'); },
  axolotl:(E)=>two(s=>{ for (const [a,b,d] of [[14,8,11],[12.5,13.5,14.5],[15,20,18]]) ink(E,limb(E,[[mx(s,23),d],[mx(s,a),b]],[1.5,1.2]),'#ef6fa4'); }),
  sheep:(E)=>{ const m=E.M(); for (const [x,y] of [[24,9],[28,5],[32,3.6],[36,5],[40,9]]) m.ell(x,y,3.6,3.4); ink(E,m,'#fdfaf2',{deep:1}); two(s=>ink(E,E.M().ell(mx(s,20.5),13,3,1.9),'#e7c3b0')); },
  shark:(E,c)=>ink(E,E.M().poly([[28,7],[33,-6],[37,-7],[37,7]]),c,{deep:1}),
  panda:(E)=>two(s=>ink(E,E.M().ell(mx(s,24),5,3.8,3.8),'#2b2d40')),
  fire:(E)=>{ ink(E,E.M().poly([[25,9],[23,1],[27,4],[28,-6],[32,-1],[35,-9],[36.5,0],[41,-2],[39,9]]),'#ef6a2d',{deep:1}); ink(E,E.M().poly([[28.5,8],[28.5,2],[31.5,4.5],[34,-2],[36,8]]),'#ffd84d',{line:false,flat:true}); },
  water:(E)=>{ two(s=>ink(E,E.M().poly([[mx(s,23),12],[mx(s,14),6],[mx(s,16),12],[mx(s,13),16],[mx(s,23),19]]),'#7cc4f5')); ink(E,E.M().poly([[32,-6],[36,3],[32,7],[28,3]]),'#4f9bf0',{deep:1}); },
  grass:(E)=>{ ink(E,E.M().poly([[32,7],[24,5],[19,-3],[28,-2]]),'#5fbf4a',{deep:1}); ink(E,E.M().poly([[32,7],[38,-5],[46,-7],[42,3]]),'#79d45c',{deep:1}); ink(E,E.M().ell(32,4.5,2,2.4),'#f7a8cc'); },
  electric:(E)=>two(s=>{ ink(E,E.M().poly([[mx(s,28),8],[mx(s,24),1],[mx(s,26.5),1],[mx(s,22),-6],[mx(s,24),-6],[mx(s,29),2.6],[mx(s,26.6),2.6],[mx(s,30),8]]),'#58c7f0'); ink(E,E.M().ell(mx(s,22.4),-7,2.3,2.3),'#fff3a0'); }),
  normal:(E,c)=>FEAT.bear(E,c),
  ice:(E)=>{ for (const [x,h,w] of [[24,4,2.4],[28,-3,2.6],[32.5,-8,3],[37,-2,2.6],[41,5,2.3]]) ink(E,E.M().poly([[x-w,11],[x,h],[x+w,11]]),'#bfeeff',{deep:1}); },
  fighting:(E)=>{ ink(E,E.M().poly([[39,12],[49,8],[53,12],[46,13],[52,19],[46,18],[39,15]]),'#f5f6fa',{deep:1}); ink(E,E.M().ell(32,5,3,2.6),'#f4c03a'); },
  poison:(E)=>{ for (const [x,y,q] of [[25,6,3],[31,1.5,4],[38,5,3.2],[42,-1,2]]) { ink(E,E.M().ell(x,y,q,q),'#c06ad0',{deep:1}); E.set(x-1|0,y-1|0,'#ffffff'); } },
  ground:(E)=>{ ink(E,E.M().poly([[22,11],[26,3],[29,5],[32,-2],[36,4],[38,2],[42,11]]),'#c99a4a',{deep:1}); },
  flying:(E)=>two(s=>ink(E,E.M().poly([[mx(s,24),13],[mx(s,12),4],[mx(s,14.5),9],[mx(s,9),9],[mx(s,14),14],[mx(s,11),16],[mx(s,24),19]]),'#f4f6ff',{deep:1})),
  psychic:(E)=>{ ink(E,E.M().ell(32,-2,5,5).cut(E.M().ell(32,-2,2.8,2.8)),'#f58fbd'); ink(E,E.M().poly([[32,2],[35,6],[32,10],[29,6]]),'#ffe08a'); },
  bug:(E)=>two(s=>{ ink(E,limb(E,[[mx(s,29),8],[mx(s,26),0],[mx(s,20),-5]],[.8,.8,.8]),'#4a5a14'); ink(E,E.M().ell(mx(s,19.5),-5.5,2.2,2.2),'#c5dc4a'); }),
  rock:(E)=>{ for (const p of [[[22,12],[22,5],[27,2],[29,11]],[[27,11],[28,0],[33,-4],[37,1],[37,11]],[[35,11],[38,4],[42,6],[42,12]]]) ink(E,E.M().poly(p),'#b09a5a',{deep:1}); },
  ghost:(E)=>{ ink(E,limb(E,[[32,8],[30,1],[35,-4],[40,-3],[39,-8]],[4,3.4,2.6,1.7,.6]),'#8d74c4',{deep:1}); two(s=>ink(E,limb(E,[[mx(s,25),9],[mx(s,20),4],[mx(s,21),-1]],[1.8,1.4,.6]),'#a892dc')); },
  dark:(E)=>two(s=>ink(E,limb(E,[[mx(s,26),9],[mx(s,20.5),5],[mx(s,20),-2],[mx(s,24),-6]],[2.5,2.2,1.6,.6]),'#3a2a33',{round:1})),
  steel:(E)=>{ two(s=>{ ink(E,E.M().box(mx(s,22)-2,13,4,6),'#8d93a8'); ink(E,E.M().box(s>0?17:45,14.4|0,3,3),'#cfd5e4'); }); const g=E.M().ell(32,3,5,5); for (let i=0;i<8;i++) g.ell(32+5.4*Math.cos(i*.785),3+5.4*Math.sin(i*.785),1.3,1.3); ink(E,g.cut(E.M().ell(32,3,1.8,1.8)),'#b9c0d2',{deep:1}); },
  fairy:(E)=>{ two(s=>ink(E,E.M().poly([[32,4],[mx(s,24),-2],[mx(s,20),2],[mx(s,23),9]]),'#ffb3d4',{deep:1})); ink(E,E.M().art(29,0,['..y..','..y..','yyyyy','.yyy.','.y.y.']),'#ffe98a'); },
  dragon:(E)=>{ ink(E,E.M().poly([[28,8],[29,0],[32,4],[33,-5],[36,3],[38,0],[38,8]]),'#58c7f0'); two(s=>ink(E,limb(E,[[mx(s,24),11],[mx(s,18),5],[mx(s,17),-4]],[2.6,2,.6]),'#f3e4c8',{round:1})); }
};
const TAILS = { puff:(E,c)=>ink(E,E.M().ell(42,47,4.4,4.4),c,{deep:1}), cat:(E,c)=>ink(E,limb(E,[[37,47],[46,52],[52,45],[49,36]],[1.8,1.8,1.7,1.5]),c,{round:1}), fox:(E,c)=>{ ink(E,limb(E,[[36,47],[46,53],[54,46],[56,36]],[2,4.8,4.6,1]),c,{deep:1}); ink(E,limb(E,[[55,41],[56.4,34]],[3.2,.6]),'#fff3df',{line:false}); }, long:(E,c)=>ink(E,limb(E,[[36,46],[46,56],[57,57]],[4.2,3.2,.7]),c,{deep:1}), fin:(E,c)=>ink(E,E.M().poly([[36,45],[48,48],[58,40],[54,50],[58,60],[47,53],[37,52]]),c,{deep:1}) };
function onesie(o) { // one piece from hood to feet; a hat replaces the hood
  const col = c => o.col||c;
  const d = (E,c0,R) => { const c = col(c0), lc = o.limbs||c, [a,b] = legsOf(E,R,1,1.2); feet(E,R,.7).forEach(m=>ink(E,m,lc,{round:1})); ink(E,a,lc,{round:1}); const w = body(E,R,43,50,1); ink(E,b,lc,{round:1}); ink(E,w,c,{deep:1});
    paintTop(E,c,R,{len:47,sl:'l',wide:1,sc:lc,f:(E,c,m)=>{ ink(E,E.M().ell(31.6,39.5,4.6,8.2),o.belly||mix(c,'#fffdf4',.62),{line:false}); if (o.mark) E.art(28,35,o.mark,{'#':mix(c,'#1c1633',.15)}); if (o.spots) E.each(m,(x,y)=>((x*5+y*9)%17===0)?mix(c,'#1c1633',.3):null); for (let y=49;y<52;y++) E.set(32,y,E.ramp(c).o); }}); };
  d.sl = 'l';
  const hoodOf = (E,c0) => { const c = col(c0); (FEAT[o.feat]||(()=>{}))(E,c); const m = E.M().rows(5,[5,7,8.5,9.5,10,10,10,10,10,10,10,10,10,10,10,10,10,10,9.5,9,8,6.5],hx).cut(E.M().ell(31,20.4,6.8,7.2)); ink(E,m,c,{deep:1}); if (o.face) o.face(E); };
  return {d, hood:hoodOf, back:o.tail?(E,c)=>TAILS[o.tail](E,o.tailC||col(c)):null};
}
const hdEyes = E => { ink(E,E.M().ell(27.4,9,1.5,1.7).ell(36.4,9,1.5,1.7),'#1c1830',{line:false,flat:true}); E.dots([[26,8],[35,8]],'#ffffff'); };
const jaws = E => { hdEyes(E); for (let x=25;x<38;x+=2) E.set(x,13,'#ffffff'); };
const ANIMALS = [['cat','Cat','met25',{feat:'cat',tail:'cat',face:hdEyes},1],['bunny','Bunny','met100',{feat:'bunny',tail:'puff',tailC:'#ffffff',face:hdEyes},0],['bear','Bear','known10',{feat:'bear',tail:'puff',face:hdEyes},15],['fox','Fox','st7',{feat:'fox',tail:'fox',belly:'#fff3df',face:hdEyes},5],['frog','Frog','met251',{feat:'frog',belly:'#e8f7c8'},7],['dino','Dinosaur','lv10',{feat:'dino',tail:'long',spots:1,face:jaws},8],['unicorn','Unicorn','cb25',{feat:'unicorn',tail:'cat',tailC:'#b18cf0',face:hdEyes},0],['panda','Panda','known50',{col:'#f7f7fb',limbs:'#2b2d40',feat:'panda',tail:'puff',face:hdEyes},0],['axolotl','Axolotl','q1000',{feat:'axolotl',tail:'fin',face:hdEyes},13],['sheep','Sheep','st14',{col:'#fdfaf2',limbs:'#5a4a56',feat:'sheep',tail:'puff'},0],['shark','Shark','sh50',{feat:'shark',tail:'fin',belly:'#f5f6fa',face:jaws},1]];
const bandHat = (f,c0) => [0,(E,c)=>{ (FEAT[f])(E,c0||c); ink(E,E.M().poly([[23.6,16],[24,11],[28,8],[36,8],[40,11],[40.4,16],[38.6,16],[38,13],[35,10.6],[29,10.6],[26,13],[25.4,16]]),c0||c); }];
/* the buddy's version of the same headpiece */
const budHat = (f,c0) => (E,c) => { const k = c0||c; FEAT[f](E,k); ink(E,E.M().ell(32,11.5,9,3.2).cut(E.M().box(0,12,64,20)),k); };
const addTop = (id,n,lock,o,x={}) => { const p = onesie(o); list.top.push({id, n, u:typeof lock==='number'?lock:0, a:typeof lock==='string'?lock:'', dress:true, full:true, plain:!!o.col, ...p, ...x}); };
const addHat = (id,n,lock,f,c0) => { list.hat.push({id, n, u:typeof lock==='number'?lock:0, a:typeof lock==='string'?lock:'', plain:!!c0, d:bandHat(f,c0)}); bi.wear.push({id:'b-'+id, n, u:typeof lock==='number'?lock:0, a:typeof lock==='string'?lock:'', c:1, big:1, plain:!!c0, d:budHat(f,c0)}); };
for (const [k,n,a,o] of ANIMALS) addTop('one-'+k, n+' onesie', a, o);
for (const [k,n,a] of [['bunny','Bunny ears','met1'],['fox','Fox ears','st3'],['bear','Bear ears','cb10'],['unicorn','Unicorn horn','perf1'],['frog','Frog eyes','zm25'],['axolotl','Axolotl gills','mt5'],['sheep','Fluffy wool','tk25'],['shark','Shark fin','sh500'],['dino','Dino spikes','lv25']]) addHat('ears-'+k, n, a, k);
for (const t in TYPEART) { const [c,g] = TYPEART[t]; addHat('crest-'+t, CAP(t)+' crest', 'ts-'+t, t, c); addTop('one-'+t, CAP(t)+'-type onesie', 'tm-'+t, {col:c, feat:t, mark:g.split('|'), tail:{water:'fin',dragon:'long',dark:'cat',normal:'puff',fairy:'puff',ground:'long'}[t]}); }
/* region gear */
const REGC = [['Kanto','#d8343f','#f5f6fa'],['Johto','#e0a526','#b9c0d2'],['Hoenn','#1f9d6b','#d8343f'],['Sinnoh','#4b62b8','#e9a9c8'],['Unova','#2b2d40','#f5f6fa'],['Kalos','#3f78d8','#f58fbd'],['Alola','#ef7d2d','#58c7f0'],['Galar','#b0306c','#58c7f0'],['Paldea','#7b3fc4','#ef6a2d'],['Gen 10','#2ea6a0','#ffe08a']];
REGC.forEach(([r,c,c2],i) => { const n=i+1;
  const jk = J(46,'l',(E,q,m)=>{ E.each(m,(x,y)=>y===35||y===36?c2:y>=45?E.ramp(c).o:null); E.fill(E.M().box(25,30,3,3),'#f4c03a'); lapel(E,m,E.ramp(c).l); },{cuff:c2,sf:(E,s)=>E.each(s,(x,y)=>(y%6)<1?c2:null)}), jd=(E,q,R)=>jk(E,c,R); jd.sl='l';
  list.over.push({id:'reg-'+n, n:r+' explorer jacket', u:0, a:'gm'+n, plain:true, d:jd});
  const starN = (E,x,y) => E.art(x,y,['.s.','sss','.s.'],{s:'#ffe98a'});
  list.over.push({id:'cape-'+n, n:r+' champion cape', u:0, a:'gx'+n, plain:true, back:(E)=>wrapBack(E,c,m=>{ E.each(m,(x,y)=>y>70?'#f4c03a':y===66||y===67?c2:null); for (const [x,y] of [[25,54],[38,50],[31,62]]) starN(E,x,y); }), d:(E,q,R)=>{ ink(E,E.M().poly([[28,26],[35,26],[R.sh[1]+3,31],[R.sh[1]+2,36],[31.5,32],[R.sh[0]-2,36],[R.sh[0]-3,31]]),c2); starN(E,30,28); }});
});
/* levels 105 to 200: ten legendary coats and ten jeweled crowns */
[['ember','Ember','#e5552d','#ffd84d'],['tidal','Tidal','#2f74c0','#bfeeff'],['verdant','Verdant','#2f8f4a','#d8f59a'],['thunder','Thunder','#3a3f78','#ffe23d'],['frost','Frost','#8fd0f0','#ffffff'],['blossom','Blossom','#f285b8','#fff3f8'],['shadow','Shadow','#3a2a4a','#b18cf0'],['royal','Royal','#5a2f9e','#f4c03a'],['prism','Prism','#f5f6fa','rainbow'],['legend','Legendary','#1c1a3a','#ffe98a']].forEach(([k,n,c,c2],i) => {
  const pat = (E,m) => E.each(m,(x,y)=>{ if (c2==='rainbow') return ['#f58fbd','#f7c87a','#f6ee9a','#a9e6a0','#9ad4f5','#c4a8f5'][((x+y>>1)%6+6)%6]; const w = y>58-((x*7)%5) ? (x+y)%2===0 : (x*5+y*9)%23===0; return w?c2:null; });
  const co = J(68,'l',(E,q,m)=>{ pat(E,m); line(E,m,28,30,26,68,c2==='rainbow'?'#ffffff':c2); line(E,m,35,30,39,68,c2==='rainbow'?'#ffffff':c2); ink(E,E.M().rows(26,[5,6.4,6],31.5),c2==='rainbow'?'#ffffff':c2); },{cuff:c2==='rainbow'?'#ffffff':c2,fl:.34,sf:(E,s)=>pat(E,s)}), cd=(E,q,R)=>co(E,c,R); cd.sl='l';
  list.over.push({id:'elite-'+k, n:n+' coat', u:110+i*10, a:'', plain:true, full:true, d:cd});
  const cw = (E) => { ink(E,E.M().poly([[24,12],[21.6,0],[27,5.5],[28.4,-5],[32,3.6],[35.6,-5],[37,5.5],[42.4,0],[40,12]]),c2==='rainbow'?'#f4f4ff':c,{deep:1}); ink(E,E.M().poly([[32,-1],[34.6,4],[32,9],[29.4,4]]),c2==='rainbow'?'#f58fbd':c2); E.dots([[26,9],[38,9],[22,1],[28,-4],[35,-4],[41,1]],c2==='rainbow'?'#8fd0f0':c2); };
  list.hat.push({id:'crown-'+k, n:n+' crown', u:105+i*10, a:'', plain:true, d:[0,cw]}); bi.wear.push({id:'b-crown-'+k, n:n+' crown', u:107+i*10, a:'', c:1, big:1, plain:true, d:cw}); });
/* extra sparkles, earned */
const recolor = (id, pal) => { const r = {flame:['..o..','..oo.','.ooo.','ooyoo','oyyyo','.oyo.'], star:['...y...','...y...','..yyy..','yyywyyy','..yyy..','...y...','...y...'], paw:['.p.p.','p.p.p','.....','.ppp.','ppppp','.p.p.'], ball:['.bbb.','bbwbb','bbbbb','bbbbb','.bbb.']}[id]; return fx(r,pal); };
[['f-blue','Blue flames','st30',recolor('flame',{o:'#3f8ff0',y:'#d8f3ff'})],['f-pink','Pink flames','st60',recolor('flame',{o:'#f0609f',y:'#ffe3f0'})],['f-violet','Violet flames','st100',recolor('flame',{o:'#8a4fe0',y:'#eed8ff'})],['f-green','Green flames','st180',recolor('flame',{o:'#35b060',y:'#e4ffd0'})],['f-white','Spirit flames','st365',recolor('flame',{o:'#cfe6ff',y:'#ffffff'})],['s-gold','Gold stars','mas1',recolor('star',{y:'#f4b400',w:'#fff8d8'})],['s-shiny','Shiny sparkles','sy25',recolor('star',{y:'#8fe3ff',w:'#ffffff'})],['s-prism','Prism sparkles','sy250',recolor('star',{y:'#f58fbd',w:'#fff3a0'})],['s-combo','Power sparks','cb50',recolor('star',{y:'#ff6a3d',w:'#ffe98a'})],['p-paws','Paw prints','pl10',recolor('paw',{p:'#8f5a36'})],['p-pink','Pink paw prints','pl50',recolor('paw',{p:'#f285b8'})],['b-orbs','Aura orbs','perf10',recolor('ball',{b:'#58c7f0',w:'#ffffff'})]].forEach(([id,n,a,d]) => bi.fx.push({id, n, u:0, a, d, c:4}));
list.aura = bi.fx.map(i => ({id:i.id, n:i.id==='none'?'None':i.n, u:i.u, a:i.a||''}));

/* ---------- backdrops, 180x130 ---------- */
const SCENES = [['route','Route',0],['arena','Battle arena',0],['beach','Beach',2],['blossom','Blossom grove',4],['forest','Deep forest',6],['desert','Desert sunset',9],['snow','Snowfield',12],['cave','Crystal cave',16],['city','City night',20],['sea','Under the sea',24],['glass','Stained glass hall',28],['volcano','Volcano',34],['sky','Above the clouds',42],['space','Outer space',55],['aurora','Aurora peak',75],['safari','Safari meadow','met500'],['lab','Professor’s lab','known151'],['gym','Gym stage','mas25'],['hall','Hall of Fame','mas151'],['rift','Time rift','gen3'],['candy','Candy land','q10000'],['lights','Festival night','gf30']].map(([id,n,u])=>({id,n,u:typeof u==='number'?u:0,a:typeof u==='string'?u:''}));
/* ---------- items earned by learning particular Pokémon: p = [Pokémon number, tier needed] (1 bronze, 2 silver, 3 gold, 4 platinum) ---------- */
const fur = (E,pts,c,q=2.4) => { const m=E.M(); pts.forEach(([x,y,r])=>m.ell(x,y,r||q,r||q)); ink(E,m,c,{deep:1}); const r=E.ramp(c); pts.forEach(([x,y],i)=>{ line(E,m,x-1,y-1.6,x-.2,y+1.2,i%2?r.s:r.l); line(E,m,x+1,y-1,x+.6,y+1.6,r.s); }); return m; };
const sym = f => { f(1); f(-1); }, wingPair = (E,c,polys,lines,tip) => sym(s=>{ const q=p=>p.map(([x,y])=>[32+s*x,y]); polys.forEach((p,i)=>{ const m=E.M().poly(q(p)); ink(E,m,Array.isArray(c)?c[i%c.length]:c,{deep:1}); (lines[i]||[]).forEach(([a,b,d,e])=>line(E,m,32+s*a,b,32+s*d,e,E.ramp(Array.isArray(c)?c[i%c.length]:c).o)); if (tip) tip(m); }); });
const collar = (E,y=27.6) => [[25.6,y+1.4],[28,y+2.8],[31.4,y+3.4],[34.8,y+2.8],[37.4,y+1.4]];
const P = (slot,id,n,p,d,x={}) => { list[slot].push({id, n, u:0, a:'', p, plain:true, d, ...x}); };
P('bag','bloom','Blooming bulb backpack',[1,1],[(E,c,R)=>straps(E,'#8a5a34',R),(E)=>{ const b=E.bloom, g='#7fa83f'; if (b>=3) for (let i=0;i<7;i++) { const t=3.14+i*3.14/6, q=b>3?17:14.5; ink(E,E.M().ell(32.5+Math.cos(t)*q,27+Math.sin(t)*q*.62,b>3?5.8:4.8,b>3?4.4:3.8),i%2?'#f2873e':'#ffc35a',{deep:1}); } const m=E.M().ell(32.5,35,15.5,14.5); ink(E,m,g,{deep:1}); for (const x of [-9,-5,5,9]) line(E,m,32.5+x*.5,27,32.5+x*1.25,47,E.ramp(g).s); if (b<3) { for (const s of [-1,1]) ink(E,E.M().poly([[32.5+s*9,32],[32.5+s*(b>1?15:13),24],[32.5+s*(b>1?15:13.4),33],[32.5+s*11,38]]),b>1?'#ffb04a':'#a8d86a',{deep:1}); } for (const s of [-1,1]) ink(E,E.M().poly([[32.5+s*9,40],[32.5+s*18,37],[32.5+s*20,42],[32.5+s*12,46]]),'#3f9a5c',{deep:1}); if (b>3) for (const [x,y] of [[13,14],[52,14],[10,26],[55,27]]) E.art(x-1,y-1,['.y.','yyy','.y.'],{y:'#fff3a0'}); }]);
P('bag','shell','Shell backpack',[7,2],[(E,c,R)=>straps(E,'#8fd0b0',R),(E)=>{ const r=E.M().ell(32.5,39,15,14); ink(E,r,'#8fd0b0',{deep:1}); const m=E.M().ell(32.5,38.6,12.8,12); ink(E,m,'#2f8f7f',{deep:1}); for (const s of [-1,1]) { line(E,m,32.5+s*6,29,32.5+s*8,38,'#1c5a52'); line(E,m,32.5+s*8,38,32.5+s*6,48,'#1c5a52'); line(E,m,32.5+s*8,38,32.5+s*13,38,'#1c5a52'); } }]);
P('face','squad','Squad shades',[7,1],(E)=>{ for (const s of [0,1]) { const x=s?32.4:25, m=E.M().poly(s?[[x,17.2],[x+8,15.4],[x+5.4,20.6],[x+1.4,20.8]]:[[x-2,15.4],[x+5.2,17.2],[x+4,20.8],[x,20.6]]); ink(E,m,'#23222e'); line(E,m,x+1,18,x+3,17.6,'#ffffff'); } E.dots([[30.4,17.2],[31.2,17.2]],'#23222e'); });
P('neck','tailscarf','Fluffy tail scarf',[133,1],(E)=>{ const t=E.M().poly([[36,28],[42,31],[47,39],[47,47],[42,52],[38,46],[39,38],[34,32]]); ink(E,t,'#6f7488',{deep:1}); const e=E.M().poly([[47,42],[47,47],[42,52],[38.4,46.6],[41,44],[43,46],[45,42]]); ink(E,e,'#f5f6fa',{line:false,deep:1}); for (const [a,b,d,f] of [[38,32,43,42],[40,32,45,40],[40,38,41,43]]) line(E,t,a,b,d,f,'#474b5e'); fur(E,[[25.6,28],[28.6,29.6],[32,30],[35.6,29.4],[38,27.6]],'#6f7488',2.7); },{over:1});
P('neck','furcollar','Fur-trimmed collar',[133,2],(E)=>fur(E,[[23.8,28.4,2.8],[26,31,3],[29,33,3.1],[32.4,34,3.2],[35.6,32.8,3],[38.4,30.8,3],[40.2,28.2,2.8],[31.6,30,3]],'#b9c6dc'),{over:1});
P('hat','finset','Coral reef headset',[134,2],[0,(E)=>{ sym(s=>{ const X=x=>32+s*x, m=E.M(); for (const [a,b,w] of [[11,6,1.5],[15,9,1.4],[16.5,14,1.4],[14,19,1.3]]) m.or(limb(E,[[X(7),15],[X(a),b]],[2,w])).ell(X(a),b,w+.5,w+.5); ink(E,m,'#ff8a70',{deep:1}); for (const [a,b] of [[11,6],[15,9],[16.5,14],[14,19]]) ink(E,E.M().ell(X(a),b,.8,.8),'#ffe0c8',{line:false}); ink(E,E.M().ell(X(7.6),16.4,2.6,3.4),'#1fa6a0',{deep:1}); }); ink(E,E.M().poly([[24,14],[25,10],[29,7.4],[35,7.4],[39,10],[40,14],[38.2,11.6],[35,9.4],[29,9.4],[25.8,11.6]]),'#1fa6a0'); }]);
P('neck','spikecollar','Spiky electric collar',[135,2],(E)=>{ for (let i=0;i<13;i++) { const t=.15+i*2.84/12, x=32+Math.cos(t)*7, y=27.6+Math.sin(t)*2.6, q=i%2?9:6.5; ink(E,E.M().poly([[x-1.7,y],[x+Math.cos(t)*q,y+Math.sin(t)*q*.95],[x+1.7,y+.4]]),i%2?'#7a5cf0':'#ffd84d'); } for (const [x,y] of [[20,30],[44,31],[27,40]]) E.art(x,y,['..b','.b.','bbb','.b.','b..'],{b:'#ffd21f'}); },{over:1});
P('neck','firemane','Fire-fur mane',[136,2],(E)=>{ for (const [pts,c] of [[[[22,27],[19,22],[24,24],[24,30],[20,33],[25,34],[25,40],[29,37],[32,43],[35,37],[39,40],[39,34],[44,33],[40,30],[40,24],[45,22],[42,27],[38,26],[32,29],[26,26]],'#d8402a'],[[[25,28],[26,33],[29,33],[32,38],[35,33],[38,33],[39,28],[32,30.6]],'#ff9a3a']]) { const m=E.M().poly(pts); ink(E,m,c,{deep:1}); for (const [a,b,d,e] of [[26,29,24,36],[30,31,30,38],[34,31,35,38],[38,29,40,35]]) line(E,m,a,b,d,e,E.ramp(c).s); } },{over:1});
P('face','browgem','Mind-gem circlet',[196,2],(E)=>{ ink(E,E.M().poly([[24.6,14.6],[28,13],[34.4,13],[38.6,14.6],[34.4,14.2],[28,14.2]]),'#d9b24a'); for (const [x,w] of [[31,1.7],[27.4,.9],[35,.9]]) ink(E,E.M().poly([[x,13-w],[x+w,14],[x,14.4+w*1.4],[x-w,14]]),w>1?'#7a4fe0':'#b79af5',{deep:1}); });
const ringBand = (E,R,L,ts,c) => { for (const p of L) for (const [a,b] of ts) E.each(limb(E,p[0],p[1],a,b,1.1),(x,y,k)=>k?c:null); };
{ const hd=T(47,'l',(E,c,m)=>{ hood(E,c); const r=E.M().ell(31.5,37,5,5).cut(E.M().ell(31.5,37,3.6,3.6)); E.each(r,()=>'#8ff0e0'); E.each(m,(x,y)=>y===46?'#8ff0e0':null); },{wide:1,cuff:'#8ff0e0'}), f=(E,q,R)=>{ hd(E,'#2a2f5a',R); }; f.sl='l'; P('top','moonring','Glow-in-the-dark moon hoodie',[197,2],f); }
P('bot','moonpants','Glow-in-the-dark joggers',[197,3],(E,c,R)=>{ bot.joggers(E,'#2a2f5a',R); ringBand(E,R,[[R.hl,R.lr],[R.hr,R.lr]],[[.34,.4],[.66,.72]],'#8ff0e0'); });
P('hat','leaflaurel','Leaf laurel',[470,2],[0,(E)=>{ for (const [x,y,a] of [[24,15,-2.4],[25,11,-2],[28,8,-1.7],[36,8,-1.3],[39,11,-1],[40,15,-.6]]) { const m=E.M().poly([[x,y],[x+Math.cos(a)*4-1,y+Math.sin(a)*4-1],[x+Math.cos(a)*8,y+Math.sin(a)*8],[x+Math.cos(a)*4+1.6,y+Math.sin(a)*4+1]]); ink(E,m,'#7fb84a',{deep:1}); line(E,m,x,y,x+Math.cos(a)*7,y+Math.sin(a)*7,'#4a7a2a'); } ink(E,E.M().poly([[31,9],[29,1],[33,-3],[34,3]]),'#93cc58',{deep:1}); }]);
P('hat','icediadem','Icicle crown',[471,2],[0,(E)=>{ for (const [x,h] of [[25,6],[28.2,10],[32,14],[35.8,10],[39,6]]) { const m=E.M().poly([[x-1.9,11],[x,11-h],[x+1.9,11]]); ink(E,m,'#d8f4ff',{deep:1}); line(E,m,x,11-h+1,x-.4,10,'#8fc8f0'); } ink(E,E.M().poly([[23.6,13.6],[24.4,10],[32,8.8],[39.8,10],[40.4,13.6],[32,11.4]]),'#8fb4f0',{deep:1}); }]);
P('neck','ribbons','Ribbon bows',[700,2],(E)=>{ for (const [pts,c] of [[[[35,29],[42,30],[47,38],[44,48],[47,55],[42,52],[41,42],[36,33]],'#f2c14a'],[[[28,30],[23,36],[25,46],[20,54],[18,50],[20,40],[23,31]],'#8a6fe0']]) ink(E,E.M().poly(pts),c,{deep:1}); ink(E,E.M().poly([[31.5,29.6],[24,25.6],[24.6,34]]).poly([[31.5,29.6],[39,25.6],[38.4,34]]),'#b79af5',{deep:1}); ink(E,E.M().ell(31.5,29.6,1.8,1.8),'#f2c14a'); },{over:1});
P('face','grin','Wide-grin mask',[94,2],(E)=>{ const m=E.M().poly([[24.6,19.4],[31,20.6],[37.8,19.4],[37.4,23],[34.4,26.4],[28,26.4],[25,23]]); ink(E,m,'#23222e'); const z=[[26,21.6],[27.5,23.8],[29,22.4],[30.5,24.6],[32,22.6],[33.6,24.4],[35,22.4],[36.6,21.4]]; for (let i=0;i<z.length-1;i++) { line(E,m,...z[i],...z[i+1],'#b8ff6a'); line(E,m,z[i][0],z[i][1]+.5,z[i+1][0],z[i+1][1]+.5,'#b8ff6a'); } });
P('over','shadowcloak','Shadow cloak',[94,3],(E,c,R)=>{ ink(E,E.M().poly([[27,26],[36,26],[R.sh[1]+3,31],[R.sh[1]+2,38],[31.5,33],[R.sh[0]-2,38],[R.sh[0]-3,31]]),'#4a3478',{deep:1}); ink(E,E.M().ell(31.5,30.4,1.5,1.5),'#e0304a'); },{back:(E)=>{ const m=E.M().poly([[27,28],[37,28],[47,42],[56,60],[53,64],[56,74],[49,68],[46,77],[41,69],[36,78],[31,70],[26,78],[22,69],[16,76],[17,66],[9,70],[13,58],[20,43]]); ink(E,m,'#3d2a66',{deep:1}); for (const [a,b,d,e] of [[28,38,18,70],[33,42,32,72],[37,38,48,70],[24,44,15,64]]) line(E,m,a,b,d,e,'#6a4fa8'); for (const [x,y] of [[14,56],[50,54],[20,66],[43,66]]) ink(E,E.M().ell(x,y,1,1),'#a888e8',{line:false}); }});
P('face','sleepmask','Sleep mask',[143,1],(E)=>{ const m=E.M().poly([[24.6,16.6],[30,16],[31,17.4],[32,16],[38.4,16.6],[38,21.4],[33,22],[31,20.2],[29,22],[25,21.4]]); ink(E,m,'#3a3f8f',{deep:1}); E.fine(26,18.4,['w....w','.wwww.'],{w:'#fffdf2'}); E.fine(33.4,18.4,['w....w','.wwww.'],{w:'#fffdf2'}); });
P('hold','pillow','Cozy pillow',[143,2],(E,c,x,y)=>{ const m=E.M().poly([[x-8,y-9],[x-6,y-7],[x+6,y-8],[x+9,y-10],[x+8,y-6],[x+8.6,y+4],[x+10,y+7],[x+6,y+5.6],[x-5,y+6],[x-9,y+7],[x-7,y+4],[x-7.4,y-5]]); ink(E,m,'#f7efd8',{deep:1}); for (const [a,b] of [[-3,-3],[3,-1],[-1,3]]) E.art(x+a,y+b,['.b.','bbb','.b.'],{b:'#7fb8c8'}); });
P('hold','mic','Microphone',[39,1],(E,c,x,y)=>{ ink(E,limb(E,[[x-1,y+4],[x+2.4,y-6]],[1.1,1.5]),'#3a3550',{round:1}); const m=E.M().ell(x+3.4,y-9,3,3.2); ink(E,m,'#f285b8',{deep:1}); E.each(m,(a,b,k,fx,fy)=>(fx+fy)%3===0?'#ffd3e6':null); E.art(x+8,y-16,['..nn','..n.n','..n','nnn','nn.'],{n:'#e0569a'}); });
list.hair.push({id:'curl',n:'Big swirl',u:0,a:'',p:[39,2],d:H.curl});
P('neck','armor','Armored collar',[150,3],(E,c,R)=>{ const m=E.M().poly([[24.4,25],[38.8,25],[R.sh[1]+3,30],[R.sh[1]+1.6,34],[31.5,37.4],[R.sh[0]-1.6,34],[R.sh[0]-3,30]]).cut(E.M().ell(31.4,23.4,5.4,3.4)); ink(E,m,'#cfc8dc',{deep:1}); for (const [a,b,d,e] of [[27,27,24,34],[31.5,28,31.5,37],[36,27,39,34]]) line(E,m,a,b,d,e,'#6f6488'); ink(E,E.M().ell(31.5,32,1.8,1.8),'#a86cf0'); for (const x of [25,38]) ink(E,E.M().ell(x,30.6,1,1),'#8f86a8'); });
P('bag','poolring','Duck pool ring',[54,2],[(E,c,R)=>{ const m=E.M().ell(32,47,15.5,6).cut(E.M().ell(32,44.4,10.6,3)); ink(E,m,'#ffd84d',{deep:1}); for (const [a,b,d,e] of [[18,44,20,50],[26,48.6,26.6,53],[38,48.6,38.4,53],[46,44,44,50]]) line(E,m,a,b,d,e,'#f7f3e8'); ink(E,limb(E,[[18.6,46],[16.6,38.4]],[2.6,2.2]),'#ffd84d',{deep:1}); ink(E,E.M().ell(16,36,4,3.7),'#ffd84d',{deep:1}); ink(E,E.M().poly([[13,35.6],[7.6,36.6],[8.6,39],[13.4,38.6]]),'#f39a2e',{deep:1}); ink(E,E.M().ell(15,35,.8,1),'#1c1830',{line:false}); }]);
P('hat','headache','Headache hat',[54,1],[0,(E)=>{ ink(E,E.M().poly([[24,12],[25,6],[30,3],[37,3.6],[40,8],[39,12.4],[32,11]]),'#7fc4ee',{deep:1}); ink(E,E.M().box(30,.4,4.6,3),'#f5f6fa',{deep:1}); for (const [x,y] of [[27,8],[33,6],[37,9]]) line(E,null,x,y,x+1.4,y-.6,'#e8fbff'); for (const [x,y] of [[18,4],[46,3],[22,-5],[43,-6]]) { for (let t=0;t<9;t+=.16) E.sf(E.X(x+Math.cos(t)*t*.28),E.Y(y+Math.sin(t)*t*.28),'#e0503a'); } }]);

P('neck','coin','Lucky coin necklace',[52,1],(E)=>{ line(E,null,27,27.6,31.6,34.6,'#b8321a'); line(E,null,36.4,27.6,31.6,34.6,'#b8321a'); const m=E.M().ell(31.6,37,2.9,2.9); ink(E,m,'#f2c14a',{deep:1}); E.fine(30.4,35.9,['..a..','aaaaa','.aaa.','.a.a.'],{a:'#a8720f'}); },{over:1});
P('bag','spikes','Aura crystal bracers',[448,2],[(E,c,R)=>{ for (const q of [R.L,R.R]) { const [w,e]=[q[2],q[1]], d=Math.hypot(w[0]-e[0],w[1]-e[1]), ux=(w[0]-e[0])/d, uy=(w[1]-e[1])/d; ink(E,limb(E,q,R.ar,.62,.95,1.2),'#c99a2e',{round:1}); for (const k of [0,2.2,4.4]) { const x=w[0]-ux*(1.4+k), y=w[1]-uy*(1.4+k), h=3.8-k*.4; ink(E,E.M().poly([[x-ux,y-uy],[x-uy*h,y+ux*h],[x+ux,y+uy]]),'#5fe0f0',{deep:1}); } } }]);
P('hat','skull','Horned skull helmet',[104,2],[13,(E)=>{ const m=E.M().rows(3,[4.6,7,8.4,9,9.2,9.2,9.2,9.2,9.2,9,8.8],hx).poly([[23,12],[41,12],[41.6,17],[39,19.4],[37.8,15.6],[25.8,15.6],[24.6,19.4],[22.4,17]]); sym(s=>ink(E,E.M().poly([[32+s*8,6],[32+s*13,3],[32+s*13.4,-4],[32+s*16.4,3],[32+s*13,9],[32+s*8.6,10]]),'#b8a888',{deep:1})); ink(E,m,'#ece4cf',{deep:1}); for (const x of [27.6,36]) ink(E,E.M().ell(x,8.8,2.1,2.4),'#3a2f3a',{flat:true}); ink(E,E.M().poly([[31,11.4],[32.6,11.4],[31.8,13]]),'#3a2f3a',{line:false}); for (let x=26.4;x<38;x+=1.9) line(E,m,x,13.8,x,16,'#8f8468'); line(E,m,37,3.6,35,6.6,'#8f8468'); }]);
P('hold','boneclub','Bone club',[104,1],(E,c,x,y)=>{ const m=limb(E,[[x-3,y+7],[x+6,y-13]],[1.5,1.9]).ell(x-4.4,y+8,2,2).ell(x-2,y+9.2,2,2).ell(x+4.6,y-15,2.6,2.6).ell(x+8.6,y-13.4,2.6,2.6); ink(E,m,'#f2ead4',{deep:1}); });
P('top','sheet','Homemade ghost costume',[778,2],(()=>{ const d=(E,c,R)=>{ const q='#d8c9a0', m=E.M().poly([[26,27],[37,27],[43,34],[47,50],[50,74],[46,71],[43,77],[38,72],[34,78],[29,72],[24,77],[20,71],[14,75],[17,50],[21,34]]); ink(E,m,q,{deep:1}); for (const [a,b,e,f] of [[27,40,22,70],[33,44,33,72],[38,40,43,70]]) line(E,m,a,b,e,f,E.ramp(q).s); const k=E.M().poly([[35,50],[42,49],[43,57],[36,58]]); ink(E,k,'#b98a6a'); for (let i=0;i<4;i++) { line(E,null,35+i*2,49,35.6+i*2,51,'#5a4030'); line(E,null,36+i*2,57,36.4+i*2,59,'#5a4030'); } const l=E.M().poly([[21,60],[27,59],[27.6,65],[22,66]]); ink(E,l,'#8fa8b8'); for (let i=0;i<4;i++) line(E,null,21.4+i*1.7,58.6,21.8+i*1.7,61,'#3a4a58'); for (let y=34;y<50;y+=2.4) line(E,m,30,y,31.4,y+.6,'#7a6440'); }; d.sl='l'; return d; })(),{dress:true,full:true,hood:(E)=>{ const q='#d8c9a0', m=E.M().poly([[24,9],[27,4],[33,2.4],[38,4.6],[41,10],[42,20],[41,28],[23,28],[21.6,20]]).cut(E.M().ell(31,20.4,6.8,7)); ink(E,m,q,{deep:1}); for (const [a,b,e,f] of [[24,12,23,24],[39.6,12,41,24],[32,4,32,11]]) line(E,m,a,b,e,f,E.ramp(q).s); ink(E,E.M().poly([[33,5],[37.6,6.4],[36.6,10.4],[32.6,9.4]]),'#b98a6a'); for (let i=0;i<3;i++) line(E,null,33+i*1.6,4.4+i*.5,33.2+i*1.6,6+i*.5,'#5a4030'); }});
P('hat','eggshell','Eggshell hat',[175,1],[12,(E)=>{ const m=E.M().ell(32,10.4,10,11.4).cut(E.M().box(0,12,64,40)).poly([[22,11],[42,11],[42.4,15],[39.6,12.6],[37,16],[34.4,12.6],[31.6,16.4],[29,12.6],[26.4,16],[24,12.6],[21.6,15]]); ink(E,m,'#a8dcd8',{deep:1}); for (const [x,y,k] of [[27,5,'#5f8f8a'],[35,3,'#5f8f8a'],[38.6,9,'#5f8f8a'],[30,9.6,'#5f8f8a']]) ink(E,E.M().ell(x,y,1.3,1.1),k,{line:false,flat:true}); }]);
P('bag','boatshell','Little sailboat backpack',[131,2],[(E,c,R)=>straps(E,'#8f6a46',R),(E)=>{ ink(E,E.M().box(44.6,2,1.4,32),'#8f6a46'); const s=E.M().poly([[46.4,2],[59,26],[46.4,28]]); ink(E,s,'#fffaf0',{deep:1}); for (const y of [12,18,24]) line(E,s,46,y,60,y,'#e0503a'); ink(E,E.M().poly([[43.8,6],[34,27],[43.8,28]]),'#f2c14a',{deep:1}); const m=E.M().poly([[11,32],[55,32],[49,45],[42,50],[22,50],[15,45]]); ink(E,m,'#3f7fc0',{deep:1}); for (const y of [37,42]) line(E,m,10,y,56,y,'#274f80'); ink(E,E.M().box(10,30.4,46,2.6),'#fffaf0',{deep:1}); }]);
P('bag','tinywings','Little dragon wings',[149,2],[null,(E)=>wingPair(E,'#d86fa8',[[[6,34],[10,25],[17,19],[19,25],[23,26],[21,31],[23,36],[16,36],[13,40]]],[[[8,33,17,20],[9,34,22,27],[10,35,22,35]]])]);
P('hat','feelers','Star-tipped antennae',[149,1],[0,(E)=>{ sym(s=>{ const X=x=>32+s*x; ink(E,limb(E,[[X(2),9],[X(4),1],[X(10),-4],[X(17),-3]],[.8,.75,.7,.6]),'#6a5acd'); }); sym(s=>ink(E,E.M().ell(32+s*17.4,-3,2,2),'#ffd84d',{deep:1})); ink(E,E.M().poly([[24,13],[25,10],[29,7.6],[35,7.6],[39,10],[40,13],[35,9.6],[29,9.6]]),'#6a5acd'); }]);
const featherWing = (E,cf,tipc) => sym(s=>{ for (let i=0;i<6;i++) { const a=-1.15+i*.34, l=35-i*3.1, x=32+s*(5+Math.cos(a)*l), y=34+Math.sin(a)*l*.98, m=limb(E,[[32+s*5,33],[lerp(32+s*5,x,.55),lerp(33,y,.6)-1],[x,y]],[2.6,3.4,1.1]); ink(E,m,cf(i),{deep:1}); line(E,m,32+s*6,33,x,y,E.ramp(cf(i)).s); if (tipc) E.each(limb(E,[[32+s*5,33],[lerp(32+s*5,x,.55),lerp(33,y,.6)-1],[x,y]],[2.6,3.4,1.1],.82,1),()=>tipc); } });
P('bag','silverwings','Silver wings',[249,4],[null,(E)=>featherWing(E,i=>i%2?'#e9eefb':'#d5def2','#5f7fc8')],{rare:1});
P('bag','rainbowwings','Rainbow wings',[250,4],[null,(E)=>featherWing(E,i=>['#e8483a','#f2872e','#f7cf3f','#5fbf5a','#3f8fe0','#8a5fe0'][i],'#fff3b0')],{rare:1});
P('over','ninetail','Nine-tail cape',[38,3],(E,c,R)=>{ fur(E,[[25,29,2.6],[28.4,31,2.8],[32,31.8,2.9],[35.6,31,2.8],[38.6,29,2.6]],'#e9edf8'); },{back:(E)=>{ for (const i of [0,8,1,7,2,6,3,5,4]) { const t=Math.PI*(1.02+i*.12), x=32+Math.cos(t)*33, y=52+Math.sin(t)*38*(i===4?1:.95), b=limb(E,[[32,47],[32+Math.cos(t)*17,50+Math.sin(t)*14],[x,y]],[2.2,3.6,1.4]); ink(E,b,'#dfe6f7',{deep:1}); E.each(limb(E,[[32,47],[32+Math.cos(t)*17,50+Math.sin(t)*14],[x,y]],[2.2,3.6,1.4],.84,1),()=>'#5f7fe0'); } }});
P('bag','boltpack','Lightning-bolt backpack',[25,2],[(E,c,R)=>straps(E,'#d8343f',R),(E)=>{ for (const [pts,c] of [[[[30,8],[50,8],[42,24],[52,24],[24,56],[31,36],[19,36]],'#ffd21f']]) { const m=E.M().poly(pts.map(([x,y])=>[x*1.12-5,y])); ink(E,m,c,{deep:1}); } }]);
{ const sj=J(46,'l',(E,c,m)=>{ lapel(E,m,'#3a3550'); E.art(34,32,['..b','.b.','bbb','.b.','b..'],{b:'#3a3550'}); E.each(m,(x,y)=>y>=45?'#3a3550':null); },{cuff:'#3a3550',sf:(E,s)=>{ for (let i=0;i<30;i+=6) line(E,s,10+i,20,16+i,46,'#3a3550'); }}), f=(E,c,R)=>sj(E,'#f7cf2e',R); f.sl='l'; P('over','storm','Thunderstorm jacket',[25,4],f); }
{ const f=(E,c,R)=>{ ink(E,E.M().poly([[27.6,26.4],[35.4,26.4],[R.sh[1]+3,30],[R.sh[1]+1.6,35],[31.5,32],[R.sh[0]-1.6,35],[R.sh[0]-3,30]]),'#8f1f3a',{deep:1}); ink(E,E.M().ell(31.5,30.4,1.5,1.5),'#ffd84d'); }; P('over','wingcape','Dragonfire wing cape',[6,2],f,{back:(E)=>{ wingPair(E,['#8f1f3a'],[[[3,30],[10,18],[20,6],[25,3],[25,12],[33,22],[36,38],[30,35],[29,47],[23,41],[20,54],[14,46],[8,56],[4,48]]],[[[6,30,24,5],[9,28,34,32],[9,32,28,44],[8,36,19,51]]]); wingPair(E,['#f2a03a'],[[[6,33],[12,22],[21,12],[23,20],[29,30],[25,32],[23,38],[18,36],[14,42],[8,44]]],[[[8,33,21,14],[9,35,27,29],[9,37,20,36]]]); }}); }
P('hold','torch','Ember torch',[6,3],(E,c,x,y)=>{ ink(E,limb(E,[[x-2,y+8],[x+2,y-7]],[1.2,1.7]),'#8f5a36',{round:1}); ink(E,E.M().poly([[x-2.6,y-7],[x-3.4,y-14],[x-.6,y-12],[x+1,y-21],[x+4.4,y-14],[x+7,y-16],[x+6.6,y-7.6]]),'#f0641f',{deep:1}); ink(E,E.M().poly([[x-.6,y-8],[x,y-12],[x+2.2,y-15],[x+4,y-8]]),'#ffe27a',{line:false}); });
/* later generations */
P('neck','skystole','Sky-high cloud stole',[384,3],(E)=>{ for (const pts of [[[38,28],[46,34],[43,44],[50,54],[46,64]],[[25,28],[18,36],[21,46],[14,55],[17,66]]]) { const m=limb(E,pts,[2.4,2.6,2.4,2,1]); ink(E,m,'#5fa8f0',{deep:1}); } fur(E,[[46,34,2.6],[43,44,2.6],[50,54,2.4],[46,63,2.2],[48.6,61,2],[18,36,2.6],[21,46,2.6],[14,55,2.4],[17,65,2.2],[14.6,63,2]],'#ffffff'); fur(E,collar(E),'#ffffff',2.5); },{over:1});
P('hat','wishstar','Shooting star beret',[385,2],[6,(E)=>{ const b=E.M().ell(31,7,10.6,5).rows(9,[8.4,8.6,8.4],hx); ink(E,b,'#3a3f8f',{deep:1}); for (const [k,c] of [[0,'#f58fbd'],[2,'#b79af5'],[4,'#8fd0f5']]) ink(E,E.M().poly([[39,2+k],[49,k*1.5-2],[60,3+k*2],[49,1.6+k*1.5],[40,4+k]]),c,{deep:1}); const st=[]; for (let i=0;i<10;i++) { const a=-1.9+i*.628, q=i%2?2.6:6; st.push([38+Math.cos(a)*q,4+Math.sin(a)*q]); } ink(E,E.M().poly(st),'#fff0a0',{deep:1}); }]);
{ const f=G(78,.4,'s',(E,c,m)=>{ E.each(m,(x,y,k,fx,fy)=>{ if (y<52) return null; const o=(fy>>2)%2, e=(fx+o*4)%8, q=fy%4, edge=q===3&&(e>1&&e<6)||q===2&&(e===1||e===6); const base=y>70?'#f2c14a':y>61?'#2fa88a':'#17706a'; return edge?mix(base,'#0c3a3a',.45):base; }); sash('#f2c14a',40)(E,c,m); },{}), d=(E,c,R)=>f(E,'#17706a',R); d.sl='s'; P('top','river','Shimmer-scale gown',[350,3],d,{dress:true,full:true}); }
P('hat','crescent','Crescent moon tiara',[359,2],[0,(E)=>{ ink(E,E.M().poly([[23.8,14],[25,10.4],[32,8],[39,10.4],[40.2,14],[32,10.6]]),'#c9d0e4',{deep:1}); ink(E,E.M().ell(32,1.6,7,7).cut(E.M().ell(32,-2,6,6.4)),'#eef2ff',{deep:1}); ink(E,E.M().ell(32,1.4,1.5,1.5),'#7f9cf0',{deep:1}); }]);
P('hat','bouquet','Wildflower crown',[492,2],[0,(E)=>{ for (const [x,y,a] of [[23.6,13,-2.6],[40.4,13,-.5],[28,8,-2],[36,8,-1.1]]) ink(E,E.M().poly([[x,y],[x+Math.cos(a)*3-1.2,y+Math.sin(a)*3],[x+Math.cos(a)*6,y+Math.sin(a)*6],[x+Math.cos(a)*3+1.2,y+Math.sin(a)*3+1]]),'#5f9a3f',{deep:1}); for (const [x,y,c,q] of [[24.4,11.4,'#ffffff',2],[39.6,11.4,'#8a6fe0',2],[27.8,8.6,'#f2873e',2.2],[36.2,8.6,'#ffd84d',2.2],[32,7,'#ffffff',2.6]]) { for (let i=0;i<5;i++) ink(E,E.M().ell(x+Math.cos(i*1.257-1.57)*q,y+Math.sin(i*1.257-1.57)*q,q*.66,q*.66),c); ink(E,E.M().ell(x,y,q*.5,q*.5),c==='#ffd84d'?'#8f5a2a':'#ffc83a'); } }]);
P('hold','candelabra','Ghost-light candelabra',[609,2],(E,c,x,y)=>{ ink(E,limb(E,[[x,y+8],[x,y-10]],[1,1]),'#b8862e',{round:1}); ink(E,limb(E,[[x-8,y-13],[x-5,y-8],[x,y-9],[x+5,y-8],[x+8,y-13]],[.9,.9,.9,.9,.9]),'#b8862e'); for (const [a,b] of [[-8,-15],[0,-12],[8,-15]]) { ink(E,E.M().box(x+a-1.2,y+b,2.4,3),'#f5f0ff'); ink(E,E.M().poly([[x+a-2,y+b],[x+a,y+b-8],[x+a+2,y+b]]),'#1fa6a0',{deep:1}); ink(E,E.M().poly([[x+a-.8,y+b],[x+a,y+b-4],[x+a+.8,y+b]]),'#d0fff0',{line:false}); } });
P('bag','sunmoth','Stained-glass moth wings',[637,3],[null,(E)=>{ const tip=m=>E.each(m,(x,y,k,fx,fy)=>((fx*5+fy*7)%41)<2?'#ffe9b0':null); wingPair(E,['#c8306a','#e8663a','#f2c14a'],[[[4,32],[12,16],[26,5],[34,10],[30,22],[16,33]],[[4,35],[18,30],[35,26],[38,34],[26,41],[10,40]],[[4,38],[16,41],[28,45],[26,55],[15,55],[6,46]]],[[[7,31,28,9]],[[8,35,34,31]],[[8,40,22,52]]],tip); }]);
P('neck','waterscarf','Crashing-wave scarf',[658,2],(E)=>{ const t=E.M().poly([[36,27],[45,24],[55,27],[61,22],[59,31],[50,33],[43,30],[38,31]]); ink(E,t,'#2f8fd8',{deep:1}); line(E,t,40,28,56,28,'#bfe6ff'); fur(E,[[26,27.4,2.4],[29,28.6,2.6],[32,29,2.7],[35,28.6,2.6],[37.8,27.4,2.4]],'#2f8fd8'); for (const [x,y] of [[54,18],[58,35],[48,20]]) ink(E,E.M().ell(x,y,1.1,1.4),'#bfe6ff'); },{over:1});
P('hold','royalblade','Royal blade',[681,3],(E,c,x,y)=>{ ink(E,E.M().poly([[x-1.6,y-4],[x-1.8,y-32],[x+.4,y-38],[x+2.6,y-32],[x+2.4,y-4]]),'#dfe4f2',{deep:1}); line(E,null,x+.4,y-34,x+.4,y-5,'#9aa2bc'); ink(E,E.M().poly([[x-6,y-5],[x+7,y-5],[x+5,y-1.6],[x-4,y-1.6]]),'#c99a2e',{deep:1}); ink(E,E.M().ell(x+.4,y-3.4,1.4,1.4),'#a86cf0'); ink(E,E.M().box(x-.6,y-1.6,2.2,7),'#5a3a6a'); ink(E,E.M().ell(x+.4,y+6.4,1.7,1.7),'#c99a2e'); });
P('neck','leafbow','Leaf bow tie',[722,1],(E)=>{ for (const s of [-1,1]) { const m=E.M().poly([[31.5,29.4],[31.5+s*3,26],[31.5+s*8,26.4],[31.5+s*7,31.4],[31.5+s*3,32.4]]); ink(E,m,'#4fa85a',{deep:1}); line(E,m,31.5,29.4,31.5+s*7,28.4,'#2f6f3a'); } ink(E,E.M().ell(31.5,29.4,1.4,1.4),'#3f8a4a'); });
P('bag','moonwings','Moonlight wings',[792,4],[null,(E)=>{ wingPair(E,['#2f3f9a','#4a5fd0'],[[[3,32],[9,14],[22,0],[37,-4],[41,6],[33,8],[39,18],[32,20],[35,32],[27,30],[26,42],[18,36],[10,46],[4,40]],[[6,33],[12,20],[22,9],[32,4],[29,14],[31,23],[24,25],[22,33],[14,33],[8,39]]],[[],[]],m=>E.each(m,(x,y,k,fx,fy)=>((fx*7+fy*11)%61)===0?'#fff3b0':null)); sym(s=>ink(E,E.M().poly([[32+s*18,16],[32+s*23,18],[32+s*22,26],[32+s*16,28],[32+s*20,24],[32+s*20.6,20]]),'#ffe98a',{line:false})); }],{rare:1});
P('bag','ravenwings','Steel raven wings',[823,3],[null,(E)=>{ featherWing(E,i=>i%2?'#3f4a66':'#55617f'); sym(s=>ink(E,E.M().poly([[32+s*5,30],[32+s*16,19],[32+s*20,25],[32+s*9,36]]),'#8b97b8',{deep:1})); }]);
P('over','woolcoat','Wooly coat',[831,2],(()=>{ const f=(E,c,R)=>{ const w='#fbf6ea'; for (const p of [R.R,R.L]) { const pts=[]; for (let t=0;t<=1;t+=.16) { const q=t<.5?[lerp(p[0][0],p[1][0],t*2),lerp(p[0][1],p[1][1],t*2)]:[lerp(p[1][0],p[2][0],(t-.5)*1.8),lerp(p[1][1],p[2][1],(t-.5)*1.8)]; pts.push([q[0],q[1],3.3]); } fur(E,pts,w); } const b=[]; for (let y=30;y<52;y+=3.6) { const [l,r]=span(R,y); for (let x=l-1;x<r+2;x+=3.4) if (Math.abs(x-31.5)>2) b.push([x,y+((x*7)%2),2.9]); } fur(E,b,w); fur(E,[[25,28,2.8],[28.6,29.4,2.8],[34.6,29.4,2.8],[38,28,2.8]],w); }; f.sl='l'; return f; })());
P('hold','hammer','Giant hammer',[959,3],(E,c,x,y)=>{ ink(E,limb(E,[[x-3,y+18],[x+3,y-22]],[1.3,1.3]),'#8f5a6a',{round:1}); const m=E.M().poly([[x-9,y-38],[x+16,y-34],[x+14,y-20],[x-11,y-24]]); ink(E,m,'#8d93a8',{deep:1}); ink(E,E.M().poly([[x+13.6,y-35.6],[x+18.6,y-34.6],[x+16.6,y-18.4],[x+11.6,y-19.4]]),'#b9c0d2',{deep:1}); for (const [a,b] of [[-5,-34],[7,-32],[-6,-27],[6,-25]]) ink(E,E.M().ell(x+a,y+b,1,1),'#5a6078',{line:false}); });
P('hat','baker','Baker’s cap',[926,1],[11,(E)=>{ ink(E,E.M().ell(26,3,5.6,5.4).ell(32.4,.6,6.4,6).ell(38.6,3.4,5.4,5.2),'#fffaf0',{deep:1}); const b=E.M().rows(7,[8,8.4,8.6,8.6],hx); ink(E,b,'#f5ead6',{deep:1}); for (const x of [27,32,37]) line(E,null,x,3,x+.4,7,'#d9c8a8'); }]);
/* glowing auras: shown around the trainer, and the buddy can wear them too */
const AURAS = [['spark','Static sparks',[25,3],['...yy','..yy.','.yyyy','..yy.','.yy..','.y...'],{y:'#ffe23d'},'#ffe23d'],['emberglow','Ember glow',[6,4],['..o..','..oo.','.ooo.','ooyoo','oyyyo','.oyo.'],{o:'#f0541f',y:'#ffd84d'},'#ff7a2e'],['psychic','Psychic aura',[150,4],['..ppp..','.p...p.','p..w..p','p.www.p','p..w..p','.p...p.','..ppp..'],{p:'#a45cf0',w:'#f1d8ff'},'#9a4ff0'],['mewbubble','Floating pink bubbles',[151,3],['..bbb..','.b...b.','b.w...b','bw....b','b.....b','.b...b.','..bbb..'],{b:'#f58fc4',w:'#ffffff'},'#ffb3dc'],['auraflame','Blue aura flames',[448,3],['..b..','.bb..','.bbb.','bbwbb','bwwwb','.bbb.'],{b:'#3f7ff0',w:'#d0ecff'},'#4f9bff'],['tidebubble','Tide bubbles',[134,3],['..bbb..','.b...b.','b.w...b','b.....b','b.....b','.b...b.','..bbb..'],{b:'#3fb8e8',w:'#ffffff'},'#7fd8f7'],['violetember','Violet embers',[937,3],['..o..','..oo.','.ooo.','ooyoo','oyyyo','.oyo.'],{o:'#6a3fe0',y:'#cfa8ff'},'#7a4ff0'],['songnotes','Lullaby notes',[39,3],['..nnnn','..n..n','..n..n','..n..n','nnn.nn','nnn.nn'],{n:'#f0609f'},'']];
for (const [id,n,p,rows,pal,glow] of AURAS) { bi.fx.push({id, n, u:0, a:'', p, c:4, glow, d:fx(rows,pal)}); list.aura.push({id, n, u:0, a:'', p, glow}); }
list.aura.push({id:'twin', n:'Shapeshifter twin', u:0, a:'', p:[132,2], twin:1});
const FOR = {}; for (const k in list) for (const i of list[k]) if (i.p) (FOR[i.p[0]]||(FOR[i.p[0]]=[])).push([k,i]); FOR[143].push(['pose',{id:'nap',n:'Napping pose',p:[143,3]}]);

for (const k in list) if (k!=='aura') LISTSORT(list[k]); LISTSORT(bi.wear);
const sceneCache = {};
function scene(id) {
  if (id==='route' || !SCENES.some(s=>s.id===id)) return 'var(--scene)'; if (sceneCache[id]) return sceneCache[id];
  const c = document.createElement('canvas'); c.width=180; c.height=130; const x = c.getContext('2d'); let seed = 11; const R = () => (seed=(seed*16807)%2147483647)/2147483647;
  const B = (k,a,b,w,h) => { x.fillStyle=k; x.fillRect(Math.round(a),Math.round(b),Math.round(w),Math.round(h)); }, sky = (l,h=80) => l.forEach((k,i)=>B(k,0,i*h/l.length,180,h/l.length+1));
  const ell = (k,cx,cy,rx,ry) => { for (let y=-ry;y<=ry;y++) { const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y/ry)**2))); B(k,cx-w,cy+y,w*2,1); } };
  const hills = (k,y,a,f,p=0) => { for (let i=0;i<180;i++) { const h=a*Math.sin(i/f+p)+a*.5*Math.sin(i/(f*.37)+p); B(k,i,y-h,1,130); } }, ground = (a,b,y=82) => { B(a,0,y,180,130); for (let i=0;i<6;i++) B(b,0,y+4+i*8,180,3); }, specks = (l,n,y0,y1,s=1) => { for (let i=0;i<n;i++) B(l[i%l.length],R()*180,y0+R()*(y1-y0),s,s); };
  const cloud = (k,a,b,s=1) => { B(k,a,b,22*s,4*s); B(k,a+4*s,b-3*s,12*s,3*s); }, tri = (k,cx,top,base,hw) => { for (let y=top;y<base;y++) { const w=hw*(y-top)/(base-top); B(k,cx-w,y,w*2,1); } };
  const S = {
    arena(){ sky(['#241a38','#33234a','#46305e','#5d4274','#7a5a8c'],72); for (let i=0;i<150;i++) B(i%3?'#ffffff12':'#ffd9f022',R()*180,R()*66,2,2); for (const a of [22,90,158]) for (let y=0;y<66;y++) B('#ffffff0c',a-3-y*.35,y,6+y*.7,1); B('#b9a6c9',0,68,180,6); B('#d9cfe2',0,74,180,60); for (let i=0;i<7;i++) B('#e6deec',0,76+i*8,180,4); ell('#5f4880',90,112,88,15); ell('#f7f1fb',90,111,86,14); ell('#b79ad0',90,111,81,12); ell('#f7f1fb',90,111,58,9); ell('#eeb3cd',90,111,54,7); ell('#f9d3e2',90,110,30,4); },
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
    safari(){ sky(['#bfe8ff','#d3f0ff','#e8f8ff']); hills('#c9d98a',64,7,24); for (const [a,s] of [[22,1],[150,1.3],[96,.7]]) { B('#8a6238',a-2*s,60-10*s,4*s,34*s); ell('#7fae4a',a,56-10*s,20*s|0,7*s|0); ell('#94c25a',a-3,53-10*s,14*s|0,5*s|0); } ground('#d8cf7a','#ccc26a',84); for (let i=0;i<60;i++) { const a=R()*178,b=86+R()*40; B('#a89c48',a,b,1,4); B('#eee6a0',a+1,b+1,1,3); } },
    lab(){ B('#e7edf6',0,0,180,86); for (let i=0;i<9;i++) B('#d8e0ee',i*20,0,1,86); for (const a of [8,128]) { B('#8f9ab8',a,20,44,60); B('#c9d3e8',a+2,22,40,56); for (let y=0;y<4;y++) for (let q=0;q<7;q++) B(['#d8343f','#f4c03a','#3a9150','#3563c9','#7b4fc4','#ef7d2d'][R()*6|0],a+4+q*5.4,24+y*14,4,10); } B('#4c5168',64,16,52,36); B('#7fe0d0',67,19,46,30); for (let i=0;i<40;i++) B('#e8fffa',68+i*1.1,34+8*Math.sin(i/4),1,2); B('#b9c4da',58,62,64,6); for (const [a,k] of [[66,'#58c7f0'],[80,'#f58fbd'],[104,'#8bc34a']]) { B('#ffffffaa',a,52,6,10); B(k,a,56,6,6); } ground('#cfd8ea','#c2cce2',86); for (let i=0;i<10;i++) B('#b4bfd8',i*20,86,1,50); },
    gym(){ sky(['#3b2a3f','#573a4f','#7a4c55'],86); for (const a of [14,154]) { B('#c98a12',a-4,10,10,74); B('#f4c03a',a-4,10,3,74); ell('#ef6a2d',a+1,8,6,7); ell('#ffe98a',a+1,9,3,4); } for (const [a,k] of [[46,'#d8343f'],[78,'#3563c9'],[110,'#3a9150']]) { B(k,a,6,24,42); tri(k,a+12,0,1,1); for (let i=0;i<12;i++) B(k,a+i,48+i*.8,24-i*2,1); B('#ffe98a',a+9,20,6,6); B('#ffe98a',a+7,22,10,2); } ground('#a8743c','#9a6832',84); ell('#f5f6fa',90,112,84,14); ell('#c98f52',90,112,80,12); B('#f5f6fa',4,111,172,2); },
    hall(){ sky(['#2a1f4a','#43306e','#6b4a92'],90); for (let i=0;i<5;i++) { const a=8+i*38; B('#e9dcf5',a,8,10,78); B('#ffffff',a,8,3,78); B('#d0bce4',a-3,4,16,5); B('#d0bce4',a-3,82,16,5); } for (const a of [32,70,108,146]) { ell('#f4c03a',a,40,9,11); ell('#fff3b0',a,40,6,8); B('#b8801a',a-3,50,6,4); } ground('#8a2f4a','#7d2842',88); B('#f4c03a',0,88,180,2); B('#f4c03a',0,124,180,2); specks(['#ffe98a','#ffffff'],46,0,120); },
    rift(){ B('#1a1440',0,0,180,130); for (let i=0;i<70;i++) { const q=i/70; ell(['#2b1f6b','#3f2f96','#5b46c0','#7c6ae0','#a596f5','#d8d0ff'][Math.min(5,q*6|0)],90+Math.sin(i/6)*6,48,84*(1-q)+2|0,44*(1-q)+2|0); } for (let i=0;i<26;i++) { const t=i*.5, q=i*2.6; B('#8fe3ff',90+Math.cos(t)*q,48+Math.sin(t)*q*.55,2,2); } for (const [a,b] of [[24,20],[152,26],[40,72],[140,74]]) { ell('#f4e7c0',a,b,9,9); ell('#fffdf0',a,b,7,7); B('#4c3a78',a,b-5,1,6); B('#4c3a78',a,b,4,1); } B('#4a3a8a',0,94,180,40); for (let i=0;i<7;i++) B('#5a49a0',0,96+i*6,180,2); ell('#a596f5',90,112,74,11); ell('#d8d0ff',90,111,66,8); },
    candy(){ sky(['#ffc9e2','#ffd9ea','#ffe9f2','#fff6f0']); cloud('#fff',20,18,1.4); cloud('#fff',116,12,1.2); hills('#f7b0d0',70,7,20); for (const [a,k] of [[18,'#58c7f0'],[160,'#f285b8'],[52,'#8bc34a']]) { B('#ffffff',a-1,44,3,44); ell(k,a,38,12,12); for (let q=0;q<30;q++) B('#ffffff',a+Math.cos(q*.5)*q*.36,38+Math.sin(q*.5)*q*.36,2,2); } for (const a of [122,134]) for (let y=0;y<40;y++) B(y%8<4?'#d8343f':'#ffffff',a,48+y,4,1); ground('#b5ead0','#a5e0c3',84); for (let i=0;i<26;i++) B(['#f285b8','#f4c03a','#58c7f0','#ffffff'][i%4],R()*176,88+R()*38,3,2); },
    lights(){ sky(['#141a40','#1f2858','#323a78','#51508f'],88); specks(['#fff'],40,0,50); for (const [cx,cy,k] of [[38,24,'#f58fbd'],[92,16,'#ffe98a'],[146,28,'#8fe3ff']]) for (let i=0;i<16;i++) for (const q of [5,9,12]) B(k,cx+Math.cos(i*.393)*q,cy+Math.sin(i*.393)*q,1,1); for (let j=0;j<2;j++) for (let i=0;i<180;i+=1) { const y=50+j*12+6*Math.sin(i/28.6*3.14); B('#2b2d40',i,y,1,1); if (i%16===j*8) { ell(['#ef6a2d','#f4c03a','#d8343f'][(i/16|0)%3],i,y+5,4,5); B('#fff3b0',i-1,y+3,2,4); } } for (const [a,k] of [[6,'#d8343f'],[128,'#3563c9']]) { B('#5a3a2a',a,66,46,20); for (let i=0;i<6;i++) B(i%2?'#f5f6fa':k,a-2+i*8.4,60,8,8); B('#ffe98a',a+4,70,38,10); } ground('#4a4460','#423c58',86); },
    aurora(){ sky(['#0e1638','#142150','#1c3168','#274a80']); specks(['#fff'],60,0,60); ['#35d0a8','#3fb6d8','#8f7df0','#e07be0'].forEach((k,j)=>{ for (let i=0;i<180;i++) { const t=14+j*7+7*Math.sin(i/17+j*.7); for (let y=0;y<16;y+=2) { x.globalAlpha=.55*(1-y/16); B(k,i,t+y,1,2); } } }); x.globalAlpha=1; tri('#5a78a8',40,34,88,52); tri('#eaf4ff',40,34,52,17); tri('#4a6696',136,26,88,62); tri('#eaf4ff',136,26,48,22); ground('#dcebfa','#c6dcf2',84); }
  };
  S[id](); return sceneCache[id] = `url(${c.toDataURL()})`;
}

return {POSES, FOR, bi, bfind, bdraw, SCENES, scene, Engine, draw, list, find, SKIN, HAIRC, EYEC, CLOTH, FACES, BASE, START, CROP, mix};
})();
