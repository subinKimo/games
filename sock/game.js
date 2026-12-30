const cv=document.getElementById('c'),g=cv.getContext('2d'),W=1920,H=1080,IMG={},PINK={},{TUNE,Game}=RULES,LOADS=TUNE.loads.length;
const CUT={c1:2.1,c2:2.6,c3:1.9,c4:2.2,how:12,card:2.6,clear:2.3,home:5.5}; /* seconds each picture stays */
const NEW=[null,'bra','phone','red',null]; /* what is new in each load */
let T=0,last=0,ac=null,noise=null,told=false,miss=0,stopped=false,menu=null;
const S={m:'splash',t:0,k:0,G:null,total:0,time:0,mood:null,moodT:0,say:null,sayT:0,bits:[],stash:[],pegs:[],shake:0,why:'eyes',best:0,isBest:false,step:0};
try{S.best=+localStorage.getItem('youhadtwo.best')||0}catch(e){}
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)},out=t=>1-Math.pow(1-clamp(t,0,1),3);
const pop=(t,d)=>{t=t/(d||.22);return t<=0?0:t<1?.6+.4*t+.22*Math.sin(t*Math.PI):1};
/* ===== sound, all made here ===== */
function audio(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume()}
const live=()=>ac&&ac.state==='running'&&!document.hidden;
function tone(f,to,len,v,type,at){if(!live())return;const t=ac.currentTime+(at||0),o=ac.createOscillator(),a=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+len);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+.008);a.gain.exponentialRampToValueAtTime(.0006,t+len);o.connect(a);a.connect(ac.destination);o.start(t);o.stop(t+len+.02)}
function hiss(f,len,v,at,to){if(!live())return;const t=ac.currentTime+(at||0),s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.setValueAtTime(f,t);if(to)b.frequency.exponentialRampToValueAtTime(to,t+len);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(v,t+Math.min(.05,len*.3));a.gain.exponentialRampToValueAtTime(.0006,t+len);s.connect(b);b.connect(a);a.connect(ac.destination);s.start(t,Math.random(),len+.05)}
const SFX={hop(){tone(300,420,.07,.07,'square')},catch(){tone(260,900,.16,.14,'triangle');hiss(1800,.12,.1)},miss(){hiss(900,.16,.12,0,400)},
 steal(){tone(523,523,.09,.12,'square');tone(784,784,.16,.12,'square',.09)},pair(){[523,659,784].forEach((f,i)=>tone(f,f,.5,.08,'triangle',i*.06));tone(196,90,.6,.2,'sawtooth',.5)},
 seen(){tone(170,300,.22,.2,'sawtooth');tone(150,230,.2,.12,'sawtooth',.26)},snap(){tone(120,760,.3,.12,'triangle');hiss(2600,.09,.45,.3);tone(520,140,.4,.16,'square',.33)},
 ring(){for(let i=0;i<8;i++)tone(i%2?1180:940,i%2?1180:940,.06,.08,'square',i*.07)},pink(){tone(700,160,.6,.14,'triangle');hiss(400,.7,.2,0,1600)},
 warn(){for(let i=0;i<3;i++){tone(85,52,.13,.34,'sine',i*.24);hiss(220,.09,.16,i*.24)}},look(){tone(240,330,.3,.07,'sine')},safe(){tone(330,500,.14,.07,'triangle')},
 paddle(){tone(74,58,.16,.12,'sine')},splash(){hiss(520,.34,.13,0,260)},won(){[392,523,659,784,1047].forEach((f,i)=>tone(f,f,.2,.1,'square',i*.09))},lost(){[330,311,294,277].forEach((f,i)=>tone(f,f*(i===3?.8:1),i===3?.8:.22,.14,'sawtooth',i*.24))},
 pick(){tone(440,660,.09,.1,'square')},plop(){tone(240,520,.12,.14,'triangle')},tick(){tone(1300,1200,.03,.05,'square')}};
/* tiptoe tune, stops dead when the owner looks in */
const BASS=[0,0,7,0,3,3,10,3,5,5,12,5,3,2,0,-2],TOP=[0,,,12,,,10,,,7,,,8,7,,3];let beat=0,beatN=0;
function tune(dt){const G=S.G,b=G.boss.s;beat-=dt;if(beat>0)return;beat+=.235/Math.sqrt(G.L.speed);const n=beatN++;if(b==='look'||G.hold>0)return;const f=x=>98*Math.pow(2,x/12);if(b==='warn'){if(n%2===0)tone(f(1),f(1),.1,.1,'triangle');return}
 tone(f(BASS[n%16]),f(BASS[n%16]),.17,.15,'triangle');const q=TOP[n%16];if(q!==undefined&&Math.floor(n/16)%2)tone(f(q+24),f(q+24),.1,.035,'square');if(n%4===2)hiss(5200,.04,.03);if(G.left<9&&n%2===0)SFX.tick()}
/* ===== pictures ===== */
function put(n,x,y,o){const i=(S.pinkNow&&PINK[n])||IMG[n];if(!i)return;if(!o){g.drawImage(i,Math.round(x-i.ox),Math.round(y-i.oy));return}
 g.save();g.translate(x,y);if(o.r)g.rotate(o.r);const s=o.s===undefined?1:o.s;g.scale(s*(o.sx||1),s*(o.sy||1));if(o.k)g.transform(1,0,o.k,1,0,0);g.drawImage(i,-i.ox,-i.oy);g.restore()}
