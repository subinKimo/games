/* I SAID BOO. Every picture is drawn here with code.
   An old matchbox label: three flat inks (black, red, yellow) on warm paper, each plate a little out of place.
   Yellow always means light, black always means dark. The ghost is where no ink was printed. */
var P='#f4e7c9',K='#1b211f',R='#da3b26',Y='#f1b123',D='#6d3a2c',LW=7;
function cvs(w,h){var c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c}
var PC={};function p2(d){return PC[d]||(PC[d]=new Path2D(d))}

/* ---- printing one shape: paper first, then the ink plate slightly shifted, then the black line ---- */
var OFF={};OFF[R]=[5,4];OFF[Y]=[-5,4];OFF[K]=[0,0];OFF[P]=[0,0];OFF[D]=[0,0];
function ink(c,path,f,s,noline){s=s||1;
 if(f&&f!==P&&f!==K){c.fillStyle=P;c.fill(path)}
 if(f){var o=OFF[f]||[0,0];c.save();c.translate(o[0]/s,o[1]/s);c.fillStyle=f;c.fill(path);c.restore()}
 if(!noline){c.strokeStyle=K;c.lineWidth=LW/s;c.lineJoin='round';c.lineCap='round';c.stroke(path)}}
/* a sprite is a list of [path, fill, extra]: extra 'l' only a line, 'n' no line, number = a limb of that width */
function spr(c,list,x,y,s,o){o=o||{};var i,a,p;c.save();c.translate(x,y);if(o.r)c.rotate(o.r);c.scale(s*(o.flip?-1:1)*(o.sx||1),s*(o.sy||1));
 c.lineJoin='round';c.lineCap='round';
 if(!o.bare){c.strokeStyle=P;for(i=0;i<list.length;i++){a=list[i];if(!a||a[2]==='n'||a[2]==='l'&&!a[3])continue;c.lineWidth=(typeof a[2]==='number'?a[2]:0)+(LW+(o.halo||9))/s;c.stroke(p2(a[0]))}}
 for(i=0;i<list.length;i++){a=list[i];if(!a)continue;p=p2(a[0]);
  if(typeof a[2]==='number'){c.strokeStyle=K;c.lineWidth=a[2]+LW/s;c.stroke(p);if(a[1]!==K){c.strokeStyle=a[1];c.lineWidth=a[2]-LW/s;c.stroke(p)}}
  else if(a[2]==='l'){c.strokeStyle=a[1]||K;c.lineWidth=LW/s;c.stroke(p)}
  else ink(c,p,a[1],s,a[2]==='n')}
 c.restore()}
