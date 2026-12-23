import {config} from './config.js';
import {world,defaults,scenes} from './world.js';
import {createEnvelope} from './envelope.js';
import {createAudio} from './audio.js';
import {setupPanel} from './explore.js';
import {createGames} from './games.js';

const $=id=>document.getElementById(id);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const heading=document.querySelector('h1'), buttons=[...document.querySelectorAll('.find')];
const envelope=$('envelope'), story=$('story'), letter=$('letter'), touch=$('touch');
const drawEnvelope=createEnvelope(envelope.querySelector('canvas'),config);
const audio=createAudio(config.audio,$('audio'));
const sceneLife=new AbortController();
const time=config.time, found=new Set();
let delivering=false;
let scene,ready=false,failed=false,opened=false,skipped=false,intro=true,immersive=false;
let t=-1, last=performance.now(),lastPaint=0,sync=false,age=0;
let chosen=-1, rewardAge=-1, rewarded=false,down=null,prior=null,hits=[];
let exploring=0, restorePanel=false, guided=-1, guideDelay=0;
const progressKey='neelam.christmas2026.surprises.v1';
const ids=['tea','cloud','ribbon'];
try{
  const saved=JSON.parse(localStorage.getItem(progressKey));
  if(Array.isArray(saved?.found)){
    ids.forEach((id,i)=>{if(saved.found.includes(id))found.add(i)});
    rewarded=found.size===3&&saved.rewardShown===true;
  }
}catch{ /* Continue with this visit's discoveries. */ }
function saveProgress(){
  try{
    if(!found.size)localStorage.removeItem(progressKey);
    else localStorage.setItem(progressKey,JSON.stringify({
      found:[...found].map(i=>ids[i]),rewardShown:rewarded
    }));
  }catch{ /* Storage can be disabled. */ }
}
let decoration={ball:'#9e182b',ribbon:'#ffbb32',star:'#ffcb45',twinkle:1};
let noticeAt=-10, refreshed=true;
const paragraph=text=>{const p=document.createElement('p');p.textContent=text;return p};
heading.textContent=config.headline[0]+' ';
const name=document.createElement('span');
name.textContent=config.headline[1];
heading.append(name);
document.querySelector('.year span').textContent='Christmas '+config.year;
$('subtitle').append(config.subtitle[0],document.createElement('br'),config.subtitle[1]);
$('from').textContent='From '+config.sender;
if(matchMedia('(pointer:coarse)').matches)$('action').textContent='Tap';
const article=document.querySelector('article');
article.append(...config.letter.map(paragraph));article.firstChild.id='dear';
drawEnvelope(-1);
$('loading').hidden=true;
function progress(){
  buttons.forEach((b,i)=>b.classList.toggle('found',found.has(i)));
  $('ask').hidden=found.size===3||exploring<27;
  $('progress').textContent='★'.repeat(found.size)+'☆'.repeat(3-found.size);
  $('progress').setAttribute('aria-label',found.size+' of 3 surprises found');
}
progress();
function restart(){
  found.clear();rewarded=false;rewardAge=-1;exploring=0;
  highlight(-1);progress();saveProgress();
}
function highlight(index){
  if(guided>=0)buttons[guided].classList.remove('guided');
  guided=index;
  if(index<0)return;
  const returning=world.view!=='tree'||world.mode!=='TREE';
  world.view='tree';world.mode='TREE';
  $('message').hidden=$('reset').hidden=true;
  scene?.faceFront();
  guideDelay=motion.matches||failed?0:returning?2.6:1;
}

function notify(title,body=''){
  $('message').firstElementChild.textContent=title;
  $('message').lastElementChild.textContent=body;
  $('message').hidden=false;
  noticeAt=t;
}

