/* I SAID BOO. The flat: drawing the doll's house and one level being played. */
var RW=290,RH=226,GROUND=938;                                   /* one room before scaling */
function geom(B){var s=Math.min(1440/(B.w*RW),676/(B.h*RH),1.34);return{s:s,w:RW*s,h:RH*s,x:(1920-B.w*RW*s)/2,y:GROUND-14-B.h*RH*s,B:B}}
function rx(G,c){return G.x+(c%G.B.w)*G.w}
function ry(G,c){return G.y+((c/G.B.w)|0)*G.h}
function floorY(G,c){return ry(G,c)+G.h-11}
var SLOT=.19,HER=.5,GHO=.81;

/* where things stand */
function slotAt(G,c){return[rx(G,c)+G.w*SLOT,floorY(G,c)-26*G.s]}
function herAt(G,c){return[rx(G,c)+G.w*HER,floorY(G,c)]}
function ghostAt(G,c){return[rx(G,c)+G.w*GHO,floorY(G,c)-8*G.s]}
function heldAt(G,c){var g=ghostAt(G,c);return[g[0],g[1]-119*G.s]}

function deco(c,name,lit,s){c.strokeStyle=lit?'#a86a14':D;c.lineWidth=LW/s;c.lineJoin='round';c.lineCap='round';c.stroke(p2(DECO[name][0]))}
function pendant(c,x,y,s){spr(c,[['M0 0V22',K,'l',1],['M-12 22H12L28 44H-28Z',R],['M-9 44a9 9 0 0 0 18 0Z',P]],x,y,s,{bare:1})}
function plugin(c,x,y,s){spr(c,[['M-4 -20A20 20 0 1 0 18 8A17 17 0 0 1 -4 -20Z',P]],x,y,s,{halo:4})}
function stool(c,x,y,s){spr(c,[['M-22 -22L-27 0M22 -22L27 0',K,'l',1],['M-31 -26H31V-17H-31Z',P]],x,y,s,{halo:5})}
function ladder(c,x,y1,y2,s){var d='M'+(-20)+' 0V'+(y1-y2)/s+'M20 0V'+(y1-y2)/s,n=Math.floor((y2-y1)/s/27);for(var i=1;i<=n;i++)d+='M-20 '+(-i*27+6)+'H20';
 c.save();c.translate(x,y2);c.scale(s,s);c.lineCap='round';c.strokeStyle=K;c.lineWidth=(LW+13)/s;c.stroke(p2(d));c.strokeStyle=P;c.lineWidth=LW/s+1;c.stroke(p2(d));c.restore()}
function door(c,x,y,h,open,s){
 if(open)spr(c,[['M0 '+-h/s+'L46 '+(-h/s+16)+'V-12L0 0Z',R],[circ(35,-h/s/2,4),K,'n']],x-4,y,s,{bare:1});
 else spr(c,[['M-11 0V'+-h/s+'H11V0Z',R],[circ(0,-h/s/2,4),K,'n']],x,y,s,{bare:1})}