function circ(x,y,r){return'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+-2*r+' 0Z'}
function ell(x,y,a,b){return'M'+(x-a)+' '+y+'a'+a+' '+b+' 0 1 0 '+2*a+' 0a'+a+' '+b+' 0 1 0 '+-2*a+' 0Z'}
function box(x,y,w,h){return'M'+x+' '+y+'h'+w+'v'+h+'h'+-w+'Z'}

/* ---- the ghost: a sheet, hair parted in the middle since 1926, a bow tie ---- */
function ghost(c,x,y,s,o){o=o||{};var t=o.t||0,w=Math.sin(t*3)*4,L=[],up=o.up,m=o.mood||'flat';
 if(up){L.push(['M-44 -66C-70 -84 -58 -128 -34 -'+(158),P,20],['M44 -66C70 -84 58 -128 34 -'+(158),P,20])}
 L.push(['M-52 '+(2+w)+'L-52 -88C-52 -134 -28 -152 0 -152C28 -152 52 -134 52 -88L52 '+(2-w)+'L35 '+(-15-w/2)+'L17 '+(2+w)+'L0 -15L-17 '+(2-w)+'L-35 '+(-15+w/2)+'Z',P]);
 L.push(['M0 -153C-28 -153 -50 -138 -52 -106C-44 -100 -36 -104 -34 -110C-20 -106 -4 -118 0 -138C4 -118 20 -106 34 -110C36 -104 44 -100 52 -106C50 -138 28 -153 0 -153Z',K]);
 L.push(['M-34 -60a8 8 0 1 0 .1 0Z',R,'n'],['M34 -60a8 8 0 1 0 .1 0Z',R,'n']);
 var ex=(o.look||0)*5;
 if(m==='shut')L.push(['M-29 -72h20M9 -72h20',K,'l']);
 else if(m==='wide')L.push([ell(-19,-72,10,12),P],[ell(19,-72,10,12),P],[circ(-19+ex,-71,3.5),K,'n'],[circ(19+ex,-71,3.5),K,'n']);
 else if(m==='smile')L.push(['M-29 -70q10 -10 20 0M9 -70q10 -10 20 0',K,'l']);
 else L.push(['M'+(-28+ex)+' -79h18v5a9 10 0 0 1 -18 0Z',K,'n'],['M'+(10+ex)+' -79h18v5a9 10 0 0 1 -18 0Z',K,'n']);
 if(m==='wide')L.push([ell(0,-48,5,6),K,'n']);else if(m==='smile')L.push(['M-9 -52q9 8 18 0',K,'l']);else if(m==='boo')L.push([ell(0,-49,7,8),K,'n']);else L.push(['M-7 -50h14',K,'l']);
 L.push(['M0 -27L-22 -39L-22 -15Z',R],['M0 -27L22 -39L22 -15Z',R]);
 if(!up&&o.arms!==0){L.push(['M-49 -36Q-60 -32 -64 -18',P,16],['M49 -36Q60 -32 64 -18',P,16])}
 spr(c,L,x,y,s,o)}

/* ---- her: mostly hair ---- */
var HAIR='M-30 -84C-62 -78 -78 -104 -62 -122C-82 -140 -64 -172 -44 -168C-40 -194 -6 -204 6 -186C26 -204 58 -188 52 -166C76 -164 82 -134 64 -120C78 -100 60 -78 30 -84Z',
 HAIR2='M-30 -84C-70 -78 -92 -92 -72 -112L-104 -136L-70 -146L-82 -186L-46 -178L-40 -220L-10 -190L10 -226L26 -188L60 -210L58 -174L96 -176L72 -142L104 -122L70 -110C86 -92 62 -78 30 -84Z';
function her(c,x,y,s,o){o=o||{};var t=o.t||0,L=[],m=o.mood||'happy',a=o.walk?Math.sin(t*14)*13:0,bob=o.walk?Math.abs(Math.sin(t*14))*4:0,air=m==='scared'||m==='shock';
 L.push(['M-13 -30L'+(-13+a)+' -8',K,16],['M13 -30L'+(13-a)+' -8',K,16],['M'+(-24+a)+' 0a13 13 0 0 1 24 0Z',R],['M'+(2-a)+' 0a13 13 0 0 1 24 0Z',R]);
 L.push([air?HAIR2:HAIR,R]);
 if(o.pose==='hands'){L.push(['M-30 -72L-52 -92L-40 -118',P,17],['M30 -72L52 -92L40 -118',P,17])}
 else if(o.pose==='take'){L.push(['M-30 -72L-50 -52',P,17],['M30 -72L62 -88',P,17])}
 else if(o.pose==='sip'){L.push(['M-30 -72L-50 -52',P,17])}
 else L.push(['M-30 -72L'+(-46-a*.4)+' -44',P,17],['M30 -72L'+(46-a*.4)+' -44',P,17]);
 L.push(['M-32 -28L-34 -74C-34 -88 34 -88 34 -74L32 -28Z',P],['M-34 -26L-30 -62L-18 -62L-18 -82L-9 -82L-9 -62L9 -62L9 -82L18 -82L18 -62L30 -62L34 -26Z',K]);
 L.push([circ(0,-46,6),Y,'n']);
 L.push([ell(0,-122,37,35),P]);
 L.push(['M-37 -128C-36 -164 36 -164 37 -128C24 -132 16 -140 10 -150C0 -138 -18 -130 -37 -128Z',R]);
 if(air)L.push([ell(-14,-121,11,12),P],[ell(14,-121,11,12),P],[circ(-14,-120,3.5),K,'n'],[circ(14,-120,3.5),K,'n'],m==='shock'?['M-13 -98q13 -12 26 0Z',K,'n']:[ell(0,-99,9,8),K]);
 else if(m==='flat')L.push([circ(-14,-120,4.5),K,'n'],[circ(14,-120,4.5),K,'n'],['M-8 -102h16',K,'l']);
 else{L.push(['M-23 -118q8 -11 17 0M6 -118q8 -11 17 0',K,'l']);
  if(m==='sing')L.push([ell(0,-101,7+Math.sin(t*7)*2,8),K,'n']);else L.push(['M-15 -108h30c0 20 -30 20 -30 0Z',K,'n'],['M-9 -107h18v5h-18Z',P,'n']);
  L.push([circ(-27,-108,6),R,'n'],[circ(27,-108,6),R,'n'])}
 spr(c,L,x,y-bob,s,o)}

/* ---- things that can fly ---- */
var ITEM={
 cup:[['M20 -36c24 -4 22 26 0 24',P,11],['M-25 -46L-20 0L18 0L24 -46Z',P],['M-24 -34L-22 -14L20 -14L22 -34Z',R,'n'],['M-25 -46L-20 0L18 0L24 -46Z',null],['M-9 -58q-8 -9 0 -17M8 -58q-8 -9 0 -17',K,'l',1]],
 duck:[['M-30 -28C-36 -2 -10 0 4 0C30 0 36 -20 32 -34C20 -24 14 -26 14 -32C26 -44 16 -66 -2 -64C-20 -62 -24 -44 -16 -34Z',Y],['M-18 -52L-38 -46L-17 -40Z',R],[circ(-4,-50,4),K,'n'],['M4 -18q12 2 16 -8',K,'l']],
 lamp:[['M0 -30V-4',K,'l',1],['M-16 0q16 -14 32 0Z',K],['M-14 -72L14 -72L28 -30L-28 -30Z',Y],['M-28 -30L28 -30',K,'l']],
 radio:[['M14 -48L30 -74',K,'l',1],['M-32 -48H32V-2H-32Z',R],['M-12 -25m-13 0a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z',P],['M10 -34H24M10 -16H24',K,'l']]};
function item(c,n,x,y,s,o){spr(c,ITEM[n],x,y,s,o)}
function note(c,x,y,s,f){spr(c,[['M-4 0V-34L18 -40V-8',f||K,'l',1],[ell(-11,0,8,6),f||K,'n'],[ell(11,-7,8,6),f||K,'n']],x,y,s,{bare:0,halo:5})}
function heart(c,x,y,s){spr(c,[['M0 0C-44 -30 -34 -66 -12 -62C-4 -60 0 -52 0 -48C0 -52 4 -60 12 -62C34 -66 44 -30 0 0Z',R]],x,y,s)}
function carton(c,x,y,s,txt,o){spr(c,[[box(-60,-78,120,78),P],['M-60 -78H60V-58H-60Z',Y],['M-14 -78H14V-46H-14Z',R]],x,y,s,o);if(txt)text(c,txt,x,y-12*s,22*s,K,{a:'c'})}

/* ---- hand-cut letters: every stroke is pushed with a wide flat pen, so uprights are fat and bars are thin ---- */
var GL={A:[4,'0 7 0 2 2 0 4 2 4 7','0 4.6 4 4.6'],B:[4,'0 0 3 0 4 1 4 2.6 3 3.4 0 3.4','3 3.4 4 4.2 4 6 3 7 0 7 0 0'],C:[3.8,'3.8 1.6 3.8 1 2.8 0 1 0 0 1 0 6 1 7 2.8 7 3.8 6 3.8 5.4'],D:[4,'0 0 2.8 0 4 1.2 4 5.8 2.8 7 0 7 0 0'],E:[3.4,'3.4 0 0 0 0 7 3.4 7','0 3.4 2.7 3.4'],F:[3.4,'3.4 0 0 0 0 7','0 3.4 2.7 3.4'],G:[4,'4 1.4 4 1 3 0 1 0 0 1 0 6 1 7 3 7 4 6 4 3.9 2.4 3.9'],H:[4,'0 0 0 7','4 0 4 7','0 3.5 4 3.5'],I:[0,'0 0 0 7'],J:[3.4,'3.4 0 3.4 6 2.4 7 1 7 0 6 0 5'],K:[4,'0 0 0 7','4 0 .4 3.6 4 7'],L:[3.3,'0 0 0 7 3.3 7'],M:[5.4,'0 7 0 0 2.7 3.6 5.4 0 5.4 7'],N:[4.2,'0 7 0 0 4.2 7 4.2 0'],O:[4,'1 0 0 1 0 6 1 7 3 7 4 6 4 1 3 0 1 0'],P:[4,'0 7 0 0 3 0 4 1 4 3 3 4 0 4'],Q:[4,'1 0 0 1 0 6 1 7 3 7 4 6 4 1 3 0 1 0','2.4 5 4.4 7.6'],R:[4,'0 7 0 0 3 0 4 1 4 2.8 3 3.8 0 3.8','1.8 3.8 4 7'],S:[3.8,'3.8 1.5 3.8 1 2.8 0 1 0 0 1 0 2.4 1 3.3 2.8 3.7 3.8 4.6 3.8 6 2.8 7 1 7 0 6 0 5.5'],T:[4,'0 0 4 0','2 0 2 7'],U:[4,'0 0 0 6 1 7 3 7 4 6 4 0'],V:[4.2,'0 0 2.1 7 4.2 0'],W:[5.8,'0 0 1.2 7 2.9 2.4 4.6 7 5.8 0'],X:[4,'0 0 4 7','4 0 0 7'],Y:[4,'0 0 2 3.6 4 0','2 3.6 2 7'],Z:[3.8,'0 0 3.8 0 0 7 3.8 7'],
0:[3.8,'1 0 0 1 0 6 1 7 2.8 7 3.8 6 3.8 1 2.8 0 1 0'],1:[1.4,'0 1.2 1.4 0 1.4 7'],2:[3.8,'0 1.6 0 1 1 0 2.8 0 3.8 1 3.8 2.6 0 7 3.8 7'],3:[3.8,'0 0 3.8 0 1.8 2.9 2.8 2.9 3.8 3.9 3.8 6 2.8 7 1 7 0 6'],4:[4,'3 7 3 0 0 4.8 4.2 4.8'],5:[3.8,'3.6 0 .2 0 0 3 2.8 3 3.8 4 3.8 6 2.8 7 1 7 0 6'],6:[3.8,'3.6 .6 2.8 0 1 0 0 1 0 6 1 7 2.8 7 3.8 6 3.8 4 2.8 3.1 0 3.1'],7:[3.6,'0 0 3.6 0 1.2 7'],8:[3.8,'1 0 0 1 0 2.4 1 3.3 2.8 3.3 3.8 2.4 3.8 1 2.8 0 1 0','1 3.3 0 4.3 0 6 1 7 2.8 7 3.8 6 3.8 4.3 2.8 3.3'],9:[3.8,'.2 6.4 1 7 2.8 7 3.8 6 3.8 1 2.8 0 1 0 0 1 0 3 1 3.9 3.8 3.9'],
'.':[0,'0 6.9 0 7'],',':[.3,'.3 6.6 0 8'],"'":[0,'0 0 0 1.4'],'!':[0,'0 0 0 4.6','0 6.9 0 7'],'?':[3.6,'0 1.4 0 1 1 0 2.6 0 3.6 1 3.6 2.4 1.8 3.8 1.8 4.7','1.8 6.9 1.8 7'],'-':[2,'0 3.6 2 3.6'],'+':[3.2,'0 3.6 3.2 3.6','1.6 2 1.6 5.2'],':':[0,'0 2.4 0 2.5','0 6 0 6.1'],'/':[2.4,'0 7 2.4 0'],'=':[3,'0 2.4 3 2.4','0 4.8 3 4.8']};
var NX=.82,NY=.52;                                             /* half pen: wide, high */
function hull(p,x1,y1,x2,y2,q){var a=[],i;[[x1,y1],[x2,y2]].forEach(function(o){a.push([o[0]-NX,o[1]-NY],[o[0]+NX,o[1]-NY],[o[0]+NX,o[1]+NY],[o[0]-NX,o[1]+NY])});
 a.sort(function(m,n){return m[0]-n[0]||m[1]-n[1]});function cr(o,m,n){return(m[0]-o[0])*(n[1]-o[1])-(m[1]-o[1])*(n[0]-o[0])}
 function half(b){var h=[];b.forEach(function(v){while(h.length>1&&cr(h[h.length-2],h[h.length-1],v)<=0)h.pop();h.push(v)});h.pop();return h}
 var h=half(a).concat(half(a.slice().reverse()));for(i=0;i<h.length;i++){var v=q(h[i][0],h[i][1]);if(i)p.lineTo(v[0],v[1]);else p.moveTo(v[0],v[1])}p.closePath()}
var TC={};
/* text laid out for a height of 1; seeded wobble so each letter is cut by hand but never moves */
function layout(s){if(TC[s])return TC[s];var p=new Path2D(),x=0,sd=7,u=1/(7+2*NY);for(var i=0;i<s.length;i++)sd=(sd*31+s.charCodeAt(i))%9973;
 function rn(){sd=(sd*171+11213)%53125;return sd/53125-.5}
 for(i=0;i<s.length;i++){var g=GL[s.charAt(i)];if(!g){x+=2.7;continue}
  (function(){var r=rn()*.07,dy=rn()*.3,ox=x+NX,cx=g[0]/2;function q(a,b){var X=a-cx,Yy=b-3.5;return[(ox+cx+X*Math.cos(r)-Yy*Math.sin(r))*u,(3.5+dy+X*Math.sin(r)+Yy*Math.cos(r)-7-NY)*u]}
   for(var j=1;j<g.length;j++){var n=g[j].split(' ').map(Number);n=n.map(function(v){return v+rn()*.16});if(n.length===2)n=n.concat(n);for(var k=0;k+3<n.length;k+=2)hull(p,n[k],n[k+1],n[k+2],n[k+3],q)}})();
  x+=g[0]+2*NX+.62}
 return TC[s]={p:p,w:Math.max(0,(x-.62)*u)}}
function tw(s,h){return layout(s).w*h}
/* text(c, words, x, baseline, cap height, ink, {a: l c r, off: second ink, r: tilt, fit: max width}) */
function text(c,s,x,y,h,f,o){o=o||{};var l=layout(s),w=l.w*h;if(o.fit&&w>o.fit){h*=o.fit/w;w=o.fit}
 c.save();c.translate(x,y);if(o.r)c.rotate(o.r);c.translate(o.a==='c'?-w/2:o.a==='r'?-w:0,0);
 if(o.off){c.save();c.translate(h*.055,h*.05);c.scale(h,h);c.fillStyle=o.off;c.fill(l.p);c.restore()}
 c.scale(h,h);c.fillStyle=f;c.fill(l.p);c.restore();return w}
/* a paper ticket with words, slightly crooked */
function ticket(c,s,x,y,h,o){o=o||{};var w=tw(s,h);if(o.fit&&w>o.fit){h*=o.fit/w;w=o.fit}var px=h*.55,py=h*.42,bg=o.bg||P,W=w+px*2,H=h+py*2,tb=Math.max(40-W/2,Math.min(W/2-40,(o.tail||0)*8));
 c.save();c.translate(x,y);c.rotate(o.r||0);if(o.s)c.scale(o.s,o.s);c.translate(o.a==='l'?W/2:o.a==='r'?-W/2:0,0);
 var d='M'+(-W/2)+' '+(-H/2+3)+'L'+W/2+' '+(-H/2-3)+'L'+(W/2-4)+' '+H/2+'L'+(-W/2+5)+' '+(H/2+3)+'Z';if(o.tail)d='M'+(-W/2)+' '+(-H/2+3)+'L'+W/2+' '+(-H/2-3)+'L'+(W/2-4)+' '+H/2+'L'+(tb+18)+' '+H/2+'L'+(o.tail*8)+' '+(H/2+26)+'L'+(tb-18)+' '+H/2+'L'+(-W/2+5)+' '+(H/2+3)+'Z';
 var p=new Path2D(d);if(bg===K){c.strokeStyle=P;c.lineWidth=LW+9;c.lineJoin='round';c.stroke(p)}ink(c,p,bg,1);
 text(c,s,0,h/2,h,o.f||(bg===K?P:K),{a:'c',off:o.off});c.restore();return W}
function star(c,x,y,r,on){var d='';for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;d+=(i?'L':'M')+(x+Math.cos(a)*q).toFixed(1)+' '+(y+Math.sin(a)*q).toFixed(1)}ink(c,new Path2D(d+'Z'),on?R:P,1)}
/* remote buttons */
function key(c,k,x,y,r){if(k==='OK'){ink(c,p2(circ(x,y,r)),P,1);text(c,'OK',x,y+r*.36,r*.72,K,{a:'c'});return}
 ink(c,p2('M'+(x-r)+' '+(y-r)+'h'+2*r+'v'+2*r+'h'+-2*r+'Z'),P,1);var a={R:0,D:1,L:2,U:3}[k];c.save();c.translate(x,y);
 if(a===undefined){c.scale(r/30,r/30);c.strokeStyle=K;c.lineWidth=LW*30/r;c.lineJoin='miter';c.lineCap='butt';c.beginPath();c.moveTo(14,14);c.lineTo(14,-6);c.lineTo(-8,-6);c.stroke();c.fillStyle=K;c.beginPath();c.moveTo(-18,-6);c.lineTo(-4,-18);c.lineTo(-4,6);c.fill()}
 else{c.rotate(a*Math.PI/2);c.fillStyle=K;c.beginPath();c.moveTo(r*.5,0);c.lineTo(-r*.32,-r*.5);c.lineTo(-r*.32,r*.5);c.fill()}c.restore()}

