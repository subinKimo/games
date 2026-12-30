/* YOU HAD TWO : the rules only, no pictures and no sound. The game and the test players both run this file.
   Places are measured from the middle of the drum. Angles: 0 = bottom, 90 = left, 180 = top; the drum turns that way. */
(function(root){
/* ===== numbers to tune, all in one place ===== */
const TUNE={
 eyes:3,            /* open eyes before the owner has seen enough (a load can have its own number) */
 ride:388,          /* distance of the cloth from the middle while the wall carries it */
 turn:1.0,          /* drum speed at speed 1, radians a second */
 g:950,drag:.25,    /* falling wet cloth */
 water:285,         /* water line */
 lanes:[-150,20,190],handY:-95,reach:112,early:.13, /* the three places of the hand; early = a press this much too soon still counts */
 hop:.12,close:.09,pull:.44,miss:.34,out:.16,       /* seconds of each move of the arm */
 snapStun:1.5,pinkFor:9,beat:1.5,                   /* bra, red sock, the pause after being noticed */
 grace:.2,
 /* pairs, seconds, speed, cloths on one paddle, odd things, are the stolen socks shown on the line, how alike the patterns are, owner */
 loads:[
  {pairs:3,time:45,speed:1.0,carry:[1,2],odd:[],show:true,alike:0,rest:[6,8],warn:1.1,look:[1.3,1.8],trick:0},
  {pairs:4,time:42,speed:1.12,carry:[1,2],odd:['bra'],show:true,alike:0,rest:[4.5,6.5],warn:.95,look:[1.2,1.9],trick:.12},
  {pairs:5,time:40,speed:1.3,carry:[1,2],odd:['phone','bra'],show:false,alike:1,rest:[3.8,6],warn:.82,look:[1.1,2.0],trick:.22},
  {pairs:7,time:42,speed:1.5,carry:[2,2],odd:['red','bra'],show:false,alike:2,rest:[3.2,5.4],warn:.7,look:[1.0,2.1],trick:.28},
  {pairs:8,eyes:2,time:42,speed:1.7,carry:[2,3],odd:['red','phone','bra'],show:false,alike:3,rest:[2.6,4.8],warn:.6,look:[.9,2.1],trick:.34}
 ],
 mercy:{from:2,time:.12,warn:.1,max:3}               /* after this many lost tries in a row, a little easier each time */
};
/* patterns by family: inside a family they look alike */
const FAMILY=[['stripe','thin','vert'],['dots','mini','night'],['check','grid','argyle'],['heart','moon','fish'],['zig','cross','dip']];
const EASY=['stripe','dots','heart','check','zig','fish','dip'];
const rad=d=>d*Math.PI/180;
const at=(deg,r)=>({x:-Math.sin(rad(deg))*r,y:Math.cos(rad(deg))*r});
/* the angle where the wall must let go so that the cloth falls past each place of the hand: found by really dropping it */
function flight(deg,stop){const p=at(deg,TUNE.ride),v=TUNE.turn*TUNE.ride,a=rad(deg);let x=p.x,y=p.y,vx=-Math.cos(a)*v,vy=-Math.sin(a)*v,t=0,far=0;
 while(t<4){const h=1/240;vy+=TUNE.g*h;vx-=vx*TUNE.drag*h;vy-=vy*TUNE.drag*h;x+=vx*h;y+=vy*h;t+=h;far=Math.max(far,Math.hypot(x,y));if(vy>0&&y>stop)break}return{x,t,far}}
function lanesAt(){return TUNE.lanes.map(l=>{let best=null;for(let d=112;d<168;d+=.5){const f=flight(d,TUNE.handY);if(f.far>TUNE.ride+3)continue;const e=Math.abs(f.x-l);if(!best||e<best.e)best={d,e,x:f.x}}return best})}
const LET=lanesAt();

function Game(k,miss,rng){this.rng=rng||Math.random;this.k=k;const L=TUNE.loads[k],m=Math.min(TUNE.mercy.max,Math.max(0,(miss||0)-TUNE.mercy.from+1));
 this.L=L;this.maxEyes=L.eyes||TUNE.eyes;this.warn=L.warn+m*TUNE.mercy.warn;this.full=L.time*(1+m*TUNE.mercy.time);this.left=this.full;
 this.t=0;this.turn=0;this.eyes=0;this.got=[];this.ev=[];this.pink=0;this.hold=0;this.over=null;this.lastLane=-1;
 this.hand={lane:1,x:TUNE.lanes[1],s:'ready',t:0,item:null,stun:0};
 this.boss={s:'away',t:this.rnd(L.rest[0],L.rest[1]),fake:false,len:0};
 this.names=this.pick(L);const list=[];this.names.forEach(n=>{list.push({kind:'sock',n},{kind:'sock',n})});L.odd.forEach(n=>list.push({kind:'odd',n}));
 this.shuffle(list);
 this.items=list.map((o,i)=>({id:i,kind:o.kind,n:o.n,s:'pool',x:0,y:0,vx:0,vy:0,r:this.rnd(-1,1),vr:0,lane:0,deg:0,sad:0,paddle:0,seat:0,ease:1,seen:0}));
 this.pool=this.items.slice();this.pool.forEach((o,i)=>{const p=this.slot(i);o.x=p.x;o.y=p.y});
 this.paddles=[0,1,2].map(i=>({deg:i*120-20,full:false}));
}
Game.prototype={
 rnd(a,b){return a+this.rng()*(b-a)},int(a,b){return Math.floor(this.rnd(a,b+.9999))},
 shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(this.rng()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a},
 emit(e,o){this.ev.push(Object.assign({e},o))},
 pick(L){if(!L.alike)return this.shuffle(EASY.slice()).slice(0,L.pairs);
  const fam=this.shuffle(FAMILY.map(f=>this.shuffle(f.slice()))),out=[];for(let i=0;i<L.alike&&i<fam.length;i++)out.push(fam[i][0],fam[i][1]);
  for(let r=0;out.length<L.pairs;r++)for(let i=L.alike;i<fam.length&&out.length<L.pairs;i++)out.push(fam[i][r]);return this.shuffle(out.slice(0,L.pairs))},
 slot(i){const row=i%2,n=Math.floor(i/2);return at(40-n*13+row*5,TUNE.ride-row*62)},
 wants(o){return o.kind==='sock'&&this.got.indexOf(o.n)<0},
 inReach(){const h=this.hand;let b=null,bd=1e9;const X=h.x,Y=TUNE.handY;for(const o of this.items)if(o.s==='air'&&!o.thrown){
   for(let q=0;q<=TUNE.early;q+=TUNE.early/3){const s=q*this.L.speed,d=Math.hypot(o.x+o.vx*s-X,o.y+o.vy*s-Y);if(d<TUNE.reach&&d<bd){bd=d;b=o}}}return b},
 move(d){if(this.over||this.hold>0)return;if(this.watch())return;const h=this.hand;if(h.stun>0||h.s!=='ready')return;const n=Math.max(0,Math.min(2,h.lane+d));if(n!==h.lane){h.lane=n;this.emit('hop')}},
 grab(){if(this.over||this.hold>0)return;if(this.watch())return;const h=this.hand;if(h.stun>0||h.s!=='ready')return;
  const o=this.inReach();h.t=0;if(o){h.s='close';h.item=o;o.s='hand';o.fx=o.x;o.fy=o.y;this.emit('catch',{o})}else{h.s='miss';this.emit('miss')}},
 /* a key while the owner looks in */
 watch(){if(this.boss.s==='look'&&this.boss.t>TUNE.grace){this.notice('seen');return true}return false},
 notice(why,o){this.eyes++;this.hold=TUNE.beat;this.why=why;this.emit('notice',{why,o});if(this.eyes>=this.maxEyes)this.end='eyes'},
 back(o){o.s='air';o.thrown=true;o.x=this.hand.hx===undefined?330:this.hand.hx;o.y=-60;o.vx=-190;o.vy=-260;o.vr=-3},
 step(dt){this.t+=dt;if(this.over)return;
  if(this.hold>0){this.hold-=dt;if(this.hold<=0){this.hold=0;if(this.end){this.over=this.end;this.emit('lost');return}
    if(this.why==='seen'){this.boss.s='leave';this.boss.t=0;const h=this.hand;if(h.item){this.back(h.item);h.item=null}h.s='out';h.t=0}}return}
  const sp=this.L.speed,ds=dt*sp;this.left-=dt;this.pink=Math.max(0,this.pink-dt);
  /* drum and paddles */
  this.turn+=TUNE.turn*ds;const dd=TUNE.turn*ds*180/Math.PI;
  for(const p of this.paddles){const was=p.deg;p.deg+=dd;if(p.deg>=360)p.deg-=360;
   if(was<24&&p.deg>=24){const n=Math.min(this.int(this.L.carry[0],this.L.carry[1]),this.pool.length),lanes=this.shuffle([0,1,2]);if(lanes[0]===this.lastLane&&n===1)lanes.reverse();
    for(let i=0;i<n;i++){const o=this.pool.shift();o.s='lift';o.paddle=p;o.seat=17+i*25;o.lane=lanes[i];o.ease=0;o.sx=o.x;o.sy=o.y;o.sr=o.r;o.seen=0;this.lastLane=o.lane}this.emit('paddle')}}
  for(const o of this.items){o.sad=Math.max(0,o.sad-dt);
   if(o.s==='pool'){const i=this.pool.indexOf(o),q=this.slot(i),e=Math.min(1,dt*2.2);o.x+=(q.x-o.x)*e;o.y+=(q.y-o.y)*e+Math.sin(this.t*2.3+o.id*1.7)*.25}
   else if(o.s==='lift'){o.deg=o.paddle.deg+o.seat;o.ease=Math.min(1,o.ease+ds*2.6);const q=at(o.deg,TUNE.ride),e=o.ease*o.ease*(3-2*o.ease);o.x=o.sx+(q.x-o.sx)*e;o.y=o.sy+(q.y-o.sy)*e;
     const want=rad(o.deg-90)*.7+(o.id%2?.35:-.35);o.r=o.sr+(want-o.sr)*e;o.seen+=dt;
     if(o.deg>=LET[o.lane].d&&o.ease>=1){const a=rad(o.deg),v=TUNE.turn*TUNE.ride;o.s='air';o.thrown=false;o.vx=-Math.cos(a)*v;o.vy=-Math.sin(a)*v;o.vr=this.rnd(-1.3,1.3);this.emit('let',{o})}}
   else if(o.s==='air'){o.seen+=dt;o.vy+=TUNE.g*ds;o.vx-=o.vx*TUNE.drag*ds;o.vy-=o.vy*TUNE.drag*ds;o.x+=o.vx*ds;o.y+=o.vy*ds;o.r+=o.vr*ds;
     const far=Math.hypot(o.x,o.y);if(far>TUNE.ride&&o.y<TUNE.water){const nx=o.x/far,ny=o.y/far,vn=o.vx*nx+o.vy*ny;o.x=nx*TUNE.ride;o.y=ny*TUNE.ride;if(vn>0){o.vx-=vn*nx;o.vy-=vn*ny}}
     if(o.y>TUNE.water-10){o.s='pool';o.vy=0;const L=this.pool.length,j=Math.max(Math.min(L,3),L-this.int(0,2));this.pool.splice(j,0,o);this.emit('splash',{x:o.x})}}}
  /* the arm */
  const h=this.hand;h.stun=Math.max(0,h.stun-dt);h.x+=(TUNE.lanes[h.lane]-h.x)*Math.min(1,dt/TUNE.hop*3);h.t+=dt;
  if(h.s==='close'&&h.t>=TUNE.close){h.s='pull';h.t=0}
  else if(h.s==='pull'&&h.t>=TUNE.pull)this.arrive();
  else if(h.s==='miss'&&h.t>=TUNE.miss){h.s='ready';h.t=0}
  else if(h.s==='out'&&h.t>=TUNE.out){h.s='ready';h.t=0}
  if(this.over||this.hold>0)return;
  /* the owner */
  const b=this.boss,L=this.L;b.t+=b.s==='away'?-dt:dt;
  if(b.s==='away'&&b.t<=0)this.come(this.rng()<L.trick);
  else if(b.s==='warn'&&b.t>=this.warn){if(b.fake){b.s='pass';b.t=0}else{b.s='look';b.t=0;b.len=this.rnd(L.look[0],L.look[1]);b.pose=this.int(0,1);this.emit('look')}}
  else if(b.s==='look'){if(b.t>TUNE.grace&&(h.s==='close'||h.s==='pull'))this.notice('seen');else if(b.t>=b.len){b.s='leave';b.t=0;this.emit('safe')}}
  else if((b.s==='leave'||b.s==='pass')&&b.t>=.55){b.s='away';b.t=this.rnd(L.rest[0],L.rest[1])*(this.rng()<L.trick*.6?.3:1)}
  if(this.left<=0&&!this.over&&!(this.hold>0)){this.left=0;this.over='time';this.emit('lost')}
 },
 come(fake){this.boss.s='warn';this.boss.t=0;this.boss.fake=fake;this.emit('warn')},
 arrive(){const h=this.hand,o=h.item;h.item=null;h.s='out';h.t=0;
  if(o.kind==='sock'){
   if(this.got.indexOf(o.n)<0){this.got.push(o.n);o.s='gone';const p=this.items.find(q=>q.n===o.n&&q!==o);if(p)p.sad=3.2;this.emit('steal',{o});if(this.got.length>=this.L.pairs){this.over='won';this.emit('won')}}
   else{this.back(o);this.notice('pair',o)}return}
  this.back(o);
  if(o.n==='bra'){h.stun=TUNE.snapStun;this.emit('snap')}
  if(o.n==='phone'){this.emit('ring');if(this.boss.s==='away'||this.boss.s==='leave'||this.boss.s==='pass')this.come(false);else this.boss.fake=false}
  if(o.n==='red'){this.pink=TUNE.pinkFor;this.emit('pink')}}
};
const api={TUNE,LET,Game,FAMILY,EASY,at};if(typeof module!=='undefined')module.exports=api;else root.RULES=api;
})(this);
