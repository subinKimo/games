/* I SAID BOO. The whole game rule lives here, without any drawing, so that the solver plays exactly the same game.
   One press = one turn: first the ghost acts, then she walks one room.
   Rooms are numbered from 0, left to right, top floor first. */
var RULES=(function(){
var DIRS={L:[-1,0],R:[1,0],U:[0,-1],D:[0,1]};
/* build a level once: passages, her route, homes of the things */
function build(L){var n=L.w*L.h,B={L:L,w:L.w,h:L.h,n:n,right:[],down:[],doorId:{},doors:0,items:L.items,route:L.route,lit0:0,goal:L.want};
 for(var y=0;y<L.h;y++)for(var x=0;x<L.w;x++){var c=y*L.w+x;
  B.right[c]=x<L.w-1?L.walls[y].charAt(x):'|';            /* '.' open, '|' wall, 'D' door */
  B.down[c]=y<L.h-1&&L.ladders[y].charAt(x)==='#'?'#':'-';
  if(B.right[c]==='D'){B.doorId[c]=B.doors++}
  if(L.lit&&L.lit.indexOf(c)>=0)B.lit0|=1<<c}
 return B}
function pass(B,c,k){var x=c%B.w,y=(c/B.w)|0;
 if(k==='L')return x?{to:c-1,e:B.right[c-1],d:c-1}:null;
 if(k==='R')return x<B.w-1?{to:c+1,e:B.right[c],d:c}:null;
 if(k==='U')return y?{to:c-B.w,e:B.down[c-B.w]}:null;
 return y<B.h-1?{to:c+B.w,e:B.down[c]}:null}
/* state: g ghost room, held item (-1), slot[item] = room or -1 when held, hi route index, hp her room, dr open doors, done wanted mask, nl night lights, face = way she looks */
function start(B){var s={g:B.L.ghost,held:-1,at:B.items.map(function(i){return i[1]}),hi:B.L.first||0,hp:0,dr:B.L.open||0,done:0,nl:0,win:false,face:1};s.hp=B.route[s.hi];return s}
function copy(s){return{g:s.g,held:s.held,at:s.at.slice(),hi:s.hi,hp:s.hp,dr:s.dr,done:s.done,nl:s.nl,win:s.win,face:s.face}}
function key(s){return s.g+'.'+s.held+'.'+s.at.join(',')+'.'+s.hi+'.'+s.hp+'.'+s.dr+'.'+s.done+'.'+s.nl}
function inRoom(s,c){for(var i=0;i<s.at.length;i++)if(s.at[i]===c)return i;return-1}
function isLit(B,s,c){if((B.lit0|s.nl)>>c&1)return true;for(var i=0;i<s.at.length;i++)if(B.items[i][0]==='lamp'&&(s.at[i]===c||(s.held===i&&s.g===c)))return true;return false}
function openFor(B,s,p){return p.e==='.'||p.e==='#'||(p.e==='D'&&(s.dr>>B.doorId[p.d]&1)===1)}
/* the way she walks to a room: doors do not stop her, walls do */
function herStep(B,from,goal){if(from===goal)return from;var prev={},q=[from];prev[from]=-1;
 for(var i=0;i<q.length;i++){var c=q[i];if(c===goal){while(prev[c]!==from)c=prev[c];return c}
  for(var k in DIRS){var p=pass(B,c,k);if(p&&p.e!=='|'&&p.e!=='-'&&prev[p.to]===undefined){prev[p.to]=c;q.push(p.to)}}}
 return from}
function dist(B,a,b){var n=0;while(a!==b&&n<40){var c=herStep(B,a,b);if(c===a)return 99;a=c;n++}return n}
function music(B,s){for(var i=0;i<s.at.length;i++)if(B.items[i][0]==='radio'&&s.held!==i&&s.at[i]!==B.items[i][1])return s.at[i];return-1} /* on its own stool the radio is switched off */
/* her next room, and the route place it belongs to */
function next(B,s){var m=music(B,s),r=B.route,i;if(m>=0)return{to:herStep(B,s.hp,m),hi:s.hi,music:true};
 var hi=s.hi;if(r[hi]!==s.hp){hi=r.indexOf(s.hp);
  if(hi<0){var best=99,b=0;for(i=0;i<r.length;i++){var d=dist(B,s.hp,r[i]);if(d<best){best=d;b=i}}return{to:herStep(B,s.hp,r[b]),hi:b}}}
 hi=(hi+1)%r.length;return{to:r[hi],hi:hi}}
/* she and a thing in the air are in one room */
function meet(B,s,ev){if(s.held<0||s.g!==s.hp)return false;
 var it=B.items[s.held],lit=isLit(B,s,s.g),w=B.goal.indexOf(it[0]),wanted=w>=0&&!(s.done>>w&1),love=B.L.love;
 if(wanted&&lit===!!love){s.done|=1<<w;ev.push({t:love?'love':'boo',room:s.g,item:s.held});
  if(s.done===(1<<B.goal.length)-1)s.win=true;else{s.nl|=1<<s.g;ev.push({t:'nightlight',room:s.g})}return true}
 if(!lit&&!love){ev.push({t:'shrug',room:s.g,item:s.held});return false}
 var i=s.held;if(inRoom(s,it[1])>=0){ev.push({t:'keep',room:s.g,item:i});return false}
 s.at[i]=it[1];s.held=-1;ev.push({t:lit?'service':'spook',room:s.g,item:i,home:it[1]});return true}
/* one turn. returns {s: new state, ev: what happened, in order} */
function turn(B,s0,a){var s=copy(s0),ev=[],p,i;if(s.win)return{s:s,ev:ev};
 if(a==='O'){i=inRoom(s,s.g);
  if(s.held>=0){var h=s.held;s.at[h]=s.g;s.held=i;if(i>=0)s.at[i]=-1;ev.push({t:i>=0?'swap':'put',item:h,got:i})}
  else if(i>=0){s.held=i;s.at[i]=-1;ev.push({t:'pick',item:i})}
  else ev.push({t:'wait'})}
 else{p=pass(B,s.g,a);if(!p)ev.push({t:'edge',k:a});
  else if(s.held>=0&&!openFor(B,s,p))ev.push({t:'bonk',k:a});
  else{ev.push({t:'move',from:s.g,to:p.to,k:a});s.g=p.to}}
 if(!meet(B,s,ev)){
  var n=next(B,s),c=s.hp;s.hi=n.hi;
  if(n.to!==c){var d=n.to===c+1?c:n.to===c-1?n.to:-1;if(d>=0){s.face=n.to>c?1:-1;if(B.right[d]==='D'){s.dr^=1<<B.doorId[d];ev.push({t:'door',d:d,open:!!(s.dr>>B.doorId[d]&1)})}}
   s.hp=n.to;ev.push({t:'walk',from:c,to:n.to,music:n.music})}
  else ev.push({t:'dance'});
  meet(B,s,ev)}
 return{s:s,ev:ev}}
/* shortest way to win from here. The solver script runs it in one go; HINT in the game runs it in small slices so the picture never stops. */
function search(B,s){var seen={},q=[s],par=[-1],by=[''],k=['L','R','U','D','O'],i=0;seen[key(s)]=1;
 return{run:function(n){for(;n>0&&i<q.length;n--,i++)for(var j=0;j<5;j++){var r=turn(B,q[i],k[j]).s,h;
   if(r.win){var out=k[j],p=i;while(par[p]>=0){out=by[p]+out;p=par[p]}return{path:out,states:q.length}}
   h=key(r);if(!seen[h]){seen[h]=1;q.push(r);par.push(i);by.push(k[j])}}
  return i<q.length?null:{path:null,states:q.length}}}}
function solve(B,s,max){return search(B,s).run(max||400000)||{path:null,states:max||400000}}
return{build:build,start:start,turn:turn,solve:solve,search:search,isLit:isLit,next:next,pass:pass,openFor:openFor,inRoom:inRoom,key:key,copy:copy,music:music}})();
if(typeof module!=='undefined')module.exports=RULES;
