/* Two-ink risograph. Every picture is drawn once as shapes, split into a coral plate and a blue plate,
   and printed (multiplied, the blue plate a little out of place) into an image at the start.
   Fill classes: c coral, b blue, o both inks, p paper, c2 c4 coral dots, b2 b4 blue dots, m coral with blue dots, d blue with coral dots
   Line classes: L blue line, lc coral line, lb blue line, lp paper line, lo line in both inks, H paper edge around a loose thing */
const INK={c:'#ff6f61',b:'#2f55b0',p:'#f6ecd6'},COL={c:'#ff6f61',b:'#2d4f94',o:'#2d2240',p:'#f6ecd6'};
const OFF=[4,-3]; /* how far the blue plate sits out of place */
const LW=9;
function dotsDef(id,ink,bg,r,a,k){return `<pattern id="${id}" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="scale(${1/k}) rotate(${a})"><rect width="13" height="13" fill="${bg}"/><circle cx="6.5" cy="6.5" r="${r}" fill="${ink}"/></pattern>`}
function plate(which,ink,k){const C=which==='c',W=C?INK.p:'#fff',I=ink;
 const sol=C?['c','o','m']:['b','o','d'],emp=C?['b','p','b2','b4']:['c','p','c2','c4'];
 const css='path,circle,ellipse,rect{stroke-linecap:round;stroke-linejoin:round}.w path{stroke-linecap:square;stroke-linejoin:miter;stroke-miterlimit:1.7}.n{fill:none!important}'+sol.map(x=>`.${x}{fill:${I}}`).join('')+emp.map(x=>`.${x}{fill:${W}}`).join('')
  +(C?'.c2{fill:url(#t2)}.c4{fill:url(#t4)}.d{fill:url(#t2)}':'.b2{fill:url(#t2)}.b4{fill:url(#t4)}.m{fill:url(#t3)}')
  +`.L{stroke-width:${LW};stroke:${C?'none':I}}.lb{stroke:${C?W:I}}.lc{stroke:${C?I:W}}.xb{stroke:${C?'none':I}}.lp{stroke:${W}}.lo{stroke:${I}}.H{stroke:${W};stroke-width:24;fill:${W}}`;
 const a=C?15:45;return `<defs>${dotsDef('t2',I,W,2.7,a,k)}${dotsDef('t3',I,W,3.1,a,k)}${dotsDef('t4',I,W,4.7,a,k)}</defs><style>${css}</style>`}
let speck=null;
function speckle(){if(speck)return speck;const c=document.createElement('canvas');c.width=c.height=420;const g=c.getContext('2d');let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;g.fillStyle=INK.p;
 for(let i=0;i<1500;i++){g.globalAlpha=.25+.5*r();const z=.7+1.3*r()*r()*1.6;g.fillRect(r()*420,r()*420,z,z)}return speck=c}
function load(svg){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('picture'));i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)})}
/* a = [width,height,origin x,origin y,drawing] ; k = scale ; pink = the blue ink has run out */
function bake(a,k,pink){k=k||1;const w=Math.ceil(a[0]*k),h=Math.ceil(a[1]*k);
 const mk=p=>load(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${-a[2]} ${-a[3]} ${a[0]} ${a[1]}">${plate(p,p==='c'?INK.c:pink?INK.c:INK.b,k)}${a[4]}</svg>`);
 return Promise.all([mk('c'),mk('b')]).then(q=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),B=()=>a[0]>=1900?g.drawImage(q[1],0,OFF[1],w+OFF[0],h-OFF[1]):g.drawImage(q[1],OFF[0]*Math.min(1,k),OFF[1]*Math.min(1,k));
  /* paper wherever the blue plate reaches, then coral, then blue on top */
  B();g.globalCompositeOperation='source-in';g.fillStyle=INK.p;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';g.drawImage(q[0],0,0);g.globalCompositeOperation='multiply';B();
  g.globalCompositeOperation='source-atop';g.fillStyle=g.createPattern(speckle(),'repeat');g.fillRect(0,0,w,h);c.ox=a[2]*k;c.oy=a[3]*k;return c})}
const NF='style="fill:none"',sw=n=>`style="fill:none;stroke-width:${n}"`;
const P=(d,c,x)=>`<path class="${c}" d="${d}" ${x||''}/>`,O=(x,y,r,c,ry,x2)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${ry===undefined?r:ry}" class="${c}" ${x2||''}/>`,G=(t,s)=>`<g transform="${t}">${s}</g>`;
const R=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${c}"/>`;
/* a growing field of dots: f(x,y) gives 0..1 */
function field(x0,y0,x1,y1,cls,f,pitch,ang){pitch=pitch||15;ang=ang||.5;let d='';const c=Math.cos(ang),s=Math.sin(ang),mx=(x0+x1)/2,my=(y0+y1)/2,q=Math.hypot(x1-x0,y1-y0)/2;
 for(let u=-q;u<q;u+=pitch)for(let v=-q;v<q;v+=pitch){const x=mx+u*c-v*s,y=my+u*s+v*c;if(x<x0||x>x1||y<y0||y>y1)continue;const k=f(x,y);if(k<=.03)continue;const r=(Math.sqrt(Math.min(1,k))*pitch*.62).toFixed(1);d+=`M${(x-r).toFixed(0)} ${y.toFixed(0)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`}
 return `<path class="${cls}" d="${d}"/>`}
