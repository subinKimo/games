/* I SAID BOO. Screens, story, buttons, sound. */
var CV=document.getElementById('c'),C=CV.getContext('2d'),W=1920,H=1080;
/* ---- sound: a small toy organ made with code. Starts after the first press. ---- */
var SND=(function(){var A=null,M=null;function on(){if(!A){try{var X=window.AudioContext||window.webkitAudioContext;A=new X();M=A.createGain();M.gain.value=.5;M.connect(A.destination)}catch(e){A=null}}if(A&&A.state==='suspended')A.resume()}
 function n(f,d,o){if(!A)return;o=o||{};var t=A.currentTime+(o.at||0),g=A.createGain(),s=A.createOscillator();s.type=o.w||'triangle';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);
  if(o.vib){var l=A.createOscillator(),lg=A.createGain();l.frequency.value=o.vib;lg.gain.value=f*.04;l.connect(lg);lg.connect(s.frequency);l.start(t);l.stop(t+d+.05)}
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(o.v||.2,t+(o.a||.012));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(g);g.connect(M);s.start(t);s.stop(t+d+.05)}
 function m(k){return 261.6*Math.pow(2,k/12)}
 return{on:on,hold:function(){if(A&&A.state==='running')A.suspend()},back:function(){if(A&&A.state==='suspended')A.resume()},
  whoosh:function(){n(190,.22,{w:'sine',to:330,v:.12,a:.06})},tok:function(){n(900,.05,{w:'square',to:320,v:.12});n(180,.09,{v:.25,at:.02})},low:function(){n(110,.16,{w:'sine',v:.25})},
  pick:function(){n(m(12),.09,{v:.16});n(m(19),.12,{v:.16,at:.06})},put:function(){n(m(12),.08,{v:.16});n(m(5),.12,{v:.18,at:.06})},
  sing:function(k,v){n(m(k+7),.24,{w:'triangle',v:.13*v,a:.03,vib:6,at:.14})},door:function(o){n(o?240:320,.2,{w:'sawtooth',to:o?330:200,v:.05,at:.15});n(120,.06,{v:.2,at:.32})},
  happy:function(){[0,4,7,12].forEach(function(k,i){n(m(k+7),.16,{v:.14,at:i*.06})})},eek:function(){n(700,.3,{w:'square',to:1300,v:.06})},click:function(){n(1500,.03,{w:'square',v:.08})},
  boo:function(love){if(love){[0,4,7,12,16,19].forEach(function(k,i){n(m(k),.5,{v:.13,at:.2+i*.07})});return}n(300,.9,{w:'sine',to:90,v:.3,vib:7,at:.1})},scream:function(){n(620,.7,{w:'sawtooth',to:1150,v:.09,vib:13});n(630,.75,{w:'square',to:1100,v:.04,vib:11})},
  booSmall:function(){n(240,.35,{w:'sine',to:130,v:.2,vib:7,at:.2})},undo:function(){n(m(7),.1,{v:.13,to:m(0)})},ok:function(){n(m(7),.08,{v:.15});n(m(14),.12,{v:.13,at:.05})},mv:function(){n(m(12),.05,{v:.1})},
  tape:function(){for(var i=0;i<7;i++)n(150+i*14,.05,{w:'sawtooth',v:.05,at:i*.035})},stamp:function(){n(90,.14,{w:'square',v:.16,to:50})},sad:function(){n(m(4),.4,{v:.1});n(m(0),.7,{v:.1,at:.35})}}})();

/* ---- progress kept on the TV ---- */
var SAVE={open:1,best:{},end:0};try{var sv=JSON.parse(localStorage.getItem('isaidboo')||'null');if(sv&&sv.open)SAVE=sv}catch(e){}
function save(){try{localStorage.setItem('isaidboo',JSON.stringify(SAVE))}catch(e){}}

var SC='splash',T=0,DATA=null,PL=null,MENU=null,SEL=0,HITS=[],WAITING=false,LAST=0,SWIPE=9;
function go(n,d){SC=n;T=0;DATA=d;SEL=0;MENU=null;SWIPE=0;if(n==='album')SEL=Math.min(SAVE.open,10)-1}
function hit(x,y,w,h,f){HITS.push([x,y,w,h,f])}
function bg(col){C.fillStyle=col;C.fillRect(0,0,W,H)}
function okHint(w,x,y,o){o=o||{};var bw=tw(w,40)+150;ink(C,p2(box(x,y-44,bw,88)),o.f||P,1);key(C,'OK',x+52,y,28);text(C,w,x+100,y+20,40,K);hit(x,y-44,bw,88,function(){press('O')});return bw}
function blink(t){return(t%3.4)<.12}

