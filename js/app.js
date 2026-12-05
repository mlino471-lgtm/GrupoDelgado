(function () {
  const PARTNERS = window.PARTNERS_DATA || [];
  const PROJECTS = window.PARTNER_PROJECTS_DATA || [];
  const I18N = window.I18N_DATA || {};
  const isGalleryPage = document.body?.dataset?.page === 'gallery';

  const urlParams = (() => {
    try {
      return new URLSearchParams(window.location.search);
    } catch {
      return new URLSearchParams();
    }
  })();

  let currentLang = (() => {
    try {
      const urlLang = urlParams.get('lang');
      if (urlLang && I18N[urlLang]) return urlLang;
      const saved = localStorage.getItem('gd_lang');
      return saved && I18N[saved] ? saved : 'es';
    } catch {
      return 'es';
    }
  })();

  let currentFilter = 'all';
  let currentProjectFilter = 'all';
  let currentGalleryFilter = (() => {
    if (!isGalleryPage) return 'all';
    const partnerParam = urlParams.get('partner');
    return partnerParam && PARTNERS.some(p => p.id === partnerParam) ? partnerParam : 'all';
  })();
  let currentServiceKey = 'vias';
  let modalPartnerId = null;
  let modalPhotoIdx = 0;
  let lastTriggerEl = null;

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

  function buildPageHref(base) {
    const [file, hash] = base.split('#');
    const query = currentLang !== 'es' ? `?lang=${encodeURIComponent(currentLang)}` : '';
    return `${file}${query}${hash ? `#${hash}` : ''}`;
  }

  function applyTranslations() {
    const dict = I18N[currentLang] || I18N.es;
    document.documentElement.lang = currentLang;

    const metaTitle = (isGalleryPage && dict.galleryPage?.metaTitle) || dict.metaTitle;
    const metaDescription = (isGalleryPage && dict.galleryPage?.metaDescription) || dict.metaDescription;
    if (metaTitle) document.title = metaTitle;
    const metaDesc = $('meta[name="description"]');
    if (metaDesc && metaDescription) metaDesc.setAttribute('content', metaDescription);

    $$('[data-i18n]').forEach(el => {
      const val = getNested(dict, el.dataset.i18n);
      if (typeof val === 'string') el.textContent = val;
    });

    $$('[data-i18n-aria]').forEach(el => {
      const val = getNested(dict, el.dataset.i18nAria);
      if (typeof val === 'string') el.setAttribute('aria-label', val);
    });

    $$('[data-page-link]').forEach(a => {
      a.setAttribute('href', buildPageHref(a.dataset.pageLink || ''));
    });

    $$('[data-lang-btn]').forEach(btn => {
      btn.setAttribute('aria-pressed', String(btn.dataset.langBtn === currentLang));
    });

    const navToggle = $('#nav-toggle');
    if (navToggle && dict.nav?.menuLabel) {
      navToggle.setAttribute('aria-label', dict.nav.menuLabel);
    }

    const backTop = $('#back-to-top');
    if (backTop && dict.footer?.backToTop) {
      backTop.setAttribute('aria-label', dict.footer.backToTop);
      backTop.title = dict.footer.backToTop;
    }

    renderHeroGlassCards();
    renderPageHeroPills();
    renderMarquee();
    if ($('#quienes-rows') && dict.quienes?.rows) renderRows('#quienes-rows', dict.quienes.rows);
    renderPartners();
    renderFeaturedProjects();
    renderGalleryFilters();
    renderGallery();
    renderServices();
    renderModalidades();
    if ($('#oxi-rows') && dict.modalidades?.oxiRows) renderRows('#oxi-rows', dict.modalidades.oxiRows);
    if (dict.modalidades?.diagram) renderDiagram(dict.modalidades.diagram);
    renderFaq();
    renderContactChannels();
    renderContactForm();

    if ($('#hero-bg-img') && dict.hero?.imgAlt) $('#hero-bg-img').alt = dict.hero.imgAlt;
    if ($('#gallery-hero-img') && dict.galleryPage?.heroImgAlt) $('#gallery-hero-img').alt = dict.galleryPage.heroImgAlt;
    if ($('#quienes-img') && dict.quienes?.imgAlt) $('#quienes-img').alt = dict.quienes.imgAlt;
    if ($('#contacto-img') && dict.contacto?.imgAlt) $('#contacto-img').alt = dict.contacto.imgAlt;
    if (Array.isArray(dict.servicios?.items)) {
      dict.servicios.items.forEach(item => {
        const img = $(`#servicios-stage img[data-peek-for="${item.key}"]`);
        if (img && item.title) img.alt = item.title;
      });
    }

    if (modalPartnerId) renderModalContent();
  }

  function renderRows(selector, rows) {
    const el = $(selector);
    if (!el || !Array.isArray(rows)) return;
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

  function renderPageHeroPills() {
    const host = $('#page-hero-pills');
    if (!host) return;
    const pills = t('galleryPage.pills');
    if (!Array.isArray(pills)) return;
    host.innerHTML = pills.map(label => `<span class="glass-pill">${escapeHtml(label)}</span>`).join('');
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

  function renderPartners() {
    const grid = $('#partners-grid');
    if (!grid) return;
    const list = currentFilter === 'all'
      ? PARTNERS
      : PARTNERS.filter(p => p.category === currentFilter);

    const viewLabel = t('partners.viewProfile');
    const siteLabel = t('partners.visitSite');
    const photosCountTmpl = t('partners.photosCount') || '{n} fotos';
    const catLabels = t('partners.categories');

    grid.innerHTML = list.map(p => {
      const photos = p.photos || [];
      const cover = photos[0];
      const logoClasses = [
        'partner-logo-box',
        p.logoDarkBg ? 'partner-logo-box--dark' : '',
        p.logoScale === 'tall' ? 'partner-logo-box--tall' : ''
      ].filter(Boolean).join(' ');
      const countText = photosCountTmpl.replace('{n}', photos.length);

      return `
        <article class="partner-card" id="partner-${p.id}">
          <div class="partner-card__media" data-open-partner="${p.id}" data-open-photo-idx="0" role="button" tabindex="0" aria-label="${escapeHtml(p.name)} — ${escapeHtml(viewLabel)}">
            ${cover ? `<img class="partner-card__photo" src="${escapeHtml(cover.src)}" alt="${escapeHtml(p.name)} — ${escapeHtml(cover.caption[currentLang] || '')}" loading="lazy">` : ''}
            <span class="glass-pill partner-card__count-pill">${escapeHtml(countText)}</span>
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
            <h3 class="partner-card__title">${escapeHtml(p.name)}</h3>
            <p class="partner-card__summary">${escapeHtml(p.summary[currentLang] || p.summary.es)}</p>
            <div class="partner-tags">
              ${(p.highlights[currentLang] || p.highlights.es).slice(0, 3).map(tag => `<span class="partner-tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
          </div>
          <div class="partner-card__foot">
            <button type="button" class="btn btn--secondary btn--sm" data-open-partner="${p.id}">
              ${escapeHtml(viewLabel)}
            </button>
            <a class="partner-ext-link" href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">
              ${escapeHtml(siteLabel)} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </article>
      `;
    }).join('');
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
    if (!grid) return;

    const allItems = getGalleryItems();
    grid.innerHTML = allItems.map(({ partner, photo, idx }) => `
      <button type="button" class="gallery-tile" data-open-partner="${partner.id}" data-open-photo-idx="${idx}">
        <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(partner.name)} — ${escapeHtml(photo.caption[currentLang] || '')}" loading="lazy">
        <span class="gallery-tile__badge">${escapeHtml(partner.name)}</span>
        <span class="gallery-tile__caption">${escapeHtml(photo.caption[currentLang] || '')}</span>
      </button>
    `).join('');
  }

  function renderServices() {
    const list = $('#servicios-list');
    if (!list) return;
    const items = t('servicios.items');
    if (!Array.isArray(items)) return;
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
    if (!Array.isArray(items) || !items.length) return;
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

  function renderModalidades() {
    const grid = $('#modes-grid');
    if (!grid) return;
    const cards = t('modalidades.cards');
    if (!Array.isArray(cards)) return;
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
    if (!Array.isArray(items)) return;
    box.innerHTML = items.map(([q, a]) => `
      <details class="faq-item">
        <summary>${escapeHtml(q)}</summary>
        <p>${escapeHtml(a)}</p>
      </details>
    `).join('');
  }

  function renderContactChannels() {
    const el = $('#contacto-channels');
    if (!el) return;
    const channels = t('contacto.channels');
    if (!Array.isArray(channels)) return;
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
    if (!f || !$('#f-name')) return;
    $('#f-name').placeholder = f.namePh;
    $('#f-org').placeholder = f.orgPh;
    $('#f-email').placeholder = f.emailPh;
    $('#f-msg').placeholder = f.msgPh;
    const select = $('#f-topic');
    if (!select) return;
    const prevIdx = select.selectedIndex >= 0 ? select.selectedIndex : 0;
    select.innerHTML = f.topics.map(tp => `<option value="${escapeHtml(tp)}">${escapeHtml(tp)}</option>`).join('');
    select.selectedIndex = Math.min(prevIdx, f.topics.length - 1);
  }

  function preFillProjectInquiry(proj, immediate = false) {
    if (!proj) return;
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
      contactSec.scrollIntoView({ behavior: immediate || reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
    if (nameEl) {
      setTimeout(() => nameEl.focus({ preventScroll: true }), 180);
    }
  }

  /* ------------------------------------------------ Modal */
  function openPartnerModal(id, photoIdx = 0, triggerEl = null) {
    const p = PARTNERS.find(x => x.id === id);
    const modal = $('#partner-modal');
    if (!p || !modal) return;
    lastTriggerEl = triggerEl || document.activeElement;
    modalPartnerId = id;
    modalPhotoIdx = photoIdx;
    renderModalContent();
    modal.hidden = false;
    document.body.classList.add('modal-open');
    $('#modal-close')?.focus();
  }

  function closePartnerModal() {
    const modal = $('#partner-modal');
    if (!modal || modal.hidden) return;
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
    if (logoBox) {
      logoBox.style.background = p.logoBg || '#ffffff';
      logoBox.classList.toggle('partner-logo-box--dark', !!p.logoDarkBg);
      logoBox.classList.toggle('partner-logo-box--tall', p.logoScale === 'tall');
    }
    const logoImg = $('#modal-logo');
    if (logoImg) {
      logoImg.src = p.logo;
      logoImg.alt = `Logo ${p.name}`;
    }

    if ($('#modal-category')) $('#modal-category').textContent = `${catLabels[p.category] || p.category} · ${p.country[currentLang] || p.country.es}`;
    if ($('#modal-title')) $('#modal-title').textContent = p.name;
    if ($('#modal-legal')) $('#modal-legal').textContent = p.legalName;
    if ($('#modal-summary')) $('#modal-summary').textContent = p.summary[currentLang] || p.summary.es;

    if ($('#modal-highlights')) {
      $('#modal-highlights').innerHTML = (p.highlights[currentLang] || p.highlights.es)
        .map(h => `<span class="partner-tag">${escapeHtml(h)}</span>`).join('');
    }
    if ($('#modal-projects')) {
      $('#modal-projects').innerHTML = (p.keyProjects[currentLang] || p.keyProjects.es)
        .map(item => `<li>${escapeHtml(item)}</li>`).join('');
    }

    const siteBtn = $('#modal-site-link');
    if (siteBtn) {
      siteBtn.href = p.url;
      siteBtn.textContent = `${t('partners.visitSite')} ↗`;
    }

    const galBtn = $('#modal-gallery-link');
    if (galBtn) {
      galBtn.textContent = t('partners.modalGalleryBtn') || 'Ver en Galería';
      if (isGalleryPage) {
        galBtn.href = '#fotos';
        galBtn.dataset.modalGalleryPartner = p.id;
      } else {
        const langQ = currentLang !== 'es' ? `&lang=${encodeURIComponent(currentLang)}` : '';
        galBtn.href = `galeria.html?partner=${encodeURIComponent(p.id)}${langQ}#fotos`;
        delete galBtn.dataset.modalGalleryPartner;
      }
    }

    const mainPhoto = $('#modal-photo');
    if (mainPhoto && ph) {
      mainPhoto.src = ph.src;
      mainPhoto.alt = `${p.name} — ${ph.caption[currentLang] || ''}`;
    }
    if ($('#modal-caption') && ph) {
      $('#modal-caption').textContent = `${modalPhotoIdx + 1}/${photos.length} — ${ph.caption[currentLang] || ''}`;
    }

    if ($('#modal-thumbs')) {
      const photoWord = t('partners.photoLabel') || 'Foto';
      $('#modal-thumbs').innerHTML = photos.map((item, idx) => `
        <button type="button" class="modal__thumb ${idx === modalPhotoIdx ? 'is-active' : ''}" data-modal-thumb="${idx}" aria-label="${escapeHtml(photoWord)} ${idx + 1}">
          <img src="${escapeHtml(item.src)}" alt="">
        </button>
      `).join('');
    }

    $('#modal-prev')?.setAttribute('aria-label', t('partners.modalPrev'));
    $('#modal-next')?.setAttribute('aria-label', t('partners.modalNext'));
    $('#modal-close')?.setAttribute('aria-label', t('partners.modalClose'));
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
          if ($('#contacto')) {
            preFillProjectInquiry(proj);
          } else {
            const langQ = currentLang !== 'es' ? `&lang=${encodeURIComponent(currentLang)}` : '';
            window.location.href = `index.html?project=${encodeURIComponent(proj.id)}${langQ}#contacto`;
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

      const modalGalBtn = e.target.closest('#modal-gallery-link');
      if (modalGalBtn && modalGalBtn.dataset.modalGalleryPartner) {
        e.preventDefault();
        currentGalleryFilter = modalGalBtn.dataset.modalGalleryPartner;
        $$('#gallery-filters .filter-btn').forEach(b => {
          b.setAttribute('aria-pressed', String(b.dataset.galleryFilter === currentGalleryFilter));
        });
        renderGallery();
        closePartnerModal();
        $('#fotos')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        return;
      }

      const openBtn = e.target.closest('[data-open-partner]');
      if (openBtn) {
        const id = openBtn.dataset.openPartner;
        const idx = openBtn.dataset.openPhotoIdx !== undefined
          ? Number(openBtn.dataset.openPhotoIdx)
          : 0;
        openPartnerModal(id, idx, openBtn);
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

    // Keyboard open on partner cover media
    document.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.matches('.partner-card__media[data-open-partner]')) {
        e.preventDefault();
        openPartnerModal(document.activeElement.dataset.openPartner, 0, document.activeElement);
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

    $('#modal-close')?.addEventListener('click', closePartnerModal);
    $('#modal-prev')?.addEventListener('click', () => {
      modalPhotoIdx -= 1;
      renderModalContent();
    });
    $('#modal-next')?.addEventListener('click', () => {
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
      if (e.key === 'Escape' && $('#mobile-drawer')?.classList.contains('is-open')) {
        toggleDrawer(false);
      }
    });

    // Services interactive peek
    const srvList = $('#servicios-list');
    if (srvList) {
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
    }

    // Mobile drawer
    const navToggle = $('#nav-toggle');
    const drawer = $('#mobile-drawer');
    function toggleDrawer(force) {
      if (!drawer || !navToggle) return;
      const open = force !== undefined ? force : !drawer.classList.contains('is-open');
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', String(!open));
      navToggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('nav-locked', open);
    }
    if (navToggle && drawer) {
      navToggle.addEventListener('click', () => toggleDrawer());
      drawer.addEventListener('click', e => {
        if (e.target.closest('a[href]')) toggleDrawer(false);
      });
    }

    // Back to top
    const backTopBtn = $('#back-to-top');
    backTopBtn?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });

    // Contact form mailto
    const contactForm = $('#contact-form');
    if (contactForm) {
      contactForm.addEventListener('submit', e => {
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

        const labels = t('contacto.form.mailLabels') || {
          name: 'Nombre',
          org: 'Empresa / Entidad',
          email: 'E-mail',
          topic: 'Área de interés',
          message: 'Mensaje'
        };
        const subject = encodeURIComponent(`[Grupo Delgado] ${topic} — ${org}`);
        const body = encodeURIComponent(
          `${labels.name}: ${name}\n${labels.org}: ${org}\n${labels.email}: ${email}\n${labels.topic}: ${topic}\n\n${labels.message}:\n${msg}`
        );
        window.location.href = `mailto:empresas@grupodelgado.pe?subject=${subject}&body=${body}`;
        status.textContent = t('contacto.form.successMsg');
        status.className = 'form-status is-ok';
        form.reset();
      });
    }

    // Sticky nav shadow, scroll progress bar, hero parallax & active scroll-spy
    const navEl = $('#site-nav');
    const progressEl = $('#scroll-progress');
    const heroImg = $('#hero-bg-img');
    const hashNavLinks = $$('.nav__links .nav__link').filter(a => {
      const href = a.getAttribute('href') || '';
      return href.startsWith('#') && href.length > 1;
    });
    const sections = hashNavLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    let ticking = false;

    function updateScrollEffects() {
      ticking = false;
      const scrollY = window.scrollY;
      const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, scrollY / docMax));

      navEl?.classList.toggle('is-scrolled', scrollY > 24);
      backTopBtn?.classList.toggle('is-visible', scrollY > 560);
      if (progressEl) progressEl.style.transform = `scaleX(${pct.toFixed(4)})`;

      if (heroImg && !reducedMotion && window.innerWidth >= 768 && scrollY < 900) {
        heroImg.style.setProperty('--hero-parallax', `${(scrollY * 0.16).toFixed(1)}px`);
      }

      if (isGalleryPage) {
        const galNav = $('[data-nav-page="gallery"]');
        if (galNav) galNav.classList.add('is-active');
        return;
      }

      const y = scrollY + 130;
      let activeId = null;
      for (const sec of sections) {
        if (sec.offsetTop <= y) activeId = sec.id;
      }
      hashNavLinks.forEach(a => {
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

    // Subtle reveal animation
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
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

  // Deep-link handling (?project= on index.html or ?partner= on galeria.html)
  if (!isGalleryPage) {
    const projectParam = urlParams.get('project');
    if (projectParam) {
      const proj = PROJECTS.find(p => p.id === projectParam);
      if (proj) {
        requestAnimationFrame(() => preFillProjectInquiry(proj, true));
      }
    }
  } else if (currentGalleryFilter !== 'all') {
    const fotosSec = $('#fotos');
    if (fotosSec && window.location.hash === '#fotos') {
      requestAnimationFrame(() => fotosSec.scrollIntoView({ behavior: 'auto', block: 'start' }));
    }
  }
})();