/* the whole street and the flat with its lights as they are now */
function house(c,B,G,s,no,o){o=o||{};var i,x,y,w=G.w,h=G.h,W=B.w*w,H=B.h*h,k=G.s,T=9;
 c.fillStyle=o.sky||R;c.fillRect(0,0,1920,1080);
 if(!o.plain){moon(c,640,112,42);cloud(c,1148,128,.6);if(G.x>300){cloud(c,175,420,.6);cloud(c,1735,300,.6)}}
 c.fillStyle=K;c.fillRect(0,GROUND,1920,150);
 /* roof and chimney */
 var top=G.y-66;c.save();c.strokeStyle=K;c.lineWidth=LW;c.lineJoin='round';
 ink(c,new Path2D('M'+(G.x+W*.74)+' '+(top+30)+'V'+(top-34)+'h64V'+(top+30)+'Z'),P);ink(c,new Path2D('M'+(G.x+W*.74-9)+' '+(top-34)+'h82v-18h-82Z'),Y);
 ink(c,new Path2D('M'+(G.x-30)+' '+(G.y-6)+'L'+(G.x+46)+' '+top+'H'+(G.x+W-46)+'L'+(G.x+W+30)+' '+(G.y-6)+'Z'),K);
 c.fillStyle=P;for(i=0;i<3;i++)for(x=G.x+44-i*24+(i%2)*28;x<G.x+W-40+i*20;x+=56)c.fillRect(x,top+12+i*18,26,5);
 /* walls */
 ink(c,new Path2D('M'+(G.x-16)+' '+(G.y-12)+'h'+(W+32)+'v'+(H+28)+'h'+-(W+32)+'Z'),P);c.restore();
 for(i=0;i<B.n;i++){x=rx(G,i);y=ry(G,i);var lit=RULES.isLit(B,s,i);
  c.save();c.beginPath();c.rect(x+T,y+T,w-2*T,h-2*T);c.clip();c.fillStyle=lit?Y:K;c.fillRect(x,y,w,h);
  c.translate(x,y+h-T);c.scale(k,k);if(B.L.deco)deco(c,B.L.deco[i],lit,k);c.restore();
  c.strokeStyle=K;c.lineWidth=LW;c.lineJoin='miter';c.strokeRect(x+T,y+T,w-2*T,h-2*T)}
 /* openings between rooms */
 var dh=h*.8;
 for(i=0;i<B.n;i++){x=rx(G,i);y=ry(G,i);var a=RULES.isLit(B,s,i),e=B.right[i],b;
  if(i%B.w<B.w-1){b=RULES.isLit(B,s,i+1);
   if(e!=='|'){c.fillStyle=a?Y:K;c.fillRect(x+w-T-5,y+h-T-dh,T+5,dh-LW/2);c.fillStyle=b?Y:K;c.fillRect(x+w-1,y+h-T-dh,T+6,dh-LW/2);
    c.strokeStyle=K;c.lineWidth=LW;c.beginPath();c.moveTo(x+w-T,y+h-T-dh);c.lineTo(x+w+T,y+h-T-dh);c.moveTo(x+w-T-4,y+h-T);c.lineTo(x+w+T+4,y+h-T);c.stroke()}
   else{c.strokeStyle=K;c.lineWidth=5;c.lineCap='butt';c.beginPath();for(var q=1;q<7;q++){c.moveTo(x+w-T,y+T+q*(h-2*T)/7);c.lineTo(x+w+T,y+T+q*(h-2*T)/7)}c.stroke()}}
  if(B.down[i]==='#'){b=RULES.isLit(B,s,i+B.w);c.fillStyle=b?Y:K;c.fillRect(x+w/2-34*k,y+h-T-4,68*k,2*T+8);c.strokeStyle=K;c.lineWidth=LW;c.beginPath();c.moveTo(x+w/2-34*k,y+h-T);c.lineTo(x+w/2-34*k,y+h+T);c.moveTo(x+w/2+34*k,y+h-T);c.lineTo(x+w/2+34*k,y+h+T);c.stroke()}}
 for(i=0;i<B.n;i++){if(B.down[i]==='#')ladder(c,rx(G,i)+w/2,ry(G,i)+h-34*k,ry(G,i)+2*h-T-2,k)}
 for(i=0;i<B.n;i++){x=rx(G,i);y=ry(G,i);if(B.lit0>>i&1)pendant(c,x+w*.32,y+T,k*.9);if(s.nl>>i&1)plugin(c,x+w*.66,y+50*k,k);if(!o.noStool)stool(c,x+w*SLOT,y+h-T-1,k)}
 /* tree on the left, packed boxes on the right */
 if(!o.plain){spr(c,[['M0 0C4 -60 -4 -90 0 -150M0 -70L-34 -108M0 -96L30 -136M-20 -92L-20 -124M16 -118L18 -150',K,'l',1]],G.x>300?170:138,GROUND,1.15,{halo:7});
  for(i=0;i<no;i++)carton(c,(G.x>300?1690:1766)+(i%3-1)*7,GROUND-i*61,.78,String(i+1),{halo:5})}}