/* small room picture used by cards and story. lights on or off, then a painter works in room units (290 x 226, floor at 0) */
function room(x,y,w,h,lit,fn,o){o=o||{};C.save();var p=p2(box(x,y,w,h));C.save();C.strokeStyle=P;C.lineWidth=LW+14;C.stroke(p);C.restore();C.fillStyle=lit?Y:K;C.fill(p);C.save();C.clip(p);
 var s=h/226;C.translate(x+w/2,y+h-8);if(o.deco)DECO[o.deco].forEach(function(d){C.save();C.translate(-w/2,0);C.scale(s,s);C.strokeStyle=lit?'#a86a14':D;C.lineWidth=LW/s;C.stroke(p2(d));C.restore()});
 fn(s,w/2);C.restore();C.strokeStyle=K;C.lineWidth=LW;C.lineJoin='miter';C.stroke(p);C.restore()}
function cap(s,x,y,h,f,w){text(C,s,x,y,h||34,f||K,{a:'c',fit:w||0})}
function mark(ok,x,y,s){spr(C,[[ok?'M-26 -4L-6 20L34 -30':'M-24 -24L24 24M24 -24L-24 24',ok?K:K,'l',1]],x,y,s||1,{halo:0})}

/* ---- level words ---- */
var STORY=[null,
 {t:'SHE SINGS.',s:5,r:['A CUP FLOATED.','COFFEE WAS NICE.']},
 {t:'SHE LIKES LIGHT.',s:5,r:['DARK CORNERS.','VERY ROMANTIC.']},
 {t:'WALLS.',s:4,r:['THE WALLS KNOCK.','CHATTY HOUSE.']},
 {t:'HER LAMP.',s:4,r:['MY LAMP LEFT ME.','I WISH IT WELL.']},
 {t:'ONE PER STOOL.',s:3,r:['A DUCK MOVED IN.','PAYS NO RENT.']},
 {t:'HER DOORS.',s:3,r:['SAW A CUP. SCREAMED.','CUP WAS CLEAN.']},
 {t:'HER SONG.',s:2,r:['RADIO WALKS AROUND.','GOOD TASTE, THOUGH.']},
 {t:'TWO THINGS.',s:2,r:['THE DUCK CAN FLY.','NOBODY TOLD ME.']},
 {t:'THE LAST BOX.',s:1,r:['MOVING OUT.','WILL MISS THE COFFEE.']},
 {t:'TOO QUIET.',s:5,r:['BOO MAKES','GREAT COFFEE.']}];