/* words are printed when first needed and kept */
function text(t,u,style,T0,x,y,o){const id='#'+t+u+style;if(!IMG[id]){if(IMG[id]===undefined){IMG[id]=null;bake(wordArt(t,u,style,T0)).then(c=>{IMG[id]=c})}return}put(id,x,y,o)}
const arc=(x,y,r,w,c,a,b)=>{g.beginPath();g.arc(x,y,r,a===undefined?0:a,b===undefined?7:b);g.lineWidth=w;g.strokeStyle=c;g.stroke()};
function noodle(x0,y0,x1,y1,sag,w){w=w||36;const mx=(x0+x1)/2,c=()=>{g.beginPath();g.moveTo(x0,y0);g.bezierCurveTo(x0-60,y0-150-sag,x1+150,y1+sag*.6+20,x1,y1)};g.lineCap='round';c();g.lineWidth=w+18;g.strokeStyle=COL.b;g.stroke();g.save();g.translate(-2,2);c();g.lineWidth=w;g.strokeStyle=COL.c;g.stroke();g.restore()}
/* the thief with loose ears: x,y between the eyes */
let earA=0,earV=0;
function guy(n,x,y,o){o=o||{};const s=o.s||1,e=(o.ear===undefined?0:o.ear)+earA;g.save();g.translate(x,y);if(o.r)g.rotate(o.r);g.scale(s,s*(o.sy||1));put('earS',EARAT[0][0],EARAT[0][1],{r:e*1.1+Math.sin(T*1.7)*.03});put('earB',EARAT[1][0],EARAT[1][1],{r:e*.7-Math.sin(T*1.7+1)*.03+.12});put(n,0,0);
 if(n==='thIdle'||n==='thWide'||n==='thGrump'){const l=o.look||[0,0];put(n==='thWide'?'pupS':'pup',l[0]+(n==='thWide'?0:0),n==='thIdle'?6+l[1]*.4:n==='thGrump'?7:-10+l[1])}if(n==='thStun')put('pupS',4,-10);g.restore()}
const go=m=>{S.m=m;S.t=0;S.step=0};
function begin(k){S.k=k;S.G=new Game(k,miss);S.pegs=S.G.names.map(()=>null);S.mood=null;S.say=null;S.bits=[];go('card')}
function fresh(){S.total=0;S.time=0;S.stash=[];miss=0;begin(0)}
const say=(w,u,t)=>{S.say=[w,u];S.sayT=t||1.5;S.sayA=T},mood=(n,t)=>{S.mood=n;S.moodT=t};
function hear(e){const f=SFX[e.e==='notice'?e.why:e.e];if(f)f();const G=S.G;
 if(e.e==='steal'){S.pegs[G.got.length-1]={n:e.o.n,t:T};mood('thHappy',.9);earV-=5}
 if(e.e==='catch')earV+=4;if(e.e==='warn'){earV-=7}
 if(e.e==='notice'){S.shake=.35;S.gauge=T;S.pairN=e.why==='pair'?e.o.n:null;e.why==='pair'?say('A PAIR. OH NO.',14):say('HELLO?',22);mood('thWide',1.6)}
 if(e.e==='snap'){say('OW.',26,1.3);mood('thStun',TUNE.snapStun);S.shake=.3;earV+=14}
 if(e.e==='ring'){say('NOT MY PHONE.',13,1.2);mood('thWide',1.2)}
 if(e.e==='pink'){say('OOPS.',24,1.3);mood('thWide',1.4)}
 if(e.e==='splash')for(let i=0;i<7;i++)S.bits.push({x:D.x+e.x+rnd(-50,50),y:D.y+TUNE.water,vx:rnd(-150,150),vy:rnd(-420,-150),r:rnd(5,11),c:i%2?COL.b:COL.p});
 if(e.e==='won'){const G=S.G;S.total+=G.got.length;S.time+=G.t;G.got.forEach(n=>S.stash.push(n));miss=0;S.done=S.k+1;mood('thHappy',9);G.hand.s='ready';G.hand.item=null;go('clear')}
 if(e.e==='lost'){miss++;S.time+=S.G.t;S.why=S.G.over;go('caught')}}
function finish(){S.isBest=!S.best||S.time<S.best;if(S.isBest){S.best=S.time;try{localStorage.setItem('youhadtwo.best',String(S.best))}catch(e){}}go('result');SFX.won()}
const mmss=s=>{s=Math.round(s);return Math.floor(s/60)+':'+('0'+s%60).slice(-2)};
/* ===== remote ===== */
const NEXT={c1:'c2',c2:'c3',c3:'c4',c4:'how'};
function ok(){audio();if(menu){SFX.pick();const c=menu.i,q=menu.quit;if(c===0){menu=null;return}menu=null;if(q){window.close();return}go('splash');return}
 const m=S.m,t=S.t;
 if(m==='splash'){SFX.pick();told?fresh():go('c1')}
 else if(NEXT[m]){if(t>.2)go('how')}
 else if(m==='how'){if(t>.5){told=true;SFX.pick();fresh()}}
 else if(m==='card'){if(t>.5)go('play')}
 else if(m==='play')S.G.grab();
 else if(m==='clear'){if(t>.8){go('home')}}
 else if(m==='home'){if(t>1)after()}
 else if(m==='caught'){if(t>1){SFX.pick();begin(S.k)}}
 else if(m==='result'){if(t>1.6){SFX.pick();fresh()}}}