function view(key,announce=true){
  highlight(-1);
  world.view=key;
  scene?.memories.close();
  if(announce)notify(...scenes[key]);
  else $('message').hidden=true;
  if(key==='tree')scene?.reset();
}
function gather(){
  view('tree',false);
  world.mode='TREE';
}
function scatter(){
  view('tree',false);
  world.mode='SCATTER';
}
function busy(){
  return !!(intro||prior||delivering||down||!$('explorer').hidden||document.querySelector('dialog[open]')||!$('town').hidden);
}
function openLetter(){
  panel.close();
  letter.showModal();
  letter.querySelector('.read').scrollTop=0;
}
function showStory(index){
  highlight(-1);
  storyPressed=false;
  chosen=index;age=0;
  const [title,...words]=index<0?config.reward:config.surprises[index];
  story.classList.toggle('celebrating',index<0&&!rewarded);
  if(index>=0){
    if(!found.has(index)){found.add(index);progress();saveProgress()}
    if(failed)$('story-art').style.backgroundImage='url("./assets/images/'+['tea','cloud','bow'][index]+'-still.png")';
  }else if(!rewarded){
    rewarded=true;rewardAge=0;saveProgress();
  }
  $('message').hidden=true;
  story.classList.toggle('reward',index<0);
  $('story-title').textContent=title;
  $('words').replaceChildren(...words.map(paragraph));
  story.showModal();story.scrollTop=0;
  if(story.classList.contains('celebrating')){
    const stars=$('prize').getBoundingClientRect();
    spark(stars.x+stars.width/2,stars.y+stars.height/2,44,true);
  }
}
// A touch can send its follow-up click to the dialog just opened on pointerup.
let storyPressed=false;
story.onpointerdown=()=>{storyPressed=true};
story.addEventListener('click',e=>{
  if(e.detail&&!storyPressed)e.stopImmediatePropagation();
  storyPressed=false;
},true);
story.onclose=()=>{
  chosen=-1;
  if(found.size===3&&!rewarded)showStory(-1);
};
for(const modal of [story,letter]){
  modal.querySelectorAll('button').forEach(b=>b.onclick=()=>modal.close());
  modal.onclick=e=>{if(e.target===modal)modal.close()};
}
function spark(x,y,count=12,inward=false){
  if(motion.matches)return;
  for(let i=0;i<count;i++){
    const s=document.createElement('i'),a=i*6.283/count,r=(.3+Math.random())*(count>20?170:50);
    s.textContent='✦';s.style.left=x+'px';s.style.top=y+'px';
    $('sparks').append(s);
    const run=s.animate([{opacity:1,transform:'scale(.1)'},{opacity:1,offset:.28},{opacity:0,transform:`translate(${Math.cos(a)*r}px,${Math.sin(a)*r}px) scale(.7) rotate(135deg)`}],
      {duration:600+Math.random()*650,direction:inward?'reverse':'normal'});
    run.onfinish=()=>s.remove();
  }
}

function begin(replay=false){
  panel.close();gather();$('reset').hidden=true;
  if(!replay)audio.start();
  opened=true;intro=true;t=0;last=performance.now();
  sync=!replay&&!!audio.element;skipped=motion.matches;
  rewardAge=-1;immersive=false;envelope.hidden=false;envelope.disabled=true;
  $('message').hidden=true;
  $('help').classList.remove('glow');
  $('hint').classList.remove('shown');
  $('skip').hidden=false;
  drawEnvelope(0);
  refreshed=true;
}
function skip(){
  if(delivering)scene.finishDelivery();else skipped=true;
}
function deliver(){
  panel.close();gather();
  if(motion.matches){openLetter();return}
  delivering=true;
  $('skip').textContent='Skip flight';
  $('skip').hidden=false;
  scene.deliver(()=>{
    delivering=false;
    $('skip').hidden=true;
    $('skip').textContent='Skip intro';
    openLetter();
  });
}
envelope.onclick=()=>begin();
$('skip').onclick=skip;
$('note').onclick=openLetter;
$('replay').onclick=()=>begin(true);
$('reset').onclick=()=>{scene?.reset();$('reset').hidden=true};
$('gather').onclick=gather;
function leaveImmersive(){
  immersive=false;
  if(restorePanel)panel.toggle();
}
$('leave').onclick=leaveImmersive;