/* ---- the picture that explains the one new thing ---- */
function G1(s,x,y,o){ghost(C,x*s,(y||-8)*s,s*.78,o)}
function H1(s,x,o){her(C,x*s,0,s*.8,o)}
function I1(s,n,x,y){item(C,n,x*s,y*s,s*.86)}
function held(s,n,x,o){o=o||{};o.up=1;o.t=T;G1(s,x,-8+Math.sin(T*2)*2,o);I1(s,n,x,-127+Math.sin(T*2)*2)}
var TEACH=[null,
 [[1,function(s){ghostMove(s)},'YOU MOVE ONCE',1],[1,function(s){var u=Math.min(1,(T%2)/.6);H1(s,-70+u*130,{t:T,walk:u<1,mood:'sing'});note(C,(-20+u*130)*s,-150*s,s*.6,K)},'SHE MOVES ONCE',1],[0,function(s){held(s,'cup',72,{mood:'boo'});H1(s,-62,{mood:'scared',pose:'hands'})},'CUP + DARK = OUT']],
 [[1,function(s){held(s,'cup',72,{mood:'shut'});H1(s,-60,{t:T,pose:'take'});heart(C,-12*s,-120*s,s*.5)},'LIGHT: SHE LOVES IT','x'],[0,function(s){held(s,'cup',72,{mood:'boo'});H1(s,-62,{mood:'scared',pose:'hands'})},'DARK: SHE DOES NOT','v']],
 [[0,function(s,w){wall(s);var u=Math.sin(T*2);G1(s,u*85,-8,{t:T})},'GHOSTS: YES','v'],[0,function(s,w){wall(s);var u=Math.max(0,Math.sin(T*3));held(s,'cup',84-u*22,{mood:u>.8?'wide':'flat'});if(u>.8)ticket(C,'TOK',84*s,-206*s,24,{})},'CUPS: NO','x'],[0,function(s){C.fillStyle=P;C.fillRect(-9*s,-218*s,18*s,38*s);C.strokeStyle=K;C.lineWidth=LW;C.strokeRect(-9*s,-218*s,18*s,38*s);held(s,'cup',Math.sin(T*1.5)*85)},'CUPS: OPENINGS','v']],
 [[1,function(s){I1(s,'lamp',-95,-26);stool(C,-95*s,0,s);I1(s,'lamp',-95,-26);H1(s,-10,{t:T,mood:'sing'});G1(s,90,-8,{t:T})},'HER LAMP: LIGHT'],[0,function(s){stool(C,-95*s,0,s);H1(s,-10,{t:T,mood:'flat'})},'NO LAMP: DARK','v']],
 [[1,function(s){stool(C,-75*s,0,s);I1(s,'duck',-75,-26);held(s,'cup',60)},'FULL STOOL'],[1,function(s){stool(C,-75*s,0,s);I1(s,'cup',-75,-26);held(s,'duck',60)},'OK SWAPS','v']],
 [[0,function(s){door(C,0,0,170*s,false,s);var u=Math.min(1,(T%2.4)/.9);H1(s,-110+u*60,{t:T,walk:u<1,mood:'sing'})},'SHUT'],[0,function(s){door(C,0,0,170*s,true,s);H1(s,95,{t:T,mood:'sing'})},'SHE LEAVES IT OPEN'],[0,function(s){door(C,0,0,170*s,false,s);H1(s,-80,{t:T,mood:'sing'})},'THEN SHUTS IT']],
 [[1,function(s){stool(C,-85*s,0,s);I1(s,'radio',-85,-26);for(var j=0;j<3;j++){var f=(T*.5+j/3)%1;note(C,(-60+Math.sin(f*5+j)*14)*s,(-90-f*80)*s,s*.55,K)}var u=Math.min(1,(T%3)/1.2);H1(s,110-u*90,{t:T,walk:u<1,mood:'sing'})},'RADIO DOWN: SHE COMES'],[1,function(s){held(s,'radio',75);var u=Math.min(1,(T%3)/1.2);H1(s,-10-u*85,{t:T,walk:u<1,mood:'flat'})},'RADIO UP: SHE WALKS ON']],
 [[0,function(s){held(s,'cup',72,{mood:'boo'});H1(s,-62,{mood:'scared',pose:'hands'})},'FIRST A CUP','v'],[1,function(s){plugin(C,0,-170*s,s);H1(s,-50,{t:T,mood:'flat'});G1(s,75,-8,{t:T,mood:'shut'})},'SHE LEAVES A NIGHT LIGHT'],[0,function(s){held(s,'duck',72,{mood:'boo'});H1(s,-62,{mood:'scared',pose:'hands'})},'THEN A DUCK. ELSEWHERE.','v']],
 [[0,function(s){H1(s,-70,{t:T,mood:'flat'});carton(C,62*s,0,s*.9,'9');G1(s,62,-76,{t:T})},'EVERYTHING. AT ONCE.']],
 [[1,function(s){held(s,'cup',72,{mood:'wide'});H1(s,-60,{t:T,pose:'take'});heart(C,-12*s,-120*s,s*.5)},'CUP + LIGHT = STAY','v'],[0,function(s){held(s,'cup',72,{mood:'flat'});H1(s,-62,{mood:'shock',pose:'hands'})},'NOT IN THE DARK','x']]];
function wall(s){C.fillStyle=P;C.fillRect(-9*s,-230*s,18*s,230*s);C.strokeStyle=K;C.lineWidth=LW;C.strokeRect(-9*s,-230*s,18*s,230*s)}
function ghostMove(s){var u=Math.min(1,(T%2)/.4);G1(s,-70+u*140,-8,{t:T,look:1})}

function drawCard(n){var S=STORY[n],L=TEACH[n],i,N=L.length,col=n===10?R:n%2?R:Y;bg(col);var f=col===R?P:K;
 text(C,n===10?'NO MORE BOXES':'BOX '+n+' OF 9',110,150,44,f);text(C,S.t,108,300,112,n===10||col===R?P:K,{off:K,fit:1300});
 if(col===Y)text(C,S.t,108,300,112,K,{off:R,fit:1300});
 var w=N===3?500:N===2?620:760,h=w*.76>420?420:w*.76,gap=N===3?60:80,x0=(W-N*w-(N-1)*gap)/2,y=420;
 for(i=0;i<N;i++){var q=L[i],x=x0+i*(w+gap);if(T<.1+i*.35&&n)continue;(function(q){room(x,y,w,h,q[0],function(s,hw){q[1](s,hw)})})(q);cap(q[2],x+w/2,y+h+72,q[2].length>18?32:38,f,w+gap-30);
  if(q[3]==='v'||q[3]==='x'){ink(C,p2(circ(x+w-14,y+8,36)),q[3]==='v'?P:P,1);mark(q[3]==='v',x+w-16,y+8,.7)}}
 if(n===1){['L','U','D','R'].forEach(function(k,i){key(C,k,x0+w/2-90+i*60,y+h+124,24)});key(C,'OK',x0+2*(w+gap)+w/2-90,y+h+124,30);text(C,'TAKE',x0+2*(w+gap)+w/2-44,y+h+137,30,f)}
 okHint('GO',1610,130,{f:P});border(C)}

