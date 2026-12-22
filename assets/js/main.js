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

    if (reduceMotion || !window.gsap || !window.ScrollTrigger) {
      // Sem animações: a lista de etapas aparece completa, sem o empilhamento do template
      var steps = document.getElementById('como-trabalhamos');
      if (steps) steps.classList.add('is-pinned');
    } else {
      gsap.registerPlugin(ScrollTrigger);
      var header = document.querySelector('.header-style-one');
      // Espaço ocupado pelo header fixo (sticky com top negativo esconde a faixa superior)
      var headerOffset = function () {
        if (!header) return 0;
        return header.offsetHeight + (parseFloat(getComputedStyle(header).top) || 0);
      };
      // Centraliza a seção na área visível abaixo do header; se não couber, prende no topo
      var pinStart = function (el) {
        return function () {
          var free = window.innerHeight - headerOffset();
          return el.offsetHeight < free
            ? 'center ' + Math.round(headerOffset() + free / 2) + 'px'
            : 'top ' + headerOffset() + 'px';
        };
      };
      var mm = gsap.matchMedia();

      // Como trabalhamos: a seção fica travada enquanto as etapas entram uma a uma.
      // Só trava se couber inteira na tela; senão a lista aparece completa, sem efeito.
      var processo = document.getElementById('como-trabalhamos');
      if (processo) {
        var setupProcesso = function () {
          mm.add('(min-width: 992px)', function () {
            processo.classList.add('is-pinned'); // desliga o sticky do template
            if (processo.offsetHeight > window.innerHeight - headerOffset()) {
              return function () { processo.classList.remove('is-pinned'); };
            }
            var steps = gsap.utils.toArray(processo.querySelectorAll('.working-process-wrapper'));
            gsap.timeline({
              scrollTrigger: {
                trigger: processo,
                start: pinStart(processo),
                end: '+=' + (steps.length - 1) * 320,
                pin: true,
                refreshPriority: 1, // vem antes do marquee na página, inclusive ao recriar
                scrub: 1,
                anticipatePin: 1,
                invalidateOnRefresh: true
              }
            }).fromTo(steps.slice(1),
              { y: 80, autoAlpha: 0 },
              { y: 0, autoAlpha: 1, ease: 'power2.out', stagger: 1, duration: 1 });
            return function () { processo.classList.remove('is-pinned'); };
          });
        };
        setupProcesso();
        // Reavalia se a seção cabe na tela quando a janela muda de tamanho
        var lastSize = window.innerWidth + 'x' + window.innerHeight;
        var resizeTimer;
        window.addEventListener('resize', function () {
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(function () {
            var size = window.innerWidth + 'x' + window.innerHeight;
            if (size === lastSize) return;
            lastSize = size;
            mm.revert();
            mm = gsap.matchMedia();
            setupProcesso();
            ScrollTrigger.sort();
            ScrollTrigger.refresh();
          }, 250);
        });
      }

      // Pilares: a faixa fica travada enquanto as palavras deslizam
      var marquee = document.querySelector('.cxs-marquee');
      var track = marquee && marquee.querySelector('.scrollingtext-1');
      if (track) {
        // O texto repete 3 vezes; deslizar 1/3 dá a volta completa nas palavras
        var cycle = function () { return track.scrollWidth / 3; };
        gsap.to(track, {
          x: function () { return -cycle(); },
          ease: 'none',
          scrollTrigger: {
            trigger: marquee,
            start: pinStart(marquee),
            end: function () { return '+=' + Math.round(cycle() * 0.6); },
            pin: true,
            scrub: 1,
            anticipatePin: 1,
            invalidateOnRefresh: true
          }
        });
      }

      // Os pins precisam ser calculados na ordem em que aparecem na página
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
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

  // Erros apontados pelo servidor aparecem no próprio campo
  function showServerErrors(campos) {
    var names = Object.keys(campos).filter(function (name) { return rules[name]; });
    if (!names.length) throw new Error('422');
    names.forEach(function (name) {
      var field = form.elements[name];
      field.setAttribute('aria-invalid', 'true');
      document.getElementById(field.getAttribute('aria-describedby')).textContent = campos[name];
    });
    form.elements[names[0]].focus();
  }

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
    var endpoint = form.getAttribute('data-endpoint');
    var data = {};
    Object.keys(rules).forEach(function (name) { data[name] = form.elements[name].value.trim(); });

    function success() {
      form.reset();
      showStatus('success', '<strong>Solicitação enviada!</strong>Obrigado, ' + escapeHtml(data.nome.split(' ')[0]) + '. Vamos analisar o seu desafio e retornar pelo e-mail ou WhatsApp informado.');
    }

    data.cxs_extra = form.elements.cxs_extra.value;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Enviando...';
    // Envio em segundo plano: a página não recarrega; desiste após 45 s
    var abort = new AbortController();
    var timer = setTimeout(function () { abort.abort(); }, 45000);
    fetch(endpoint, {
      method: 'POST',
      signal: abort.signal,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        if (res.ok) return success();
        if (res.status === 429) {
          showStatus('error', '<strong>Muitas tentativas seguidas.</strong>Aguarde um minuto e envie de novo.');
          return;
        }
        if (res.status === 422) {
          return res.json().then(function (body) { showServerErrors(body.campos || {}); });
        }
        throw new Error('HTTP ' + res.status);
      })
      .catch(function () {
        // Os dados continuam preenchidos para uma nova tentativa
        showStatus('error', '<strong>Não foi possível enviar.</strong>Tente novamente em instantes.');
      })
      .finally(function () {
        clearTimeout(timer);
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
