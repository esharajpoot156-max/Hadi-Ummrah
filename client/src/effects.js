// Edge light follows the cursor
document.addEventListener('pointermove', (e) => {
  const card = e.target.closest?.('.card');
  if (!card) return;
  const box = card.getBoundingClientRect();
  card.style.setProperty('--mx', `${e.clientX - box.left}px`);
  card.style.setProperty('--my', `${e.clientY - box.top}px`);
});

// Click spark and click wave
function add(className, x, y, angle = 0) {
  const el = document.createElement('i');
  el.className = className;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.setProperty('--a', `${angle}deg`);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 650);
}

document.addEventListener('pointerdown', (e) => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  add('wave', e.clientX, e.clientY);
  for (let n = 0; n < 8; n++) add('spark', e.clientX, e.clientY, n * 45);
});