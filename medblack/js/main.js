// MEDblack PPA — captura V3
document.documentElement.classList.add('js');

// ===== Configuração do envio (ActiveCampaign do IMEDF) =====
// Preencher f/u/or com o formulário da MEDblack quando ele for criado no ActiveCampaign.
var AC = {
  action: 'https://diariodapesquisa52899.activehosted.com/proc.php',
  u: '', f: '', s: '', c: '0', m: '0', act: 'sub', v: '2', or: ''
};
var PAGINA_OBRIGADO = ''; // ex.: https://dominio/obg/
var EVENTO = new Date('2026-11-14T13:00:00-03:00');

// ===== Sem palavra viúva: une as duas últimas palavras de títulos e parágrafos =====
(function () {
  document.querySelectorAll('h1,h2,h3,p,.band').forEach(function (el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) nodes.push(n);
    for (var i = nodes.length - 1; i >= 0; i--) {
      var v = nodes[i].nodeValue.replace(/\s+$/, ''), k = v.lastIndexOf(' ');
      if (k > 0) { nodes[i].nodeValue = v.slice(0, k) + '\u00a0' + v.slice(k + 1) + nodes[i].nodeValue.slice(v.length); break; }
    }
  });
})();

// ===== Fitas: repete o texto até cobrir a largura (duas metades iguais para o loop) =====
(function () {
  function encher() {
    document.querySelectorAll('.tape__track').forEach(function (tr) {
      var modelo = tr.dataset.modelo || tr.firstElementChild.outerHTML;
      tr.dataset.modelo = modelo; tr.innerHTML = modelo;
      var alvo = tr.parentElement.offsetWidth + 200, n = 1;
      while (tr.scrollWidth < alvo && n < 60) { tr.insertAdjacentHTML('beforeend', modelo); n++; }
      tr.innerHTML = tr.innerHTML + tr.innerHTML;
    });
  }
  encher();
  var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(encher, 200); });
})();

// ===== Entradas (com reprise ao voltar) =====
(function () {
  var els = [].slice.call(document.querySelectorAll('[data-anim]'));
  // atraso escalonado por grupo (mesmo pai)
  var grupos = new Map();
  els.forEach(function (el) {
    var p = el.parentElement, i = grupos.get(p) || 0;
    el.style.setProperty('transition-delay', (i * 0.09) + 's', 'important');
    grupos.set(p, i + 1);
  });
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var entra = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) e.target.classList.add('in'); });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
  var sai = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) e.target.classList.remove('in'); });
  }, { threshold: 0 });
  els.forEach(function (e) { entra.observe(e); sai.observe(e); });
  // pé da página: solta o que estiver visível
  window.addEventListener('scroll', function () {
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
      els.forEach(function (e) { var r = e.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) e.classList.add('in'); });
    }
  }, { passive: true });
})();

// ===== Contador =====
(function () {
  var box = document.getElementById('cd-days'), label = document.getElementById('cd-label');
  if (!box) return;
  function tick() {
    var ms = EVENTO - new Date();
    if (ms <= 0) { box.textContent = '0'; label.textContent = 'É HOJE: MEDblack PPA ao vivo'; return; }
    var d = Math.floor(ms / 864e5);
    if (d >= 1) { box.textContent = String(d).padStart(2, '0'); label.textContent = d === 1 ? 'dia para a MEDblack PPA' : 'dias para a MEDblack PPA'; }
    else { var h = Math.ceil(ms / 36e5); box.textContent = String(h).padStart(2, '0'); label.textContent = 'horas para a MEDblack PPA'; }
  }
  tick(); setInterval(tick, 30000);
})();

// ===== Tilt 3D nos cards =====
(function () {
  if (!matchMedia('(hover:hover)').matches) return;
  document.querySelectorAll('[data-tilt]').forEach(function (c) {
    c.addEventListener('mousemove', function (ev) {
      var r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width - .5, y = (ev.clientY - r.top) / r.height - .5;
      c.style.transform = 'translateY(calc(var(--ty) - 10px)) rotate(0deg) rotateX(' + (-y * 10) + 'deg) rotateY(' + (x * 12) + 'deg)';
    });
    c.addEventListener('mouseleave', function () { c.style.transform = ''; });
  });
})();

