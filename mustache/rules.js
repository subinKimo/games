/* The real rules of the game, with no drawing in them. The game and the test players both use this file. */
(function(root){
/* every number that sets the difficulty is here */
var TUNE={
 lives:3,            /* mistakes allowed on each side: club wrecked / queue gone */
 walk:.34,           /* seconds a guest needs to step into the light */
 valid:.5,           /* share of guests who may come in */
 fresh:.5,           /* share of refused guests who break the newest rule */
 garyEvery:[3,5],    /* Gary is back after this many guests */
 easeFrom:2,easeStep:.1,easeMax:.4, /* after losing this often in a row, more time */
 /* one night = hours. add: new rule, drop: rule that goes away, n: guests, t: seconds for the first and last guest of the hour */
 nights:[
  [{add:['hat'],n:9,t:[4.2,3.2]},{add:['legs'],n:10,t:[3.6,2.7]},{add:['gary'],n:12,t:[3.2,2.3]}],
  [{add:['legs'],n:8,t:[2.6,2.1]},{add:['solo'],n:10,t:[2.6,1.9]},{add:['gary'],n:11,t:[2.4,1.75]},{add:['nohat'],n:12,t:[2.5,1.65]}],
  [{add:['hat','legs'],n:8,t:[2.1,1.7]},{add:['solo'],n:10,t:[2,1.6]},{add:['gary'],n:11,t:[1.9,1.5]},{add:['must'],n:12,t:[1.95,1.4]},{add:['nohat'],drop:['hat'],n:14,t:[2,1.25]}]
 ]};
var OKSP=['beetle','ant','moth','fly','cricket'],HATS=['top','cone','cap','beanie','bowler'],HAIR=['mohawk','quiff',null,null],COL=['L','M','W'];
var rand=Math.random;
function pick(a){return a[Math.floor(rand()*a.length)]}
function legs(g){return g.sp==='spider'?8:g.sp==='pillar'?10:g.sp==='leaf'?2:6}
var CHECK={hat:function(g){return !!g.hat},nohat:function(g){return !g.hat},legs:function(g){return legs(g)===6},solo:function(g){return !g.pair&&!g.coat},gary:function(g){return !g.gary},must:function(g){return !g.must}};
/* the first broken rule, or null when the guest may come in */
function why(rules,g){for(var i=rules.length-1;i>=0;i--)if(!CHECK[rules[i]](g))return rules[i];return null}
function has(r,x){return r.indexOf(x)>=0}
function plain(rules,night){
 var g={sp:pick(OKSP),col:pick(COL),hat:null,hair:null,must:false,glass:rand()<.18};
 if(has(rules,'hat')||(!has(rules,'nohat')&&rand()<.4))g.hat=pick(HATS);else g.hair=pick(HAIR);
 if(!has(rules,'must')&&night>0&&rand()<.14)g.must=true;
 return g}
function broken(rules,night,r){
 var g=plain(rules,night);
 if(r==='hat'){g.hat=null;g.hair=pick(HAIR)}
 if(r==='nohat'){g.hat=pick(HATS);g.hair=null}
 if(r==='legs'){g.sp=pick(['spider','spider','pillar','leaf']);g.hair=null}
 if(r==='solo'){if(rand()<.5)g.pair={sp:pick(OKSP),col:pick(COL),hat:g.hat?pick(HATS):null};else{g.coat=true;g.sp='ant'}}
 if(r==='must')g.must=true;
 return g}
function gary(rules,k){ /* same Gary, new disguise. He keeps the other rules, so only his face gives him away */
 var g={sp:'gary',gary:k+1,col:'M',hat:has(rules,'hat')||(!has(rules,'nohat')&&k%2)?pick(HATS):null,must:false,glass:false};
 var d=k%6;if(d===1||d===3)g.glass=true;if((d===2||d===3)&&!has(rules,'must'))g.must=true;if(d===2&&!g.must)g.glass=true;if(d===4)g.leafy=true;if(d===5)g.mask=true;return g}
function Night(n,losses){this.n=n;this.losses=losses||0;this.hour=-1;this.rules=[];this.club=0;this.boo=0;this.ins=0;this.outs=0;this.streak=0;this.best=0;this.run=[];this.garyN=0;this.total=0;this.over=null;this.queue=[];this.openHour()}
Night.prototype.openHour=function(){
 this.hour++;var h=TUNE.nights[this.n][this.hour];this.i=0;this.fresh=h.add;
 this.rules=this.rules.filter(function(r){return !has(h.drop||[],r)}).concat(h.add);
 this.toGary=has(h.add,'gary')?1:2+Math.floor(rand()*2);this.queue=[];this.fill()};
Night.prototype.fill=function(){var h=TUNE.nights[this.n][this.hour];while(this.queue.length<6&&this.i+this.queue.length<h.n)this.queue.push(this.make())};
Night.prototype.make=function(){
 if(has(this.rules,'gary')&&this.toGary--<=0){var a=TUNE.garyEvery;this.toGary=a[0]+Math.floor(rand()*(a[1]-a[0]+1))-1;this.run=[];return gary(this.rules,this.garyN++)}
 var ok=rand()<TUNE.valid,r=this.run;if(r.length>=3&&r.every(function(x){return x===r[0]}))ok=!r[0];
 this.run=r.concat(ok).slice(-3);if(ok)return plain(this.rules,this.n);
 var can=this.rules.filter(function(x){return x!=='gary'}),f=this.fresh.filter(function(x){return x!=='gary'});
 return broken(this.rules,this.n,f.length&&rand()<TUNE.fresh?pick(f):pick(can))};
Night.prototype.limit=function(){var h=TUNE.nights[this.n][this.hour],k=h.n>1?this.i/(h.n-1):1;
 return (h.t[0]+(h.t[1]-h.t[0])*k)*(1+Math.min(TUNE.easeMax,Math.max(0,this.losses-TUNE.easeFrom+1)*TUNE.easeStep))};
/* go: 'in', 'out' or 'late'. Tells what happened */
Night.prototype.answer=function(go){
 var g=this.queue.shift(),w=why(this.rules,g),ok=go==='in'?!w:go==='out'?!!w:false,res={guest:g,go:go,ok:ok,why:w};
 this.i++;this.total++;if(go==='in')this.ins++;if(go==='out')this.outs++;
 if(ok){this.streak++;this.best=Math.max(this.best,this.streak)}else{this.streak=0;if(go==='in')this.club++;else this.boo++}
 if(this.club>=TUNE.lives)this.over='club';else if(this.boo>=TUNE.lives)this.over='queue';
 else if(this.i>=TUNE.nights[this.n][this.hour].n){if(this.hour+1>=TUNE.nights[this.n].length)this.over='won';else res.hourDone=true}
 if(!this.over&&!res.hourDone)this.fill();return res};
var R={TUNE:TUNE,Night:Night,why:why,legs:legs,seed:function(f){rand=f}};
if(typeof module!=='undefined')module.exports=R;else root.RULES=R;
})(this);