function pathDots(c,G,B,s,t){var r=B.route,m=RULES.music(B,s),i,a,b;c.fillStyle=R;
 function leg(p,q,on){var A=herAt(G,p),C=herAt(G,q),n=Math.max(2,Math.round((Math.abs(A[0]-C[0])+Math.abs(A[1]-C[1]))/(34*G.s)));for(var j=0;j<n;j++){var u=(j+(on?(t*1.6)%1:.5))/n;c.beginPath();c.arc(A[0]+(C[0]-A[0])*u,A[1]-13+(C[1]-A[1])*u,on?8:5.5,0,7);c.fillStyle=P;if(on){c.arc(A[0]+(C[0]-A[0])*u,A[1]-13+(C[1]-A[1])*u,11,0,7);c.fill();c.beginPath();c.arc(A[0]+(C[0]-A[0])*u,A[1]-13+(C[1]-A[1])*u,8,0,7)}c.fillStyle=R;c.fill()}}
 var done={};if(m<0)for(i=0;i<r.length;i++){a=r[i];b=r[(i+1)%r.length];if(a===b||done[b+'-'+a])continue;done[a+'-'+b]=1;leg(a,b,false)}
 var n=RULES.next(B,s);if(n.to!==s.hp)leg(s.hp,n.to,true);
 if(m>=0){var p=s.hp,k=0;while(p!==m&&k++<20){var S=RULES.copy(s);S.hp=p;var z=RULES.next(B,S).to;if(p!==s.hp)leg(p,z,false);p=z}}
 /* the room she goes to next */
 if(n.to!==s.hp){var e=herAt(G,n.to),q=Math.sin(t*5)*4;spr(c,[['M-17 -14H17L0 6Z',P]],e[0],e[1]-46*G.s+q,G.s,{bare:1})}}

var SAY={cup:'FREE COFFEE!',duck:'A DUCK! FOR ME!',lamp:'MOOD LIGHT!',radio:'LIVE BAND!'},TUNE=[0,4,7,4,9,7,4,2,0,2,4,2,-5,-1,2,0];