/* ===== letters: thick square-ended lines ===== */
const ABC={A:[4.6,'M0 6L2.3 0L4.6 6M1 4.4H3.6'],B:[3.7,'M0 0V6H2.1C4.3 6 4.3 3 2.1 3H0M2 3C3.9 3 3.9 0 1.9 0H0'],C:[3.7,'M3.7 1.1C3-.5 0-.5 0 3S3 6.5 3.7 4.9'],D:[3.8,'M0 0V6H1.2C4.7 6 4.7 0 1.2 0Z'],E:[3.1,'M3.1 0H0V6H3.1M0 3H2.6'],F:[3.1,'M3.1 0H0V6M0 3H2.6'],G:[3.9,'M3.7 1.1C3-.5 0-.5 0 3S3.9 6.7 3.9 3.4H2.5'],H:[3.7,'M0 0V6M3.7 0V6M0 3H3.7'],I:[0,'M0 0V6'],J:[2.9,'M2.9 0V4.2C2.9 6.6 0 6.6 0 4.6'],K:[3.7,'M0 0V6M3.4 0L.4 3.2M1.4 2.4L3.7 6'],L:[3,'M0 0V6H3'],M:[5.6,'M0 6V0L2.8 3.8L5.6 0V6'],N:[4.3,'M0 6V0L4.3 6V0'],O:[4,'M2 0C-.7 0-.7 6 2 6S4.7 0 2 0Z'],P:[3.6,'M0 6V0H2C4.2 0 4.2 3.4 2 3.4H0'],Q:[4,'M2 0C-.7 0-.7 6 2 6S4.7 0 2 0ZM2.7 4.6L4 6.1'],R:[3.7,'M0 6V0H2C4.2 0 4.2 3.4 2 3.4H0M1.9 3.4L3.6 6'],S:[3.7,'M3.5 .9C2.8-.3 .1-.3 .1 1.5C.1 3.4 3.7 2.6 3.7 4.5C3.7 6.3.9 6.3 0 5.1'],T:[3.9,'M0 0H3.9M1.95 0V6'],U:[3.8,'M0 0V3.8C0 6.7 3.8 6.7 3.8 3.8V0'],V:[4,'M0 0L2 6L4 0'],W:[7,'M0 0L1.7 6L3.5 .6L5.3 6L7 0'],X:[3.7,'M0 0L3.7 6M3.7 0L0 6'],Y:[4,'M0 0L2 3.2L4 0M2 3.2V6'],Z:[3.6,'M0 0H3.6L0 6H3.6'],
 0:[3.6,'M1.8 0C-.6 0-.6 6 1.8 6S4.2 0 1.8 0Z'],1:[1.4,'M0 .9L1.4 0V6'],2:[3.5,'M.1 1.3C.4-.5 3.5-.5 3.5 1.6C3.5 3.2 1.4 4 0 6H3.5'],3:[3.4,'M.1 .7C1.4-.6 3.3 0 3.2 1.5C3.1 2.8 1.8 2.9 1.5 2.9C2.2 2.9 3.4 3.1 3.4 4.5C3.4 6.4 1 6.4 0 5.2'],4:[3.7,'M2.7 6V0L0 4.2H3.7'],5:[3.4,'M3.1 0H.4L.2 2.8C1.8 1.9 3.4 2.6 3.4 4.2C3.4 6.3 1 6.4 0 5.2'],6:[3.5,'M2.9 .1C1 .2 0 2 0 4C0 6.6 3.5 6.6 3.5 4.2C3.5 2 .6 2 0 3.8'],7:[3.5,'M0 0H3.5L1.3 6'],8:[3.6,'M1.8 2.8C-.3 2.8-.1 0 1.8 0S3.9 2.8 1.8 2.8C-.7 2.8-.6 6 1.8 6S4.3 2.8 1.8 2.8Z'],9:[3.5,'M.6 5.9C2.6 5.8 3.5 4 3.5 2C3.5-.6 0-.6 0 1.8C0 4 3 4 3.5 2.2'],
 '!':[0,'M0 0V3.4M0 5.7V6'],'?':[3.2,'M0 1.1C.4-.5 3.2-.4 3.2 1.5C3.2 2.7 1.6 2.6 1.6 3.6M1.6 5.7V6'],':':[0,'M0 1.6V1.9M0 4.9V5.2'],'.':[0,'M0 5.7V6'],"'":[0,'M0 0V.9'],' ':[1.4,'']};
