(() => {
  const root = document.documentElement;
  if (!(root instanceof HTMLHtmlElement) || document.querySelector('glance-scrollbars')) return;

  const THUMB_WIDTH = 130;
  const MIN_THUMB = 33;

  // A zero width hides the vertical bar while keeping the native horizontal bar.
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    html:root {
      scrollbar-width: auto !important;
      scrollbar-color: auto !important;
    }
    html:root::-webkit-scrollbar { width: 0 !important; }
  `);
  document.adoptedStyleSheets.push(sheet);

  const host = document.createElement('glance-scrollbars');
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `
    :host {
      all: initial !important;
      display: block !important;
      position: fixed !important;
      inset: 0 !important;
      z-index: 2147483642 !important;
      pointer-events: none !important;
      user-select: none !important;
    }
    .thumb {
      position: absolute;
      right: 0;
      top: 0;
      width: min(${THUMB_WIDTH}px, 100%);
      box-sizing: border-box;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid black;
      pointer-events: auto;
      touch-action: none;
      cursor: grab;
      will-change: transform;
    }
    .thumb:active { cursor: grabbing; }
    #tsb-toggle-handle-button {
      position: absolute;
      right: 12px;
      top: 60%;
      transform: translateY(-50%);
      box-sizing: border-box;
      width: 36px;
      height: 36px;
      padding: 0;
      background: rgba(0, 0, 0, 0.2);
      color: #f5f5f5;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 50%;
      font: 18px/36px sans-serif;
      text-align: center;
      cursor: pointer;
      pointer-events: auto;
      transition: background 0.2s, color 0.2s, border-color 0.2s;
    }
    #tsb-toggle-handle-button:hover {
      background: rgba(255, 255, 255, 0.15);
      color: #fff;
      border-color: rgba(255, 255, 255, 0.25);
    }
    @media print { :host { display: none !important; } }
  `;

  const toggle = document.createElement('button');
  toggle.id = 'tsb-toggle-handle-button';
  toggle.type = 'button';
  let hidden = false;
  let frame = 0;

  const thumb = document.createElement('div');
  thumb.className = 'thumb';
  shadow.append(style, thumb, toggle);
  let drag = null;
  let height = 0;
  let travel = 0;
  let range = 0;

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    if (thumb.hasPointerCapture(drag.id)) thumb.releasePointerCapture(drag.id);
    drag = null;
  }

  thumb.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    event.preventDefault();
    event.stopPropagation();
    const offset = event.clientY - thumb.getBoundingClientRect().top;
    drag = { id: event.pointerId, fraction: offset / height };
    thumb.setPointerCapture(drag.id);
  });
  thumb.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const position = event.clientY - height * drag.fraction;
    const ratio = Math.max(0, Math.min(1, position / travel));
    window.scrollTo({ top: ratio * range, behavior: 'instant' });
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    thumb.addEventListener(name, endDrag);
  }
  thumb.addEventListener('click', event => event.stopPropagation());

  function draw() {
    frame = 0;
    const viewport = host.clientHeight;
    const extent = document.scrollingElement?.scrollHeight ?? 0;
    range = extent - viewport;
    thumb.hidden = hidden || range <= 0 || viewport < 2;
    if (thumb.hidden) return endDrag();

    height = Math.min(viewport - 1, Math.max(MIN_THUMB, viewport * viewport / extent));
    travel = viewport - height;
    const ratio = Math.max(0, Math.min(1, window.scrollY / range));
    thumb.style.height = height + 'px';
    thumb.style.transform = `translateY(${ratio * travel}px)`;
  }

  function schedule() {
    if (!frame && !hidden) frame = requestAnimationFrame(draw);
  }

  function updateToggle() {
    toggle.textContent = hidden ? '<' : '>';
    toggle.title = hidden ? '显示滚动条' : '隐藏滚动条';
    toggle.setAttribute('aria-label', toggle.title);
  }

  toggle.addEventListener('click', event => {
    event.stopPropagation();
    hidden = !hidden;
    updateToggle();
    cancelAnimationFrame(frame);
    draw();
  });

  function init() {
    updateToggle();
    root.append(host);
    const resize = new ResizeObserver(schedule);
    resize.observe(host);
    resize.observe(root);
    if (document.body) resize.observe(document.body);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('pageshow', schedule);
    draw();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
