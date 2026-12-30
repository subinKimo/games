/* every picture is drawn here with code: flat cut-out shapes, four colours, one line width */
var K='#0b0910',L='#b9ff1f',M='#ff2a93',W='#f6f3ea',D='#241f31',D2='#4a4160',LW=9;
var PAL={L:L,M:M,W:W};
function cvs(w,h){var c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c}
function path(c,p,open){c.beginPath();c.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);if(!open)c.closePath()}
function pg(c,f,p){path(c,p);if(f){c.fillStyle=f;c.fill()}c.strokeStyle=K;c.lineWidth=LW;c.lineJoin='miter';c.miterLimit=3;c.stroke()}
function flat(c,f,p){path(c,p);c.fillStyle=f;c.fill()}
function ln(c,p,col,w){path(c,p,true);c.strokeStyle=col||K;c.lineWidth=w||LW;c.lineJoin='miter';c.miterLimit=3;c.lineCap='butt';c.stroke()}
function limb(c,col,p,w){w=w||13;path(c,p,true);c.lineJoin='miter';c.miterLimit=3;c.lineCap='square';c.strokeStyle=K;c.lineWidth=w+LW*2;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function oct(x,y,r,q){var k=r*.42,t=(q||1);return[x-k,y-r*t,x+k,y-r*t,x+r,y-k*t,x+r,y+k*t,x+k,y+r*t,x-k,y+r*t,x-r,y+k*t,x-r,y-k*t]}
function flip(p){return p.map(function(v,i){return i%2?v:-v})}
function mv(p,x,y,s){s=s||1;return p.map(function(v,i){return i%2?v*s+y:v*s+x})}
function both(p,fn){fn(p,1);fn(flip(p),-1)}

/* block letters */
var GL={A:[2,'0 4 0 .7 .7 0 1.3 0 2 .7 2 4','0 2.4 2 2.4'],B:[2,'0 2 1.5 2 2 2.5 2 3.5 1.5 4 0 4 0 0 1.4 0 1.9 .5 1.9 1.5 1.4 2'],C:[2,'2 0 .6 0 0 .6 0 3.4 .6 4 2 4'],D:[2,'0 2 0 0 1.3 0 2 .7 2 3.3 1.3 4 0 4 0 2'],E:[1.8,'1.8 0 0 0 0 4 1.8 4','0 2 1.5 2'],F:[1.8,'1.8 0 0 0 0 4','0 2 1.5 2'],G:[2,'2 0 .6 0 0 .6 0 3.4 .6 4 2 4 2 2.2 1.3 2.2'],H:[2,'0 0 0 4','2 0 2 4','0 2 2 2'],I:[0,'0 0 0 4'],J:[1.8,'1.8 0 1.8 3.4 1.2 4 0 4'],K:[2,'0 0 0 4','2 0 .4 2 2 4'],L:[1.7,'0 0 0 4 1.7 4'],M:[2.9,'0 4 0 0 1.45 2 2.9 0 2.9 4'],N:[2.1,'0 4 0 0 2.1 4 2.1 0'],O:[2,'1 0 .6 0 0 .6 0 3.4 .6 4 1.4 4 2 3.4 2 .6 1.4 0 1 0'],P:[2,'0 4 0 0 1.4 0 2 .6 2 1.7 1.4 2.3 0 2.3'],Q:[2,'1 0 .6 0 0 .6 0 3.4 .6 4 1.4 4 2 3.4 2 .6 1.4 0 1 0','1.2 2.8 2.1 4.1'],R:[2,'0 4 0 0 1.4 0 2 .6 2 1.6 1.4 2.2 0 2.2','1 2.2 2 4'],S:[2,'2 0 .5 0 0 .5 0 1.5 .5 2 1.5 2 2 2.5 2 3.5 1.5 4 0 4'],T:[2,'0 0 2 0','1 0 1 4'],U:[2,'0 0 0 3.4 .6 4 1.4 4 2 3.4 2 0'],V:[2.1,'0 0 0 2 1.05 4 2.1 2 2.1 0'],W:[2.9,'0 0 0 4 1.45 2 2.9 4 2.9 0'],X:[2,'0 0 2 4','2 0 0 4'],Y:[2,'0 0 0 1.3 1 2.3 2 1.3 2 0','1 2.3 1 4'],Z:[2,'0 0 2 0 0 4 2 4'],0:[2,'1 0 .6 0 0 .6 0 3.4 .6 4 1.4 4 2 3.4 2 .6 1.4 0 1 0'],1:[.8,'0 .3 .8 0 .8 4'],2:[2,'0 0 1.5 0 2 .5 2 1.5 0 3 0 4 2 4'],3:[2,'0 0 1.5 0 2 .5 2 1.5 1.5 2 2 2.5 2 3.5 1.5 4 0 4','.6 2 1.5 2'],4:[2,'0 0 0 2.4 2 2.4','1.5 1 1.5 4'],5:[2,'2 0 0 0 0 1.8 1.5 1.8 2 2.3 2 3.5 1.5 4 0 4'],6:[2,'2 0 .6 0 0 .6 0 3.4 .6 4 1.5 4 2 3.5 2 2.4 1.5 1.9 0 1.9'],7:[2,'0 0 2 0 .8 4'],8:[2,'.5 2 0 1.5 0 .5 .5 0 1.5 0 2 .5 2 1.5 1.5 2 2 2.5 2 3.5 1.5 4 .5 4 0 3.5 0 2.5 .5 2 1.5 2'],9:[2,'2 2.1 .5 2.1 0 1.6 0 .5 .5 0 1.4 0 2 .6 2 4 .3 4'],'.':[0,'0 3.95 0 4'],',':[.2,'.2 3.8 0 4.5'],'!':[0,'0 0 0 2.5','0 3.95 0 4'],'?':[1.9,'0 0 1.4 0 1.9 .5 1.9 1.4 .95 2 .95 2.6','.95 3.95 .95 4'],"'":[0,'0 0 0 .8'],'-':[1.2,'0 2 1.2 2'],'/':[1.4,'1.4 0 0 4'],':':[0,'0 1.2 0 1.25','0 3.2 0 3.25'],' ':[.9]};
var TH=.98,GAP=.42;
function tw(s,size){var u=size/(4+TH),w=0;for(var i=0;i<s.length;i++){var g=GL[s[i]]||GL[' '];w+=g[0]+TH+GAP}return(w-GAP)*u}
/* y is the top of the letters. align: 0 left, .5 middle, 1 right */
function text(c,s,x,y,size,col,align,edge){s=String(s).toUpperCase();var u=size/(4+TH);x-=tw(s,size)*(align||0);
 for(var pass=edge?0:1;pass<2;pass++){var px=x;c.lineJoin='miter';c.miterLimit=2.2;c.lineCap='square';c.strokeStyle=pass?col:K;c.lineWidth=TH*u+(pass?0:edge*2);
  for(var i=0;i<s.length;i++){var g=GL[s[i]]||GL[' '];c.beginPath();for(var j=1;j<g.length;j++){var q=g[j].split(' ');for(var k=0;k<q.length;k+=2)c[k?'lineTo':'moveTo'](px+(+q[k]+TH/2)*u,y+(+q[k+1]+TH/2)*u)}c.stroke();px+=(g[0]+TH+GAP)*u}}}
/* a paper label with writing */
function label(c,s,x,y,size,bg,fg,align,tilt){var w=tw(s,size)+size*1.1,h=size*1.75;c.save();c.translate(x-w*((align||0)-.5),y+h/2);c.rotate(tilt||0);pg(c,bg,[-w/2,-h/2,w/2-5,-h/2+4,w/2,h/2,-w/2+4,h/2-3]);text(c,s,0,-size/2,size,fg,.5);c.restore();return w}
function key(c,k,x,y,r){ /* a remote button */
 if(k==='ok'){pg(c,W,oct(x,y,r));text(c,'OK',x,y-r*.3,r*.6,K,.5);return}
 pg(c,W,[x-r,y-r,x+r,y-r,x+r,y+r,x-r,y+r]);var a=r*.5,p=k==='left'?[a*.8,-a*1.1,-a,0,a*.8,a*1.1]:k==='right'?[-a*.8,-a*1.1,a,0,-a*.8,a*1.1]:null;
 if(p)flat(c,K,mv(p,x,y));else{ln(c,mv([a,a*.8,a,-a*.3,-a,-a*.3],x,y),K,r*.2);flat(c,K,mv([-a*1.4,-a*.3,-a*.3,-a*1.1,-a*.3,a*.5],x,y))}}
function tick(c,x,y,s,col){ln(c,mv([-1,0,-.25,.8,1.1,-.9],x,y,s),K,s*.42+18);ln(c,mv([-1,0,-.25,.8,1.1,-.9],x,y,s),col||L,s*.42)}
function cross(c,x,y,s,col){[[-1,-1,1,1],[1,-1,-1,1]].forEach(function(p){ln(c,mv(p,x,y,s),K,s*.42+18)});[[-1,-1,1,1],[1,-1,-1,1]].forEach(function(p){ln(c,mv(p,x,y,s),col||M,s*.42)})}

/* ---------- things guests wear. 0,0 is the top of the head or the middle of the face ---------- */
var HAT={
 top:function(c,a){pg(c,a,[-46,-10,-54,-104,54,-104,46,-10]);flat(c,K,[-47,-40,47,-40,46,-14,-46,-14]);pg(c,a,[-84,-14,84,-14,78,8,-78,8])},
 cone:function(c,a){pg(c,a,[-54,8,0,-126,54,8]);ln(c,[-34,-40,26,-54]);ln(c,[-46,-8,40,-26]);pg(c,W,oct(0,-126,17))},
 cap:function(c,a){pg(c,a,[-66,8,-60,-44,-28,-66,30,-66,62,-44,66,8]);pg(c,a,[20,-12,122,-6,126,12,20,12]);ln(c,[0,-66,0,-10])},
 beanie:function(c,a){pg(c,a,[-64,-8,-52,-62,-22,-82,22,-82,52,-62,64,-8]);pg(c,W,[-74,-26,74,-26,74,10,-74,10]);[-37,0,37].forEach(function(x){ln(c,[x,-26,x,10])});pg(c,W,oct(0,-94,22))},
 bowler:function(c,a){pg(c,a,[-56,-6,-56,-46,-32,-74,32,-74,56,-46,56,-6]);flat(c,K,[-56,-32,56,-32,56,-8,-56,-8]);pg(c,a,[-92,-24,-78,-10,78,-10,92,-24,88,8,-88,8])}};
var HAIRS={
 mohawk:function(c,a){pg(c,a,[-46,8,-64,-50,-30,-34,-22,-88,2,-44,28,-88,32,-34,66,-50,46,8])},
 quiff:function(c,a){pg(c,a,[-62,10,-74,-40,-40,-78,40,-84,92,-52,60,-40,66,10]);ln(c,[-40,-34,0,-52,50,-52])}};
function stache(c,x,y,s,tilt){c.save();c.translate(x,y);c.rotate(tilt||0);var p=mv([0,-10,20,-22,48,-16,62,2,84,-12,76,22,44,28,14,20,0,10,-14,20,-44,28,-76,22,-84,-12,-62,2,-48,-16,-20,-22],0,0,s||1);path(c,p);c.fillStyle=K;c.fill();c.strokeStyle=W;c.lineWidth=5;c.stroke();
 c.restore()}
function glasses(c,y){[-36,36].forEach(function(x){path(c,[x-32,y-26,x+32,y-26,x+27,y+25,x-27,y+25]);c.fillStyle=W;c.fill();c.strokeStyle=K;c.lineWidth=15;c.stroke();flat(c,K,oct(x+5,y+2,9))});ln(c,[-10,y-8,10,y-8],K,14)}
function eyes(c,y,o,n){var xs=n===4?[-50,-17,17,50]:[-34,34],r=n===4?15:23;xs.forEach(function(x,i){var yy=y+(n===4&&(i===1||i===2)?-14:0);
 if(o==='hit'){ln(c,[x-15,yy-13,x+15,yy+13],K,LW+2);ln(c,[x+15,yy-13,x-15,yy+13],K,LW+2);return}
 pg(c,W,oct(x,yy,r));flat(c,K,oct(x+(n===4?3:6),yy+1,n===4?6:9))})}
function face(c,g,o,n,big){ /* 0,0 = middle of the head, top of the head at -big */
 if(o!=='dark'&&g.glass&&o!=='hit')glasses(c,-8);else eyes(c,-8,o,n);
 if(o==='hit'){pg(c,K,oct(0,38,15))}else if(g.must)stache(c,0,34,.72,.05);else ln(c,[-20,34,18,34,24,28])}
function hatOn(c,g,y,col){var a=col===W?M:col===M?L:col===L?W:M;c.save();c.translate(0,y);if(g.hat)HAT[g.hat](c,col===D2?D2:a);else if(g.hair)HAIRS[g.hair](c,col===D2?D2:a);c.restore()}
function feelers(c,g,y,col){if(g.hat||g.hair)return;[[-22,y+6,-34,y-40,-68,y-62],[22,y+6,34,y-40,68,y-62]].forEach(function(p){limb(c,col,p,5)})}

/* ---------- guests: feet at 0,0 ---------- */
var UP=[0,0,54,-22,72,-82],LO=[0,0,58,14,50,68];
function arms(c,col,x,y1,y2){[1,-1].forEach(function(s){[mv(UP,x,y1),mv(LO,x,y2)].forEach(function(p){limb(c,col,s>0?p:flip(p))})})}
function stand(c,col,x,y){[1,-1].forEach(function(s){var p=[x,y,x+6,-14,x+34,-14];limb(c,col,s>0?p:flip(p))})}
var SP={
 beetle:function(c,g,a,b,o){stand(c,b,46,-70);arms(c,b,112,-190,-130);feelers(c,g,-342,b);pg(c,a,[-72,-338,72,-338,90,-216,-90,-216]);pg(c,a,[-88,-232,88,-232,138,-170,126,-86,64,-46,-64,-46,-126,-86,-138,-170]);ln(c,[0,-232,0,-46]);flat(c,K,oct(-66,-150,19));flat(c,K,oct(66,-150,19));flat(c,K,oct(-44,-92,13));flat(c,K,oct(44,-92,13));c.translate(0,-286);face(c,g,o);hatOn(c,g,-54,a)},
 ant:function(c,g,a,b,o){stand(c,b,30,-70);arms(c,b,52,-236,-196);pg(c,a,[-54,-160,54,-160,84,-104,50,-46,-50,-46,-84,-104]);ln(c,[-78,-100,78,-100]);pg(c,a,[-62,-262,62,-262,38,-160,-38,-160]);feelers(c,g,-404,b);pg(c,a,[-88,-400,88,-400,96,-340,52,-262,-52,-262,-96,-340]);c.translate(0,-342);face(c,g,o);hatOn(c,g,-60,a)},
 moth:function(c,g,a,b,o){[1,-1].forEach(function(s){var u=[30,-250,150,-350,196,-300,160,-190,40,-170],l=[36,-190,140,-176,150,-100,96,-56,30,-110];pg(c,b,s>0?l:flip(l));pg(c,b,s>0?u:flip(u));pg(c,K,oct(s*138,-272,17))});stand(c,a,28,-70);arms(c,a,44,-200,-150);pg(c,a,[-54,-250,54,-250,46,-90,0,-46,-46,-90]);ln(c,[-48,-150,48,-150]);ln(c,[-46,-112,46,-112]);
  if(!g.hat&&!g.hair)[1,-1].forEach(function(s){var p=[20,-350,40,-400,28,-420,66,-440,60,-462,92,-476];limb(c,a,s>0?p:flip(p),5)});pg(c,a,[-74,-360,74,-360,88,-290,56,-236,-56,-236,-88,-290]);c.translate(0,-300);face(c,g,o);hatOn(c,g,-60,a)},
 fly:function(c,g,a,b,o){[1,-1].forEach(function(s){var u=[30,-200,172,-262,206,-196,150,-150,40,-150];pg(c,o==='dark'?D2:W,s>0?u:flip(u));ln(c,s>0?[60,-190,160,-216]:[-60,-190,-160,-216])});stand(c,b,34,-60);arms(c,b,66,-170,-120);pg(c,a,[-70,-210,70,-210,88,-130,44,-46,-44,-46,-88,-130]);[-150,-112].forEach(function(y){ln(c,[-82,y,82,y])});feelers(c,g,-326,b);
  pg(c,a,[-60,-330,60,-330,70,-200,-70,-200]);c.translate(0,-270);[1,-1].forEach(function(s){pg(c,o==='dark'?D2:b,oct(s*62,-12,48))});if(o==='hit')eyes(c,-10,o);else if(g.glass)glasses(c,-8);else{flat(c,K,oct(-50,-8,13));flat(c,K,oct(70,-8,13))}if(o==='hit')pg(c,K,oct(0,42,14));else if(g.must)stache(c,0,44,.72,.05);else ln(c,[-20,44,20,44]);hatOn(c,g,-58,a)},
 cricket:function(c,g,a,b,o){[1,-1].forEach(function(s){var p=[40,-90,118,-190,104,-14,140,-14];limb(c,b,s>0?p:flip(p))});arms(c,b,46,-220,-172);pg(c,a,[-50,-260,50,-260,66,-150,34,-46,-34,-46,-66,-150]);ln(c,[-58,-190,0,-160,58,-190]);ln(c,[-60,-140,0,-110,60,-140]);
  if(!g.hat&&!g.hair)[1,-1].forEach(function(s){var p=[24,-400,60,-470,130,-440];limb(c,b,s>0?p:flip(p),5)});pg(c,a,[-60,-414,60,-414,80,-360,50,-240,-50,-240,-80,-360]);c.translate(0,-352);face(c,g,o);hatOn(c,g,-62,a)},
 spider:function(c,g,a,b,o){[1,-1].forEach(function(s){[[80,-210,134,-318,176,-232],[92,-170,168,-216,200,-120],[84,-126,150,-132,172,-40]].forEach(function(p){limb(c,b,s>0?p:flip(p))})});stand(c,b,40,-66);pg(c,a,[-70,-282,70,-282,112,-220,112,-120,62,-56,-62,-56,-112,-120,-112,-220]);pg(c,b,[0,-118,22,-94,0,-70,-22,-94]);c.translate(0,-206);face(c,g,o,4);hatOn(c,g,-76,a)},
 pillar:function(c,g,a,b,o){for(var i=4;i>=0;i--){var x=i%2?16:-10,y=-34-i*54;[1,-1].forEach(function(s){limb(c,b,[x+s*60,y,x+s*102,y+10,x+s*108,y+18],11)})}for(i=0;i<5;i++){x=i%2?16:-10;y=-66-i*54;pg(c,i%2?b:a,[x-70,y+4,x-56,y-8,x+56,y-8,x+70,y+4,x+66,y+58,x-66,y+58])}feelers(c,g,-398,b);pg(c,a,[-76,-392,76,-392,90,-330,64,-276,-64,-276,-90,-330]);c.translate(0,-336);face(c,g,o);hatOn(c,g,-58,a)},
 leaf:function(c,g,a,b,o){var gr=o==='dark'?D2:L,t=o==='dark'?D2:W;[1,-1].forEach(function(s){limb(c,t,[s*24,-80,s*30,-12,s*54,-12],7)});pg(c,gr,[0,-430,60,-370,46,-350,112,-290,90,-268,134,-190,104,-170,96,-104,0,-56,-96,-104,-104,-170,-134,-190,-90,-268,-112,-290,-46,-350,-60,-370]);ln(c,[0,-214,0,-56]);[-170,-124].forEach(function(y){ln(c,[-62,y-34,0,y,62,y-34])});c.translate(0,-290);face(c,g,o);hatOn(c,g,-116,gr)},
 gary:function(c,g,a,b,o){stand(c,b,46,-70);arms(c,b,112,-236,-170);
  if(!g.hat){limb(c,b,[-34,-396,-48,-456,-84,-470],5);limb(c,b,[34,-396,40,-440,82,-430,74,-398],5)}
  pg(c,a,[-64,-404,64,-404,136,-330,114,-150,0,-48,-114,-150,-136,-330]);pg(c,b,[-124,-232,-84,-200,-42,-236,0,-200,42,-236,84,-200,124,-232,114,-150,0,-48,-114,-150]);
  c.translate(0,-322);if(g.glass&&o!=='hit'&&o!=='dark')glasses(c,-4);else eyes(c,-4,o);if(o!=='dark')flat(c,K,[-74,-46,-34,-26,0,-38,34,-26,74,-46,74,-28,34,-8,0,-20,-34,-8,-74,-28]);
  if(o==='hit')pg(c,K,oct(0,46,15));else{ln(c,[-34,46,34,46]);pg(c,W,[4,46,28,46,24,72,8,72]);if(g.must)stache(c,0,30,.78,-.06)}
  if(g.leafy&&o!=='dark'){pg(c,L,[-120,-66,-60,-50,20,-70,110,-44,70,-20,96,6,20,-8,-30,12,-60,-14,-130,-6,-96,-34]);ln(c,[-104,-34,84,-26]);}
  if(g.mask&&o!=='hit'&&o!=='dark'){pg(c,L,[-92,-58,-80,-88,-48,-88,-36,-58,36,-58,48,-88,80,-88,92,-58,86,28,-86,28]);[-62,62].forEach(function(x){pg(c,W,[x-22,-46,x+22,-46,x+16,-26,x-16,-26]);flat(c,K,[x-12,-44,x+12,-44,x+10,-34,x-10,-34])});ln(c,[-66,4,66,4]);limb(c,W,[92,20,128,62],6)}
  hatOn(c,g,-82,a)},
 coat:function(c,g,a,b,o){var ct=o==='dark'?D2:W;limb(c,a,[-64,-60,-66,-14,-98,-14]);limb(c,a,[-26,-60,-24,-14,4,-14]);limb(c,b,[34,-60,30,-14,2,-14]);limb(c,b,[72,-60,74,-14,106,-14]);
  [1,-1].forEach(function(s){limb(c,ct,s>0?[96,-300,150,-216,136,-150]:[-96,-300,-150,-216,-136,-150],30)});
  feelers(c,g,-470,b);pg(c,a,[-80,-468,80,-468,90,-406,52,-334,-52,-334,-90,-406]);
  pg(c,ct,[-84,-348,84,-348,116,-290,118,-46,-118,-46,-116,-290]);pg(c,ct,[-84,-348,-20,-348,0,-286,-50,-262,-104,-300]);pg(c,ct,[84,-348,20,-348,0,-286,50,-262,104,-300]);ln(c,[0,-286,0,-46]);
  pg(c,o==='dark'?D2:b,[-70,-236,70,-236,78,-196,66,-150,-66,-150,-78,-196]);c.save();c.translate(0,-188);eyes(c,0,o==='hit'?'hit':0);c.restore();flat(c,K,oct(22,-108,9));flat(c,K,oct(22,-74,9));
  c.translate(0,-410);face(c,g,o);hatOn(c,g,-58,a)}};
function guest(c,g,o){var col=PAL[g.col]||M,b=col===W?L:col===M?W:M;if(o==='dark')col=b=D2;c.save();
 if(g.pair){var q=g.pair;c.save();c.translate(-100,0);c.scale(.8,.8);SP[g.sp](c,g,col,b,o);c.restore();var d=PAL[q.col],e=d===W?L:d===M?W:M;if(o==='dark')d=e=D2;c.save();c.translate(112,0);c.scale(.66,.66);SP[q.sp](c,q,d,e,o);c.restore()}
 else SP[g.coat?'coat':g.sp](c,g,col,b,o);c.restore()}

/* ---------- toad: feet at 0,0, about 560 high ---------- */
function toadHead(c,o){ /* o: '' or 'tongue' */
 pg(c,L,[-212,-330,-236,-410,-196,-478,196,-478,236,-410,212,-330,146,-286,-146,-286]);
 [1,-1].forEach(function(s){var p=[60,-468,74,-544,112,-572,164,-568,198,-532,204,-468];pg(c,L,s>0?p:flip(p));
  if(o==='tongue'){ln(c,s>0?[104,-528,164,-506,104,-484]:[-104,-528,-164,-506,-104,-484],K,LW+4)}
  else{pg(c,W,s>0?[84,-516,182,-516,176,-476,150,-458,112,-458,90,-476]:[-84,-516,-182,-516,-176,-476,-150,-458,-112,-458,-90,-476])}});
 [[-196,-436,11],[-172,-416,8],[190,-430,12],[0,-456,9],[24,-444,7]].forEach(function(w){flat(c,K,oct(w[0],w[1],w[2]*.75))});
 if(o==='tongue'){pg(c,K,[-214,-420,60,-392,96,-352,40,-318,-204,-316,-232,-370]);flat(c,M,[-218,-372,20,-366,40,-344,10,-328,-208,-326])}
 else{ln(c,[-14,-414,-10,-404]);ln(c,[14,-414,10,-404]);ln(c,[-196,-352,-180,-364,180,-364,196,-352],K,LW+3)}}
function toadPupils(c,dx,dy){[-133,133].forEach(function(x){flat(c,K,[x-24+dx,-512+dy,x+24+dx,-512+dy,x+20+dx,-486+dy,x-20+dx,-486+dy])})}
function toad(c,o){
 [1,-1].forEach(function(s){var p=[30,-44,150,-44,216,-20,206,0,178,-12,160,2,132,-12,112,2,40,0];pg(c,L,s>0?p:flip(p))});
 pg(c,D,[-152,-330,152,-330,204,-232,178,-34,-178,-34,-204,-232]);flat(c,W,[-64,-300,64,-300,0,-160]);ln(c,[-70,-300,0,-150,70,-300]);
 pg(c,M,[0,-262,-58,-290,-58,-230]);pg(c,M,[0,-262,58,-290,58,-230]);pg(c,M,oct(0,-261,13));
 pg(c,D,[-204,-236,-226,-180,-196,-128,70,-104,84,-146,-110,-170]);pg(c,D,[204,-236,226,-180,196,-128,-70,-104,-84,-146,110,-170]);
 pg(c,L,[-84,-148,-124,-140,-128,-114,-70,-102]);pg(c,L,[84,-148,124,-138,128,-110,70,-102]);
 pg(c,W,[52,-90,142,-94,142,-54,52,-50]);text(c,'STAFF',97,-82,18,K,.5);toadHead(c,o)}

/* ---------- baking: draw once, add the paper edge, keep the picture ---------- */
function bake(w,h,ox,oy,s,fn,edge,edgeCol){var a=cvs(w*s,h*s),c=a.getContext('2d');c.scale(s,s);c.translate(ox,oy);fn(c);var out={c:a,ox:ox*s,oy:oy*s,w:a.width,h:a.height};
 if(edge){var t=cvs(a.width,a.height),x=t.getContext('2d');for(var i=0;i<16;i++)x.drawImage(a,Math.cos(i*Math.PI/8)*edge,Math.sin(i*Math.PI/8)*edge);x.globalCompositeOperation='source-in';x.fillStyle=edgeCol||W;x.fillRect(0,0,t.width,t.height);x.globalCompositeOperation='source-over';x.drawImage(a,0,0);out.c=t}
 return out}
function put(c,p,x,y,o){o=o||{};c.save();c.translate(x,y);if(o.r)c.rotate(o.r);if(o.sx||o.sy||o.s)c.scale(o.sx||o.s||1,o.sy||o.s||1);if(o.a!==undefined)c.globalAlpha=o.a;c.drawImage(p.c,-p.ox,-p.oy);c.restore()}
function bakeGuest(g,o,s){return bake(560,660,280,620,s||1,function(c){guest(c,g,o)},o==='dark'?4:7,o==='dark'?'#7d6fa3':W)}

/* rule cards */
var EX={hat:[{sp:'beetle',col:'M',hat:'top'},{sp:'beetle',col:'M'}],nohat:[{sp:'beetle',col:'M'},{sp:'beetle',col:'M',hat:'top'}],legs:[{sp:'ant',col:'L'},{sp:'spider',col:'L'}],solo:[{sp:'fly',col:'M'},{sp:'fly',col:'M',pair:{sp:'beetle',col:'L'}}],gary:[{sp:'cricket',col:'L'},{sp:'gary',gary:1,col:'M'}],must:[{sp:'moth',col:'L'},{sp:'moth',col:'L',must:true}]};
var NAME={hat:'HATS ONLY',nohat:'NO HATS',legs:'SIX LEGS',solo:'JUST ONE',gary:'NOT GARY',must:'NO MUSTACHE'},SHORT={hat:'HAT',nohat:'NO HAT',legs:'6 LEGS',solo:'ONE',gary:'GARY',must:'STACHE'};
function icon(c,r){c.save();
 if(r==='hat'||r==='nohat'){c.translate(0,48);c.scale(.95,.95);HAT.top(c,M)}
 if(r==='legs'){[1,-1].forEach(function(s){[[20,-30,58,-52,82,-34],[30,0,86,2],[20,30,58,46,78,72]].forEach(function(p){ln(c,s>0?p:flip(p),K,15)})});pg(c,M,[-24,-46,24,-46,40,0,20,50,-20,50,-40,0])}
 if(r==='solo'){c.scale(.36,.36);c.translate(-70,170);SP.fly(c,{sp:'fly'},M,L,0);c.restore();c.save();text(c,'1',52,2,54,K,.5)}
 if(r==='gary'){c.scale(.42,.42);c.translate(0,250);SP.gary(c,{sp:'gary',hat:1},M,W,0);}
 if(r==='must'){c.save();c.scale(1,1);stache(c,0,4,.86);c.restore()}
 c.restore()}
function card(c,r){pg(c,W,[-82,-92,80,-88,84,92,-80,88]);var bad=r==='nohat'||r==='gary'||r==='must';flat(c,bad?M:L,[-77,44,79,46,79,87,-76,83]);
 c.save();if(r==='gary'){c.beginPath();c.rect(-76,-84,152,126);c.clip()}c.translate(0,-22);c.scale(.8,.8);if(r==='gary')GARYHAT(c);else icon(c,r);c.restore();text(c,SHORT[r],0,53,23,K,.5);
 if(bad){cross(c,54,-60,15)}else tick(c,54,-60,14)}
function GARYHAT(c){c.scale(.55,.55);c.translate(0,300);SP.gary(c,{sp:'gary'},M,W,0)}

/* street and club */
function dots(c,x,y,w,h,col,step,fn){c.fillStyle=col;for(var j=0,r=0;j<h;j+=step,r++)for(var i=(r%2)*step/2;i<w;i+=step){var s=fn(i/w,j/h)*step*.62;if(s>.8)c.fillRect(x+i-s/2,y+j-s/2,s,s)}}
function street(dawn){return bake(1920,1080,0,0,1,function(c){c.fillStyle=dawn?M:K;c.fillRect(0,0,1920,1080);if(dawn)flat(c,L,[250,470,330,390,470,390,550,470,550,600,250,600]);
 /* houses */
 flat(c,'#17131f',[0,430,150,430,150,330,330,330,330,470,470,470,470,380,640,380,640,520,980,520,980,400,1180,400,1180,470,1400,470,1400,880,0,880]);
 [[40,480],[90,480],[200,380],[260,380],[520,430],[1040,450],[1100,450],[1220,520]].forEach(function(p,i){flat(c,i%3?'#2a2338':'#5a1a40',[p[0],p[1],p[0]+30,p[1],p[0]+30,p[1]+44,p[0],p[1]+44])});
 dots(c,0,560,1400,320,'#2a2338',16,function(x,y){return y*.9});
 /* light */
 flat(c,'#2c4210',[700,330,820,330,1010,880,510,880]);c.save();path(c,[700,330,820,330,1010,880,510,880]);c.clip();dots(c,500,330,520,560,'#466a14',16,function(x,y){return(1-y)*1.05});c.restore();
 /* pavement */
 c.fillStyle='#17131f';c.fillRect(0,880,1920,200);c.fillStyle=L;c.fillRect(0,876,1920,8);
 c.fillStyle=K;[210,560,960,1330,1700].forEach(function(x){c.fillRect(x,884,LW,46)});c.fillRect(0,930,1920,150);
 /* lamp post */
 pg(c,W,[528,880,528,840,552,820,552,312,528,286,742,286,742,312,578,312,578,820,602,840,602,880]);pg(c,M,[690,346,722,280,798,280,830,346]);pg(c,W,[712,346,808,346,790,372,730,372])})}
var CX=1410,CY=330;
function clubIn(){return bake(520,560,0,0,1,function(c){c.fillStyle='#3d0a2b';c.fillRect(0,0,520,560);dots(c,0,0,520,300,'#5e1042',18,function(x,y){return 1-y});
 for(var i=0;i<9;i++)flat(c,i%2?L:K,[i*70-60,560,i*62-20,470,i*62+42,470,i*70+10,560]);ln(c,[0,470,520,470]);
 [[400,250],[400,360]].forEach(function(p){pg(c,D,[p[0],p[1],p[0]+116,p[1],p[0]+116,p[1]+110,p[0],p[1]+110]);pg(c,W,oct(p[0]+58,p[1]+55,40));pg(c,M,oct(p[0]+58,p[1]+55,17))})})}
function ball(broken){return bake(180,200,90,30,1,function(c){pg(c,W,oct(0,80,72));c.save();path(c,oct(0,80,67));c.clip();[[-60,20],[-20,20],[20,60],[-60,60],[-20,100],[40,100],[-50,120],[20,20]].forEach(function(p,i){flat(c,i%2?M:L,[p[0],p[1],p[0]+32,p[1],p[0]+32,p[1]+32,p[0],p[1]+32])});[-30,10,48].forEach(function(v){ln(c,[-80,80+v-8,80,80+v-8],K,6);ln(c,[v-8,0,v-8,170],K,6)});c.restore();pg(c,null,oct(0,80,72));if(broken){ln(c,[-20,10,10,50,-16,84,24,140],K,14)}},0)}
function pip(c,kind,on,x,y){c.save();c.translate(x,y);if(kind==='club'){pg(c,on?D:W,oct(0,0,27));if(on)cross(c,0,0,14);else{ln(c,[-26,-6,26,-6],K,5);ln(c,[-26,10,26,10],K,5);ln(c,[-7,-26,-7,26],K,5);ln(c,[9,-26,9,26],K,5)}}
 else{pg(c,on?D:W,oct(0,0,27));if(on)cross(c,0,0,14);else{flat(c,K,oct(-9,-6,5));flat(c,K,oct(9,-6,5));ln(c,[-13,10,13,10],K,6)}}c.restore()}
/* what the crowd throws. It stays on him */
function splat(c,k){if(k===0){pg(c,M,[-58,-10,-30,-20,-34,-52,-4,-34,24,-58,26,-24,60,-18,36,4,52,36,18,28,4,60,-16,30,-46,40,-38,10]);flat(c,W,[-14,-14,6,-18,2,0])}
 else{pg(c,W,[-86,24,-92,-8,-70,-30,-20,-34,40,-16,92,-12,98,14,84,26]);pg(c,M,[-24,-34,40,-16,60,16,-10,16]);}}