function enterGame(){
  prior={view:world.view,mode:world.mode,pose:scene.orientation(),particle:world.particle};world.particle=false;
  panel.close();gather();down=null;
  $('world').inert=true;
  $('audio').hidden=true;
}
function exitGame(){
  world.view=prior.view;world.mode=prior.mode;world.particle=prior.particle;scene.restore(prior.pose);
  prior=null;
  $('world').inert=false;
  $('audio').hidden=false;
}
function game(index){
  if(index!==4){games.start(index);return}
  enterGame();
  const frame=document.createElement('iframe');
  frame.title='Paper Snow Town';
  frame.src='./paper-town.html';
  $('town').append(frame);$('town').hidden=false;
  $('town').querySelector('button').onclick=()=>{
    frame.remove();$('town').hidden=true;exitGame();last=performance.now();
  };
}
const api={
  notify,view,scatter,gather,letter:openLetter,game,deliver,
  closePanel:()=>panel.close(),
  replay:()=>begin(true),
  music:audio,found,highlight,restart,reward:()=>showStory(-1),
  immerse:wasOpen=>{restorePanel=wasOpen;immersive=true;$('message').hidden=true},
  reset:()=>{
    games.restore();gather();
    $('reset').hidden=true;
    notify('Your wonderland is ready','Your memories and little discoveries are still here.');
  },
  star:()=>scene.star(),
  celebrate:()=>scene.celebrate(),collected:n=>scene.collected(n),wish:()=>scene.wish(),
  enter:enterGame,exit:exitGame,
  decoration:()=>({...decoration,twinkle:world.twinkle}),
  decorate:settings=>{decoration=settings;scene?.decorate(settings)},
};
const panel=setupPanel(api);
const games=createGames(api);
function fallback(){
  if(failed)return;
  sceneLife.abort();
  ready=true;failed=true;delivering=false;$('skip').hidden=true;
  if(prior){
    if(games.active)games.stop();
    else $('town').querySelector('button').click();
  }
  scene?.memories.close();panel.close();
  scene=null;
  Object.assign(world,defaults);
  document.body.classList.add('static');
  $('canvas-container').replaceChildren();
  $('retry').hidden=false;immersive=false;
  refreshed=true;
}

