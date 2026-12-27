/* ==========================================================================
   متجر شلبايه للموبايلات — v2 Interactive App
   No external dependencies, zero competitor links, verified data only.
   ========================================================================== */
(function () {
  'use strict';

  const STORE = {
    phoneDisplay: '01015470517',
    waNumber: '201015470517',
    openHour: 9,   // 09:00 Africa/Cairo
    closeHour: 24, // 00:00 (midnight) Africa/Cairo — open 09:00..23:59
    timeZone: 'Africa/Cairo',
    openingDate: '2027-02-02',
  };

  const PRODUCTS = Array.isArray(window.SHALBAYEH_PRODUCTS) ? window.SHALBAYEH_PRODUCTS : [];

  const CAT_LABELS = {
    all: 'الكل',
    iphone: 'آيفون',
    galaxy: 'جالاكسي',
    other: 'موبايلات أخرى',
    tablet: 'تابلت',
  };

  const BUDGET_RANGES = {
    all: () => true,
    u10: (p) => p.price <= 10000,
    '10_20': (p) => p.price > 10000 && p.price <= 20000,
    '20_40': (p) => p.price > 20000 && p.price <= 40000,
    '40_70': (p) => p.price > 40000 && p.price <= 70000,
    o70: (p) => p.price > 70000,
  };

  const state = {
    search: '',
    cat: 'all',
    cond: 'all',
    budget: 'all',
    sort: 'default',
    compare: [], // array of product ids (max 2)
    selectedAcc: new Set(['جراب / كفر']),
  };

  // ---------- Helpers ----------
  const WA_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.07c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.12-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.38-.14-.2-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.83 2.03.9 2.18.07.15.12.32.02.52-.1.2-.15.32-.29.49-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.03 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.2.73-.85.93-1.14.2-.29.39-.24.66-.15.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.7-.17 1.38z"/></svg>';
  const COMPARE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3h5v5"/><path d="M4 20L21 3"/><path d="M21 16v5h-5"/><path d="M15 15l6 6"/><path d="M4 4l5 5"/></svg>';
  const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>';

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPrice(num) {
    if (typeof num !== 'number' || Number.isNaN(num)) return '—';
    return num.toLocaleString('en-US');
  }

  function waLink(message) {
    return 'https://wa.me/' + STORE.waNumber + '?text=' + encodeURIComponent(message);
  }

  function normalizeArabic(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/ّ|َ|ُ|ِ|ْ|ً|ٌ|ٍ/g, '')
      .trim();
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('is-visible');
    }, 2600);
  }

  // ---------- 1. Cairo Time Live Open/Closed Indicator ----------
  function updateStoreStatus() {
    let hour = null;
    let minute = 0;
    let cairoDate = null;
    let timeStr = '';
    try {
      const now = new Date();
      const dateParts = new Intl.DateTimeFormat('en-CA', {
        timeZone: STORE.timeZone,
        year: 'numeric', month: '2-digit', day: '2-digit',
      }).formatToParts(now);
      const dateValue = (type) => dateParts.find((p) => p.type === type)?.value;
      const year = dateValue('year'), month = dateValue('month'), day = dateValue('day');
      if (year && month && day) cairoDate = `${year}-${month}-${day}`;
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: STORE.timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).formatToParts(now);
      const hPart = parts.find((p) => p.type === 'hour');
      const mPart = parts.find((p) => p.type === 'minute');
      hour = hPart ? parseInt(hPart.value, 10) : null;
      if (hour === 24) hour = 0;
      minute = mPart ? parseInt(mPart.value, 10) : 0;

      timeStr = new Intl.DateTimeFormat('ar-EG', {
        timeZone: STORE.timeZone,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(now);
    } catch (_) {
      timeStr = '';
    }

    const isUpcoming = cairoDate !== null && cairoDate < STORE.openingDate;
    const isOpen = !isUpcoming && cairoDate !== null && hour !== null && hour >= STORE.openHour && hour < STORE.closeHour;
    const pills = document.querySelectorAll('[data-store-status]');
    pills.forEach((pill) => {
      const compact = pill.getAttribute('data-store-status') === 'compact';
      pill.classList.toggle('is-upcoming', isUpcoming);
      pill.classList.toggle('is-closed', !isUpcoming && !isOpen);
      const label = pill.querySelector('.status-text');
      if (!label) return;
      if (isUpcoming) {
        label.textContent = 'الافتتاح قريبًا — 2/2/2027';
      } else if (hour === null || cairoDate === null) {
        label.textContent = 'المواعيد بعد الافتتاح: 9 صباحاً إلى منتصف الليل';
      } else if (isOpen) {
        label.textContent = compact ? 'مفتوح الآن' : 'مفتوح الآن · حتى 12 منتصف الليل';
      } else {
        label.textContent = compact ? 'مقفول الآن' : 'مقفول الآن · يفتح 9 صباحاً';
      }
    });

    const clockEl = document.getElementById('cairo-clock');
    if (clockEl && timeStr) {
      clockEl.textContent = 'الوقت الآن في القاهرة: ' + timeStr;
    }
  }

  // ---------- 2. Copy Phone Number ----------
  function setupCopyButtons() {
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const value = btn.getAttribute('data-copy') || STORE.phoneDisplay;
        let ok = false;
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(value);
            ok = true;
          }
        } catch (_) {}
        if (!ok) {
          try {
            const ta = document.createElement('textarea');
            ta.value = value;
            ta.setAttribute('readonly', '');
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            ok = document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (_) {}
        }
        if (ok) {
          const origHtml = btn.innerHTML;
          btn.classList.add('is-copied');
          btn.innerHTML = CHECK_ICON + '<span>تم النسخ</span>';
          showToast('تم نسخ الرقم: ' + value);
          setTimeout(() => {
            btn.classList.remove('is-copied');
            btn.innerHTML = origHtml;
          }, 2000);
        } else {
          showToast('الرقم: ' + value);
        }
      });
    });
  }

  // ---------- 3. Video Ad Overlay ----------
  function setupVideoPlayer() {
    const pairs = [
      ['opening-teaser-video', 'opening-play-overlay'],
      ['shalbayeh-ad-video', 'reel-play-overlay'],
    ];
    const videos = pairs
      .map(([videoId]) => document.getElementById(videoId))
      .filter(Boolean);

    pairs.forEach(([videoId, overlayId]) => {
      const video = document.getElementById(videoId);
      const overlay = document.getElementById(overlayId);
      if (!video || !overlay) return;

      overlay.addEventListener('click', () => {
        video.muted = false;
        const p = video.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            // If browser blocks unmuted play unexpectedly, keep native controls ready
            overlay.classList.add('is-hidden');
          });
        }
      });

      video.addEventListener('play', () => {
        overlay.classList.add('is-hidden');
        videos.forEach((other) => {
          if (other !== video && !other.paused) other.pause();
        });
      });

      video.addEventListener('pause', () => {
        if (video.currentTime === 0 || video.ended) {
          overlay.classList.remove('is-hidden');
        }
      });

      video.addEventListener('ended', () => {
        overlay.classList.remove('is-hidden');
      });
    });
  }

  // ---------- 4. Catalog Filtering, Sorting & Rendering ----------
  function getFilteredProducts({ ignoreCat = false, ignoreBudget = false, ignoreCond = false } = {}) {
    const q = normalizeArabic(state.search);
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];
    const budgetFn = BUDGET_RANGES[state.budget] || BUDGET_RANGES.all;

    let list = PRODUCTS.filter((p) => {
      if (!ignoreCat && state.cat !== 'all' && p.cat !== state.cat) return false;
      if (!ignoreCond && state.cond !== 'all' && p.condition !== state.cond) return false;
      if (!ignoreBudget && !budgetFn(p)) return false;
      if (terms.length) {
        const hay = normalizeArabic(p.search);
        for (let i = 0; i < terms.length; i++) {
          if (!hay.includes(terms[i])) return false;
        }
      }
      return true;
    });

    if (state.sort === 'price-asc') {
      list = list.slice().sort((a, b) => a.price - b.price);
    } else if (state.sort === 'price-desc') {
      list = list.slice().sort((a, b) => b.price - a.price);
    } else if (state.sort === 'name-asc') {
      list = list.slice().sort((a, b) => a.name.localeCompare(b.name, 'en'));
    }

    return list;
  }

  function updateFilterCounts() {
    // Category counts (respecting search, condition, budget)
    const forCat = getFilteredProducts({ ignoreCat: true });
    document.querySelectorAll('[data-cat-btn]').forEach((btn) => {
      const cat = btn.getAttribute('data-cat-btn');
      const countEl = btn.querySelector('.count');
      if (!countEl) return;
      const n = cat === 'all' ? forCat.length : forCat.filter((p) => p.cat === cat).length;
      countEl.textContent = String(n);
    });

    // Condition counts (respecting search, category, budget)
    const forCond = getFilteredProducts({ ignoreCond: true });
    document.querySelectorAll('[data-cond]').forEach((btn) => {
      const cond = btn.getAttribute('data-cond');
      const cSpan = btn.querySelector('.cond-count');
      if (!cSpan) return;
      const n = cond === 'all' ? forCond.length : forCond.filter((p) => p.condition === cond).length;
      cSpan.textContent = String(n);
    });

    // Budget counts (respecting search, category, condition)
    const forBudget = getFilteredProducts({ ignoreBudget: true });
    document.querySelectorAll('[data-budget]').forEach((btn) => {
      const b = btn.getAttribute('data-budget');
      const fn = BUDGET_RANGES[b] || BUDGET_RANGES.all;
      const cSpan = btn.querySelector('.count');
      if (cSpan) cSpan.textContent = String(forBudget.filter(fn).length);
    });
  }

  function renderProducts() {
    const grid = document.getElementById('products-grid');
    const emptyEl = document.getElementById('empty-state');
    const resultCount = document.getElementById('result-count');
    const resetBtn = document.getElementById('reset-filters');
    if (!grid) return;

    const list = getFilteredProducts();
    updateFilterCounts();

    if (resultCount) {
      resultCount.textContent = String(list.length);
    }

    const hasFilters =
      state.search.trim() !== '' ||
      state.cat !== 'all' ||
      state.cond !== 'all' ||
      state.budget !== 'all' ||
      state.sort !== 'default';
    if (resetBtn) {
      resetBtn.classList.toggle('is-visible', hasFilters);
    }

    const emptyWa = document.getElementById('empty-wa-link');
    if (emptyWa) {
      const q = state.search.trim();
      const msg = q
        ? 'السلام عليكم، أسأل عن توفر وسعر جهاز: ' + q
        : 'السلام عليكم، أسأل عن توفر وسعر جهاز في متجر شلبايه للموبايلات.';
      emptyWa.href = waLink(msg);
    }

    if (list.length === 0) {
      grid.innerHTML = '';
      if (emptyEl) emptyEl.classList.add('is-visible');
      return;
    }

    if (emptyEl) emptyEl.classList.remove('is-visible');

    const html = list.map((p) => {
      const isSelected = state.compare.includes(p.id);
      const isRefurb = p.condition === 'refurbished';
      const condLabel = isRefurb ? 'مجدّد' : (p.condition === 'new' ? 'جديد مؤكد' : 'الحالة تُؤكَّد');
      const condClass = isRefurb ? 'is-refurbished' : (p.condition === 'new' ? 'is-new' : 'is-unknown');
      const priceFmt = formatPrice(p.price);
      const waMsg =
        'السلام عليكم، أسأل عن ' +
        p.name +
        (p.spec ? ' (' + p.spec + ')' : '') +
        ' [' + condLabel + ']' +
        ' — السعر الاسترشادي المعروض: ' + priceFmt + ' جنيه. هل متوفر حالياً وما السعر النهائي؟';

      return (
        '<article class="product-card' + (isSelected ? ' is-selected' : '') + '" data-id="' + esc(p.id) + '">' +
          '<div class="card-badges">' +
            '<span class="badge-cat" data-cat="' + esc(p.cat) + '">' + esc(p.badge) + '</span>' +
            '<span class="badge-cond ' + condClass + '">' + condLabel + '</span>' +
          '</div>' +
          '<div class="product-media">' +
            '<img src="' + esc(p.img) + '" alt="' + esc(p.imgAvailable ? (p.name + (isRefurb ? ' مجدّد' : '') + ' — متجر شلبايه للموبايلات') : 'الصورة غير متاحة — ' + p.name) + '" loading="lazy" decoding="async" data-fallback="' + esc(p.fallback) + '">' +
          '</div>' +
          '<div class="product-body">' +
            (p.brand ? '<span class="product-brand">' + esc(p.brand) + '</span>' : '') +
            '<h3 class="product-title" dir="auto">' + esc(p.name) + '</h3>' +
            '<p class="product-spec" dir="auto">' + esc(p.spec || '—') + '</p>' +
            '<div class="product-price-block">' +
              '<p class="product-price">' + priceFmt + ' <small>جنيه</small></p>' +
              '<span class="price-tag-hint">استرشادي</span>' +
            '</div>' +
            '<div class="product-actions">' +
              '<a class="btn btn-wa btn-sm" href="' + esc(waLink(waMsg)) + '" target="_blank" rel="noopener">' +
                WA_ICON + '<span>اسأل واتساب</span>' +
              '</a>' +
              '<button type="button" class="btn-compare' + (isSelected ? ' is-active' : '') + '" data-compare-id="' + esc(p.id) + '" aria-pressed="' + (isSelected ? 'true' : 'false') + '">' +
                (isSelected ? CHECK_ICON + '<span>مُضاف</span>' : COMPARE_ICON + '<span>قارن</span>') +
              '</button>' +
            '</div>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    grid.innerHTML = html;

    // Attach image fallbacks cleanly without inline JS
    grid.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener('error', function onErr() {
        img.removeEventListener('error', onErr);
        const fb = img.getAttribute('data-fallback');
        if (fb && img.getAttribute('src') !== fb) {
          img.src = fb;
        }
      });
    });
  }

  function syncActiveFilterButtons() {
    document.querySelectorAll('[data-cat-btn]').forEach((b) => {
      const active = b.getAttribute('data-cat-btn') === state.cat;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    document.querySelectorAll('[data-cond]').forEach((b) => {
      const active = b.getAttribute('data-cond') === state.cond;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    document.querySelectorAll('[data-budget]').forEach((b) => {
      const active = b.getAttribute('data-budget') === state.budget;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const sortEl = document.getElementById('sort-select');
    if (sortEl) sortEl.value = state.sort;
    const searchEl = document.getElementById('catalog-search');
    const clearEl = document.getElementById('search-clear');
    if (searchEl && searchEl.value !== state.search) searchEl.value = state.search;
    if (clearEl) clearEl.classList.toggle('is-visible', state.search.length > 0);
  }

  function resetAllFilters() {
    state.search = '';
    state.cat = 'all';
    state.cond = 'all';
    state.budget = 'all';
    state.sort = 'default';
    syncActiveFilterButtons();
    renderProducts();
  }

  function setupCatalogEvents() {
    const searchEl = document.getElementById('catalog-search');
    const clearEl = document.getElementById('search-clear');
    const sortEl = document.getElementById('sort-select');
    const resetBtn = document.getElementById('reset-filters');
    const emptyReset = document.getElementById('empty-reset');
    const grid = document.getElementById('products-grid');

    if (searchEl) {
      searchEl.addEventListener('input', () => {
        state.search = searchEl.value;
        if (clearEl) clearEl.classList.toggle('is-visible', state.search.length > 0);
        renderProducts();
      });
    }

    if (clearEl && searchEl) {
      clearEl.addEventListener('click', () => {
        state.search = '';
        searchEl.value = '';
        clearEl.classList.remove('is-visible');
        searchEl.focus();
        renderProducts();
      });
    }

    if (sortEl) {
      sortEl.addEventListener('change', () => {
        state.sort = sortEl.value;
        renderProducts();
      });
    }

    document.querySelectorAll('[data-cat-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.cat = btn.getAttribute('data-cat-btn') || 'all';
        syncActiveFilterButtons();
        renderProducts();
      });
    });

    document.querySelectorAll('[data-cond]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.cond = btn.getAttribute('data-cond') || 'all';
        syncActiveFilterButtons();
        renderProducts();
      });
    });

    document.querySelectorAll('[data-budget]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.budget = btn.getAttribute('data-budget') || 'all';
        syncActiveFilterButtons();
        renderProducts();
      });
    });

    if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);
    if (emptyReset) emptyReset.addEventListener('click', resetAllFilters);

    // Delegate compare button clicks inside grid
    if (grid) {
      grid.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-compare-id]');
        if (!btn) return;
        toggleCompare(btn.getAttribute('data-compare-id'));
      });
    }
  }

  // ---------- 5. Side-by-Side 2-Device Comparison ----------
  function toggleCompare(id) {
    if (!id) return;
    const idx = state.compare.indexOf(id);
    if (idx >= 0) {
      state.compare.splice(idx, 1);
    } else {
      if (state.compare.length >= 2) {
        showToast('يمكنك مقارنة جهازين فقط في نفس الوقت — أزل جهازاً أولاً');
        return;
      }
      state.compare.push(id);
      const p = PRODUCTS.find((x) => x.id === id);
      if (p) {
        if (state.compare.length === 1) {
          showToast('تم إضافة ' + p.name + ' — اختر جهازاً ثانياً للمقارنة');
        } else {
          showToast('الجهازان جاهزان — اضغط «قارن الآن»');
        }
      }
    }
    updateCompareBar();
    // Update card states in-place for zero scroll jump
    document.querySelectorAll('.product-card[data-id]').forEach((card) => {
      const cid = card.getAttribute('data-id');
      const sel = state.compare.includes(cid);
      card.classList.toggle('is-selected', sel);
      const btn = card.querySelector('[data-compare-id]');
      if (btn) {
        btn.classList.toggle('is-active', sel);
        btn.setAttribute('aria-pressed', sel ? 'true' : 'false');
        btn.innerHTML = sel ? CHECK_ICON + '<span>مُضاف</span>' : COMPARE_ICON + '<span>قارن</span>';
      }
    });
  }

  function updateCompareBar() {
    const bar = document.getElementById('compare-bar');
    const itemsEl = document.getElementById('compare-bar-items');
    const countEl = document.getElementById('compare-count-pill');
    const openBtn = document.getElementById('compare-open-btn');
    if (!bar || !itemsEl || !countEl || !openBtn) return;

    if (state.compare.length === 0) {
      bar.classList.remove('is-visible');
      return;
    }

    bar.classList.add('is-visible');
    countEl.textContent = state.compare.length + '/2';
    openBtn.disabled = state.compare.length < 2;
    openBtn.style.opacity = state.compare.length < 2 ? '0.6' : '1';
    openBtn.textContent = state.compare.length < 2 ? 'اختر جهازاً ثانياً' : 'قارن الآن';

    itemsEl.innerHTML = state.compare.map((id) => {
      const p = PRODUCTS.find((x) => x.id === id);
      if (!p) return '';
      return (
        '<span class="compare-chip-mini" dir="auto">' +
          '<span>' + esc(p.name) + '</span>' +
          '<button type="button" data-remove-compare="' + esc(p.id) + '" aria-label="إزالة ' + esc(p.name) + '">×</button>' +
        '</span>'
      );
    }).join('');
  }

  function openCompareModal() {
    if (state.compare.length < 2) return;
    const a = PRODUCTS.find((x) => x.id === state.compare[0]);
    const b = PRODUCTS.find((x) => x.id === state.compare[1]);
    if (!a || !b) return;

    const modal = document.getElementById('compare-modal');
    const body = document.getElementById('compare-modal-body');
    if (!modal || !body) return;

    const diff = Math.abs(a.price - b.price);
    let diffText = '';
    if (a.price === b.price) {
      diffText = 'الجهازان بنفس السعر الاسترشادي (' + formatPrice(a.price) + ' جنيه)';
    } else if (a.price < b.price) {
      diffText = a.name + ' أقل في السعر الاسترشادي بـ ' + formatPrice(diff) + ' جنيه';
    } else {
      diffText = b.name + ' أقل في السعر الاسترشادي بـ ' + formatPrice(diff) + ' جنيه';
    }

    const condLabel = (p) =>
      p.condition === 'refurbished'
        ? '<span class="badge-cond is-refurbished">مجدّد</span>'
        : (p.condition === 'new' ? '<span class="badge-cond is-new">جديد مؤكد</span>' : '<span class="badge-cond is-unknown">الحالة تُؤكَّد</span>');

    const valOrAsk = (v) => (v ? '<span dir="auto">' + esc(v) + '</span>' : '<span style="color:#64748b;font-size:0.82rem;">يُؤكّد عبر واتساب</span>');

    const msgBoth =
      'السلام عليكم، أُقارن بين جهازين في متجر شلبايه للموبايلات:\n' +
      '1) ' + a.name + ' (' + (a.spec || '') + ') — استرشادي ' + formatPrice(a.price) + ' جنيه\n' +
      '2) ' + b.name + ' (' + (b.spec || '') + ') — استرشادي ' + formatPrice(b.price) + ' جنيه\n' +
      'هل متوفران حالياً وما السعر النهائي؟';

    const msgA = 'السلام عليكم، أسأل عن ' + a.name + (a.spec ? ' (' + a.spec + ')' : '') + ' — استرشادي ' + formatPrice(a.price) + ' جنيه.';
    const msgB = 'السلام عليكم، أسأل عن ' + b.name + (b.spec ? ' (' + b.spec + ')' : '') + ' — استرشادي ' + formatPrice(b.price) + ' جنيه.';

    body.innerHTML =
      '<div class="compare-diff-banner">' + esc(diffText) + '</div>' +
      '<div class="compare-table-wrap">' +
        '<table class="compare-table">' +
          '<thead><tr>' +
            '<th class="row-label">المواصفة</th>' +
            '<th class="compare-prod-head">' +
              '<img src="' + esc(a.img) + '" alt="' + esc(a.name) + '" data-fallback="' + esc(a.fallback) + '">' +
              '<h3 dir="auto">' + esc(a.name) + '</h3>' +
            '</th>' +
            '<th class="compare-prod-head">' +
              '<img src="' + esc(b.img) + '" alt="' + esc(b.name) + '" data-fallback="' + esc(b.fallback) + '">' +
              '<h3 dir="auto">' + esc(b.name) + '</h3>' +
            '</th>' +
          '</tr></thead>' +
          '<tbody>' +
            '<tr><th class="row-label">السعر الاسترشادي</th>' +
              '<td class="compare-price' + (a.price < b.price ? ' compare-price-cheaper' : '') + '">' + formatPrice(a.price) + ' جنيه</td>' +
              '<td class="compare-price' + (b.price < a.price ? ' compare-price-cheaper' : '') + '">' + formatPrice(b.price) + ' جنيه</td>' +
            '</tr>' +
            '<tr><th class="row-label">الحالة</th><td>' + condLabel(a) + '</td><td>' + condLabel(b) + '</td></tr>' +
            '<tr><th class="row-label">القسم</th><td>' + esc(a.badge) + '</td><td>' + esc(b.badge) + '</td></tr>' +
            '<tr><th class="row-label">العلامة</th><td>' + valOrAsk(a.brand) + '</td><td>' + valOrAsk(b.brand) + '</td></tr>' +
            '<tr><th class="row-label">التخزين</th><td>' + valOrAsk(a.storage) + '</td><td>' + valOrAsk(b.storage) + '</td></tr>' +
            '<tr><th class="row-label">الرام</th><td>' + valOrAsk(a.ram) + '</td><td>' + valOrAsk(b.ram) + '</td></tr>' +
            '<tr><th class="row-label">الشبكة / الاتصال</th><td>' + valOrAsk(a.network) + '</td><td>' + valOrAsk(b.network) + '</td></tr>' +
            '<tr><th class="row-label">التفاصيل المدرجة</th><td dir="auto">' + valOrAsk(a.spec) + '</td><td dir="auto">' + valOrAsk(b.spec) + '</td></tr>' +
          '</tbody>' +
        '</table>' +
      '</div>' +
      '<div class="compare-footer">' +
        '<a class="btn btn-wa" href="' + esc(waLink(msgBoth)) + '" target="_blank" rel="noopener">' + WA_ICON + '<span>اسأل عن الجهازين معاً</span></a>' +
        '<a class="btn btn-outline-light btn-sm" href="' + esc(waLink(msgA)) + '" target="_blank" rel="noopener" dir="auto">اسأل عن ' + esc(a.name) + '</a>' +
        '<a class="btn btn-outline-light btn-sm" href="' + esc(waLink(msgB)) + '" target="_blank" rel="noopener" dir="auto">اسأل عن ' + esc(b.name) + '</a>' +
      '</div>' +
      '<p style="text-align:center;color:#64748b;font-size:0.78rem;margin:12px 0 0;">المقارنة تعتمد فقط على البيانات المدرجة في الكتالوج، وتأكيد السعر النهائي والتوفر يكون عبر واتساب.</p>';

    body.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener('error', function onErr() {
        img.removeEventListener('error', onErr);
        const fb = img.getAttribute('data-fallback');
        if (fb) img.src = fb;
      });
    });

    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeCompareModal() {
    const modal = document.getElementById('compare-modal');
    if (modal) modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function setupCompareEvents() {
    const barItems = document.getElementById('compare-bar-items');
    const openBtn = document.getElementById('compare-open-btn');
    const clearBtn = document.getElementById('compare-clear-btn');
    const modal = document.getElementById('compare-modal');
    const closeBtn = document.getElementById('compare-close-btn');

    if (barItems) {
      barItems.addEventListener('click', (e) => {
        const rm = e.target.closest('[data-remove-compare]');
        if (rm) toggleCompare(rm.getAttribute('data-remove-compare'));
      });
    }
    if (openBtn) openBtn.addEventListener('click', openCompareModal);
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.compare = [];
        updateCompareBar();
        renderProducts();
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeCompareModal);
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeCompareModal();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeCompareModal();
    });
  }

  // ---------- 6. Accessories & Availability Inquiry Builder ----------
  function setupAccessoriesBuilder() {
    const chips = document.querySelectorAll('[data-acc-chip]');
    const modelInput = document.getElementById('acc-model');
    const noteInput = document.getElementById('acc-note');
    const previewEl = document.getElementById('acc-preview-text');
    const sendBtn = document.getElementById('acc-wa-btn');
    if (!previewEl || !sendBtn) return;

    function refresh() {
      const items = Array.from(state.selectedAcc);
      const model = modelInput ? modelInput.value.trim() : '';
      const note = noteInput ? noteInput.value.trim() : '';

      const parts = ['السلام عليكم، عايز أسأل متجر شلبايه للموبايلات عن التوفر والسعر الحالي لـ:'];
      if (items.length) {
        parts.push(items.join('، '));
      } else {
        parts.push('إكسسوارات أو جهاز غير معروض');
      }
      if (model) parts.push('موديل الجهاز: ' + model);
      if (note) parts.push('ملاحظات: ' + note);

      const message = parts.join('\n');
      previewEl.textContent = message.replace(/\n/g, ' — ');
      sendBtn.href = waLink(message);
    }

    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = chip.getAttribute('data-acc-chip');
        if (!val) return;
        if (state.selectedAcc.has(val)) {
          state.selectedAcc.delete(val);
          chip.classList.remove('is-active');
          chip.setAttribute('aria-pressed', 'false');
        } else {
          state.selectedAcc.add(val);
          chip.classList.add('is-active');
          chip.setAttribute('aria-pressed', 'true');
        }
        refresh();
      });
    });

    if (modelInput) modelInput.addEventListener('input', refresh);
    if (noteInput) noteInput.addEventListener('input', refresh);
    refresh();
  }

  // ---------- 7. Website Inquiry Form ----------
  // Replace only this visible constant when the Worker URL is ready.
  const INQUIRY_ENDPOINT = 'https://shalbayeh-inquiry-gateway.single-albacore.workers.dev/';
  const INQUIRY_LIMITS = { name: 80, contact: 120, message: 1200 };
  const INQUIRY_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const INQUIRY_PHONE_RE = /^[+()0-9 .-]{7,24}$/;
  let inquiryTurnstileToken = '';

  function setInquiryTurnstileToken(token) {
    inquiryTurnstileToken = typeof token === 'string' ? token : '';
    const submitBtn = document.getElementById('inquiry-submit');
    if (submitBtn) submitBtn.disabled = !inquiryTurnstileToken;
    if (inquiryTurnstileToken) {
      const statusEl = document.getElementById('inquiry-status');
      if (statusEl && (statusEl.classList.contains('is-error') || statusEl.textContent === 'أكمل التحقق الأمني لإتاحة الإرسال.')) {
        statusEl.textContent = '';
        statusEl.className = 'inquiry-status';
      }
    }
  }

  window.onInquiryTurnstileSuccess = setInquiryTurnstileToken;
  window.onInquiryTurnstileExpired = () => setInquiryTurnstileToken('');
  window.onInquiryTurnstileError = () => setInquiryTurnstileToken('');

  function normalizeContactDigits(value) {
    return String(value || '')
      .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
  }

  function setupInquiryForm() {
    const form = document.getElementById('inquiry-form');
    if (!form) return;
    const submitBtn = document.getElementById('inquiry-submit');
    const statusEl = document.getElementById('inquiry-status');
    const fields = ['name', 'contact', 'message'].map((name) => form.elements[name]);
    if (submitBtn) submitBtn.disabled = !inquiryTurnstileToken;

    const setStatus = (message, kind) => {
      if (!statusEl) return;
      statusEl.textContent = message;
      statusEl.className = 'inquiry-status' + (kind ? ' is-' + kind : '');
    };
    if (!inquiryTurnstileToken) setStatus('أكمل التحقق الأمني لإتاحة الإرسال.', '');
    const validate = () => {
      let valid = true;
      fields.forEach((field) => {
        const fieldName = field.name;
        const error = document.getElementById('inquiry-' + fieldName + '-error');
        const value = fieldName === 'contact'
          ? normalizeContactDigits(field.value).trim()
          : String(field.value || '').trim();
        let message = '';
        if (!value) message = 'هذا الحقل مطلوب.';
        else if (value.length > INQUIRY_LIMITS[fieldName]) message = 'النص أطول من الحد المسموح.';
        else if (fieldName === 'contact' && !INQUIRY_EMAIL_RE.test(value) && !INQUIRY_PHONE_RE.test(value)) {
          message = 'أدخل بريداً إلكترونياً صحيحاً أو رقم هاتف من 7 إلى 24 خانة.';
        }
        field.classList.toggle('is-invalid', Boolean(message));
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
        if (error) error.textContent = message;
        if (message) valid = false;
      });
      return valid;
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      setStatus('', '');
      if (!validate()) {
        setStatus('راجع الحقول المعلّمة ثم حاول مرة أخرى.', 'error');
        return;
      }
      if (form.elements.website.value.trim()) {
        setStatus('تعذر إرسال الاستفسار.', 'error');
        return;
      }
      if (!inquiryTurnstileToken) {
        if (submitBtn) submitBtn.disabled = true;
        setStatus('أكمل التحقق الأمني أولاً ثم حاول مرة أخرى.', 'error');
        return;
      }
      if (INQUIRY_ENDPOINT === 'REPLACE_INQUIRY_ENDPOINT') {
        setStatus('النموذج جاهز، لكن رابط الاستقبال لم يُضبط بعد.', 'error');
        return;
      }

      const payload = {
        name: form.elements.name.value.trim(),
        contact: normalizeContactDigits(form.elements.contact.value).trim(),
        message: form.elements.message.value.trim(),
        token: inquiryTurnstileToken,
      };
      submitBtn.disabled = true;
      setStatus('جارٍ إرسال الاستفسار...', '');
      try {
        const response = await fetch(INQUIRY_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        let result = null;
        try {
          result = await response.json();
        } catch (_) {
          result = null;
        }
        if (!response.ok || !result || result.ok !== true || result.status !== 'queued_for_owner_review') {
          if (result && result.status === 'not_recorded') {
            setStatus('لم يتم تسجيل الاستفسار. لم تُمسح الحقول؛ حاول مرة أخرى.', 'error');
            return;
          }
          throw new Error('Inquiry was not queued for owner review.');
        }
        form.reset();
        fields.forEach((field) => {
          field.classList.remove('is-invalid');
          field.setAttribute('aria-invalid', 'false');
        });
        setStatus('تم استلام استفسارك بنجاح. سنراجعه ونتواصل معك.', 'success');
      } catch (_) {
        setStatus('تعذر إرسال الاستفسار حالياً. حاول مرة أخرى لاحقاً.', 'error');
      } finally {
        inquiryTurnstileToken = '';
        if (window.turnstile) window.turnstile.reset();
        submitBtn.disabled = false;
        if (!inquiryTurnstileToken) submitBtn.disabled = true;
      }
    });
  }

  // ---------- Mobile navigation ----------
  function setupMobileNavigation() {
    const toggle = document.getElementById('mobile-menu-toggle');
    const nav = document.getElementById('main-navigation');
    if (!toggle || !nav) return;

    const iconPath = toggle.querySelector('svg path');
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
      if (iconPath) {
        iconPath.setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 6h16M4 12h16M4 18h16');
      }
    };

    toggle.addEventListener('click', () => {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('click', (event) => {
      if (toggle.getAttribute('aria-expanded') === 'true' && !nav.contains(event.target) && !toggle.contains(event.target)) {
        setOpen(false);
      }
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        toggle.focus();
      }
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth >= 900) setOpen(false);
    }, { passive: true });
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', () => {
    setupMobileNavigation();
    updateStoreStatus();
    setInterval(updateStoreStatus, 30000);
    setupCopyButtons();
    setupVideoPlayer();
    setupCatalogEvents();
    setupCompareEvents();
    setupAccessoriesBuilder();
    setupInquiryForm();
    renderProducts();
    updateCompareBar();
  });
})();
