/* ONE MORE FITS - the show: pictures, keys and timing. The rules live in sim.js. */
(function(){
'use strict';
var cv=document.getElementById('c'),g=cv.getContext('2d'),A=window.PAPER,S=A.S,C=A.C,BIRD=A.BIRD,L=window.LIFT,R=L.RULE,KIND=L.KIND,snd=window.SND,word=A.word;
var FX=960,PY=320,FY=800;/* hook and floor on the screen */
var T=0,mode='load',t=0,w=null,wings=null,keyL=false,keyR=false,lastDir=0,over=null,pick=0,night=0,open=0,seenHow=false,seen={},label=null,fx=[],wipe=null,pile=null,roof=null,demo=null,shakeX=0,klonk=0,creakT=0,held=0,stepT=0;
try{open=Math.min(8,+(localStorage.getItem('omf_hotel')||0)||0)}catch(e){}night=open;
function clamp(v,a,b){return v<a?a:v>b?b:v}
function ease(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function pop(x){x=clamp(x,0,1);return x<1?1+.22*Math.sin(x*Math.PI)*(1-x)+(x-1)*(1-x):1}
function put(s,x,y,o){if(!s)return;if(!o){g.drawImage(s.c,x+s.x,y+s.y,s.w,s.h);return}g.save();g.translate(x,y);if(o.a!==undefined)g.globalAlpha=o.a;if(o.r)g.rotate(o.r);if(o.sx!==undefined)g.scale(o.sx,o.sy===undefined?o.sx:o.sy);g.drawImage(s.c,s.x,s.y,s.w,s.h);g.restore()}
var COL={big:'ink',nap:'blue',tour:'ink',mom:'ink',kid:'grey',eat:'deep',bell:'ink'};
/* a guest, feet at x,y. o: r lean, ph walking phase, amp, sq squeeze 0..1, face, look -1..1, fl/fr flippers, air, body width, hd */
function bird(kind,look,x,y,o){o=o||{};if(kind==='case'){g.save();g.translate(x,y);if(!o.air)put(S.shade,0,2,{sx:1.5,sy:1});put(S.case,0,0,{r:o.r||0});g.restore();return}
 var b=BIRD[kind],col=kind==='pal'?['ink','blue','mid'][look||0]:COL[kind],ph=o.ph||0,amp=o.amp||0,sq=o.sq||0,bw=o.bw||1,name=kind==='pal'?'pal'+(look||0):kind;
 g.save();g.translate(x,y);if(!o.air)put(S.shade,0,2,{sx:b.w*bw/92,sy:kind==='kid'?.5:1});if(o.r)g.rotate(o.r);
 var fs=kind==='kid'?.5:kind==='big'?1.5:1,sn=Math.sin(ph)*amp,j,up=o.air?6:0;
 for(j=-1;j<2;j+=2)put(S.foot,j*b.ft*bw,-Math.max(0,j*sn)*9*fs+up,{sx:fs,r:o.air?j*.4+Math.sin(T*19+j)*.35:0});
 g.translate(0,-Math.abs(sn)*4-3*fs);g.rotate(sn*.055);g.scale(1-sq*.42,1+sq*.16);
 var wob=o.air?Math.sin(T*24)*.5:0,fl=(o.fl===undefined?.16+Math.abs(sn)*.22:o.fl)+wob,fr=(o.fr===undefined?.16+Math.abs(sn)*.22:o.fr)-wob,flS=kind==='bell'?S.fl_bell:S['fl_'+col],k=b.fl;
 put(flS,-b.sh[0]*bw,b.sh[1],{r:fl,sx:k*(kind==='big'?1.35:1),sy:k});put(flS,b.sh[0]*bw,b.sh[1],{r:-fr,sx:-k*(kind==='big'?1.35:1),sy:k});
 put(S[name+(o.hd?'HD':'')]||S[name],0,0,bw!==1?{sx:bw,sy:1+(bw-1)*.08}:undefined);
 var fc=o.face||'flat';if(kind==='nap')fc='shut';if(kind==='big'&&fc!=='side')fc='flat';var lx=clamp(o.look||0,-1,1);
 put(S['f_'+col+'_'+fc],lx*7*b.fs,b.f*(1+(bw-1)*.08),{sx:b.fs*(lx<0&&fc==='side'?-1:1),sy:b.fs});
 if(kind==='mom')put(S.glasses,lx*7,b.f,{sx:1.02});
 if(kind==='eat'){var m=o.munch||0;put(S.pail,-4,-34,{sx:1,r:Math.sin(T*2)*.02});if(m>0)put(S.fish,lx*7,b.f+26-m*2,{r:1.5,sx:.8*Math.min(1,m*1.6)})}
 if(kind==='nap'&&!o.air){var q=(T*.45+x*.001)%1;for(j=0;j<3;j++){var z=(q+j*.33)%1;if(z<.9)put(S.zz[j],36+z*40,-206-z*76,{a:z<.15?z/.15:clamp((.9-z)*4,0,1),r:-.2+z*.3})}}
 if(o.sweat)put(S.sweat,b.w*.42,b.f-22,{sx:.8});
 g.restore()}
var isWalk=function(b){return Math.abs(b.v)>25};
function mood(W,b){var n=W.near;return n>.8?'panic':n>.5?'wide':'flat'}
/* the car with everybody in it. (0,0) = hook */
function car(W,o){o=o||{};var th=W.th,dir=W.dir;g.save();g.rotate(th);put(S.carBack,0,0);
 /* the bellhop on his little balcony, waving them about */
 var bf=W.near>.8||W.phase==='spill'?'panic':W.near>.5?'wide':dir?'side':'flat',pt=W.phase==='spill'?2.7:.2;
 bird('bell',0,0,330,{air:0,face:o.bell||bf,look:dir||(W.near>.5?Math.sign(th):Math.sin(T*.7)*.4),fl:dir<0?1.62+Math.sin(T*18)*.12:pt,fr:dir>0?1.62+Math.sin(T*18)*.12:pt,sweat:W.near>.45,r:-th*.4});
 put(S.pulpit,0,0);
 var men=W.men.slice().sort(function(a,b){var q=function(m){return(m.go?100:0)+(m.kind==='big'?0:m.kind==='case'?1:m.kind==='kid'?3:2)};return q(a)-q(b)||a.id-b.id});
 men.forEach(function(b){var f=mood(W,b),k=KIND[b.kind],lk=dir&&k.obey?dir:W.look&&k.obey?W.look:W.near>.5?Math.sign(th):Math.sin(T*.6+b.id*2)*.5;if(f==='flat'&&dir&&k.obey)f='side';if(W.look&&k.obey&&W.near<.5&&!dir)f='wide';
  var land=b.land>0?Math.sin(b.land/.35*Math.PI)*.14:0;
  bird(b.kind,b.look,b.x,R.h+(b.go?6:0),{r:b.kind==='case'?0:-th*(b.kind==='nap'?.85:.55)+(b.kind==='nap'?Math.sin(T*1.3)*.03:0),ph:T*(b.kind==='kid'?26:b.kind==='big'?9:16)+b.id,amp:k.v&&isWalk(b)&&b.vt?1:0,sq:Math.max(-.1,clamp(b.press*1.6,0,.5)-land*2),face:f,look:lk,bw:b.kind==='eat'?b.r/50:1,munch:b.kind==='eat'?clamp((b.eatT-1.2)*2,0,1):0,fl:W.near>.8&&k.obey?2.3+Math.sin(T*20+b.id)*.4:undefined,fr:W.near>.8&&k.obey?2.3+Math.cos(T*20+b.id)*.4:undefined,sweat:W.near>.62&&k.obey&&b.kind!=='big'})});
 var d=W.door;/* shutters come down from the roof */
 [-396,396].forEach(function(x){if(o.noDoor===Math.sign(x))return;var h=clamp(d,0,1);if(h>.03){g.save();g.beginPath();g.rect(x-30,92,60,392);g.clip();put(S.door,x,96-384*(1-h));g.restore()}});
 put(S.carFront,0,0);
 var bx=clamp(-th/W.limit(),-1,1)*62;put(S.tick,-20,71);put(S.tick,20,71);put(S.bubble,bx,71);
 g.restore()}
function rope(x,y,top){g.save();g.beginPath();g.rect(x-60,top,120,y-top+6);g.clip();for(var yy=y-406;yy>top-412;yy-=404)put(S.rope,x+shakeX*Math.sin(yy*.02+T*60),yy);g.restore()}
/* guests standing on a landing */
function line(q,fy,hopping){q.forEach(function(b){if((b.st==='hop'||b.st==='out')!==hopping)return;var sad=b.st==='sad',off=b.st==='off',mv=b.st==='wait'&&w.phase==='dock'&&w.nx<.35&&b.h===0;
  bird(b.kind,b.look,FX+b.x,fy-b.h,{air:b.st==='hop'||b.st==='out',ph:T*(b.kind==='big'?9:16)+b.id,amp:off?1:mv&&!b.block?.6:0,face:sad?(b.t<1.1?'wide':'flat'):b.st==='hop'?'wide':b.block?'side':'flat',look:off?b.side:-b.side*.8,fl:sad&&b.t<1.1?2.2:undefined,fr:sad&&b.t<1.1?2.2:undefined,bw:b.kind==='eat'?b.r/50:1})})}
function tagFor(b,x,y){if(!label||label.kind!==b.kind)return;var a=T-label.t;if(a>3.4)return;var k=a<.3?pop(a/.3)*Math.min(1,a/.12):a>3.2?(3.4-a)/.2:1,wd=word(label.text,34,C.ink);x=clamp(x,200,1720);g.save();g.translate(x,y-BIRD_H(b)-44);g.scale(k,k);g.rotate(-.03);put(S.tagW,0,0,{sx:(label.text.length*28+60)/208,sy:.78});put(wd,0,13);g.restore()}
function BIRD_H(b){return b.kind==='case'?200:BIRD[b.kind].h+(b.kind==='nap'?20:14)}
var NAME={big:'BIG GUY',nap:'ASLEEP',case:'LUGGAGE',mom:'MOM + 3',eat:'STILL EATING'};
/* ---------------- the shaft ---------------- */
function hotel(W){var fy=FY+W.y,i,f,top=W.floor>=W.top||W.phase==='roof';
 g.fillStyle=C.dark;g.fillRect(0,0,1920,1080);
 for(i=1;i>=-1;i--){f=W.floor+i;if(f<W.top)put(S.shaft,FX-580,fy-i*A.FH-A.FH)}
 for(i=1;i>=-1;i--){f=W.floor+i;var y=fy-i*A.FH;if(f===W.top){put(S.roof,FX,y);continue}if(f>W.top)continue;if(f>=0){put(wings[f][0],0,y);put(wings[f][1],1920-A.PW,y);if(wings[f].tank)swim(wings[f].tank,y)}else{g.fillStyle=C.ink;g.fillRect(0,y-A.FH+44,400,A.FH);g.fillRect(1520,y-A.FH+44,400,A.FH)}}
 return fy}
/* the famous fish. it has seen worse */
function swim(sd,y){var u=(T*.11)%1,d=u<.5?1:-1,k=u<.5?u*2:2-u*2,x=(sd<0?44:1920-44-292)+62+168*(.5-.5*Math.cos(k*Math.PI)),turn=clamp(Math.sin(u*Math.PI*2)*9,-1,1);put(S.fishO,x,y-446+Math.sin(T*1.7)*14,{sx:turn===0?.05:turn,sy:1});for(var i=0;i<3;i++){var z=(T*.32+i*.33)%1;put(S.bead,x+d*34+i*5,y-452-z*84,{sx:.5+z*.5,a:z<.86?.9:0})}}
function world(){var fy=hotel(w),py=PY+w.bob,near=w.floor===w.top-1||w.floor>=w.top;
 line(w.wait,fy,false);if(w.nextQ)line(w.nextQ,fy-A.FH,false);
 var topY=near?(w.floor>=w.top?fy:fy-A.FH)-742:-20;rope(FX,py,Math.max(-20,topY));if(near)put(S.wheel,FX,topY,{r:-w.y*.02-w.floor});
 g.save();g.translate(FX,py);car(w);g.restore();
 line(w.wait,fy,true);
 w.drops.forEach(function(b){if(b.y>900)return;var h=b.kind==='case'?180:BIRD[b.kind].h;g.save();g.translate(FX+b.x,py+b.y-h*.45);g.rotate(b.rot);bird(b.kind,b.look,0,h*.45,{air:1,face:'panic',fl:2.3,fr:2.3,bw:b.kind==='eat'?b.r/50:1});g.restore()});
 if(label&&T-label.t<3.4){var hit=null,hx=0,hy=0;w.men.forEach(function(b){if(b.kind===label.kind){hit=b;var p=w.at(b.x);hx=FX+p.x;hy=py+p.y}});w.wait.forEach(function(b){if(b.kind===label.kind&&b.st!=='off'&&b.st!=='out'){hit=b;hx=FX+b.x;hy=fy-b.h}});if(hit)tagFor(hit,hx,hy)}
 fx.forEach(function(f){var a=(T-f.t)/f.d;if(a<1)put(f.s,f.x,f.y-a*(f.up||0),{sx:(f.z||1)*(a<.2?.6+a*2.2:1),a:a>.7?(1-a)/.3:1,r:f.r||0})});}
function hud(){var n=Math.min(w.floor+1,w.top);put(S.tag,512,128);put(word(String(n)+'/'+w.top,46,C.ink),512,146);var c=0;w.men.forEach(function(b){c+=KIND[b.kind].n});put(S.tag,1408,128);put(S.head,1374,129,{sx:.95});put(word(String(c),46,C.ink),1436,146);
 var y=982;
 if(w.phase==='dock'&&w.allIn()&&w.t>.9){var k=1+.05*Math.sin(T*6);held+=1;put(S.okey,FX-72,y,{sx:k});put(word('SHUT',46,C.paper),FX+70,y+18)}
 else if(w.floor===0&&night===0&&w.phase!=='spill'&&(w.phase==='climb'||w.men.length)){put(w.dir<0?S.keyLo:S.keyL,FX-62,y,{sx:w.dir<0?1.1:1});put(w.dir>0?S.keyRo:S.keyR,FX+62,y,{sx:w.dir>0?1.1:1})}}
/* ---------------- first page ---------------- */
var crew=null;
function packed(){var W=new L.World(0,3);W.wait=[];W.door=1;W.men=[['tour',0,-330],['pal',1,-248],['nap',0,-152],['pal',0,-54],['kid',0,14],['kid',0,58],['mom',0,134],['big',0,280]].map(function(a){var b=W.make(a[0],a[1],a[2]);b.home=a[2];return b});return W}
function splash(){if(!crew)crew=packed();g.fillStyle=C.blue;g.fillRect(0,0,1920,1080);put(S.splashBack,0,0);
 var a=Math.sin(T*1.1);crew.th=.055+a*.075;crew.om=0;crew.near=clamp(Math.abs(crew.th)/.2,0,.9);crew.dir=0;crew.men.forEach(function(b){b.x=b.home+a*7;b.press=.12+.08*a;b.v=0});
 rope(1386,232,-20);g.save();g.translate(1386,232);g.scale(1.06,1.06);car(crew);g.restore();
 put(S.title,490,14);
 var y=930,k=1+.035*Math.sin(T*4);put(S.okey,300,y,{sx:k*1.12});put(word('START',66,C.paper),540,y+25);
 if(open>0){put(S.keyL,1186,y+20,{sx:.62,a:night>0?1:.35});put(S.keyR,1586,y+20,{sx:.62,a:night<open?1:.35});put(word('HOTEL '+(night+1),46,C.paper),1386,y+38)}}
/* ---------------- opening: three cuts ---------------- */
var CUT={c1:3.2,c2:2.3,c3:3.4,how:9};
function c1(){var e=ease((t-.3)/2.3),y=-920*(1-e);put(S.outside,0,y);var cy=1560-e*860;g.fillStyle=C.cream;g.fillRect(958,y+576,4,cy-576-40);put(S.miniCar,960,y+cy,{r:Math.sin(T*3)*.06,sx:1.25});for(var i=0;i<3;i++){var z=(T*.4+i*.34)%1;put(S.steam[i],1050+i*62,y+430-z*60,{a:.8*Math.sin(z*Math.PI),sx:.75+z*.3})}}
function c2(){put(S.dingBack,0,0);var on=t>.75;g.save();g.translate(960,900);g.scale(1.14,1.14);[['tour',0,300],['pal',1,520],['nap',0,730],['big',0,1010],['mom',0,1300],['kid',0,1420],['kid',0,1500],['eat',0,1660]].forEach(function(a,i){var d=on?pop((t-.75)*5-i*.05):1;bird(a[0],a[1],(a[2]-960)*.99,0,{look:on?0:-1,face:on?'wide':'side',sq:on&&t<1?-.06*Math.sin((t-.75)*12):0,r:0})});g.restore();if(on)put(word('DING',250,C.paper),960,370,{sx:pop((t-.75)*4)*Math.min(1,(t-.75)*9)})}
function c3(){g.fillStyle=C.mid;g.fillRect(0,0,1920,1080);put(S.maxBack,0,0);var k=ease((t-1)/1.1),bx=1920+420-k*1020,bell=700-k*430,sq=ease((t-1.55)/.5);
 bird('bell',0,bell,1300,{hd:1});g.save();g.translate(bell,1330);g.scale(4.1*(1-sq*.38),4.1*(1+sq*.08));bird('bell',0,0,0,{hd:1,face:t>2.2?'flat':t>1?'side':'flat',look:t>1&&t<2.4?1:0,fl:.2+sq*.1,fr:.2});g.restore();
 g.save();g.translate(bx,1420);g.scale(3.7,3.7);bird('big',0,0,0,{hd:1,look:-.9,face:'side',ph:t*11,amp:k<1&&k>0?1:0});g.restore();
 if(t>2.35)put(word('SURE.',150,C.paper),880,250,{sx:pop((t-2.35)*5)*Math.min(1,(t-2.35)*9),r:-.05})}
/* ---------------- how to play: the real lift, played by itself ---------------- */
function demoReset(){var a=new L.World(0,9);a.phase='climb';a.t=0;a.kt=99;a.wait=[];a.nextQ=[];a.route[0].tank=0;a.men=[['pal',0,120],['pal',1,216],['pal',2,312]].map(function(q){return a.make(q[0],q[1],q[2])});a.floor=3;a.route[3].tank=0;var b=new L.World(0,4);b.door=0;b.wait=[{kind:'pal',look:2,side:1,x:R.edge+60,r:48,st:'wait',t:0,h:0,id:77,gap:.5}];b.men=[b.make('pal',0,-190),b.make('pal',1,-70)];b.nx=1.1;demo={a:a,b:b,t:0,y:0,ok:0}}
function demoStep(dt){var a=demo.a,b=demo.b;demo.t+=dt;var e=a.th+a.om*.4+a.torque()/a.men.reduce(function(s,m){return s+m.m},3)/900;a.dir=demo.t<.9?0:Math.abs(e)>.05?-Math.sign(e):0;a.y=0;a.vy=0;a.ev.length=b.ev.length=0;for(var i=0;i<2;i++){a.step(dt/2);a.kt=99;a.y=0;a.men.forEach(function(m){m.ft=9});if(!demo.up){b.step(dt/2)}else{b.step(dt/2);b.kt=99;b.y=0}}
 if(!demo.ok&&b.allIn()&&b.t>2.4&&Math.abs(b.th)<.07&&b.shut()){demo.ok=demo.t;demo.up=1;b.nextQ=[]}if(b.phase==='climb'){demo.y+=(demo.y<30?60:190)*dt;b.men.forEach(function(m){m.ft=9})}if(demo.t>5.6)demoReset()}
function how(){var a=demo.a,b=demo.b;g.fillStyle=C.blue;g.fillRect(0,0,960,1080);g.fillStyle=C.mid;g.fillRect(960,0,960,1080);put(S.howBack,0,0);
 var z=.74;g.save();g.beginPath();g.rect(0,0,960,1080);g.clip();rope(480,230,-20);g.save();g.translate(480,230);g.scale(z,z);car(a);g.restore();g.restore();
 put(a.dir<0?S.keyLo:S.keyL,410,800,{sx:a.dir<0?1.45:1.25});put(a.dir>0?S.keyRo:S.keyR,550,800,{sx:a.dir>0?1.45:1.25});put(word('KEEP IT LEVEL',58,C.paper),480,955);
 g.save();g.beginPath();g.rect(960,0,960,1080);g.clip();var y=230-demo.y;rope(1440,y,-20);var ky=230+R.h*z;put(S.howLand,1440+R.edge*z,ky);b.wait.forEach(function(q){if(q.st==='wait')bird2(q,z,ky)});g.save();g.translate(1440,y);g.scale(z,z);car(b);g.restore();b.wait.forEach(function(q){if(q.st==='hop')bird2(q,z,ky)});g.restore();
 var on=demo.ok&&demo.t-demo.ok<.5;put(S.okey,1440,800,{sx:on?1.6:1.32});put(word('SHUT THE DOORS',58,C.ink),1440,955)}
function bird2(q,z,ky){g.save();g.translate(1440+q.x*z,ky-q.h*z);g.scale(z,z);bird(q.kind,q.look,0,0,{air:q.st==='hop',look:-1,face:q.st==='hop'?'wide':'side'});g.restore()}
/* ---------------- the laundry: everybody lands softly ---------------- */
var SAY=['ONE TOO MANY','SO CLOSE','IT WAS THE FISH','NOBODY SAW THAT','TAKE THE STAIRS','NICE AND LEVEL','GRAVITY 1 - US 0'];
function pileStart(){var a=w.men.concat(w.drops.filter(function(d){return d.spill!==0}));a=a.map(function(b){return{kind:b.kind,look:b.look,r:b.r,ate:b.ate,m:KIND[b.kind].m}});a.sort(function(p,q){return p.m-q.m});var y=-80;pile={say:SAY[(w.spills*3+w.floor)%SAY.length],b:a.map(function(b,i){var rr=b.kind==='big'?122:b.kind==='case'?88:b.kind==='kid'?32:b.kind==='eat'?b.r*1.15:60;y-=rr*1.7+60;return{kind:b.kind,look:b.look,bw:b.kind==='eat'?b.r/50:1,R:rr,x:(i%2?1:-1)*(40+((i*97)%190)),y:y,vx:0,vy:500,a:(i*2.4)%6.28,w:((i%3)-1)*2.5+1,hit:0}}),hat:{x:20,y:y-1500,vy:0,on:0,r:0}}}
function pileStep(dt){var b=pile.b,i,j,s,n=3,h=dt/n;for(s=0;s<n;s++){b.forEach(function(p){p.vy+=2300*h;p.x+=p.vx*h;p.y+=p.vy*h;p.a+=p.w*h;var fl=-165-p.R;if(p.y>fl){if(p.vy>260&&!p.hit){p.hit=1;snd.flump(p.R/60)}p.y=fl;p.vy*=-.18;p.vx*=.86;p.w*=.86}var wl=(p.y>-420?372:430)-p.R*.94;if(Math.abs(p.x)>wl){p.x=wl*Math.sign(p.x);p.vx*=-.2}});
  for(i=0;i<b.length;i++)for(j=i+1;j<b.length;j++){var p=b[i],q=b[j],dx=q.x-p.x,dy=q.y-p.y,d=Math.sqrt(dx*dx+dy*dy)||1,m=(p.R+q.R)*.9-d;if(m>0){dx/=d;dy/=d;var mp=p.R*p.R,mq=q.R*q.R,mt=mp+mq;p.x-=dx*m*mq/mt*.6;p.y-=dy*m*mq/mt*.6;q.x+=dx*m*mp/mt*.6;q.y+=dy*m*mp/mt*.6;var rv=(q.vx-p.vx)*dx+(q.vy-p.vy)*dy;if(rv<0){if(rv<-300&&!q.hit){q.hit=1;snd.flump(q.R/60)}var im=-rv*1.12;p.vx-=dx*im*mq/mt;p.vy-=dy*im*mq/mt;q.vx+=dx*im*mp/mt;q.vy+=dy*im*mp/mt}p.w=p.w*.97+(p.vx/p.R)*.03;q.w=q.w*.97+(q.vx/q.R)*.03;p.vx*=.992;q.vx*=.992}}
  b.forEach(function(p){if(p.hit){p.w*=.985}})}
 var H=pile.hat;if(!H.on){H.vy+=1500*dt;H.vy=Math.min(H.vy,900);H.y+=H.vy*dt;H.r=Math.sin(t*5)*.3;var topY=-220;b.forEach(function(p){if(Math.abs(p.x-H.x)<p.R*.9)topY=Math.min(topY,p.y-Math.sqrt(Math.max(0,p.R*p.R-(p.x-H.x)*(p.x-H.x)))*1.05)});if(H.y>topY&&t>1.2){H.y=topY;H.on=1;H.r=.12;snd.squeak()}}}
function pileDraw(){put(S.laundry,0,0);var ox=960,oy=880;g.save();g.translate(ox,oy);put(S.cartB,0,0);put(S.cloth[1],-150,-190,{});put(S.cloth[0],170,-180,{});
 g.save();g.beginPath();g.moveTo(-960,-2000);g.lineTo(960,-2000);g.lineTo(960,-214);g.lineTo(436,-214);g.lineTo(396,-8);g.lineTo(-396,-8);g.lineTo(-436,-214);g.lineTo(-960,-214);g.closePath();g.clip();
 pile.b.forEach(function(p){var h=p.kind==='case'?190:BIRD[p.kind].h;g.save();g.translate(p.x,p.y);g.rotate(p.a);bird(p.kind,p.look,0,h*.47,{air:1,face:Math.abs(p.vy)>90&&t<2.6?'panic':p.kind==='kid'?'flat':'flat',fl:.9,fr:1.2,bw:p.bw});g.restore()});
 put(S.cloth[2],-210,-120,{r:.1});put(S.cloth[0],190,-110,{r:-.08});put(S.hat,pile.hat.x,pile.hat.y,{r:pile.hat.r});g.restore();
 put(S.cartF,0,0);g.restore();
 var k=Math.min(1,t*6)*pop(t*3);put(S.sayBack,960,150,{sx:k});put(word(pile.say,84,C.paper),960,180,{sx:k});
 if(t>.9){var z=1+.04*Math.sin(T*5);put(S.okey,840,985,{sx:z});put(word('AGAIN',50,C.paper),1012,1004)}}
/* ---------------- the roof ---------------- */
var TUB=1000,WAT=-214;
function roofStart(){w.dir=0;w.men.forEach(function(b){b.go=0});roof={go:.8,run:[],cam:0,water:0,end:0,drops:[],duck:null,n:w.men.length,last:null,boom:0};snd.win()}
function roofStep(dt){var r=roof;r.cam+=(440-r.cam)*Math.min(1,dt*1.3);for(var i=0;i<2;i++)w.step(dt/2);w.ev.forEach(sound);w.ev.length=0;
 r.go-=dt;if(r.go<0&&!w.men.some(function(b){return b.go})&&w.men.length){var b=w.roofGo();r.go=b.kind==='kid'?.12:.34;if(w.men.length===1&&b.kind==='big'&&!r.pause){b.go=0;r.pause=1;r.go=1.1}}
 for(i=w.wait.length-1;i>=0;i--){var q=w.wait[i];if(q.side>0&&q.st==='off'){w.wait.splice(i,1);var n=r.run.length,c=q.kind==='big'?0:((n*2)%7-3)*74+(n>6?37:0);r.run.push({kind:q.kind,look:q.look,x:q.x,y:0,st:'run',to:TUB+c,v:q.kind==='big'?340:470,t:0,bw:q.kind==='eat'?q.r/50:1,row:n%2,id:n})}}
 r.run.forEach(function(b){b.t+=dt;var h=b.kind==='case'?200:BIRD[b.kind].h,rest=WAT+h-(b.kind==='kid'?46:b.kind==='big'?190:102)+(b.row?10:0);
  if(b.st==='run'){b.x+=b.v*dt;if(b.x>650){b.st='fly';b.t=0;b.x0=b.x;b.T=b.kind==='big'?.95:.62;b.up=b.kind==='big'?470:270;snd.hop(KIND[b.kind].m)}}
  else if(b.st==='fly'){var u=Math.min(1,b.t/b.T);b.x=b.x0+(b.to-b.x0)*u;b.y=rest*u-Math.sin(u*Math.PI)*b.up;if(u===1){b.st='in';b.t=0;b.y=rest;snd.splash(KIND[b.kind].m);for(var k=0;k<(b.kind==='big'?34:7);k++)r.drops.push({x:b.x+(Math.random()-.5)*(b.kind==='big'?480:90),y:WAT,vx:(Math.random()-.5)*(b.kind==='big'?1300:420),vy:-(b.kind==='big'?500+Math.random()*900:250+Math.random()*320),z:.5+Math.random()*.7});
     if(b.kind==='big'){r.boom=T;r.empty=1;r.run.forEach(function(o){if(o!==b){o.st='up';o.vy=-(820+((o.id*173)%420));o.w=((o.id%2)*2-1)*(3.2);o.a=0}});r.duck={x:TUB+8,y:WAT-60,vy:-1500}}}}
  else if(b.st==='up'){b.vy+=2100*dt;b.y+=b.vy*dt;b.a+=b.w*dt;var low=-22+(b.row?8:0)+(b.kind==='kid'?-152:h<200||b.kind==='case'?-70:-50)+(b.kind==='big'?30:0);if(b.y>low&&b.vy>0){b.y=low;b.a=0;b.st='sat';snd.flump(.6)}}
  else if(b.st==='in'&&b.kind==='big'&&r.empty)b.y+=((-104)-b.y)*Math.min(1,dt*6)});
 r.drops=r.drops.filter(function(d){d.vy+=1900*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;return d.y<20});
 if(r.empty)r.water+=(150-r.water)*Math.min(1,dt*3.2);
 if(r.duck&&!r.duck.on){var bg=r.run.filter(function(b){return b.kind==='big'})[0],hy=bg.y-316;r.duck.vy+=1700*dt;r.duck.y+=r.duck.vy*dt;if(r.duck.vy>0&&r.duck.y>hy){r.duck.on=1;snd.squeak()}}if(r.duck&&r.duck.on){bg=r.run.filter(function(b){return b.kind==='big'})[0];r.duck.y=bg.y-318}
 var idle=!w.men.length&&r.run.every(function(b){return b.st==='in'||b.st==='sat'})&&(!r.duck||r.duck.on);if(idle)r.end+=dt;
 if(r.end>.7&&!r.won){r.won=1;if(night>=open&&open<8){open=night+1;try{localStorage.setItem('omf_hotel',open)}catch(e){}}}}
function roofDraw(){var r=roof,cx=FX-r.cam,sh=T-r.boom<.5&&r.boom?Math.sin(T*80)*12*(1-(T-r.boom)*2):0;g.save();g.translate(0,sh);put(S.roof,cx,FY);var py=PY+w.bob;rope(cx,py,FY-742);put(S.wheel,cx,FY-742);
 g.save();g.translate(cx,py);car(w,{bell:r.empty?'flat':undefined});g.restore();
 g.save();g.translate(cx,FY);
 w.wait.forEach(function(b){bird(b.kind,b.look,b.x,-b.h,{air:1,look:1})});
 var pause=r.pause&&!r.empty,inn=function(b){return b.st==='in'||b.st==='sat'||b.st==='up'};
 r.run.filter(inn).sort(function(a,b){return(a.kind==='big'?0:1)-(b.kind==='big'?0:1)||a.row-b.row||a.id-b.id}).forEach(function(b){var h=b.kind==='case'?190:BIRD[b.kind].h,bobb=b.st==='in'&&!r.empty?Math.sin(T*2.2+b.id)*5:0;if(b.st==='up'){g.save();g.translate(b.x,b.y-h/2);g.rotate(b.a);bird(b.kind,b.look,0,h/2,{air:1,face:'panic',fl:2.4,fr:2.4,bw:b.bw});g.restore()}else bird(b.kind,b.look,b.x,b.y+bobb,{air:0,face:pause?'wide':'flat',look:pause?-1:0,bw:b.bw})});
 g.save();g.beginPath();g.moveTo(TUB-310,WAT-40);g.lineTo(TUB+310,WAT-40);g.lineTo(TUB+290,WAT+30);g.lineTo(TUB+262,-6);g.lineTo(TUB-262,-6);g.lineTo(TUB-290,WAT+30);g.closePath();g.clip();if(r.water<140)put(S.water,TUB+Math.sin(T*1.4)*6,WAT+r.water);g.restore();put(S.tub,TUB,0);
 if(r.duck)put(S.duck,r.duck.x,r.duck.y,{r:r.duck.on?0:T*7});
 r.run.filter(function(b){return!inn(b)}).forEach(function(b){bird(b.kind,b.look,b.x,b.y,{air:b.st==='fly',ph:T*17,amp:1,look:1,face:'flat',bw:b.bw,fl:b.st==='fly'?2:undefined,fr:b.st==='fly'?2:undefined})});
 r.drops.forEach(function(d){put(S.drop,d.x,d.y,{sx:d.z,r:Math.atan2(d.vx,-d.vy)})});
 if(!r.empty)for(var i=0;i<3;i++){var z=(T*.35+i*.34)%1;put(S.steam[i],TUB-150+i*150,WAT-10-z*110,{a:.75*Math.sin(z*Math.PI),sx:.8+z*.4})}
 g.restore();g.restore();
 if(r.end>.7){var a=r.end-.7,all=w.done,k=Math.min(1,a*5);var head=w.spills===0&&all===w.total?'PERFECT. SOMEHOW.':all===0?'JUST YOU, THEN.':all===w.total?'EVERYBODY FITS':w.spills<3?'CLOSE ENOUGH':'WELL. WE ARE HERE.';
  g.save();g.translate(0,(1-ease(k))*300);put(S.resBack,960,958);var lft=function(s,z,c,x,y){var q=word(s,z,c);put(q,x+(q.w-z*.7)/2,y)};lft(head,58,C.ink,132,950);put(S.head,152,1000,{sx:.9});lft(all+'/'+w.total,38,C.ink,188,1015);lft('SPILLS '+w.spills,38,w.spills?C.orange:C.ink,400,1015);
  if(a>.5){var zz=1+.04*Math.sin(T*5);put(S.okey,1330,964,{sx:zz});put(word('HOTEL '+(Math.min(night+1,8)+1),52,C.ink),1560,983)}g.restore()}}
/* ---------------- flow ---------------- */
function go(m){mode=m;t=0;if(m==='how')demoReset();if(m==='splash'){snd.quiet();w=null}}
function startHotel(){w=new L.World(night,Date.now()%100000);wings=A.hotel(w);label=null;fx=[];go('play');snd.play();onDock()}
function afterIntro(){seenHow=true;startHotel()}
function wiped(fn){if(wipe)return;wipe={t:0,fn:fn};}
function onDock(){if(!w.wait.length)return;w.wait.forEach(function(b){if(NAME[b.kind]&&!seen[b.kind]){seen[b.kind]=1;label={kind:b.kind,text:NAME[b.kind],t:T}}})}
function sound(e){switch(e.k){case'ding':snd.ding();if(mode==='play')onDock();break;case'thud':snd.thud(e.m);if(e.m>3)fx.push({s:word('THUD',64,C.orange),x:FX+(e.x>0?300:-300),y:930,t:T,d:.7,up:20,r:-.06});break;case'hop':snd.hop(e.m);break;case'bump':snd.bump(e.v);break;case'step':snd.step(e.m);break;case'shut':snd.shut();break;case'go':snd.go();break;
 case'kick':snd.kick(e.v);klonk=T;fx.push({s:word('KLONK',34+e.v*170,C.orange),x:FX+(Math.random()<.5?-190:190),y:300,t:T,d:.6,up:24,r:(Math.random()-.5)*.3});break;
 case'munch':snd.munch();break;case'spill':snd.spill();snd.quiet();break;case'plop':snd.plop(e.m);break;case'oops':snd.oops();fx.push({s:word('OOPS',64,C.paper),x:FX+(w.th>0?420:-420),y:900,t:T,d:.9,up:60});break}}
function step(dt){T+=dt;if(wipe){wipe.t+=dt;if(wipe.fn&&wipe.t>.32){var f=wipe.fn;wipe.fn=null;f()}if(wipe.t>.72)wipe=null}
 if(over)return;t+=dt;shakeX=T-klonk<.35?(1-(T-klonk)/.35)*5:0;fx=fx.filter(function(f){return T-f.t<f.d});
 if(CUT[mode]){if(mode==='c2'&&t>.75&&t-dt<=.75)snd.ding();if(mode==='c3'){if(t>1.6&&t-dt<=1.6){snd.thud(5);snd.squeak()}if(t>2.35&&t-dt<=2.35)snd.tick()}if(mode==='how')demoStep(dt);if(t>CUT[mode]&&!wipe){if(mode==='how')wiped(afterIntro);else{var n={c1:'c2',c2:'c3',c3:'how'}[mode];if(n==='how')wiped(function(){go('how')});else go(n)}}}
 else if(mode==='play'){w.dir=w.phase==='spill'?0:(keyL&&keyR?lastDir:keyL?-1:keyR?1:0);
  var sub=2;for(var i=0;i<sub;i++)w.step(dt/sub);w.ev.forEach(sound);w.ev.length=0;snd.music(w.near);
  if(w.near>.6&&w.phase!=='spill'){creakT-=dt;if(creakT<0){creakT=.42-.2*w.near;snd.creak(w.near)}}
  if(w.dir||w.look){stepT-=dt;if(stepT<0&&w.men.length){stepT=.13;snd.step(1+Math.random())}}
  if(w.phase==='spill'&&!w.men.length&&w.t>1.7&&!wipe)wiped(function(){pileStart();go('pile')});if(w.phase==='spill'&&w.t>4&&!wipe)wiped(function(){pileStart();go('pile')});
  if(w.phase==='roof'){roofStart();snd.quiet();go('roof')}}
 else if(mode==='pile')pileStep(dt);
 else if(mode==='roof')roofStep(dt)}
function draw(){g.setTransform(1,0,0,1,0,0);
 if(mode==='splash')splash();else if(mode==='c1')c1();else if(mode==='c2')c2();else if(mode==='c3')c3();else if(mode==='how')how();else if(mode==='play'){world();hud()}else if(mode==='pile')pileDraw();else if(mode==='roof')roofDraw();
 if(CUT[mode]&&mode!=='how'&&t>.5){put(S.okey,1770,104,{sx:.6});put(word('SKIP',30,C.paper),1684,115)}
 if(over)overlay();
 if(wipe){var k=wipe.t<.32?ease(wipe.t/.3):ease((.72-wipe.t)/.36);put(S.gateL,-980+980*k,0);put(S.gateR,1940-980*k,0)}}
function overlay(){g.fillStyle='rgba(10,20,38,.72)';g.fillRect(0,0,1920,1080);put(S.panel,960,540);put(word(over==='pause'?'HOLD THE DOOR':'LEAVING?',68,C.ink),960,470);
 var a=over==='pause'?['RESUME','QUIT']:['STAY','LEAVE'];a.forEach(function(s,i){var x=960+(i?190:-190);put(pick===i?S.pill:S.pillOff,x,630,{sx:pick===i?1.06:.96});put(word(s,46,pick===i?C.paper:C.ink),x,648)})}
function ok(){snd.start();if(wipe)return;if(over){snd.ok();var o=over,p=pick;over=null;snd.wake();if(o==='pause'){if(p)wiped(function(){go('splash')});}else if(p){try{window.close()}catch(e){}}return}
 if(mode==='splash'){snd.ok();if(seenHow)wiped(startHotel);else wiped(function(){go('c1')})}
 else if(mode==='c1'||mode==='c2'||mode==='c3'){if(t>.25)wiped(function(){go('how')})}
 else if(mode==='how'){if(t>.7)wiped(afterIntro)}
 else if(mode==='play'){if(w.phase==='dock'&&!w.shut())snd.tick();else if(w.phase==='spill'&&w.t>.9)wiped(function(){pileStart();go('pile')})}
 else if(mode==='pile'){if(t>.9){snd.ok();wiped(function(){w.retry();label=null;fx=[];go('play');snd.play()})}}
 else if(mode==='roof'){if(roof.end>1.2){snd.ok();night=Math.min(night+1,8);wiped(startHotel)}}}
function back(){snd.start();if(wipe)return;if(over){over=null;snd.wake();return}if(mode==='splash'){over='exit';pick=0}else if(mode==='play'){over='pause';pick=0;keyL=keyR=false}else if(mode!=='load')wiped(function(){go('splash')})}
function side(d){if(over){if((d>0?1:0)!==pick){pick=d>0?1:0;snd.tick()}return}if(mode==='splash'&&open>0){var n=clamp(night+d,0,open);if(n!==night){night=n;snd.tick()}}else if(mode==='play'&&w.phase!=='spill')snd.whistle()}
addEventListener('keydown',function(e){var k=e.keyCode;if(k===37||k===39||k===13||k===32||k===461||k===27||k===38||k===40)e.preventDefault();
 if(k===37||k===39){var d=k===37?-1:1;if(d<0?!keyL:!keyR){if(d<0)keyL=true;else keyR=true;lastDir=d;snd.start();side(d)}}
 else if((k===13||k===32)&&!e.repeat)ok();else if((k===461||k===27)&&!e.repeat)back()});
addEventListener('keyup',function(e){if(e.keyCode===37)keyL=false;if(e.keyCode===39)keyR=false});
/* a finger or the pointer remote: left half, right half; the bottom middle is OK */
function at(e){var r=cv.getBoundingClientRect(),k=Math.min(r.width/1920,r.height/1080);return{x:(e.clientX-r.left-(r.width-1920*k)/2)/k,y:(e.clientY-r.top-(r.height-1080*k)/2)/k}}
cv.addEventListener('pointerdown',function(e){var p=at(e);snd.start();if(over){pick=p.x>960?1:0;if(p.y>560&&p.y<700)ok();return}if(mode==='splash'&&p.x>1080&&p.y>880&&open>0){side(p.x>1386?1:-1);return}if(mode==='play'&&!(p.y>880&&Math.abs(p.x-960)<260&&w.allIn())){if(p.x<960){keyL=true;lastDir=-1}else{keyR=true;lastDir=1}side(lastDir);return}ok()});
function up(){keyL=keyR=false}addEventListener('pointerup',up);addEventListener('pointercancel',up);addEventListener('contextmenu',function(e){e.preventDefault()});
function away(){up();if(mode==='play'&&!over){over='pause';pick=0}snd.sleep()}
document.addEventListener('visibilitychange',function(){if(document.hidden)away();else if(!over)snd.wake()});addEventListener('blur',away);addEventListener('focus',function(){if(!over)snd.wake()});
var last=0,frozen=/[?&]still/.test(location.search);
function loop(now){var dt=Math.min(.05,(now-last)/1000||0);last=now;if(!document.hidden&&!frozen){step(dt);draw()}requestAnimationFrame(loop)}
function extra(){var B=A.box;S.bead=A.sheet(-10,-10,20,20,2,function(p){p.cut(A.el(0,0,6,6,6,.4),C.pale,1)});
 A.reseed(90);S.splashBack=A.sheet(0,0,1920,1080,1,function(p){p.cut(B(-20,-20,1960,1120,0),C.blue,0);p.cut(B(960,-20,980,1120,4),C.ink,14);[[1010,60],[1700,60]].forEach(function(q){p.cut(B(q[0],-20,q[1],1120,1.5),C.deep,5)});p.cut(B(960,330,980,26,1.5),A.mix(C.ink,C.deep,.6),5);p.cut(B(960,800,980,26,1.5),A.mix(C.ink,C.deep,.6),5)});
 A.reseed(91);S.title=A.sheet(0-480,0,1000,900,1.2,function(p){p.text('ONE',-62,300,218,C.paper,11,.8);p.text('MORE',5,546,218,C.orange,11,.8);p.text('FITS',-44,792,218,C.paper,11,.8)});
 A.reseed(92);S.dingBack=A.sheet(0,0,1920,1080,1,function(p){p.cut(B(-20,-20,1960,1120,0),C.orange,0);p.cut(B(-20,896,1960,220,3),C.ink,10)});
 A.reseed(93);S.maxBack=A.sheet(0,0,1920,1080,1,function(p){p.cut(B(-20,-20,1960,1120,0),C.mid,0);for(var i=0;i<9;i++)p.cut(B(30+i*220,-20,104,1120,2),A.mix(C.mid,C.ice,.35),0);p.cut(B(120,80,420,330,4),C.paper,10);p.text('MAX',330,210,108,C.ink,2,.7);p.text('4',330,382,142,C.orange,4,.5)});
 A.reseed(94);S.howBack=A.sheet(0,0,1920,1080,1,function(p){p.cut(B(960,-20,980,1120,4),C.mid,14)});
 S.howLand=A.sheet(-10,-20,500,300,1,function(p){p.cut(B(0,0,480,300,2),C.deep,6);p.cut(B(-4,0,500,30,1.5),C.paper,4)});
 S.sayBack=A.sheet(-760,-110,1520,220,1,function(p){p.cut(B(-690,-70,1380,132,5),C.orange,10)});
 S.resBack=A.sheet(-930,-120,1860,240,1,function(p){p.cut(B(-866,-84,1732,168,4),C.paper,12)});
 S.gateL=A.sheet(0,0,1010,1080,1,function(p){p.cut(B(-20,-20,980,1120,2),C.ice,14);for(var i=0;i<4;i++)p.cut(B(60+i*220,-20,110,1120,1.5),C.pale,0);p.cut(B(920,-20,40,1120,1),C.orange,0)});
 S.gateR=A.sheet(-20,0,1010,1080,1,function(p){p.cut(B(0,-20,1000,1120,2),C.ice,14);for(var i=0;i<4;i++)p.cut(B(150+i*220,-20,110,1120,1.5),C.pale,0);p.cut(B(0,-20,40,1120,1),C.orange,0)})}
function boot(){A.build();extra();go('splash');window.LIFTGAME={step:step,draw:draw,ok:ok,back:back,get w(){return w},get mode(){return mode},get t(){return t},get roof(){return roof},get over(){return over},set:function(o){if('night'in o)night=o.night;if('open'in o)open=o.open;if('seen'in o)seen=o.seen},go:go,start:startHotel,keys:function(d){keyL=d<0;keyR=d>0;lastDir=d||lastDir},busy:function(){return!!wipe},put:put,bird:bird,g:g,ready:true};requestAnimationFrame(loop)}
g.fillStyle=C.dark;g.fillRect(0,0,1920,1080);setTimeout(boot,30);
})();