function tap(x,y,target){
  if(!whereFree())return;
  if(!failed&&world.mode==='SCATTER'){
    if(!scene.memories.pinch(x,y))gather();
    return;
  }
  if(world.view==='cabin'){
    const c=scene.cabin();
    if(Math.hypot(x-c.x,y-c.y)<Math.max(50,innerHeight*.22)){
      scene.fire();spark(x,y);notify('The kettle’s on!', 'Time for a cuppa and a little chocolate.');
    }
    return;
  }
  if(world.view!=='tree')return;
  for(let i=0;i<hits.length;i++){
    const h=hits[i];
    if(h.visible&&(target===buttons[i]||Math.hypot(x-h.x,y-h.y)<Math.max(26,h.width*.68))){
      spark(x,y,9);showStory(i);return;
    }
  }
  if(!failed){
    const top=scene.star();
    if(Math.hypot(x-top.x,y-top.y)<Math.max(24,innerHeight*.048)){game(3);return}
    const santa=scene.santa();
    if(Math.hypot(x-santa.x,y-santa.y)<Math.max(22,innerHeight*.043)){game(4);return}
  }
  spark(x,y);
}
function whereFree(){return !busy()&&!scene?.memories.focused}
buttons.forEach((b,i)=>b.onclick=e=>{if(e.detail===0&&whereFree())showStory(i)});
touch.onpointerdown=e=>{
  if(!$('explorer').hidden){panel.close();return}
  if(!whereFree()||!e.isPrimary)return;
  down={x:e.clientX,y:e.clientY,originX:e.clientX,originY:e.clientY,
    target:e.target,drag:false,limit:e.pointerType==='touch'?12:7,id:e.pointerId};
  touch.setPointerCapture(e.pointerId);
};
touch.onpointermove=e=>{
  if(!down){
    if(!busy()&&e.pointerType==='mouse')scene?.parallax(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5);
    return;
  }
  if(down.id!==e.pointerId)return;
  const dx=e.clientX-down.x,dy=e.clientY-down.y;
  if(Math.hypot(e.clientX-down.originX,e.clientY-down.originY)>down.limit)down.drag=true;
  if(down.drag&&scene){
    if(world.view==='tree'){highlight(-1);scene.rotate(dx,dy);$('reset').hidden=false}
    scene.parallax(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5);
  }
  down.x=e.clientX;down.y=e.clientY;
};
touch.onpointercancel=()=>down=null;
touch.onpointerup=e=>{
  if(e.pointerId!==down?.id)return;
  const {drag,originX,originY,limit,target}=down;down=null;
  if(!drag&&Math.hypot(e.clientX-originX,e.clientY-originY)<=limit)tap(originX,originY,target);
};
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||prior||scene?.memories.focused||e.target.matches('input,textarea,select'))return;
  if(delivering){if(e.key==='Escape')scene.finishDelivery();return}
  if(e.key==='Escape'){
    if(intro&&opened)skip();
    else if(immersive)leaveImmersive();
    else if(!$('explorer').hidden)panel.close();
    else gather();
    return;
  }
  if(intro||failed||e.target.matches('button')&&['Space','Enter'].includes(e.code))return;
  switch(e.code){
    case 'KeyH':if(!immersive)panel.toggle();break;
    case 'KeyX':if(world.mode==='SCATTER')document.querySelector('.memory-album button')?.click();break;
    case 'KeyZ':world.mode==='TREE'?scatter():gather();break;
    case 'Space':gather();break;
    case 'ArrowLeft':case 'ArrowRight':scene.rotate(e.code==='ArrowLeft'?-40:40,0);break;
  }
});

const clamp=x=>Math.max(0,Math.min(1,x));
function staticHits(){
  const tall=innerWidth/innerHeight<1.06;
  const points=tall?[[.114,.758,.087],[-.043,.456,.056],[.076,.584,.066]]:[[.219,.819,.106],[-.031,.398,.067],[.138,.571,.079]];
  return points.map(([x,y,w])=>({x:(tall?.5:.645)*innerWidth+x*innerHeight,y:y*innerHeight,width:w*innerHeight,visible:true}));
}
function place(){
  hits.forEach((h,i)=>{
    const b=buttons[i];
    b.hidden=!h.visible||world.view!=='tree'||world.mode!=='TREE'||immersive;
    if(b.hidden)return;
    b.style.left=h.x+'px';b.style.top=h.y+'px';
    b.style.width=Math.max(48,h.width*1.36)+'px';
    b.style.height=Math.max(48,h.width*(i===0?1.08:1.36))+'px';
  });
}
function display(){
  const free=!intro&&!prior&&!delivering&&!story.open&&!scene?.memories.focused;
  const tree=world.view==='tree'&&world.mode==='TREE';
  const clean=free&&!immersive;
  $('desktop').hidden=$('nav').hidden=!clean;
  $('leave').hidden=!free||!immersive;
  $('gather').hidden=!clean||tree;
  touch.hidden=!free;
  $('replay').hidden=!clean||!tree||failed;
  $('reset').style.display=clean&&tree?'':'none';
  $('audio').hidden=immersive||!!prior||!!scene?.memories.focused;
  $('retry').hidden=!failed||!clean;
  $('below').hidden=!clean||!tree;
  $('meteor').hidden=world.view!=='summit'||intro||motion.matches;
  $('greeting').hidden=(!$('message').hidden&&innerWidth/innerHeight<1.25)||t<time.title||!tree||!!prior||delivering||immersive||story.open;
  $('shade').hidden=!tree||!!prior||delivering||immersive;
  $('greeting').style.opacity=clamp((t-time.title)/4);
  document.querySelector('.sign').style.opacity=clamp((t-time.subtitle)/3);
  $('hint').classList.toggle('shown',motion.matches||t>time.end+2.6);
  if(t>time.end+3&&t<time.end+4)$('help').classList.add('glow');
  if(!$('message').hidden){
    $('message').style.opacity=clamp(t-noticeAt+.25)*clamp(7-t+noticeAt);
    if(t-noticeAt>=7)$('message').hidden=true;
  }
}

