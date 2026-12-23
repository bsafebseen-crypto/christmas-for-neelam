// Personal stationery. Paper, ornaments and wax are baked only when fonts change.
const tau = Math.PI * 2;
function ease(x) {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
}
function layer(w, h, d = 1) {
  const c = document.createElement('canvas');
  c.width = w * d;
  c.height = h * d;
  const g = c.getContext('2d');
  g.scale(d, d);
  return g;
}
function gradient(g, stops) {
  stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
  return g;
}
function disc(g, x, y, r, colour, wire = false) {
  g.beginPath();
  g.arc(x, y, r, 0, tau);
  if (wire) {
    g.strokeStyle = colour;
    g.stroke();
  } else {
    g.fillStyle = colour;
    g.fill();
  }
}
function seedSequence() {
  let seed = 97;
  return () => ((seed = seed * 48271 % 2147483647) / 2147483647);
}
function facetedStar(g, x, y, r) {
  const gold = ['#ffef98','#b36215','#fbd561','#d78519','#ffeb99','#a24a0e','#ffedae','#d98d2d','#fff6c0','#f6ae36'];
  const vertex = i => {
    const a = tau * i / 10, l = i % 2 ? .42 * r : r;
    g.lineTo(x + l * Math.sin(a), y - l * Math.cos(a));
  };
  for (let i = 0; i < 10; i++) {
    g.beginPath();
    g.moveTo(x, y);
    vertex(i);
    vertex(i+1);
    g.fillStyle = g.strokeStyle = gold[i];
    g.fill();
    g.lineWidth = .6;
    g.stroke();
  }
  g.beginPath();
  for (let i = 0; i <= 10; i++) vertex(i);
  g.strokeStyle = '#fff7c7';
  g.lineWidth = 1;
  g.stroke();
}
function makeWax(d) {
  const g = layer(240, 240, d), rand = seedSequence();
  g.translate(120, 112);
  // Scalloped edge and irregular spots formed by hot wax.
  const relief = new Path2D();
  for (let i = 0; i < 180; i++) {
    const a = tau * i / 180;
    const r = 92 + 4 * Math.cos(a * 5 + 1) + 2.6 * Math.sin(a * 10) + 1.9 * Math.sin(a * 7) + Math.cos(a * 17);
    relief.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  relief.closePath();
  g.shadowBlur = 12 * d;
  g.shadowOffsetY = 8 * d;
  g.shadowColor = '#44230cba';
  g.fillStyle = '#640917';
  g.fill(relief);
  g.shadowBlur = g.shadowOffsetY = 0;
  g.fillStyle = gradient(g.createLinearGradient(-65,-68,35,95), ['#e63725','#ac0d19','#76081c','#4c0111']);
  g.fill(relief);
  g.strokeStyle = gradient(g.createLinearGradient(-65,-70,20,88), ['#ffd4a2','#e02b25','#760618','#3f0210']);
  g.lineWidth = 2;
  g.stroke(relief);
  g.save();
  g.scale(.95, .95);
  g.lineWidth = 3.2;
  g.strokeStyle = gradient(g.createLinearGradient(-36,-83,32,29),['#fff2cdab','#ec8b6b6f','#73021114']);
  g.stroke(relief);
  g.restore();
  disc(g,0,0,78,gradient(g.createLinearGradient(-23,-48,24,81), ['#710009','#ef4236','#ffb17d','#8d0619']));
  disc(g,0,-2,75,gradient(g.createLinearGradient(-20,-80,0,84), ['#4e0012','#790411','#a80919','#d22129','#660311']));
  g.lineWidth = 2;
  disc(g,0,0,68,'#440010',true);
  disc(g,0,1.5,68,'#fe7a54',true);
  g.lineWidth = 1.6;
  disc(g,0,0,64,'#faaa54',true);
  for (let i = 0; i < 2600; i++) {
    const a = tau*rand(), r = Math.sqrt(rand())*90;
    disc(g,r*Math.cos(a),r*Math.sin(a),rand(),rand() < .5 ? '#fff5de14' : '#27091219');
  }
  for (let i = 0; i < 60; i++) {
    const a = tau*i/60;
    disc(g,58*Math.cos(a),58*Math.sin(a),i % 6 ? 1.3 : 2.8,'#ffd487');
  }
  g.shadowColor = '#4f100c';
  g.shadowBlur = d*2;
  g.shadowOffsetY = d*3;
  facetedStar(g,0,3,53);
  g.shadowBlur = g.shadowOffsetY = 0;
  facetedStar(g,0,2,52);
  return g.canvas;
}

function postmark(g,year) {
  g.save();
  g.translate(800,145);
  g.rotate(.15);
  const ink = '#87422fd4';
  g.globalCompositeOperation = 'multiply';
  g.fillStyle = ink;
  g.textAlign = 'center';
  for (const r of [96,89,62]) {
    g.lineWidth = r === 96 ? 3 : 1.8;
    disc(g,0,0,r,ink,true);
  }
  g.font = 'bold 15px Georgia, serif';
  for (const [label,r,arc] of [['CHRISTMAS POST',-70,2.33],['NINGBO · CHINA',82,-2.1]]) {
    [...label].forEach((letter,i) => {
      g.save();
      g.rotate(arc*(i/(label.length-1)-.5));
      g.fillText(letter,0,r);
      g.restore();
    });
  }
  for (const x of [-76,76]) facetedStar(g,x,2,8);
  facetedStar(g,0,-38,11);
  g.font='bold 16px Georgia, serif';
  g.fillStyle=ink;
  g.fillText('DECEMBER',0,-3);
  g.font='bold 33px Georgia, serif';
  g.fillText(year,0,30);
  g.strokeStyle = ink;
  g.beginPath();
  for (const y of [-21,38]) {
    g.moveTo(-40,y); g.lineTo(40,y);
  }
  for (let i = 0; i < 4; i++) {
    const y = i*13 - 20;
    g.moveTo(94,y);
    g.bezierCurveTo(108,y+12,124,y-12,139,y);
  }
  g.stroke();
  g.restore();
}
function snowflake(g,x,y,r) {
  g.save();
  g.translate(x,y);
  g.strokeStyle='#fffcee';
  g.shadowColor='#896737a6';
  g.shadowBlur=2;
  g.shadowOffsetY=2;
  g.lineWidth=2.3;
  g.lineCap='round';
  g.beginPath();
  for (let i=0;i<6;i++) {
    g.rotate(tau/6);
    g.moveTo(0,0);
    g.lineTo(0,r);
    for (const t of [.38,.64,.82]) {
      g.moveTo(-r*.18,r*(t-.16));
      g.lineTo(0,r*t);
      g.lineTo(r*.18,r*(t-.16));
    }
  }
  g.stroke();
  g.restore();
}
function winterSpray(g,x,y) {
  const rand = seedSequence();
  g.save();
  g.translate(x,y);
  g.shadowColor = '#3b1c1144';
  g.shadowOffsetY = 3;
  g.shadowBlur = 4;
  g.lineCap = 'round';
  for (const [angle,length] of [[-1.1,95],[-.66,137],[-.35,166],[.1,190],[.55,145],[.94,122],[1.42,131],[1.98,110]]) {
    g.save();
    g.rotate(angle);
    g.strokeStyle = '#70412d';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0,0);
    g.lineTo(0,-length);
    g.stroke();
    for (let i = 0; i < 68; i++) {
      const t = rand(), v = -length*t;
      const w = (i%2 ? 1 : -1) * (1-t*.76) * (10 + rand()*20);
      const h = -20 - rand()*15;
      g.beginPath();
      g.moveTo(0,v);
      g.quadraticCurveTo(w*.83,v+h*.51,w,v+h);
      g.lineWidth = 1.3 + rand()*2.2;
      g.strokeStyle = ['#152f24','#204835','#396146','#39583d','#67845a','#a4b18a'][i%6];
      g.stroke();
      if (rand()>.88) {
        g.strokeStyle='#fff5d9';
        g.lineWidth=1.5;
        g.beginPath(); g.moveTo(w*.72,v+h*.64);g.lineTo(w,v+h);g.stroke();
      }
    }
    g.restore();
  }
  for (const [u,v,r] of [[-34,-39,16],[3,-70,14],[-12,-49,15],[55,-11,15],[38,-33,16],[22,-10,13],[-7,-24,15]]) {
    disc(g,u,v,r,gradient(g.createRadialGradient(u-r*.34,v-r*.47,.5,u,v,r),['#ffbe99','#e4372e','#c60721','#760712','#480412']));
    disc(g,u-r*.32,v-r*.5,r*.13,'#fff2daac');
  }
  for (const side of [-1,1]) {
    g.save();
    g.scale(side,1);
    g.fillStyle=gradient(g.createLinearGradient(0,0,71,2),['#5d0717','#bf2835','#7f0f20','#db5244','#69041c']);
    g.strokeStyle='#dcb672';
    g.lineWidth=1.5;
    for (const curve of ['M1 5 Q33 55 112 70 L76 73 L85 97 Q24 70 1 5','M0 4 C39 -27 97 -18 84 16 Q70 44 0 10Z']) {
      const ribbon = new Path2D(curve);
      g.fill(ribbon);g.stroke(ribbon);
    }
    g.fillStyle='#410713';
    g.fill(new Path2D('M13 6 C45 -9 77 -12 77 9 Q76 26 13 6'));
    g.restore();
  }
  disc(g,0,7,15,gradient(g.createRadialGradient(-5,0,0,0,7,15),['#ee8862','#c41b24','#700318']));
  g.restore();
}

