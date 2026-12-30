(function(){
var cv=document.getElementById('c'),g=cv.getContext('2d'),R=RULES,TAU=Math.PI*2;
var SPOT=765,GY=876,TX=1190,TS=.9,GS=.86,QS=.46,HOURS=['10 PM','11 PM','12 AM','1 AM','2 AM'];
var PIC={},S={mode:'load',t:0},T=0,last=0,over=null,sel=0,night=0,open=0,losses=[0,0,0],seen={},told=false,BTN=[];
try{open=Math.min(2,+localStorage.getItem('nicemustache')||0)}catch(e){}
function clamp(v){return v<0?0:v>1?1:v}function ease(k){k=clamp(k);return 1-Math.pow(1-k,3)}function lerp(a,b,k){return a+(b-a)*k}
function rnd(a,b){return a+Math.random()*(b-a)}

/* ---------- sound: all made by code ---------- */
var ac=null,noise,mus,musV,nextN=0,stepN=0,doorT=0;
function audio(){if(!ac){var A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);var d=noise.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  mus=ac.createBiquadFilter();mus.type='lowpass';mus.frequency.value=300;musV=ac.createGain();musV.gain.value=.55;mus.connect(musV);musV.connect(ac.destination)}
 if(ac.state==='suspended'&&!document.hidden)ac.resume()}
function tone(f,to,len,v,type,at,out){if(!ac)return;var t=out?at:ac.currentTime+(at||0),o=ac.createOscillator(),a=ac.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+len);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(a);a.connect(out||ac.destination);o.start(t);o.stop(t+len)}
function hiss(f,len,v,at,out,q){if(!ac)return;var t=out?at:ac.currentTime+(at||0),s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q||1;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(b);b.connect(a);a.connect(out||ac.destination);s.start(t,Math.random()*.5,len)}
var BASS=[55,0,55,0,0,65,0,55,55,0,82,0,73,0,65,0];
function music(){ /* the club beat: dull from outside, clear for a moment when somebody goes in */
 if(!ac||ac.state!=='running')return;var on=!over&&(S.mode==='play'||S.mode==='card'||S.mode==='splash'||S.mode==='c1'||S.mode==='won');
 mus.frequency.value+=((doorT>0?2600:S.mode==='won'?1500:300)-mus.frequency.value)*.2;if(!on){nextN=0;return}
 var len=60/(S.n?112+S.n.hour*5:108)/4;if(nextN<ac.currentTime)nextN=ac.currentTime+.03;
 while(nextN<ac.currentTime+.12){var k=stepN++%16;if(k%4===0)tone(150,42,.16,.5,'sine',nextN,mus);if(k%4===2)hiss(7000,.05,.2,nextN,mus);if(k%8===4)hiss(1700,.12,.3,nextN,mus);if(BASS[k])tone(BASS[k],BASS[k],len*1.6,.16,'sawtooth',nextN,mus);if(stepN%64>40&&k%3===0)tone([440,523,392,330][k%4],[440,523,392,330][k%4],.09,.05,'square',nextN,mus);nextN+=len}}
var SND={slurp:function(){tone(180,900,.09,.16,'sawtooth');hiss(900,.08,.35,.07);tone(220,60,.14,.35,'square',.08);tone(700,1700,.4,.05,'triangle',.12)},
 fine:function(){hiss(400,.05,.4);tone(330,330,.06,.1,'square',.02);tone(495,495,.1,.1,'square',.09);doorT=.6},
 bad:function(){tone(196,185,.18,.2,'sawtooth');tone(139,110,.4,.2,'sawtooth',.18);hiss(2400,.5,.25,.15);doorT=.9},
 boo:function(){for(var i=0;i<5;i++){tone(rnd(150,230),rnd(95,130),rnd(.6,.9),.055,'sawtooth',i*.05)}hiss(500,.7,.16,0,null,3)},
 splat:function(){hiss(500,.16,.5);tone(260,70,.16,.2,'triangle')},card:function(){tone(90,45,.2,.5,'square');hiss(1500,.09,.35)},
 ok:function(){tone(440,660,.08,.12)},move:function(){tone(330,330,.05,.08)},boom:function(){tone(110,28,1,.55,'sawtooth');hiss(300,1.1,.6);hiss(3000,.6,.3,.08)},bonk:function(){tone(820,780,.35,.3,'triangle');tone(1240,1200,.2,.12,'triangle')},
 cricket:function(){for(var i=0;i<3;i++)tone(3900,3900,.05,.05,'square',i*.08)},win:function(){[262,330,392,523].forEach(function(f,i){tone(f,f,.18,.12,'square',i*.11)})},step:function(){hiss(250,.05,.25)}};

/* ---------- pictures ---------- */
function load(){
 PIC.street=street(false);PIC.dawn=street(true);PIC.club=clubIn();PIC.ball=ball(0);PIC.ball2=ball(1);
 PIC.toad=bake(520,640,260,610,TS,function(c){toad(c,'')},6);PIC.lick=bake(520,640,260,610,TS,function(c){toad(c,'tongue')},6);
 PIC.card={};['hat','nohat','legs','solo','gary','must'].forEach(function(r){PIC.card[r]=bake(180,200,90,100,1,function(c){card(c,r)})});
 [0,1].forEach(function(o){['club','boo'].forEach(function(k){PIC[k+o]=bake(80,80,40,40,1,function(c){pip(c,k,o,0,0)})})});
 PIC.sp0=bake(160,150,80,75,1,function(c){splat(c,0)});PIC.sp1=bake(230,120,115,60,1,function(c){splat(c,1)},4);
 PIC.stache=bake(260,130,130,60,1.4,function(c){stache(c,0,0,1.3)});
 PIC.keyL=bake(120,120,60,60,1,function(c){key(c,'left',0,0,40)});PIC.keyR=bake(120,120,60,60,1,function(c){key(c,'right',0,0,40)});PIC.keyO=bake(120,120,60,60,1,function(c){key(c,'ok',0,0,42)});PIC.keyB=bake(120,120,60,60,1,function(c){key(c,'back',0,0,40)});
 PIC.moth=bakeGuest({sp:'moth',col:'M'},0,.42);
 PIC.ex={};Object.keys(EX).forEach(function(r){PIC.ex[r]=EX[r].map(function(e){return bakeGuest(e,0,.92)})})}
