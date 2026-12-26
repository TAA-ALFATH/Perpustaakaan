/* ================================================================
   Perpustakaan Skaweb — Shared Supabase Auth, Animations & UX
   ================================================================ */

(function () {
  'use strict';

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn);
    } else {
      fn();
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str).replace(/[&<>"]/g, (s) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[s])
    );
  }

  /* ---- Toast Notification Helper ---- */
  function ensureToastContainer() {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  window.showToast = function (message, type = 'info', duration = 3400) {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon =
      type === 'success'
        ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'
        : type === 'error'
          ? '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>'
          : '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>';
    toast.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 340);
    }, duration);
  };

  /* ---- Apply User Preferences ---- */
  function applySettings(settings) {
    if (!settings) return;
    const theme = settings.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('skaweb_theme', theme);
    } catch (e) {}
    if (settings.reduceMotion) {
      document.documentElement.dataset.reduceMotion = '1';
    } else {
      delete document.documentElement.dataset.reduceMotion;
    }
  }

  // Apply cached theme immediately to avoid flash
  try {
    if (localStorage.getItem('skaweb_theme') === 'dark') {
      document.documentElement.dataset.theme = 'dark';
    }
  } catch (e) {}

  /* ---- Validate & Upload Image to Supabase Storage ---- */
  window.uploadSkawebImage = async function (bucket, file, prefix) {
    if (!window.sb) throw new Error('Koneksi Supabase belum siap.');
    if (!file) throw new Error('File gambar tidak ditemukan.');
    if (!/^image\/(png|jpeg|webp|gif)$/i.test(file.type)) {
      throw new Error('Hanya file PNG, JPG, WEBP, atau GIF yang didukung.');
    }
    if (file.size > 3 * 1024 * 1024) {
      throw new Error('Ukuran gambar maksimal 3 MB.');
    }

    const { data: userData, error: userErr } = await window.sb.auth.getUser();
    if (userErr || !userData || !userData.user) {
      throw new Error('Silakan login terlebih dahulu.');
    }

    const extMap = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };
    const ext = extMap[file.type.toLowerCase()] || 'png';
    const uid = userData.user.id;
    const rand = (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') : Date.now().toString(36));
    const path = `${uid}/${prefix}_${rand}.${ext}`;

    const { error: uploadErr } = await window.sb.storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      upsert: true,
      contentType: file.type
    });
    if (uploadErr) throw uploadErr;

    const { data: pubData } = window.sb.storage.from(bucket).getPublicUrl(path);
    return pubData.publicUrl;
  };

  /* ---- Update Navbar User Pill with Avatar ---- */
  function renderNavbarUser(user) {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    const navLinks = navbar.querySelector('.nav-links');
    if (!navLinks) return;
    const logoutBtn = navbar.querySelector('.nav-btn-logout');

    let pill = navLinks.querySelector('.nav-user-pill');
    const displayName = user ? user.displayName || user.username || user.email : '';
    if (!displayName) return;

    if (!pill) {
      pill = document.createElement('a');
      pill.href = 'profile.html';
      pill.className = 'nav-user-pill';
      pill.title = 'Buka Profil & Pengaturan';
      if (logoutBtn) {
        navLinks.insertBefore(pill, logoutBtn);
      } else {
        navLinks.appendChild(pill);
      }
    }

    const initial = displayName.trim().charAt(0).toUpperCase() || 'U';
    const avatarHtml =
      user && user.avatarUrl
        ? `<img src="${escapeHtml(user.avatarUrl)}" alt="${escapeHtml(displayName)}" onerror="this.remove();">`
        : escapeHtml(initial);

    pill.innerHTML = `<span class="nav-user-avatar">${avatarHtml}</span><span>${escapeHtml(displayName)}</span>`;

    // Show Admin nav link strictly for admins
    if (user && user.isAdmin && !navLinks.querySelector('a[href="admin.html"]')) {
      const adminLink = document.createElement('a');
      adminLink.href = 'admin.html';
      adminLink.textContent = 'Admin';
      adminLink.style.color = '#fde68a';
      navLinks.insertBefore(adminLink, pill);
    }
  }

  /* ---- Normalize User + Profile Row ---- */
  function formatUser(authUser, profile, bookmarkCount = 0, booksAdded = 0) {
    const meta = authUser.user_metadata || {};
    const providers = (authUser.app_metadata && authUser.app_metadata.providers) || [];
    const provider = providers.includes('google') && !providers.includes('email')
      ? 'google'
      : (authUser.app_metadata && authUser.app_metadata.provider) || 'email';

    const username = (profile && profile.username) || meta.username || (authUser.email || 'user').split('@')[0];
    const displayName = (profile && profile.display_name) || meta.display_name || meta.full_name || meta.name || username;
    return {
      id: authUser.id,
      email: (profile && profile.email) || authUser.email || '',
      username,
      displayName,
      bio: (profile && profile.bio) || '',
      avatarUrl: (profile && profile.avatar_url) || meta.avatar_url || meta.picture || '',
      authProvider: provider,
      hasPassword: providers.includes('email'),
      isAdmin: Boolean(authUser.app_metadata && authUser.app_metadata.role === 'admin'),
      settings: {
        theme: (profile && profile.theme) || 'light',
        reduceMotion: Boolean(profile && profile.reduce_motion),
        emailNotifications: profile ? profile.email_notifications !== false : true,
        defaultCategory: (profile && profile.default_category) || 'all'
      },
      stats: {
        bookmarkCount,
        booksAdded
      }
    };
  }

  /* ---- Shared Auth API backed by Supabase ---- */
  const SkawebAuth = {
    currentUser: null,
    _mePromise: null,
    applySettings,
    renderNavbarUser,
    escapeHtml,
    formatUser,

    async fetchMe(force = false) {
      if (!force && this._mePromise) return this._mePromise;
      this._mePromise = (async () => {
        const isLoginPage = /(^|\/)login\.html$/i.test(window.location.pathname);
        if (!window.sb) {
          console.error('Supabase client tidak tersedia.');
          return null;
        }
        try {
          const { data: userData, error: userErr } = await window.sb.auth.getUser();
          const authUser = !userErr && userData ? userData.user : null;

          if (!authUser) {
            this.currentUser = null;
            window.CURRENT_USER = null;
            try { sessionStorage.removeItem('currentUser'); } catch (e) {}
            if (!isLoginPage) {
              window.location.href = 'login.html';
            }
            return null;
          }

          // Load profile + stats in parallel
          const [profRes, bmRes, vbmRes, booksRes] = await Promise.all([
            window.sb.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
            window.sb.from('bookmarks').select('book_id', { count: 'exact', head: true }).eq('user_id', authUser.id),
            window.sb.from('video_bookmarks').select('video_id', { count: 'exact', head: true }).eq('user_id', authUser.id),
            window.sb.from('books').select('id', { count: 'exact', head: true }).eq('created_by', authUser.id)
          ]);

          let profile = profRes.data || null;
          // Auto-repair profile row if missing for any reason
          if (!profile && !profRes.error) {
            const fallbackUsername = ((authUser.email || 'user').split('@')[0].replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 22) || 'user') + '_' + authUser.id.slice(0, 4);
            const fallbackName = (authUser.user_metadata && (authUser.user_metadata.display_name || authUser.user_metadata.full_name)) || fallbackUsername;
            const { data: inserted } = await window.sb
              .from('profiles')
              .insert({
                id: authUser.id,
                username: fallbackUsername,
                display_name: fallbackName,
                email: authUser.email || '',
                avatar_url: (authUser.user_metadata && (authUser.user_metadata.avatar_url || authUser.user_metadata.picture)) || ''
              })
              .select('*')
              .single();
            profile = inserted || null;
          }

          const totalFavs = (bmRes.count || 0) + (vbmRes.count || 0);
          const user = formatUser(authUser, profile, totalFavs, booksRes.count || 0);
          this.currentUser = user;
          window.CURRENT_USER = user;
          try {
            sessionStorage.setItem('currentUser', user.displayName || user.username);
          } catch (e) {}
          applySettings(user.settings);
          renderNavbarUser(user);
          document.dispatchEvent(new CustomEvent('skaweb:auth-ready', { detail: user }));
          return user;
        } catch (err) {
          console.error('Auth error:', err);
          return null;
        }
      })();
      return this._mePromise;
    },

    async logout() {
      try {
        if (window.sb) await window.sb.auth.signOut();
      } catch (e) {}
      try {
        sessionStorage.removeItem('currentUser');
      } catch (e) {}
      window.location.href = 'login.html';
    }
  };

  window.SkawebAuth = SkawebAuth;

  /* 1. Scroll Progress Bar + Navbar Scrolled State + Back To Top */
  function initScrollChrome() {
    const progress = document.createElement('div');
    progress.className = 'scroll-progress';
    document.body.prepend(progress);

    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'back-to-top';
    topBtn.setAttribute('aria-label', 'Kembali ke atas');
    topBtn.innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 15l-6-6-6 6"/></svg>';
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(topBtn);

    const navbar = document.querySelector('.navbar');
    let ticking = false;

    function update() {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      progress.style.width = pct + '%';

      if (navbar) navbar.classList.toggle('scrolled', scrollTop > 24);
      topBtn.classList.toggle('visible', scrollTop > 320);
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  /* 2. Decorative Orbs, Floating Particles & Wave in Batik Hero Banner */
  function initHeroEnhancements() {
    const hero = document.querySelector('.batik-hero-banner');
    if (!hero) return;

    if (!hero.querySelector('.hero-orb')) {
      ['hero-orb-1', 'hero-orb-2', 'hero-orb-3'].forEach((cls) => {
        const orb = document.createElement('div');
        orb.className = `hero-orb ${cls}`;
        hero.prepend(orb);
      });
    }

    if (!prefersReduced && !hero.querySelector('.hero-particles')) {
      const layer = document.createElement('div');
      layer.className = 'hero-particles';
      const count = window.innerWidth < 640 ? 10 : 18;
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('span');
        dot.className = 'hero-particle';
        const size = 2 + Math.random() * 4;
        dot.style.width = `${size}px`;
        dot.style.height = `${size}px`;
        dot.style.left = `${Math.random() * 100}%`;
        dot.style.bottom = `${Math.random() * 40}%`;
        dot.style.animationDuration = `${6 + Math.random() * 7}s`;
        dot.style.animationDelay = `${Math.random() * 6}s`;
        layer.appendChild(dot);
      }
      hero.prepend(layer);
    }

    if (!hero.querySelector('.hero-wave')) {
      const wave = document.createElement('div');
      wave.className = 'hero-wave';
      wave.innerHTML =
        '<svg viewBox="0 0 1440 48" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg"><path d="M0,24 C320,56 1120,-8 1440,28 L1440,48 L0,48 Z" fill="#f8fafc"/></svg>';
      hero.appendChild(wave);
    }
  }

  /* 3. Navbar: Mobile Hamburger, User Pill & Logout Cleanup */
  function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const navLinks = navbar.querySelector('.nav-links');
    const logoutBtn = navbar.querySelector('.nav-btn-logout');

    try {
      const user = sessionStorage.getItem('currentUser');
      if (user) {
        renderNavbarUser({ username: user, displayName: user, avatarUrl: '' });
      }
    } catch (e) {}

    if (logoutBtn) {
      logoutBtn.addEventListener('click', (e) => {
        e.preventDefault();
        SkawebAuth.logout();
      });
    }

    if (navLinks && !navbar.querySelector('.nav-toggle')) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'nav-toggle';
      toggle.setAttribute('aria-label', 'Toggle menu navigasi');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.innerHTML =
        '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
      toggle.addEventListener('click', () => {
        const open = navbar.classList.toggle('menu-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      navbar.insertBefore(toggle, navLinks);
    }

    navbar.querySelectorAll('.dropdown > .nav-item-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (window.innerWidth <= 768) {
          const dd = btn.closest('.dropdown');
          if (dd && !dd.classList.contains('open')) {
            e.preventDefault();
            dd.classList.add('open');
          }
        }
      });
    });
  }

  /* 4. IntersectionObserver Scroll Reveal */
  let revealObserver = null;
  function initScrollReveals() {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
      return;
    }

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    window.observeReveals();
  }

  window.observeReveals = function (root) {
    const scope = root || document;
    const targets = scope.querySelectorAll('.reveal:not(.in-view)');
    if (!revealObserver) {
      targets.forEach((el) => el.classList.add('in-view'));
      return;
    }
    targets.forEach((el) => revealObserver.observe(el));
  };

  /* 5. Animated Number Counters */
  function initCounters() {
    const counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    function animateCounter(el) {
      if (el.dataset.counted) return;
      el.dataset.counted = '1';
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      if (prefersReduced || Number.isNaN(target)) {
        el.textContent = target + suffix;
        return;
      }
      const duration = 900;
      const start = performance.now();
      function tick(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = target + suffix;
      }
      requestAnimationFrame(tick);
    }

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
      return;
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.25 });
    counters.forEach((el) => io.observe(el));
  }

  /* 6. Cursor Spotlight Effect on Cards */
  function initSpotlightCards() {
    if (prefersReduced) return;
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.learning-card, .book-card');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  }

  /* 7. Click Ripple Effect on Buttons */
  function initRipples() {
    if (prefersReduced) return;
    const selector =
      '.learning-main-btn, .subnav-link, .banner-chip, .playlist-nav-btn, .tab-btn, .profile-link, .btn, .open-playlist-btn, .hero-btn-primary, .hero-btn-secondary, .filter-chip, .btn-add-book';
    document.addEventListener('click', (e) => {
      const btn = e.target.closest(selector);
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const wave = document.createElement('span');
      wave.className = 'ripple-wave';
      wave.style.width = `${size}px`;
      wave.style.height = `${size}px`;
      wave.style.left = `${e.clientX - rect.left - size / 2}px`;
      wave.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(wave);
      setTimeout(() => wave.remove(), 650);
    });
  }

  /* 8. Smooth Internal Page Exit Transition */
  function initPageTransitions() {
    if (prefersReduced) return;
    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href]');
      if (!link) return;
      if (link.classList.contains('nav-btn-logout')) return;
      if (link.target === '_blank' || link.hasAttribute('download')) return;
      const href = link.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('javascript:')) return;
      if (/^https?:\/\//i.test(href)) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      e.preventDefault();
      document.body.classList.add('page-leaving');
      setTimeout(() => { window.location.href = href; }, 170);
    });
  }

  /* 9. Subtle Parallax on Hero Content */
  function initHeroParallax() {
    if (prefersReduced) return;
    const hero = document.querySelector('.batik-hero-banner');
    const inner = hero ? hero.querySelector('.banner-inner') : null;
    if (!hero || !inner) return;

    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (y > 600) return;
      inner.style.transform = `translateY(${y * 0.14}px)`;
      inner.style.opacity = `${Math.max(0.25, 1 - y / 520)}`;
    }, { passive: true });
  }

  ready(() => {
    initScrollChrome();
    initHeroEnhancements();
    initNavbar();
    initScrollReveals();
    initCounters();
    initSpotlightCards();
    initRipples();
    initPageTransitions();
    initHeroParallax();

    const isLoginPage = /(^|\/)login\.html$/i.test(window.location.pathname);
    if (!isLoginPage) {
      SkawebAuth.fetchMe();
    }
  });
})();
