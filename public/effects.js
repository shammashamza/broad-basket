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


/* --- Product 3D viewer: drag to rotate, zoom, auto-spin --- */
(function () {
  var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 21 8v8l-9 5-9-5V8l9-5Z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>';

  function addButton(host, getData) {
    if (!host || host.querySelector(':scope > .bb-3d-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bb-3d-btn';
    btn.innerHTML = ICON + '<span>3D view</span>';
    btn.setAttribute('aria-label', 'Open 3D product view');
    btn.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      var data = getData();
      if (data && data.img) openViewer(data);
    });
    host.appendChild(btn);
  }

  function inject() {
    document.querySelectorAll('.product-card').forEach(function (card) {
      var wrap = card.querySelector('.product-media-wrap');
      addButton(wrap, function () {
        var img = card.querySelector('img');
        var name = card.querySelector('.product-info h3, .product-info a, h3');
        var price = card.querySelector('.product-price');
        var add = card.querySelector('[data-add]');
        return {
          img: img && img.src,
          name: name ? name.textContent.trim() : 'Broad Basket product',
          price: price ? price.textContent.trim() : '',
          id: add && add.getAttribute('data-add')
        };
      });
    });
    var gallery = document.querySelector('.gallery-main');
    if (gallery) {
      addButton(gallery, function () {
        var img = gallery.querySelector('img');
        var name = document.querySelector('h1');
        var price = document.querySelector('.detail-price');
        var add = document.querySelector('.add-to-bag[data-add]');
        return {
          img: img && img.src,
          name: name ? name.textContent.trim() : 'Broad Basket product',
          price: price ? price.textContent.trim() : '',
          id: add && add.getAttribute('data-add')
        };
      });
    }
  }

  var observer = new MutationObserver(function () { inject(); });
  observer.observe(document.body, { childList: true, subtree: true });
  inject();

  function openViewer(data) {
    closeViewer();
    var overlay = document.createElement('div');
    overlay.className = 'bb-3d-overlay';
    overlay.id = 'bb-3d-overlay';
    overlay.innerHTML =
      '<div class="bb-3d-dialog" role="dialog" aria-modal="true" aria-label="3D product view">' +
        '<div class="bb-3d-head"><div>' +
          '<span class="eyebrow">3D view · drag to rotate</span>' +
          '<h2></h2><p class="bb-3d-price"></p>' +
        '</div><button type="button" class="bb-3d-close" aria-label="Close 3D view">✕</button></div>' +
        '<div class="bb-3d-stage">' +
          '<div class="bb-3d-ring"></div><div class="bb-3d-pedestal"></div>' +
          '<div class="bb-3d-card"><img alt="">' +
            '<div class="bb-3d-back"><span>Broad Basket · Doha</span><strong></strong><span>Curated with love</span></div>' +
            '<div class="bb-3d-glare"></div>' +
          '</div>' +
          '<span class="bb-3d-hint">Drag to spin · Scroll or pinch to zoom · Double-click to reset</span>' +
        '</div>' +
        '<div class="bb-3d-controls">' +
          '<button type="button" data-act="left">⟲ Rotate</button>' +
          '<button type="button" data-act="spin" class="is-on">Auto-spin</button>' +
          '<button type="button" data-act="right">Rotate ⟳</button>' +
          '<input type="range" min="70" max="160" value="100" aria-label="Zoom">' +
          '<button type="button" data-act="reset">Reset</button>' +
          (data.id ? '<button type="button" class="bb-3d-add" data-add="' + data.id + '">Add to basket</button>' : '') +
        '</div>' +
      '</div>';
    overlay.querySelector('h2').textContent = data.name;
    overlay.querySelector('.bb-3d-back strong').textContent = data.name;
    overlay.querySelector('.bb-3d-price').textContent = data.price;
    var img = overlay.querySelector('.bb-3d-card img');
    img.src = data.img;
    img.alt = data.name;
    document.body.appendChild(overlay);
    document.body.classList.add('no-scroll');

    var stage = overlay.querySelector('.bb-3d-stage');
    var card = overlay.querySelector('.bb-3d-card');
    var pedestal = overlay.querySelector('.bb-3d-pedestal');
    var glare = overlay.querySelector('.bb-3d-glare');
    var zoomInput = overlay.querySelector('input[type="range"]');
    var rotY = -18, rotX = 6, zoom = 1, velY = 0;
    var dragging = false, lastX = 0, lastY = 0, autoSpin = true;
    var pointers = new Map(), pinchDist = 0;
    var raf = null;

    function render() {
      card.style.transform =
        'translate(-50%, -54%) rotateX(' + rotX.toFixed(2) + 'deg)' +
        ' rotateY(' + rotY.toFixed(2) + 'deg) scale(' + zoom.toFixed(3) + ')';
      var shadowShift = Math.sin(rotY * Math.PI / 180) * 36;
      pedestal.style.transform = 'translateX(calc(-50% + ' + shadowShift.toFixed(1) + 'px)) scaleX(' + (1 - Math.abs(Math.sin(rotY * Math.PI / 180)) * 0.22).toFixed(3) + ')';
      glare.style.setProperty('--gx', (50 + Math.sin(rotY * Math.PI / 180) * 38) + '%');
    }
    function loop() {
      if (!document.body.contains(overlay)) return;
      if (!dragging) {
        if (autoSpin) rotY += 0.55;
        else if (Math.abs(velY) > 0.02) { rotY += velY; velY *= 0.94; }
        rotX += (6 - rotX) * 0.04;
      }
      render();
      raf = requestAnimationFrame(loop);
    }
    render();
    raf = requestAnimationFrame(loop);

    stage.addEventListener('pointerdown', function (event) {
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      dragging = true; lastX = event.clientX; lastY = event.clientY; velY = 0;
      stage.setPointerCapture(event.pointerId);
      if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      }
    });
    stage.addEventListener('pointermove', function (event) {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchDist > 0) {
          zoom = Math.min(1.6, Math.max(0.7, zoom * dist / pinchDist));
          zoomInput.value = Math.round(zoom * 100);
        }
        pinchDist = dist;
        return;
      }
      if (!dragging) return;
      var dx = event.clientX - lastX;
      var dy = event.clientY - lastY;
      lastX = event.clientX; lastY = event.clientY;
      rotY += dx * 0.55;
      rotX = Math.min(28, Math.max(-22, rotX - dy * 0.35));
      velY = dx * 0.55;
    });
    function endPointer(event) {
      pointers.delete(event.pointerId);
      if (pointers.size === 0) dragging = false;
    }
    stage.addEventListener('pointerup', endPointer);
    stage.addEventListener('pointercancel', endPointer);
    stage.addEventListener('wheel', function (event) {
      event.preventDefault();
      zoom = Math.min(1.6, Math.max(0.7, zoom - event.deltaY * 0.0012));
      zoomInput.value = Math.round(zoom * 100);
    }, { passive: false });
    stage.addEventListener('dblclick', resetView);
    zoomInput.addEventListener('input', function () { zoom = zoomInput.value / 100; });

    function resetView() {
      rotY = -18; rotX = 6; zoom = 1; velY = 0; zoomInput.value = 100;
    }
    overlay.querySelector('.bb-3d-controls').addEventListener('click', function (event) {
      if (event.target.closest('.bb-3d-add')) {
        setTimeout(closeViewer, 180);
        return;
      }
      var btn = event.target.closest('[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'left') rotY -= 45;
      if (act === 'right') rotY += 45;
      if (act === 'reset') resetView();
      if (act === 'spin') {
        autoSpin = !autoSpin;
        btn.classList.toggle('is-on', autoSpin);
      }
    });
    overlay.querySelector('.bb-3d-close').addEventListener('click', closeViewer);
    overlay.addEventListener('click', function (event) {
      if (event.target === overlay) closeViewer();
    });
    overlay._bbCleanup = function () { if (raf) cancelAnimationFrame(raf); };
    overlay.querySelector('.bb-3d-close').focus();
  }

  function closeViewer() {
    var overlay = document.getElementById('bb-3d-overlay');
    if (!overlay) return;
    if (overlay._bbCleanup) overlay._bbCleanup();
    overlay.remove();
    document.body.classList.remove('no-scroll');
  }
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeViewer();
  });
})();


/* --- Night mode switch (top header) --- */
(function () {
  var MOON = '<svg class="bb-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z"/></svg>';
  var SUN = '<svg class="bb-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var KEY = 'bb-night-mode';

  function sheet() { return document.getElementById('bb-night-theme'); }
  function apply(on, btn) {
    var link = sheet();
    if (link) link.disabled = !on;
    document.body.classList.toggle('bb-night', on);
    if (btn) {
      btn.classList.toggle('is-night', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', on ? 'Switch to day mode' : 'Switch to night mode');
      btn.title = on ? 'Day mode' : 'Night mode';
    }
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
  }
  function inject() {
    var actions = document.querySelector('.header-actions');
    if (!actions || actions.querySelector('.bb-night-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bb-night-btn';
    btn.innerHTML = MOON + SUN;
    var cart = document.getElementById('cart-toggle');
    if (cart && cart.parentNode === actions) actions.insertBefore(btn, cart);
    else actions.appendChild(btn);
    var on = false;
    try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}
    apply(on, btn);
    btn.addEventListener('click', function () {
      apply(!document.body.classList.contains('bb-night'), btn);
    });
  }
  var observer = new MutationObserver(inject);
  observer.observe(document.body, { childList: true, subtree: true });
  inject();
})();
