(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Ethiopian calendar ---------- */
  var MONTHS = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'];
  var DAYS = ['እሑድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'አርብ', 'ቅዳሜ'];

  function toEthiopian(date) {
    var a = Math.floor((14 - (date.getMonth() + 1)) / 12);
    var y = date.getFullYear() + 4800 - a;
    var m = date.getMonth() + 1 + 12 * a - 3;
    var jdn = date.getDate() + Math.floor((153 * m + 2) / 5) + 365 * y +
      Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
    var r = (jdn - 1723856) % 1461;
    var n = (r % 365) + 365 * Math.floor(r / 1460);
    return {
      year: 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460),
      month: Math.floor(n / 30) + 1,
      day: (n % 30) + 1
    };
  }

  function renderDate() {
    var now = new Date();
    var et = toEthiopian(now);

    var chip = $('#dateChip');
    if (chip) {
      $('#dateText').textContent = DAYS[now.getDay()] + '፣ ' + MONTHS[et.month - 1] + ' ' + et.day + ' ቀን ' + et.year + ' ዓ.ም';
      chip.hidden = false;
    }

    // Years of service since Yekatit 20, 1970 E.C.
    var years = et.year - 1970;
    if (et.month < 6 || (et.month === 6 && et.day < 20)) years -= 1;
    var yc = $('#yearsCount');
    if (yc && years > 0) { yc.setAttribute('data-count', years); yc.textContent = years; }

    var yr = $('#year');
    if (yr) yr.textContent = now.getFullYear();

    // Re-render just after midnight so an open page rolls to the new day.
    var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    setTimeout(renderDate, next - now);
  }
  renderDate();

  /* ---------- Theme ---------- */
  var root = document.documentElement;
  var themeBtn = $('#themeBtn');
  var meta = $('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    if (meta) meta.setAttribute('content', t === 'dark' ? '#071426' : '#06264d');
  }
  applyTheme(root.getAttribute('data-theme') || 'light');
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('eb-theme', next); } catch (e) {}
  });

  /* ---------- Mobile menu ---------- */
  var burger = $('#burger'), nav = $('#nav'), scrim = $('#scrim');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'ማውጫ ዝጋ' : 'ማውጫ ክፈት');
    scrim.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (burger) {
    burger.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    scrim.addEventListener('click', function () { setMenu(false); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 1020) setMenu(false); });
  }

  /* ---------- Header shadow + back-to-top ---------- */
  var bar = $('.topbar'), fab = $('#toTop');
  function onScroll() {
    var y = window.pageYOffset;
    bar.classList.toggle('scrolled', y > 8);
    fab.hidden = y < 700;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  fab.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });

  /* ---------- Reveal on scroll (with stagger) ---------- */
  var reveals = $$('.reveal');
  reveals.forEach(function (el) {
    var sibs = $$('.reveal', el.parentElement);
    el.style.setProperty('--d', (Math.max(0, sibs.indexOf(el)) * 0.08) + 's');
  });
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Count-up numbers ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    if (reduce || isNaN(target)) return;
    var start = null, dur = 1400;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(dec);
      if (p < 1) requestAnimationFrame(step); else el.textContent = target.toFixed(dec);
    }
    requestAnimationFrame(step);
  }
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { countUp(en.target); co.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { co.observe(el); });
  }

  /* ---------- Active nav link ---------- */
  var links = $$('.nav a[href^="#"]');
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          links.forEach(function (l) { l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id); });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['about', 'services', 'media', 'contact'].forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* ---------- Share ---------- */
  var shareBtn = $('#shareBtn'), shareLabel = $('#shareLabel');
  if (shareBtn) shareBtn.addEventListener('click', function () {
    var data = { title: 'እውቀት ብርሃን ሰንበት ት/ቤት', text: 'Ewket Birhan Sunday School', url: location.href };
    function copied() {
      var old = shareLabel.textContent;
      shareLabel.textContent = 'ሊንኩ ተቀድቷል ✓';
      setTimeout(function () { shareLabel.textContent = old; }, 2200);
    }
    if (navigator.share) {
      navigator.share(data).catch(function () {});
    } else if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(location.href).then(copied, copied);
    } else {
      window.prompt('ሊንኩን ይቅዱ:', location.href);
    }
  });
})();
