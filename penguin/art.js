/* ONE MORE FITS - paper, scissors and glue.
   Every picture is cut from shapes here and baked once at the start (shadows, edges and grain included).
   While playing we only move the finished pieces around. */
(function(root){
'use strict';
var C={ink:'#14233b',deep:'#1d3a5f',blue:'#2f6690',mid:'#6b9fbf',ice:'#b9d5e2',pale:'#d9e7ec',paper:'#f4efe3',cream:'#e5ddcb',orange:'#f2672a',dark:'#0d182a',grey:'#8fa3b1'};
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
function reseed(s){seed=(s*7919+17)%2147483646+1;for(var i=0;i<3;i++)rnd()}
function mix(a,b,t){function h(c,i){return parseInt(c.substr(1+i*2,2),16)}var o='#';for(var i=0;i<3;i++){var v=Math.round(h(a,i)+(h(b,i)-h(a,i))*t);o+=(v<16?'0':'')+v.toString(16)}return o}
/* scissors: curves become short straight snips, long straights get one or two tiny bends */
function snip(d,step,j){step=step||24;j=j===undefined?1:j;var out=[],cur=null,x=0,y=0,re=/([MLCQZ])([^MLCQZ]*)/g,m;
 function jt(){return(rnd()-.5)*2*j}
 function line(X,Y){var L=Math.sqrt((X-x)*(X-x)+(Y-y)*(Y-y)),n=Math.max(1,Math.round(L/110));for(var i=1;i<n;i++)cur.push([x+(X-x)*i/n+jt()*.8,y+(Y-y)*i/n+jt()*.8]);cur.push([X,Y]);x=X;y=Y}
 while((m=re.exec(d))){var a=(m[2].match(/-?\d*\.?\d+/g)||[]).map(Number),i;
  if(m[1]==='M'){cur=[[a[0],a[1]]];out.push(cur);x=a[0];y=a[1];for(i=2;i<a.length;i+=2)line(a[i],a[i+1])}
  else if(m[1]==='L')for(i=0;i<a.length;i+=2)line(a[i],a[i+1]);
  else if(m[1]==='C'||m[1]==='Q'){var k=m[1]==='C'?6:4;for(i=0;i<a.length;i+=k){var p=a.slice(i,i+k),x0=x,y0=y,f=function(t){var u=1-t;return k===6?[u*u*u*x0+3*u*u*t*p[0]+3*u*t*t*p[2]+t*t*t*p[4],u*u*u*y0+3*u*u*t*p[1]+3*u*t*t*p[3]+t*t*t*p[5]]:[u*u*x0+2*u*t*p[0]+t*t*p[2],u*u*y0+2*u*t*p[1]+t*t*p[3]]},len=0,q=[x0,y0];for(var s=1;s<=12;s++){var w=f(s/12);len+=Math.sqrt((w[0]-q[0])*(w[0]-q[0])+(w[1]-q[1])*(w[1]-q[1]));q=w}var n=Math.max(2,Math.round(len/step));for(s=1;s<n;s++){w=f((s+(rnd()-.5)*.25)/n);cur.push([w[0]+jt(),w[1]+jt()])}w=f(1);cur.push(w);x=w[0];y=w[1]}}}
 return out}
function el(cx,cy,rx,ry,step,j){var per=Math.PI*(rx+ry),n=Math.max(9,Math.round(per/(step||22))),o=[],a0=rnd()*6;j=j===undefined?.7:j;for(var i=0;i<n;i++){var a=a0+(i+(rnd()-.5)*.2)/n*Math.PI*2;o.push([cx+Math.cos(a)*(rx+(rnd()-.5)*2*j),cy+Math.sin(a)*(ry+(rnd()-.5)*2*j)])}return[o]}
function box(x,y,w,h,j){j=j===undefined?1.5:j;function r(){return(rnd()-.5)*2*j}var o=[[x+r(),y+r()]];function to(X,Y){var p=o[o.length-1],L=Math.abs(X-p[0])+Math.abs(Y-p[1]),n=Math.max(1,Math.round(L/150));for(var i=1;i<=n;i++)o.push([p[0]+(X-p[0])*i/n+(i<n?r()*.7:r()),p[1]+(Y-p[1])*i/n+(i<n?r()*.7:r())])}to(x+w,y);to(x+w,y+h);to(x,y+h);to(x,y);o.pop();return[o]}
function P2(a){var p=new Path2D();a.forEach(function(s){s.forEach(function(q,i){i?p.lineTo(q[0],q[1]):p.moveTo(q[0],q[1])});p.closePath()});return p}
/* grain: one small tile, laid over every finished picture */
var TILE=null;
function tile(){if(TILE)return TILE;var c=document.createElement('canvas');c.width=c.height=256;var g=c.getContext('2d'),d=g.createImageData(256,256);reseed(3);for(var i=0;i<65536;i++){var v=rnd(),k=v<.5?0:255;d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=k;d.data[i*4+3]=Math.pow(rnd(),2.2)*23}g.putImageData(d,0,0);g.lineWidth=1;for(i=0;i<70;i++){var x=rnd()*256,y=rnd()*256,a=rnd()*6.3,l=4+rnd()*9;g.strokeStyle=rnd()<.5?'rgba(255,255,255,.13)':'rgba(10,20,40,.10)';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.6+2,y+Math.sin(a)*l*.6,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}return TILE=c}
/* one sheet: x0,y0,w,h in drawing units, k = pixels per unit */
function sheet(x0,y0,w,h,k,fn){var c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);var g=c.getContext('2d');g.setTransform(k,0,0,k,-x0*k,-y0*k);
 var p={g:g,cut:function(shape,col,depth,step,j,rim){if(typeof shape==='string')shape=snip(shape,step,j);var q=P2(shape);depth=depth===undefined?4:depth;
   g.save();if(depth){g.shadowColor='rgba(6,14,30,.42)';g.shadowBlur=depth*1.7*k;g.shadowOffsetX=depth*.45*k;g.shadowOffsetY=depth*.9*k}g.fillStyle=mix(col,'#ffffff',rim===undefined?.34:rim);g.fill(q,'evenodd');g.restore();
   g.save();g.clip(q,'evenodd');g.translate(.9,1.3);g.fillStyle=col;g.fill(q,'evenodd');g.restore();return p},
  text:function(s,x,y,size,col,depth,wob){letters(p,s,x,y,size,col,depth,wob);return p}};
 fn(p);g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=g.createPattern(tile(),'repeat');g.fillRect(0,0,c.width,c.height);
 return{c:c,x:x0,y:y0,w:w,h:h,k:k}}
/* letters cut from blocks */
var O='8 0 52 0 60 10 60 70 52 80 8 80 0 70 0 10|23 21 37 21 37 59 23 59';
var F={A:'20 0 46 0 66 80 43 80 40 66 26 66 23 80 0 80|29 48 37 48 33 24',B:'0 0 48 0 57 9 57 32 50 40 60 48 60 70 50 80 0 80|22 17 35 17 35 31 22 31|22 48 37 48 37 63 22 63',C:'10 0 58 0 58 22 24 22 24 58 58 58 58 80 10 80 0 70 0 10',D:'0 0 44 0 60 16 60 64 44 80 0 80|23 20 37 20 37 60 23 60',E:'0 0 56 0 56 20 24 20 24 30 50 30 50 50 24 50 24 60 56 60 56 80 0 80',F:'0 0 56 0 56 20 24 20 24 32 50 32 50 52 24 52 24 80 0 80',G:'10 0 58 0 58 20 24 20 24 60 38 60 38 52 31 52 31 36 60 36 60 80 10 80 0 70 0 10',H:'0 0 22 0 22 29 38 29 38 0 60 0 60 80 38 80 38 51 22 51 22 80 0 80',I:'0 0 24 0 24 80 0 80',J:'22 0 46 0 46 68 36 80 0 80 0 59 22 59',K:'0 0 22 0 22 28 36 0 60 0 44 38 62 80 37 80 26 52 22 58 22 80 0 80',L:'0 0 23 0 23 58 52 58 52 80 0 80',M:'0 0 24 0 38 34 52 0 76 0 76 80 54 80 54 42 44 66 32 66 22 42 22 80 0 80',N:'0 0 22 0 38 38 38 0 60 0 60 80 38 80 22 42 22 80 0 80',O:O,P:'0 0 48 0 60 12 60 44 48 56 23 56 23 80 0 80|23 19 37 19 37 37 23 37',Q:'8 0 52 0 60 10 60 62 66 84 44 84 40 80 8 80 0 70 0 10|23 21 37 21 37 59 23 59',R:'0 0 46 0 58 10 58 38 46 48 60 80 36 80 26 52 22 52 22 80 0 80|22 18 36 18 36 34 22 34',S:'8 0 58 0 58 20 24 20 24 30 50 30 58 38 58 70 48 80 0 80 0 60 34 60 34 50 8 50 0 42 0 10',T:'0 0 60 0 60 22 42 22 42 80 18 80 18 22 0 22',U:'0 0 23 0 23 58 37 58 37 0 60 0 60 70 50 80 10 80 0 70',V:'0 0 23 0 33 46 43 0 66 0 45 80 21 80',W:'0 0 22 0 28 44 36 14 50 14 58 44 64 0 86 0 72 80 52 80 43 50 34 80 14 80',X:'0 0 25 0 32 22 39 0 64 0 46 40 64 80 39 80 32 58 25 80 0 80 18 40',Y:'0 0 24 0 32 26 40 0 64 0 43 46 43 80 21 80 21 46',Z:'0 0 58 0 58 24 28 58 58 58 58 80 0 80 0 56 30 22 0 22',
 '0':O,'1':'8 0 36 0 36 80 13 80 13 24 0 24 0 10','2':'0 0 50 0 58 9 58 40 48 50 24 50 24 59 58 59 58 80 0 80 0 42 9 32 35 32 35 21 0 21','3':'0 0 50 0 58 9 58 34 52 40 58 46 58 71 50 80 0 80 0 60 34 60 34 50 12 50 12 31 34 31 34 20 0 20','4':'0 0 22 0 22 34 34 34 34 0 57 0 57 80 34 80 34 55 0 55','5':'0 0 56 0 56 20 23 20 23 29 48 29 58 39 58 70 48 80 0 80 0 59 34 59 34 49 0 49','6':'10 0 54 0 54 19 23 19 23 29 50 29 59 38 59 71 50 80 10 80 0 70 0 10|23 47 36 47 36 62 23 62','7':'0 0 58 0 58 20 38 80 13 80 32 22 0 22','8':'9 0 50 0 58 9 58 32 52 40 60 48 60 71 51 80 8 80 0 71 0 48 7 40 1 32 1 9|23 16 36 16 36 30 23 30|22 49 37 49 37 64 22 64','9':'9 0 50 0 59 10 59 70 49 80 5 80 5 61 36 61 36 51 9 51 0 42 0 9|23 18 36 18 36 33 23 33',
 '?':'0 0 48 0 57 9 57 38 40 48 40 54 18 54 18 38 34 30 34 20 0 20|18 60 40 60 40 80 18 80','!':'2 0 26 0 22 52 6 52|3 59 25 59 25 80 3 80','.':'0 58 22 58 22 80 0 80',"'":'2 0 24 0 18 28 4 28','/':'30 -4 50 -4 20 84 0 84','-':'0 30 34 30 34 50 0 50','+':'16 14 36 14 36 30 52 30 52 50 36 50 36 66 16 66 16 50 0 50 0 30 16 30'};
function gw(ch){if(ch===' ')return 26;var a=F[ch].split('|')[0].split(' '),m=0;for(var i=0;i<a.length;i+=2)m=Math.max(m,+a[i]);return m}
function measure(s,size){var w=0,k=size/80;for(var i=0;i<s.length;i++)w+=(gw(s[i])+(i<s.length-1?9:0))*k;return w}
/* x = middle, y = foot of the letters */
function letters(p,s,x,y,size,col,depth,wob){var k=size/80,cx=x-measure(s,size)/2;wob=wob===undefined?1:wob;for(var i=0;i<s.length;i++){var ch=s[i],w=gw(ch)*k;if(ch!==' '){var r=(rnd()-.5)*.09*wob,dy=(rnd()-.5)*.06*size*wob,cc=Array.isArray(col)?col[i%col.length]:col,mx=cx+w/2,my=y-size/2+dy,co=Math.cos(r),si=Math.sin(r);
   p.cut(F[ch].split('|').map(function(t){var a=t.split(' ').map(Number),o=[];for(var q=0;q<a.length;q+=2){var X=a[q]*k-w/2+(rnd()-.5)*.018*size,Y=a[q+1]*k-size/2+(rnd()-.5)*.018*size;o.push([mx+X*co-Y*si,my+X*si+Y*co])}return o}),cc,depth===undefined?Math.max(2,size*.05):depth)}cx+=w+9*k}}
/* ---------------- the guests ---------------- */
/* h height, w width, f face height, fs face size, sh shoulder x and y, ft feet apart, fl flipper size */
var BIRD={
 pal:{h:196,w:100,f:-150,fs:1,sh:[45,-122],ft:22,fl:1,pr:16,col:[C.ink,C.blue,C.mid]},
 big:{h:322,w:236,f:-262,fs:1.02,sh:[92,-176],ft:58,fl:1.15,pr:60,col:[C.ink]},
 nap:{h:200,w:104,f:-146,fs:1,sh:[46,-118],ft:22,fl:1,pr:16,col:[C.blue]},
 tour:{h:262,w:82,f:-206,fs:.95,sh:[33,-160],ft:18,fl:1.05,pr:14,col:[C.ink]},
 mom:{h:214,w:118,f:-158,fs:1,sh:[50,-118],ft:26,fl:1,pr:16,col:[C.ink]},
 kid:{h:70,w:52,f:-42,fs:.5,sh:[22,-34],ft:11,fl:.38,pr:8,col:[C.grey]},
 eat:{h:192,w:104,f:-148,fs:1,sh:[46,-116],ft:23,fl:1,pr:16,col:[C.deep]},
 bell:{h:168,w:92,f:-118,fs:1,sh:[40,-78],ft:20,fl:.8,pr:14,col:[C.ink]}};
var PALB='M-46 -10C-58 -60 -54 -150 -40 -180C-28 -200 28 -200 40 -180C54 -150 58 -60 46 -10C30 2 -30 2 -46 -10Z',PALW='M-31 -5C-42 -50 -36 -100 -16 -114C-4 -120 6 -120 17 -113C38 -98 42 -50 32 -5C14 1 -14 1 -31 -5Z';
var DRAW={
 pal0:function(p){p.cut(PALB,C.ink,3);p.cut(PALW,C.paper,3)},
 /* shower cap, no comment */
 pal1:function(p){p.cut(PALB,C.blue,3);p.cut(PALW,C.paper,3);p.cut('M-47 -166C-62 -214 -26 -232 2 -230C34 -230 60 -210 47 -165C20 -174 -18 -175 -47 -166Z',C.ice,4,15,2);p.cut('M-52 -172C-20 -182 22 -181 52 -171L50 -158C20 -168 -20 -168 -50 -159Z',C.paper,2)},
 /* bow tie */
 pal2:function(p){p.cut(PALB,C.mid,3);p.cut(PALW,C.paper,3);p.cut('M-24 -124L0 -112L24 -125L22 -96L0 -106L-23 -95Z',C.ink,3)},
 big:function(p){p.cut('M-104 -14C-128 -80 -118 -170 -84 -220C-66 -262 -56 -318 0 -322C56 -318 66 -262 84 -220C118 -170 128 -80 104 -14C70 4 -70 4 -104 -14Z',C.ink,4,30,1.3);p.cut('M-82 -7C-104 -70 -92 -150 -54 -184C-26 -204 28 -204 55 -183C92 -150 104 -70 83 -7C50 2 -50 2 -82 -7Z',C.paper,3,30);
  /* swim ring: ready for the tub */
  p.cut('M-121 -112C-60 -86 60 -86 121 -112C130 -96 130 -76 120 -62C60 -34 -60 -34 -120 -62C-130 -76 -130 -96 -121 -112Z',C.paper,6,30);
  [[-104,-46],[-28,26],[56,104]].forEach(function(s){var a=s[0],b=s[1],y=function(x){return-94-16*(x*x/14600)},z=function(x){return-41-18*(x*x/14400)};p.cut('M'+a+' '+y(a)+'L'+b+' '+y(b)+'L'+b+' '+z(b)+'L'+a+' '+z(a)+'Z',C.mid,0)})},
 nap:function(p){p.cut(PALB,C.blue,3);p.cut(PALW,C.paper,3);p.cut('M-46 -168C-40 -216 -6 -240 34 -226C66 -214 84 -180 80 -140L66 -136C62 -164 54 -180 44 -182L46 -164C20 -176 -20 -178 -46 -168Z',C.paper,4,20);p.cut('M-50 -176C-20 -188 22 -187 50 -174L48 -158C20 -170 -20 -170 -49 -160Z',C.mid,3);p.cut(el(73,-128,14,14,9,1.4),C.mid,3)},
 tour:function(p){p.cut('M-34 -10C-44 -80 -42 -190 -36 -230C-28 -256 28 -256 36 -230C42 -190 44 -80 34 -10C20 0 -20 0 -34 -10Z',C.ink,3);p.cut('M-22 -5C-30 -60 -28 -130 -14 -152C-4 -160 6 -160 15 -152C28 -130 30 -60 23 -5C10 0 -10 0 -22 -5Z',C.paper,3);
  p.cut('M-34 -232C-32 -262 -24 -276 0 -276C24 -276 32 -262 34 -232Z',C.cream,3);p.cut('M-62 -224C-40 -242 40 -242 62 -224C40 -230 -40 -230 -62 -224Z',C.cream,4,16);p.cut(box(-34,-246,68,9,.6),C.blue,0);
  p.cut('M-30 -170L6 -112L12 -116L-22 -172Z',C.mid,1);p.cut(box(-10,-122,46,32,1),C.grey,4);p.cut(el(13,-106,12,12,9,.4),C.ink,2);p.cut(el(13,-106,5,5,6,.2),C.pale,0)},
 mom:function(p){p.cut('M-54 -10C-66 -60 -58 -110 -46 -146C-42 -196 -30 -206 0 -206C30 -206 42 -196 46 -146C58 -110 66 -60 54 -10C36 2 -36 2 -54 -10Z',C.ink,3);p.cut('M-38 -5C-48 -50 -42 -92 -20 -110C-6 -118 8 -118 21 -109C44 -92 48 -50 39 -5C18 1 -18 1 -38 -5Z',C.paper,3);
  p.cut('M-50 -138C-58 -190 -40 -222 0 -222C40 -222 58 -190 50 -138L36 -128C42 -160 38 -186 0 -188C-38 -186 -42 -160 -36 -128Z',C.ice,4,20);p.cut('M-36 -132C-16 -116 16 -116 36 -132L30 -108C22 -100 14 -106 0 -106C-14 -106 -22 -100 -30 -108Z',C.ice,3,16);[[-34,-186],[30,-192],[0,-208],[44,-160],[-45,-156]].forEach(function(q){p.cut(el(q[0],q[1],5,5,6,.3),C.blue,0)})},
 kid:function(p){p.cut('M-24 -5C-32 -30 -24 -62 0 -68C24 -62 32 -30 24 -5C14 1 -14 1 -24 -5Z',C.grey,3,8,1.8);p.cut('M-15 -3C-20 -16 -12 -26 0 -27C12 -26 20 -16 15 -3Z',C.pale,1,9);p.cut('M-4 -64L-8 -80L0 -73L6 -82L6 -64Z',C.grey,1)},
 eat:function(p){p.cut(PALB,C.deep,3);p.cut(PALW,C.paper,3);p.cut('M-30 -122C-12 -112 14 -112 31 -123C38 -96 34 -66 22 -52C8 -44 -8 -44 -21 -52C-34 -66 -38 -96 -30 -122Z',C.ice,3,18);p.cut('M-15 -84C-6 -94 8 -94 14 -84L25 -92L24 -72L14 -80C6 -70 -6 -72 -15 -84Z',C.blue,1,10)},
 bell:function(p){p.cut('M-42 -8C-50 -40 -46 -110 -36 -138C-26 -156 26 -156 36 -138C46 -110 50 -40 42 -8C28 2 -28 2 -42 -8Z',C.ink,3);
  p.cut('M-44 -6C-51 -40 -48 -72 -43 -88C-20 -80 20 -80 43 -88C48 -72 51 -40 44 -6C28 3 -28 3 -44 -6Z',C.orange,4,24);p.cut('M-22 -86L0 -60L22 -87L14 -90L0 -76L-13 -90Z',C.paper,2);[[0,-44],[0,-24]].forEach(function(q){p.cut(el(q[0],q[1],5,5,6,.3),C.paper,2)});
  /* the hat */
  p.cut('M-30 -146L-26 -184C-10 -192 12 -192 27 -183L30 -146C12 -140 -12 -140 -30 -146Z',C.orange,4,20);p.cut('M-31 -156C-10 -150 12 -150 31 -156L31 -143C12 -137 -12 -137 -31 -143Z',C.paper,2)},
 case:function(p){p.cut(el(-52,-9,10,10,8,.4),C.dark,2);p.cut(el(52,-9,10,10,8,.4),C.dark,2);p.cut('M-26 -172L-24 -200L24 -201L26 -172L12 -172L11 -187L-11 -187L-12 -172Z',C.ink,2);p.cut(box(-78,-176,156,164,2.5),C.blue,5);p.cut(box(-78,-102,156,9,1),C.deep,1);
  p.cut(box(-54,-178,17,168,1),C.paper,3);p.cut(box(37,-178,17,168,1),C.paper,3);p.cut(box(-53,-108,15,18,1),C.ink,2);p.cut(box(38,-108,15,18,1),C.ink,2);
  p.cut(el(0,-140,23,23,13,1),C.ice,2);p.cut('M-14 -140C-6 -150 6 -149 11 -141L18 -148L17 -132L11 -138C4 -130 -8 -131 -14 -140Z',C.ink,0,9);p.cut(box(-24,-76,48,30,1.5),C.orange,2);p.text('ROOF',0,-54,14,C.paper,0,0);p.cut(el(60,-44,9,9,8,.6),C.pale,1)}};
/* faces: eyes are paper dots, the lids are cut from the body colour. they never quite care. */
function eyes(p,col,t){var L=-17,R=17,lid=mix(col,'#ffffff',.075);
 if(t==='flat'||t==='side'){[L,R].forEach(function(x){p.cut(el(x,0,14,14,9,.4),C.paper,2)});[L,R].forEach(function(x){p.cut(el(x+(t==='side'?5:0),4,5,5.5,5,.1),C.dark,0)});p.cut('M-34 -17L-2 -17L-2 -3L-33 -2Z',lid,1.5,24,0,0);p.cut('M2 -17L34 -17L33 -2L2 -3Z',lid,1.5,24,0,0)}
 if(t==='wide'){[L,R].forEach(function(x){p.cut(el(x,-1,15,15,9,.4),C.paper,2)});[L,R].forEach(function(x){p.cut(el(x,-1,4.4,4.8,5,.1),C.dark,0)})}
 if(t==='panic'){p.cut(el(L-2,-2,18,19,10,.5),C.paper,2);p.cut(el(R+1,-3,15,16,9,.5),C.paper,2);p.cut(el(L-2,0,3.4,3.6,4,.1),C.dark,0);p.cut(el(R+1,-2,3.2,3.4,4,.1),C.dark,0)}
 if(t==='shut'){p.cut('M-31 1L-5 3L-5 8L-30 6Z',C.paper,1);p.cut('M5 3L31 1L30 6L5 8Z',C.paper,1)}}
function beak(p,t){if(t==='panic'){p.cut('M-13 12L13 12L9 34L-9 34Z',C.dark,1);p.cut('M-14 13C-6 4 6 4 14 13L0 18Z',C.orange,2,12);p.cut('M-10 34C-4 28 4 28 10 34C4 41 -4 41 -10 34Z',C.orange,2,10)}
 else if(t==='wide'){p.cut('M-11 11C-4 5 4 5 11 11L6 22L-6 22Z',C.orange,2,10)}else p.cut('M-13 11C-5 4 5 4 13 11L0 24Z',C.orange,2,10)}
var S={},WORDS={},K=1.5;
function word(s,size,col,k){var id=s+'|'+size+'|'+col+'|'+(k||1);if(!WORDS[id]){reseed(s.length*31+s.charCodeAt(0)+size|0);var w=measure(s,size)+size*.7;WORDS[id]=sheet(-w/2,-size*1.4,w,size*1.8,k||1,function(p){letters(p,s,0,0,size,Array.isArray(col)?col:col)})}return WORDS[id]}
function fish(p,x,y,s,col,flip){var f=flip?-1:1;function q(a){return a.map(function(v,i){return(i%2?y+v*s:x+v*s*f)}).join(' ')}p.cut('M'+q([-20,0])+'C'+q([-8,-16,14,-14,20,0])+'C'+q([14,14,-8,16,-20,0])+'Z',col,2,12);p.cut('M'+q([-15,0])+'L'+q([-34,-13])+'L'+q([-29,0])+'L'+q([-34,13])+'Z',col,2);p.cut(el(x+11*s*f,y-3*s,2.6*s,2.6*s,4,.1),C.dark,0)}
/* ---------------- the hotel ---------------- */
var FH=900,PW=400;
/* one side of one floor: x 0..400 from the outer wall to the shaft, floor line at y 0. side -1 left, 1 right */
function wing(n,side,what){var walls=[C.blue,C.mid,C.ice,C.deep],w=walls[(n+(side>0?2:0))%4],lite=w===C.ice||w===C.mid,on=lite?C.ink:C.paper;reseed(n*13+side*3+40);
 return sheet(side<0?0:-20,-FH+44,PW+20,FH+8,1,function(p){var g=p.g,X=function(x,wd){return side<0?x:PW-x-(wd||0)};g.fillStyle=w;g.fillRect(side<0?0:0,-FH,PW,FH);
  /* wallpaper: wide, bold, slightly off */
  if(n%2)for(var i=0;i<4;i++)p.cut(box(X(20+i*104,46),-FH-10,46,FH+10,1.5),mix(w,lite?'#ffffff':'#000000',.12),0);
  else p.cut(box(side<0?-10:0,-250,PW+10,260,2),mix(w,'#0d182a',.22),3);
  p.cut(box(side<0?-10:0,-22,PW+10,30,1),lite?C.deep:C.ink,2);
  if(what==='num'){p.text(String(n+1),PW/2+(side<0?-10:10),-330,240,on,8,.6)}
  if(what==='door'){p.cut(box(X(90,190),-372,190,372,2),C.ink,5);p.cut(box(X(108,154),-354,154,354,2),mix(C.blue,C.ink,.25),2);p.cut(el(X(232,0),-170,9,9,8,.4),C.orange,3);p.cut(box(X(146,78),-300,78,46,1.5),C.paper,3);p.text(String(n+1)+'0'+(side<0?1:2),X(185,0),-265,26,C.ink,0,.4)}
  g.save();if(what==='boss'||what==='win')g.translate(0,58);if(what==='tank')g.translate(0,84);
  if(what==='boss'){/* the founder. he is not amused */
   p.cut(box(X(90,212),-640,212,270,3),C.paper,7);p.cut(box(X(112,168),-618,168,226,2),C.orange,2);var m=X(196,0);g.save();g.beginPath();g.rect(m-84,-618,168,226);g.clip();p.cut('M'+(m-70)+' -380C'+(m-84)+' -470 '+(m-46)+' -580 '+m+' -582C'+(m+46)+' -580 '+(m+84)+' -470 '+(m+70)+' -380Z',C.ink,4);p.cut('M'+(m-34)+' -380C'+(m-44)+' -440 '+(m-22)+' -470 '+m+' -472C'+(m+22)+' -470 '+(m+44)+' -440 '+(m+34)+' -380Z',C.paper,2);g.translate(m,-524);eyes(p,C.ink,'flat');beak(p,'flat');p.cut(el(17,2,20,20,9,.3).concat(el(17,2,15,15,9,.3)),C.paper,1);g.restore();p.cut(box(m-46,-352,92,22,1),C.cream,3)}
  if(what==='win'){p.cut(box(X(70,250),-640,250,310,2),C.paper,6);p.cut(box(X(90,210),-620,210,270,1),C.dark,1);g.save();g.beginPath();g.rect(X(90,210),-620,210,270);g.clip();p.cut(el(X(228,0),-560,34,34,20,.6),C.pale,0);var a=X(90,210);p.cut('M'+(a-10)+' -340L'+(a-10)+' -430L'+(a+60)+' -486L'+(a+120)+' -420L'+(a+160)+' -452L'+(a+224)+' -390L'+(a+224)+' -340Z',C.mid,3);p.cut('M'+(a-10)+' -340C'+(a+50)+' -400 '+(a+120)+' -396 '+(a+224)+' -362L'+(a+224)+' -340Z',C.paper,3);g.restore();p.cut(box(X(190,10),-620,10,270,.6),C.paper,2);p.cut(box(X(56,278),-338,278,22,1.5),C.paper,5)}
  if(what==='plant'){m=X(110,0);p.cut('M'+(m-44)+' -96L'+(m+44)+' -96L'+(m+32)+' 0L'+(m-32)+' 0Z',C.paper,5);[[-70,-300],[-34,-392],[22,-420],[64,-320],[88,-230],[-92,-214]].forEach(function(q,i){var x=m+q[0],y=q[1];p.cut('M'+(m-4)+' -94C'+(m+q[0]*.1-26)+' '+(y*.6)+' '+(x-22)+' '+(y+60)+' '+x+' '+y+'C'+(x+20)+' '+(y+70)+' '+(m+q[0]*.2+24)+' '+(y*.55)+' '+(m+8)+' -94Z',i%2?C.deep:(lite?C.blue:C.mid),4,30)})}
  if(what==='ice'){p.cut(box(X(70,210),-420,210,420,2),C.pale,6);p.cut(box(X(70,210),-420,210,92,2),C.deep,3);p.text('ICE',X(175,0),-346,52,C.paper,2,.5);p.cut(box(X(104,142),-290,142,120,2),C.dark,1);[[122,-196],[158,-202],[196,-194],[140,-226],[178,-232]].forEach(function(q){p.cut(box(X(q[0],30),q[1]-6,30,28,3),C.ice,2)});p.cut(box(X(104,142),-120,142,16,1),C.grey,2)}
  if(what==='tank'){/* everybody loves the fish */
   p.cut(box(X(20,340),-690,340,330,3),C.orange,7);p.cut(box(X(44,292),-664,292,278,2),C.deep,1);g.save();g.beginPath();g.rect(X(44,292),-664,292,278);g.clip();a=X(44,292);p.cut('M'+a+' -634C'+(a+60)+' -646 '+(a+100)+' -622 '+(a+150)+' -634C'+(a+200)+' -646 '+(a+250)+' -622 '+(a+300)+' -636L'+(a+300)+' -380L'+a+' -380Z',C.blue,2);p.cut('M'+a+' -380L'+a+' -416C'+(a+90)+' -436 '+(a+200)+' -400 '+(a+300)+' -424L'+(a+300)+' -380Z',C.cream,3);[[40,-404,-476],[62,-404,-520],[244,-404,-500]].forEach(function(q){p.cut('M'+(a+q[0]-8)+' '+q[1]+'C'+(a+q[0]+14)+' '+(q[2]+60)+' '+(a+q[0]-18)+' '+(q[2]+40)+' '+(a+q[0]+4)+' '+q[2]+'C'+(a+q[0]+22)+' '+(q[2]+40)+' '+(a+q[0])+' '+(q[2]+70)+' '+(a+q[0]+8)+' '+q[1]+'Z',C.ice,2)});g.restore();p.cut(box(X(120,140),-352,140,40,1.5),C.paper,4);p.text('FISH',X(190,0),-322,22,C.ink,0,.4)}
  if(what==='desk'){p.cut(box(X(-10,300),-150,300,150,2),C.cream,6);p.cut(box(X(-10,322),-172,322,26,2),C.ink,5);m=X(200,0);p.cut('M'+(m-30)+' -172C'+(m-28)+' -206 '+(m+28)+' -206 '+(m+30)+' -172Z',C.orange,3,14);p.cut(el(m,-203,6,6,6,.3),C.orange,2);p.cut(box(X(40,230),-560,230,250,2),C.ink,6);for(i=0;i<12;i++){var kx=X(66+(i%4)*52,24),ky=-536+Math.floor(i/3.99)*72;p.cut(box(kx,ky,24,30,1.5),i===5||i===10?C.orange:C.mid,2)}}
  g.restore();
  /* the floor itself, seen from the side */
  p.cut(box(side<0?-10:-14,0,PW+24,34,1.5),C.paper,5);p.cut(box(side<0?-10:-8,32,PW+18,12,1),C.grey,2)})}
/* what hangs where. two aquariums per hotel are placed by the rules, not here */
var WALL=[['desk','num'],['num','boss'],['win','num'],['num','ice'],['plant','num'],['num','door'],['boss','num'],['num','win']];
function hotel(world){var a=[];for(var i=0;i<world.top;i++){var w=WALL[i%8].slice(),t=world.route[i].tank;/* the tank hangs one floor up, so it comes down past the car */
   var up=i>0?world.route[i-1].tank:0;if(up){var s=up<0?0:1;if(w[s]==='num')w[1-s]='num';w[s]='tank'}var q=[wing(i,-1,w[0]),wing(i,1,w[1])];q.tank=up;a.push(q)}return a}
function build(){
 reseed(11);
 Object.keys(DRAW).forEach(function(n,i){var b=n==='case'?{h:200,w:170}:BIRD[n.replace(/\d/,'')],m=50;reseed(100+i);S[n]=sheet(-b.w/2-m,-b.h-m-10,b.w+m*2,b.h+m+24,K,DRAW[n]);if(n==='bell'||n==='big'||n==='pal0'){reseed(100+i);S[n+'HD']=sheet(-b.w/2-m,-b.h-m-10,b.w+m*2,b.h+m+24,3,DRAW[n])}});
 [['ink',C.ink],['blue',C.blue],['mid',C.mid],['grey',C.grey],['deep',C.deep]].forEach(function(c,i){['flat','side','wide','panic','shut'].forEach(function(t,j){reseed(300+i*9+j);S['f_'+c[0]+'_'+t]=sheet(-42,-30,84,80,c[0]==='ink'?3:K,function(p){eyes(p,c[1],t);beak(p,t)})});
  reseed(400+i);S['fl_'+c[0]]=sheet(-24,-14,48,100,c[0]==='ink'?3:K,function(p){p.cut('M-11 -4C-20 24 -18 58 -6 76C6 72 14 34 11 -4C6 -10 -6 -10 -11 -4Z',c[1],3,18)})});
 reseed(500);S.fl_bell=sheet(-24,-14,48,100,3,function(p){p.cut('M-12 -4C-17 20 -16 36 -13 50L13 50C15 34 14 16 11 -4C6 -10 -6 -10 -12 -4Z',C.orange,3,18);p.cut('M-14 46C-18 60 -14 76 0 78C14 76 18 60 14 46C6 42 -6 42 -14 46Z',C.paper,3,12)});
 S.foot=sheet(-26,-16,52,28,K,function(p){p.cut('M-19 1C-18 -13 16 -14 19 1Z',C.orange,2,12)});
 S.shade=sheet(-60,-14,120,28,1,function(p){p.g.fillStyle='rgba(8,18,36,.34)';p.g.beginPath();p.g.ellipse(0,0,52,8,0,0,7);p.g.fill()});
 S.pail=sheet(-50,-70,100,90,K,function(p){fish(p,-12,-34,.9,C.ice,0);p.cut('M4 -20L16 -52L4 -60L24 -58L36 -64L28 -48L22 -18Z',C.pale,2);p.cut('M-34 -22L34 -22L26 12L-26 12Z',C.paper,4);p.cut('M-32 -8L32 -8L30 0L-30 0Z',C.blue,0)});
 S.fish=sheet(-46,-26,92,52,K,function(p){fish(p,4,0,1,C.ice,0)});S.fishO=sheet(-60,-30,120,60,K,function(p){fish(p,6,0,1.4,C.orange,0)});
 S.glasses=sheet(-46,-26,92,52,K,function(p){p.cut(el(-17,1,21,19,9,.5).concat(el(-17,1,15,13,9,.3)),C.orange,2);p.cut(el(17,1,21,19,9,.5).concat(el(17,1,15,13,9,.3)),C.orange,2)});
 S.zz=[26,36,48].map(function(z){return word('Z',z,C.paper)});
 S.sweat=sheet(-14,-24,28,44,K,function(p){p.cut('M0 -18C8 -4 10 2 8 8C4 15 -4 15 -8 8C-10 2 -8 -4 0 -18Z',C.ice,2,9)});
 S.hat=sheet(-50,-64,100,84,3,function(p){p.cut('M-30 2L-26 -36C-10 -44 12 -44 27 -35L30 2C12 8 -12 8 -30 2Z',C.orange,4,20);p.cut('M-31 -8C-10 -2 12 -2 31 -8L31 5C12 11 -12 11 -31 5Z',C.paper,2)});
 /* ---- the car. (0,0) is the hook ---- */
 reseed(21);
 S.carBack=sheet(-430,-30,860,560,K,function(p){var i;
  p.cut('M-16 10L16 10L300 74L262 74L0 30L-262 74L-300 74Z',C.grey,4);
  p.cut(box(-390,80,780,410,1),C.ice,6);for(i=0;i<7;i++)p.cut(box(-368+i*112,92,54,390,1.5),C.pale,0);
  p.cut(box(-390,330,780,14,1.2),C.blue,4);p.cut(box(-390,452,780,34,1),C.blue,2);
  /* the sign nobody reads */
  p.cut(box(196,134,150,132,2.5),C.paper,5);p.text('MAX',271,184,38,C.ink,1,.7);p.text('4',271,250,54,C.orange,2,.5);
  p.cut(box(-346,134,150,132,2.5),C.ink,5);p.cut('M-271 156L-236 196L-256 196L-256 240L-286 240L-286 196L-306 196Z',C.paper,2)});
 S.pulpit=sheet(-90,240,180,130,K,function(p){p.cut('M-66 262L66 260L52 340L-52 340Z',C.ink,6);p.cut(box(-74,250,148,20,1.5),C.paper,4);p.cut(el(0,304,15,15,10,.6),C.orange,2)});
 S.carFront=sheet(-440,-40,880,600,K,function(p){
  p.cut(box(-412,480,824,38,1.5),C.blue,7);p.cut(box(-412,480,824,11,1),C.paper,2);
  p.cut('M-420 100L-408 58L408 57L420 100Z',C.blue,8);
  var s='M-420 94';for(var i=0;i<14;i++)s+='L'+(-420+i*60)+' 94C'+(-418+i*60)+' 124 '+(-362+i*60)+' 124 '+(-360+i*60)+' 94';/* awning */
  for(i=0;i<14;i++)p.cut('M'+(-420+i*60)+' 92C'+(-419+i*60)+' 126 '+(-361+i*60)+' 126 '+(-360+i*60)+' 92Z',i%2?C.paper:C.mid,3,14);
  p.cut(box(-90,54,180,34,2),C.paper,5);p.cut(box(-76,62,152,18,1),C.deep,0);
  p.cut(el(0,6,20,20,12,.5).concat(el(0,6,9,9,8,.3)),C.orange,4)});
 S.bubble=sheet(-20,-14,40,28,2,function(p){p.cut(el(0,0,13,7,7,.3),C.orange,0)});S.tick=sheet(-4,-14,8,28,2,function(p){p.cut(box(-1.5,-10,3,20,.3),C.paper,0)});
 S.door=sheet(-24,-10,48,404,K,function(p){p.cut(box(-14,0,28,384,1),C.paper,5);for(var i=0;i<8;i++)p.cut('M-14 '+(14+i*47)+'L14 '+(i*47+2)+'L14 '+(i*47+22)+'L-14 '+(34+i*47)+'Z',C.orange,0)});
 S.rope=sheet(-16,-6,32,412,K,function(p){p.cut(box(-6,-10,12,430,.8),C.cream,4);for(var i=0;i<14;i++)p.cut('M-6 '+(i*30)+'L6 '+(i*30-13)+'L6 '+(i*30-7)+'L-6 '+(i*30+6)+'Z',C.grey,0)});
 S.knot=sheet(-30,-26,60,52,K,function(p){p.cut(el(0,0,17,14,9,1.5),C.cream,4);p.cut('M-14 -6L12 4L10 9L-16 0Z',C.grey,0)});
 reseed(31);
 S.shaft=sheet(0,0,1160,FH,1,function(p){var g=p.g;var sh=C.deep,sd=mix(C.deep,C.ink,.45);g.fillStyle=sh;g.fillRect(0,0,1160,FH);[[90,46],[1020,46]].forEach(function(q){p.cut(box(q[0],-10,q[1],FH+20,.8),sd,5,24,1,.14)});p.cut(box(-10,120,1180,30,1.5),sd,5,24,1,.14);p.cut(box(-10,560,1180,30,1.5),sd,5,24,1,.14);
  [[260,300,120,70],[720,240,150,80],[430,700,130,70],[860,660,110,76],[230,800,90,60]].forEach(function(b){p.cut(box(b[0],b[1],b[2],b[3],3),mix(C.deep,C.blue,.28),2,24,1,.12)})});
 /* ---- the roof. x 0 = middle of the car, floor line y 0 ---- */
 reseed(41);
 S.roof=sheet(-960,-840,2700,1130,1,function(p){var g=p.g,i;g.fillStyle=C.dark;g.fillRect(-960,-840,2700,1130);p.cut('M-960 -470L-600 -640L-300 -480L60 -700L420 -500L760 -660L1160 -470L1500 -610L1740 -500L1740 300L-960 300Z',C.ink,6,40);
  p.cut(el(-560,-600,96,96,30,1.2),C.paper,10);
  p.cut('M-960 -300C-700 -400 -500 -330 -260 -290C0 -390 300 -380 560 -280C800 -360 1200 -380 1740 -300L1740 300L-960 300Z',mix(C.deep,C.blue,.55),8,50);
  for(i=0;i<46;i++){var x=-950+rnd()*2680,y=-830+rnd()*480;p.cut(el(x,y,2.5+rnd()*4,2.5+rnd()*4,5,.6),C.pale,0)}
  g.fillStyle=C.deep;g.fillRect(-560,0,1120,300);
  [[-980,420],[560,1200]].forEach(function(r){p.cut(box(r[0],0,r[1],300,1),C.blue,6);p.cut('M'+r[0]+' 26L'+r[0]+' -8C'+(r[0]+r[1]*.3)+' -22 '+(r[0]+r[1]*.7)+' -16 '+(r[0]+r[1])+' -5L'+(r[0]+r[1])+' 20C'+(r[0]+r[1]*.8)+' 44 '+(r[0]+r[1]*.6)+' 18 '+(r[0]+r[1]*.4)+' 34C'+(r[0]+r[1]*.2)+' 48 '+(r[0]+r[1]*.1)+' 24 '+r[0]+' 26Z',C.paper,5,30)});
  /* gantry the rope hangs from */
  p.cut(box(-600,-760,36,760,1.5),C.grey,6);p.cut(box(564,-760,36,760,1.5),C.grey,6);p.cut(box(-640,-790,1280,46,2),C.paper,8);
  /* sign: an arch over the tub */
  p.cut(box(704,-520,22,520,1.5),C.grey,5);p.cut(box(1274,-520,22,520,1.5),C.grey,5);p.cut(box(670,-590,660,124,3),C.paper,8);p.text('HOT TUB',1000,-498,70,C.orange,3,.7)});
 S.wheel=sheet(-60,-60,120,120,K,function(p){p.cut(el(0,0,48,48,16,.8),C.orange,6);p.cut(el(0,0,32,32,14,.6),C.ink,1);p.cut(box(-32,-6,64,12,.6),C.orange,0);p.cut(box(-6,-32,12,64,.6),C.orange,0)});
 S.tub=sheet(-330,-230,660,260,1,function(p){p.cut('M-300 -176L300 -176L272 0L-272 0Z',C.cream,8);for(var i=0;i<9;i++)p.cut('M'+(-262+i*62)+' -170L'+(-256+i*62)+' -170L'+(-232+i*56)+' -2L'+(-238+i*56)+' -2Z',C.grey,0);p.cut('M-296 -130L296 -130L292 -106L-292 -106Z',C.blue,3);p.cut('M-282 -48L282 -48L278 -24L-278 -24Z',C.blue,3);p.cut(box(-314,-192,628,24,2),C.paper,6)});
 S.water=sheet(-310,-60,620,240,1,function(p){var s='M-294 0';for(var i=0;i<6;i++){var x=-294+i*98;s+='C'+(x+30)+' -18 '+(x+68)+' 14 '+(x+98)+' 0'}p.cut(s.replace('M-294 0','M-290 0')+'L288 20L258 170L-258 170L-288 20Z',C.orange,3,16)});
 S.steam=[0,1,2].map(function(i){reseed(60+i);return sheet(-60,-150,120,170,1,function(p){p.cut('M-10 10C-50 -20 -40 -50 -8 -66C18 -80 14 -100 -6 -124C36 -120 50 -84 22 -62C-4 -42 -6 -24 22 6Z',C.pale,2,16)})});
 S.drop=sheet(-24,-34,48,64,1,function(p){p.cut('M0 -26C12 -6 16 6 12 14C6 24 -6 24 -12 14C-16 6 -12 -6 0 -26Z',C.orange,3,11)});
 S.duck=sheet(-60,-60,120,90,K,function(p){p.cut('M-40 -6C-20 6 0 -4 6 -20C2 -44 34 -48 36 -24C34 -14 34 0 28 10C14 22 -26 22 -36 8Z',C.paper,4,14);p.cut('M34 -28L52 -22L35 -16Z',C.orange,2);p.cut(el(24,-29,3.4,3.4,4,.1),C.dark,0)});
 /* ---- where they land: the hotel laundry ---- */
 reseed(51);
 S.laundry=sheet(0,0,1920,1080,1,function(p){var g=p.g;g.fillStyle=C.blue;g.fillRect(0,0,1920,1080);for(var i=0;i<10;i++)p.cut(box(20+i*204,-20,96,760,2),mix(C.blue,C.deep,.35),0);p.cut(box(-20,830,1960,280,2),C.deep,8);p.cut(box(-20,800,1960,40,2),C.ink,4);
  [[90,1],[1560,0]].forEach(function(q){var x=q[0];p.cut(box(x,430,270,390,3),C.pale,8);p.cut(box(x,430,270,66,2),C.paper,3);p.cut(el(x+135,650,94,94,26,1),C.grey,5);p.cut(el(x+135,650,70,70,22,1),C.dark,1);p.cut(q[1]?'M'+(x+76)+' 684C'+(x+100)+' 650 '+(x+150)+' 700 '+(x+194)+' 668C'+(x+190)+' 726 '+(x+90)+' 734 '+(x+76)+' 684Z':'M'+(x+80)+' 690C'+(x+120)+' 660 '+(x+160)+' 690 '+(x+192)+' 676C'+(x+180)+' 726 '+(x+100)+' 730 '+(x+80)+' 690Z',q[1]?C.orange:C.mid,2);p.cut(el(x+222,464,13,13,8,.5),C.orange,3);p.cut(box(x+30,452,96,22,1.5),C.mid,0)})});
 S.cartB=sheet(-480,-360,960,420,1,function(p){p.cut('M-440 -300L440 -300L400 -20L-400 -20Z',C.ink,5)});
 S.cartF=sheet(-500,-380,1000,460,1,function(p){p.cut(el(-330,20,28,28,14,.6),C.dark,4);p.cut(el(330,20,28,28,14,.6),C.dark,4);p.cut('M-452 -210C-300 -196 -160 -226 0 -206C160 -190 300 -224 452 -208L404 0L-404 0Z',C.paper,9,60);p.cut(box(-408,-22,816,24,2),C.grey,3);p.text('LAUNDRY',0,-72,70,C.blue,0,.6)});
 S.cloth=[C.ice,C.paper,C.pale].map(function(c,i){reseed(80+i);return sheet(-230,-90,460,190,1,function(p){p.cut('M-210 60C-190 -30 -120 -60 -40 -52C20 -82 110 -62 150 -30C196 -20 214 30 210 70Z',c,5,30)})});
 S.floorLine=null;
 /* ---- outside, for the opening ---- */
 reseed(71);
 S.outside=sheet(0,0,1920,2000,1,function(p){var g=p.g,i,j;g.fillStyle=C.dark;g.fillRect(0,0,1920,2000);for(i=0;i<60;i++)p.cut(el(rnd()*1920,rnd()*1500,2+rnd()*5,2+rnd()*5,5,.6),C.pale,0);p.cut(el(380,330,130,130,34,1.5),C.paper,10);
  p.cut('M0 1300L260 1080L520 1260L700 1160L960 1330L1260 1120L1500 1290L1720 1150L1920 1260L1920 2000L0 2000Z',C.ink,8,60);p.cut('M0 1560C300 1440 500 1540 900 1500C1300 1460 1500 1560 1920 1480L1920 2000L0 2000Z',C.deep,8,60);
  p.cut(box(690,560,540,1320,3),C.blue,14);p.cut(box(660,530,600,46,3),C.paper,8);for(i=0;i<8;i++)for(j=0;j<2;j++){var lit=(i===2&&j)||(i===5&&!j);p.cut(box(730+j*330,620+i*140,130,90,2),lit?C.orange:C.ink,3)}
  p.cut(box(930,576,60,1240,1.5),C.deep,3);
  p.cut('M900 1880L900 1790C920 1750 1000 1750 1020 1790L1020 1880Z',C.orange,4,20);
  p.cut('M0 1880C300 1840 600 1890 960 1868C1300 1846 1600 1890 1920 1860L1920 2000L0 2000Z',C.paper,10,60);
  p.cut(box(1262,760,24,620,2),C.grey,4);'HOTEL'.split('').forEach(function(c,k){p.cut(box(1290,740+k*128,118,118,3),C.paper,6);p.text(c,1349,840+k*128,78,C.ink,2,.8)});
  p.cut('M1010 530L1000 440L1220 440L1210 530Z',C.cream,8);p.cut(box(992,430,236,20,1.5),C.paper,4);p.cut('M1014 430C1050 416 1080 436 1110 428C1150 416 1180 436 1208 430L1208 434L1014 434Z',C.orange,2,14)});
 S.miniCar=sheet(-40,-60,80,90,2,function(p){p.cut(box(-1.5,-60,3,40,.2),C.cream,1);p.cut(box(-30,-20,60,42,1),C.ice,4);p.cut(box(-34,-26,68,9,1),C.ink,3);p.cut(box(-34,20,68,7,1),C.ink,3);[-18,0,17].forEach(function(x,i){p.cut(el(x,10,8,12,8,.4),i===1?C.blue:C.ink,1)})});
 /* ---- small things on glass ---- */
 S.okey=sheet(-60,-60,120,120,2,function(p){p.cut(el(0,0,48,48,16,.8),C.orange,6);p.text('OK',0,17,34,C.paper,2,.3)});
 S.keyL=sheet(-60,-60,120,120,2,function(p){p.cut(el(0,0,46,46,16,.8),C.paper,6);p.cut('M18 -24L-24 0L18 24Z',C.ink,2)});S.keyR=sheet(-60,-60,120,120,2,function(p){p.cut(el(0,0,46,46,16,.8),C.paper,6);p.cut('M-18 -24L24 0L-18 24Z',C.ink,2)});
 S.keyLo=sheet(-60,-60,120,120,2,function(p){p.cut(el(0,0,46,46,16,.8),C.orange,6);p.cut('M18 -24L-24 0L18 24Z',C.paper,2)});S.keyRo=sheet(-60,-60,120,120,2,function(p){p.cut(el(0,0,46,46,16,.8),C.orange,6);p.cut('M-18 -24L24 0L-18 24Z',C.paper,2)});
 S.tag=sheet(-90,-70,180,140,1,function(p){p.cut(box(-72,-54,144,108,3),C.paper,7)});
 S.tagW=sheet(-120,-60,240,120,1,function(p){p.cut(box(-104,-42,208,84,3),C.paper,7)});
 S.head=sheet(-34,-34,68,68,2,function(p){p.cut('M-22 24C-28 -20 -14 -26 0 -26C14 -26 28 -20 22 24Z',C.ink,2,12);p.cut(el(-8,-4,6,6,6,.2),C.paper,0);p.cut(el(8,-4,6,6,6,.2),C.paper,0);p.cut('M-6 5L6 5L0 13Z',C.orange,0)});
 S.panel=sheet(-460,-260,920,520,1,function(p){p.cut(box(-420,-220,840,440,4),C.paper,14)});
 S.pill=sheet(-190,-70,380,140,1,function(p){p.cut(box(-160,-46,320,92,3),C.orange,6)});S.pillOff=sheet(-190,-70,380,140,1,function(p){p.cut(box(-160,-46,320,92,3),C.ice,2)});
 S.strip=sheet(-330,-60,660,120,1,function(p){p.cut(box(-300,-38,600,76,3),C.ink,6)});
}
root.PAPER={C:C,S:S,BIRD:BIRD,build:build,hotel:hotel,word:word,sheet:sheet,box:box,el:el,mix:mix,reseed:reseed,eyes:eyes,beak:beak,DRAW:DRAW,FH:FH,PW:PW};
})(window);