const after=()=>{S.k+1<LOADS?begin(S.k+1):finish()};
function dir(d){if(menu){menu.i=menu.i?0:1;SFX.hop();return}if(S.m==='play')S.G.move(d)}
function back(){audio();if(menu){menu=null;return}SFX.hop();menu={i:0,quit:S.m==='splash'}}
addEventListener('keydown',e=>{const k=e.keyCode,n=e.key;if(n==='Enter'||k===13||n===' '){e.preventDefault();if(!e.repeat)ok()}else if(n==='ArrowLeft'||k===37){e.preventDefault();if(!e.repeat)dir(-1)}else if(n==='ArrowRight'||k===39){e.preventDefault();if(!e.repeat)dir(1)}else if(n==='ArrowUp'||n==='ArrowDown'||k===38||k===40){e.preventDefault();if(menu&&!e.repeat)dir(1)}else if(k===461||n==='GoBack'||n==='Escape'||k===27){e.preventDefault();if(!e.repeat)back()}});
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect(),z=Math.min(r.width/W,r.height/H),x=(e.clientX-r.left-(r.width-W*z)/2)/z,y=(e.clientY-r.top-(r.height-H*z)/2)/z;
 if(menu){if(y>500&&y<760){menu.i=x<W/2?0:1;ok()}return}
 if(S.m==='play'&&Math.hypot(x-D.x,y-D.y)<D.R){const l=TUNE.lanes.map((q,i)=>[Math.abs(x-D.x-q),i]).sort((a,b)=>a[0]-b[0])[0][1],h=S.G.hand.lane;if(l!==h)S.G.move(l-h);else ok()}else ok()});
function away(){if(ac&&ac.state==='running')ac.suspend();if(S.m==='play'&&!menu)menu={i:0,quit:false}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)away();else if(ac)ac.resume()});addEventListener('blur',away);addEventListener('focus',()=>{if(ac)ac.resume()});addEventListener('contextmenu',e=>e.preventDefault());
/* ===== time ===== */
function step(dt){T+=dt;if(menu)return;S.t+=dt;S.moodT-=dt;S.sayT-=dt;S.shake=Math.max(0,S.shake-dt);{const G=S.G;S.hide=G&&G.boss.s==='look'&&!(G.hold>0&&G.why==='seen')}S.duck=(S.duck||0)+((S.hide&&S.m==='play'?1:0)-(S.duck||0))*Math.min(1,dt*17);earV+=(-earA*90-earV*7)*dt;earA=clamp(earA+earV*dt,-.6,.6);if(S.moodT<=0)S.mood=null;if(S.sayT<=0)S.say=null;
 for(const b of S.bits){b.vy+=1300*dt;b.x+=b.vx*dt;b.y+=b.vy*dt}S.bits=S.bits.filter(b=>b.y<D.y+TUNE.water+6);
 const m=S.m,cue=(t,f)=>{if(S.t>=t&&S.step===cue.n){S.step++;f()}cue.n++};cue.n=0;
 if(m==='c1'){cue(.1,SFX.plop);cue(.6,SFX.plop);cue(1.1,SFX.plop);cue(1.6,SFX.splash)}
 if(m==='c2'){cue(.2,SFX.splash);cue(.9,SFX.hop);cue(1.5,SFX.catch)}
 if(m==='c3')cue(.35,SFX.seen);if(m==='c4')cue(.7,SFX.steal);
 if(m==='card')cue(.1,()=>tone(196,392,.2,.12,'square'));
 if(m==='clear')cue(.05,()=>{});
 if(m==='home'){cue(.7,SFX.plop);cue(.9,SFX.steal)}
 if(CUT[m]&&S.t>CUT[m]){if(NEXT[m])go(NEXT[m]);else if(m==='how'){told=true;fresh()}else if(m==='card')go('play');else if(m==='clear')go('home');else if(m==='home')after()}
 if(m==='play'){const G=S.G;tune(dt);G.step(dt);const L=G.ev.splice(0);for(const e of L)hear(e)}}
