export function createAudio(settings, controls) {
  if (!settings.path) {
    return { start() {}, element: null };
  }

  const element = new Audio();
  element.preload = 'none';
  element.loop = true;
  element.setAttribute('playsinline', '');
  let context, gain, toggle, mute;
  let faded = false;

  function button(paths) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">' + paths + '</svg>';
    controls.append(b);
    return b;
  }

  function label(b, action) {
    b.title = action;
    b.setAttribute('aria-label', action);
  }

  function update() {
    const playing = !element.paused && !element.error;
    toggle.classList.toggle('playing', playing);
    mute.classList.toggle('muted', element.muted);
    label(toggle, element.error ? 'Retry music' : playing ? 'Pause music' : 'Play music');
    label(mute, element.muted ? 'Unmute music' : 'Mute music');
  }

  function play() {
    if (element.error) element.load();
    context?.resume().catch(() => element.pause());
    element.play().catch(update);
  }

  function fadeIn() {
    if (faded) return;
    faded = true;
    if (gain) {
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(settings.volume, context.currentTime + 2.6);
    } else {
      const startTime = performance.now();
      function step(now) {
        const progress = Math.min(1, Math.max(0, (now - startTime) / 2600));
        element.volume = settings.volume * progress;
        if (progress < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }
  }

  // Keep resume() and play() in the original user gesture, including on iOS.
  function start() {
    if (toggle) return;
    controls.classList.add('piano');
    toggle = button('<path d="M8 5L19 12 8 19Z"/><g><path d="M9 6V18"/><path d="M15 6V18"/></g>');
    mute = button('<path d="M3 9H7L12 5V19L7 15H3Z"/><path d="M15 9Q18 12 15 15M18 6Q24 12 18 18"/><path d="M16 10L21 15M16 15L21 10"/>');
    toggle.onclick = () => element.paused || element.error ? play() : element.pause();
    mute.onclick = () => { element.muted = !element.muted; };
    for (const event of ['play', 'pause', 'volumechange', 'error']) {
      element.addEventListener(event, update);
    }
    element.addEventListener('playing', fadeIn);
    update();
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
      context.createMediaElementSource(element).connect(gain);
    } catch {
      context?.close();
      context = gain = null;
      element.volume = 0;
    }
    element.src = settings.path;
    play();
  }
  function volume(value){
    if(value!==undefined){
      settings.volume=value;
      if(gain){
        gain.gain.cancelScheduledValues(context.currentTime);
        gain.gain.setTargetAtTime(value,context.currentTime,.03);
      }else element.volume=value;
    }
    return settings.volume;
  }
  return { start, element, volume };
}
