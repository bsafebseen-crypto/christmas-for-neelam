const storageKey = 'neelam.wonderland.decorations.v1';
const palettes = [
  ['Classic Christmas', '#9e182b', '#ffbb32', '#ffcb45', 1],
  ['Winter Elegance', '#82a7db', '#c9eaff', '#fff8ea', .72],
  ['Golden Christmas', '#c68630', '#ffda8a', '#fff2c4', .85],
  ["Neelam's Special", '#fa388c', '#ffda8a', '#fff6e3', 1.18]
];
const fireworks = [
  ['Champagne Gold', '#ffca60'], ['Silver White', '#dbeaff'],
  ['Christmas Red', '#ff4142'], ['Festive Green', '#61f5a7'], ["Neelam's Pink", '#ff4fbe']
];
const games = ['Catch a Falling Star', 'Light Up the Sky', 'Decorate Your Tree', 'Make a Christmas Wish'];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

function palette(index) {
  const [, ball, ribbon, star, twinkle] = palettes[index];
  return {ball, ribbon, star, twinkle};
}

export function createGames(api) {
  const root = document.createElement('section');
  root.id = 'christmas-fun';
  root.hidden = true;
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="fun-stage"></div>
    <button class="fun-exit" aria-label="Exit game">Exit <span aria-hidden="true">×</span></button>`;
  document.body.append(root);
  const find = selector => root.querySelector(selector);
  const all = selector => root.querySelectorAll(selector);
  const stage = find('.fun-stage'), canvas = find('canvas'), ctx = canvas.getContext('2d');
  let mode = -1, time = 0, last = 0, width = 0, height = 0;
  let collected = 0, colour = 0, pinkShown = false, saved, flight;
  const rockets = [], stars = [];
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data && [data.ball, data.ribbon, data.star].every(c => /^#[a-f0-9]{6}$/i.test(c))
        && Number.isFinite(data.twinkle) && data.twinkle >= 0 && data.twinkle <= 2)
      saved = {ball:data.ball, ribbon:data.ribbon, star:data.star, twinkle:data.twinkle};
  } catch { /* Private browsing may not provide storage. */ }
  if (saved) api.decorate({...saved});

  function restore() {
    saved = palette(0);
    api.decorate({...saved});
    try { localStorage.removeItem(storageKey); }
    catch { api.notify('Original colours restored', 'This change applies to this visit only.'); }
  }
  function clearWish() {
    const input = find('textarea');
    if (input) input.value = '';
  }
  window.addEventListener('pagehide', clearWish);
  function stop() {
    if (mode < 0) return;
    if (mode === 0) api.collected(0);
    if (mode === 2) api.decorate({...saved});
    clearWish();
    rockets.length = stars.length = 0;
    flight = null;
    mode = -1;
    stage.replaceChildren();
    root.hidden = true;
    ctx.clearRect(0, 0, width, height);
    api.exit();
  }
  find('.fun-exit').onclick = stop;
  root.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape') stop();
    if (e.key !== 'Tab') return;
    const controls = all('button:not([hidden]),input,textarea,select');
    const first = controls[0], end = controls[controls.length-1];
    if (e.shiftKey && (e.target === first || e.target === root)) { e.preventDefault(); end.focus(); }
    else if (!e.shiftKey && e.target === end) { e.preventDefault(); first.focus(); }
  };
  function start(index) {
    if (mode >= 0) stop();
    api.enter();
    mode = index;
    root.dataset.game = index;
    root.hidden = false;
    root.setAttribute('aria-label', games[index]);
    time = last = 0;
    resize();
    [catchStars, lightSky, decorate, wish][index]();
    root.tabIndex = -1;
    root.focus({preventScroll:true});
  }

  function catchStars() {
    collected = 0;
    stars.length = 0;
    api.collected(0);
    stage.innerHTML = `<header><h2>${games[0]}</h2><div class="fun-count" role="status"></div></header>
      <p class="fun-caption">Tap five golden stars to light up the tree.</p>`;
    const counter = find('.fun-count');
    function score() {
      counter.textContent = '★'.repeat(collected) + '☆'.repeat(5 - collected);
      counter.setAttribute('aria-label', collected + ' of 5 stars collected');
    }
    score();
    for (let i = 0; i < 3; i++) {
      const target = document.createElement('button');
      target.className = 'fun-star';
      target.setAttribute('aria-label', 'Catch a golden star');
      target.innerHTML = '<svg aria-hidden="true" viewBox="0 0 50 50"><path fill="#ffc752" stroke="#fff5c1" d="M25 1L32 17L49 19L36 31L40 48L25 39L10 48L14 31L1 19L18 17Z"/><path fill="#fff5c1" d="M25 1L25 26L18 17ZM1 19L25 26L14 31ZM10 48L25 26L25 39ZM40 48L25 26L36 31ZM49 19L25 26L32 17Z"/></svg>';
      const star = {target, lane:i, progress:.1 + .31*i};
      stars.push(star);
      stage.append(target);
      target.onclick = () => {
        burst(star.x, star.y, '#ffe6a2', true);
        api.collected(++collected);
        score();
        if (collected < 5) {
          star.progress = reduce.matches ? Math.random() : -.075;
          star.origin = undefined;
          root.focus({preventScroll:true});
          star.target.hidden = true;
          return;
        }
        for (const s of stars) s.target.remove();
        stars.length = 0;
        api.celebrate();
        find('.fun-caption').remove();
        const win = document.createElement('div');
        win.className = 'fun-result';
        win.innerHTML = `<h2>Five stars collected!</h2><p>May every one of your Christmas wishes come true.</p>
          <button class="fun-gold">Play again</button>`;
        stage.append(win);
        win.querySelector('button').onclick = catchStars;
        win.querySelector('button').focus({preventScroll:true});
      };
    }
    moveStars(0);
  }
  function moveStars(dt) {
    for (const s of stars) {
      if (s.origin === undefined || s.progress >= 1) {
        s.origin = .38 + .33*Math.random();
        s.speed = .115 + .05*Math.random();
        if (s.progress >= 1) s.progress = -.08;
      }
      if (!reduce.matches && document.activeElement !== s.target) s.progress += dt*s.speed;
      s.target.hidden = s.progress < 0;
      s.x = 30 + (width - 60)*(s.lane + s.origin - .31*s.progress)/3;
      s.y = Math.min(130, height*.32) + (height - Math.min(130, height*.32) - 86)*s.progress;
      s.target.style.transform = `translate3d(${s.x-30}px,${s.y-30}px,0)`;
    }
  }

  function lightSky() {
    stage.innerHTML = `<header><h2>${games[1]}</h2><p>Tap the sky to set off fireworks.</p></header>
      <button class="fun-sky" aria-label="Set off fireworks"></button>
      <div class="fun-palette"><p aria-live="polite"></p>${fireworks.map(([name,c]) =>
        `<button style="--tint:${c}" aria-label="${name}" title="${name}"></button>`).join('')}</div>`;
    const swatches = all('.fun-palette button');
    function select(index) {
      colour = index;
      find('.fun-palette p').textContent = fireworks[index][0];
      swatches.forEach((button,i) => button.setAttribute('aria-pressed', i === index));
      if (index === 4 && !pinkShown) {
        pinkShown = true;
        api.notify("That pink looks familiar, doesn't it? 😉", '');
      }
    }
    swatches.forEach((button,i) => button.onclick = () => select(i));
    select(colour);
    find('.fun-sky').onclick = e => {
      burst(e.detail ? e.clientX : width/2, e.detail ? e.clientY : .35*height, fireworks[colour][1]);
    };
  }

  function decorate() {
    saved = {...api.decoration()};
    let settings = {...saved};
    stage.innerHTML = `<div class="fun-editor"><h2>${games[2]}</h2>
      <select aria-label="Decoration theme">${palettes.map(([label],i) => `<option value="${i}">${label}</option>`).join('')}
        <option value="" disabled>My own colours</option></select>
      <div class="fun-colours">${[['ball','Baubles'],['ribbon','Fairy lights'],['star','Star']].map(([key,name]) =>
        `<label><input type="color" name="${key}"><span>${name}</span></label>`).join('')}</div>
      <label class="fun-speed">Twinkle speed<input type="range" name="twinkle" min="0" max="2" step=".01"></label>
      <div class="fun-actions"><button class="fun-gold">Save My Tree</button><button>Restore Original</button></div></div>`;
    const theme = find('select');
    function show() {
      const index = palettes.findIndex(([,a,b,c,d]) =>
        a === settings.ball && b === settings.ribbon && c === settings.star && d === settings.twinkle);
      theme.value = index < 0 ? '' : index;
      all('input').forEach(input => input.value = settings[input.name]);
    }
    show();
    theme.onchange = () => {
      settings = palette(Number(theme.value));
      api.decorate({...settings});
      show();
    };
    all('input').forEach(input => input.oninput = () => {
      settings[input.name] = input.type === 'range' ? input.valueAsNumber : input.value;
      theme.value = '';
      api.decorate({...settings});
    });
    find('.fun-gold').onclick = () => {
      saved = {...settings};
      try {
        localStorage.setItem(storageKey, JSON.stringify(saved));
        api.notify('Your tree is saved', 'Only on this device.');
      } catch { api.notify('Your tree is ready', 'The colours will last for this visit only.'); }
    };
    find('.fun-actions button:last-child').onclick = () => {
      restore();
      settings = {...saved};
      show();
    };
  }

  function wish() {
    stage.innerHTML = `<div class="fun-wish">
      <div aria-hidden="true">✧　★　✧</div><h2>${games[3]}</h2>
      <p>Close your eyes, make a wish,<br>and send it to the stars.</p>
      <textarea aria-label="Your wish (optional)" placeholder="Your wish (optional)" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off"></textarea>
      <small>Your words stay here and vanish when you leave this card.</small>
      <button>Send My Wish to the Stars</button></div>`;
    find('.fun-wish button').onclick = () => {
      // The words are never read, even when the star takes flight.
      clearWish();
      stage.replaceChildren();
      find('.fun-exit').focus({preventScroll:true});
      flight = {...api.star(), start:time};
      api.wish();
    };
  }

  function resize() {
    if (root.clientWidth === width && root.clientHeight === height) return;
    width = root.clientWidth;
    height = root.clientHeight;
    const scale = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
  }
  function glow(x,y,r,c,alpha) {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0, c);
    gradient.addColorStop(1, c+'00');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gradient;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function burst(x,y,c,small=false) {
    if (rockets.length >= 5) rockets.shift();
    const speed = small ? 76 : Math.min(300, width*.46, height*.42);
    const particles = Array.from({length:small?22:86},(_,i) => {
      const angle = i*2.4, v = speed*Math.sqrt(Math.random());
      return {vx:v*Math.cos(angle), vy:v*Math.sin(angle), life:.65 + Math.random()*.55};
    });
    rockets.push({x,y,c,particles,start:time,rise:small || reduce.matches ? 0 : .47,small});
  }
  function drawBurst(r) {
    const age = time-r.start-r.rise, {x,y,c} = r;
    if (age < 0) {
      const fly = -age/r.rise;
      const ry = y + Math.max(44,height*.92-y)*fly*fly;
      const rx = x + 28*fly;
      glow(rx,ry,19,c,.85);
      ctx.fillStyle = '#fff4bf';
      for (let i=0;i<15;i++) {
        ctx.globalAlpha = 1-i/15;
        ctx.fillRect(rx+i*1.1,ry+i*(1+fly*4),2,3);
      }
      return;
    }
    const t = age/(r.small ? .66 : 1.5);
    glow(x,y,r.small ? 48 : Math.min(width*.4,182),c,.66*Math.exp(-t*4));
    const gravity = r.small ? 58 : 96;
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.6;
    ctx.fillStyle = '#fff9e3';
    const a = reduce.matches ? .35 : t, b = Math.max(0,a-.116);
    const run = (1-Math.exp(-2*a))*.8, tail = (1-Math.exp(-2*b))*.8;
    for (const p of r.particles) {
      if (t > p.life) continue;
      const tx = x + p.vx*run, ty = y + p.vy*run + gravity*a*a;
      const sx = x + p.vx*tail, sy = y + p.vy*tail + gravity*b*b;
      const light = (1-(t/p.life)**2)*(.86+.14*Math.cos(p.vx+t*30));
      ctx.globalAlpha = light*.34;
      ctx.beginPath();
      ctx.moveTo(sx,sy);
      ctx.lineTo(tx,ty);
      ctx.stroke();
      ctx.globalAlpha = light;
      ctx.beginPath();
      ctx.moveTo((sx+tx)*.5,(sy+ty)*.5);
      ctx.lineTo(tx,ty);
      ctx.stroke();
      ctx.fillRect(tx-.75,ty-.75,1.5,1.5);
    }
  }
  function drawWish() {
    const u = (time-flight.start)/(reduce.matches ? .55 : 2.35);
    if (u >= 1) {
      stop();
      api.notify('Your wish is among the stars now.', 'May something wonderful come your way in 2027.');
      return;
    }
    for (let i=80; i>=0; i--) {
      const t = u-i*.004;
      if (t < 0 || (reduce.matches && i)) continue;
      const x = flight.x + (reduce.matches ? 0 : Math.sin(4*t)*width*.09) + Math.cos(i*2.4)*i*.21;
      const y = flight.y*(reduce.matches ? 1 : 1-.96*t) + Math.sin(i*2.4)*i*.17;
      const alpha = (1-i/81)*Math.min(1,(1-u)*4);
      if (!i) {
        glow(x,y,56,'#ffbe3d',alpha);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#fff0a9';
        ctx.textAlign = 'center';
        ctx.font = '36px Georgia, serif';
        ctx.fillText('★',x,y+12);
      } else {
        ctx.fillStyle = '#ffda7c';
        ctx.globalAlpha = alpha*(.6+.4*Math.cos(t*16+i));
        ctx.fillRect(x,y,2.6,2.6);
      }
    }
  }
  function tick(now) {
    if (mode < 0) return;
    const dt = last ? Math.min(.15, Math.max(0,(now-last)/1000)) : 0;
    last = now;
    time += dt;
    resize();
    if (mode === 0) moveStars(dt);
    if (!flight && !rockets.length) return;
    ctx.clearRect(0,0,width,height);
    ctx.globalCompositeOperation = 'lighter';
    for (let i=rockets.length-1;i>=0;i--) {
      const r = rockets[i];
      if (time-r.start > (r.small ? .82 : 2.3)) rockets.splice(i,1);
      else drawBurst(r);
    }
    if (flight) drawWish();
  }
  return {start, stop, tick, restore, get active() { return mode >= 0; }};
}
