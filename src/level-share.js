// A level link identifies the playable and starting board, independent of local progress.
function installLevelShare(button, currentLevel, officialPage) {
  const panel = document.querySelector('#share-panel');
  const field = panel.querySelector('input');
  const close = panel.querySelector('button');
  close.onclick = () => panel.close();
  const original = button.textContent;
  let timer;
  button.onclick = async () => {
    const url = new URL(location.protocol.startsWith('http') ? location.href : officialPage);
    url.search = '';
    url.hash = 'level-' + currentLevel();
    try {
      if (navigator.share) {
        await navigator.share({title: document.title, url: url.href});
        return;
      }
      await navigator.clipboard.writeText(url.href);
      button.textContent = 'Copied ✓';
      clearTimeout(timer);
      timer = setTimeout(() => { button.textContent = original; }, 1600);
    } catch (error) {
      if (error?.name === 'AbortError') return;
      field.value = url.href;
      panel.showModal();
      field.focus();
      field.select();
    }
  };
}