function big(n,fn){if(!PIC[n])PIC[n]=fn();return PIC[n]}
function lit(q){if(!q.lit)q.lit=bakeGuest(q,0,GS);return q.lit}
function dim(q){if(!q.dim)q.dim=bakeGuest(q,'dark',QS);return q.dim}

/* ---------- flow ---------- */
function go(m){S.mode=m;S.t=0;S.f={}}
function once(k,at,fn){if(S.t>=at&&!S.f[k]){S.f[k]=1;fn()}}
function splash(){S={mode:'splash',t:0,f:{}}}
function startNight(n){night=n;S={n:new R.Night(n,losses[n]),fly:[],inn:[],dancers:[],stuck:[],throwN:[],shown:[],cardQ:[],lick:9,shake:0,say:null,badCard:null,boo:0,clubT:9,cur:null,wt:0,f:{}};newCards()}
function newCards(){S.cardQ=S.n.fresh.slice();if(S.n.fresh.indexOf('nohat')>=0)S.shown=S.shown.filter(function(r){return r!=='hat'});S.n.queue.forEach(dim);go('card');SND.card()}
function endCard(){var r=S.cardQ.shift();seen[r]=1;S.shown.push(r);S.landed=r;S.landT=0;SND.ok();if(S.cardQ.length){go('card');SND.card()}else{go('play');call()}}
function call(){var q=S.n.queue[0];lit(q);S.cur=q;S.wt=0;S.left=S.n.limit();S.max=S.left;S.hold=false}
var LINE={hat:'NO HAT.',nohat:'HAT.',must:'NICE MUSTACHE.'};
function line(q,w){if(w==='gary')return q.mask?'HANDSOME. NO.':q.leafy?'NICE LEAF, GARY.':q.must?'NICE MUSTACHE.':q.glass?'HELLO, GARY.':q.gary>1?'STILL GARY.':'NO, GARY.';
 if(w==='legs')return q.sp==='leaf'?'YOU ARE A LEAF.':q.sp==='pillar'?'TOO MANY SHOES.':'EIGHT LEGS.';if(w==='solo')return q.coat?'HELLO TO BOTH.':'ONE. NOT TWO.';return LINE[w]}
function say(s,bad){S.say={s:s,t:0,bad:bad}}
function answer(d){var q=S.cur;if(!q||S.wt<R.TUNE.walk*.75)return;var r=S.n.answer(d);S.cur=null;S.gap=0;
 if(d==='out'){S.lick=0;q.hit=bakeGuest(q,'hit',GS);S.fly.push({q:q,x:SPOT,y:GY-230,vx:-1350,vy:-820,r:0,w:-9,t:0});SND.slurp();S.shake=.16}
 if(d==='in'){S.inn.push({q:q,t:0,bad:!r.ok});SND.fine()}
 if(d==='late'){S.fly.push({q:q,x:SPOT,late:true,t:0})}
 if(r.ok){if(d==='out')say(line(q,r.why));S.good=0}
 else{S.shake=.35;if(d==='in'){say(line(q,r.why),true);S.badCard={r:r.why,t:0};S.clubT=0;SND.bad()}else{say(d==='late'?'...':'MY BAD.',true);S.boo=1.3;S.throwN.push({k:S.n.boo-1,t:0});SND.boo()}}
 S.after=r;S.wait=S.n.over?1.05:r.hourDone?(r.ok?.75:1.3):r.ok?.12:.6}
function next(){var r=S.after;S.after=null;
 if(S.n.over){if(S.n.over==='won'){losses[night]=0;if(night<2&&open<night+1){open=night+1;try{localStorage.setItem('nicemustache',open)}catch(e){}}if(night===2)go('final');else{go('won');SND.win()}}else{losses[night]++;go(S.n.over==='club'?'endclub':'endqueue')}S.say=null;return}
 if(r.hourDone){S.n.openHour();S.say=null;newCards();return}call()}
var PANEL={endclub:3.1,endqueue:3.4,won:.7,final:6.6};
function press(k){audio();var m=S.mode;
 if(over){if(k==='left'||k==='right'){sel=1-sel;SND.move()}else if(k==='ok'){var o=over,y=sel;over=null;SND.ok();if(o==='exit'){if(y===1)leave()}else if(y===1)splash();else if(S.cur)S.left=Math.min(S.max,S.left+.5)}else if(k==='back'){if(over==='pause')splash();over=null}return}
 if(k==='back'){if(m==='splash'){over='exit';sel=0}else if(m==='play'||m==='card'){over='pause';sel=0}else splash();SND.move();return}
 if(m==='splash'){if(k==='ok'){SND.ok();if(night>0||told){told?startNight(night):go('how')}else go('c1')}else if(open>0){night=(night+(k==='right'?1:open))%(open+1);SND.move()}return}
 if(m==='c1'||m==='c2'||m==='c3'){if(S.t>.25)go('how');return}
 if(m==='how'){if(S.t>.5&&k==='ok'){told=true;startNight(night)}return}
 if(m==='card'){if(S.t>.45)endCard();return}
 if(m==='play'){if(k==='left')answer('out');if(k==='right')answer('in');return}
 if(PANEL[m]){if(k!=='ok')return;if(S.t<PANEL[m]+.35){if(m==='final'&&S.t>.5)S.t=Math.max(S.t,PANEL.final);return}SND.ok();if(m==='won')startNight(night+1);else if(m==='final')splash();else startNight(night)}}
