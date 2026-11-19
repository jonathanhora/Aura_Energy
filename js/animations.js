/* Aura Energy — animações de página com GSAP (ScrollTrigger + SplitText)
   Tudo roda dentro de gsap.matchMedia(): com "reduzir movimento" ligado,
   nada é animado e o conteúdo aparece direto. */
(() => {
  const doc = document.documentElement;
  if (!window.gsap || !window.ScrollTrigger || !window.SplitText) {
    doc.classList.remove('anim-pending');
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => gsap.utils.toArray(sel, root);
  const radius = (el) => getComputedStyle(el).borderTopLeftRadius || '0px';

  /* ---------- Etapas da Home: progressão sem barra ----------
     A etapa ativa "liga" (card escuro + ícone aceso); as anteriores viram check.
     Desktop com movimento: a seção fica fixa enquanto as 4 etapas acendem.
     Celular ou movimento reduzido: as etapas acendem conforme passam pela tela. */
  const setupSteps = ({ pin, motion }) => {
    const how = $('.how');
    const list = how && $('.steps--progress', how);
    if (!list) return;
    const steps = $$('.step--live', list);
    let current = -2;
    const set = (i) => {
      if (i === current) return;
      current = i;
      steps.forEach((step, k) => {
        step.classList.toggle('is-active', k === i);
        step.classList.toggle('is-done', k < i);
        $('.step__num', step).setAttribute('data-state', k < i ? 'b' : 'a');
      });
      if (motion && steps[i]) {
        gsap.fromTo($('.step__icon', steps[i]), { scale: 0.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)', overwrite: true });
      }
    };
    const toIndex = (p) => Math.min(steps.length - 1, Math.floor(p * steps.length));
    set(-1);

    if (pin) {
      ScrollTrigger.create({
        trigger: how,
        start: 'center center',
        end: () => '+=' + Math.round(window.innerHeight * 1.5),
        pin: true,
        anticipatePin: 1,
        onUpdate: (self) => set(toIndex(self.progress)),
        onLeaveBack: () => set(-1),
      });
    } else {
      ScrollTrigger.create({
        trigger: list,
        start: 'top 70%',
        end: 'bottom 40%',
        onUpdate: (self) => set(toIndex(self.progress)),
        onLeaveBack: () => set(-1),
      });
    }
  };

  const mm = gsap.matchMedia();

  mm.add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      reduce: '(prefers-reduced-motion: reduce)',
      pinnable: '(min-width: 901px) and (min-height: 720px)',
    },
    (ctx) => {
      const { motion, pinnable } = ctx.conditions;
      doc.classList.remove('anim-pending');
      if (!motion) { setupSteps({ pin: false, motion: false }); return; }

      /* ---------- Header: fixo no topo o tempo todo (só anima na entrada) ---------- */
      const headerBits = $$('.site-header .container > *');

      /* ---------- Hero: entrada em sequência ---------- */
      const hero = $('.hero');
      if (hero) {
        const img = $('.hero__media img', hero);
        const display = $('.hero__display', hero);
        const h1 = $('h1', hero);
        const eyebrow = $('.hero__content > .eyebrow', hero);
        const after = $$('.hero__lead, .hero__content > .btn-row > *, .anchor-list > *, .hero__content > .pill-list > *', hero);
        const formCard = $('.form-card', hero);

        const h1Split = SplitText.create(h1, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
        const showDisplay = display && getComputedStyle(display).display !== 'none';
        const dispSplit = showDisplay ? SplitText.create(display, { type: 'chars', smartWrap: true }) : null;

        const tl = gsap.timeline({
          defaults: { ease: 'power3.out', duration: 1 },
          onComplete: () => h1Split.revert(), // devolve o título ao HTML original (melhor no resize)
        });
        tl.set(['.hero__content', display, '.site-header .container'].filter(Boolean), { autoAlpha: 1 })
          .from(img, { scale: 1.16, duration: 2.4, ease: 'power2.out' }, 0)
          .from(headerBits, { y: -16, autoAlpha: 0, stagger: 0.08, duration: 0.8 }, 0.1);
        if (dispSplit) tl.from(dispSplit.chars, { yPercent: 40, autoAlpha: 0, stagger: 0.035, duration: 1.4, ease: 'expo.out' }, 0.15);
        if (eyebrow) tl.from(eyebrow, { y: 12, autoAlpha: 0, duration: 0.7 }, 0.3);
        tl.from(h1Split.lines, { yPercent: 105, stagger: 0.12, duration: 1.1, ease: 'expo.out' }, 0.38);
        if (after.length) tl.from(after, { y: 20, autoAlpha: 0, stagger: 0.06, duration: 0.8 }, 0.7);
        if (formCard) tl.from(formCard, { y: 56, autoAlpha: 0, duration: 1.2, ease: 'expo.out' }, 0.5);

        // Parallax suave da foto e da palavra gigante ao sair do hero
        const out = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
        gsap.to(img, { yPercent: 14, ease: 'none', scrollTrigger: out });
        if (showDisplay) gsap.to(display, { yPercent: -50, opacity: 0, ease: 'none', scrollTrigger: out });
        if (!formCard) gsap.to('.hero__content', { y: -60, opacity: 0.2, ease: 'none', scrollTrigger: { ...out, start: 'center center' } });
      }

      /* ---------- Blocos de texto: título por linha + demais itens em sequência ---------- */
      const groups = $$('.section-head, .split__title, .prose, .cta__text, .panel-dark__text, .coverage__text, .solution__body, .form-card__head');
      groups.forEach((group) => {
        if (group.closest('.hero')) return;
        const tl = gsap.timeline({
          defaults: { ease: 'power3.out', duration: 0.9 },
          scrollTrigger: { trigger: group, start: 'top 86%', once: true },
        });
        Array.from(group.children).forEach((child, i) => {
          const at = i === 0 ? 0 : '<0.08';
          if (/^H[23]$/.test(child.tagName)) {
            const split = SplitText.create(child, { type: 'lines', mask: 'lines', linesClass: 'split-line' });
            tl.from(split.lines, { yPercent: 105, stagger: 0.1, duration: 1, ease: 'expo.out', onComplete: () => split.revert() }, at);
          } else {
            tl.from(child, { y: 24, autoAlpha: 0 }, at);
          }
        });
      });

      /* ---------- Cards em grade: entram em lote, com stagger ---------- */
      const batch = (selector, y = 48) => {
        const items = $$(selector);
        if (!items.length) return;
        gsap.set(items, { y, autoAlpha: 0 });
        ScrollTrigger.batch(items, {
          start: 'top 90%',
          once: true,
          onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, duration: 1, ease: 'power3.out', stagger: 0.1, overwrite: true }),
        });
      };
      batch('.benefit-item', 64);
      batch('.step');
      batch('.channel');
      batch('.value-card');

      /* ---------- Imagens: abrem com recorte e ganham parallax ---------- */
      $$('.band, .cta__media, .panel-dark__media, .solution__media').forEach((frame) => {
        const r = radius(frame);
        gsap.fromTo(frame,
          { clipPath: `inset(10% 6% 10% 6% round ${r})` },
          { clipPath: `inset(0% 0% 0% 0% round ${r})`, duration: 1.4, ease: 'expo.out',
            scrollTrigger: { trigger: frame, start: 'top 88%', once: true } });
        const img = $('img', frame);
        if (img) {
          gsap.fromTo(img, { yPercent: -6, scale: 1.14 }, {
            yPercent: 6, scale: 1.14, ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true },
          });
        }
      });

      /* Painéis inteiros (CTA escuro, cobertura e cards de solução) */
      $$('.panel-dark, .coverage, .solution').forEach((panel) => {
        gsap.from(panel, { y: 64, autoAlpha: 0, duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: panel, start: 'top 90%', once: true } });
      });

      /* ---------- Propósito: as palavras acendem conforme a rolagem ---------- */
      const statement = $('.purpose__statement p:not(.eyebrow)');
      if (statement) {
        const words = SplitText.create(statement, { type: 'words' });
        gsap.fromTo(words.words, { opacity: 0.18 }, {
          opacity: 1, stagger: 0.08, ease: 'none',
          scrollTrigger: { trigger: statement, start: 'top 85%', end: 'bottom 55%', scrub: true },
        });
      }

      /* ---------- Mapa de cobertura: anéis, pontos e pulso no centro ---------- */
      const map = $('.coverage__map');
      if (map) {
        const rings = $$('g:first-of-type circle', map);
        const dots = $$('g:nth-of-type(2) circle', map);
        const [halo, center] = $$(':scope svg > circle', map);
        const labels = $$('.map-label', map);
        const tl = gsap.timeline({ scrollTrigger: { trigger: map, start: 'top 80%', once: true } });
        tl.from(rings, { scale: 0, svgOrigin: '290 210', stagger: 0.12, duration: 1.4, ease: 'expo.out' })
          .from(center, { scale: 0, svgOrigin: '290 210', duration: 0.6, ease: 'back.out(3)' }, 0.2)
          .from(dots, { scale: 0, transformOrigin: '50% 50%', stagger: 0.08, duration: 0.5, ease: 'back.out(3)' }, 0.5)
          .from(labels, { y: 12, autoAlpha: 0, stagger: 0.12, duration: 0.6, ease: 'power3.out' }, 0.8);
        // Pulso contínuo só enquanto o mapa está na tela
        const pulse = gsap.fromTo(halo, { scale: 1, opacity: 1 }, {
          scale: 2.4, opacity: 0, svgOrigin: '290 210', duration: 1.8, ease: 'power1.out', repeat: -1, paused: true,
        });
        ScrollTrigger.create({ trigger: map, start: 'top bottom', end: 'bottom top',
          onToggle: (self) => (self.isActive ? pulse.play() : pulse.pause()) });
      }

      /* ---------- Rodapé: a marca sobe letra por letra ---------- */
      const footerDisplay = $('.footer-display');
      if (footerDisplay) {
        const chars = SplitText.create(footerDisplay, { type: 'chars' });
        gsap.from(chars.chars, { yPercent: 60, autoAlpha: 0, stagger: 0.04, duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: footerDisplay, start: 'top 98%', once: true } });
      }

      // Etapas por último; depois ordena os gatilhos pela posição na página,
      // para o espaço do pin ser considerado por todos os que vêm abaixo dele.
      setupSteps({ pin: pinnable, motion: true });
      ScrollTrigger.sort();
      ScrollTrigger.refresh();

      // Fontes e imagens mudam a altura da página: recalcula os gatilhos
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
      window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
    }
  );
})();
