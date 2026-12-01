// Store the current stage per title. A shared level URL also works in a private tab.
const campaignSize = 3;
const campaignKey = 'zymix-arcade.v2.' + document.title;
function readProgress() {
  try { return JSON.parse(localStorage.getItem(campaignKey)) || {}; }
  catch { return {}; }
}
function writeProgress(progress) {
  try { localStorage.setItem(campaignKey, JSON.stringify(progress)); }
  catch { /* The level in the URL still works when browser storage is unavailable. */ }
}
function validStage(value) {
  return Number.isInteger(value) && value >= 1 && value <= campaignSize;
}
const saved = readProgress();
const sharedStage = Number(location.hash.match(/^#level-([1-3])$/)?.[1]);
const campaignLevel = validStage(sharedStage) ? sharedStage : validStage(saved.stage) ? saved.stage : 1;
let completed = Number.isInteger(saved.completed) ? saved.completed & 7 : 0;
function enterStage(stage) {
  writeProgress({stage, completed});
  location.replace('#level-' + stage);
  location.reload();
}
const picker = document.querySelector('#level-picker');
function updatePicker() {
  picker.replaceChildren();
  for (let i=1; i<=campaignSize; i++) {
    const cleared = (completed & (1 << (i-1))) !== 0;
    picker.add(new Option('Level ' + i + ' / ' + campaignSize + (cleared ? ' ✓' : ''), String(i), false, i === campaignLevel));
  }
}
picker.onchange = () => enterStage(Number(picker.value));
updatePicker();
writeProgress({stage:campaignLevel, completed});
function finish(win = true) {
  const dialog = document.querySelector('#result-panel');
  if (dialog.open) return;
  board.inert = actions.inert = true;
  const primary = dialog.querySelector('#advance');
  if (win) {
    completed |= 1 << (campaignLevel-1);
    writeProgress({stage:campaignLevel < campaignSize ? campaignLevel+1 : campaignLevel, completed});
    updatePicker();
  }
  const next = win && campaignLevel < campaignSize ? campaignLevel+1 : campaignLevel;
  document.querySelector('#result').textContent = win ? 'Level '+campaignLevel+' cleared!' : 'Try this level again';
  document.querySelector('#ending').textContent = win ? (completed===7 ? 'You cleared all three levels.' : 'Your level is complete.') : 'Start a fresh attempt on level '+campaignLevel+'.';
  primary.textContent = win && campaignLevel < campaignSize ? 'Play level '+next : 'Replay level '+campaignLevel;
  primary.onclick = () => enterStage(next);
  const replay = dialog.querySelector('#replay');
  replay.hidden = !win || next===campaignLevel;
  replay.onclick = () => enterStage(campaignLevel);
  dialog.oncancel = e => e.preventDefault();
  [...dialog.querySelectorAll('.stage-track i')].forEach((mark,i)=>mark.classList.toggle('cleared',Boolean(completed & 1<<i)));
  if(win)playGameSound('win');
  dialog.showModal();
}
document.querySelector('#restart-stage').onclick = () => enterStage(campaignLevel);

installLevelShare(document.querySelector('#level-share'),()=>campaignLevel,'https://yuojsa.github.io/zymix-playable-arcade/games/'+PAGE_FILE);