/* ---- story pictures ---- */
function flat(lit,x,y,w,h,dc){room(x,y,w,h,lit,function(){},{deco:dc})}
var INTRO=[
 [2.6,function(){bg(R);room(330,150,1260,640,0,function(s){stool(C,-150*s*.86,0,s*.7);ghost(C,40*s*.86,-20,s*.95,{t:T,mood:blink(T)?'shut':'flat'})},{deco:'clock'});cap('100 YEARS ALONE.',960,940,84,P)}],
 [2.2,function(){bg(R);room(330,150,1260,640,0,function(s){ghost(C,40*s*.86,-20,s*.95,{t:T,mood:'smile'})},{deco:'clock'});cap('BLISS.',960,940,84,P)}],
 [2.8,function(){bg(Y);room(330,150,1260,640,1,function(s){var u=Math.min(1,T/.9);carton(C,140*s,0,s*.85);carton(C,140*s,-67*s,s*.68);her(C,(-330+u*230)*s*.86,0,s*.96,{t:T,walk:u<1,mood:'happy',pose:u<1?0:'hands'});for(var j=0;j<3;j++){var f=(T*.5+j/3)%1;if(u>=1)note(C,(20+Math.sin(f*5+j)*14)*s*.86,(-125-f*70)*s,s*.5,K)}},{deco:'plant'});cap('HELLO, HOUSE!',960,940,84,K)}],
 [2.0,function(){bg(R);room(330,150,1260,640,1,function(s){her(C,-100*s*.86,0,s*.96,{t:T,mood:'happy'});ghost(C,120*s*.86,-14,s*.95,{t:T,mood:T>.4?'boo':'flat',look:-1})},{deco:'plant'});if(T>.4)ticket(C,'BOO.',1255,225,64,{tail:1,s:Math.min(1,.4+(T-.4)*6)});cap('I SAID:',960,940,84,P)}],
 [2.4,function(){bg(Y);room(330,150,1260,640,1,function(s){her(C,-100*s*.86,0,s*.96,{t:T,mood:'happy',pose:'take'});ghost(C,120*s*.86,-14,s*.95,{t:T,mood:'shut'})},{deco:'plant'});ticket(C,'BLESS YOU!',1010,200,64,{tail:-12,s:Math.min(1,.4+T*6)});cap('...',960,930,84,K)}],
 [2.6,function(){bg(K);ghost(C,960,880,4.6,{t:T,mood:blink(T+1)?'shut':'flat'});ticket(C,'SHE HAS TO GO.',960,955,90,{s:Math.min(1,.4+T*5)})}]];
var TWIST=[
 [2.6,function(){bg(Y);C.fillStyle=K;C.fillRect(0,850,W,230);her(C,820+T*60,850,1.9,{t:T,walk:1,mood:'happy',pose:'hands'});for(var i=0;i<3;i++)carton(C,300+i*150,850-(i===1?0:0),1.15,String(i+7));carton(C,375,760,1.15,'5');carton(C,525,760,1.15,'6');ticket(C,'BYE, HOUSE!',960,250,80,{r:-.02})}],
 [2.2,function(){bg(R);room(230,150,1460,640,0,function(s){ghost(C,0,-12,s*.862,{t:T})},{});cap('QUIET.',960,940,84,P)}],
 [2.2,function(){bg(R);room(230,150,1460,640,0,function(s){ghost(C,0,-12,s*.862,{t:T,mood:'smile'})},{});cap('FINALLY.',960,940,84,P)}],
 [3.4,function(){bg(R);room(230,150,1460,640,0,function(s){ghost(C,0,-12,s*.862,{t:T,look:T%2<1?-1:1});if(T>1)ticket(C,'LA LA?',0,-168*s,48,{tail:1,bg:P})},{});cap('...',960,930,84,P)}],
 [2.8,function(){bg(K);ghost(C,960,880,4.6,{t:T,mood:T>1?'wide':'flat'});ticket(C,'TOO QUIET.',960,955,90,{s:Math.min(1,.4+T*5)})}]];
