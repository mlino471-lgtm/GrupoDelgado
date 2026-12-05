(function () {
  const PARTNERS = window.PARTNERS_DATA || [];
  const PROJECTS = window.PARTNER_PROJECTS_DATA || [];
  const I18N = window.I18N_DATA || {};

  let currentLang = (() => {
    try {
      const urlLang = new URLSearchParams(window.location.search).get('lang');
      if (urlLang && I18N[urlLang]) return urlLang;
      const saved = localStorage.getItem('gd_lang');
      return saved && I18N[saved] ? saved : 'es';
    } catch {
      return 'es';
    }
  })();

  let currentFilter = 'all';
  let currentProjectFilter = 'all';
  let currentGalleryFilter = 'all';
  let galleryExpanded = false;
  let currentServiceKey = 'vias';
  let modalPartnerId = null;
  let modalPhotoIdx = 0;
  let lastTriggerEl = null;
  let statsAnimated = false;

  const cardPhotoIdx = Object.fromEntries(PARTNERS.map(p => [p.id, 0]));
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function getNested(obj, path) {
    return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function t(path) {
    return getNested(I18N[currentLang], path) || getNested(I18N.es, path) || '';
  }

  function applyTranslations() {
    const dict = I18N[currentLang] || I18N.es;
    document.documentElement.lang = currentLang;
    document.title = dict.metaTitle;
    const metaDesc = $('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', dict.metaDescription);

    $$('[data-i18n]').forEach(el => {
      const val = getNested(dict, el.dataset.i18n);
      if (typeof val === 'string') el.textContent = val;
    });

    $$('[data-lang-btn]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.langBtn === currentLang));
    });

    const backTop = $('#back-to-top');
    if (backTop && dict.footer?.backToTop) {
      backTop.setAttribute('aria-label', dict.footer.backToTop);
      backTop.title = dict.footer.backToTop;
    }

    renderHeroGlassCards();
    renderHeroStrip();
    renderMarquee();
    renderRows('#quienes-rows', dict.quienes.rows);
    renderStats();
    renderPartners();
    renderFeaturedProjects();
    renderGalleryFilters();
    renderGallery();
    renderServices();
    renderRows('#capacidades-rows', dict.capacidades.rows);
    renderSteps();
    renderModalidades();
    renderRows('#oxi-rows', dict.modalidades.oxiRows);
    renderDiagram(dict.modalidades.diagram);
    renderRows('#terreno-rows', dict.terreno.rows);
    renderRows('#sumarse-rows', dict.sumarse.rows);
    renderFaq();
    renderContactChannels();
    renderContactForm();

    $('#quienes-img').alt = dict.quienes.imgAlt;
    $('#capacidades-img').alt = dict.capacidades.imgAlt;
    $('#terreno-img').alt = dict.terreno.imgAlt;
    $('#sumarse-img').alt = dict.sumarse.imgAlt;
    $('#contacto-img').alt = dict.contacto.imgAlt;

    if (modalPartnerId) renderModalContent();
  }

  function renderRows(selector, rows) {
    const el = $(selector);
    if (!el) return;
    el.innerHTML = rows.map(([title, desc, value]) => `
      <li>
        <div>
          <span class="rows__title">${escapeHtml(title)}</span>
          ${desc ? `<span class="rows__desc">${escapeHtml(desc)}</span>` : ''}
        </div>
        ${value ? `<span class="rows__value">${escapeHtml(value)}</span>` : ''}
      </li>
    `).join('');
  }

  function renderHeroGlassCards() {
    const host = $('#hero-glass-cards');
    if (!host) return;
    const cards = t('hero.glassCards');
    if (!Array.isArray(cards)) return;
    host.innerHTML = cards.map(([title, desc]) => `
      <div class="hero-glass-card">
        <strong>${escapeHtml(title)}</strong>
        <span>${escapeHtml(desc)}</span>
      </div>
    `).join('');
  }

  function renderFeaturedProjects() {
    const grid = $('#projects-grid');
    if (!grid) return;
    const list = PROJECTS.filter(item => currentProjectFilter === 'all' || item.category === currentProjectFilter);
    const ctaSimilar = t('projectsShowcase.ctaSimilar') || 'Solicitar proyecto similar';
    const ctaPhoto = t('projectsShowcase.ctaPhoto') || 'Ampliar foto';

    grid.innerHTML = list.map(proj => {
      const title = proj.title[currentLang] || proj.title.es;
      const loc = proj.location[currentLang] || proj.location.es;
      const impact = proj.impact[currentLang] || proj.impact.es;
      const desc = proj.description[currentLang] || proj.description.es;

      return `
        <article class="project-card" id="project-${escapeHtml(proj.id)}">
          <div class="project-card__media">
            <img src="${escapeHtml(proj.photo)}" alt="${escapeHtml(proj.partnerName)} — ${escapeHtml(title)}" loading="lazy">
            <div class="project-card__badges">
              <span class="glass-pill">${escapeHtml(proj.partnerName)}</span>
              <span class="glass-pill">${escapeHtml(loc)}</span>
            </div>
          </div>
          <div class="project-card__body">
            <span class="project-card__impact">${escapeHtml(impact)}</span>
            <h3 class="project-card__title">${escapeHtml(title)}</h3>
            <p class="project-card__desc">${escapeHtml(desc)}</p>
          </div>
          <div class="project-card__foot">
            <button type="button" class="btn btn--primary btn--sm" data-inquire-project="${escapeHtml(proj.id)}">
              ${escapeHtml(ctaSimilar)} &rarr;
            </button>
            <button type="button" class="btn btn--secondary btn--sm" data-open-partner="${escapeHtml(proj.partnerId)}" data-open-photo-idx="${Number(proj.photoIdx || 0)}">
              ${escapeHtml(ctaPhoto)}
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderHeroStrip() {
    const strip = $('#hero-partner-strip');
    if (!strip) return;
    strip.innerHTML = PARTNERS.map(p => `
      <a class="hero-chip" href="#partner-${p.id}" data-jump-partner="${p.id}">
        <strong>${escapeHtml(p.name)}</strong>
        <span>${escapeHtml(p.country[currentLang] || p.country.es)}</span>
      </a>
    `).join('');
  }

  function renderMarquee() {
    const track = $('#logo-marquee-track');
    if (!track) return;
    const catLabels = t('partners.categories');
    const buildItems = (dup) => PARTNERS.map(p => `
      <a class="marquee-item ${dup ? 'marquee-item--dup' : ''}" href="#partner-${p.id}" data-jump-partner="${p.id}" ${dup ? 'tabindex="-1" aria-hidden="true"' : ''}>
        <div class="marquee-item__logo" style="background:${escapeHtml(p.logoBg || '#ffffff')}">
          <img src="${escapeHtml(p.logo)}" alt="${dup ? '' : 'Logo ' + escapeHtml(p.name)}" loading="lazy">
        </div>
        <div class="marquee-item__meta">
          <strong>${escapeHtml(p.name)}</strong>
          <span>${escapeHtml(catLabels[p.category] || p.category)}</span>
        </div>
      </a>
    `).join('');
    track.innerHTML = buildItems(false) + buildItems(true);
  }

  function renderStats() {
    const box = $('#partners-stats');
    if (!box) return;
    const stats = t('partners.stats');
    box.innerHTML = stats.map(([num, label]) => `
      <div class="stat-card">
        <span class="stat-card__num" data-count-target="${escapeHtml(num)}">${escapeHtml(num)}</span>
        <span class="stat-card__label">${escapeHtml(label)}</span>
      </div>
    `).join('');
  }

  function animateCounters() {
    if (statsAnimated || reducedMotion) return;
    statsAnimated = true;
    $$('[data-count-target]').forEach(el => {
      const targetStr = el.dataset.countTarget || '';
      const m = targetStr.match(/^(\d+)(.*)$/);
      if (!m) return;
      const endVal = parseInt(m[1], 10);
      const suffix = m[2] || '';
      const start = performance.now();
      const dur = 850;
      const step = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${Math.round(endVal * eased)}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = targetStr;
      };
      requestAnimationFrame(step);
    });
  }

  function setCardPhoto(partnerId, nextIdx) {
    const p = PARTNERS.find(x => x.id === partnerId);
    if (!p || !p.photos?.length) return;
    const len = p.photos.length;
    const idx = ((nextIdx % len) + len) % len;
    cardPhotoIdx[partnerId] = idx;
    const ph = p.photos[idx];

    const imgEl = $(`[data-card-photo="${partnerId}"]`);
    const capEl = $(`[data-card-caption="${partnerId}"]`);
    const cntEl = $(`[data-card-counter="${partnerId}"]`);
    if (imgEl) {
      imgEl.style.opacity = '0.45';
      imgEl.src = ph.src;
      imgEl.alt = `${p.name} — ${ph.caption[currentLang] || ''}`;
      requestAnimationFrame(() => { imgEl.style.opacity = '1'; });
    }
    if (capEl) capEl.textContent = ph.caption[currentLang] || '';
    if (cntEl) cntEl.textContent = `${idx + 1} / ${len}`;
    $$(`[data-card-thumb="${partnerId}"]`).forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.dataset.photoIdx) === idx);
    });
  }

  function renderPartners() {
    const grid = $('#partners-grid');
    if (!grid) return;
    const list = currentFilter === 'all'
      ? PARTNERS
      : PARTNERS.filter(p => p.category === currentFilter);

    const viewLabel = t('partners.viewProfile');
    const siteLabel = t('partners.visitSite');
    const prevLabel = t('partners.prevPhoto');
    const nextLabel = t('partners.nextPhoto');
    const catLabels = t('partners.categories');

    grid.innerHTML = list.map(p => {
      const photos = p.photos || [];
      const activeIdx = Math.min(cardPhotoIdx[p.id] || 0, Math.max(0, photos.length - 1));
      const activePhoto = photos[activeIdx];
      const logoClasses = [
        'partner-logo-box',
        p.logoDarkBg ? 'partner-logo-box--dark' : '',
        p.logoScale === 'tall' ? 'partner-logo-box--tall' : ''
      ].filter(Boolean).join(' ');

      const thumbsHtml = photos.length > 1 ? `
        <div class="partner-card__thumbs" aria-label="Fotos de ${escapeHtml(p.name)}">
          ${photos.map((ph, idx) => `
            <button type="button" class="thumb-dot ${idx === activeIdx ? 'is-active' : ''}" data-card-thumb="${p.id}" data-photo-idx="${idx}" aria-label="${escapeHtml(p.name)} #${idx + 1}">
              <img src="${escapeHtml(ph.src)}" alt="" loading="lazy">
            </button>
          `).join('')}
        </div>
      ` : '';

      return `
        <article class="partner-card" id="partner-${p.id}">
          <div class="partner-card__media" data-card-stage="${p.id}">
            <img class="partner-card__photo" data-card-photo="${p.id}" src="${escapeHtml(activePhoto.src)}" alt="${escapeHtml(p.name)} — ${escapeHtml(activePhoto.caption[currentLang] || '')}" loading="lazy">
            <span class="partner-card__counter" data-card-counter="${p.id}">${activeIdx + 1} / ${photos.length}</span>
            ${photos.length > 1 ? `
              <button type="button" class="partner-card__nav partner-card__nav--prev" data-card-prev="${p.id}" aria-label="${escapeHtml(prevLabel)}">&#8249;</button>
              <button type="button" class="partner-card__nav partner-card__nav--next" data-card-next="${p.id}" aria-label="${escapeHtml(nextLabel)}">&#8250;</button>
            ` : ''}
            <div class="partner-card__media-overlay">
              <p class="partner-card__caption" data-card-caption="${p.id}">${escapeHtml(activePhoto.caption[currentLang] || '')}</p>
              ${thumbsHtml}
            </div>
          </div>
          <div class="partner-card__body">
            <div class="partner-card__brand">
              <div class="${logoClasses}" style="background:${escapeHtml(p.logoBg || '#ffffff')}">
                <img src="${escapeHtml(p.logo)}" alt="Logo ${escapeHtml(p.name)}" loading="lazy">
              </div>
              <div class="partner-meta">
                <span class="partner-cat">${escapeHtml(catLabels[p.category] || p.category)}</span>
                <span class="partner-country">${escapeHtml(p.country[currentLang] || p.country.es)}</span>
              </div>
            </div>
            <div>
              <h3 class="partner-card__title">${escapeHtml(p.name)}</h3>
              <p class="partner-card__legal">${escapeHtml(p.legalName)}</p>
            </div>
            <p class="partner-card__summary">${escapeHtml(p.summary[currentLang] || p.summary.es)}</p>
            <div class="partner-tags">
              ${(p.highlights[currentLang] || p.highlights.es).map(tag => `<span class="partner-tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
          </div>
          <div class="partner-card__foot">
            <button type="button" class="btn btn--secondary btn--sm" data-open-partner="${p.id}">
              ${escapeHtml(viewLabel)} (${photos.length})
            </button>
            <a class="partner-ext-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(siteLabel)} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderGalleryFilters() {
    const bar = $('#gallery-filters');
    if (!bar) return;
    const allBtn = `<button type="button" class="filter-btn" data-gallery-filter="all" aria-pressed="${currentGalleryFilter === 'all'}">${escapeHtml(t('partners.galleryAll'))}</button>`;
    const partnerBtns = PARTNERS.map(p => `
      <button type="button" class="filter-btn" data-gallery-filter="${p.id}" aria-pressed="${currentGalleryFilter === p.id}">
        ${escapeHtml(p.name)} (${p.photos.length})
      </button>
    `).join('');
    bar.innerHTML = allBtn + partnerBtns;
  }

  function getGalleryItems() {
    if (currentGalleryFilter !== 'all') {
      const p = PARTNERS.find(x => x.id === currentGalleryFilter);
      if (!p) return [];
      return p.photos.map((ph, idx) => ({ partner: p, photo: ph, idx }));
    }
    // Interleave photos round-robin across all 7 partners so compact view showcases every partner
    const items = [];
    const maxLen = Math.max(...PARTNERS.map(p => p.photos.length));
    for (let i = 0; i < maxLen; i++) {
      for (const p of PARTNERS) {
        if (p.photos[i]) items.push({ partner: p, photo: p.photos[i], idx: i });
      }
    }
    return items;
  }

  function renderGallery() {
    const grid = $('#partner-gallery-grid');
    const actions = $('#gallery-actions');
    if (!grid || !actions) return;

    const allItems = getGalleryItems();
    const limit = currentGalleryFilter === 'all' && !galleryExpanded ? 12 : allItems.length;
    const visible = allItems.slice(0, limit);

    grid.innerHTML = visible.map(({ partner, photo, idx }) => `
      <button type="button" class="gallery-tile" data-open-partner="${partner.id}" data-open-photo-idx="${idx}">
        <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(partner.name)} — ${escapeHtml(photo.caption[currentLang] || '')}" loading="lazy">
        <span class="gallery-tile__badge">${escapeHtml(partner.name)}</span>
        <span class="gallery-tile__caption">${escapeHtml(photo.caption[currentLang] || '')}</span>
      </button>
    `).join('');

    if (currentGalleryFilter === 'all' && allItems.length > 12) {
      actions.innerHTML = `
        <button type="button" class="btn btn--secondary" id="gallery-toggle-btn">
          ${escapeHtml(galleryExpanded ? t('partners.galleryShowLess') : t('partners.galleryShowAll'))}
        </button>
      `;
    } else {
      actions.innerHTML = '';
    }
  }

  function renderServices() {
    const list = $('#servicios-list');
    if (!list) return;
    const items = t('servicios.items');
    list.innerHTML = items.map(item => `
      <li class="peek-row ${item.key === currentServiceKey ? 'is-active' : ''}" data-service-key="${item.key}" tabindex="0">
        <span class="peek-row__title">${escapeHtml(item.title)}</span>
        <p class="peek-row__desc">${escapeHtml(item.desc)}</p>
      </li>
    `).join('');
    updateServiceVisual();
  }

  function updateServiceVisual() {
    const items = t('servicios.items');
    const active = items.find(i => i.key === currentServiceKey) || items[0];
    $$('#servicios-list .peek-row').forEach(row => {
      row.classList.toggle('is-active', row.dataset.serviceKey === active.key);
    });
    $$('#servicios-stage img').forEach(img => {
      img.classList.toggle('is-active', img.dataset.peekFor === active.key);
    });
    const cap = $('#servicios-caption');
    if (cap) cap.textContent = active.caption;
  }

  function renderSteps() {
    const grid = $('#como-grid');
    if (!grid) return;
    const steps = t('como.steps');
    const imgs = [
      'assets/obras/como-1.webp',
      'assets/obras/como-2.webp',
      'assets/obras/como-3.webp',
      'assets/obras/como-4.webp'
    ];
    grid.innerHTML = steps.map(([num, title, desc], idx) => `
      <article class="step-card">
        <div class="step-card__img">
          <img src="${imgs[idx]}" loading="lazy" alt="${escapeHtml(title)}">
          <span class="step-card__num">${escapeHtml(num)}</span>
        </div>
        <div class="step-card__body">
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(desc)}</p>
        </div>
      </article>
    `).join('');
  }

  function renderModalidades() {
    const grid = $('#modes-grid');
    if (!grid) return;
    const cards = t('modalidades.cards');
    grid.innerHTML = cards.map(([title, desc, tag]) => `
      <article class="mode-card">
        <span class="mode-card__tag">${escapeHtml(tag)}</span>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(desc)}</p>
      </article>
    `).join('');
  }

  function renderDiagram(d) {
    if (!d) return;
    const map = {
      'dg-root': d.root,
      'dg-b1': d.b1,
      'dg-b1a': d.b1a,
      'dg-b1b': d.b1b,
      'dg-b2': d.b2,
      'dg-b2a': d.b2a,
      'dg-b3': d.b3,
      'dg-b3a': d.b3a
    };
    Object.entries(map).forEach(([id, txt]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    });
  }

  function renderFaq() {
    const box = $('#faq-list');
    if (!box) return;
    const items = t('faq.items');
    box.innerHTML = items.map(([q, a], idx) => `
      <details class="faq-item" ${idx === 0 ? 'open' : ''}>
        <summary>${escapeHtml(q)}</summary>
        <p>${escapeHtml(a)}</p>
      </details>
    `).join('');
  }

  function renderContactChannels() {
    const el = $('#contacto-channels');
    if (!el) return;
    const channels = t('contacto.channels');
    el.innerHTML = channels.map(([title, desc, mail]) => `
      <li>
        <div>
          <span class="rows__title">${escapeHtml(title)}</span>
          <span class="rows__desc">${escapeHtml(desc)}</span>
          ${mail ? `<a class="contact-mail" href="mailto:${escapeHtml(mail)}">${escapeHtml(mail)}</a>` : ''}
        </div>
      </li>
    `).join('');
  }

  function renderContactForm() {
    const f = t('contacto.form');
    if (!f) return;
    $('#f-name').placeholder = f.namePh;
    $('#f-org').placeholder = f.orgPh;
    $('#f-email').placeholder = f.emailPh;
    $('#f-msg').placeholder = f.msgPh;
    const select = $('#f-topic');
    const prevIdx = select.selectedIndex >= 0 ? select.selectedIndex : 0;
    select.innerHTML = f.topics.map(tp => `<option value="${escapeHtml(tp)}">${escapeHtml(tp)}</option>`).join('');
    select.selectedIndex = Math.min(prevIdx, f.topics.length - 1);
  }

  /* ------------------------------------------------ Modal */
  function openPartnerModal(id, photoIdx = 0, triggerEl = null) {
    const p = PARTNERS.find(x => x.id === id);
    if (!p) return;
    lastTriggerEl = triggerEl || document.activeElement;
    modalPartnerId = id;
    modalPhotoIdx = photoIdx;
    renderModalContent();
    const modal = $('#partner-modal');
    modal.hidden = false;
    document.body.classList.add('modal-open');
    $('#modal-close').focus();
  }

  function closePartnerModal() {
    const modal = $('#partner-modal');
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    modalPartnerId = null;
    if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
      lastTriggerEl.focus();
    }
  }

  function renderModalContent() {
    const p = PARTNERS.find(x => x.id === modalPartnerId);
    if (!p) return;
    const photos = p.photos || [];
    modalPhotoIdx = ((modalPhotoIdx % photos.length) + photos.length) % photos.length;
    const ph = photos[modalPhotoIdx];
    const catLabels = t('partners.categories');

    const logoBox = $('#modal-logo-box');
    logoBox.style.background = p.logoBg || '#ffffff';
    logoBox.classList.toggle('partner-logo-box--dark', !!p.logoDarkBg);
    logoBox.classList.toggle('partner-logo-box--tall', p.logoScale === 'tall');
    const logoImg = $('#modal-logo');
    logoImg.src = p.logo;
    logoImg.alt = `Logo ${p.name}`;

    $('#modal-category').textContent = `${catLabels[p.category] || p.category} · ${p.country[currentLang] || p.country.es}`;
    $('#modal-title').textContent = p.name;
    $('#modal-legal').textContent = p.legalName;
    $('#modal-summary').textContent = p.summary[currentLang] || p.summary.es;

    $('#modal-highlights').innerHTML = (p.highlights[currentLang] || p.highlights.es)
      .map(h => `<span class="partner-tag">${escapeHtml(h)}</span>`).join('');

    $('#modal-projects').innerHTML = (p.keyProjects[currentLang] || p.keyProjects.es)
      .map(item => `<li>${escapeHtml(item)}</li>`).join('');

    const siteBtn = $('#modal-site-link');
    siteBtn.href = p.url;
    siteBtn.textContent = `${t('partners.visitSite')} ↗`;

    const mainPhoto = $('#modal-photo');
    mainPhoto.src = ph.src;
    mainPhoto.alt = `${p.name} — ${ph.caption[currentLang] || ''}`;
    $('#modal-caption').textContent = `${modalPhotoIdx + 1}/${photos.length} — ${ph.caption[currentLang] || ''}`;

    $('#modal-thumbs').innerHTML = photos.map((item, idx) => `
      <button type="button" class="modal__thumb ${idx === modalPhotoIdx ? 'is-active' : ''}" data-modal-thumb="${idx}" aria-label="Foto ${idx + 1}">
        <img src="${escapeHtml(item.src)}" alt="">
      </button>
    `).join('');

    $('#modal-prev').setAttribute('aria-label', t('partners.modalPrev'));
    $('#modal-next').setAttribute('aria-label', t('partners.modalNext'));
    $('#modal-close').setAttribute('aria-label', t('partners.modalClose'));
  }

  /* ------------------------------------------------ Events */
  function bindEvents() {
    document.addEventListener('click', e => {
      const langBtn = e.target.closest('[data-lang-btn]');
      if (langBtn) {
        const nextLang = langBtn.dataset.langBtn;
        if (I18N[nextLang] && nextLang !== currentLang) {
          currentLang = nextLang;
          try {
            localStorage.setItem('gd_lang', currentLang);
            const url = new URL(window.location.href);
            url.searchParams.set('lang', currentLang);
            window.history.replaceState({}, '', url);
          } catch {}
          applyTranslations();
        }
        return;
      }

      const filterBtn = e.target.closest('[data-filter]');
      if (filterBtn) {
        currentFilter = filterBtn.dataset.filter;
        $$('#partner-filters .filter-btn').forEach(b => {
          b.setAttribute('aria-pressed', String(b.dataset.filter === currentFilter));
        });
        renderPartners();
        return;
      }

      const projFilterBtn = e.target.closest('[data-project-filter]');
      if (projFilterBtn) {
        currentProjectFilter = projFilterBtn.dataset.projectFilter;
        $$('#projects-filters .filter-btn').forEach(b => {
          b.setAttribute('aria-pressed', String(b.dataset.projectFilter === currentProjectFilter));
        });
        renderFeaturedProjects();
        return;
      }

      const inquireBtn = e.target.closest('[data-inquire-project]');
      if (inquireBtn) {
        const proj = PROJECTS.find(item => item.id === inquireBtn.dataset.inquireProject);
        if (proj) {
          const title = proj.title[currentLang] || proj.title.es;
          const tmpl = t('projectsShowcase.inquiryTemplate') || 'Hola, deseo información sobre "{title}" ({partner}).';
          const topicEl = $('#f-topic');
          const msgEl = $('#f-msg');
          const nameEl = $('#f-name');
          const contactSec = $('#contacto');
          if (topicEl && typeof proj.contactTopicIdx === 'number' && topicEl.options[proj.contactTopicIdx]) {
            topicEl.selectedIndex = proj.contactTopicIdx;
          }
          if (msgEl) {
            msgEl.value = tmpl.replace('{title}', title).replace('{partner}', proj.partnerName);
          }
          if (contactSec) {
            contactSec.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
          }
          if (nameEl) {
            setTimeout(() => nameEl.focus({ preventScroll: true }), 180);
          }
        }
        return;
      }

      const galFilterBtn = e.target.closest('[data-gallery-filter]');
      if (galFilterBtn) {
        currentGalleryFilter = galFilterBtn.dataset.galleryFilter;
        $$('#gallery-filters .filter-btn').forEach(b => {
          b.setAttribute('aria-pressed', String(b.dataset.galleryFilter === currentGalleryFilter));
        });
        renderGallery();
        return;
      }

      if (e.target.closest('#gallery-toggle-btn')) {
        galleryExpanded = !galleryExpanded;
        renderGallery();
        return;
      }

      const prevCardBtn = e.target.closest('[data-card-prev]');
      if (prevCardBtn) {
        e.stopPropagation();
        const id = prevCardBtn.dataset.cardPrev;
        setCardPhoto(id, (cardPhotoIdx[id] || 0) - 1);
        return;
      }

      const nextCardBtn = e.target.closest('[data-card-next]');
      if (nextCardBtn) {
        e.stopPropagation();
        const id = nextCardBtn.dataset.cardNext;
        setCardPhoto(id, (cardPhotoIdx[id] || 0) + 1);
        return;
      }

      const cardThumb = e.target.closest('[data-card-thumb]');
      if (cardThumb) {
        e.stopPropagation();
        setCardPhoto(cardThumb.dataset.cardThumb, Number(cardThumb.dataset.photoIdx));
        return;
      }

      const openBtn = e.target.closest('[data-open-partner]');
      if (openBtn) {
        const id = openBtn.dataset.openPartner;
        const idx = openBtn.dataset.openPhotoIdx !== undefined
          ? Number(openBtn.dataset.openPhotoIdx)
          : (cardPhotoIdx[id] || 0);
        openPartnerModal(id, idx, openBtn);
        return;
      }

      const cardStage = e.target.closest('[data-card-stage]');
      if (cardStage && !e.target.closest('button')) {
        const id = cardStage.dataset.cardStage;
        openPartnerModal(id, cardPhotoIdx[id] || 0, cardStage);
        return;
      }

      const jumpChip = e.target.closest('[data-jump-partner]');
      if (jumpChip) {
        const id = jumpChip.dataset.jumpPartner;
        if (currentFilter !== 'all') {
          currentFilter = 'all';
          $$('#partner-filters .filter-btn').forEach(b => {
            b.setAttribute('aria-pressed', String(b.dataset.filter === 'all'));
          });
          renderPartners();
        }
        const target = document.getElementById(`partner-${id}`);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      const modalThumb = e.target.closest('[data-modal-thumb]');
      if (modalThumb) {
        modalPhotoIdx = Number(modalThumb.dataset.modalThumb);
        renderModalContent();
        return;
      }

      if (e.target.id === 'partner-modal') {
        closePartnerModal();
      }
    });

    // Spotlight copper glow on partner cards
    if (!reducedMotion) {
      document.addEventListener('pointermove', e => {
        const card = e.target.closest?.('.partner-card');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        card.style.setProperty('--my', `${e.clientY - rect.top}px`);
      }, { passive: true });
    }

    $('#modal-close').addEventListener('click', closePartnerModal);
    $('#modal-prev').addEventListener('click', () => {
      modalPhotoIdx -= 1;
      renderModalContent();
    });
    $('#modal-next').addEventListener('click', () => {
      modalPhotoIdx += 1;
      renderModalContent();
    });

    document.addEventListener('keydown', e => {
      if (modalPartnerId) {
        if (e.key === 'Escape') closePartnerModal();
        else if (e.key === 'ArrowLeft') { modalPhotoIdx -= 1; renderModalContent(); }
        else if (e.key === 'ArrowRight') { modalPhotoIdx += 1; renderModalContent(); }
        return;
      }
      if (e.key === 'Escape' && $('#mobile-drawer').classList.contains('is-open')) {
        toggleDrawer(false);
      }
    });

    // Services interactive peek
    const srvList = $('#servicios-list');
    srvList.addEventListener('pointerenter', e => {
      const row = e.target.closest('[data-service-key]');
      if (row) {
        currentServiceKey = row.dataset.serviceKey;
        updateServiceVisual();
      }
    }, true);
    srvList.addEventListener('click', e => {
      const row = e.target.closest('[data-service-key]');
      if (row) {
        currentServiceKey = row.dataset.serviceKey;
        updateServiceVisual();
      }
    });
    srvList.addEventListener('focusin', e => {
      const row = e.target.closest('[data-service-key]');
      if (row) {
        currentServiceKey = row.dataset.serviceKey;
        updateServiceVisual();
      }
    });

    // Mobile drawer
    const navToggle = $('#nav-toggle');
    const drawer = $('#mobile-drawer');
    function toggleDrawer(force) {
      const open = force !== undefined ? force : !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      navToggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('nav-locked', open);
    }
    navToggle.addEventListener('click', () => toggleDrawer());
    drawer.addEventListener('click', e => {
      if (e.target.closest('a[href]')) toggleDrawer(false);
    });

    // Back to top
    const backTopBtn = $('#back-to-top');
    backTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    // Contact form mailto
    $('#contact-form').addEventListener('submit', e => {
      e.preventDefault();
      const form = e.target;
      const status = $('#form-status');
      const name = $('#f-name').value.trim();
      const org = $('#f-org').value.trim();
      const email = $('#f-email').value.trim();
      const topic = $('#f-topic').value;
      const msg = $('#f-msg').value.trim();
      const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name || !org || !emailOk || !msg) {
        status.textContent = t('contacto.form.errRequired');
        status.className = 'form-status is-error';
        return;
      }

      const subject = encodeURIComponent(`[Grupo Delgado] ${topic} — ${org}`);
      const body = encodeURIComponent(
        `Nombre / Nome: ${name}\nEmpresa / Entidad: ${org}\nE-mail: ${email}\nÁrea: ${topic}\n\nMensaje:\n${msg}`
      );
      window.location.href = `mailto:empresas@grupodelgado.pe?subject=${subject}&body=${body}`;
      status.textContent = t('contacto.form.successMsg');
      status.className = 'form-status is-ok';
      form.reset();
    });

    // Sticky nav shadow, scroll progress bar, hero parallax & active scroll-spy
    const navEl = $('#site-nav');
    const progressEl = $('#scroll-progress');
    const heroImg = $('#hero-bg-img');
    const navLinks = $$('.nav__links .nav__link');
    const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    let ticking = false;

    function updateScrollEffects() {
      ticking = false;
      const scrollY = window.scrollY;
      const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, scrollY / docMax));

      navEl.classList.toggle('is-scrolled', scrollY > 24);
      backTopBtn.classList.toggle('is-visible', scrollY > 560);
      if (progressEl) progressEl.style.transform = `scaleX(${pct.toFixed(4)})`;

      if (heroImg && !reducedMotion && window.innerWidth >= 768 && scrollY < 900) {
        heroImg.style.setProperty('--hero-parallax', `${(scrollY * 0.16).toFixed(1)}px`);
      }

      const y = scrollY + 130;
      let activeId = null;
      for (const sec of sections) {
        if (sec.offsetTop <= y) activeId = sec.id;
      }
      navLinks.forEach(a => {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${activeId}`);
      });
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateScrollEffects);
      }
    }, { passive: true });
    updateScrollEffects();

    // Subtle reveal animation & counter trigger
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            if (entry.target.id === 'partners-stats') animateCounters();
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      $$('[data-reveal]').forEach(el => io.observe(el));
    } else {
      $$('[data-reveal]').forEach(el => el.classList.add('is-visible'));
    }
  }

  applyTranslations();
  bindEvents();
})();