function leave(){try{if(window.webOSSystem&&webOSSystem.platformBack){webOSSystem.platformBack();return}if(window.PalmSystem&&PalmSystem.platformBack){PalmSystem.platformBack();return}}catch(e){}window.close()}
function keyOf(e){var c=e.keyCode;return c===37?'left':c===39?'right':c===13||c===32?'ok':c===461||c===27||c===8?'back':null}
addEventListener('keydown',function(e){var k=keyOf(e);if(!k)return;e.preventDefault();if(!e.repeat)press(k)});
cv.addEventListener('pointerdown',function(e){var b=cv.getBoundingClientRect(),s=Math.min(b.width/1920,b.height/1080),x=(e.clientX-b.left-(b.width-1920*s)/2)/s,y=(e.clientY-b.top-(b.height-1080*s)/2)/s;
 if(over){for(var i=0;i<BTN.length;i++){var q=BTN[i];if(x>q[0]&&x<q[0]+q[2]&&y>q[1]&&y<q[1]+q[3]){sel=i;press('ok')}}return}press(S.mode==='play'?(x<960?'left':'right'):S.mode==='splash'&&open>0&&y>930?(x<470?'left':'right'):'ok')});
function away(){if(!over&&(S.mode==='play'||S.mode==='card')){over='pause';sel=0}if(ac&&ac.state==='running')ac.suspend()}
document.addEventListener('visibilitychange',function(){if(document.hidden)away();else if(ac)ac.resume()});addEventListener('blur',away);addEventListener('focus',function(){if(ac)ac.resume()});

/* ---------- time ---------- */
function step(dt){doorT-=dt;music();if(over)return;S.t+=dt;var m=S.mode,i,o;
 if(m==='c1'&&S.t>2.6){go('c2');SND.boom()}else if(m==='c2'&&S.t>2.6)go('c3');else if(m==='c3'){[.3,1.1,1.9].forEach(function(a,j){once(j,a,SND.card)});if(S.t>4.6)go('how')}
 if(!S.n)return;
 if(m==='card'&&seen[S.cardQ[0]]&&S.t>2.3)endCard();
 S.landT+=dt;S.lick+=dt;S.shake-=dt;S.boo-=dt;S.clubT+=dt;S.good+=dt;if(S.say){S.say.t+=dt;if(S.say.t>1.15&&m!=='final')S.say=null}if(S.badCard){S.badCard.t+=dt;if(S.badCard.t>1.2)S.badCard=null}
 for(i=S.fly.length-1;i>=0;i--){o=S.fly[i];o.t+=dt;if(o.late){o.x-=620*dt;if(o.x<-250)S.fly.splice(i,1)}else if(o.t>.07){o.x+=o.vx*dt;o.y+=o.vy*dt;o.vy+=1500*dt;o.r+=o.w*dt;if(o.x<-400||o.y>1500)S.fly.splice(i,1)}}
 for(i=S.inn.length-1;i>=0;i--){o=S.inn[i];o.t+=dt;if(o.t>.55){S.inn.splice(i,1);dance(o)}}
 for(i=S.throwN.length-1;i>=0;i--){o=S.throwN[i];o.t+=dt;if(o.t>.55){S.throwN.splice(i,1);S.stuck.push(o.k);S.shake=.15;SND.splat()}}
 if(m==='play'){if(S.after){S.wait-=dt;if(S.wait<=0)next()}else if(S.cur){S.wt+=dt;if(S.wt>R.TUNE.walk){S.left-=dt;if(S.left<=0)answer('late')}}}
 if(m==='endclub'){once('b',1,function(){SND.boom();S.shake=.6;S.boom=S.dancers.map(function(d){return{p:d.p,x:d.x||1640+d.k*70,y:(d.y||760)-90,vx:rnd(-700,150),vy:rnd(-1500,-900),r:0,w:rnd(-9,9)}});S.dancers=[]});once('k',2.05,function(){SND.bonk();S.shake=.12});if(S.boom)S.boom.forEach(function(b){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=1500*dt;b.r+=b.w*dt})}
 if(m==='endqueue'){once('s',.2,SND.boo);once('c',1.8,SND.cricket);once('d',2.8,SND.cricket)}
 if(m==='final'){once('p',.9,SND.step);once('q',1.5,SND.card);once('n',2.6,function(){say('NICE MUSTACHE.')});once('l',4.1,function(){S.say=null;SND.slurp();S.shake=.2});once('w',5.5,SND.bonk);once('z',6.4,SND.win)}}
var SLOT=[[1470,862],[1590,868],[1710,862],[1530,850],[1650,850],[1770,866],[1830,850]];
function dance(o){var bad=S.dancers.filter(function(d){return d.bad}),d={p:bakeGuest(o.q,0,.4),bad:o.bad,b:Math.random()*.4};
 if(o.bad){d.k=bad.length;S.dancers.push(d);return}
 var good=S.dancers.filter(function(d){return !d.bad});if(good.length>=7){d.slot=good[0].slot;S.dancers.splice(S.dancers.indexOf(good[0]),1)}else d.slot=good.length;
 d.x=SLOT[d.slot][0];d.y=SLOT[d.slot][1];S.dancers.push(d)}

