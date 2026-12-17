/* ComplexSys: interações da home (sem jQuery). */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Ano no rodapé */
  var ano = document.getElementById('ano');
  if (ano) ano.textContent = new Date().getFullYear();

  /* Menu mobile */
  var menuBtn = document.getElementById('menu-btn');
  var sideBar = document.getElementById('side-bar');

  function setMenu(open) {
    if (!menuBtn || !sideBar) return;
    sideBar.classList.toggle('show', open);
    menuBtn.classList.toggle('cross', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  }

  if (menuBtn && sideBar) {
    menuBtn.addEventListener('click', function () {
      setMenu(!sideBar.classList.contains('show'));
    });
    sideBar.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sideBar.classList.contains('show')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 992) setMenu(false);
    });
  }

  /* FAQ: um item aberto por vez em cada lista */
  document.querySelectorAll('.accordion-one').forEach(function (faq) {
    faq.addEventListener('click', function (e) {
      var btn = e.target.closest('.accordion-button');
      if (!btn) return;
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      var willOpen = btn.getAttribute('aria-expanded') !== 'true';

      faq.querySelectorAll('.accordion-button').forEach(function (other) {
        var otherPanel = document.getElementById(other.getAttribute('aria-controls'));
        other.setAttribute('aria-expanded', 'false');
        other.classList.add('collapsed');
        otherPanel.classList.remove('show');
      });

      if (willOpen) {
        btn.setAttribute('aria-expanded', 'true');
        btn.classList.remove('collapsed');
        panel.classList.add('show');
      }
    });
  });

  /* Animações do template: WOW (entrada) e marquee reativo ao scroll (GSAP) */
  window.addEventListener('DOMContentLoaded', function () {
    if (!reduceMotion && typeof WOW === 'function') {
      new WOW({ mobile: true, live: false }).init();
    } else {
      document.querySelectorAll('.wow').forEach(function (el) {
        el.classList.remove('wow');
      });
    }

    if (!reduceMotion && window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      if (document.querySelector('.scrollingtext-1')) {
        gsap.to('.scrollingtext-1', {
          xPercent: 12,
          ease: 'none',
          scrollTrigger: { trigger: '.scrollingtext-1', start: 'top bottom', end: 'bottom top', scrub: 1 }
        });
      }
    }
  });

  /* Formulário de diagnóstico */
  var form = document.getElementById('diagnostico-form');
  if (!form) return;

  var statusBox = document.getElementById('form-status');
  var phoneInput = form.elements.whatsapp;

  // Máscara simples de telefone brasileiro: (00) 00000-0000
  phoneInput.addEventListener('input', function () {
    var d = phoneInput.value.replace(/\D/g, '').slice(0, 11);
    var out = d;
    if (d.length > 2) out = '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length > 7) out = '(' + d.slice(0, 2) + ') ' + d.slice(2, d.length - 4) + '-' + d.slice(-4);
    phoneInput.value = out;
  });

  var rules = {
    nome: function (v) {
      if (!v) return 'Informe seu nome.';
      if (v.length < 3) return 'Digite seu nome completo.';
    },
    empresa: function (v) {
      if (!v) return 'Informe o nome da empresa.';
      if (v.length < 2) return 'Nome da empresa muito curto.';
    },
    email: function (v) {
      if (!v) return 'Informe seu e-mail.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Digite um e-mail válido. Ex.: voce@empresa.com.br';
    },
    whatsapp: function (v) {
      var d = v.replace(/\D/g, '');
      if (!d) return 'Informe seu WhatsApp.';
      if (d.length < 10 || d.length > 11) return 'Digite o número com DDD. Ex.: (11) 91234-5678';
    },
    desafio: function (v) {
      if (!v) return 'Conte brevemente o seu desafio.';
      if (v.length < 20) return 'Descreva um pouco mais (mínimo de 20 caracteres).';
    }
  };

  function validateField(name) {
    var field = form.elements[name];
    var error = rules[name](field.value.trim());
    var msg = document.getElementById(field.getAttribute('aria-describedby'));
    if (error) {
      field.setAttribute('aria-invalid', 'true');
      msg.textContent = error;
    } else {
      field.removeAttribute('aria-invalid');
      msg.textContent = '';
    }
    return !error;
  }

  Object.keys(rules).forEach(function (name) {
    var field = form.elements[name];
    field.addEventListener('blur', function () {
      if (field.value.trim()) validateField(name);
    });
    field.addEventListener('input', function () {
      if (field.getAttribute('aria-invalid') === 'true') validateField(name);
    });
  });

  function showStatus(type, html) {
    statusBox.className = 'cxs-form-status is-' + type;
    statusBox.innerHTML = html;
    statusBox.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    statusBox.className = 'cxs-form-status';
    statusBox.textContent = '';

    var firstInvalid = null;
    Object.keys(rules).forEach(function (name) {
      if (!validateField(name) && !firstInvalid) firstInvalid = form.elements[name];
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    var submitBtn = form.querySelector('button[type="submit"]');
    var endpoint = form.getAttribute('data-endpoint'); // [PREENCHER] URL de envio (ex.: Formspree ou webhook)
    var data = {};
    Object.keys(rules).forEach(function (name) { data[name] = form.elements[name].value.trim(); });

    function success() {
      form.reset();
      showStatus('success', '<strong>Solicitação enviada!</strong>Obrigado, ' + escapeHtml(data.nome.split(' ')[0]) + '. Vamos analisar o seu desafio e retornar pelo e-mail ou WhatsApp informado.');
    }

    if (!endpoint) {
      // Sem endpoint configurado ainda: confirma para o usuário sem enviar.
      success();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        success();
      })
      .catch(function () {
        showStatus('error', '<strong>Não foi possível enviar.</strong>Tente novamente em instantes ou fale conosco pelo WhatsApp.');
      })
      .finally(function () {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Solicitar diagnóstico';
      });
  });

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
})();
