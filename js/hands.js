// Hand poses and timing adapted from Winter Reverie.
const vision = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3';
const model = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const actions = { scatter: 'Scatter the stars', gather: 'Bring back the tree', rotate: 'Rotate', grab: 'Select a photo' };
const shapes = { open: 'Open palm', fist: 'Fist', v: 'V sign', pinch: 'Pinch', rock: 'Index and little finger' };
const defaults = { scatter: 'open', gather: 'fist', rotate: 'v', grab: 'pinch' };
const bindingKey = 'neelam.winter.gestures.v1';

function configureGestures(panel) {
  const box = panel.querySelector('details');
  const bindings = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(bindingKey));
    const values = Object.keys(actions).map(action => saved?.[action]);
    if (values.every(v => Object.hasOwn(shapes, v)) && new Set(values).size === values.length) {
      for (const key in actions) bindings[key] = saved[key];
    }
  } catch { /* Preferences are optional. */ }
  const fields = {};
  function sync(save = true) {
    for (const key in actions) fields[key].value = bindings[key];
    const {scatter, gather, rotate, grab} = bindings;
    const hints = panel.querySelectorAll('p');
    hints[0].textContent = scatter === 'open' && gather === 'fist' && rotate === 'v'
      ? 'Open your palm to scatter the stars. Make a fist to bring the tree back. Move a V sign to rotate.'
      : ['scatter', 'gather', 'rotate'].map(key => shapes[bindings[key]] + ' · ' + actions[key]).join('   /   ');
    hints[1].textContent = 'Among the stars, point to leave a trail. ' + (grab === 'pinch'
      ? 'Pinch a photo to open it, pinch it again for the next one, or pinch the sky to go back.'
      : 'Select a photo with your chosen gesture. Repeat for the next photo, or select the sky to go back.');
    if (!save) return;
    try { localStorage.setItem(bindingKey, JSON.stringify(bindings)); } catch {}
  }
  for (const key in actions) {
    const row = document.createElement('label');
    const select = fields[key] = document.createElement('select');
    for (const shape in shapes) select.add(new Option(shapes[shape], shape));
    select.onchange = () => {
      const other = Object.keys(actions).find(k => bindings[k] === select.value);
      if (other) bindings[other] = bindings[key];
      bindings[key] = select.value;
      sync();
    };
    row.append(actions[key], select);
    box.append(row);
  }
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.textContent = 'Restore default gestures';
  reset.onclick = () => { Object.assign(bindings, defaults); sync(); };
  box.append(reset);
  sync(false);
  return {bindings,reset:reset.onclick};
}

function makeTracker(api, bindings, cursor) {
  let candidate, start, startMode, done, lastX, lastY;
  let release = 0, pinching = false, protect = 0, cooldown = 0;
  const distance = (a,b) => Math.hypot(a.x - b.x, a.y - b.y);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return (lm, now) => {
    if (!lm) {
      candidate = null;
      pinching = false;
      release = 0;
      cursor.hidden = true;
      protect = now + 900;
      return;
    }
    const mode = api.mode();
    const palm = Math.max(.035, distance(lm[5], lm[17]));
    const ratio = distance(lm[4], lm[8]) / palm;
    const reach = distance(lm[8], lm[0]) > distance(lm[6], lm[0]) * 1.04;
    // Folded fingers can also touch the thumb. Release a pinch when the index folds.
    const closed = ratio < (pinching ? .72 : .48) && reach;
    if (closed) release = 0;
    else if (pinching && !release) release = now;
    pinching = closed || (pinching && now - release < 100);
    if (pinching || (reach && ratio < .85)) protect = now + 900;
    const fingers = [8,12,16,20].map(i => distance(lm[i], lm[0]) > distance(lm[i-2], lm[0]) * 1.15);
    const count = fingers.filter(Boolean).length;
    const v = count === 2 && fingers[0] && fingers[1] && distance(lm[8], lm[12]) / palm > .35;
    const rock = count === 2 && fingers[0] && fingers[3];
    const fist = !count && now > protect && distance(lm[4], lm[9]) / palm < 1.35;
    const shape = pinching ? 'pinch' : v ? 'v' : rock ? 'rock' : count >= 3 ? 'open' : fist ? 'fist' : null;
    const point = mode === 'SCATTER' && !pinching && count === 1 && fingers[0];
    const action = point ? 'wand' : Object.keys(bindings).find(k => bindings[k] === shape);
    const x = innerWidth * (1 - (pinching ? (lm[4].x + lm[8].x) / 2 : lm[8].x));
    const y = innerHeight * (pinching ? (lm[4].y + lm[8].y) / 2 : lm[8].y);
    cursor.hidden = false;
    cursor.style.left = x + 'px';
    cursor.style.top = y + 'px';
    cursor.dataset.pose = action || '';
    cursor.textContent = action === 'wand' ? '✦' : '✧';
    if (candidate !== action) {
      candidate = action;
      start = now;
      startMode = mode;
      done = false;
      lastX = null;
    }
    const held = now - start;
    if (done || now < cooldown || mode !== startMode) return;
    if ((action === 'scatter' && held >= 350) || (action === 'gather' && held >= 500)) {
      if (mode !== (action === 'scatter' ? 'SCATTER' : 'TREE')) api[action]();
      cooldown = now + 350;
      done = true;
    } else if (action === 'grab' && held >= 100 && mode !== 'TREE') {
      // A miss can still acquire a photo. A recognised pinch fires only once.
      done = api.pinch(x, y) !== false;
      cooldown = now + (done ? 220 : 120);
    } else if (action === 'rotate' && held >= 250) {
      const px = (1 - lm[9].x) * innerWidth, py = lm[9].y * innerHeight;
      if (lastX !== null) {
        const dx = px - lastX, dy = py - lastY;
        if (Math.abs(dx) + Math.abs(dy) > 2 && Math.abs(dx) < 120 && Math.abs(dy) < 120) api.rotate(.7 * dx, .7 * dy);
      }
      lastX = px;
      lastY = py;
    } else if (point && held >= 180 && !reduced.matches) {
      const star = cursor.cloneNode(true);
      star.className = 'hand-trail';
      document.body.append(star);
      star.animate([{ opacity: .8 }, { transform: 'translate(-50%, 130%) scale(.2)', opacity: 0 }], 750)
        .finished.then(() => star.remove());
    }
  };
}