function exploreTime(delta){
  if(rewarded||exploring>=27&&guided<0&&found.size<3)return;
  if(intro||world.view!=='tree'||world.mode!=='TREE'||immersive||!whereFree())return;
  if(found.size===3){
    if(!rewarded&&chosen<0)showStory(-1);
    return;
  }
  if(exploring<27){
    exploring+=delta;
    if(exploring>=27)$('ask').hidden=false;
  }
  if(guided>=0){
    guideDelay-=delta;
    const b=buttons[guided];
    if(guideDelay<=0&&!b.hidden){
      if(guideDelay<=-2.6)highlight(-1);
      else b.classList.add('guided');
    }
  }
}

function tick(now){
  requestAnimationFrame(tick);
  if(document.hidden||!$('town').hidden)return;
  if(!opened){
    if(refreshed||!motion.matches&&now-lastPaint>=40){drawEnvelope(-1);lastPaint=now;refreshed=false}
    return;
  }
  const delta=Math.max(0,(now-last)/1000);
  last=now;
  // Follow the recording while it is advancing. Pausing or buffering never blocks the picture.
  const music=audio.element;
  if(sync&&music){
    if(music.error||t>time.end||music.paused&&t>.4)sync=false;
    else if(!music.paused&&music.currentTime>0&&Math.abs(music.currentTime-t)<.55)
      t=Math.max(t,t+delta*.65,music.currentTime);
    else t+=delta;
  }else t+=delta;
  if(!ready)t=Math.min(t,time.handoff);
  if(failed)skipped=true;
  if(skipped&&ready&&intro)t=time.end;
  const waiting=!ready&&(skipped||t>=time.handoff);
  $('loading').hidden=!waiting;
  if(intro){
    if(t<time.handoff+1)drawEnvelope(t);
    else envelope.hidden=true;
    if(t>=time.end){intro=false;$('skip').hidden=true}
  }
  age+=delta;
  if(rewardAge>=0)rewardAge+=delta;
  if(ready&&t>=time.handoff){
    if(scene){
      try{hits=scene.draw(t,delta,chosen,age,motion.matches,skipped,rewardAge)}
      catch(error){console.error(error);fallback()}
    }
    if(failed)hits=staticHits();
    if(!intro)place();
  }
  exploreTime(Math.min(delta,.25));
  display();
  games.tick(now);
}
function resize(){
  refreshed=true;
  scene?.resize();
}
addEventListener('resize',resize);
window.visualViewport?.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{
  last=performance.now();
  if(!document.hidden&&sync&&audio.element?.currentTime>t)t=audio.element.currentTime;
});
requestAnimationFrame(tick);
async function prepare(){
  if(!window.WebGLRenderingContext&&!window.WebGL2RenderingContext)return fallback();
  const timeout=setTimeout(()=>{if(!ready)fallback()},22000);
  try{
    const {createScene}=await import('./scene.js');
    if(failed)return;
    const fresh=await createScene(fallback,api,sceneLife.signal);
    if(failed)return;
    scene=fresh;
    scene.decorate(decoration);
    ready=true;
  }catch(error){console.warn('Using the still Christmas card.',error);fallback()}
  finally{clearTimeout(timeout)}
}
requestAnimationFrame(()=>requestAnimationFrame(prepare));