function table(s,x){spr(C,[['M-46 -44V0M46 -44V0',K,'l',1],['M-64 -52H64V-40H-64Z',P]],x,0,s)}
var ENDING=[
 [2.6,function(){bg(Y);room(330,150,1260,640,1,function(s){her(C,-100*s*.86,0,s*.96,{t:T,mood:'happy',pose:'take'});item(C,'cup',-24*s,-82*s,s*.8);ghost(C,130*s*.86,-14,s*.95,{t:T,mood:'wide'})},{deco:'kitchen'});cap('IT WAS YOU!',960,940,84,K)}],
 [2.4,function(){bg(R);room(330,150,1260,640,1,function(s){her(C,-100*s*.86,0,s*.96,{t:T,mood:'flat'});ghost(C,130*s*.86,-14,s*.95,{t:T,mood:'boo',look:-1})},{deco:'kitchen'});ticket(C,'I SAID BOO.',1260,225,64,{tail:1,s:Math.min(1,.4+T*6)});cap('...',960,930,84,P)}],
 [3.0,function(){bg(Y);room(330,150,1260,640,1,function(s){her(C,-100*s*.86,0,s*.96,{t:T,mood:'happy',pose:'take'});ghost(C,130*s*.86,-14,s*.95,{t:T,mood:T>1.4?'wide':'flat',look:-1})},{deco:'kitchen'});ticket(C,'NICE TO MEET YOU, BOO.',960,185,64,{tail:-22,s:Math.min(1,.4+T*6)});cap('OH.',960,940,84,K)}],
 [3.0,function(){bg(K);spr(C,[['M560 1080V120H1360V1080Z',R],['M640 200H1280V520H640ZM640 860H1280V1080H640Z',R],[circ(1290,720,26),Y]],0,0,1,{halo:14});ink(C,p2(box(660,600,600,190)),P,1);var jw=tw('JO',96),aw=tw('JO + BOO',96);if(aw>520)aw=520;text(C,T>.7?'JO + BOO':'JO',960-(T>.7?aw:jw)/2,742,96,K,{fit:520})}],
 [3.4,function(){bg(R);room(330,150,1260,640,1,function(s){her(C,-105*s*.86,0,s*.96,{t:T,mood:'sing'});table(s*.7,0);item(C,'cup',-30*s*.7,-52*s*.7,s*.5);item(C,'cup',30*s*.7,-52*s*.7,s*.5);ghost(C,120*s*.86,-14,s*.95,{t:T,mood:T>1.8?'smile':'flat'});for(var j=0;j<3;j++){var f=(T*.5+j/3)%1;note(C,(-20+Math.sin(f*5+j)*14)*s*.86,(-125-f*70)*s,s*.5,K)}},{deco:'sofa'});cap('SHE STILL SINGS.',960,940,84,P)}]];
var SHOWS={intro:[INTRO,function(){go('card',1)}],twist:[TWIST,function(){go('card',10)}],ending:[ENDING,function(){SAVE.end=1;save();go('album',{fin:1})}]};
function show(n){SHOWI=0;go(n)}var SHOWI=0;

/* ---- the big moment ---- */
var AAA=['','AAAH!','NOPE!','WHO?!','LAMP?!','OH NO.','MUM!','DUCK!','ENOUGH!','BYE!'];
function drawBoo(d){var love=d.love,t=T,z=1+Math.min(.12,t*.08);
 if(love){bg(Y);C.save();C.translate(960,1120);C.scale(z,z);C.translate(-960,-1120);her(C,700,1240,5,{t:t,mood:'happy',pose:'take'});C.restore();ghost(C,1500,1000,2.2,{t:t,up:1,mood:'wide'});item(C,'cup',1500,1000-262,2.2);ticket(C,'FREE COFFEE!',1360,180,100,{r:-.03,s:Math.min(1,.3+t*5)});border(C);return}
 bg(t<.07?P:K);C.save();C.translate(960+Math.sin(t*70)*9*Math.max(0,1-t),1120);C.scale(z,z);C.translate(-960,-1120);her(C,910,1310,5.2,{t:t,mood:'scared',pose:'hands'});C.restore();
 item(C,d.item,1640,690+Math.sin(t*4)*10,3.4);ghost(C,1640,1080,2,{t:t,mood:'boo',up:1});
 ticket(C,'BOO.',1640,300,56,{tail:.01});text(C,AAA[d.no]||'AAAH!',100,230,140,P,{off:R,r:-.03,fit:500});border(C)}
/* ---- a box gets packed, and she writes a review ---- */
function drawBoxed(d){var n=d.no,S=STORY[n],t=T;bg(n===10?R:Y);C.fillStyle=K;C.fillRect(0,900,W,180);
 if(n===10){her(C,430,900,2.6,{t:t,mood:'happy',pose:'take'});ghost(C,720,890,2.4,{t:t,mood:t>1?'smile':'flat'});}
 else{her(C,640,900,2.7,{t:t,mood:t<.9?'shock':n>6?'flat':'happy'});var y=Math.min(1,t/.35);carton(C,380,900,2.5,'BOX '+n,{sy:.6+.4*y});if(t>.5)spr(C,[['M-150 -192H'+(-150+Math.min(1,(t-.5)*3)*300),P,'l',1]],380,900,1,{halo:0,bare:1})}
 var x=930,yy=150;ink(C,new Path2D('M'+x+' '+(yy+8)+'L1800 '+yy+'L1792 800L'+(x+10)+' 806Z'),P);
 text(C,'HER REVIEW',x+60,yy+92,40,R);for(var i=0;i<5;i++)if(t>.3+i*.08)star(C,x+94+i*84,yy+160,34,i<S.s);
 text(C,S.r[0],x+60,yy+304,54,K,{fit:750});text(C,S.r[1],x+60,yy+392,54,K,{fit:750});
 C.fillStyle=K;C.fillRect(x+60,yy+440,740,LW);
 text(C,'TURNS',x+60,yy+512,34,K);text(C,String(d.turns),x+60,yy+600,66,K);text(C,'SHORTEST',x+270,yy+512,34,K);text(C,String(d.par),x+270,yy+600,66,K);
 if(d.turns<=d.par&&t>.9){C.save();C.translate(x+690,yy+545);C.rotate(-.14);var z=Math.max(1,2.2-(t-.9)*8);C.scale(z,z);C.strokeStyle=R;C.lineWidth=LW;C.strokeRect(-128,-42,256,84);text(C,'PERFECT',0,19,38,R,{a:'c'});C.restore()}
 okHint(n===10?'SO...':'NEXT',x+20,975);border(C)}