function wordW(t,u,gap){let w=0;for(const ch of t)w+=ABC[ch][0]+gap;return (w-gap)*u}
/* style: slab = printed on a cut-out piece of paper; print = both inks, out of place; plate = paper letters on blue; else a line class */
function word(t,x,y,u,style,T,gap){T=T||1.7;gap=gap||T+.62;let q=0,ds='';for(const ch of t){ds+=`<path transform="translate(${(x+q*u).toFixed(1)} ${y.toFixed(1)}) scale(${u})" style="fill:none" d="${ABC[ch][1]}"/>`;q+=ABC[ch][0]+gap}
 const w=(c,dx,dy)=>`<g class="w ${c}" style="stroke-width:${T}" transform="translate(${dx||0} ${dy||0})">${ds}</g>`,W=wordW(t,u,gap),m=u*2.1;
 const both=w('lc',-u*.42,u*.42)+w('xb',u*.1,-u*.1);
 if(style==='print')return both;
 if(style==='slab')return R(x-m,y-m,W+2*m,6*u+2*m,0,'p')+both;
 if(style==='plate')return R(x-m,y-m,W+2*m,6*u+2*m,0,'b')+w('lp');
 return w(style)}
function wordArt(t,u,style,T,gap){T=T||1.7;gap=gap||T+.62;const w=wordW(t,u,gap),m=u*2.6;return[w+m*2,6*u+m*2,w/2+m,3*u+m,word(t,-w/2,-3*u,u,style,T,gap)]}
/* ===== socks ===== */
const SOCK='M-52-62L-52 20C-52 62-44 88-8 88H42C78 88 82 42 50 36C30 32 20 22 20 2V-62Z',CUFF='M-50-92H18Q26-92 26-84V-66Q26-58 18-58H-50Q-58-58-58-66V-84Q-58-92-50-92Z';
const bars=(y0,step,h,c)=>{let s='';for(let y=y0;y<95;y+=step)s+=R(-70,y,160,h,0,c);return s};
const grid=(st,f)=>{let s='';for(let i=-5;i<9;i++)for(let j=-5;j<8;j++)s+=f(i*st+(j%2?st/2:0),j*st*.86);return s};
const PAT={
 stripe:bars(-46,44,23,'c'),thin:bars(-50,20,8,'b'),vert:[-44,-16,12,40,68].map(x=>R(x-6,-70,13,170,0,'c')).join(''),
 dots:[[-30,-36],[8,-14],[-28,12],[6,44],[-28,64],[48,62]].map(p=>O(p[0],p[1],14,'b')).join(''),mini:grid(21,(x,y)=>O(x,y,4.6,'b')),night:R(-70,-70,160,170,0,'b')+[[-32,-40],[4,-20],[-30,10],[8,24],[-24,58],[20,66],[54,58]].map(p=>O(p[0],p[1],9,'p')).join(''),
 check:(()=>{let s='';for(let i=0;i<6;i++)for(let j=0;j<7;j++)if((i+j)%2)s+=R(-52+i*24,-58+j*24,24,24,0,'b');return s})(),grid:[-34,-6,22,50].map(x=>R(x-3.5,-70,7,170,0,'c')).join('')+[-34,-4,26,56].map(y=>R(-70,y,160,7,0,'c')).join(''),
 argyle:[[-16,-30],[-16,30],[40,62],[-52,0],[-52,60],[20,0],[8,88]].map((p,i)=>P(`M${p[0]} ${p[1]-28}L${p[0]+17} ${p[1]}L${p[0]} ${p[1]+28}L${p[0]-17} ${p[1]}Z`,i<3?'c':'b')).join(''),
 heart:P('M-16 18C-62-16-38-46-16-22C6-46 30-16-16 18Z','c')+P('M26 78C6 62 16 48 26 58C36 48 48 62 26 78Z','c'),moon:R(-70,-70,160,170,0,'b')+P('M-14-42A30 30 0 1 0 8 6A25 25 0 0 1-14-42Z','p'),
 fish:P('M-44-8C-30-34 0-34 8-8C0 18-30 18-44-8Z','b')+P('M2-8L18-26V10Z','b')+O(-30,-12,4.5,'p')+P('M-30 60C-18 42 10 42 20 60C10 78-18 78-30 60Z','b')+P('M14 60L34 46V74Z','b')+O(-18,57,4,'p'),
 zig:[-34,2,38,74].map(y=>P(`M-70 ${y}L-52 ${y-16}L-34 ${y}L-16 ${y-16}L2 ${y}L20 ${y-16}L38 ${y}L56 ${y-16}L74 ${y}L92 ${y-16}`,'lb',sw(11))).join(''),
 cross:[[-30,-34],[4,-34],[-30,4],[4,4],[-24,42],[10,48],[48,62]].map(p=>P(`M${p[0]-9} ${p[1]-9}l18 18m0-18l-18 18`,'lc',sw(9))).join(''),
 dip:P('M-70 14L-20 26L40-2L100 10V100H-70Z','b')};