/* ===== the drum ===== */
function drum(G,quiet){S.pinkNow=G.pink>0;const X=D.x,Y=D.y;put('play',0,0);put('port',X,Y);
 const b=G.boss,on=b.s!=='away';if(on){g.save();g.beginPath();g.arc(X,Y,D.port,0,7);g.clip();boss(G,b,X,Y);g.restore()}put('ring',X,Y);
 put('spin',X,Y,{r:G.paddles[0].deg*Math.PI/180});
 const f=clamp(G.left/G.full,0,1);if(!quiet){const hot=G.left<9&&Math.floor(T*5)%2;g.lineCap='butt';arc(X,Y,D.R+24,26,hot?COL.o:COL.c,-Math.PI/2,-Math.PI/2+Math.PI*2*f);const a=-Math.PI/2+Math.PI*2*f;g.fillStyle=COL.b;g.beginPath();g.arc(X+Math.cos(a)*(D.R+24),Y+Math.sin(a)*(D.R+24),19,0,7);g.fill();g.fillRect(X-4,Y-D.R-42,8,36)}
 const hit=!quiet&&G.hand.s==='ready'&&!G.hand.stun&&G.boss.s!=='look'?G.inReach():null;
 const thing=o=>{let sx=1,sy=1,k=0;if(o.s==='air'){const v=clamp(o.vy/900,-.12,.12);sy=1+v;sx=1-v*.6;k=Math.sin(T*9+o.id)*.05}if(o.s==='pool')k=Math.sin(T*2+o.id)*.05;const s=o===hit?1.13:1;
  put(o.kind==='sock'?'s_'+o.n:o.n,X+o.x,Y+o.y,{r:o.r,sx,sy,k,s});if(o.sad>0&&o.s!=='hand')face2(o)};
 const face2=o=>{put('worry',X+o.x-8,Y+o.y-6,{s:pop(3.2-o.sad)});if(o.sad<2.7)put('tear',X+o.x-40,Y+o.y+14+(T*70)%46)};
 for(const o of G.items)if(o.s==='pool')thing(o);for(const o of G.items)if(o.s==='lift')thing(o);for(const o of G.items)if(o.s==='air')thing(o);
 /* water: always level, whatever the drum does */
 const wy=Y+TUNE.water+Math.sin(T*2.1)*3;g.save();g.beginPath();g.arc(X,Y,D.R,0,7);g.clip();put('water',X+((T*46)%80)-40,wy);for(let i=0;i<9;i++)put(i%3?'bub1':'bub2',X-330+i*82+Math.sin(T*.8+i*2)*16,wy-4+Math.sin(T*2+i)*4,{s:.75+(i*37%50)/100});g.restore();
 for(const q of S.bits){g.fillStyle=q.c;g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.fill()}return hit}
function boss(G,b,X,Y){const w=G.warn;let lx=0,fy=null,st=0;const N='oface';
 if(b.s==='warn'){const q=b.t/w;lx=b.fake?330-q*420:Math.max(0,330*(1-q/.5));st=q<(b.fake?1:.5)?Math.abs(Math.sin(b.t*13))*14:0;if(!b.fake&&q>.55)fy=-470*(1-out((q-.55)/.45))}
 else if(b.s==='pass'){lx=-90-b.t/.55*260;st=Math.abs(Math.sin(b.t*13))*14}
 else if(b.s==='look')fy=0;
 else if(b.s==='leave'){const q=b.t/.55;fy=-470*ease(q*1.6);lx=q>.4?(q-.4)*600:0;st=Math.abs(Math.sin(b.t*13))*14}
 put('legs',X+lx,Y+20-st);if(fy===null)return;const caught=G.hold>0&&G.why==='seen',y=Y+10+fy;
 put(caught?'oshock':N,X,y,{s:caught?1.04:1});let px=0,py=0;if(caught){px=16;py=-14}else if(b.s==='look'){const q=b.t*1.7;px=Math.sin(q*2.2)*26;py=Math.cos(q*1.3)*10+4}put('opup',X+px,y+py);if(fy===0)put('palms',X,Y+80)}
function handAt(G){const h=G.hand,X=D.x+h.x,Y=D.y+TUNE.handY,home=[HATCH.x-215,800];let x=X,y=Y,im='hOpen';
 if(h.s==='close'||h.s==='pull'){const o=h.item;if(o){const ox=D.x+o.fx,oy=D.y+o.fy;if(h.s==='close'){const q=out(h.t/TUNE.close);x=X+(ox-X)*q;y=Y+(oy-Y)*q}else{const q=ease(h.t/TUNE.pull);x=ox+(home[0]-ox)*q;y=oy+(home[1]-oy)*q-Math.sin(q*Math.PI)*70}im='hShut'}}
 else if(h.s==='miss'){im=h.t<.2?'hShut':'hOpen';y=Y+Math.sin(clamp(h.t/TUNE.miss,0,1)*Math.PI)*34}
 else if(h.s==='out'){const q=out(h.t/TUNE.out);x=home[0]+(X-home[0])*q;y=home[1]+(Y-home[1])*q}
 return{x,y,im}}
function crew(G,hit){const h=G.hand,look=G.boss.s==='look',seen=G.hold>0&&G.why==='seen',hide=look&&!seen,X=HATCH.x;const du=S.duck||0,fy=700+du*335;
 let p=handAt(G);const stun=h.stun>0;if(stun){const q=1-h.stun/TUNE.snapStun;p={x:X-250-Math.cos(q*20)*30*(1-q),y:560+Math.sin(q*16)*26*(1-q)+q*60,im:'hOpen'}}
 const n=S.mood||(G.boss.s==='warn'?'thWide':'thIdle'),l=[clamp((p.x-1500)/60,-11,3),clamp((p.y-600)/40,-6,6)];
 guy(n,X+(stun?Math.sin(T*50)*5:0),fy,{look:l,sy:1+Math.sin(T*3)*.006,ear:G.boss.s==='warn'?-.1:0});
 put('lip',X,870);
 const sx=X-104,sy=830+du*70;if(hide)p.im='hPup';noodle(sx,sy,p.x+76,p.y+6,14+Math.sin(T*2.4)*(hide?0:9));
 if(h.item){const o=h.item;put(o.kind==='sock'?'s_'+o.n:o.n,p.x-4,p.y+54,{r:o.r*.4+(h.s==='pull'?-.25:0)});if(o.n==='bra'&&h.s==='pull'){g.lineCap='round';g.beginPath();g.moveTo(p.x-60,p.y);g.lineTo(D.x+o.fx-60,D.y+o.fy-70);g.lineWidth=12;g.strokeStyle=COL.b;g.stroke()}}
 put(p.im,p.x+60,p.y,{s:hit?1.12:1,r:hide?Math.sin(T*1.5)*.03:0});
 if(!hide&&h.s==='ready'&&!stun&&S.k===0&&S.m==='play'){if(hit&&G.wants(hit)&&G.got.length<2)put('ok',p.x+190,p.y-96,{s:.85+.08*Math.sin(T*14)});else if(G.t<5)put('arrows',p.x-20,p.y-110,{s:.8})}}