/* ---- splash ---- */
function splashArt(c,t,still){var o=C;C=c;bg(R);C.fillStyle=Y;C.beginPath();C.arc(1330,560,430,0,7);C.fill();C.strokeStyle=K;C.lineWidth=LW;C.beginPath();C.arc(1336,556,430,0,7);C.stroke();
 C.fillStyle=K;C.fillRect(0,900,W,180);
 ghost(C,1330,930,4.7,{t:t,mood:blink(t+1)?'shut':'flat',arms:1});
 C.fillStyle=K;C.fillRect(0,900,W,180);C.strokeStyle=P;C.lineWidth=5;C.beginPath();C.moveTo(40,900);C.lineTo(1880,900);C.stroke();
 her(C,1690,985,1.25,{t:t,mood:'sing'});for(var j=0;j<3;j++){var f=(t*.4+j/3)%1;note(C,1755+Math.sin(f*6+j)*16,870-f*190,.95,K)}
 text(C,'I SAID',120,372,216,P,{off:K});text(C,'BOO.',116,700,280,P,{off:K});
 text(C,'100 YEARS OLD. SLIGHTLY DAMP.',122,196-60,34,K);text(C,'CONTENTS: 1 GHOST',1000,990,30,P);C=o}
function drawSplash(){splashArt(C,T);var on=SAVE.open>1;
 if(!on)okHint('START',120,810);
 else{MENU=['BOX '+Math.min(9,SAVE.open),'LABELS'];if(SAVE.open>9)MENU[0]=SAVE.end?'AGAIN':'LAST TRIP';buttons(MENU,120,810,'l')}
 border(C)}
function buttons(L,x,y,al){var ws=L.map(function(w){return tw(w,40)+76}),tot=ws.reduce(function(a,b){return a+b},0)+(L.length-1)*24;if(al==='c')x-=tot/2;
 L.forEach(function(w,i){var s=i===SEL,p=p2(box(Math.round(x),y-42,Math.round(ws[i]),84));if(s){C.strokeStyle=P;C.lineWidth=LW+16;C.lineJoin='miter';C.stroke(p)}ink(C,p,s?K:P,1);text(C,w,x+ws[i]/2,y+20,40,s?P:K,{a:'c'});(function(i){hit(x,y-42,ws[i],84,function(){SEL=i;press('O')})})(i);x+=ws[i]+24})}

/* ---- all labels: progress, and the last page of the story ---- */
function drawAlbum(d){bg(R);var i,done=0,sum=0,per=0;for(i=1;i<=10;i++)if(SAVE.best[i]){done++;sum+=SAVE.best[i];if(SAVE.best[i]<=LEVELS[i].par)per++}
 text(C,d&&d.fin?'1 FLAT. 2 ROOMMATES.':'LABELS',96,146,62,P,{off:K});if(done)text(C,sum+' TURNS   '+per+' PERFECT',1824,146,34,P,{a:'r'});
 for(i=1;i<=10;i++){var x=96+((i-1)%5)*352,y=200+((i>5)?380:0),w=320,h=344,open=i<=SAVE.open,s=SEL===i-1,p=p2(box(x,y,w,h));
  if(s){C.strokeStyle=P;C.lineWidth=LW+22;C.lineJoin='miter';C.stroke(p)}
  C.fillStyle=open?(i%2?Y:P):K;C.fill(p);C.strokeStyle=K;C.lineWidth=LW;C.stroke(p);if(!open){text(C,'?',x+w/2,y+216,90,P,{a:'c'})}
  else{C.strokeRect(x+12,y+12,w-24,h-24);labelPic(i,x+w/2,y+218);text(C,STORY[i].t,x+w/2,y+278,27,K,{a:'c',fit:w-56});text(C,SAVE.best[i]?SAVE.best[i]+' / '+LEVELS[i].par:'- / '+LEVELS[i].par,x+w/2,y+316,24,K,{a:'c'});text(C,String(i),x+32,y+66,34,K);if(SAVE.best[i]&&SAVE.best[i]<=LEVELS[i].par)star(C,x+w-50,y+50,22,1)}
  (function(i){hit(x,y,w,h,function(){SEL=i-1;press('O')})})(i)}
 key(C,'OK',124,1000,26);text(C,'PLAY',164,1013,30,P);key(C,'B',330,1000,21);text(C,'BACK',366,1013,30,P);border(C)}