/* ---- the paper itself: flecks where the ink did not take. Baked once. ---- */
var GRAIN=null;
function grain(){if(GRAIN)return GRAIN;var c=cvs(1920,1080),g=c.getContext('2d'),s=99;function rn(){s=(s*1103+12345)%2147483;return s/2147483}
 for(var i=0;i<5200;i++){var r=rn();g.fillStyle=r<.9?'rgba(244,231,201,'+(.25+rn()*.55)+')':'rgba(27,33,31,'+(.15+rn()*.25)+')';var z=rn()<.97?1+rn()*1.6:2.5+rn()*2;g.fillRect(rn()*1920,rn()*1080,z,z*(.6+rn()))}
 for(i=0;i<70;i++){g.strokeStyle='rgba(244,231,201,.22)';g.lineWidth=1+rn();g.beginPath();var x=rn()*1920,y=rn()*1080;g.moveTo(x,y);g.lineTo(x+rn()*90-45,y+rn()*26-13);g.stroke()}
 return GRAIN=c}
/* the label border: paper, thick line, thin gap, line */
function border(c,no,words){c.fillStyle=P;c.fillRect(0,0,1920,26);c.fillRect(0,1054,1920,26);c.fillRect(0,0,26,1080);c.fillRect(1894,0,26,1080);
 c.strokeStyle=K;c.lineWidth=14;c.lineJoin='miter';c.strokeRect(26,26,1868,1028);c.strokeStyle=P;c.lineWidth=7;c.strokeRect(36.5,36.5,1847,1007)}
