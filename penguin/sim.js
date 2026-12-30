/* PENGUIN ELEVATOR - the rules only. No drawing here, so node can play it too.
   Everything is in pixels of a 1920x1080 picture and seconds. The car hangs from one hook:
   angle + means the right side is down. A passenger's x is measured along the car floor from the middle. */
(function(root){
'use strict';
/* ---------- all the numbers that decide how hard it is ---------- */
var RULE={
 g:2000,          /* gravity */
 half:380,        /* half of the inside width */
 h:480,           /* hook to floor */
 steady:[420,400,340,300,265,235,205,180],      /* how much a passenger's own weight pulls the car straight again; smaller = wobblier, floor by floor */
 edge:560,        /* where the hotel floor begins, left and right */
 storey:900,      /* height of one floor */
 carM:6,carH:310,carR:340, /* the empty car: weight, middle of weight, how hard it is to turn */
 damp:1.5,         /* swing dies out */
 limit:.32,       /* 18.3 degrees: the doors give up */
 kerb:.262,       /* 15 degrees: with the doors open, people at the low side go over the kerb */
 strain:[2.6,.07], /* leaning far over for more than 2.6 s: the doors get weaker, so nobody can hang there for ever */
 climb:250,       /* climbing speed when level */
 patience:1.7,    /* a waiting penguin squeezes in after this long without room */
 kick:[.03,.05,.07,.095,.12,.145,.17,.19],  /* how hard the old winch jerks, floor by floor */
 kickGap:[1.5,2.7],
 fidget:[3.2,6.5],gaze:95,
 night:.16,       /* every new hotel: jerks this much stronger */
 ease:.1,easeMax:7 /* after two spills on one floor: jerks weaker, doors stronger, a little at a time */
};
/* m weight, r half width, v walking speed, hold = steepest slope they stand still on, dig = steepest slope they can walk up */
var KIND={
 pal:{m:1,r:48,v:215,hold:.085,dig:.27,obey:1,n:1},
 big:{m:4.4,r:112,v:125,hold:.095,dig:.25,obey:1,n:1},
 nap:{m:1.4,r:50,v:0,hold:.06,dig:.06,obey:0,n:1},
 case:{m:2.5,r:80,v:0,hold:.018,dig:.018,obey:0,n:0},
 tour:{m:.8,r:42,v:215,hold:.085,dig:.27,obey:1,n:1},
 mom:{m:1.4,r:56,v:200,hold:.09,dig:.27,obey:1,n:1},
 kid:{m:.22,r:24,v:330,hold:.12,dig:.4,obey:0,n:1},
 eat:{m:1,r:50,v:205,hold:.085,dig:.26,obey:1,n:1}
};
/* people get off on the other side from where the new ones wait, so nobody walks through anybody.
   who gets on (+) and off (-) at each floor; L or R is the side. tank = an aquarium on that side on the way up: everybody wants to see it */
var ROUTES=[
 [{on:'pal0L pal1R'},{on:'pal2R pal0L'},{on:'bigR'},{off:'pal0L',on:'napL'},{off:'bigR',on:'caseL tourL',tank:'L'},{off:'pal1R',on:'momL kidL kidL kidL'},{off:'caseR tourR',on:'eatL',tank:'R'},{off:'napR',on:'bigL'}],
 [{on:'pal1R pal0R'},{on:'bigL'},{on:'eatR',tank:'L'},{off:'bigL',on:'caseR tourR'},{on:'napL',off:'pal0R',tank:'R'},{off:'caseL tourL',on:'momR kidR kidR kidR'},{off:'eatL',on:'bigR',tank:'R'},{off:'napR',on:'eatL'}],
 [{on:'pal2R pal0L'},{on:'bigL'},{off:'bigL',on:'caseR tourR',tank:'R'},{off:'pal2L',on:'napR eatR'},{off:'caseL tourL pal0L',on:'momR kidR kidR kidR',tank:'L'},{off:'napL',on:'bigR'},{off:'eatR',on:'caseL tourL',tank:'R'},{off:'momL',on:'napR eatR'}]
];
function parse(s){return s?s.split(' ').map(function(w){var m=/^([a-z]+)(\d?)([LR])$/.exec(w);return{kind:m[1],look:+(m[2]||0),side:m[3]==='L'?-1:1}}):[]}
function World(night,seed){
 this.night=night||0;this.seed=(seed||1)>>>0||1;this.ease=0;
 var r=ROUTES[Math.min(this.night,ROUTES.length-1)],flip=this.night>0&&this.rnd()<.5?-1:1;
 this.route=r.map(function(f){var o={on:parse(f.on),off:parse(f.off),tank:f.tank==='L'?-1:f.tank==='R'?1:0};o.on.concat(o.off).forEach(function(p){p.side*=flip});o.tank*=flip;return o});
 this.total=0;var me=this;this.route.forEach(function(f){f.on.forEach(function(p){me.total+=KIND[p.kind].n})});
 this.top=this.route.length;this.floor=0;this.men=[];this.drops=[];this.ev=[];this.id=1;
 this.done=0;this.lost=0;this.left=0;this.spills=0;this.time=0;
 this.th=0;this.om=0;this.bob=0;this.vb=0;this.door=1;this.y=0;this.vy=0;this.dir=0;this.kt=2;this.near=0;this.strain=0;
 this.dock();
}
var W=World.prototype;
W.rnd=function(){var t=this.seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
W.between=function(a){return a[0]+this.rnd()*(a[1]-a[0])};
W.make=function(kind,look,x){var k=KIND[kind];return{id:this.id++,kind:kind,look:look||0,x:x||0,v:0,m:k.m,r:k.r,ate:0,press:0,vt:0,ft:this.between(RULE.fidget),fd:0,eatT:2,age:0,land:0}};
/* people standing on floor f, in line */
W.queue=function(f){var q=[],at={'-1':0,'1':0};if(f>=this.top)return q;var me=this;this.route[f].on.forEach(function(p){var k=KIND[p.kind],a=at[p.side];var x=RULE.edge+26+a+k.r;at[p.side]=a+k.r*2+(p.kind==='kid'?4:12);q.push({kind:p.kind,look:p.look,side:p.side,x:p.side*x,r:k.r,st:'wait',t:0,h:0,id:me.id++,gap:p.kind==='kid'?.16:p.kind==='tour'?.3:.6})});return q};
W.dock=function(){this.phase='dock';this.t=0;this.wait=this.nextQ||this.queue(this.floor);this.nextQ=null;this.nx=.75;
 this.snap={floor:this.floor,done:this.done,lost:this.lost,left:this.left,men:this.men.map(function(b){return{kind:b.kind,look:b.look,m:b.m,r:b.r,ate:b.ate}})};
 if(this.floor>=this.top){this.phase='roof';this.ev.push({k:'roof'});return}
 var off=this.route[this.floor].off,me=this,d=.3;
 off.forEach(function(p){me.men.forEach(function(b){if(!b.go&&((b.kind===p.kind&&(p.kind!=='pal'||b.look===p.look))||(p.kind==='mom'&&b.kind==='kid'))&&!(b.kind!=='kid'&&p.got)){if(b.kind!=='kid')p.got=1;b.go=p.side;b.wait=d;d+=b.kind==='kid'?.15:.45}});p.got=0});
 this.ev.push({k:'ding'})};
/* back to the start of the floor where it went wrong */
W.retry=function(same){var s=this.snap,me=this;this.floor=s.floor;this.done=s.done;this.lost=s.lost;this.left=s.left;this.spills++;
 this.fail=this.failAt===s.floor?this.fail+1:1;this.failAt=s.floor;this.ease=Math.min(RULE.easeMax,Math.max(0,this.fail-1));
 var x=0,tm=0,mx=0;this.men=s.men.map(function(b){var n=me.make(b.kind,b.look,0);n.m=b.m;n.r=b.r;n.ate=b.ate;x+=n.r;n.x=x;x+=n.r;tm+=n.m;mx+=n.m*n.x;return n});
 var c=tm?mx/tm:0;if(x-c>RULE.half)c=x-RULE.half;if(c>RULE.half)c=RULE.half;this.men.forEach(function(b){b.x-=c});
 this.strain=0;this.drops=[];this.th=0;this.om=0;this.y=0;this.vy=0;this.door=1;this.dir=0;this.nextQ=null;this.dock()};
W.canShut=function(){return this.phase==='dock'&&this.t>.6&&!this.wait.some(function(w){return w.st==='hop'})&&!this.men.some(function(b){return b.go})};
W.allIn=function(){return this.canShut()&&!this.wait.some(function(w){return w.st!=='off'})};
W.shut=function(){if(!this.canShut())return false;var me=this;this.wait.forEach(function(w){if(w.st==='wait'){w.st='sad';w.t=0;me.left+=KIND[w.kind].n}});this.phase='shut';this.t=0;this.ev.push({k:'shut'});this.nextQ=this.queue(this.floor+1);return true};
W.limit=function(){return RULE.limit*(1+.06*Math.min(4,this.ease))*(1-Math.min(.45,Math.max(0,this.strain-RULE.strain[0])*RULE.strain[1]))};
W.push=function(){return 1-RULE.ease*this.ease};
W.torque=function(){var s=0;this.men.forEach(function(b){s+=b.m*b.x});return s};
/* a point of the car floor in the picture, measured from the hook */
W.at=function(x,up){var y=RULE.h-(up||0),c=Math.cos(this.th),s=Math.sin(this.th);return{x:x*c-y*s,y:x*s+y*c}};
W.step=function(dt){
 var R=RULE,me=this,men=this.men,i,b,k;this.t+=dt;this.time+=dt;
 var ph=this.phase,open=ph==='dock'||ph==='roof',spill=ph==='spill';
 this.door+=((open||spill?0:1)-this.door)*Math.min(1,dt*(open?9:20));
 if(ph==='shut'&&this.t>.42){this.phase=ph='climb';this.t=0;this.kt=1.1+this.rnd();this.ev.push({k:'go'})}
 /* ---- the car ---- */
 var I=R.carM*R.carR*R.carR,tq=-R.carM*R.carH*Math.sin(this.th),c=Math.cos(this.th),s=Math.sin(this.th),M=R.carM,st=R.steady[Math.min(this.floor,R.steady.length-1)]-18*Math.min(3,this.night)+45*this.ease;
 for(i=0;i<men.length;i++){b=men[i];I+=b.m*(R.h*R.h+b.x*b.x);tq+=b.m*(b.x*c-st*s);M+=b.m}
 this.om+=(R.g*tq/I-this.om*R.damp)*dt;
 if(spill&&men.length)this.om+=((this.fell*.7-this.th)*26-this.om*4)*dt;
 this.th+=this.om*dt;if(Math.abs(this.th)>.8){this.th=.8*Math.sign(this.th);this.om*=-.2}
 this.vb+=(-this.bob*130-this.vb*7)*dt;this.bob+=this.vb*dt;
 this.strain=Math.abs(this.th)>R.limit*.62?this.strain+dt:Math.max(0,this.strain-dt*4);this.near=Math.abs(this.th)/this.limit();
 if((ph==='dock'||ph==='climb'||ph==='shut')&&this.near>1){this.phase=ph='spill';this.t=0;this.fell=Math.sign(this.th);this.dir=0;this.ev.push({k:'spill'});if(men.some(function(q){return q.go})){men.forEach(function(q){q.go=0});men.sort(function(a,z){return a.x-z.x})}}
 spill=ph==='spill';
 /* ---- going up ---- */
 if(ph==='climb'){var want=R.climb*(1-.55*Math.min(1,this.near));this.vy+=(want-this.vy)*Math.min(1,dt*2.2);this.y+=this.vy*dt;
  this.kt-=dt;if(this.kt<0&&this.y<R.storey-190){this.kt=this.between(R.kickGap);var q=R.kick[Math.min(this.floor,R.kick.length-1)]*(1+R.night*this.night)*this.push()*(.75+this.rnd()*.5),d=this.rnd()<.5?-1:1;this.om+=q*d*2;this.vb+=q*900;this.ev.push({k:'kick',v:q})}
  if(this.y>=R.storey){this.y=0;this.vy=0;this.floor++;this.vb-=60;this.dock();ph=this.phase;open=true}}
 /* ---- the crowd ---- */
 /* men stays in order from left to right for good: a newcomer joins at the end he came in by, and nobody can pass through a neighbour */
 var solid=men.filter(function(q){return!q.go}),dir=spill||ph==='roof'?0:this.dir,look=0,n=solid.length;
 if(ph==='climb'&&this.route[this.floor].tank&&this.y>150&&this.y<720)look=this.route[this.floor].tank;
 this.look=look;
 var mom=null;for(i=0;i<n;i++)if(solid[i].kind==='mom')mom=solid[i];
 /* who can still move that way: the one at the wall stops, the ones leaning on it stop too */
 var go=dir||look,blocked=[];
 if(go){for(var j=0;j<n;j++){i=go>0?n-1-j:j;b=solid[i];var nb=solid[i+go],wall=go*b.x+b.r>R.half-(open?10:3),tight=nb&&Math.abs(nb.x-b.x)<(nb.r+b.r)*.99;blocked[i]=wall||(tight&&blocked[i+go])}}
 for(i=0;i<n;i++){b=solid[i];k=KIND[b.kind];b.age+=dt;b.land=Math.max(0,b.land-dt);b.a=0;var vt=0,grip=k.hold;
  if(spill)grip=.015;
  else if(b.inn>0&&k.obey){b.inn-=dt;vt=-b.sd*170;grip=k.dig}
  else if(b.kind==='kid'){if(mom){var sd=b.x<mom.x?-1:1,idx=0;for(var z=0;z<n;z++)if(solid[z].kind==='kid'&&(solid[z].x<mom.x?-1:1)===sd&&sd*solid[z].x<sd*b.x)idx++;var goal=mom.x+sd*(mom.r+26+idx*48);vt=Math.max(-k.v,Math.min(k.v,(goal-b.x)*5));if(Math.abs(goal-b.x)<5)vt=0;grip=k.dig}}
  else if(k.obey){
   if(dir){vt=blocked[i]?(open?0:dir*34):dir*k.v;grip=k.dig}
   else if(look){vt=blocked[i]?0:look*R.gaze;grip=k.dig*.6}
   else if(!open){b.ft-=dt;if(b.ft<0){if(b.fd){b.fd=0;b.ft=this.between(R.fidget)/(1+.1*this.night)}else if(b.kind==='pal'||b.kind==='tour'){b.fd=this.rnd()<.5?-1:1;b.ft=.3+.35*this.rnd()}else b.ft=2}if(b.fd){vt=b.fd*130;grip=k.dig*.6}}
   if(open&&vt&&Math.sign(vt)*b.x+b.r>R.half-6)vt=0;}
  if(!vt&&k.v&&Math.abs(s)<k.hold*c)grip=Math.max(grip,.24); /* feet stop at once, unless the floor is too steep */
  b.vt=vt;
  if(b.kind==='eat'&&!spill){b.eatT-=dt;if(b.eatT<0){b.eatT=1.7;if(b.ate<11){b.ate++;b.m+=.24;b.r+=3.4}this.ev.push({k:'munch',x:b.x})}}
  var A=R.g*grip*c,sl=R.g*s,need=(vt-b.v)/dt-sl;b.a=sl+Math.max(-A,Math.min(A,need));b.press=0}
 /* leaning on each other: soft at first, hard when squeezed */
 for(i=0;i<n-1;i++){var p=solid[i],w=solid[i+1],D=p.r+w.r,ov=D-(w.x-p.x);if(ov>0){var rel=p.v-w.v,mm=p.m*w.m/(p.m+w.m),F=mm*(330*ov+2600*Math.max(0,ov-D*.16)+26*rel);if(F<0)F=0;p.a-=F/p.m;w.a+=F/w.m;var sq=ov/D;p.press=Math.max(p.press,sq);w.press=Math.max(w.press,sq);if(rel>150&&(p.ht||0)<this.time){p.ht=this.time+.4;this.ev.push({k:'bump',v:rel,x:w.x})}}}
 for(i=0;i<n;i++){b=solid[i];
  for(var sgn=-1;sgn<2;sgn+=2){var over=sgn*b.x+b.r-R.half;if(over>0&&!(ph==='dock'&&sgn*this.th>R.kerb)&&!(spill&&sgn===this.fell)){var vn=sgn*b.v;b.a-=sgn*(420*over+2600*Math.max(0,over-b.r*.3)+(b.kind==='case'?8:24)*vn);b.press=Math.max(b.press,over/b.r*.5);if(vn>120&&(b.ht||0)<this.time){b.ht=this.time+.4;this.ev.push({k:'bump',v:vn,x:b.x})}}}
  b.v=Math.max(-760,Math.min(760,b.v+b.a*dt));b.x+=b.v*dt}
 for(i=0;i<n-1;i++){p=solid[i];w=solid[i+1];var min=(p.r+w.r)*.62,gap=w.x-p.x;if(gap<min){var e=(min-gap)*Math.min(1,dt*45),mt=p.m+w.m;p.x-=e*w.m/mt;w.x+=e*p.m/mt}}
 /* ---- getting off ---- */
 for(i=men.length-1;i>=0;i--){b=men[i];if(b.go){b.wait-=dt;if(b.wait<0){b.vt=b.go*(KIND[b.kind].v||150)*1.25;b.v+=(b.vt-b.v)*Math.min(1,dt*7);b.x+=b.v*dt}else b.v*=1-Math.min(1,dt*8);
   if(b.go*b.x>R.half-b.r*.35){men.splice(i,1);var a0=this.at(b.x);this.wait.push({kind:b.kind,look:b.look,side:b.go,r:b.r,ate:b.ate,st:'out',t:0,x0:a0.x,y0:a0.y-R.h,x:a0.x,h:0,id:b.id,m:b.m});this.done+=KIND[b.kind].n;this.vb-=b.m*22;this.ev.push({k:'hop',m:b.m})}}
  else if((ph==='dock'&&Math.abs(this.th)>R.kerb*.8&&b.x*this.th>0&&Math.abs(b.x)>R.half+b.r*.25)||(spill&&b.x*this.fell>R.half+6)){men.splice(i,1);var a1=this.at(b.x);this.drops.push({kind:b.kind,look:b.look,r:b.r,ate:b.ate,m:b.m,id:b.id,x:a1.x,y:a1.y,vx:b.v*c-this.om*a1.y*.5,vy:b.v*s,rot:this.th,w:(b.x>0?1:-1)*(1.5+this.rnd()*3)});if(!spill){this.lost+=KIND[b.kind].n;this.ev.push({k:'oops'})}else this.ev.push({k:'plop',m:b.m})}}
 for(i=0;i<this.drops.length;i++){b=this.drops[i];b.vy+=R.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.w*dt}
 /* ---- getting on ---- */
 for(i=0;i<this.wait.length;i++){b=this.wait[i];b.t+=dt;
  if(b.st==='out'){var u=Math.min(1,b.t/.42),tx=b.side*(R.edge+b.r*.6);b.x=b.x0+(tx-b.x0)*u;b.h=-b.y0*(1-u)+Math.sin(u*Math.PI)*46;if(u===1){b.st='off';b.h=0;this.ev.push({k:'step',m:b.m})}}
  else if(b.st==='off')b.x+=b.side*210*dt}
 if(ph==='dock'&&!men.some(function(q){return q.go})){var first=null;
  for(i=0;i<this.wait.length&&!first;i++)if(this.wait[i].st==='wait'||this.wait[i].st==='hop')first=this.wait[i];
  if(first){k=KIND[first.kind];
   if(first.st==='wait'){this.nx-=dt;var spot=first.side*(R.edge+first.r*.55+8);var far=spot-first.x;if(Math.abs(far)>3)first.x+=Math.sign(far)*Math.min(Math.abs(far),330*dt);
     /* the rest of the line follows */
     var tail={};tail[first.side]=first;for(i=0;i<this.wait.length;i++){b=this.wait[i];if(b.st!=='wait'||b===first)continue;var f0=tail[b.side],tgt=f0?f0.x+b.side*(f0.r+b.r+8):b.side*(R.edge+20+b.r);tail[b.side]=b;if(b.side*(b.x-tgt)>2)b.x-=b.side*Math.min(300*dt,b.side*(b.x-tgt))}
     if(this.nx<0&&Math.abs(far)<=3){var room=R.half;for(i=0;i<men.length;i++)room=Math.min(room,R.half-(first.side*men[i].x+men[i].r));first.block=room<first.r*1.5;first.pt=(first.pt||0)+dt;if(!first.block||first.pt>R.patience){first.st='hop';first.t=0;first.x0=first.x;this.ev.push({k:'hop',m:k.m})}}}
   else{var T=first.kind==='big'?.5:.4;u=Math.min(1,first.t/T);var ix=first.side*(R.half-first.r-8),g=this.at(ix);first.x=first.x0+(g.x-first.x0)*u;first.h=-(g.y-R.h)*u+Math.sin(u*Math.PI)*(first.kind==='big'?64:52);
     /* the others shuffle up while he is in the air */
     var line=men.filter(function(q){return!q.go});if(first.side>0)line.reverse();var lim=R.half-first.r*1.9*u;line.forEach(function(q){var far=first.side*q.x+q.r;if(far>lim){q.x-=first.side*(far-lim);q.v-=first.side*Math.max(0,first.side*q.v)}q.x=Math.max(-R.half+q.r*.7,Math.min(R.half-q.r*.7,q.x));lim=first.side*q.x-q.r*.72});
     if(u===1){this.wait.splice(this.wait.indexOf(first),1);b=this.make(first.kind,first.look,ix);b.id=first.id;b.sd=first.side;b.inn=.75;b.v=-first.side*(first.kind==='case'?210:110);b.land=.35;if(first.side<0)men.unshift(b);else men.push(b);
      var J=I+b.m*(R.h*R.h+ix*ix);this.om+=b.m*ix*300/J;this.vb+=b.m*85;this.ev.push({k:'thud',m:b.m,x:ix});var nxt=null;for(i=0;i<this.wait.length&&!nxt;i++)if(this.wait[i].st==='wait')nxt=this.wait[i];this.nx=nxt?nxt.gap:0}}}}
};
/* the roof: everyone out on the right, one after another, the heaviest last */
W.roofGo=function(){var a=this.men.filter(function(b){return!b.go});if(!a.length)return null;a.sort(function(p,q){return(p.m>3?1:0)-(q.m>3?1:0)||(p.kind==='case'?1:0)-(q.kind==='case'?1:0)||q.x-p.x});a[0].go=1;a[0].wait=0;return a[0]};
root.LIFT={RULE:RULE,KIND:KIND,ROUTES:ROUTES,World:World};
if(typeof module!=='undefined')module.exports=root.LIFT;
})(typeof window!=='undefined'?window:this);