function labelPic(i,x,y){var s=.95;if(i===1)item(C,'cup',x,y,2);else if(i===2){spr(C,[['M0 0V22',K,'l',1],['M-12 22H12L28 44H-28Z',R],['M-9 44a9 9 0 0 0 18 0Z',P]],x,y-150,2.3)}else if(i===3)spr(C,[['M-60 -110H60V0H-60ZM-60 -73H60M-60 -36H60M0 -110V-73M-30 -73V-36M30 -73V-36M0 -36V0',R]],x,y,1);
 else if(i===4)item(C,'lamp',x,y,1.9);else if(i===5)item(C,'duck',x,y,2);else if(i===6)spr(C,[['M-40 0V-140H40V0Z',R],[circ(22,-66,6),K,'n']],x,y,1);else if(i===7)item(C,'radio',x,y,1.7);else if(i===8){item(C,'cup',x-52,y,1.4);item(C,'duck',x+48,y,1.4)}else if(i===9)carton(C,x,y,1.6,'9');else heart(C,x,y,2.1)}

/* ---- pause and leaving ---- */
var OV=null;                                                    /* {k:'pause'|'leave', sel, items} */
function openPause(){var L=SC==='play'?['UNDO','PLAY','HINT','RESTART','LABELS','QUIT']:['PLAY','LABELS','QUIT'];OV={k:'pause',items:L,msg:''};SEL2=SC==='play'&&PL&&PL.hist.length?0:L.indexOf('PLAY');SND.mv()}
var SEL2=0;
function drawOv(){var inPlay=SC==='play';if(!inPlay||OV.k==='leave'){C.fillStyle='rgba(27,33,31,.72)';C.fillRect(0,0,W,H)}else{C.fillStyle=K;C.fillRect(41,GROUND,1838,101)}
 var keep=SEL;SEL=SEL2;var y=inPlay?986:640;
 if(OV.k==='leave'){ticket(C,'LEAVING?',960,430,110,{r:-.02,off:Y});ghost(C,1190,342,1.35,{t:T,mood:SEL2?'smile':'flat'})}else ticket(C,'PAUSED.',960,inPlay?104:430,inPlay?50:110,{r:-.02});
 HITS=[];buttons(OV.items,960,y,'c');HITS.forEach(function(h,i){h[4]=function(){SEL2=i;press('O')}});SEL=keep}
function pick(){var w=OV.items[SEL2];
 if(w==='PLAY'||w==='STAY'){OV=null;SND.ok()}
 else if(w==='UNDO'){if(PL.undo()&&!PL.hist.length)SEL2=1}
 else if(w==='HINT'){OV=null;PL.askHint();SND.ok()}
 else if(w==='RESTART'){OV=null;PL.restart();SND.undo()}
 else if(w==='LABELS'){OV=null;PL=null;SND.ok();go('album')}
 else if(w==='QUIT'){OV=null;PL=null;SND.ok();go('splash')}
 else if(w==='LEAVE'){try{if(window.webOS&&webOS.platformBack)webOS.platformBack();else if(window.PalmSystem&&PalmSystem.platformBack)PalmSystem.platformBack();else window.close()}catch(e){}bye()}}
function bye(){go('bye');OV=null}

function startLevel(n){PL=new Play(LEVELS[n],n);PL.onBoo=function(v,s){var goal=s.win;SND[n===10?'happy':'scream']();var it=LEVELS[n].items[v.item][0];go('boo',{no:goal?n:8.5,item:it,love:n===10,win:goal})};go('play')}
function won(n){var t=PL.turns,b=SAVE.best[n];if(!b||t<b)SAVE.best[n]=t;SAVE.open=Math.max(SAVE.open,Math.min(10,n+1));save();SND.tape();go('boxed',{no:n,turns:t,par:LEVELS[n].par})}
function after(n){if(n===9)show('twist');else if(n===10)show('ending');else go('card',n+1)}

