/* Broad Basket — 3D tilt + flying add-to-basket (standard colours) */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced) return;

  var TILT = [
    { sel: '.product-card', max: 9, lift: -7, scale: 1.02 },
    { sel: '.world-card', max: 6, lift: -5, scale: 1.015 },
    { sel: '.hero-image-frame', max: 5, lift: 0, scale: 1.01 }
  ];
  var current = null;
  var raf = null;

  function configFor(el) {
    for (var i = 0; i < TILT.length; i++) {
      if (el.matches(TILT[i].sel)) return TILT[i];
    }
    return null;
  }
  function reset(el) {
    if (!el) return;
    el.classList.remove('is-tilting');
    el.style.transform = '';
  }
  document.addEventListener('pointermove', function (event) {
    if (!finePointer) return;
    var el = event.target.closest('.product-card, .world-card, .hero-image-frame');
    if (el !== current) { reset(current); current = el; }
    if (!el) return;
    var cfg = configFor(el);
    var rect = el.getBoundingClientRect();
    var px = (event.clientX - rect.left) / rect.width;
    var py = (event.clientY - rect.top) / rect.height;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      el.classList.add('is-tilting');
      el.style.setProperty('--mx', (px * 100) + '%');
      el.style.setProperty('--my', (py * 100) + '%');
      var wrap = el.querySelector('.product-media-wrap');
      if (wrap) {
        wrap.style.setProperty('--mx', (px * 100) + '%');
        wrap.style.setProperty('--my', (py * 100) + '%');
      }
      el.style.transform =
        'perspective(950px) rotateX(' + ((0.5 - py) * cfg.max).toFixed(2) + 'deg)' +
        ' rotateY(' + ((px - 0.5) * cfg.max).toFixed(2) + 'deg)' +
        ' translateY(' + cfg.lift + 'px) scale(' + cfg.scale + ')';
    });
  }, { passive: true });
  document.addEventListener('pointerleave', function () { reset(current); current = null; }, true);

  /* Flying product thumbnail into the basket */
  document.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-add]');
    if (!btn || btn.disabled) return;
    var card = btn.closest('.product-card');
    var img = card ? card.querySelector('img')
      : document.querySelector('.gallery-main img');
    var cart = document.getElementById('cart-toggle');
    if (!img || !cart || !img.animate) return;
    var from = img.getBoundingClientRect();
    var to = cart.getBoundingClientRect();
    if (!from.width || !to.width) return;
    var clone = img.cloneNode();
    clone.className = 'bb-fly-img';
    clone.style.left = from.left + 'px';
    clone.style.top = from.top + 'px';
    clone.style.width = from.width + 'px';
    clone.style.height = from.height + 'px';
    document.body.appendChild(clone);
    var dx = to.left + to.width / 2 - (from.left + from.width / 2);
    var dy = to.top + to.height / 2 - (from.top + from.height / 2);
    clone.animate([
      { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, borderRadius: '18px' },
      { transform: 'translate(' + dx * 0.55 + 'px,' + (dy - 90) + 'px) scale(.45) rotate(-6deg)', opacity: .95, offset: .55 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.08) rotate(8deg)', opacity: .25, borderRadius: '50%' }
    ], { duration: 1150, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.then(function () {
      clone.remove();
      cart.classList.remove('bb-bounce');
      void cart.offsetWidth;
      cart.classList.add('bb-bounce');
      var count = document.getElementById('cart-count');
      if (count) {
        count.classList.remove('bb-pop');
        void count.offsetWidth;
        count.classList.add('bb-pop');
      }
    }).catch(function () { clone.remove(); });
  }, true);
})();
