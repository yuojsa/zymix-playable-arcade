for(const icon of document.querySelectorAll('[data-game-icon]')){
  icon.src=document.querySelector('#boot img').src;
}
// Decode a game's two source clips on the first user gesture. Keep gameplay independent
// of audio policy, a muted device, or a browser with unavailable audio output.
let soundOn = true;
try { soundOn = localStorage.getItem('zymix-arcade.sound') !== 'off'; } catch {}
let context;
let decoding;
let activeSound;
const buffers = {};
const soundControl = document.querySelector('#sound-toggle');
function paintSound() {
  soundControl.setAttribute('aria-pressed',String(soundOn));
  soundControl.setAttribute('aria-label',soundOn?'Mute game audio':'Enable game audio');
  soundControl.title=soundControl.getAttribute('aria-label');
}
function prepareAudio() {
  if (!soundOn) return;
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    context ||= new Context();
    if (context.state==='suspended') context.resume().catch(()=>{});
    decoding ||= Promise.all(Object.entries(GAME_AUDIO).map(async ([name,data])=>{
      const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
      buffers[name]=await context.decodeAudioData(bytes.buffer);
    })).catch(()=>{});
  } catch {}
}
document.addEventListener('pointerdown',prepareAudio,{once:true,capture:true});
document.addEventListener('keydown',prepareAudio,{once:true,capture:true});
function playGameSound(name) {
  if (!soundOn || document.hidden) return;
  prepareAudio();
  function play(){
    if(!soundOn || document.hidden || !buffers[name] || context.state!=='running')return;
    try{
      if(activeSound)activeSound.stop();
      const source=context.createBufferSource(),gain=context.createGain();
      source.buffer=buffers[name];gain.gain.value=name==='win'?.48:.36;
      source.connect(gain);gain.connect(context.destination);source.start();
      activeSound=source;
      source.onended=()=>{source.disconnect();gain.disconnect();if(activeSound===source)activeSound=null};
    }catch{}
  }
  if(buffers[name])play();else if(decoding)decoding.then(play);
}
soundControl.onclick=()=>{
  soundOn=!soundOn;
  if(!soundOn && activeSound)activeSound.stop();
  try{localStorage.setItem('zymix-arcade.sound',soundOn?'on':'off')}catch{}
  paintSound();
  if(soundOn)playGameSound('move');
};
document.addEventListener('visibilitychange',()=>{if(document.hidden && activeSound)activeSound.stop()});
paintSound();