/* ---- buttons ---- */
function press(k){SND.on();if(OV){if(k==='B'){OV=null;SND.mv();return}if(k==='O'){pick();return}var N=OV.items.length;SEL2=(SEL2+(k==='L'||k==='U'?N-1:1))%N;SND.mv();return}
 if(k==='Z'){if(SC==='play')PL.undo();return}
 if(k==='B'){if(SC==='splash'){OV={k:'leave',items:['STAY','LEAVE']};SEL2=0;SND.mv()}else if(SC==='bye'){go('splash')}else if(SC==='album'){go('splash');SND.mv()}else if(SC!=='boo')openPause();return}
 if(SC==='play'){PL.press(k);return}
 if(SC==='splash'){if(MENU){if(k!=='O'){SEL=1-SEL;SND.mv();return}SND.ok();if(SEL)go('album');else if(SAVE.end)show('intro');else if(SAVE.open>9&&!SAVE.best[10])show('twist');else go('card',Math.min(10,SAVE.open));return}if(k==='O'){SND.ok();show('intro')}return}
 if(SC==='album'){if(k==='O'){if(SEL+1<=SAVE.open){SND.ok();go('card',SEL+1)}else SND.tok();return}var c=SEL%5,r=SEL>4?1:0;if(k==='L')c=(c+4)%5;if(k==='R')c=(c+1)%5;if(k==='U'||k==='D')r=1-r;SEL=r*5+c;SND.mv();return}
 if(k!=='O'||T<.25)return;
 if(SHOWS[SC]){SND.ok();SHOWS[SC][1]();return}
 if(SC==='card'){SND.ok();startLevel(DATA);return}
 if(SC==='boo'&&T>.6)return booDone();
 if(SC==='boxed'){SND.ok();after(DATA.no);return}
 if(SC==='bye')go('splash')}
function booDone(){if(DATA.win)won(PL.no);else{PL.end=0;PL.an=null;SC='play';T=1;SWIPE=0}}
var KM={37:'L',38:'U',39:'R',40:'D',13:'O',461:'B',27:'B',8:'B',90:'Z',403:'Z'};
document.addEventListener('keydown',function(e){var k=KM[e.keyCode];if(!k)return;e.preventDefault();if(e.repeat&&(k==='O'||k==='B'))return;press(k)});
CV.addEventListener('mousedown',function(e){var r=CV.getBoundingClientRect(),s=Math.min(r.width/W,r.height/H),x=(e.clientX-r.left-(r.width-W*s)/2)/s,y=(e.clientY-r.top-(r.height-H*s)/2)/s,i;
 for(i=HITS.length-1;i>=0;i--){var h=HITS[i];if(x>=h[0]&&x<=h[0]+h[2]&&y>=h[1]&&y<=h[1]+h[3]){h[4]();return}}
 if(OV)return;if(SC==='play'){var G=PL.G,B=PL.B,cx=Math.floor((x-G.x)/G.w),cy=Math.floor((y-G.y)/G.h);if(cx<0||cy<0||cx>=B.w||cy>=B.h)return;var g=PL.s.g,dx=cx-g%B.w,dy=cy-((g/B.w)|0);
  if(!dx&&!dy)press('O');else if(Math.abs(dx)>=Math.abs(dy))press(dx>0?'R':'L');else press(dy>0?'D':'U');return}
 if(SC!=='splash'&&SC!=='album')press('O')});
document.addEventListener('visibilitychange',function(){if(document.hidden){SND.hold();if(!OV&&SC!=='splash'&&SC!=='album'&&SC!=='bye'&&SC!=='boo')openPause()}else SND.back()});

/* ---- one picture after another ---- */
function step(dt){SWIPE+=dt;if(OV)return;T+=dt;
 if(SC==='play'&&PL)PL.tick(dt);
 if(SHOWS[SC]){var L=SHOWS[SC][0];if(T>L[SHOWI][0]){T=0;SHOWI++;if(SHOWI>=L.length){SHOWI=0;SHOWS[SC][1]();return}SND.put();if(SC==='intro'&&SHOWI===3)SND.booSmall();if(SC==='twist'&&SHOWI===3)SND.sad();if(SC==='ending'&&SHOWI===3)SND.stamp()}}
 if(SC==='boo'&&T>1.9)booDone()}
function draw(){HITS=[];MENU=null;
 if(SC==='splash')drawSplash();else if(SHOWS[SC]){SHOWS[SC][0][Math.min(SHOWI,SHOWS[SC][0].length-1)][1]();border(C);key(C,'OK',1700,1000,24);text(C,'SKIP',1738,1012,28,SC==='twist'||SHOWI===5?P:P,{off:K})}
 else if(SC==='card')drawCard(DATA);else if(SC==='play')PL.draw(C);else if(SC==='boo')drawBoo(DATA);else if(SC==='boxed')drawBoxed(DATA);else if(SC==='album')drawAlbum(DATA);
 else if(SC==='bye'){bg(K);ghost(C,960,800,2.6,{t:T,mood:'smile'});cap('QUIET.',960,950,70,P);border(C)}
 if(SWIPE<.24){var u=SWIPE/.24;C.fillStyle=K;C.fillRect(W*u*u,0,W,H);C.fillStyle=P;C.fillRect(W*u*u,0,9,H)}
 if(OV)drawOv();C.drawImage(grain(),0,0)}
var FR=0;function loop(ts){var dt=Math.min(.05,(ts-LAST)/1000||0);LAST=ts;if(!window.HOLD){step(dt);FR++;/* nothing in a hurry: half the pictures are enough and the TV stays cool */if(SWIPE<.3||SC==='boo'||(SC==='play'&&PL&&PL.an)||FR&1)draw()}requestAnimationFrame(loop)}
requestAnimationFrame(loop);
