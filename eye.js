(() => {
  // Protect Eye daytime preset: multiply the tint and dimming in a single layer.
  const tint = [197, 184, 145];
  const strength = 0.083;
  const darkness = 0.148;
  const rgb = tint.map(c => Math.round((255 + (c - 255) * strength) * (1 - darkness)));

  const shade = document.createElement('glance-eye-shade');
  shade.setAttribute('aria-hidden', 'true');
  shade.style.cssText = `
    all: initial !important;
    position: fixed !important;
    inset: 0 !important;
    pointer-events: none !important;
    z-index: 2147483645 !important;
    background: rgb(${rgb.join(',')}) !important;
    mix-blend-mode: multiply !important;
  `;
  document.documentElement.appendChild(shade);

  // Fullscreen moves the player into the top layer. Reopen above it on each switch.
  if (!shade.showPopover) return;
  document.addEventListener('fullscreenchange', () => {
    if (shade.matches(':popover-open')) shade.hidePopover();
    if (document.fullscreenElement) {
      shade.popover = 'manual';
      shade.showPopover();
    } else {
      shade.removeAttribute('popover');
    }
  });
})();
