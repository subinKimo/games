/* every sound is made here, by code. The lift music goes flat when the lift does. */
(function(root){
'use strict';
var ac=null,out,mus,noise,next=0,stepN=0,on=false,bend=0;
function start(){if(!ac){var A=window.AudioContext||window.webkitAudioContext;if(!A)return;try{ac=new A()}catch(e){return}out=ac.createGain();out.gain.value=.9;out.connect(ac.destination);mus=ac.createGain();mus.gain.value=.55;mus.connect(out);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);var d=noise.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume()}
function tone(f,to,len,v,type,at,dest){if(!ac||ac.state!=='running')return;var t=ac.currentTime+(at||0),o=ac.createOscillator(),a=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+len);a.gain.setValueAtTime(.0008,t);a.gain.linearRampToValueAtTime(v,t+.008);a.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(a);a.connect(dest||out);o.start(t);o.stop(t+len+.02)}
function hiss(f,len,v,at,q){if(!ac||ac.state!=='running')return;var t=ac.currentTime+(at||0),s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q||1;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(b);b.connect(a);a.connect(out);s.start(t,Math.random()*.4,Math.min(len,.5));}
var N=function(n){return 440*Math.pow(2,(n-69)/12)};
/* 4 bars, eighth notes */
var BASS=[48,0,0,55,48,0,55,0, 45,0,0,52,45,0,52,0, 50,0,0,57,50,0,57,0, 43,0,0,50,43,0,50,47];
var CH=[[64,67,71],[60,64,67],[65,69,72],[65,69,71]],COMP=[0,0,1,0,0,1,0,1];
var MEL=[76,0,0,74,0,71,0,0, 72,0,76,0,0,69,0,0, 77,0,0,76,0,74,72,0, 71,0,74,0,0,67,0,0, 76,0,79,0,0,83,0,81, 0,79,0,76,0,0,72,0, 74,0,0,77,0,81,0,0, 79,0,77,0,74,0,71,0];
function music(tilt){if(!on||!ac||ac.state!=='running')return;bend+=(tilt-bend)*.2;var now=ac.currentTime;if(next<now-.3)next=now+.05;while(next<now+.12){var at=next-now,i=stepN%32,m=1-bend*.22,v=i%8===0?.13:.1;
  if(BASS[i])tone(N(BASS[i])*m,N(BASS[i])*m*.995,.28,v,'triangle',at,mus);
  if(COMP[i%8])CH[i>>3].forEach(function(n){tone(N(n)*m,N(n)*m,.13,.028,'square',at,mus)});
  var q=MEL[stepN%64];if(q)tone(N(q)*m,N(q)*m*(1-bend*.03),.34,.075,'sine',at,mus);
  if(i%2)hiss(7500,.03,.018,at);stepN++;next+=.235*(1+bend*.55)}}
var W=function(m){return Math.max(.35,Math.min(1.6,Math.sqrt(m||1)*.75))};
root.SND={start:start,music:music,play:function(){on=true;stepN=0;next=0},quiet:function(){on=false},sleep:function(){if(ac&&ac.state==='running')ac.suspend()},wake:function(){if(ac&&ac.state==='suspended')ac.resume()},
 ding:function(){tone(1568,1560,.9,.13,'sine');tone(3136,3120,.5,.035,'sine')},
 thud:function(m){var k=W(m);tone(170/k,55/k,.16+.1*k,.26*k,'sine');hiss(300/k,.1,.22*k);if(m>3){hiss(120,.35,.35);tone(700,420,.3,.03,'sawtooth',.06)}},
 hop:function(m){var k=W(m);tone(330/k,560/k,.14,.09,'triangle')},
 bump:function(v){tone(210,120,.07,Math.min(.12,v/2200),'triangle');hiss(800,.05,Math.min(.12,v/2500))},
 step:function(m){hiss(1500/W(m),.03,.035,0,3)},
 shut:function(){hiss(2400,.12,.16);tone(120,60,.2,.24,'triangle',.24);hiss(420,.16,.3,.24);tone(880,870,.12,.04,'square',.26)},
 go:function(){tone(60,95,.8,.12,'sawtooth')},
 kick:function(v){var k=Math.min(1,.4+v*4);tone(95,48,.2,.3*k,'square');hiss(900,.09,.24*k,0,4);tone(1300,900,.16,.03*k,'sawtooth',.05)},
 creak:function(k){tone(240+k*160,190+k*190,.22,.035+.03*k,'sawtooth')},
 munch:function(){hiss(1100,.05,.12);hiss(900,.05,.1,.12);hiss(1200,.05,.08,.24)},
 snore:function(){tone(90,70,.5,.03,'sawtooth')},
 spill:function(){tone(1500,220,1.15,.12,'sine');tone(1520,230,1.15,.05,'triangle');hiss(1500,.3,.25)},
 plop:function(m){var k=W(m);tone(420/k,150/k,.12,.14,'triangle')},
 oops:function(){tone(600,180,.5,.12,'sine');tone(180,90,.2,.1,'square',.5)},
 flump:function(m){var k=W(m);tone(140/k,50/k,.18,.24*k,'sine');hiss(260,.2,.2*k)},
 squeak:function(){tone(900,1300,.08,.07,'square');tone(1250,800,.1,.06,'square',.09)},
 splash:function(m){var k=W(m);hiss(900/k,.35*k,.28*k);hiss(2600,.25*k,.14*k,.05);tone(260/k,90/k,.2,.14*k,'sine')},
 tick:function(){tone(660,700,.05,.07,'square')},ok:function(){tone(520,780,.09,.09,'square');tone(780,790,.08,.05,'square',.07)},
 whistle:function(){tone(2100,2300,.07,.03,'square')},
 win:function(){[72,76,79,84].forEach(function(n,i){tone(N(n),N(n),.3,.1,'triangle',i*.12)})}};
})(window);