/* ---------- drawing ---------- */
function beat(o){return Math.abs(Math.sin((T+(o||0))*TAU*.95))}
function moths(x,y){for(var i=0;i<3;i++){var a=T*(1.3+i*.4)+i*2.1,px=x+Math.cos(a)*(110+i*18),py=y+Math.sin(a*1.7)*46,f=Math.abs(Math.sin(T*9+i));flat(g,W,[px,py,px-22,py-18*f-4,px-18,py+10]);flat(g,W,[px,py,px+22,py-18*f-4,px+18,py+10])}}
function club(gone){var n=S.n?S.n.club:0,sh=S.clubT<.6?Math.sin(T*70)*10*(1-S.clubT/.6):0,m=S.mode;if(m==='endclub'&&S.t<1)sh=Math.sin(T*80)*(4+S.t*14);
 g.save();g.translate(sh,0);g.save();g.beginPath();g.rect(CX,CY,520,546);g.clip();
 if(gone){g.fillStyle='#17131f';g.fillRect(CX,CY,520,546);flat(g,D2,[CX+30,880,CX+70,760,CX+150,800,CX+210,700,CX+290,790,CX+370,740,CX+430,880]);for(var i=0;i<4;i++){var q=(T*.22+i*.25)%1;flat(g,'#352d47',mv(oct(0,0,30+60*q),CX+120+i*80,760-q*380))}}
 else{put(g,PIC.club,CX,CY);var a=Math.floor(T*.9)%2;g.globalAlpha=.32;flat(g,a?L:M,[1640,430,CX,700,CX,880,1600,880]);flat(g,a?M:L,[1640,430,1920,640,1920,880,1700,880]);g.globalAlpha=1;
  var sw=n>0?Math.sin(T*3.4)*.45:0;g.save();g.translate(1640,CY-10);g.rotate(sw);ln(g,[0,0,0,90],K,8);put(g,n>0?PIC.ball2:PIC.ball,0,72,{s:.62});var b=S.dancers?S.dancers.filter(function(d){return d.bad}):[];if(b[0])put(g,b[0].p,0,365,{r:0,s:.82});g.restore();
  if(S.dancers){S.dancers.forEach(function(d){if(!d.bad)put(g,d.p,d.x,d.y-beat(n>1?d.b*9:0)*(16+n*8),{r:n>1?Math.sin(T*5+d.b*30)*.25:Math.sin(T*3+d.b*9)*.06})});if(b[1])put(g,b[1].p,1852,585-beat(.2)*20,{r:Math.sin(T*8)*.14,s:.85})}
  if(n>0)ln(g,[CX+20,CY+4,CX+70,CY+90,CX+40,CY+130,CX+96,CY+210],K,8);if(n>1){flat(g,L,[CX,810,CX+80,826,CX+150,812,CX+240,840,CX+200,880,CX,880]);ln(g,[1900,CY+130,1840,CY+190,1870,CY+240],K,8)}}
 S.inn&&S.inn.forEach(function(o){if(o.t>.3)enter(o)});g.restore();
 /* door frame and sign */
 pg(g,W,[CX-24,CY-6,CX,CY-6,CX,880,CX-24,880]);
 if(!gone){g.save();if(n>1){g.translate(CX,CY);g.rotate(.045);g.translate(-CX,-CY)}pg(g,L,[1386,172,1930,172,1930,CY,1386,CY]);text(g,'THE LAMP',1414,196,46,K);var h=m==='won'||m==='final'?'5 AM':HOURS[S.n?S.n.hour:0];flat(g,K,[1672,188,1826,188,1826,250,1672,250]);text(g,h,1749,202,32,M,.5);if(S.n)for(i=0;i<3;i++)put(g,PIC['club'+(i<n?1:0)],1446+i*70,288);g.restore()}
 g.restore()}
function enter(o){var k=clamp(o.t/.55),x=lerp(SPOT,1560,k);put(g,lit(o.q),x,GY-Math.abs(Math.sin(k*9))*22,{s:lerp(1,.6,k)})}
function queue(){var q=S.n.queue,off=S.cur?1:0,sh=S.cur?1-ease(S.wt/.3):0,i;for(i=Math.min(q.length-1,off+4);i>=off;i--){var j=i-off,x=432-(j+sh)*98,jump=S.boo>0?Math.abs(Math.sin(T*13+i))*22:Math.abs(Math.sin(T*2.2+i*1.3))*4;put(g,dim(q[i]),x,GY-jump,{r:S.boo>0?Math.sin(T*17+i)*.06:0})}}
function theToad(x,y,o){o=o||{};var l=S.lick<.24,sq=S.inn&&S.inn.length&&S.inn[0].t<.16?.97:1,p=l?PIC.lick:PIC.toad;put(g,p,x,y,{sx:2-sq,sy:sq,r:o.r});g.save();g.translate(x,y);if(o.r)g.rotate(o.r);g.scale(TS*(2-sq),TS*sq);
 if(!l){var d=o.look===undefined?-11:o.look;toadPupils(g,d,o.up||0);var bl=T%7;if(bl<.16)flat(g,L,[88,-512,178,-512,172,-480,150,-463,112,-463,94,-480]);if(bl>.5&&bl<.66)flat(g,L,[-88,-512,-178,-512,-172,-480,-150,-463,-112,-463,-94,-480])}
 if(o.stache)put(g,PIC.stache,0,-352,{s:.95});
 (S.stuck||[]).forEach(function(k){if(k===0)put(g,PIC.sp0,120,-405,{r:.3});else if(k===1)put(g,PIC.sp1,-6,-500,{r:-.08});else put(g,PIC.sp0,-120,-250,{r:2,s:1.2})});g.restore()}