function stationery(config, d) {
  const body = layer(960,600,d), flap = layer(960,600,d);
  const weave = layer(32,32), rand = seedSequence();
  // Raised warp and weft, then individual frayed cotton fibres.
  for (let y=0; y<32; y+=4) for (let x=0; x<32; x+=4) {
    weave.fillStyle = '#99764727';
    weave.fillRect(x,y,3.4,3.4);
    weave.fillStyle = '#fff5dd78';
    if ((x+y)%8) weave.fillRect(x+.4,y,1.1,3.5);
    else weave.fillRect(x,y+.4,3.5,1.1);
  }
  const outline = new Path2D('M0 0H960L493 344Q480 354 467 344Z');
  const panel = new Path2D('M0 0H960V600H0Z');
  for (const g of [body,flap]) {
    g.save();
    g.clip(g===flap ? outline : panel);
    g.fillStyle = g === flap
      ? gradient(g.createLinearGradient(250,0,290,364), ['#fff7e5','#fff1d8','#e4c89e'])
      : gradient(g.createLinearGradient(40,155,830,580), ['#f7e7c8','#e6cfaa','#f8ebd6']);
    g.fillRect(0,0,960,600);
    if (g===body) {
      g.fillStyle=gradient(g.createLinearGradient(435,585,580,225),['#fff3dc','#f6e7cf','#e2c79c']);
      g.shadowBlur=10*d;
      g.shadowColor='#54341d5c';
      g.fill(new Path2D('M0 600L480 227L960 600Z'));
      g.shadowBlur=0;
      g.strokeStyle='#fff4d7';
      g.lineWidth=2;
      g.stroke(new Path2D('M0 600L480 227L960 600'));
      // Lining glimpsed as the flap opens.
      const interior=new Path2D('M0 0H960L480 301Z');
      g.fillStyle=gradient(g.createLinearGradient(0,0,0,299),['#933320','#e7aa55','#5d160b']);
      g.fill(interior);
      g.fillStyle=gradient(g.createLinearGradient(0,18,0,299),['#fff9df','#fff8e9','#947353']);
      g.fill(new Path2D('M46 14H914V27L480 300L46 27Z'));
    }
    g.fillStyle=g.createPattern(weave.canvas,'repeat');
    g.fillRect(0,0,960,600);
    for(let i=0;i<3300;i++) {
      g.fillStyle = i%2 ? '#fff4dc47' : '#80684321';
      g.fillRect(rand()*960,rand()*600,1+rand()*4,.75);
    }
    const gold = gradient(g.createLinearGradient(50,580,880,60),['#c29549','#8f602b','#ffdf8c','#b38230','#f4cc7a','#825420']);
    g.strokeStyle = gold;
    g.lineWidth=3.3;
    g.strokeRect(18,18,924,564);
    g.lineWidth=1.4;
    g.strokeRect(25,25,910,550);
    for (const [x,y,sx,sy] of [[38,38,1,1],[922,38,-1,1],[38,562,1,-1],[922,562,-1,-1]]) {
      g.save();
      g.translate(x,y);
      g.scale(sx,sy);
      g.stroke(new Path2D('M0 76V0H76M9 33Q33 33 33 9M0 63Q7 46 21 42T42 21Q46 7 63 0'));
      facetedStar(g,10,10,10);
      g.restore();
    }
    if (g===flap) {
      g.lineWidth=4;
      g.stroke(outline);
      g.lineWidth=1.7;
      g.stroke(new Path2D('M0 -14L480 339L960 -14'));
      g.fillStyle='#86412c';
      g.font='600 42px "Cormorant Garamond", Georgia, serif';
      g.textAlign='center';
      g.fillText('To',480,78);
      g.stroke(new Path2D('M310 66H425M535 66H650'));
      for (const x of [436,524]) facetedStar(g,x,66,7);
      g.font='132px "Great Vibes", Georgia, serif';
      g.lineWidth=.85;
      g.strokeStyle=g.fillStyle='#283e37';
      g.shadowColor='#fff6ce';
      g.shadowOffsetY=2*d;
      g.fillText(config.recipient,480,201,395);
      g.strokeText(config.recipient,480,201,395);
      snowflake(g,238,76,28);
      snowflake(g,721,76,28);
    } else {
      g.textAlign='center';
      g.fillStyle='#472a18';
      g.font='600 48px "Cormorant Garamond", Georgia, serif';
      g.fillText('From ' + config.sender,480,492,344);
      g.font='500 39px "Cormorant Garamond", Georgia, serif';
      g.fillText('Ningbo, China',480,540);
      for (const x of [319,641]) facetedStar(g,x,529,8);
      g.save();
      g.translate(0,103);
      postmark(g,config.year);
      g.restore();
      snowflake(g,824,454,56);
      snowflake(g,729,498,18);
      snowflake(g,143,176,41);
      winterSpray(g,165,451);
    }
    g.restore();
  }
  return {body: body.canvas, flap: flap.canvas, seal: makeWax(d)};
}

