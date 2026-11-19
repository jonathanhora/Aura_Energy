/* Aura Energy — interações do site (microinterações: transitions.dev) */
(() => {
  const doc = document.documentElement;
  const css = getComputedStyle(doc);
  const ms = (name, fallback) => {
    const v = parseFloat(css.getPropertyValue(name));
    return Number.isFinite(v) ? v : fallback;
  };

  // Se o GSAP não carregar, mostra o conteúdo que estava esperando a animação
  if (!window.gsap) doc.classList.remove('anim-pending');

  /* Header: fundo sólido ao rolar */
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Menu mobile + troca de ícone (transitions.dev · Icon swap) */
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('mobile-menu');
  if (toggle && menu) {
    const swap = toggle.querySelector('.t-icon-swap');
    const setOpen = (open) => {
      doc.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      swap?.setAttribute('data-state', open ? 'b' : 'a');
      menu.toggleAttribute('inert', !open);
      if (open) menu.querySelector('a')?.focus();
    };
    menu.setAttribute('inert', '');
    toggle.addEventListener('click', () => setOpen(!doc.classList.contains('menu-open')));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && doc.classList.contains('menu-open')) { setOpen(false); toggle.focus(); }
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', (e) => e.matches && setOpen(false));
  }

  /* Cards de benefício (transitions.dev · Card hover tilt) — só com mouse */
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const MAX = 8; // inclinação máxima em graus: sutil, para um site institucional
  document.querySelectorAll('.t-tilt').forEach((tilt) => {
    const card = tilt.querySelector('.t-tilt-card');
    if (!card) return;
    const reset = () => {
      tilt.classList.remove('is-hover');
      card.classList.remove('is-tilting');
      card.style.setProperty('--tilt-rx', '0deg');
      card.style.setProperty('--tilt-ry', '0deg');
    };
    const track = (e) => {
      if (reduce.matches || !finePointer.matches) return;
      const r = tilt.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      tilt.classList.add('is-hover');
      card.classList.add('is-tilting');
      card.style.setProperty('--tilt-ry', ((px - 0.5) * MAX).toFixed(2) + 'deg');
      card.style.setProperty('--tilt-rx', ((0.5 - py) * MAX).toFixed(2) + 'deg');
      card.style.setProperty('--tilt-gx', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--tilt-gy', (py * 100).toFixed(1) + '%');
    };
    tilt.addEventListener('pointermove', track);
    tilt.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') reset(); });
    tilt.addEventListener('pointerup', reset);
    tilt.addEventListener('pointercancel', reset);
  });

  /* Formulário de orçamento */
  const form = document.getElementById('form-orcamento');
  if (!form) return;

  // Pré-seleciona o serviço vindo da página de Soluções (?servico=...)
  const servico = new URLSearchParams(location.search).get('servico');
  if (servico) {
    const opt = form.querySelector(`input[name="servico"][value="${CSS.escape(servico)}"]`);
    if (opt) opt.checked = true;
  }

  // Máscara simples de telefone: (11) 91234-5678
  const tel = form.querySelector('#whatsapp');
  tel?.addEventListener('input', () => {
    const d = tel.value.replace(/\D/g, '').slice(0, 11);
    let out = d;
    if (d.length > 2) out = `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length > 7) out = `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
    tel.value = out;
  });

  const rules = {
    nome: (v) => v.trim().length >= 3 || 'Escreva seu nome completo.',
    whatsapp: (v) => v.replace(/\D/g, '').length >= 10 || 'Informe um número com DDD.',
    cidade: (v) => v.trim().length >= 2 || 'Informe a cidade da instalação.',
  };

  // Estado de erro (transitions.dev · Error state shake).
  // O erro fica visível até a pessoa corrigir o campo, por isso não há auto-revert.
  const setError = (input, message) => {
    const wrap = input.closest('.t-input-wrap');
    const on = Boolean(message);
    wrap.classList.toggle('is-error', on);
    input.classList.toggle('is-error', on);
    input.setAttribute('aria-invalid', String(on));
    if (on) wrap.querySelector('.field-error span').textContent = message;
  };
  const shake = (input) => {
    input.classList.remove('is-shaking');
    void input.offsetWidth; // força o reflow para o shake recomeçar
    input.classList.add('is-shaking');
    const shakeMs = ms('--shake-dur-a', 80) * 2 + ms('--shake-dur-b', 60) * 2;
    setTimeout(() => input.classList.remove('is-shaking'), shakeMs + 20);
  };
  const check = (input) => {
    const result = rules[input.name](input.value);
    setError(input, result === true ? '' : result);
    return result === true;
  };

  Object.keys(rules).forEach((name) => {
    const input = form.elements[name];
    input.addEventListener('blur', () => input.value && check(input));
    input.addEventListener('input', () => input.classList.contains('is-error') && check(input));
  });

  // Troca do texto do botão (transitions.dev · Text states swap)
  const swapText = (el, next) => {
    const dur = ms('--text-swap-dur', 150);
    el.classList.add('is-exit');
    setTimeout(() => {
      el.textContent = next;
      el.classList.remove('is-exit');
      el.classList.add('is-enter-start');
      void el.offsetHeight; // reflow para a entrada animar
      el.classList.remove('is-enter-start');
    }, dur);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const invalid = Object.keys(rules).map((n) => form.elements[n]).filter((i) => !check(i));
    if (invalid.length) {
      invalid.forEach(shake);
      invalid[0].focus();
      return;
    }

    const btn = form.querySelector('button[type="submit"]');
    btn.setAttribute('aria-disabled', 'true');
    swapText(btn.querySelector('.btn-label'), 'Enviando…');

    /* TODO: conectar ao serviço de envio (Formspree, e-mail, CRM ou WhatsApp).
       Os dados estão em: Object.fromEntries(new FormData(form)) */
    setTimeout(() => {
      const card = form.closest('.form-card');
      card.classList.add('is-sent');
      // Check de sucesso (transitions.dev · Success check)
      card.querySelector('.t-success-check')?.setAttribute('data-state', 'in');
      card.querySelector('.form-success h3').focus();
    }, 900);
  });
})();