const CUFFC={stripe:'c',thin:'b',vert:'c',dots:'p',mini:'b2',night:'p',check:'p',grid:'c',argyle:'c2',heart:'c4',moon:'b2',fish:'c',zig:'b4',cross:'c2',dip:'p'};
let cid=0;
function sock(n,halo){const id='k'+(++cid);return `<clipPath id="${id}"><path d="${SOCK}"/></clipPath>`+(halo?P(SOCK,'H')+P(CUFF,'H'):'')+P(SOCK,'p')+`<g clip-path="url(#${id})">${PAT[n]}</g>`+P(SOCK,'L',NF)+P(CUFF,CUFFC[n]+' L')}
const RED=P(SOCK,'H')+P(CUFF,'H')+P('M-30 96c-16 26 18 26 0 0M16 98c-18 30 20 30 0 0M52 94c-14 22 16 22 0 0','c L')+P(SOCK,'c L')+P(CUFF,'c L')+P('M-42-16L-22-6M12-16L-8-6M-30 26H2','L',sw(11));
const PHONE=R(-50,-88,100,176,20,'H')+R(-50,-88,100,176,20,'b L')+R(-38,-66,76,122,6,'p')+O(0,72,8,'p')+P('M-20-26v10M20-26v10M-16 18H16','L',NF);
const BRA=['H',''].map(h=>P('M-96-66C-90-20-84-10-70 0M-24-8C-30-40-40-60-44-72M96-66C90-20 84-10 70 0M24-8C30-40 40-60 44-72',h?'lp':'L',sw(h?34:LW))+P('M-100 6C-90-20-30-26-4 10H4C30-26 90-20 100 6C104 60 70 78 44 74C16 72 6 50 0 34C-6 50-16 72-44 74C-70 78-104 60-100 6Z',h||'c4 L')).join('')+P('M-84 44Q-50 66-16 36M84 44Q50 66 16 36','L',NF)+O(0,14,7,'b');
/* ===== the thief: one tall loaf, eyes too close together, mouth too far away ===== (0,0) is between the eyes */
const EARB=P('M-34 24C-40-60-34-150 4-156C44-160 46-60 34 24Z','c L')+P('M-8 0C-12-50-6-104 6-108C20-108 20-50 14 0Z','m'); /* bare ear, base at 0,0 */
const EARS=(()=>{const d='M-38 14C-42-60-44-140-58-176C-72-204-108-206-122-224C-138-252-108-278-72-274C-6-268 30-214 34-140L38 14Z';return `<clipPath id="ear"><path d="${d}"/></clipPath>`+P(d,'p')+`<g clip-path="url(#ear)">${[-20,-66,-112,-158,-204,-250].map((y,i)=>P(`M-160 ${y-(i>2?-20:0)}L60 ${y-(i>2?30:0)}v22L-160 ${y+22-(i>2?-20:0)}Z`,'c')).join('')}</g>`+P(d,'L',NF)+R(-50,-10,100,34,10,'p L')})(); /* the ear that wears a sock */
const half=(x,y,r,lid)=>{const h=Math.sqrt(r*r-lid*lid);return P(`M${x-h} ${y+lid}A${r} ${r} 0 ${lid<0?1:0} 0 ${x+h} ${y+lid}Z`,'p')};
const EX=37,eyesOf={open:half(-EX,-10,33,-6)+half(EX,-10,33,-6),wide:O(-EX-3,-10,36,'p')+O(EX+3,-10,36,'p'),happy:P(`M${-EX-26}-4H${-EX+26}M${EX-26}-4H${EX+26}`,'lp',sw(11)),stun:P(`M${-EX-20}-26l36 34m0-34l-36 34`,'lp',sw(11))+O(EX+3,-10,34,'p'),grump:half(-EX,-14,33,10)+half(EX,-14,33,10)};
const mouthOf={smirk:P('M-14 88H44','L',sw(11))+P('M20 92V110H36V92Z','p L','style="stroke-width:6"'),o:O(12,92,13,'o',15),grin:P('M-26 86H36Q50 86 54 72','L',sw(11))+P('M8 90V108H24V90Z','p L','style="stroke-width:6"'),wavy:P('M-24 90q10-14 20 0t20 0t20 0','L',sw(10)),flat:P('M-24 92H46','L',sw(11))};
const LOAF='M-126 344C-134 180-130 60-128-20C-126-108-74-140 0-140S126-108 128-20C130 60 134 180 126 344Z';
const face=(eye,mouth)=>P('M120-34L196-66L180-26L212 6L122 16Z','b L')+P(LOAF,'c L')+P('M-128-52H128V34H-128Z','b')+eyesOf[eye]+mouthOf[mouth]+P('M-60 344V214C-60 160 60 160 60 214V344Z','p');
const EARAT=[[-66,-112],[62,-112]];
const thief=(eye,mouth,a,b)=>G(`translate(${EARAT[0]}) rotate(${a||0})`,EARS)+G(`translate(${EARAT[1]}) rotate(${b||0})`,EARB)+face(eye,mouth);
const pupils=(x,y,r)=>O(-EX+x,y,r,'o')+O(EX+x,y,r,'o');
/* hands, wrist at 0,0, fingers to the left: far too big for him */
const HAND={open:P('M20-24C-10-34-22-40-32-66C-42-88-72-78-64-54C-60-36-54-28-48-24C-76-32-112-36-114-16C-114 4-82 4-62 4C-88 12-112 26-100 44C-88 58-62 40-46 32C-32 44-6 38 20 24Z','p L'),
 shut:P('M20-24C-10-40-44-50-66-40C-92-28-96 16-74 34C-52 50-10 38 20 24Z','p L')+P('M-86-14H-52M-88 8H-54','L',NF),
 puppet:P('M22-30C-20-64-94-70-122-42C-134-24-122-10-100-6L-60 0L-102 8C-124 14-128 34-108 46C-80 60-20 52 22 30Z','p L')+P('M-4-50C-8-10-8 10-4 48M-34-60C-38-30-36-14-34-6M-34 8V52','lc',sw(14))+P('M-100-6L-60 0L-102 8','L',NF)+O(-76,-58,17,'p L')+O(-44,-66,17,'p L')+O(-80,-54,6,'o')+O(-48,-62,6,'o')+R(8,-40,32,80,10,'b L')};