// ===== Números que contam =====
(function () {
  var nums = document.querySelectorAll('[data-count]');
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, fim = +el.dataset.count, ini = +(el.dataset.from || 0), suf = el.dataset.suffix || '', t0 = performance.now();
      (function passo(t) {
        var k = Math.min(1, (t - t0) / 1400), v = Math.round(ini + (fim - ini) * (1 - Math.pow(1 - k, 3)));
        el.textContent = v + suf; if (k < 1) requestAnimationFrame(passo);
      })(t0);
    });
  }, { threshold: .6 });
  nums.forEach(function (n) { io.observe(n); });
})();

// ===== CTAs: abrem o popup (se houver) ou levam ao formulário da página =====
(function () {
  var modal = document.getElementById('modal'), form = document.getElementById('inscricao');
  function abre() {
    modal.hidden = false; void modal.offsetWidth; modal.classList.add('open'); document.body.style.overflow = 'hidden';
    setTimeout(function () { var i = modal.querySelector('input'); if (i) i.focus({ preventScroll: true }); }, 650);
  }
  function fecha() { modal.classList.remove('open'); document.body.style.overflow = ''; setTimeout(function () { modal.hidden = true; }, 400); }
  if (modal) {
    modal.addEventListener('click', function (ev) { if (ev.target === modal || ev.target.closest('.js-close')) fecha(); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !modal.hidden) fecha(); });
  }
  document.querySelectorAll('.js-cta').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (modal) return abre();
      if (!form) return;
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      form.classList.remove('flash'); void form.offsetWidth; form.classList.add('flash');
      setTimeout(function () { form.querySelector('input').focus({ preventScroll: true }); }, 700);
      setTimeout(function () { form.classList.remove('flash'); }, 2200);
    });
  });
})();

// ===== Formulários =====
document.querySelectorAll('form.js-form').forEach(function (form) {
  var btn = form.querySelector('button[type=submit]'), msg = form.querySelector('.form__msg'), lbl = btn.querySelector('.btn__label'), txt = lbl.textContent;
  var enviando = false;
  var q = new URLSearchParams(location.search);
  var utm = {
    'field[10]': q.get('utm_source') || '', 'field[11]': q.get('utm_medium') || '',
    'field[286]': q.get('utm_campaign') || '', 'field[287]': q.get('utm_content') || '',
    'field[288]': q.get('utm_term') || '', 'field[289]': location.origin + location.pathname
  };
  var tel = form.phone;
  tel.addEventListener('input', function () {
    var d = tel.value.replace(/\D/g, '').slice(0, 11), o = d;
    if (d.length > 2) o = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 7) o = '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    tel.value = o;
  });
  function solta() { enviando = false; btn.disabled = false; lbl.textContent = txt; }
  window.addEventListener('pageshow', solta);
  form.addEventListener('submit', function (ev) {
    ev.preventDefault(); if (enviando) return;
    msg.textContent = '';
    var ok = true;
    [form.fullname, form.email, form.phone].forEach(function (i) { i.classList.remove('bad'); });
    if (form.fullname.value.trim().length < 2) { form.fullname.classList.add('bad'); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.value.trim())) { form.email.classList.add('bad'); ok = false; }
    if (form.phone.value.replace(/\D/g, '').length < 10) { form.phone.classList.add('bad'); ok = false; }
    if (!ok) { msg.textContent = 'Confira os campos destacados.'; return; }
    if (!AC.f) { msg.textContent = 'Formulário ainda não conectado ao ActiveCampaign.'; console.warn('Configurar AC.f/AC.u em js/main.js'); return; }
    enviando = true; btn.disabled = true; lbl.textContent = 'ENVIANDO...';
    var fd = new FormData();
    ['u', 'f', 's', 'c', 'm', 'act', 'v', 'or'].forEach(function (k) { fd.append(k, AC[k]); });
    fd.append('fullname', form.fullname.value.trim()); fd.append('email', form.email.value.trim()); fd.append('phone', form.phone.value);
    Object.keys(utm).forEach(function (k) { fd.append(k, utm[k]); });
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 15000);
    fetch(AC.action, { method: 'POST', body: fd, mode: 'no-cors', signal: ctl.signal })
      .then(function () {
        clearTimeout(t);
        if (PAGINA_OBRIGADO) {
          var dest = new URL(PAGINA_OBRIGADO);
          q.forEach(function (v, k) { if (/^utm/i.test(k)) dest.searchParams.set(k, v); });
          dest.searchParams.set('email', form.email.value.trim());
          location.href = dest.toString();
        } else { lbl.textContent = 'INSCRIÇÃO CONFIRMADA!'; enviando = false; }
      })
      .catch(function () { clearTimeout(t); solta(); msg.textContent = 'Não foi possível enviar agora. Tente novamente.'; });
  });
});