function hud(G){text('LOAD '+(S.k+1),9.5,'lp',1.8,262,112);const n=G.names.length,rows=Math.ceil(n/2);for(let r=0;r<rows;r++){const y=232+r*190,sw=Math.sin(T*1.3+r)*4;g.beginPath();g.moveTo(-10,y-10);g.quadraticCurveTo(190,y+34+sw,D.x+4-Math.sqrt(Math.pow(D.R+44,2)-Math.pow(y-14-D.y,2)),y-14);g.lineWidth=8;g.strokeStyle=COL.p;g.stroke();
  for(let c=0;c<2;c++){const i=r*2+c;if(i>=n)break;const x=130+c*150,py=y+12,s=S.pegs[i];if(s){const a=T-s.t,z=.72*pop(a);put(G.L.show?'s_'+s.n:'secret',x+8,py+78,{s:z,r:Math.sin(a*7)*.35*Math.exp(-a*2)+Math.sin(T*1.6+i)*.04})}put('peg',x,py)}}
 const m=G.maxEyes;for(let i=0;i<m;i++){const o=i<G.eyes,x=1596+(i-(m-1)/2)*156;put(o?'eye1':'eye0',x,112,{s:o&&i===G.eyes-1?pop(T-(S.gauge||0),.3):1})}}
function play(){const G=S.G;g.save();if(S.shake>0)g.translate(Math.sin(T*90)*S.shake*26,Math.cos(T*77)*S.shake*18);const hit=drum(G);hud(G);crew(G,hit);
 if(G.hold>0&&S.pairN){const q=TUNE.beat-G.hold,z=pop(q,.25)*1.35,a=Math.sin(q*9)*.08,n='s_'+S.pairN;put(n,D.x-118+ease(q*3)*18,D.y+80,{s:z,r:-.12+a,sx:1});put(n,D.x+138-ease(q*3)*18,D.y+80,{s:z,r:.12-a,sx:-1});put('love',D.x-122,D.y+72,{s:1.35});put('love',D.x+140,D.y+72,{s:1.35});put('heart',D.x+8,D.y-60-q*30,{s:pop(q-.25)*1.2})}
 if(S.say)text(S.say[0],S.say[1],'slab',2,D.x,D.y-275,{r:-.05,s:pop(T-S.sayA,.18)});g.restore();S.pinkNow=false}