function moon(c,x,y,r){spr(c,[['M'+(-r*.1)+' '+-r+'A'+r+' '+r+' 0 1 0 '+r+' '+r*.2+'A'+r*.86+' '+r*.86+' 0 0 1 '+(-r*.1)+' '+-r+'Z',P]],x,y,1,{bare:1})}
function cloud(c,x,y,s){spr(c,[['M-90 0C-124 0 -122 -42 -88 -40C-82 -78 -28 -84 -14 -56C10 -78 58 -64 56 -34C98 -40 100 0 72 0Z',P]],x,y,s,{bare:1})}

/* ---- furniture on the back wall. n: line colour for light and dark rooms. Drawn as if the room is 290 x 226, floor at y=0 ---- */
var DECO={
 kitchen:['M38 0V-62H128V0M38 -48H128M56 -62V-72H78V-62M50 -14H116V-36H50ZM42 -120H124M54 -120V-138H70V-120M84 -120V-146H108V-120'],
 bath:['M38 -48H170C168 -14 154 -10 104 -10C54 -10 40 -14 38 -48ZM58 -10V0M150 -10V0M52 -48V-108Q52 -124 70 -122M196 -96H252V-150H196Z'],
 bed:['M40 0V-84M40 -20H190V0M190 -20V-46M40 -46H190M46 -46C44 -70 84 -70 84 -46M216 -108H256V-152H216ZM224 -118L236 -134L250 -118'],
 sofa:['M46 -8V-46C46 -62 66 -62 66 -46V-28H176V-46C176 -62 196 -62 196 -46V-8ZM66 -46V-70H176V-46M121 -70V-28M96 -104H150V-148H96ZM104 -112L118 -132L128 -120L134 -126L144 -112'],
 clock:['M44 0V-128L68 -150L92 -128V0ZM44 -92H92M68 -112m-13 0a13 13 0 1 0 26 0a13 13 0 1 0 -26 0M68 -82V-44M68 -34m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M200 -96C200 -160 252 -160 252 -96Z'],
 books:['M38 0V-150H112V0M38 -50H112M38 -100H112M50 -100V-138M62 -100V-132M74 -100V-138M88 -100L100 -134M52 -50V-84M66 -50V-88M96 -50V-80M50 0V-32M84 0V-36M98 0V-32'],
 plant:['M46 -34H86L80 0H52ZM66 -34V-96M66 -60C40 -62 38 -84 42 -96C62 -92 66 -78 66 -60M66 -76C92 -78 94 -102 90 -114C70 -110 66 -92 66 -76M196 -90H256V-150H196ZM196 -120H256M226 -150V-90'],
 piano:['M40 0V-110H136V0M40 -52H136M40 -34H136M56 -52V-42M72 -52V-42M88 -52V-42M104 -52V-42M120 -52V-42M52 -72H124V-96H52Z'],
 mirror:['M62 -70C30 -70 30 -150 62 -150C94 -150 94 -70 62 -70ZM36 -46H92V0M36 -46V0M36 -26H92M216 -134V-96M200 -134H232M200 -134V-112M232 -134V-112'],
 attic:['M40 0V-48H96V0ZM40 -30H96M62 -30V-20H74V-30M112 0V-30H150V0ZM52 -48V-74H86V-48M206 -118A24 24 0 1 0 254 -118A24 24 0 1 0 206 -118M230 -142V-94M206 -118H254']};