function tongue(){if(S.lick>.24)return;var k=S.lick<.07?S.lick/.07:S.lick<.11?1:1-(S.lick-.11)/.13,x0=TX-150,y0=GY-312,x=lerp(x0,SPOT+40,k),y=lerp(y0,GY-250,k);limb(g,M,[x0,y0,(x+x0)/2,(y+y0)/2+18*(1-k),x,y],34);pg(g,M,oct(x,y,42));
 if(S.lick>.05&&S.lick<.17)pg(g,W,mv([-70,-20,-30,-26,-34,-74,0,-40,44,-70,36,-24,76,0,38,20,50,66,4,40,-34,70,-32,24],SPOT-20,GY-250,1.5))}
function speech(x,y){var s=S.say;if(!s)return;var k=1+.15*Math.sin(clamp(s.t/.14)*Math.PI);g.save();g.translate(x,y);g.scale(k,k);var w=label(g,s.s,0,-60,40,s.bad?M:W,K,.5,-.02);flat(g,s.bad?M:W,[-22,0,24,0,6,30]);ln(g,[-22,8,6,32,24,8]);g.restore()}
function hud(){var i,r;S.shown.forEach(function(r,i){var x=178+i*186,y=148,o={},b=S.badCard;if(b&&b.r===r){o.r=Math.sin(b.t*30)*.09;o.s=1.14}if(S.landed===r&&S.landT<.3){var k=ease(S.landT/.3);x=lerp(960,x,k);y=lerp(500,y,k);o.s=lerp(2.6,1,k)}put(g,PIC.card[r],x,y,o)});
 for(i=0;i<3;i++)put(g,PIC['boo'+(i<S.n.boo?1:0)],130+i*66,520,{r:S.boo>0?Math.sin(T*22)*.12:0});
 if(S.boo>0)label(g,'BOO!',400,480,46,M,K,.5,-.07);
 var on=S.mode==='play';put(g,PIC.keyL,140,985,{s:on&&S.lick<.12?.85:1});text(g,'OUT',200,962,46,M);put(g,PIC.keyR,1780,985,{s:on&&S.inn.length&&S.inn[S.inn.length-1].t<.12?.85:1});text(g,'IN',1720,962,46,L,1);
 var h=R.TUNE.nights[S.n.n][S.n.hour].n,w=26,x0=960-(h*w)/2;for(i=0;i<h;i++)flat(g,i<S.n.i?L:D2,[x0+i*w+3,972,x0+i*w+w-3,972,x0+i*w+w-6,998,x0+i*w,998]);
 if(S.n.streak>4)text(g,S.n.streak+' IN A ROW',960,924,30,W,.5)}
function world(o){o=o||{};put(g,o.dawn?PIC.dawn:PIC.street,0,0);
 var k=S.cur?clamp(S.left/S.max):1,w=o.nospot?0:lerp(26,215,S.wt<R.TUNE.walk?1:k);if(w&&S.mode==='play'&&S.cur)flat(g,k<.35?M:L,[SPOT-w,878,SPOT-w*.7,866,SPOT+w*.7,866,SPOT+w,878,SPOT+w*.7,894,SPOT-w*.7,894]);
 moths(760,390);club(o.gone);if(!o.noqueue)queue();
 S.inn.forEach(function(q){if(q.t<=.3)enter(q)})}
function guestNow(){if(!S.cur)return;var k=ease(S.wt/R.TUNE.walk),j=k<1?Math.abs(Math.sin(k*8))*16:0,late=S.left/S.max<.35?Math.sin(T*34)*4:0;put(g,lit(S.cur),lerp(432,SPOT,k)+late,GY-j,{s:lerp(QS/GS,1,k),r:Math.sin(T*3)*.012})}
function flying(){S.fly.forEach(function(o){if(o.late)put(g,lit(o.q),o.x,GY-Math.abs(Math.sin(o.t*14))*18,{r:-.08});else{g.save();g.translate(o.x,o.y);g.rotate(o.r);put(g,o.q.hit||lit(o.q),0,230*GS);g.restore()}})}
function shaking(fn){g.save();if(S.shake>0)g.translate(Math.sin(T*95)*S.shake*34,Math.cos(T*83)*S.shake*22);fn();g.restore()}
function btn(x,y,w,s,on,k){pg(g,on?L:D2,[x+6,y,x+w,y+4,x+w-6,y+104,x,y+100]);var tx=x+w/2+(k?44:0);text(g,s,tx,y+30,44,on?K:W,.5);if(k)put(g,k,tx-tw(s,44)/2-62,y+52,{s:.85})}
function panel(a,b,bg,act){var k=ease((S.t-PANEL[S.mode])/.25);if(S.t<PANEL[S.mode])return;g.save();g.translate(-1100*(1-k),0);var fin=S.mode==='final';pg(g,bg,fin?[96,54,900,62,888,318,106,310]:[96,60,958,70,942,560,108,548]);
 var sz=Math.min(108,700/tw(a,1));text(g,a,150,fin?92:106,sz,K);if(b)text(g,b,150,(fin?92:106)+sz+28,fin?60:86,K);
 var st=[['IN',S.n.ins],['OUT',S.n.outs],['BEST ROW',S.n.best]],x=150;if(!fin)st.forEach(function(q){text(g,q[1],x,388,60,K);text(g,q[0],x,466,30,K);x+=Math.max(tw(String(q[1]),60),tw(q[0],30))+70});g.restore();
 if(k===1){var w=tw(act,44)+210;btn(110,926,w,act,true,PIC.keyO)}}
