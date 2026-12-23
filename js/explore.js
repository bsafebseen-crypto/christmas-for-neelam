import {world,defaults,scenes,weather,periods} from './world.js';
import {config} from './config.js';

const $=s=>document.querySelector(s);
const topics=[
  ['Explore the Tree','Drag to rotate your Christmas tree and discover the little details.'],
  ['Change the Weather','Choose the time of day, visit different places and make it snow.'],
  ['Make It Yours','Change the lights, colours, snowflakes and stars to create your perfect Christmas.'],
  ['Lights & Magic','Scatter the stars, bring the tree back together and create your own little Christmas wonderland.'],
  ['Hidden Surprises','There are three little surprises hidden just for you. Can you find them all?'],
  ['Christmas Fun','Catch falling stars, set off fireworks and make a Christmas wish.']
];
const titles=['Explore Your Wonderland','Time & Weather','Let It Snow','Lights & Christmas Magic','A Sky Full of Stars','Music & Christmas Wishes','Christmas Memories','Christmas Fun','Little Surprises'];
const games=['Catch a Falling Star','Light Up the Sky','Decorate Your Tree','Make a Christmas Wish','Paper Snow Town'];

export function setupPanel(api){
  const drawer=$('#drawer'), panel=$('#explorer'), guide=$('#guide');
  const controls=$('#controls');
  let previous;
  $('#guide-topics').innerHTML=topics.map(([title,text],i)=>`<section><h3>${['✧','☼','❄','✴','✦','☆'][i]} ${title}</h3><p>${text}</p></section>`).join('');
  function close(){
    panel.hidden=true;
    confirm.hidden=true;
    $('#explore').setAttribute('aria-expanded',false);
    controls.setAttribute('aria-expanded',false);
    controls.textContent='Scene Controls';
  }
  function toggle(){
    if(!panel.hidden)return close();
    sync();
    panel.hidden=false;
    $('#explore').setAttribute('aria-expanded',true);
    controls.setAttribute('aria-expanded',true);
    controls.textContent='Hide Controls';
    if(document.body.classList.contains('static'))sections[8].parentElement.open=true;
    $('#dismiss').focus({preventScroll:true});
  }
  function showGuide(){
    close();
    $('#help').classList.remove('glow');
    guide.showModal();
    guide.querySelector('.read').scrollTop=0;
  }
  controls.onclick=$('#explore').onclick=toggle;
  $('#dismiss').onclick=close;
  $('#help').onclick=showGuide;
  guide.querySelector('.back').onclick=()=>{guide.close();toggle()};
  guide.querySelector('.close').onclick=()=>guide.close();
  guide.onclick=e=>{if(e.target===guide)guide.close()};
  const sections=titles.map((title,i)=>{
    const section=document.createElement('details');
    section.innerHTML=`<summary>${String(i+1).padStart(2,'0')} · ${title}</summary><div class="options"></div>`;
    drawer.append(section);
    return section.lastChild;
  });
  function button(i,label,fn){
    const el=document.createElement('button');
    el.textContent=label;
    el.onclick=fn;
    sections[i].append(el);
    return el;
  }
  const updates=[];
  function sync(){updates.forEach(fn=>fn())}
  function range(i,name,key,min,max,step=.05){
    const label=document.createElement('label');
    label.innerHTML=`<span>${name}</span><input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}">`;
    const input=label.lastChild;
    input.oninput=()=>{world[key]=Number(input.value)};
    updates.push(()=>input.value=world[key]);
    sections[i].append(label);
    return label;
  }
  function check(label,key,i=0){
    const el=button(i,label,()=>{world[key]=!world[key];sync()});
    updates.push(()=>el.setAttribute('aria-pressed',world[key]));
  }
  function choices(i,key,list){
    for(const [value,desc] of Object.entries(list)){
      const el=button(i,desc[0],()=>{
        if(key==='view')api.view(value);
        else{
          if(key==='period'&&world.weather==='sun')world.weather=previous?.weather||'snow';
          if(key==='weather'&&value==='sun'&&world.weather!=='sun')previous={period:world.period,weather:world.weather};
          world[key]=value;
          api.notify(...(desc.length===3?desc.slice(1):desc));
        }
        sync();
        if(key==='view'||innerWidth<700)close();
      });
      updates.push(()=>el.setAttribute('aria-pressed',key==='period'&&world.weather==='sun'?value==='noon':world[key]===value));
    }
  }
  choices(0,'view',scenes);
  check('Auto Rotation','rotation');
  check('Mouse / Touch Parallax','parallax');
  button(0,'Your Christmas Guide',showGuide);
  function immerse(){
    api.immerse(!panel.hidden);
    close();
  }
  $('#immersive').onclick=immerse;
  button(0,'Immersive Mode',immerse);
  const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
  async function fullscreen(){
    const root=document.documentElement;
    try{
      if(isFull())await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
      else await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
      close();
    }catch{immerse();api.notify('Immersive mode','This browser limits full screen. The controls are tucked away.')}
  }
  const full=button(0,'Full Screen',fullscreen);
  $('#fullscreen').onclick=fullscreen;
  function updateFull(){
    $('#fullscreen span').textContent=full.textContent=isFull()?'Exit Full Screen':'Full Screen';
  }
  document.addEventListener('fullscreenchange',updateFull);
  document.addEventListener('webkitfullscreenchange',updateFull);
  updates.push(updateFull);
  button(0,'Reset My Wonderland',()=>{
    Object.assign(world,defaults);
    previous=null;api.reset();sync();close();
  });
  choices(1,'period',periods);
  choices(1,'weather',weather);
  const restore=button(1,'Return to Previous Weather',()=>{
    Object.assign(world,previous);previous=null;sync();api.notify(...periods[world.period]);close();
  });
  updates.push(()=>restore.hidden=!previous);
  range(2,'Snowfall Amount','amount',0,2);
  range(2,'Snowflake Size','size',.45,2);
  range(2,'Falling Speed','speed',.2,2);
  range(2,'Wind Strength','wind',0,1.6,.02);
  button(2,'Let It Snow',()=>{world.weather='snow';if(!world.amount)world.amount=1;sync();close()});
  check('Stardust Tree','particle',3);
  range(3,'Tree Brightness','tree',.1,2);
  range(3,'Fairy Light Brightness','fairy',0,2);
  range(3,'Twinkle Speed','twinkle',0,2);
  range(3,'Stardust','dust',0,1);
  range(3,'Fireworks','fireworks',1,8,1);
  button(3,'Set off Fireworks',()=>{api.view('tree',false);api.celebrate();close()});
  button(3,'Light Up the Sky',()=>api.game(1));
  button(3,'Replay the Magic',api.replay);
  button(4,'Scatter the Stars',()=>{api.scatter();close()});
  button(4,'Bring Back the Tree',()=>{api.gather();close()});
  range(4,'Galaxy Brightness','galaxy',.2,3);
  range(4,'Aurora Brightness','aurora',0,3);
  const extra=document.createElement('details');
  extra.innerHTML='<summary>Shape the galaxy</summary>';
  for(const [name,key,min,max] of [['Spread','range',.55,1.5],['Variation','randomness',0,2],['Tilt','tilt',-.9,.9],['Roll','roll',-.8,.8],['Thickness','thickness',0,1.6],['Depth','depth',.3,1.7]])
    extra.append(range(4,name,key,min,max,.01));
  sections[4].append(extra);
  button(5,'A little note for you',()=>{close();api.letter()});
  button(5,"Santa’s Special Delivery",api.deliver);
  button(5,'Make a Christmas Wish',()=>api.game(3));
  if(api.music.element){
    button(5,'Play / Pause Music',()=>$('#audio button').click());
    button(5,'Replay Music',()=>{api.music.element.currentTime=0;if(api.music.element.paused)$('#audio button').click()});
    const volume=document.createElement('label');
    volume.innerHTML='<span>Volume</span><input aria-label="Volume" type="range" min="0" max="1" step=".01">';
    volume.lastChild.value=api.music.volume();
    volume.lastChild.oninput=()=>api.music.volume(Number(volume.lastChild.value));
    sections[5].append(volume);
  }
  sections[6].id='memory-controls';
  games.forEach((name,i)=>button(7,name,()=>api.game(i)));
  sections[8].id='surprises';
  const progress=document.createElement('p');
  sections[8].append(progress);
  let target=-1;
  const hint=button(8,'Need a hint?',giveClue);
  const clue=document.createElement('p');
  clue.setAttribute('aria-live','polite');
  sections[8].append(clue);
  const more=button(8,'Show me a little more',()=>{close();api.highlight(target)});
  function giveClue(){
    if(api.found.size===3)return;
    if(panel.hidden)toggle();
    sections[8].parentElement.open=true;
    do{target=(target+1)%3}while(api.found.has(target));
    clue.textContent=config.clues[target];
    clue.hidden=more.hidden=false;
    more.scrollIntoView({block:'center'});
  }
  $('#ask').onclick=giveClue;
  const reward=button(8,'Read your final surprise again',()=>{close();api.reward()});
  const back=button(8,'Back to the tree',()=>{api.gather();close()});
  const help=button(8,'Your Christmas Guide',showGuide);
  const restart=button(8,'Find them again',()=>{
    confirm.hidden=false;
    confirm.scrollIntoView({block:'nearest'});
  });
  restart.className='restart';
  const confirm=document.createElement('div');
  confirm.hidden=true;
  confirm.innerHTML='<p>Would you like to find all three surprises again?</p><button>Start again</button><button>Cancel</button>';
  sections[8].append(confirm);
  confirm.querySelector('button').onclick=()=>{
    confirm.hidden=true;target=-1;api.restart();sync();
  };
  confirm.lastElementChild.onclick=()=>{confirm.hidden=true;restart.focus()};
  updates.push(()=>{
    const count=api.found.size;
    progress.textContent=count===3?'All three surprises found!':`${count} of 3 found. Look for a little glint among the branches and presents.`;
    reward.hidden=count!==3;
    restart.hidden=!count;
    hint.hidden=count===3;
    back.hidden=help.hidden=document.body.classList.contains('static');
    if(target<0||api.found.has(target))clue.hidden=more.hidden=true;
  });
  sync();
  return {close,toggle,sync};
}