function Play(L,no){var me=this;me.L=L;me.no=no;me.B=RULES.build(L);me.G=geom(me.B);me.s=RULES.start(me.B);me.hist=[];me.turns=0;me.t=0;me.an=null;me.q=null;me.say=[];me.bg=cvs(1920,1080);me.bgk='';me.hint=null;me.note=0;me.end=0;me.bake(me.s)}
Play.prototype={
 bake:function(s){var k='',i;for(i=0;i<this.B.n;i++)k+=RULES.isLit(this.B,s,i)?1:0;k+=s.nl;if(k===this.bgk)return;this.bgk=k;var c=this.bg.getContext('2d');house(c,this.B,this.G,s,this.no-1);border(c)},
 press:function(a){if(this.end)return;if(this.an&&this.an.t<this.an.free){this.q=a;return}this.act(a)},
 act:function(a){var r=RULES.turn(this.B,this.s,a),me=this,e=r.ev,i;this.hint=this.find=null;this.hist.push(this.s);this.turns++;
  this.an={a:this.s,b:r.s,ev:e,t:0,free:.36,len:.5,said:0};this.s=r.s;this.say=this.say.filter(function(x){return x.t<.2&&false});
  for(i=0;i<e.length;i++){var v=e[i],A=this.an;
   if(v.t==='move')SND.whoosh();if(v.t==='bonk'){A.bonk=v.k;SND.tok()}if(v.t==='edge'){A.bonk=v.k;A.edge=1;SND.low()}
   if(v.t==='pick'||v.t==='swap')SND.pick();if(v.t==='put')SND.put();
   if(v.t==='walk'){A.walk=1;SND.sing(TUNE[me.note++%TUNE.length],me.no===10?.35:1);}if(v.t==='door')SND.door(v.open);
   if(v.t==='service'||v.t==='spook'){A.home=v.item;A.first=i<2&&!A.walk;A.len=1;A.free=.62}
   if(v.t==='boo'||v.t==='love'){A.boo=v;A.first=!A.walk;A.len=A.free=.75;SND.boo(v.t==='love')}
   if(v.t==='wait')SND.booSmall()}
  A=this.an;if(A.bonk){}
 },
 undo:function(){if(!this.hist.length||this.end)return false;this.s=this.hist.pop();this.turns--;this.an=null;this.say=[];this.hint=this.find=null;this.bake(this.s);SND.undo();return true},
 restart:function(){this.s=RULES.start(this.B);this.hist=[];this.turns=0;this.an=null;this.say=[];this.hint=this.find=null;this.bake(this.s)},
 askHint:function(){this.find=RULES.search(this.B,this.s);this.found=0;this.hint='...'},
 think:function(){if(!this.find)return;var t=Date.now(),r=null;while(!r&&Date.now()-t<10){r=this.find.run(60);this.found+=60}
  if(r||this.found>300000){this.hint=r&&r.path?r.path.charAt(0):'X';this.find=null;SND.pick()}},
 talk:function(w,who,bg){var room=who==='g'?this.s.g:this.s.hp,p=who==='g'?ghostAt(this.G,room):herAt(this.G,room);this.say.push({w:w,x:p[0]+(who==='g'&&this.s.g===this.s.hp?45:0),y:p[1]-(who==='g'?(this.s.held>=0?200:150):178)*this.G.s,t:0,who:who,bg:bg})},
 tick:function(dt){this.t+=dt;this.think();var A=this.an,me=this;this.say.forEach(function(x){x.t+=dt});this.say=this.say.filter(function(x){return x.t<1.5});
  if(!A)return;A.t+=dt;if(A.t>.1)this.bake(A.b);
  if(!A.said&&A.t>(A.first?.2:.36)){A.said=1;A.ev.forEach(function(v){
   if(v.t==='service'){me.talk(SAY[me.B.items[v.item][0]],'h');SND.happy()}
   if(v.t==='spook'){me.talk('EEK!','h');SND.eek()}
   if(v.t==='keep'){me.talk('KEEP IT!','h');SND.happy()}
   if(v.t==='shrug'){me.talk(me.B.goal.indexOf(me.B.items[v.item][0])>=0?'SEEN IT.':'NICE '+me.B.items[v.item][0].toUpperCase()+'.','h')}
   if(v.t==='bonk'){me.talk('TOK','g',K)}
   if(v.t==='edge'&&!me.edged){me.edged=1;me.talk('NOT OUTSIDE.','g')}
   if(v.t==='put'&&me.B.items[v.item][0]==='radio'&&A.b.at[v.item]===me.B.items[v.item][1])me.talk('OFF HERE.','g');
   if(v.t==='wait'){me.talk('BOO.','g');if(A.b.g===A.b.hp){me.say[me.say.length-1].t=.9;me.talk('BLESS YOU!','h');me.say[me.say.length-1].t=-.6}}
   if(v.t==='nightlight')SND.click()})}
  if(A.t>=A.free&&A.boo){this.end=1;this.q=null;this.onBoo(A.boo,A.b);return}
  if(A.t>=A.free&&this.q){var q=this.q;this.q=null;this.act(q);return}
  if(A.t>=A.len){this.an=null}},
 draw:function(c){c.drawImage(this.bg,0,0);var G=this.G,A=this.an,s=this.s,B=this.B,k=G.s,me=this,i,p,q,u;
  function ez(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
  function mix(a,b,v){return[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v]}
  var u1=A?ez(A.t/.2):1,u2=A?ez((A.t-(A.boo&&A.first?9:.14))/.26):1,u3=A?ez((A.t-(A.first?.3:.5))/.32):1,a=A?A.a:s;
  if(!this.end&&!A)pathDots(c,G,B,s,this.t);
  /* doors stand in the walls */
  for(i in B.doorId){var d=+i,od=(A&&A.t<.24?A.a:s).dr>>B.doorId[d]&1;door(c,rx(G,d)+G.w,ry(G,d)+G.h-11,G.h*.8-LW,od,k)}
  var gp=mix(ghostAt(G,a.g),ghostAt(G,s.g),u1),hp=mix(herAt(G,a.hp),herAt(G,s.hp),u2),bump=[0,0];
  if(A&&A.bonk){var o={L:[-1,0],R:[1,0],U:[0,-1],D:[0,1]}[A.bonk],z=Math.sin(Math.min(1,A.t/.3)*Math.PI)*34*k;bump=[o[0]*z,o[1]*z]}
  gp=[gp[0]+bump[0],gp[1]+bump[1]];
  function where(st,j){return st.held===j?heldAt(G,st.g):slotAt(G,st.at[j])}
  /* things on stools first, then her, then the ghost with what he carries */
  var list=[],air=[];for(i=0;i<B.items.length;i++){var end=where(s,i),from=where(a,i),pos=mix(from,end,u1),fly=s.held===i||(A&&a.held===i&&A.t<.2);
   if(A&&A.home===i){var mid=heldAt(G,s.g);if(A.t<(A.first?.3:.5)){pos=mix(from,mid,u1)}else{pos=mix(mid,end,u3);pos[1]-=Math.sin(u3*Math.PI)*90}fly=true}
   if(A&&A.bonk&&s.held===i)pos=[pos[0]+Math.max(-9,Math.min(9,bump[0])),pos[1]+Math.max(-7,Math.min(7,bump[1]))];
   if(fly&&!(A&&A.home===i&&u3>0))pos=[pos[0],pos[1]+Math.sin(me.t*3)*3];(fly?air:list).push([i,pos])}
  function drawItem(v){var n=B.items[v[0]][0];item(c,n,v[1][0],v[1][1],k*.86);if(n==='radio'&&s.held!==v[0]&&s.at[v[0]]!==B.items[v[0]][1]){for(var j=0;j<2;j++){var f=(me.t*.6+j*.5)%1;note(c,v[1][0]+18*k+Math.sin(f*6+j)*10,v[1][1]-(58+f*46)*k,k*.55,K)}}}
  list.forEach(drawItem);
  var svc=A&&A.home!==undefined&&A.t>(A.first?.2:.36),mood='sing',ev=A?A.ev:[];if(svc)mood=B.L.love&&ev.some(function(v){return v.t==='spook'})?'shock':'happy';if(A&&A.boo&&A.t>(A.first?.2:.4))mood=B.L.love?'happy':'scared';
  if(no10(this)&&mood==='sing')mood='flat';
  if(mood==='sing'&&s.hp!==s.g&&!(A&&A.t<.4)){var f=(me.t*.5)%1;if(f<.8)note(c,hp[0]+46*k+Math.sin(f*7)*6,hp[1]-(112+f*50)*k,k*.6,K)}
  her(c,hp[0],hp[1],k*.8,{t:me.t,walk:A&&u2>0&&u2<1&&a.hp!==s.hp,mood:mood,flip:s.face<0&&false,pose:mood==='scared'||mood==='shock'?'hands':svc?'take':0,r:RULES.music(B,s)===s.hp?Math.sin(me.t*6)*.07:0});
  ghost(c,gp[0],gp[1]+Math.sin(me.t*2.2)*3,k*.78,{t:me.t,up:s.held>=0||(A&&a.held>=0&&A.t<.2),look:hp[0]<gp[0]-20?-1:hp[0]>gp[0]+20?1:0,mood:A&&A.boo&&A.t>.3?'boo':svc?'shut':A&&A.bonk&&!A.edge?'wide':'flat'});
  air.forEach(drawItem);
  if(this.hint&&!A){var y=gp[1]-(s.held>=0?215:160)*k;if(this.hint==='X')ticket(c,'UNDO A LITTLE.',gp[0],y,30,{tail:1});else if(this.hint==='...')ticket(c,'HMM.',gp[0],y,34,{tail:1});else key(c,this.hint==='O'?'OK':this.hint,gp[0],y+Math.sin(me.t*6)*6,30)}
  this.say.forEach(function(x){if(x.t<0)return;var h=x.bg?30:34,w=tw(x.w,h)/2+30,X=Math.max(110+w,Math.min(1810-w,x.x));ticket(c,x.w,X,Math.max(150,x.y),h,{tail:x.bg?0:(x.x-X)/8+.01,bg:x.bg,r:x.who==='g'?.02:-.02,s:Math.min(1,.4+x.t*6)})});
  this.hud(c)},
 hud:function(c){var s=this.s,B=this.B,i,x=1824,me=this;
  text(c,this.no===10?'NO BOX':'BOX '+this.no,96,122,58,P,{off:K});text(c,'TURN '+this.turns,98,170,28,P);
  for(i=B.goal.length-1;i>=0;i--){var done=s.done>>i&1,w=118;ink(c,p2(box(x-w,66,w,104)),B.L.love?Y:K);if(!B.L.love){c.strokeStyle=P;c.lineWidth=5;c.strokeRect(x-w-6,60,w+12,116)}
   item(c,B.goal[i],x-w/2,B.goal[i]==='cup'?160:154,.95);if(done)spr(c,[['M-26 -4L-6 20L34 -30',R,'l',1]],x-w/2,116,1);x-=w+26}
  text(c,B.L.love?'IN THE LIGHT':'IN THE DARK',x,132,28,P,{a:'r'});
  /* what the buttons do right now */
  var on=RULES.inRoom(s,s.g)>=0,w=s.held>=0?(on?'SWAP':'PUT DOWN'):on?'TAKE':'WAIT',X=560;
  ['L','U','D','R'].forEach(function(k,j){key(c,k,X+j*52,988,21)});text(c,'MOVE',X+190,1001,28,P);
  key(c,'OK',X+376,988,28);text(c,w,X+418,1001,28,on||s.held>=0?Y:P);
  key(c,'B',X+690,988,21);text(c,'UNDO',X+726,1001,28,P);
  if(this.turns>=this.L.par*2.5&&!this.hint)text(c,'STUCK? BACK HAS A HINT.',950,122,28,P,{a:'c'})}
};
function no10(p){return p.no===10}