/* ===== the owner, middle of the face at 0,0 ===== */
const GLASS=P('M-14-36Q0-46 14-36','L',sw(15))+O(-84,-28,72,'p L')+O(84,-28,72,'p L');
const TACHE=P('M0 104C-36 82-112 88-152 142C-104 160-40 158 0 128C40 158 104 160 152 142C112 88 36 82 0 104Z','o');
const HEADO=P('M-196 20c-44-14-44 74 6 70M196 20c44-14 44 74-6 70','c2 L')+P('M-198 40C-214-150-124-226 0-226S214-150 198 40C194 176 110 244 0 244S-194 176-198 40Z','c2 L')+P('M-34-222L-44-282M0-226V-290M34-222L48-278','L',NF)+P('M-196-40C-206-90-190-130-164-154C-160-110-166-70-196-40ZM196-40C206-90 190-130 164-154C160-110 166-70 196-40Z','b L');
const NOSE=O(0,66,62,'c4 L',40)+O(-22,74,9,'o',7)+O(22,74,9,'o',7);
const owner=k=>HEADO+(k==='look'?P('M-150-126H-30M150-126H30','lo',sw(24)):k==='shock'?P('M-150-160H-40M150-160H40','lo',sw(24)):P('M-150-134H-34M150-110H30','lo',sw(24)))+GLASS+NOSE+TACHE+(k==='shock'?O(0,194,28,'o',34):k==='sad'?P('M-34 192H34','L',NF):P('M-26 184H26','L',NF));
/* ===== places ===== */
const D={x:890,y:560,R:480,port:236},HATCH={x:1610,y:900};
const wave=(()=>{let d='M-560 0';for(let x=-560;x<560;x+=80)d+='q20-9 40 0t40 0';return d})();
const foam=(x,y,r)=>O(x,y,r,'p L')+P(`M${x-r*.5} ${y-r*.2}q${r*.1} ${-r*.35} ${r*.45} ${-r*.35}`,'L',sw(5));
const room=P('M-250-250H250V250H-250Z','c2')+P('M-250 130H250V250H-250Z','p')+P('M-250 130H250','L',NF)+R(-200,-190,150,170,0,'p L')+P('M-125-190V-20M-200-106H-50','L',NF)+P('M40-60H230','L',NF)+P('M70-66V-140H100V-160H130V-140H150V-66Z','p L')+O(110,-102,18,'c')+P('M172-66V-120H214V-66Z','c L')+P('M120 130V60H200V130Z','c L')+P('M160 60V-4M160 60L122 14M160 60L200 12','L',NF);
const shade=(x,y)=>{const r=Math.hypot(x-D.x,y-D.y)/D.R;return r>.985||r<.5?0:Math.pow((r-.5)*2,1.5)*.5};
const PLAYBG=R(-20,-20,1960,1120,0,'b')+field(0,0,1920,1080,'o',(x,y)=>Math.max(0,(y-420)/1100)+(Math.hypot(x-D.x,y-D.y)<560?.12:0),17)
 +O(D.x,D.y,D.R+44,'p L')+O(D.x,D.y,D.R+4,'p L')+field(D.x-D.R,D.y-D.R,D.x+D.R,D.y+D.R,'b',shade,15)
 +O(HATCH.x,HATCH.y-30,196,'o',150)+O(HATCH.x,HATCH.y-30,196,'lp',150,sw(16));