/* ===== stills ===== */
const okhint=(w,x,y,st)=>{put('ok',x,y,{s:.85+.05*Math.sin(T*5)});text(w,8.5,st||'plate',1.8,x+72+wordW(w,8.5,2.42)/2+18,y)};
function splash(){put('splash',0,0);const lookL=Math.sin(T*.9)>.2;g.save();guy('thIdle',1400,590+Math.sin(T*1.6)*5,{s:1.32,look:[lookL?-10:9,0]});put('splip',1400,620);g.restore();const sw=Math.sin(T*1.8)*.07;noodle(1236,850,1010,730,20+Math.sin(T*1.8)*8,46);put('s_stripe',905,805,{s:1.25,r:sw+.1});put('hShut',960,728,{s:1.3,r:.1});put('title',152,108);okhint('START',154,978)}
function pairHop(t){const x=300+t*480,y=700-Math.abs(Math.sin(t*5.2))*150;return[x,y]}
function cuts(m,t){
 if(m==='c1'){put('cardbg',0,0);put('machineO',1350,560,{s:1.08});const inn=ease((t-1.35)/.45),[x,y]=pairHop(Math.min(t,1.35)),fx=x+(1350-x)*inn,fy=y+(560-y)*inn-Math.sin(inn*Math.PI)*150,z=1.5*(1-inn*.55);if(t<1.85){const a=Math.sin(t*10)*.1;put('s_dots',fx-105*z*.75,fy,{s:z,r:-.1+a});put('s_dots',fx+110*z*.75,fy,{s:z,r:.1-a,sx:-1});put('love',fx-85*z,fy-6,{s:z});put('love',fx+85*z,fy-6,{s:z});put('heart',fx,fy-190*z*.8-t*14,{s:z*.8*pop(t-.2)})}}
 if(m==='c2'){S.pinkNow=false;g.save();g.translate(D.x,D.y);g.scale(1.45,1.45);g.translate(-D.x-60,-D.y+20);put('play',0,0);put('port',D.x,D.y);put('ring',D.x,D.y);put('spin',D.x,D.y,{r:t*1.1});
   const pull=ease((t-1.55)/.5),bob=Math.sin(t*4)*10,cx=D.x-10,cy=D.y-20+bob;g.save();g.beginPath();g.arc(D.x,D.y,D.R,0,7);g.clip();put('water',D.x+(t*46)%80-40,D.y+TUNE.water);g.restore();
   put('s_dots',cx-86,cy,{s:1.15,r:-.1});t<1.55?put('love',cx-94,cy-6,{s:1.15}):put('worry',cx-94,cy-6,{s:1.15*pop(t-1.7)});if(t>2)put('tear',cx-126,cy+26+(t*60)%40);
   const rx=cx+90+pull*620,ry=cy-pull*60,reach=ease((t-.5)/.9),hx=pull>0?rx:cx+520-reach*400,hy=pull>0?ry-50:cy-50;put('s_dots',rx,ry,{s:1.15,r:.1+pull*.5,sx:-1});if(t<1.4)put('love',rx+8,ry-6,{s:1.15});else if(t<1.55)put('worry',rx+8,ry-6,{s:1.15});
   if(t>.5){noodle(D.x+640,D.y+230,hx+90,hy+4,20);put(t>1.45?'hShut':'hOpen',hx+76,hy)}g.restore()}
 if(m==='c3'){put('cardbg',0,0);put('oface',820,640,{s:1.75});put('opup',820+38,640+30,{s:1.75});put('s_dots',1390,650+Math.sin(t*3)*8,{s:2.1,r:Math.sin(t*3)*.06});put('worry',1376,640+Math.sin(t*3)*8,{s:2});if(t>.35)text('I HAD TWO.',14.5,'slab',2,1385,225,{s:pop(t-.35),r:-.03})}
 if(m==='c4'){put('home',0,0);guy('thIdle',640,640,{s:1.5,look:[t>.6?9:-9,0]});noodle(470,900,330,650,20,54);put('s_dots',260,720,{s:1.5,r:.1+Math.sin(t*3)*.05});put('hShut',312,640,{s:1.55});if(t>.7)text('YOU HAD TWO.',13.5,'slab',2,1370,650,{s:pop(t-.7),r:.03})}}
function how(t){put('cardbg',0,0);const xs=[372,960,1548],y=430;xs.forEach((x,i)=>{const z=pop(t-.1-i*.35,.3);if(!z)return;g.save();g.translate(x,y);g.scale(z,z);put('card',0,0);
  if(i===0){const p=(t*.7)%1.6,q=ease((p-.5)/.5);put('s_check',-120,-60,{s:1.15,r:-.05});if(p>.6)put('worry',-128,-66,{s:1.1});put('s_check',70+q*90,-60-q*60,{s:1.15,r:.05+q*.2});put('hShut',150+q*90,-130-q*60);text('TAKE ONE',9,'lb',1.9,0,170);put('yes',0,264,{s:.5})}
  if(i===1){put('s_check',-80,-60,{s:1.15,r:-.1});put('s_check',80,-60,{s:1.15,r:.1,sx:-1});put('love',-86,-66,{s:1.15});put('love',84,-66,{s:1.15});put('heart',0,-215+Math.sin(T*4)*8,{s:.9});text('NEVER BOTH',7.4,'lb',1.9,0,170);put('no',0,264,{s:.5})}
  if(i===2){g.save();g.beginPath();g.arc(0,-100,178,0,7);g.clip();put('port',0,-100);put('oface',0,-92,{s:.76});put('opup',Math.sin(T*2)*18,-90,{s:.76});g.restore();arc(0,-100,182,16,COL.b);put('hPup',130,70,{s:1.15});text('ACT NATURAL',7,'lb',1.9,0,170);put('ok',-60,264,{s:.6});put('arrows',-60,264,{s:.55});put('no',90,264,{s:.45})}g.restore()});
 put('arrows',800,915);put('hOpen',830,915,{s:.8});put('ok',1090,915,{s:1+.05*Math.sin(T*5)});put('hShut',1240,915,{s:.95})}
function card(t){put('cardbg',0,0);const x=t<.25?-700*(1-out(t/.25)):0,n=NEW[S.k],L=TUNE.loads[S.k];text('LOAD '+(S.k+1),25,'slab',2.2,590+x,400,{r:-.03});
 S.G.names.slice(0,8).forEach((q,i)=>{const z=pop(t-.2-i*.05)*.8;const w=S.G.names.length;put(L.show||true?'s_'+q:'secret',590+(i-(w-1)/2)*126,740,{s:z,r:(i%2?-1:1)*.06})});
 const z=pop(t-.45,.3);if(!z)return;if(n){g.save();g.translate(1440,470);g.scale(z,z);g.rotate(.03);put('carddots',0,0);put(n,0,-90,{s:n==='bra'?1.7:1.5,r:Math.sin(T*5)*.06});if(t>.9)put('no',165,45,{s:.95*pop(t-.9)});text('DO NOT',11,'lb',1.9,0,240);g.restore()}
 else if(S.k===4){for(let i=0;i<2;i++)put('eye1',1350+i*190,450,{s:1.3*z});text('ONLY 2',13,'slab',2,1445,600,{s:z})}
 else{guy('thIdle',1450,620+(1-ease((t-.45)/.3))*500,{s:1.5,look:[-9,0]})}}