// Original flight path, depth-of-field village and filaments adapted from
// Christmas-Star-Tree by allrightCyou. Timeline and identity come from the card.
export function createEnvelope(canvas, config) {
  const ctx=canvas.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const {fly, dust, handoff}=config.time;
  const textureScale=innerWidth<700 ? 1 : 1.5;
  let art=stationery(config,textureScale);
  if (document.fonts) Promise.all([
    document.fonts.load('132px "Great Vibes"'),
    document.fonts.load('600 48px "Cormorant Garamond"'),
    document.fonts.load('500 39px "Cormorant Garamond"')
  ]).then(()=>{ art=stationery(config,textureScale); }).catch(()=>{});
  const dustField=Array.from({length:320},()=>({
    angle:Math.random()*tau, r:.1+.9*Math.random(), phase:Math.random()*tau
  }));
  let width, height, dpr, homeY, heroScale;
  const origin=performance.now();
  const sparks=Array.from({length:17}, () => ({
    x:Math.random(), y:Math.random(), size:Math.random(), phase:Math.random()*tau
  }));
  const flare=layer(64,64);
  disc(flare,32,32,32,gradient(flare.createRadialGradient(32,32,0,32,32,32),['#fff9e3','#ffd48853','#f0b96100','#ffc36b00']));
  flare.fillStyle='#fff6da';
  flare.fill(new Path2D('M32 4Q33 31 52 32Q33 33 32 60Q31 33 12 32Q31 31 32 4Z'));
  function glints(time) {
    ctx.save();
    ctx.globalCompositeOperation='screen';
    for(const s of sparks) {
      const v=(s.y+time*.006)%1, u=s.x+.012*Math.cos(time*.24+s.phase);
      const size=16+22*s.size;
      ctx.globalAlpha=.18+.48*Math.pow(.5+.5*Math.sin(s.phase+time*1.57),4);
      ctx.drawImage(flare.canvas,u*width-size/2,v*height-size/2,size,size);
    }
    ctx.restore();
  }
  // Draw light into a smaller texture, then interpolate the columns together.
  // Keeping a low refresh rate for this slow layer leaves room for GPU setup.
  const veil = layer(380,192);
  let lastCurtain = -1;
  const curtains = [['#41226100','#718aea49','#45eed6ac','#a8ffd1ae','#30c8ce00'],
    ['#032fff00','#556bff22','#886edd7c','#47eab86b','#32cbd100']];
  function paintCurtain(seconds) {
    veil.clearRect(0,0,380,192);
    for(let band=0;band<2;band++) {
      for(let i=0;i<380;i++){
        const u=i/380;
        const wave=u*7.5+seconds*.17+band*1.95;
        const base=98+band*28+15*Math.sin(wave)+8*Math.sin(wave*1.7)+4*Math.cos(wave*3.4);
        const h=base*.95+8*Math.sin(u*13+seconds*.24+band);
        const g=veil.createLinearGradient(0,base-h,0,base+19);
        [0,.37,.79,.84,1].forEach((t,j)=>g.addColorStop(t,curtains[band][j]));
        const streak=Math.sin(u*213+4*Math.sin(wave*6.7)+seconds*.32);
        veil.globalAlpha=.34+.055*streak+.14*Math.sin(wave*1.51)+.045*Math.cos(wave*4.3);
        veil.fillStyle=g;
        veil.fillRect(i,base-h,1,h+19);
      }
    }
  }
  function auroraSky(seconds, strength) {
    if (seconds-lastCurtain>.065) {
      paintCurtain(seconds);
      lastCurtain=seconds;
    }
    ctx.save();
    ctx.globalAlpha=strength;
    ctx.globalCompositeOperation='screen';
    ctx.drawImage(veil.canvas,0,0,width,height*.756);
    ctx.restore();
  }

  function resize() {
    width=canvas.clientWidth || innerWidth;
    height=canvas.clientHeight || innerHeight;
    dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(2900000/(width*height)));
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
    homeY=height<480 ? .406 : .444;
    postalRoute[0][0][1]=homeY;
    postalRoute[0][1][1]=homeY-.02;
    heroScale=Math.min(width*.895/124,height*(height<480?.46:.54)/77.5,8.45);
    const hintTop=Math.min(
      height-(height<480?78:105),
      homeY*height+heroScale*40+Math.min(42,Math.max(16,height*.05))
    );
    canvas.parentElement.style.setProperty('--hint-top',Math.floor(hintTop)+'px');
  }
  const clamp=v=>Math.max(0,Math.min(1,v));
  const stars=Array.from({length:240},()=>({x:Math.random(),y:Math.random(),z:.2+Math.random()*.8,phase:Math.random()*6.28}));
  const snowMotes=Array.from({length:114},()=>({x:Math.random(),y:Math.random(),depth:.25+Math.random()*.75,phase:Math.random()*6.28}));
  // Three tangent-continuous Bézier shots: wind catches / playful curl / homeward.
  // One shared path drives the letter, its bank and its trail, including resizing.
  const postalRoute=[
    [[.5,.44],[.46,.42],[.22,.51],[.29,.37]],
    [[.29,.37],[.36,.23],[.79,.23],[.72,.41]],
    [[.72,.41],[.65,.59],[.5,.49],[.5,.4]]
  ];
  function journey(t){
    t=clamp(t);const index=Math.min(2,Math.floor(t*3)),u=t*3-index,v=1-u,c=postalRoute[index];
    const x=v*v*v*c[0][0]+3*v*v*u*c[1][0]+3*v*u*u*c[2][0]+u*u*u*c[3][0];
    const y=v*v*v*c[0][1]+3*v*v*u*c[1][1]+3*v*u*u*c[2][1]+u*u*u*c[3][1];
    const dx=3*v*v*(c[1][0]-c[0][0])+6*v*u*(c[2][0]-c[1][0])+3*u*u*(c[3][0]-c[2][0]);
    const dy=3*v*v*(c[1][1]-c[0][1])+6*v*u*(c[2][1]-c[1][1])+3*u*u*(c[3][1]-c[2][1]);
    return {x:x*width,y:y*height,bank:Math.atan2(dx*width,Math.max(.035,Math.abs(dy))*height)*.32};
  }
  const villageBackdrop=document.createElement('canvas');
  function paintVillage(ctx){
    ctx.save();
    // Reference art direction: shallow-focus snowy village, amber bokeh,
    // navy sky and emerald aurora. No moon or geometric mountain silhouettes.
    const rise=0;
    ctx.filter='blur(3px)';
    for(let layer=0;layer<3;layer++){
      const ridge=u=>height*(.79+layer*.065+rise-Math.sin(u*4+layer*.7)*.035-Math.sin(u*11+layer)*.012);
      const fill=ctx.createLinearGradient(0,height*.65,0,height);fill.addColorStop(0,['#344f74','#476086','#7284a0'][layer]);fill.addColorStop(1,['#152a48','#293957','#485776'][layer]);ctx.globalAlpha=.9;ctx.fillStyle=fill;ctx.beginPath();ctx.moveTo(0,height);for(let i=0;i<=100;i++)ctx.lineTo(i/100*width,ridge(i/100));ctx.lineTo(width,height);ctx.closePath();ctx.fill();
      ctx.strokeStyle=['#a6b5d52b','#d6c0a554','#ffe1b246'][layer];ctx.lineWidth=height*.006;ctx.beginPath();for(let i=0;i<=100;i++)ctx.lineTo(i/100*width,ridge(i/100));ctx.stroke();
      if(layer===0){ctx.fillStyle='#061022';for(let i=0;i<36;i++){const u=i/35,xx=u*width,yy=ridge(u),h=height*(.045+.09*(.5+.5*Math.sin(i*7.3)));for(let k=0;k<4;k++){const y=yy-h+k*h*.16;ctx.beginPath();ctx.moveTo(xx,y);ctx.lineTo(xx-h*(.12+k*.035),y+h*.4);ctx.lineTo(xx+h*(.12+k*.035),y+h*.4);ctx.closePath();ctx.fill();}}}
    }
    for(const [u,v,s] of [[.08,.83,.65],[.86,.78,1],[.94,.8,.55]]){
      const x=u*width,y=(v+rise)*height,size=Math.min(width,height)*.075*s;ctx.globalAlpha=.85;ctx.fillStyle='#382b30';ctx.fillRect(x-size*.45,y-size*.5,size*.9,size*.55);ctx.fillStyle='#b6a9a3';ctx.beginPath();ctx.moveTo(x-size*.6,y-size*.48);ctx.lineTo(x,y-size*1.13);ctx.lineTo(x+size*.6,y-size*.48);ctx.closePath();ctx.fill();ctx.fillStyle='#ffe0a0';ctx.shadowColor='#ffae52';ctx.shadowBlur=17;ctx.fillRect(x-size*.12,y-size*.43,size*.24,size*.32);ctx.shadowBlur=0;
    }
    ctx.restore();
  }
  function winterWorld(seconds,p,dissolve){
    ctx.save();const rise=p*.11;
    // Cache the expensive depth-of-field pass; only the camera's ascent moves it.
    if(villageBackdrop.width!==Math.round(width)||villageBackdrop.height!==Math.round(height)){
      villageBackdrop.width=Math.round(width);villageBackdrop.height=Math.round(height);paintVillage(villageBackdrop.getContext('2d'));
    }
    ctx.globalAlpha=1;ctx.drawImage(villageBackdrop,0,rise*height);ctx.globalCompositeOperation='screen';
    for(let i=0;i<27;i++){const u=(i+.5)/27,xx=u*width,yy=height*(.83+rise+Math.sin(u*5)*.04),r=Math.min(width,height)*(.003+.004*(.5+.5*Math.sin(i*9)));const glow=ctx.createRadialGradient(xx,yy,0,xx,yy,r*4);glow.addColorStop(0,'#ffd99bb0');glow.addColorStop(.25,'#ffbb5e55');glow.addColorStop(1,'#ffa64d00');ctx.globalAlpha=(.26+.53*Math.abs(2*u-1))*(1-p*.7);ctx.fillStyle=glow;ctx.fillRect(xx-r*4,yy-r*4,r*8,r*8);dot(xx,yy,r,.59*(1-p*.7)*Math.abs(2*u-1),'#ffd393');}
    ctx.globalCompositeOperation='screen';
    // An imaginary fir constellation anticipates the real Christmas star.
    const nodes=[[.5,.27],[.455,.34],[.545,.34],[.43,.41],[.57,.41],[.405,.49],[.595,.49],[.5,.49],[.5,.535]];
    const edges=[[0,1],[0,2],[1,2],[1,3],[2,4],[3,4],[3,5],[4,6],[5,6],[7,8]];
    const light=ease((p-.3)/.55);ctx.strokeStyle='#cbe4ea';ctx.lineWidth=.7;
    edges.forEach(([a,b],i)=>{const reveal=ease((light-i*.035)/.55);ctx.globalAlpha=reveal*.16;ctx.beginPath();ctx.moveTo(nodes[a][0]*width,(nodes[a][1]+.13)*height);ctx.lineTo((nodes[a][0]+(nodes[b][0]-nodes[a][0])*reveal)*width,(.13+nodes[a][1]+(nodes[b][1]-nodes[a][1])*reveal)*height);ctx.stroke();});
    nodes.forEach(([u,v],i)=>dot(u*width,(v+.13)*height,i?1.4:2.5,light*(i?.3:.6),'#d8efff'));
    if(light>.1){ctx.globalAlpha=light*(.25+dissolve*.45);ctx.strokeStyle='#ffe3a6';ctx.lineWidth=1;ctx.beginPath();const xx=width*.5,yy=height*.4,r=9+dissolve*5;ctx.moveTo(xx-r,yy);ctx.lineTo(xx+r,yy);ctx.moveTo(xx,yy-r);ctx.lineTo(xx,yy+r);ctx.stroke();}
    for(const mote of snowMotes){const motion=reduced.matches?0:seconds;const xx=((mote.x+motion*.008*mote.depth)%1)*width+Math.sin(motion*.4+mote.phase)*6,yy=((mote.y+motion*.038*mote.depth)%1)*height;dot(xx,yy,.5+mote.depth*1.7,.11+mote.depth*(.27+p*.25),'#d5ebff');}
    ctx.restore();
  }
  function dot(x,y,r,alpha,color='#ffe1a0'){ctx.globalAlpha=clamp(alpha);ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,Math.max(.3,r),0,Math.PI*2);ctx.fill();}
  function wishFilaments(x,y,scale,p,seconds,front){
    const opacity=(1-ease(p/.88));if(opacity<.01)return;
    ctx.save();ctx.globalCompositeOperation='screen';const unit=scale*124;
    const point=t=>{const a=t*Math.PI*2;return {x:x+Math.cos(a)*unit*.685,y:y+Math.sin(a)*unit*.245-Math.cos(a)*unit*.282};};
    ctx.strokeStyle='#ffcf76';ctx.lineWidth=1.2;ctx.shadowColor='#ffa92c';ctx.shadowBlur=8;ctx.beginPath();let drawing=false;
    for(let i=0;i<=200;i++){const t=i/200,a=t*Math.PI*2,visible=(Math.sin(a)>0)===front,q=point(t);if(visible){if(drawing)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}drawing=visible;}ctx.globalAlpha=opacity*.35;ctx.stroke();
    ctx.shadowBlur=0;
    for(let i=0;i<180;i++){const t=(i/180+(reduced.matches?0:seconds*.018))%1,a=t*Math.PI*2;if((Math.sin(a)>0)!==front)continue;const q=point(t);dot(q.x+Math.sin(i*7)*3,q.y+Math.cos(i*11)*3,.8+(i%7===0?1.9:0),opacity*(.28+.5*(.5+.5*Math.sin(i*3+seconds))));if(i%19===0){ctx.globalAlpha=opacity*.9;ctx.strokeStyle='#fff1b9';ctx.beginPath();const r=6;ctx.moveTo(q.x-r,q.y);ctx.lineTo(q.x+r,q.y);ctx.moveTo(q.x,q.y-r);ctx.lineTo(q.x,q.y+r);ctx.stroke();}}
    ctx.restore();
  }
  function sealLightTree(origin,unit,p,seconds,alpha){
    const strength=alpha*(1-ease(p/.9));if(strength<.01)return;
    ctx.save();ctx.globalCompositeOperation='screen';ctx.shadowColor='#ffb52c';ctx.shadowBlur=9;
    const h=Math.min(unit*.46,origin.y-38),base=origin.y,radius=unit*.12,points=[];
    const glow=ctx.createRadialGradient(origin.x,base,0,origin.x,base,Math.max(1,radius));glow.addColorStop(0,'#fff1ad99');glow.addColorStop(1,'#ffbb3300');ctx.globalAlpha=strength;ctx.fillStyle=glow;ctx.fillRect(origin.x-radius,base-radius,radius*2,radius*2);
    ctx.strokeStyle='#ffe2a0';ctx.lineWidth=1.5;ctx.beginPath();
    for(let i=0;i<=200;i++){const t=i/200,a=t*Math.PI*9+(reduced.matches?0:seconds*.4),xx=origin.x+Math.sin(a)*(1-t)*radius,yy=base-t*h;ctx.lineTo(xx,yy);if(i%3===0)points.push([xx,yy,t]);}ctx.globalAlpha=strength*.8;ctx.stroke();
    ctx.shadowBlur=0;
    points.forEach(([xx,yy,t],i)=>dot(xx,yy,.8+(i%9===0?1.4:0),strength*(.55+.35*Math.sin(seconds*1.5+i))));
    for(let i=0;i<35;i++){const t=i/35,a=i*2.399+(reduced.matches?0:seconds*.16);dot(origin.x+Math.cos(a)*radius*(1-t)*1.3,base-t*h,.8,strength*.4);}
    const top=base-h,r=Math.max(4,Math.min(12,unit*.018));ctx.globalAlpha=strength;ctx.fillStyle='#fff1b9';ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,s=i%2?r*.36:r;ctx.lineTo(origin.x+Math.cos(a)*s,top+Math.sin(a)*s);}ctx.closePath();ctx.fill();ctx.restore();
  }
  function envelope(x,y,scale,angle,alpha,p,seconds,t) {
    const release=ease(t/1.4), lid=ease((t-.9)/1.76);
    const tilt=lid*(1-ease((t-fly+.5)/1.45));
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    const yaw=.05+Math.sin(9*p)*.82;
    const pitch=.018+Math.sin(p*13)*.28;
    ctx.transform(Math.cos(yaw), Math.sin(pitch)*Math.sin(yaw),0,Math.cos(pitch),0,0);
    ctx.scale(scale*124/960,scale*124/960);
    ctx.translate(-480,-300);
    ctx.globalAlpha=alpha;
    ctx.shadowColor='#010716a6';
    ctx.shadowBlur=Math.min(46,scale*8);
    ctx.shadowOffsetY=scale*2.2;
    ctx.fillStyle='#cbad7c';
    ctx.fillRect(0,6,960,600);
    ctx.shadowBlur=ctx.shadowOffsetY=0;
    ctx.fillStyle='#fff3c7';
    ctx.fillRect(0,4,960,600);
    ctx.drawImage(art.body,0,0,960,600);
    ctx.save();
    const hinge=Math.cos(tilt*2.16);
    ctx.transform(1,0,-.03*tilt,hinge,0,0);
    ctx.shadowColor='#47210c77';
    ctx.shadowBlur=Math.min(20,scale*(2+tilt*4));
    ctx.shadowOffsetY=scale*(1.5+tilt);
    if (hinge>=0) {
      ctx.drawImage(art.flap,0,0,960,600);
    } else {
      ctx.fillStyle=gradient(ctx.createLinearGradient(0,0,0,347),['#a77442','#d3b27e','#f5dfaa']);
      ctx.fill(new Path2D('M0 0H960L492 344Q480 354 468 344Z'));
      ctx.lineWidth=3;
      ctx.strokeStyle='#fff1c9';
      ctx.stroke(new Path2D('M17 0L480 340L943 0'));
    }
    ctx.restore();

    const breath=.5+.5*Math.sin(seconds*2);
    const glow=release*(1-ease((t-fly)/1.4));
    ctx.save();
    ctx.globalCompositeOperation='screen';
    const centreY=340-tilt*267;
    const radius=138+breath*40+255*glow;
    ctx.globalAlpha=alpha*(.33+breath*.15+glow*.5);
    disc(ctx,480,centreY,radius,gradient(ctx.createRadialGradient(480,centreY,0,480,centreY,radius),['#fffbe1','#ffda76aa','#ffab2f00']));
    const sweep=-120+1200*(.5+.5*Math.sin(seconds*.63+p*3));
    ctx.fillStyle=gradient(ctx.createLinearGradient(sweep-120,70,sweep+40,0),['#fff7da00','#fff7da60','#fff7da00']);
    ctx.globalAlpha=alpha*.35;
    ctx.fillRect(0,0,960,600);
    ctx.restore();

    if (release<1) {
      ctx.save();
      ctx.translate(480,339-78*release);
      ctx.rotate(release*.44);
      const lift=1+breath*.018+release*.25;
      ctx.scale(lift,lift);
      ctx.globalAlpha=alpha*(1-ease((release-.42)/.58));
      ctx.drawImage(art.seal,-120,-112,240,240);
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha*=Math.pow(breath,3);
      ctx.drawImage(flare.canvas,-36,-85,72,72);
      ctx.restore();
    }
    if (glow>0) {
      ctx.globalCompositeOperation='screen';
      for (let i=0;i<115;i++) {
        const mote=dustField[i];
        const age=(mote.phase+t*.66)%1;
        const left=480+Math.cos(mote.angle+t)*age*(mote.r*320+46);
        const top=centreY+55-age*(100+mote.r*313);
        dot(left,top,1.5+mote.r*2.5,glow*Math.sin(age*Math.PI),'#ffe298');
      }
    }
    ctx.restore();
    if (glow>.05) sealLightTree({x,y:y-scale*22*tilt},scale*124,p,seconds,glow);
  }

  return function draw(t) {
    if ((canvas.clientWidth||innerWidth)!==width || (canvas.clientHeight||innerHeight)!==height) resize();
    const seconds=reduced.matches?0:(performance.now()-origin)/1000;
    const flight=clamp((t-fly)/(handoff-fly))*.78;
    const dissolve=ease((t-dust)/(handoff-dust-.65));
    const aurora=.92+.24*ease(flight*2.3);
    canvas.style.opacity=1-ease(t-handoff);
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingQuality="medium";ctx.globalAlpha=1;ctx.clearRect(0,0,width,height);
    const sky=ctx.createLinearGradient(0,0,0,height);sky.addColorStop(0,'#030611');sky.addColorStop(.55,'#081b30');sky.addColorStop(1,'#07101d');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
    const halo=ctx.createRadialGradient(width*.5,height*.42,0,width*.5,height*.42,height*.6);halo.addColorStop(0,'#396e873b');halo.addColorStop(1,'#03081300');ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
    const retreat=ease(flight/.78),rush=Math.sin(retreat*Math.PI)*ease(flight*5);
    for(const star of stars){const expansion=1+retreat*star.z*.65,sx=width*.5+(star.x-.5)*width*expansion,sy=height*.38+(star.y-.38)*height*expansion;dot(sx,sy,star.z*1.5,.31+(.2+.2*Math.sin(seconds*.6+star.phase))*ease(flight*5),'#cde5ff');if(!reduced.matches&&rush>.05){ctx.globalAlpha=rush*star.z*.16;ctx.strokeStyle='#afcfff';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+(sx-width*.5)*rush*.025,sy+(sy-height*.38)*rush*.025);ctx.stroke();}}
    auroraSky(seconds,aurora);
    winterWorld(seconds,retreat,dissolve);
    glints(seconds);
    if (t<1.6) {
      // Keep the type legible against the reflective snow.
      const shadow=ctx.createLinearGradient(0,height*.61,0,height);
      shadow.addColorStop(0,'#010b1800');
      shadow.addColorStop(.5,'#010b186b');
      shadow.addColorStop(1,'#010b1800');
      ctx.globalAlpha=1-ease(t/1.6);
      ctx.fillStyle=shadow;
      ctx.fillRect(0,height*.61,width,height*.39);
    }
    const p=retreat;
    const distance=1+Math.pow(p,1.45)*8+ease((t-.65)/2.3)*.15;
    const pose=journey(p);
    const flutter=Math.sin(seconds*1.1)*3*(1-p);
    const x=pose.x, y=pose.y+flutter+Math.sin(ease((t-.4)/4.9)*Math.PI)*heroScale*9;
    const scale=heroScale/distance;
    const angled=(-.037+.006*Math.sin(.83*seconds))*(1-p)+pose.bank*ease(p*9);
    ctx.save();ctx.globalCompositeOperation='screen';
    if(!reduced.matches){
      ctx.strokeStyle='#ffdda7';ctx.lineWidth=1.1;ctx.beginPath();for(let i=72;i>=0;i--){const trail=journey(Math.max(0,p-i*.0045));ctx.lineTo(trail.x,trail.y);}ctx.globalAlpha=.13*ease(flight*8);ctx.stroke();
      for(let i=0;i<72;i++){const t=Math.max(0,p-i*.0045),trail=journey(t),fade=1-i/72;dot(trail.x+Math.sin(i*2.4+seconds)*3*(1-fade),trail.y+Math.cos(i*1.8+seconds)*3*(1-fade),.6+fade*2,fade*fade*.32*ease(flight*8));}
    }ctx.restore();
    wishFilaments(x,y,scale,p,seconds,false);
    if (dissolve<1) envelope(x,y,scale,angled,1-dissolve,p,seconds,t);
    wishFilaments(x,y,scale,p,seconds,true);

    if (t>=dust) {
      ctx.save();
      ctx.globalCompositeOperation='screen';
      const gather=ease((t-dust-.45)/(handoff-dust+.12));
      const spread=.4+Math.sin(gather*Math.PI)*.6;
      const extent=Math.min(373, height*.39, width*.46)*spread*(1-gather);
      for(const mote of dustField) {
        const a=mote.angle+gather*12*mote.r;
        const r=mote.r*extent;
        const light=dissolve*(.68+.32*Math.sin(mote.phase+seconds*2));
        dot(x+Math.cos(a)*r,y+Math.sin(a)*r*.51-r*.17,.41+mote.r*1.9,light);
      }
      const r=68+gather*94;
      ctx.globalAlpha=dissolve*.8;
      disc(ctx,x,y,r,gradient(ctx.createRadialGradient(x,y,0,x,y,r),['#fff2cdbf','#ffc6704f','#ff8e1000']));
      ctx.restore();
    }
    ctx.globalAlpha=1;
  };
}
