const featured = JSON.parse(document.querySelector('#features').textContent);
const feature = document.querySelector('.feature');
const screen = document.querySelector('#feature-screen');
const art = document.querySelector('#feature-art');
const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
const easing = 'cubic-bezier(.22,1,.36,1)';
function animate(element, frames, duration, delay = 0) {
  if (!motion.matches || !element.animate) return null;
  return element.animate(frames, { duration, delay, easing, fill: 'backwards' });
}
let selected = 0;
function tune(index) {
  const previous = selected;
  selected = (index + featured.length) % featured.length;
  if (selected === previous) return;
  const direction = index < previous ? -1 : 1;
  screen.querySelector('.outgoing')?.remove();
  if (motion.matches && art.complete && art.naturalWidth) {
    const old = art.cloneNode();
    old.removeAttribute('id');
    old.className = 'outgoing';
    screen.append(old);
    const reveal = animate(old, [{clipPath:'inset(0)'}, {clipPath: direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)'}], 430);
    if (reveal) reveal.onfinish = () => old.remove();
    else old.remove();
  }
  feature.style.setProperty('--feature-wash', ['#dcd4ff', '#f6dfb5', '#bbdeef'][selected]);
  const game = featured[selected];
  document.querySelector('#feature-title').textContent = game.title;
  document.querySelector('#feature-description').textContent = game.desc;
  art.src = game.art;
  animate(art, [{transform:'scale(1.05)'}, {transform:'scale(1)'}], 540);
  for (const [i, el] of ['#feature-title','#feature-description'].entries()) {
    const node = document.querySelector(el);
    node.getAnimations?.().forEach(effect => effect.cancel());
    animate(node, [{opacity:.25, transform:'translateY(12px)'}, {opacity:1, transform:'none'}], 330, i*35);
  }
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
    const before = new Map();
    cards.forEach(card => {
      if (!card.hidden) before.set(card, card.getBoundingClientRect());
      card.getAnimations?.().forEach(a=>a.cancel());
    });
    const group = button.dataset.filter;
    filters.forEach(other => other.setAttribute('aria-pressed', button === other));
    let shown = 0;
    cards.forEach(card => {
      card.hidden = group !== 'All' && group !== card.dataset.group;
      if (!card.hidden) shown++;
    });
    const visible = [...cards].filter(card => !card.hidden);
    const positions = visible.map(card => card.getBoundingClientRect());
    visible.forEach((card,i) => {
      const old = before.get(card), now = positions[i];
      if (now.bottom < 0 || now.top > innerHeight + 40) return;
      const from = old ? {transform:'translate('+ (old.left-now.left)+'px,'+(old.top-now.top)+'px)'} : {opacity:.35,transform:'translateY(14px) scale(.98)'};
      animate(card,[from,{opacity:1,transform:'none'}],350,old?0:Math.min(i,5)*24);
    });
    document.querySelector('#count').textContent = shown + (shown === 1 ? ' game' : ' games');
  };
});
// A short, finite entrance when art enters the viewport. The links remain interactive.
if ('IntersectionObserver' in window && motion.matches) {
  const observer = new IntersectionObserver(entries => {
    let delay = 0;
    for (const entry of entries) if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      animate(entry.target.querySelector('.art'), [
        {opacity:.6, transform:'translateY(12px) scale(.98)'},
        {opacity:1, transform:'none'}
      ], 390, Math.min(delay++,4)*38);
    }
  }, { threshold:.06 });
  cards.forEach(card=>observer.observe(card));
}
const consoleBody = document.querySelector('.console');
if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
  let frame = 0;
  consoleBody.addEventListener('pointermove', e => {
    if (!motion.matches) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = consoleBody.getBoundingClientRect();
      const x = (e.clientX-bounds.left)/bounds.width;
      const y = (e.clientY-bounds.top)/bounds.height;
      consoleBody.style.setProperty('--rx',(2-y*4)+'deg');
      consoleBody.style.setProperty('--ry',(x*5-2.5)+'deg');
      consoleBody.style.setProperty('--shine-x',(x*100)+'%');
      consoleBody.style.setProperty('--shine-y',(y*100)+'%');
    });
  });
  consoleBody.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    consoleBody.style.removeProperty('--rx');consoleBody.style.removeProperty('--ry');
  });
}