const PORTRING=(()=>{const r=D.port;return `<path class="b" fill-rule="evenodd" d="M${-r-34} 0a${r+34} ${r+34} 0 1 0 ${2*r+68} 0a${r+34} ${r+34} 0 1 0 ${-2*r-68} 0ZM${-r} 0a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z"/>`+O(0,0,r+17,'lp',r+17,sw(7))})();
const SPINART=(()=>{let s='';for(let i=0;i<36;i++){const a=i*10,k=i%12;if(k===0||k===11||k===1)continue;for(const r of[330,440]){const q=(a+(r===440?0:5))*Math.PI/180;s+=O(-Math.sin(q)*r,Math.cos(q)*r,8,'b')}}
 for(let i=0;i<3;i++)s+=G(`rotate(${i*120}) translate(0 ${D.R})`,P('M-62-2C-44-8-40-78-22-86Q0-94 22-86C40-78 44-8 62-2Q0 2-62-2Z','m L')+P('M-14-64V-24M14-64V-24','L',sw(6)));return s})();
const PEG=R(-11,-34,22,60,3,'p L')+P('M0-32V-6','L',sw(5));
const EYE0=P('M-56 0H56','lp',sw(13))+P('M-36 8v20M-12 8v24M12 8v24M36 8v20','lp',sw(9)),EYE1=P('M-60 0Q0-66 60 0Q0 66-60 0Z','p L')+O(0,0,25,'c L')+O(0,0,10,'o');
const OKKEY=O(0,0,58,'p L')+word('OK',-28,-16,5.4,'lb',1.9,2.4),LR=P('M-150 0L-100-32V32Z','p L')+P('M150 0L100-32V32Z','p L');
function machine(open){/* outside of the washing machine, 700 wide, door middle at 0,0 */
 return R(-350,-440,700,800,24,'p L')+P('M-350-290H350','L',NF)+R(-310,-410,190,86,0,'b2 L')+O(190,-366,40,'c L')+P('M190-366V-392','L',NF)+O(84,-366,15,'b')+O(36,-366,15,'c')+field(200,-280,345,350,'b',(x,y)=>(x-190)/600,13)+P('M-300 320H-120','L',NF)
 +O(0,0,262,'p L')+O(0,0,206,open?'o L':'b L')+(open?'':P('M-160-60A170 170 0 0 1-60-160','lp',sw(14)))}
/* big sock cloth for the home */
const HAMMOCK=(()=>{const d='M-330-70C-240 70 210 100 330-64C346-30 340-6 326 14C230 150-190 150-318 26C-352 60-420 40-416-10C-412-60-366-84-330-70Z';return P('M-396-24L-480-190M330-50L452-190','lp',sw(12))+P(d,'H')+`<clipPath id="ham"><path d="${d}"/></clipPath>`+P(d,'p')+`<g clip-path="url(#ham)">${[-360,-270,-180,-90,0,90,180].map(x=>R(x,-100,44,260,0,'c')).join('')}${R(270,-100,90,260,0,'b')}${R(-430,-100,60,260,0,'b')}</g>`+P(d,'L',NF)})();
const HOME=R(-20,-20,1960,1120,0,'b')+field(0,0,1920,900,'o',(x,y)=>.1+Math.max(0,(700-y)/1700)+Math.max(0,(x-1300)/2200),18)
 +R(-20,880,1960,260,0,'m')+P('M-20 880H1960','lp',sw(10))
 +[190,1130].map(x=>R(x-34,-30,68,914,0,'c L')+R(x-48,150,96,44,4,'p L')+R(x-48,760,96,44,4,'p L')).join('')
 +O(2120,470,430,'p L',560)+O(2120,470,360,'b2 L',470)+[[1716,330],[1700,470],[1716,610]].map(p=>O(p[0],p[1],14,'b')).join('')
 +O(1420,380,150,'p L')+O(1420,380,116,'c4 L')+P('M1420 264V496M1304 380H1536','L',NF)
 +P('M660-20V140','lp',sw(9))+R(640,120,40,40,4,'b L')+O(660,200,46,'p L')+P('M645 205l15-18l15 18','lc',sw(7))
 +R(1390,770,150,112,0,'c2 L')+R(1370,744,190,34,6,'p L');
