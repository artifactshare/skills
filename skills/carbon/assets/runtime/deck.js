/* 16:9 deck shared by the design-system skills: one slide at a time above 768px, scaled from its
   1280x720 design size; every slide stacked on a phone. Keys: arrows, PageUp/PageDown, Space,
   Home, End. #3 opens slide 3. `p` is the skill's class prefix (cj, fj). */
function cjDeck(p) {
  const deck = document.querySelector(`.${p}-deck`);
  const slides = Array.from(document.querySelectorAll(`.${p}-slide`));
  if (!deck || !slides.length) return;
  const counter = document.querySelector('[data-slide-counter]');
  const bar = document.querySelector('[data-slide-progress]');
  const track = bar?.closest('[role="progressbar"]');
  const wide = window.matchMedia('(min-width: 48.0625rem)');
  let index = 0;

  const fit = () => {
    const stage = deck.getBoundingClientRect();
    const scale = Math.min(stage.width / 1280, stage.height / 720);
    deck.style.setProperty(`--${p}-scale`, String(Math.max(0.1, scale)));
  };

  const show = (next) => {
    index = Math.max(0, Math.min(slides.length - 1, next));
    slides.forEach((slide, i) => {
      slide.classList.toggle(`${p}-slide--current`, i === index);
      slide.setAttribute('aria-hidden', String(i !== index && wide.matches));
    });
    if (counter) counter.textContent = `${index + 1} / ${slides.length}`;
    if (bar) bar.style.transform = `scaleX(${(index + 1) / slides.length})`;
    track?.setAttribute('aria-valuenow', String(index + 1));
    if (location.hash !== `#${index + 1}`) history.replaceState(null, '', `#${index + 1}`);
  };

  document.addEventListener('keydown', (e) => {
    if (!wide.matches || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select'))) return;
    const moves = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 };
    if (e.key in moves) show(index + moves[e.key]);
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1);
    else return;
    e.preventDefault();
  });
  document.querySelector('[data-slide-prev]')?.addEventListener('click', () => show(index - 1));
  document.querySelector('[data-slide-next]')?.addEventListener('click', () => show(index + 1));
  window.addEventListener('hashchange', () => show(Number.parseInt(location.hash.slice(1), 10) - 1 || 0));
  window.addEventListener('resize', () => {
    fit();
    show(index);
  });
  fit();
  show(Number.parseInt(location.hash.slice(1), 10) - 1 || 0);
}