function clear(t){drum(S.G,true);S.pinkNow=false;g.save();put('lip',HATCH.x,870);g.restore();crew(S.G,null);const n=S.G.names.length*2;if(t>.25)text('YOU HAD '+n+'.',20,'slab',2,D.x,400,{s:pop(t-.25),r:-.03});if(t>.95)text('NOW '+n/2+'.',26,'slab',2.1,D.x+40,640,{s:pop(t-.95),r:.03})}
function home(t){const k=S.done||S.k+1,has=i=>i<k||(i===k&&t>.65),z=i=>i<k?1:pop(t-.65,.35),X=668,st=S.stash;put('home',0,0);
 if(has(4)){const n=7;g.beginPath();g.moveTo(224,250);g.quadraticCurveTo(660,475,1096,250);g.lineWidth=8;g.strokeStyle=COL.p;g.stroke();for(let i=0;i<n;i++){const q=(i+1)/(n+1),x=224+872*q,y=250+225*2*q*(1-q);put('s_'+st[(i*3+7)%st.length],x+4,y+58*z(4),{s:.56*z(4),r:Math.sin(T*1.5+i)*.07})}}
 const sw=Math.sin(T*1.1)*.03;g.save();g.translate(X,300);g.rotate(sw);g.translate(-X,-300);const zz=z(1);if(k===1&&t<.65){g.restore();guy('thIdle',640,700,{s:.75,look:[9,0]})}else{g.save();g.beginPath();g.rect(0,0,1920,692);g.clip();guy(t>2.4&&k<5?'thHappy':'thIdle',470,608,{s:.72,r:-1.22,look:[2,0]});g.restore();put('hammock',X,640,{sy:zz,sx:1});g.restore()}
 if(has(3))put('shade',660,188,{s:z(3)*1.1,r:Math.sin(T*1.3)*.05});
 if(has(2)){put('rod',1420,214,{sx:z(2)});put('s_'+st[3],1268,366,{s:1.55*z(2),sx:-1,r:Math.sin(T*1.2)*.03});put('s_'+st[4],1572,366,{s:1.55*z(2),r:Math.sin(T*1.2+1)*.03})}
 if(has(5)){put('doll',1256,884,{s:.8,sy:z(5)});if(t>1.4)put('heart',1410,610+Math.sin(T*3)*8,{s:pop(t-1.4)})}
 if(k===1&&t<.65)return;const cum=st.length;{const w='HOME: '+cum+' SOCKS.';text(w,12,'slab',2,126+wordW(w,12,2.62)/2,980)}}
function caught(t){put('yard',0,0);const X=960,sw=Math.sin(T*1.5)*.05,names=(S.G.got.length?S.G.got:S.G.names).slice(0,2),ry=x=>232+70*(1-Math.pow((x-960)/850,2));
 g.beginPath();g.moveTo(96,232);g.quadraticCurveTo(960,372,1824,232);g.lineWidth=10;g.strokeStyle=COL.b;g.stroke();
 [380,1540].forEach((x,i)=>{const n='s_'+(names[i]||names[0]),y=ry(x);[-88,88].forEach((d,j)=>{put(n,x+d,y+150,{s:1.3,r:(j?-.05:.05)+Math.sin(T*1.5+i)*.04,sx:j?-1:1});put('love',x+d*1.02,y+145,{s:1.25});put('peg',x+d,ry(x+d)+10,{s:1.2})});put('heart',x,y+66+Math.sin(T*3+i)*6,{s:.7})});
 g.save();g.translate(X,300);g.rotate(sw);g.translate(-X,-300);const dy=(1-out(t/.4))*-700;g.translate(0,dy);put('earS',X-72,520,{sy:.84,r:.1});put('earB',X+66,520,{sy:1.36});put('fluff',X,545,{sx:1.02+Math.sin(T*3)*.01});put('fface',X,610);put('pup',X+Math.sin(T*.8)*8,617);put('peg',X-68,306,{s:1.5});put('peg',X+66,308,{s:1.5});g.restore();
 if(t>.6)text(S.why==='time'?'WASH IS OVER.':'HUNG OUT TO DRY.',12,'slab',2,730,975,{s:pop(t-.6)});if(t>1)okhint('AGAIN',1450,975,'slab')}
function result(t){put('sofa',0,0);const st=S.stash,b='s_',n1=st[st.length-1],n2=st[st.length-2];put('sitter',400,430,{s:.8});put('opup',400+Math.sin(T*1.1)*14,430-.8*150+18,{s:.74});put(b+n1,268,868,{s:1.15,sx:-1});put(b+n2,532,868,{s:1.15});
 [[760,945,.4],[880,955,-.7],[1010,950,1.2],[1130,950,.2]].forEach((p,i)=>put(b+st[i*3],p[0],p[1],{r:p[2],s:.95}));
 g.save();g.beginPath();g.arc(1570,610,140,0,7);g.clip();guy('thHappy',1570,640,{s:.6});g.restore();noodle(1500,700,1310,560+Math.sin(T*7)*22,10,24);put('hOpen',1296,556+Math.sin(T*7)*22,{s:.8,r:1.1+Math.sin(T*7)*.2});
 const n=S.total;if(t>.4)text('YOU HAD '+n*2+'.',15,'slab',2,1060,140,{s:pop(t-.4),r:-.02});if(t>1)text('NOW '+n+'.',14,'slab',2,932,285,{s:pop(t-1),r:.02});if(t>1.5){text(mmss(S.time),9,'lb',1.9,890,440);text((S.isBest?'NEW BEST':'BEST '+mmss(S.best)),7,'lb',1.9,890,535)}
 if(t>1.6)okhint('AGAIN',1478,980)}
