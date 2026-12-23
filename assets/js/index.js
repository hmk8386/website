!function (window, document) {
  'use strict';

  // Cookie helpers
  function setCookie(name, value, days) {
    const expires = new Date(Date.now() + 864e5 * days).toUTCString();
    document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
  }

  function getCookie(name) {
    return document.cookie
      .split('; ')
      .reduce((cookies, entry) => {
        const index = entry.indexOf('=');
        if (index > -1) cookies[entry.slice(0, index)] = entry.slice(index + 1);
        return cookies;
      }, {})[name];
  }

  // Theme toggling
  function applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    const root = document.documentElement;
    root.classList.toggle('dark', resolved === 'dark');
    root.classList.toggle('light', resolved === 'light');
    setCookie('theme', resolved, 365);
  }

  applyTheme(getCookie('theme') === 'light' ? 'light' : 'dark');

  $(document).on('click', '.change-theme', () => {
    const isDark = document.documentElement.classList.contains('dark');
    applyTheme(isDark ? 'light' : 'dark');
  });

  // Easter egg: type "hmk8386"
  function triggerEasterEgg() {
    const words = ['HMK8386', '✨', '🚀', '💙', '✦'];
    const burst = $('<div class="egg-burst"></div>').appendTo('body');

    for (let i = 0; i < 42; i += 1) {
      const piece = $('<span class="egg-piece"></span>')
        .text(words[Math.floor(Math.random() * words.length)])
        .css({
          left: `${Math.random() * 100}vw`,
          color: ['#89f7ff', '#ff9dc7', '#ffe49c', '#ffffff'][Math.floor(Math.random() * 4)],
          animationDelay: `${Math.random() * 0.45}s`,
          fontSize: `${0.9 + Math.random() * 1.15}rem`
        })
        .appendTo('body');
      setTimeout(() => piece.remove(), 2800);
    }

    FuiToast.success('HMK8386 mode activated!');
    setTimeout(() => burst.remove(), 1900);
  }

  let eggBuffer = '';
  $(document).on('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.length !== 1) return;

    eggBuffer = `${eggBuffer}${e.key.toLowerCase()}`.slice(-12);
    if (eggBuffer.endsWith('hmk8386')) triggerEasterEgg();
  });

  // Append toast container
  $('body').append('<div id="fui-toast"></div>');

  // Stars animation around the brand
  let delay = 0;
  function animateStar(el) {
    const rando = min => Math.floor(Math.random() * (min + 1));
    el.style.setProperty('--star-left', `${rando(100)}%`);
    el.style.setProperty('--star-top', `${rando(80) - 40}%`);
    el.style.animation = 'none';
    void el.offsetHeight;
    el.style.animation = '';
  }

  Array.from(document.getElementsByClassName('magic-star')).forEach(star => {
    setTimeout(() => {
      animateStar(star);
      setInterval(() => animateStar(star), 1000);
    }, delay++ * (1000 / 3));
  });

  // Folder tabs: active state + click pinning
  const tabs = Array.from(document.querySelectorAll('.folder-tabs .tab'));
  const sections = tabs
    .map(tab => document.querySelector(tab.getAttribute('href')))
    .filter(Boolean);
  let pinnedHash = null;
  let lastActiveHash = null;

  function setActiveTab() {
    if (!tabs.length || !sections.length) return;

    let currentHash = pinnedHash;
    if (!currentHash) {
      // Highlight the section that fills most of the viewport. Ties go to
      // the later section, so reaching the page bottom lands on the last tab.
      const viewTop = window.scrollY;
      const viewBottom = viewTop + window.innerHeight;
      let bestId = sections[0].id;
      let bestVisible = -1;

      sections.forEach(section => {
        const rect = section.getBoundingClientRect();
        const top = rect.top + viewTop;
        const bottom = top + rect.height;
        const visible = Math.max(0, Math.min(bottom, viewBottom) - Math.max(top, viewTop));
        if (visible >= bestVisible) {
          bestVisible = visible;
          bestId = section.id;
        }
      });

      currentHash = `#${bestId}`;
    }

    // Nothing changed — skip the DOM writes so scrolling doesn't invalidate
    // style/layout every frame (the reads above already happened).
    if (currentHash === lastActiveHash) return;
    lastActiveHash = currentHash;

    tabs.forEach(tab => {
      const isActive = tab.getAttribute('href') === currentHash;
      tab.classList.toggle('active', isActive);
      if (isActive) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    });
  }

  Array.from(document.querySelectorAll('.folder-bar a[href^="#"]')).forEach(link => {
    link.addEventListener('click', () => {
      pinnedHash = link.getAttribute('href');
      setActiveTab();
    });
  });

  function releaseTabPin() {
    if (!pinnedHash) return;
    pinnedHash = null;
    setActiveTab();
  }

  // Once the clicked section has scrolled into place, hand control back to
  // the scroll spy. The pin is kept only when the page bottom stops the
  // target from reaching the top (e.g. the last section on a short page).
  let scrollEndTimer;
  function settleTabPin() {
    if (!pinnedHash) return;
    const target = document.querySelector(pinnedHash);
    if (!target) {
      pinnedHash = null;
      return;
    }
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const reached = target.getBoundingClientRect().top <= 80;
    if (!atBottom || reached) {
      pinnedHash = null;
      setActiveTab();
    }
  }

  window.addEventListener('wheel', releaseTabPin, { passive: true });
  window.addEventListener('touchmove', releaseTabPin, { passive: true });
  window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
      releaseTabPin();
    }
  });

  // Scroll to top button with progress ring
  const scrollBtn = document.getElementById('croll-to-top');
  const scrollText = scrollBtn ? scrollBtn.querySelector('.text') : null;

  // scrollHeight is cached: reading it after style writes forces a sync
  // layout every frame. Invalidate only on resize / content load.
  let cachedScrollHeight = 0;
  let lastPercent = -1;
  let lastBtnVisible = null;

  function measureScroll() {
    cachedScrollHeight = document.documentElement.scrollHeight;
    lastPercent = -1;
  }

  function updateScroll() {
    if (!scrollBtn) return;

    const scrollY = window.scrollY;
    const total = cachedScrollHeight || document.documentElement.scrollHeight;
    const view = window.innerHeight;
    const percent = total > view ? Math.round(Math.min(100, Math.max(0, (scrollY / (total - view)) * 100))) : 0;
    const btnVisible = scrollY > 140;

    // Only touch the DOM (conic ring repaint + text) when the value changes.
    if (percent !== lastPercent) {
      lastPercent = percent;
      if (scrollText) scrollText.textContent = String(percent);
      scrollBtn.style.setProperty('--p', `${percent}%`);
    }
    if (btnVisible !== lastBtnVisible) {
      lastBtnVisible = btnVisible;
      scrollBtn.style.display = btnVisible ? 'grid' : 'none';
    }
  }

  if (scrollBtn) {
    scrollBtn.addEventListener('click', () => {
      pinnedHash = null;
      const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  let scrollTicking = false;
  function handleScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      // Reads (rects/scrollY) before writes — the reverse forces sync layout.
      setActiveTab();
      updateScroll();
      scrollTicking = false;
    });
    window.clearTimeout(scrollEndTimer);
    scrollEndTimer = window.setTimeout(settleTabPin, 160);
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', () => {
    measureScroll();
    handleScroll();
  });
  window.addEventListener('load', measureScroll);

  // Real-time clock
  class RealTime {
    constructor(selector) {
      this.$el = $(selector);
      this.update();
      setInterval(() => this.update(), 1000);
    }

    update() {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const ss = String(now.getSeconds()).padStart(2, '0');
      this.$el.text(`${hh}:${mm}:${ss}`);
    }
  }

  new RealTime('#real-time');

  // Current year in footer
  document.querySelectorAll('[data-current-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  console.log(
    '%c GitHub %c https://github.com/hmk8386',
    'color:#fff;background:linear-gradient(90deg,#448bff,#44e9ff);padding:5px 0;',
    'color:#000;background:linear-gradient(90deg,#44e9ff,#ffffff);padding:5px 10px 5px 0;'
  );

  $('body').on('click', '[data-ws-copy]', function (e) {
    e.preventDefault();
    const text = $(this).data('ws-copy');

    if (navigator.clipboard) {
      navigator.clipboard.writeText(text)
        .then(() => FuiToast.success('Đã sao chép vào bộ nhớ tạm!'))
        .catch(err => FuiToast.error(`Sao chép thất bại: ${err}`));
      return;
    }

    const $textarea = $('<textarea>').val(text).appendTo('body').select();
    try {
      document.execCommand('copy');
      FuiToast.success('Đã sao chép vào bộ nhớ tạm!');
    } catch (err) {
      FuiToast.error(`Sao chép thất bại: ${err}`);
    }
    $textarea.remove();
  });

  // GitHub stats (live from the public GitHub API, cached for a few minutes)
  const LANGUAGE_COLORS = {
    JavaScript: '#f1e05a',
    TypeScript: '#3178c6',
    HTML: '#e34c26',
    CSS: '#663399',
    SCSS: '#c6538c',
    Python: '#3572a5',
    Rust: '#dea584',
    'C++': '#f34b7d',
    C: '#777777',
    'C#': '#178600',
    Java: '#b07219',
    Kotlin: '#a97bff',
    Go: '#00add8',
    Ruby: '#701516',
    PHP: '#4f5d95',
    Shell: '#89e051',
    PowerShell: '#012456',
    Vue: '#41b883',
    Svelte: '#ff3e00',
    Astro: '#ff5a03',
    Swift: '#f05138',
    Dart: '#00b4ab',
    Lua: '#4b6fd6',
    Dockerfile: '#384d54',
    'Jupyter Notebook': '#da5b0b',
    Nix: '#7e7eff',
    Zig: '#ec915c',
    Elixir: '#6e4a7e',
    Haskell: '#5e5086',
    Perl: '#0298c3',
    R: '#198ce7',
    Makefile: '#427819',
    Batchfile: '#c1f12e'
  };
  const STATS_CACHE_TTL = 10 * 60 * 1000;
  const FALLBACK_LANGUAGE_COLOR = '#bd4a7d';

  function readStatsCache(key) {
    try {
      const raw = window.sessionStorage.getItem(key);
      if (!raw) return null;
      const cached = JSON.parse(raw);
      if (!cached || typeof cached.at !== 'number' || Date.now() - cached.at > STATS_CACHE_TTL) return null;
      return cached.data;
    } catch (error) {
      return null;
    }
  }

  function writeStatsCache(key, data) {
    try {
      window.sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), data }));
    } catch (error) {
      // Storage may be unavailable (private mode / quota); stats still render without cache.
    }
  }

  function renderGithubStats(root, data) {
    root.querySelectorAll('[data-stat]').forEach(el => {
      const key = el.getAttribute('data-stat');
      if (data.tiles && Object.prototype.hasOwnProperty.call(data.tiles, key)) {
        el.textContent = Number(data.tiles[key] || 0).toLocaleString('en-US');
      }
    });

    const bar = root.querySelector('[data-langs-bar]');
    const list = root.querySelector('[data-langs-list]');
    if (!bar || !list) return;

    bar.textContent = '';
    list.textContent = '';

    const languages = Array.isArray(data.languages) ? data.languages : [];
    const total = languages.reduce((sum, lang) => sum + lang.count, 0);

    if (!languages.length || !total) {
      const empty = document.createElement('li');
      empty.className = 'gh-empty';
      empty.textContent = 'No public language data yet.';
      list.appendChild(empty);
      return;
    }

    languages.forEach(lang => {
      const percent = (lang.count / total) * 100;
      const color = LANGUAGE_COLORS[lang.name] || FALLBACK_LANGUAGE_COLOR;

      const segment = document.createElement('span');
      segment.style.width = `${percent}%`;
      segment.style.backgroundColor = color;
      segment.title = `${lang.name} ${percent.toFixed(1)}%`;
      bar.appendChild(segment);

      const item = document.createElement('li');
      const dot = document.createElement('span');
      dot.className = 'gh-dot';
      dot.style.backgroundColor = color;
      const name = document.createElement('strong');
      name.textContent = lang.name;
      const pct = document.createElement('span');
      pct.className = 'gh-pct';
      pct.textContent = `${percent.toFixed(percent >= 10 ? 0 : 1)}%`;
      item.append(dot, name, pct);
      list.appendChild(item);
    });
    measureScroll();
  }

  function renderGithubStatsError(root) {
    const bar = root.querySelector('[data-langs-bar]');
    const list = root.querySelector('[data-langs-list]');
    if (bar) bar.textContent = '';
    if (!list) return;

    list.textContent = '';
    const item = document.createElement('li');
    item.className = 'gh-empty';
    item.textContent = 'Couldn\'t load live GitHub stats right now. Try again later.';
    list.appendChild(item);
    measureScroll();
  }

  async function fetchGithubStats(user) {
    const headers = { Accept: 'application/vnd.github+json' };
    const base = `https://api.github.com/users/${encodeURIComponent(user)}`;
    const [profileResponse, reposResponse] = await Promise.all([
      fetch(base, { headers }),
      fetch(`${base}/repos?per_page=100&sort=updated`, { headers })
    ]);

    if (!profileResponse.ok) throw new Error(`GitHub user request failed (${profileResponse.status})`);
    if (!reposResponse.ok) throw new Error(`GitHub repos request failed (${reposResponse.status})`);

    const profile = await profileResponse.json();
    const repos = await reposResponse.json();
    const repoList = Array.isArray(repos) ? repos : [];

    const stars = repoList.reduce((sum, repo) => sum + (Number(repo.stargazers_count) || 0), 0);
    const counts = new Map();
    repoList.forEach(repo => {
      if (repo.fork || !repo.language) return;
      counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
    });

    const languages = Array.from(counts, ([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 6);

    return {
      tiles: {
        repos: Number(profile.public_repos) || 0,
        stars,
        followers: Number(profile.followers) || 0
      },
      languages
    };
  }

  function initGithubStats() {
    const root = document.getElementById('gh-stats');
    if (!root) return;

    const user = root.getAttribute('data-user') || 'hmk8386';
    const cacheKey = `gh-stats:${user}:v2`;
    const cached = readStatsCache(cacheKey);

    root.classList.add('is-loading');

    if (cached) {
      renderGithubStats(root, cached);
      root.classList.remove('is-loading');
      return;
    }

    fetchGithubStats(user)
      .then(data => {
        writeStatsCache(cacheKey, data);
        renderGithubStats(root, data);
      })
      .catch(() => {
        renderGithubStatsError(root);
      })
      .finally(() => {
        root.classList.remove('is-loading');
      });
  }

  initGithubStats();

  // Initial UI state
  updateScroll();
  setActiveTab();

  // Sakura petals
  const sakuraImage = new Image();
  let sakuraAnimationId;
  let sakuraActive = false;

  class SakuraPetal {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * window.innerWidth;
      this.y = Math.random() * window.innerHeight;
      this.size = Math.random();
      this.rotate = Math.random() * 6;
      this.speedX = -1.7 + Math.random();
      this.speedY = 1.5 + Math.random() * 0.7;
      this.speedRotate = Math.random() * 0.03;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;
      this.rotate += this.speedRotate;

      if (this.x > window.innerWidth || this.x < 0 || this.y > window.innerHeight || this.y < 0) {
        this.reset();
        this.y = 0;
      }
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rotate);
      ctx.drawImage(sakuraImage, 0, 0, 30 * this.size, 30 * this.size);
      ctx.restore();
    }
  }

  // The fullscreen fixed canvas redraws every frame; pause it while the
  // user is scrolling (and when the tab is hidden) so it can't compete
  // with the scroll compositor — that competition is visible as jank.
  let sakuraPaused = false;
  let sakuraResumeTimer;
  let sakuraLastDraw = 0;
  let sakuraCanvas = null;
  let sakuraCtx = null;
  let sakuraPetals = [];

  function animateSakura(now) {
    if (!sakuraActive || sakuraPaused || document.hidden) {
      sakuraAnimationId = null;
      return;
    }
    sakuraAnimationId = requestAnimationFrame(animateSakura);
    // Petals drift slowly; ~30fps looks the same and halves the repaint cost.
    if (now - sakuraLastDraw < 33) return;
    sakuraLastDraw = now;

    sakuraCtx.clearRect(0, 0, sakuraCanvas.width, sakuraCanvas.height);
    sakuraPetals.forEach(petal => {
      petal.update();
      petal.draw(sakuraCtx);
    });
  }

  function runSakura() {
    if (!sakuraActive || sakuraAnimationId || sakuraPaused || document.hidden) return;
    sakuraLastDraw = 0;
    sakuraAnimationId = requestAnimationFrame(animateSakura);
  }

  function stopSakuraLoop() {
    if (sakuraAnimationId) cancelAnimationFrame(sakuraAnimationId);
    sakuraAnimationId = null;
  }

  window.addEventListener('scroll', () => {
    if (!sakuraActive) return;
    sakuraPaused = true;
    stopSakuraLoop();
    window.clearTimeout(sakuraResumeTimer);
    sakuraResumeTimer = window.setTimeout(() => {
      sakuraPaused = false;
      runSakura();
    }, 200);
  }, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopSakuraLoop();
    else runSakura();
  });

  window.addEventListener('resize', () => {
    if (!sakuraCanvas) return;
    sakuraCanvas.width = window.innerWidth;
    sakuraCanvas.height = window.innerHeight;
  });

  function startSakura() {
    if (sakuraActive) return;

    sakuraActive = true;
    sakuraPaused = false;
    const canvas = document.createElement('canvas');
    canvas.id = 'canvas_sakura';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    Object.assign(canvas.style, {
      position: 'fixed',
      left: 0,
      top: 0,
      pointerEvents: 'none',
      zIndex: 8888
    });
    document.body.appendChild(canvas);

    sakuraCanvas = canvas;
    sakuraCtx = canvas.getContext('2d');
    sakuraPetals = Array.from({ length: 10 }, () => new SakuraPetal());

    runSakura();
  }

  function toggleSakura() {
    if (sakuraActive) {
      const canvas = document.getElementById('canvas_sakura');
      if (canvas) canvas.remove();
      window.clearTimeout(sakuraResumeTimer);
      stopSakuraLoop();
      sakuraActive = false;
      sakuraPaused = false;
      sakuraCanvas = null;
      sakuraCtx = null;
      sakuraPetals = [];
      return;
    }

    startSakura();
  }

  window.toggleSakura = toggleSakura;
  sakuraImage.onload = startSakura;
  sakuraImage.src = 'https://file.hstatic.net/200000259653/file/pages_17a8568517e94dcd9c8aec5587_570924d1fa4b4da1aa011044c9d7cc1c.png';
}(window, document);