export function createHands(host, api) {
  const panel = document.createElement('div');
  panel.className = 'hands-panel';
  panel.innerHTML = `
    <p></p><p></p>
    <details><summary>Customise gestures</summary></details>
    <p class="hands-privacy">Your camera is only used for hand gestures. Everything is processed on your device. No photos or videos are uploaded or saved.</p>
    <button type="button">Enable Hand Gestures</button>
    <label><input type="checkbox" checked> Show camera preview</label>
    <p role="status"></p>`;
  host.append(panel);
  const {bindings,reset} = configureGestures(panel);
  const toggle = panel.querySelector('.hands-privacy + button');
  const preview = panel.querySelector('input');
  const status = panel.querySelector('[role=status]');
  const dock = document.createElement('div');
  const cursor = document.createElement('span');
  dock.className = 'hands-dock';
  dock.innerHTML = `<video muted playsinline disablepictureinpicture aria-hidden="true"></video>
    <button type="button" aria-label="Stop camera">Stop camera</button>`;
  const video = dock.querySelector('video');
  cursor.className = 'hand-pointer';
  cursor.setAttribute('aria-hidden', 'true');
  dock.hidden = cursor.hidden = true;
  document.body.append(dock, cursor);
  preview.onchange = () => { video.hidden = !preview.checked; };
  let session;
  function stop() {
    if (!session) return;
    const s = session;
    session = null;
    clearTimeout(s.timeout);
    cancelAnimationFrame(s.frame);
    s.stream?.getTracks().forEach(track => track.stop());
    video.pause();
    video.srcObject = null;
    dock.hidden = cursor.hidden = true;
    toggle.textContent = 'Enable Hand Gestures';
    status.textContent = 'Camera off.';
    try { s.task?.close(); } catch { /* The tracking context may already be gone. */ }
  }
  async function enable() {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      status.textContent = 'Camera unavailable. Try opening the secure link in Safari or Chrome.';
      return;
    }
    const s = session = {};
    const fail = message => {
      if (s !== session) return;
      stop();
      status.textContent = message;
      if (!host.getClientRects().length) api.notify('Camera off', message);
    };
    toggle.textContent = 'Cancel';
    status.textContent = 'Waiting for camera permission…';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: {ideal: 640}, height: {ideal: 480}, frameRate: {ideal: 24} },
        audio: false
      });
      if (s !== session) return stream.getTracks().forEach(track => track.stop());
      s.stream = stream;
      if (document.hidden) return stop();
      stream.getTracks().forEach(track => track.onended = () => fail('Camera disconnected. You can still tap or drag.'));
      dock.hidden = false;
      toggle.textContent = 'Stop camera';
      video.srcObject = stream;
      s.timeout = setTimeout(() => fail('Hand tracking took too long. Please try again.'), 90000);
      await video.play();
      if (s !== session) return;
      status.textContent = 'Loading hand tracking…';
      const { FilesetResolver, HandLandmarker } = await import(vision + '/vision_bundle.mjs');
      if (s !== session) return;
      const wasm = await FilesetResolver.forVisionTasks(vision + '/wasm');
      if (s !== session) return;
      const create = delegate => HandLandmarker.createFromOptions(wasm, {
        baseOptions: { modelAssetPath: model, delegate },
        runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: .6, minTrackingConfidence: .65
      });
      let task;
      try { task = await create('GPU'); }
      catch {
        if (s !== session) return;
        task = await create('CPU');
      }
      if (s !== session) return task.close();
      clearTimeout(s.timeout);
      s.task = task;
      status.textContent = 'Camera on. Hold one hand in view.';
      api.closePanel();
      api.notify('Hand gestures on', 'Scatter the stars · ' + shapes[bindings.scatter]);
      const track = makeTracker(api, bindings, cursor);
      let last = 0, time = -1;
      function frame(now) {
        if (s !== session) return;
        if (now - last > 66 && video.readyState >= 2 && time !== video.currentTime) {
          time = video.currentTime;
          last = now;
          try {
            const hand = api.busy() ? null : task.detectForVideo(video, now).landmarks[0];
            track(hand, now);
          } catch { return fail('Hand tracking stopped. You can still tap or drag.'); }
        }
        s.frame = requestAnimationFrame(frame);
      }
      s.frame = requestAnimationFrame(frame);
    } catch (error) {
      if (s.stream) fail('Hand tracking could not load. Check your connection and try again.');
      else if (error.name === 'NotAllowedError') fail('Camera permission was declined. You can still tap or drag.');
      else fail('No camera available. You can still tap or drag.');
    }
  }
  toggle.onclick = () => session ? stop() : enable();
  dock.querySelector('button').onclick = stop;
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden && session?.stream) stop(); });
  return { stop, reset };
}
