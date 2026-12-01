const featured = JSON.parse(document.querySelector('#features').textContent);
let selected = 0;
function tune(index) {
  selected = (index + featured.length) % featured.length;
  const game = featured[selected];
  document.querySelector('#feature-title').textContent = game.title;
  document.querySelector('#feature-description').textContent = game.desc;
  document.querySelector('#feature-art').src = game.art;
  document.querySelector('#feature-screen').href = game.url;
  document.querySelector('#feature-screen').setAttribute('aria-label', 'Play ' + game.title);
  document.querySelector('#feature-play').href = game.url;
  document.querySelectorAll('[data-feature]').forEach((button, i) => {
    button.setAttribute('aria-pressed', i === selected);
  });
}
document.querySelectorAll('[data-feature]').forEach((button, i) => {
  button.onclick = () => tune(i);
});
document.querySelector('#previous').onclick = () => tune(selected - 1);
document.querySelector('#next').onclick = () => tune(selected + 1);
const filters = document.querySelectorAll('[data-filter]');
const cards = document.querySelectorAll('.game-card');
filters.forEach(button => {
  button.onclick = () => {
    const group = button.dataset.filter;
    filters.forEach(other => other.setAttribute('aria-pressed', button === other));
    let shown = 0;
    cards.forEach(card => {
      card.hidden = group !== 'All' && group !== card.dataset.group;
      if (!card.hidden) shown++;
    });
    document.querySelector('#count').textContent = shown + (shown === 1 ? ' game' : ' games');
  };
});