var FY=800;
function halfHow(x,col,key,word,wcol){g.save();g.beginPath();g.rect(x,0,960,1080);g.clip();g.fillStyle=col;g.fillRect(x,0,960,1080);dots(g,x,520,960,360,K,24,function(a,b){return b*.6});g.fillStyle=K;g.fillRect(x,FY,960,1080-FY);g.restore();label(g,word,x+530,54,96,wcol,K,.5,-.02);g.save();g.translate(x+530-(tw(word,96)+96*1.1)/2-90,138);g.scale(1.5,1.5);g.drawImage(key.c,-60,-60);g.restore()}
function draw(){var m=S.mode,t=S.t,i;g.clearRect(0,0,1920,1080);
 if(m==='splash')drawSplash();
 else if(m==='c1'){var z=1+ease(t/2.6)*.16;g.save();g.translate(1100,700);g.scale(z,z);g.translate(-1100,-700);put(g,PIC.street,0,0);moths(760,390);club();for(i=4;i>=0;i--)put(g,big('q'+i,function(){return bakeGuest([{sp:'ant',col:'L',hat:'cone'},{sp:'fly',col:'M'},{sp:'beetle',col:'W',hat:'top'},{sp:'cricket',col:'M'},{sp:'moth',col:'L'}][i],0,.6)}),1180-i*190,GY-beat(i*.13)*18);g.restore();label(g,'EVERY NIGHT.',110,70,80,W,K,0,-.02)}
 else if(m==='c2'){g.fillStyle=M;g.fillRect(0,0,1920,1080);g.save();g.translate(Math.sin(T*60)*5*(t<.8?1:0),0);g.save();g.translate(380,0);g.scale(2.24,2.24);put(g,PIC.club,0,-66);ln(g,[26,0,90,90,50,130,110,250],K,7);ln(g,[500,40,430,90,460,170],K,7);g.restore();
  put(g,big('sp',function(){return bakeGuest({sp:'spider',col:'W'},0,.9)}),1420,900,{r:Math.sin(T*6)*.2});put(g,big('co',function(){return bakeGuest({sp:'ant',col:'L',coat:1,hat:'cap'},0,.9)}),560,960,{r:Math.sin(T*5)*.12});
  g.save();g.translate(960,-60);g.rotate(Math.sin(T*3.2)*.34);ln(g,[0,0,0,240],K,12);put(g,PIC.ball2,0,190,{s:1.7});put(g,big('ga',function(){return bakeGuest({sp:'gary',col:'M'},0,1.05)}),0,870);g.restore();g.restore();label(g,'LAST NIGHT.',110,70,80,W,K,0,-.02);if(t>.9)label(g,'(GARY)',1500,130,64,L,K,.5,.05)}
 else if(m==='c3'){g.fillStyle=K;g.fillRect(0,0,1920,1080);[['HAPPY',L],['ANGRY',M],['SCARED',W]].forEach(function(q,j){var a=t-.3-j*.8;if(a<0)return;var x=130+j*570,k=1+.08*Math.sin(clamp(a/.15)*Math.PI);g.save();g.translate(x+260,610);g.scale(k,k);g.translate(-260,-400);pg(g,j===0?M:j===1?W:L,[0,0,520,8,514,790,6,784]);g.save();g.beginPath();g.rect(6,8,506,640);g.clip();put(g,big('head',function(){return bake(520,640,260,610,1,function(c){toad(c,'');toadPupils(c,0,0)},6)}),260,740);g.restore();pg(g,K,[4,640,516,640,514,790,6,784]);text(g,q[0],260,680,64,q[1],.5);g.restore()});text(g,'THE NEW DOORMAN',960,90,74,W,.5)}
 else if(m==='how'){halfHow(0,M,PIC.keyL,'OUT',W);halfHow(960,L,PIC.keyR,'IN',W);g.fillStyle=K;g.fillRect(952,0,16,1080);
  var c=t%1.8,lk=c<.5?0:c<.58?(c-.5)/.08:c<.64?1:Math.max(0,1-(c-.64)/.14),bg=PIC.ex.hat[1],fx=c<.58?0:(c-.58);S.lick=lk>0?0:9;S.stuck=[];
  g.save();g.beginPath();g.rect(0,0,952,1080);g.clip();put(g,lk>0?PIC.lick:PIC.toad,690,FY);if(!lk){g.save();g.translate(690,FY);g.scale(TS,TS);toadPupils(g,-11,0);g.restore()}
  g.save();g.translate(270-fx*1500,FY-190-fx*700+fx*fx*900);g.rotate(-fx*8);if(c<1.5)put(g,bg,0,190,{s:.85});g.restore();if(lk>0){limb(g,M,[545,FY-312,lerp(545,300,lk),lerp(FY-312,FY-210,lk)],34);pg(g,M,oct(lerp(545,300,lk),lerp(FY-312,FY-210,lk),42))}g.restore();
  g.save();g.beginPath();g.rect(968,0,952,1080);g.clip();var kx=c<.5?0:clamp((c-.5)/.7);pg(g,K,[1600,300,1840,300,1840,FY,1600,FY]);g.save();g.beginPath();g.rect(968,0,1600-968+150,1080);g.clip();put(g,PIC.ex.hat[0],1180+kx*720,FY-Math.abs(Math.sin(kx*9))*20,{s:.85});g.restore();pg(g,W,[1750,292,1846,292,1846,FY+4,1750,FY+4]);g.save();g.translate(1798,531);g.rotate(Math.PI/2);text(g,'THE LAMP',0,-22,44,K,.5);g.restore();g.restore();
  put(g,PIC.card.hat,960,940,{s:1.2+.03*Math.sin(T*4),r:-.03});text(g,'CHECK THE CARD',780,918,44,W,1);
  if(t>.5){put(g,PIC.keyO,1190,940,{s:1.1});text(g,'GOT IT',1262,918,44,W)}}
 else if(S.n){var gone=m==='endclub'&&t>1,dawn=m==='won'||m==='final';
  shaking(function(){world({gone:gone,noqueue:m==='endqueue'||dawn,dawn:dawn,nospot:dawn});
   if(m==='final')drawFinal();else{theToad(TX,GY,{look:m==='endqueue'?(t<1.4?-11:0):gone?0:undefined,up:m==='endclub'&&t>2.05?-6:0});guestNow();tongue();flying();
    S.throwN.forEach(function(o){var k=clamp(o.t/.55),p=PIC[o.k===1?'sp1':'sp0'];put(g,p,lerp(400,TX+(o.k?0:90),k),lerp(700,GY-(o.k===1?450:380),k)-Math.sin(k*Math.PI)*230,{r:k*9,s:.9})})}
   if(m==='endclub')drawBoom();if(m==='endqueue')drawLeft()});
  if(m==='play'||m==='card'){if(m==='card'){g.globalAlpha=1}hud();speech(TX,340)}
  if(m==='final')speech(1150,560);
  if(m==='card')drawCard();
  if(m==='endclub')panel('THE CLUB','IS OVER.',M,'AGAIN');if(m==='endqueue')panel('EVERYBODY','LEFT.',M,'AGAIN');if(m==='won')panel('NIGHT '+(night+1),'NO GARY.',L,'NIGHT '+(night+2));if(m==='final')panel('SAME FACE.','THE END',L,'BACK TO THE DOOR')}
 if(over)drawOver()}
