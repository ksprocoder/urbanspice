/* ═══════════════════════════════════════════════════
   URBAN SPICE KITCHEN — PREMIUM SCRIPT
   ═══════════════════════════════════════════════════ */

const SUPABASE_URL = 'https://gikxxhbtfpqrmxlzjdzn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_YMXvkZwr_7ZG_XPo6zVR1A_0QMWxa0t';
let supabaseClient = null;
try {
  supabaseClient = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
} catch(e) { console.error('Supabase init failed', e); }

const initApp = () => {
console.log('INIT APP FIRED');
  /* ─── ELEMENTS ──────────────────────────────────── */
  const header      = document.getElementById('siteHeader');
  const hamburger   = document.getElementById('hamburger');
  const navLinks    = document.getElementById('navLinks');
  const mobileOverlay = document.getElementById('mobileOverlay');
  const bttBtn      = document.getElementById('bttBtn');
  const toast       = document.getElementById('toast');
  const toastMsg    = document.getElementById('toastMsg');

  /* ─── STICKY HEADER ─────────────────────────────── */
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('sticky', y > 60);
    bttBtn.classList.toggle('show', y > 500);
    highlightActiveNav(y);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ─── BACK TO TOP ───────────────────────────────── */
  bttBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ─── MOBILE MENU ───────────────────────────────── */
  const openMenu = () => {
    navLinks.classList.add('open');
    hamburger.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    mobileOverlay.classList.add('show');
    document.body.style.overflow = 'hidden';
  };
  const closeMenu = () => {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    mobileOverlay.classList.remove('show');
    document.body.style.overflow = '';
  };

  hamburger.addEventListener('click', () =>
    navLinks.classList.contains('open') ? closeMenu() : openMenu()
  );
  mobileOverlay.addEventListener('click', closeMenu);
  navLinks.querySelectorAll('.nav__link').forEach(l =>
    l.addEventListener('click', closeMenu)
  );

  /* ─── ACTIVE NAV LINK ───────────────────────────── */
  const sections  = document.querySelectorAll('section[id]');
  const navItems  = document.querySelectorAll('.nav__link[href^="#"]');

  function highlightActiveNav(scrollY) {
    let current = '';
    sections.forEach(s => {
      if (s.offsetTop - 130 <= scrollY) current = s.id;
    });
    navItems.forEach(a => {
      a.classList.toggle('active-link', a.getAttribute('href') === `#${current}`);
    });
  }

  /* ─── SCROLL REVEAL ─────────────────────────────── */
  const revealEls = document.querySelectorAll('[data-reveal]');

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      console.log('REVEAL INTERSECTING', entry.target.className);
      const el    = entry.target;
      const delay = parseInt(el.dataset.revealDelay || '0', 10);
      setTimeout(() => el.classList.add('visible'), delay);
      io.unobserve(el);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -56px 0px' });

  console.log('ATTACHING OBSERVER TO', revealEls.length, 'ELEMENTS');
  revealEls.forEach(el => io.observe(el));

  /* ─── MENU TABS ─────────────────────────────────── */
  const tabs   = document.querySelectorAll('.mtab');
  const panels = document.querySelectorAll('.menu__panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach(t => {
        t.classList.remove('mtab--active');
        t.setAttribute('aria-selected', 'false');
      });
      panels.forEach(p => {
        p.classList.remove('active');
        // Re-trigger reveal for newly shown cards
        p.querySelectorAll('[data-reveal]:not(.visible)').forEach(el => {
          io.observe(el);
        });
      });

      tab.classList.add('mtab--active');
      tab.setAttribute('aria-selected', 'true');

      const panel = document.getElementById(`panel-${target}`);
      if (panel) {
        panel.classList.add('active');
        // Immediately trigger reveals in the new panel
        panel.querySelectorAll('[data-reveal]:not(.visible)').forEach((el, i) => {
          setTimeout(() => el.classList.add('visible'), i * 60);
        });
      }
    });
  });

  /* ─── RESERVATION DATE MINIMUM ──────────────────── */
  const dateInput = document.getElementById('resDate');
  if (dateInput) {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const local  = new Date(today.getTime() - offset * 60000);
    dateInput.min = local.toISOString().substring(0, 10);
  }

  /* ─── RESERVATION FORM ──────────────────────────── */
  const resForm = document.getElementById('reservationForm');
  if (resForm) {
    resForm.addEventListener('submit', async e => {
      e.preventDefault();
      const name   = resForm.resName?.value.trim();
      const phone  = resForm.phone?.value.trim();
      const date   = resForm.date?.value;
      const time   = resForm.time?.value;
      const guests = resForm.guests?.value;
      const occasion = resForm.occasion?.value || '';
      const requests = resForm.requests?.value || '';

      if (!name || !phone || !date || !time || !guests) {
        showToast('Please fill in all required fields.', true);
        return;
      }

      const submitBtn = resForm.querySelector('[type="submit"]');
      const origLabel = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             style="animation:spin 0.9s linear infinite">
          <circle cx="12" cy="12" r="10" opacity="0.2"/>
          <path d="M22 12a10 10 0 0 1-10 10" stroke-linecap="round"/>
        </svg>
        Confirming your reservation…`;

      // Inject spinner keyframes once
      if (!document.getElementById('spinKF')) {
        const s = document.createElement('style');
        s.id = 'spinKF';
        s.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
        document.head.appendChild(s);
      }

      try {
        if (supabaseClient) {
          const { error } = await supabaseClient.from('reservations').insert([
            { name, phone, date, time, guests, occasion, requests }
          ]);
          if (error) throw error;
        } else {
          await new Promise(r => setTimeout(r, 1600)); // Fallback
        }

        submitBtn.disabled = false;
        submitBtn.innerHTML = origLabel;
        resForm.reset();
        dateInput && (dateInput.value = '');
        showToast(`🎉 Table reserved for ${name}! Confirmation sent to your phone.`);
      } catch (err) {
        console.error('Supabase Error:', err);
        submitBtn.disabled = false;
        submitBtn.innerHTML = origLabel;
        showToast('Sorry, there was an error processing your reservation.', true);
      }
    });
  }

  /* ─── NEWSLETTER FORM ───────────────────────────── */
  const nlForm = document.getElementById('newsletterForm');
  if (nlForm) {
    nlForm.addEventListener('submit', async e => {
      e.preventDefault();
      const email = document.getElementById('nlEmail')?.value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Please enter a valid email address.', true);
        return;
      }

      try {
        if (supabaseClient) {
          const { error } = await supabaseClient.from('newsletter_subscribers').insert([{ email }]);
          if (error) throw error;
        }
        showToast('✓ You\'re subscribed! Welcome to Urban Spice Kitchen.');
        nlForm.reset();
      } catch (err) {
        console.error('Supabase Error:', err);
        showToast('Sorry, could not subscribe right now. Please try again.', true);
      }
    });
  }

  /* ─── TOAST UTILITY ─────────────────────────────── */
  let toastTimer;
  function showToast(msg, isError = false) {
    clearTimeout(toastTimer);
    toastMsg.textContent = msg;
    toast.classList.toggle('toast--error', isError);
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 4500);
  }

  /* ─── GALLERY LIGHTBOX ──────────────────────────── */
  document.querySelectorAll('.gitem').forEach(item => {
    item.addEventListener('click', () => {
      const img = item.querySelector('img');
      const caption = item.querySelector('.gitem__hover span')?.textContent || '';

      const lb = document.createElement('div');
      lb.style.cssText = `
        position:fixed;inset:0;z-index:9999;
        background:rgba(12,9,6,0.96);backdrop-filter:blur(12px);
        display:flex;align-items:center;justify-content:center;flex-direction:column;
        gap:16px;padding:24px;cursor:zoom-out;
        animation:lbFade 0.25s ease;
      `;

      if (!document.getElementById('lbKF')) {
        const ks = document.createElement('style');
        ks.id = 'lbKF';
        ks.textContent = `
          @keyframes lbFade { from{opacity:0}to{opacity:1} }
          @keyframes lbScale { from{transform:scale(0.92);opacity:0}to{transform:scale(1);opacity:1} }
        `;
        document.head.appendChild(ks);
      }

      const lbImg = document.createElement('img');
      lbImg.src    = img.src.replace(/w=\d+/, 'w=1400');
      lbImg.alt    = img.alt;
      lbImg.style.cssText = `
        max-width:90vw;max-height:80vh;object-fit:contain;
        border-radius:12px;box-shadow:0 24px 80px rgba(0,0,0,0.7);
        animation:lbScale 0.3s ease;
      `;

      const lbCaption = document.createElement('p');
      lbCaption.textContent = caption;
      lbCaption.style.cssText = `
        font-family:'Cormorant Garamond',serif;font-style:italic;
        color:rgba(242,228,200,0.7);font-size:1rem;letter-spacing:0.05em;
      `;

      const closeBtn = document.createElement('button');
      closeBtn.innerHTML = '✕';
      closeBtn.style.cssText = `
        position:fixed;top:20px;right:20px;
        width:42px;height:42px;border-radius:50%;
        background:linear-gradient(135deg,#e8c47a,#c8952a);color:#0c0906;
        font-size:1rem;font-weight:700;cursor:pointer;border:none;
        transition:transform 0.2s;z-index:1;
      `;
      closeBtn.addEventListener('mouseover', () => closeBtn.style.transform = 'scale(1.1) rotate(90deg)');
      closeBtn.addEventListener('mouseout',  () => closeBtn.style.transform = 'scale(1) rotate(0deg)');

      lb.appendChild(lbImg);
      lb.appendChild(lbCaption);
      lb.appendChild(closeBtn);
      document.body.appendChild(lb);
      document.body.style.overflow = 'hidden';

      const closeLb = () => {
        lb.style.opacity = '0';
        lb.style.transition = 'opacity 0.2s ease';
        setTimeout(() => {
          document.body.removeChild(lb);
          document.body.style.overflow = '';
        }, 200);
      };

      lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
      closeBtn.addEventListener('click', closeLb);
      const escHandler = e => {
        if (e.key === 'Escape') { closeLb(); document.removeEventListener('keydown', escHandler); }
      };
      document.addEventListener('keydown', escHandler);
    });
  });

  /* ─── HERO PARALLAX ─────────────────────────────── */
  const heroImg = document.querySelector('.hero__img');
  if (heroImg) {
    window.addEventListener('scroll', () => {
      if (window.scrollY < window.innerHeight) {
        heroImg.style.transform = `scale(1.06) translateY(${window.scrollY * 0.15}px)`;
      }
    }, { passive: true });
  }

  /* ─── SMOOTH HOVER TILT ON HIGHLIGHT CARDS ──────── */
  document.querySelectorAll('.highlight-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width  - 0.5) * 6;
      const y = ((e.clientY - rect.top)  / rect.height - 0.5) * -4;
      card.style.transform = `perspective(800px) rotateX(${y}deg) rotateY(${x}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });

  /* ─── SUBTLE COUNTER ANIMATION for STATS ────────── */
  const counters = document.querySelectorAll('.astat strong');
  const counterIO = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el  = entry.target;
      const raw = el.textContent;
      const num = parseFloat(raw.replace(/[^0-9.]/g, ''));
      const suffix = raw.replace(/[0-9.]/g, '');
      if (isNaN(num)) return;
      let start = 0;
      const step = num / 40;
      const timer = setInterval(() => {
        start = Math.min(start + step, num);
        el.textContent = (Number.isInteger(num) ? Math.round(start) : start.toFixed(1)) + suffix;
        if (start >= num) clearInterval(timer);
      }, 35);
      counterIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  counters.forEach(c => counterIO.observe(c));

  /* ─── INITIAL SCROLL CHECK ──────────────────────── */
  onScroll();

};

if (document.readyState === 'loading') {
  console.log('STATE IS LOADING, WAITING FOR DOMContentLoaded');
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  console.log('STATE IS ALREADY', document.readyState, 'FIRING DIRECTLY');
  initApp();
}