const SHADE=(()=>{const d='M-46-70H46L112 50Q0 86-112 50Z';return `<clipPath id="shd"><path d="${d}"/></clipPath>`+P(d,'p')+`<g clip-path="url(#shd)">${[-120,-72,-24,24,72].map(x=>R(x,-80,24,180,0,'c')).join('')}</g>`+P(d,'L',NF)})();
const ROD=P('M-250 0H250','lp',sw(16))+O(-256,0,17,'c L')+O(256,0,17,'c L');
/* company: a big sock doll that has his face, more or less */
const DOLL=(()=>{const d='M-110 0C-120-150-130-250-96-330C-70-400 60-404 92-330C130-246 122-130 112 0Z';return P('M-70-370L-104-450L-26-396ZM66-372L104-440L30-396Z','c L')+P(d,'p')+`<clipPath id="dol"><path d="${d}"/></clipPath><g clip-path="url(#dol)">${[-50,-110,-170].map(y=>R(-140,y,280,28,0,'c')).join('')}</g>`+P(d,'L',NF)+O(-34,-292,25,'b L')+O(34,-286,25,'p L')+[-42,-26].map(x=>O(x,-292,4.5,'p')).join('')+[26,42].map(x=>O(x,-286,4.5,'b')).join('')+P('M-30-224H40','L',sw(11))})();
const CLOUD=(x,y,w)=>R(x-w,y,2*w,64,32,'p L')+R(x-w*.5,y-52,w*1.1,64,32,'p L');
const YARD=R(-20,-20,1960,1120,0,'c2')+CLOUD(640,620,120)+CLOUD(1330,560,150)+P('M-20 820C300 720 620 780 900 830C1200 770 1600 730 1960 830V1120H-20Z','b L')+field(0,840,1920,1080,'o',(x,y)=>(y-760)/600,17)+R(76,190,40,700,0,'c L')+R(1804,190,40,700,0,'c L');
/* after the hot wash and the dryer: twice as fluffy */
const FLUFF=(()=>{let d='';const N=15;for(let i=0;i<=N;i++){const a=i/N*Math.PI*2-Math.PI/2,x=Math.cos(a)*205,y=165+Math.sin(a)*176;d+=i?`A46 46 0 0 1 ${x.toFixed(0)} ${y.toFixed(0)}`:`M${x.toFixed(0)} ${y.toFixed(0)}`}return P(d+'Z','c L')})();
const FFACE=P('M-150-52H150V34H-150Z','b')+eyesOf.grump+mouthOf.flat;
/* the poster: one big hole, one long thief */
const SPLASH=R(-20,-20,1960,1120,0,'p')+R(1010,-20,960,1120,0,'b')+field(1010,0,1920,1080,'o',(x,y)=>Math.max(0,(y-300)/1300),19)+O(1400,620,470,'p L')+O(1400,620,386,'o L')+O(1400,620,428,'lb',428,sw(7));
const SOFA=R(-20,-20,1960,1120,0,'c2')+R(-20,860,1960,260,0,'b4')+P('M-20 860H1960','L',NF)+R(110,330,580,560,60,'c L')+R(60,560,120,330,50,'c L')+R(620,560,120,330,50,'c L')+G('translate(1570 610) scale(.7)',machine(true));
/* he sits on the floor with both feet towards us */
const SITTER=P('M-300 380C-330 150-230 60 0 60S330 150 300 380Z','b L')+P('M-60 74L0 150L60 74','p L')+O(0,200,9,'p')+O(0,260,9,'p')
 +G('translate(0 -150) scale(.92)',owner('sad'))+P('M-270 470C-280 380-180 330-60 350V480H-270ZM270 470C280 380 180 330 60 350V480H270Z','c L');