function drawCard(){var r=S.cardQ[0],t=S.t,k=1+.1*Math.sin(clamp(t/.16)*Math.PI),e=PIC.ex[r],h=S.n.hour;g.fillStyle='rgba(11,9,16,.82)';g.fillRect(0,0,1920,1080);g.save();g.translate(960,560);g.rotate(-.012);g.scale(k,k);
 pg(g,W,[-720,-400,716,-410,724,396,-712,404]);flat(g,M,[-715,-170,0,-172,0,398,-707,399]);flat(g,L,[0,-172,717,-172,719,391,0,398]);ln(g,[0,-172,0,400]);ln(g,[-720,-172,720,-172]);
 var n=NAME[r],sz=Math.min(150,1240/tw(n,1));text(g,n,0,-290-sz/2,sz,K,.5);
 put(g,e[1],-300,372,{s:.92});put(g,e[0],420,372,{s:.92});cross(g,-600,-80,42,W);tick(g,120,-80,42,W);
 put(g,PIC.keyL,-630,320,{s:1.1});put(g,PIC.keyR,640,320,{s:1.1});g.restore();
 label(g,r==='nohat'&&S.n.hour>3?'I CHANGED MY MIND.':S.n.i===0&&h===0?'NIGHT '+(night+1):HOURS[h]+'. NEW RULE',960,64,44,L,K,.5,.012);
 if(t>.45&&!seen[r]){put(g,PIC.keyO,960,1000,{s:1+.05*Math.sin(T*4)})}}
function drawBoom(){var t=S.t;if(t<1)return;var u=t-1;if(S.boom)S.boom.forEach(function(b){g.save();g.translate(b.x,b.y);g.rotate(b.r);put(g,b.p,0,90);g.restore()});
 if(u<.35){pg(g,L,mv([-100,-60,-60,-130,0,-96,70,-150,96,-60,150,-20,104,40,120,110,30,86,-40,130,-70,60,-140,30],1640,600,1.2+u*5))}
 if(u<1.3){g.save();g.translate(1640-u*300,260-900*u+700*u*u);g.rotate(-u*4);pg(g,L,[-260,-60,260,-60,260,60,-260,60]);text(g,'THE LAMP',0,-26,50,K,.5);g.restore()}
 if(u>.5){var k=clamp((u-.5)/.55),y=lerp(-200,GY-546,k*k),b=u>1.05&&u<1.5?Math.abs(Math.sin((u-1.05)*7))*36*(1.5-u):0;put(g,PIC.ball2,TX+4,y-b,{s:.8,r:u>1.05?.12:u*3})}}