function menuDraw(){g.fillStyle='rgba(45,34,64,.72)';g.fillRect(0,0,W,H);text(menu.quit?'LEAVING?':'PAUSED.',24,'slab',2,W/2,330,{r:-.02});[[660,menu.quit?'STAY':'PLAY'],[1260,menu.quit?'LEAVE':'QUIT']].forEach((b,i)=>{const on=menu.i===i;g.save();g.translate(b[0],630);if(on)g.scale(1.08,1.08);g.fillStyle=COL.b;g.fillRect(-226,-96,460,200);g.fillStyle=on?COL.c:COL.p;g.fillRect(-230,-100,460,200);if(on){g.lineWidth=12;g.strokeStyle=COL.b;g.strokeRect(-226,-104,460,200)}text(b[1],13,on?'lp':'lb',1.9,0,0);g.restore()});put('arrows',850,870,{s:.8});put('ok',1090,870,{s:.9})}
function draw(){g.setTransform(1,0,0,1,0,0);const m=S.m,t=S.t;S.pinkNow=false;if(m==='splash')splash();else if(m[0]==='c'&&m.length===2)cuts(m,t);else if(m==='how')how(t);else if(m==='card')card(t);else if(m==='play')play();else if(m==='clear')clear(t);else if(m==='home')home(t);else if(m==='caught')caught(t);else if(m==='result')result(t);if(menu)menuDraw()}
function loop(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;if(!stopped){step(dt);draw()}requestAnimationFrame(loop)}
/* print everything once, a few at a time, then open */
(function(){const jobs=Object.keys(ART).map(n=>[n,false]).concat(PINKED.map(n=>[n,true]));let i=0,done=0;
 const next=()=>{if(i>=jobs.length)return Promise.resolve();const j=jobs[i++];return bake(ART[j[0]],1,j[1]).then(c=>{(j[1]?PINK:IMG)[j[0]]=c;done++;g.fillStyle=COL.o;g.fillRect(0,0,W,H);g.lineCap='round';arc(960,540,120,26,COL.b);arc(960,540,120,26,COL.c,-Math.PI/2,-Math.PI/2+Math.PI*2*done/jobs.length);return next()})};
 Promise.all([next(),next(),next()]).then(()=>{const c=document.createElement('canvas');c.width=c.height=500;const q=c.getContext('2d');q.beginPath();q.arc(250,250,D.port+4,0,7);q.clip();q.drawImage(IMG.room,0,0);c.ox=c.oy=250;IMG.port=c;
  [['START',8.5,'plate',1.8],['AGAIN',8.5,'plate',1.8],['AGAIN',8.5,'slab',1.8],['A PAIR. OH NO.',14,'slab',2],['HELLO?',22,'slab',2],['OW.',26,'slab',2],['NOT MY PHONE.',13,'slab',2],['OOPS.',24,'slab',2],['I HAD TWO.',17,'slab',2],['YOU HAD TWO.',14.5,'slab',2]].forEach(w=>text(w[0],w[1],w[2],w[3],-9999,0));
  /* the front of the hole he sits in is cut out of the same print, so the dots run on */
  [IMG,PINK].forEach(M=>{const L=document.createElement('canvas');L.width=1920;L.height=1080;const l=L.getContext('2d'),X=HATCH.x,Y=HATCH.y-30;l.beginPath();l.moveTo(X-300,Y);l.lineTo(X-196,Y);l.ellipse(X,Y,196,150,0,Math.PI,0,true);l.lineTo(1920,Y);l.lineTo(1920,1080);l.lineTo(X-300,1080);l.clip();l.drawImage(M.play,0,0);l.beginPath();l.ellipse(X,Y,196,150,0,Math.PI,0,true);l.lineWidth=16;l.strokeStyle=COL.p;l.stroke();const c=document.createElement('canvas');c.width=620;c.height=1080-Y;c.getContext('2d').drawImage(L,-(X-300),-Y);c.ox=300;c.oy=0;M.lip=c});
  {const c=document.createElement('canvas');c.width=980;c.height=460;const q=c.getContext('2d');q.beginPath();q.rect(0,0,980,460);q.arc(490,0,386,0,Math.PI*2,true);q.clip();q.drawImage(IMG.splash,-910,-620);c.ox=490;c.oy=0;IMG.splip=c}
  window.YHT={S,step,draw,ok,dir,back,begin,go,IMG,get stopped(){return stopped},set stopped(v){stopped=v},get menu(){return menu},set menu(v){menu=v}};requestAnimationFrame(loop)}).catch(e=>{document.title='ERROR '+e.message;throw e})})();