const CARD=R(-270,-330,540,660,0,'p L');
const NO=P('M-70-70L70 70M70-70L-70 70','lp',sw(56))+P('M-70-70L70 70M70-70L-70 70','lc',sw(30)),YES=P('M-70 6L-20 56L76-56','lp',sw(56))+P('M-70 6L-20 56L76-56','lb',sw(30));
const HEART=P('M0 40C-74-10-44-62 0-26C44-62 74-10 0 40Z','c L'),TEAR=P('M0-18C-14 2-14 18 0 18S14 2 0-18Z','b2 L');
/* name: [width,height,origin x,origin y,drawing] */
const TH=(e,m)=>[430,500,190,150,face(e,m)];
const ART={
 play:[1920,1080,0,0,PLAYBG],room:[500,500,250,250,room],ring:[560,560,280,280,PORTRING],spin:[984,984,492,492,SPINART],
 legs:[320,520,160,260,P('M-96-260H100V130H24V-60H-20V130H-96Z','b L')+P('M-110 176C-150 176-150 122-96 122H-18V176ZM14 176C-26 176-26 122 28 122H106V176Z','c L')],
 oface:[520,560,260,300,owner('look')],oshock:[520,560,260,300,owner('shock')],opup:[220,60,110,58,O(-84,-28,17,'o')+O(84,-28,17,'o')],palms:[560,260,280,130,[-1,1].map(s=>G(`scale(${s} 1)`,P('M190 100C160 60 158 20 170-4L150-60C146-84 172-88 180-66L190-34L188-86C190-108 214-108 218-84L222-34L236-76C244-94 266-86 260-64L250 10C252 50 244 80 236 100Z','c2 L'))).join('')],
 thIdle:TH('open','smirk'),thWide:TH('wide','o'),thHappy:TH('happy','grin'),thStun:TH('stun','wavy'),thGrump:TH('grump','flat'),
 pup:[130,50,65,25,pupils(0,0,12)],pupS:[130,50,65,25,pupils(0,0,7)],earS:[210,330,140,286,EARS],earB:[110,210,52,172,EARB],
 hOpen:[160,150,126,86,HAND.open],hShut:[130,110,104,58,HAND.shut],hPup:[190,150,138,90,HAND.puppet],
 eye0:[150,110,75,40,EYE0],eye1:[150,100,75,50,EYE1],peg:[40,80,20,42,PEG],secret:[170,220,72,106,P(SOCK,'o')+P(CUFF,'o')+P(SOCK,'lp',sw(8))+P(CUFF,'lp',sw(8))+word('?',-34,-34,9,'lp',1.8)],
 ok:[140,140,70,70,OKKEY],arrows:[330,90,165,45,LR],heart:[130,120,65,64,HEART],tear:[50,60,25,30,TEAR],no:[230,230,115,115,NO],yes:[240,220,120,110,YES],
 worry:[110,60,55,30,O(-26,0,21,'p L')+O(26,0,21,'p L')+O(-26,4,7,'o')+O(26,4,7,'o')],love:[110,60,55,30,P('M-44 6q17-24 34 0M10 6q17-24 34 0','lp',sw(27))+P('M-44 6q17-24 34 0M10 6q17-24 34 0','L',NF)],
 bub1:[44,44,22,22,foam(0,0,14)],bub2:[72,72,36,36,foam(0,0,26)],
 phone:[170,240,85,120,PHONE],bra:[250,200,125,112,BRA],red:[190,270,76,112,RED],
 machine:[740,840,370,460,machine(false)],machineO:[740,840,370,460,machine(true)],home:[1920,1080,0,0,HOME],hammock:[980,380,500,210,HAMMOCK],shade:[260,190,130,90,SHADE],rod:[560,60,280,30,ROD],doll:[280,470,140,452,DOLL],
 yard:[1920,1080,0,0,YARD],fluff:[540,520,270,60,FLUFF],fface:[430,280,200,140,FFACE],splash:[1920,1080,0,0,SPLASH],
 sofa:[1920,1080,0,0,SOFA],sitter:[840,940,420,420,SITTER],card:[600,720,300,360,CARD],carddots:[600,720,300,360,R(-270,-330,540,660,0,'c2 L')+R(-270,150,540,180,0,'p L')],
 star:[70,70,35,35,P('M0-26L8-8L26 0L8 8L0 26L-8 8L-26 0L-8-8Z','p L')],what:wordArt('?',22,'slab',1.9)};
/* the water: dots, so that the cloth can be seen through it */
ART.water=[1130,240,565,14,`<clipPath id="wt"><path d="${wave}V300H-560Z"/></clipPath><g clip-path="url(#wt)">${field(-560,-10,560,230,'b',(x,y)=>.17+y/1100,15,.35)}</g>`+P(wave,'lp',sw(16))+P(wave,'L',NF)];
const T3=(l,u,T)=>{const g=T+.5,w=Math.max.apply(0,l.map(t=>wordW(t,u,g))),lh=u*(6+T+1.1),m=u*2.4;return[w+2*m,lh*l.length+2*m,m,m,l.map((t,i)=>word(t,0,i*lh,u,'print',T,g)).join('')]};
ART.title=T3(['YOU','HAD','TWO.'],27,2.25);
ART.icon=[340,340,170,190,R(-180,-200,360,370,0,'p')+G('translate(0 22) scale(.98)',G('translate(-66 -96) scale(.62)',EARS)+G('translate(62 -100) scale(.62) rotate(14)',EARB)+P('M-128 200V-10C-126-98-74-126 0-126S126-98 128-10V200Z','c L')+P('M-128-52H128V38H-128Z','b')+half(-44,-8,41,-8)+half(44,-8,41,-8)+O(-50,8,15,'o')+O(38,8,15,'o')+P('M-22 78H56','L',sw(14))+P('M22 82V108H46V82Z','p L'))];
ART.cardbg=[1920,1080,0,0,R(-20,-20,1960,1120,0,'c')+field(0,0,1920,1080,'o',(x,y)=>Math.max(0,(x+y-1700)/2600),19)];
/* these also exist without the blue ink */
const PINKED=['phone','bra','red','water','play','spin','ring'];
for(const n in PAT){ART['s_'+n]=[178,230,78,112,sock(n,true)];PINKED.push('s_'+n)}