function drawLeft(){var t=S.t,q=S.away||(S.away=[{sp:'ant',col:'L',hat:'cone'},{sp:'moth',col:'W'},{sp:'fly',col:'M',hat:'cap'},{sp:'beetle',col:'L'}].map(function(e){return bakeGuest(e,0,.5)})),k=ease((t-1.5)/.5);
 if(t<1.5)for(var i=0;i<4;i++)put(g,q[i],432-i*98-Math.max(0,t-.3)*560,GY-Math.abs(Math.sin(t*12+i))*16);
 else{flat(g,'#5e1042',[150-60*k,GY,470+40*k,GY,330,GY-330*k,290,GY-330*k]);var x=310;pg(g,L,[x-30,GY-340*k,x+30,GY-340*k,x+16,GY-300*k,x-16,GY-300*k]);for(i=0;i<4;i++)put(g,q[i],lerp(-200,130+i*118,k),GY-beat(i*.2)*26,{r:Math.sin(T*6+i)*.1})}
 if(t>1.6){var lx=1330-(t-1.6)*170;if(lx>620){g.save();g.translate(lx,GY-34-Math.abs(Math.sin(t*4))*26);g.rotate(-t*4);pg(g,D2,oct(0,0,32));ln(g,[-20,-8,10,14,18,-12,-8,18],W,5);g.restore()}}}
function drawFinal(){var t=S.t,x=t<1.2?lerp(TX,SPOT,clamp((t-.3)/.9)):SPOT,hop=t>.3&&t<1.2?Math.abs(Math.sin(t*10))*14:0;S.stuck=[];S.lick=9;
 if(t>1.2){var a=ease((t-1.2)/.3),y=GY-lerp(600,0,a);pg(g,W,[1110,y-150,1270,y-150,1270,y,1110,y]);text(g,'STAFF',1190,y-92,30,K,.5);put(g,PIC.moth,1190,y-150,{r:Math.sin(T*2)*.03})}
 var f=t-4.17;if(f<0){theToad(x,GY-hop,{stache:t>1.5,look:t>1.4?14:-11,up:0})}
 else if(f<1.35){g.save();g.translate(SPOT-f*1100,GY-250-f*900+f*f*1300);g.rotate(-f*7);theToad(0,250,{stache:f<.2,look:0});g.restore();put(g,PIC.stache,SPOT-20-f*60,GY-320-260*f+900*f*f>GY-58?GY-58:GY-320-260*f+900*f*f,{r:f*2})}
 else{theToad(480,GY,{look:0});put(g,PIC.stache,SPOT+40,GY-58,{r:3.1})}
 if(t>4.1&&t<4.35){var k=t<4.17?(t-4.1)/.07:1-(t-4.17)/.18;limb(g,M,[1170,GY-275,lerp(1170,SPOT+90,k),lerp(GY-275,GY-300,k)],8)}}
function drawSplash(){var t=S.t;
 put(g,big('cover',function(){return bake(1920,1080,0,0,1,coverBack)}),0,0);
 var slip=T%5,down=slip<2.4?0:slip<2.7?(slip-2.4)/.3:slip<4.2?1:slip<4.35?1-(slip-4.2)/.15:0;
 g.save();g.translate(1405,1296);g.scale(1.9,1.9);toadPupils(g,-12,down>0?3:0);g.restore();
 put(g,big('gs',function(){return bakeGuest({sp:'gary',col:'M'},0,.88)}),282,1022);put(g,big('gm',function(){return bake(200,90,100,45,1,function(c){stache(c,0,0,.88)})}),282,1022-(322-30)*.88+down*58,{r:-.06+down*.32});
 if(NM.clean)return;btn(500,770,400,'START',true,PIC.keyO);
 if(open>0){text(g,'NIGHT '+(night+1),698,934,40,W,.5);put(g,PIC.keyL,530,954,{s:.7});put(g,PIC.keyR,866,954,{s:.7})}}
function coverBack(c){c.fillStyle=K;c.fillRect(0,0,1920,1080);dots(c,0,540,1000,540,'#4d0f35',22,function(x,y){return y*.95});flat(c,M,[1010,0,1920,0,1920,1080,900,1080]);dots(c,900,0,1020,500,'#b8146a',22,function(x,y){return x*(1-y)});flat(c,K,[996,0,1012,0,902,1080,886,1080]);
 put(c,bake(520,640,260,610,1.9,function(q){toad(q,'')},12),1405,1296);text(c,'NICE',96,72,292,L);text(c,'MUSTACHE',96,396,146,W)}
function drawOver(){g.fillStyle='rgba(11,9,16,.84)';g.fillRect(0,0,1920,1080);var ex=over==='exit';g.save();pg(g,W,[430,250,1490,240,1500,830,420,840]);flat(g,ex?M:L,[437,250,1484,244,1487,470,433,474]);ln(g,[426,474,1494,470]);var s=ex?'LEAVING?':'BREAK.';text(g,s,960,296,130,K,.5);
 BTN=ex?[[500,640,420,104],[1000,640,420,104]]:[[500,640,480,104],[1020,640,400,104]];btn(BTN[0][0],640,BTN[0][2],ex?'STAY':'KEEP GOING',sel===0);btn(BTN[1][0],640,BTN[1][2],ex?'LEAVE':'QUIT',sel===1);text(g,ex?'GARY IS WATCHING THE DOOR.':'HE IS STILL WATCHING THE DOOR.',960,540,34,K,.5);g.restore()}

function loop(now){var dt=Math.min(.05,(now-last)/1000||0);last=now;if(!NM.manual){T+=dt;step(dt);draw()}requestAnimationFrame(loop)}
var NM=window.NM={manual:false,press:press,answer:answer,why:function(){return S.cur?R.why(S.n.rules,S.cur):null},run:function(sec,no){for(var i=0;i<sec*60;i++){T+=1/60;step(1/60)}if(!no)draw()},draw:draw,coverBack:coverBack,start:function(n){told=true;startNight(n)},go:go,setOpen:function(n){open=n},get S(){return S},get over(){return over},get night(){return night},get ac(){return ac}};
load();splash();requestAnimationFrame(loop);
})();
