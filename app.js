/* ==========================================================================
   PORTAL OFICIAL — GCM VALPARAÍSO DE GOIÁS (v6.0)
   Abertura Direta (Sem Tela de Carregamento), Carrossel + 4 Mini-Notícias,
   Ouvidoria com Anexos, Comprovante PDF e Linha do Tempo de Tramitação
   ========================================================================== */

(function () {
  'use strict';

  // Remove qualquer Service Worker ou cache antigo de versões anteriores
  // para garantir abertura imediata sem tela azul de carregamento
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister().catch(() => {}));
    }).catch(() => {});
  }
  if ('caches' in window) {
    caches.keys().then((ks) => {
      ks.forEach((k) => caches.delete(k).catch(() => {}));
    }).catch(() => {});
  }

  const Bridge = window.GCMIntranetBridge;
  let cmsData = Bridge.carregarCMS();
  let tipoOuvidoriaAtual = 'Solicitação';
  let anexosPendentes = [];
  let ultimoProtocoloRegistrado = null;
  let slideAtual = 0;
  let timerCarrossel = null;

  const SEARCH_INDEX = [
    { titulo: 'Página Inicial — Apresentação GCM', cat: 'Início', view: 'inicio', keys: 'inicio home apresentacao guarda valparaiso 153' },
    { titulo: 'Notícias da Guarda Civil Municipal', cat: 'Notícias', view: 'noticias', keys: 'noticias materias comunicados fotos operacoes' },
    { titulo: 'Ouvidoria — Acompanhar Andamento (Linha do Tempo)', cat: 'Ouvidoria', view: 'ouvidoria', ouvtab: 'acompanhar', keys: 'acompanhar protocolo linha do tempo andamento averiguacao setor' },
    { titulo: 'Ouvidoria — Solicitação', cat: 'Ouvidoria', view: 'ouvidoria', ouv: 'Solicitação', ouvtab: 'registrar', keys: 'ouvidoria solicitacao pedir atendimento protocolo pdf anexo' },
    { titulo: 'Ouvidoria — Elogios', cat: 'Ouvidoria', view: 'ouvidoria', ouv: 'Elogio', ouvtab: 'registrar', keys: 'ouvidoria elogios elogiar guarda atendimento' },
    { titulo: 'Ouvidoria — Sugestões', cat: 'Ouvidoria', view: 'ouvidoria', ouv: 'Sugestão', ouvtab: 'registrar', keys: 'ouvidoria sugestoes sugestao melhoria' },
    { titulo: 'Ouvidoria — Reclamações', cat: 'Ouvidoria', view: 'ouvidoria', ouv: 'Reclamação', ouvtab: 'registrar', keys: 'ouvidoria reclamacoes reclamar problema' },
    { titulo: 'Ouvidoria — Denúncias', cat: 'Ouvidoria', view: 'ouvidoria', ouv: 'Denúncia', ouvtab: 'registrar', keys: 'ouvidoria denuncias denunciar anonimo sigilo corregedoria pdf anexo' },
    { titulo: 'Atos Normativos — Resoluções', cat: 'Atos Normativos', view: 'atos', keys: 'atos normativos resolucoes leis 13022 estatuto portarias' },
    { titulo: 'Licitações Fracassadas e Desertas', cat: 'Licitações', view: 'licitacoes', keys: 'licitacoes fracassadas desertas compras' },
    { titulo: 'Plano de Contratações Anual (PCA)', cat: 'Licitações', view: 'licitacoes', keys: 'pca plano contratacoes anual compras' },
    { titulo: 'Sanções Administrativas', cat: 'Licitações', view: 'licitacoes', keys: 'sancoes administrativas penalidades fornecedores' },
    { titulo: 'Ordem Cronológica de Pagamentos', cat: 'Contratos', view: 'contratos', keys: 'contratos ordem cronologica pagamentos financeiro' },
    { titulo: 'Política de Privacidade (LGPD)', cat: 'LGPD e Governo Digital', view: 'lgpd', keys: 'lgpd privacidade dados pessoais politica' },
    { titulo: 'Serviços e Dados Abertos (API)', cat: 'LGPD e Governo Digital', view: 'lgpd', keys: 'governo digital servicos api dados abertos json' },
    { titulo: 'Plano Estratégico (2026–2030)', cat: 'Planejamento e Contas', view: 'planejamento', subtab: 'estrategico', keys: 'plano estrategico planejamento metas indicadores eixos cco 2026 2030' },
    { titulo: 'Relatório de Gestão ou Atividades', cat: 'Planejamento e Contas', view: 'planejamento', subtab: 'relatorio', keys: 'relatorio gestao atividades prestacao contas' },
    { titulo: 'Julgamento de Contas pelo Legislativo', cat: 'Planejamento e Contas', view: 'planejamento', subtab: 'julgamento', keys: 'julgamento contas legislativo camara tcm' },
    { titulo: 'Referências Normativas', cat: 'Outras Informações', view: 'outras', keys: 'referencias normativas constituicao susp lai' },
    { titulo: 'Glossário e Termos Técnicos', cat: 'Outras Informações', view: 'outras', keys: 'glossario termos tecnicos dicionario siglas corregedoria' },
    { titulo: 'Intranet — Acesso do Servidor', cat: 'Intranet', action: 'intranet', keys: 'intranet login servidor guarda matricula senha' }
  ];

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function showToast(msg) {
    const el = document.getElementById('toastBox');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3600);
  }

  function normalizar(str) {
    return (str || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  // ==========================================================================
  // NOTÍCIAS: CARROSSEL (5 ÚLTIMAS) + 4 MINI-NOTÍCIAS + ABA NOTÍCIAS
  // ==========================================================================
  function getNoticiasDestaque() {
    const todas = cmsData.noticias || [];
    return todas.slice(0, Bridge.MAX_DESTAQUES_HOME || 5);
  }

  function abrirNoticia(noticiaId) {
    const todas = cmsData.noticias || [];
    const n = todas.find(item => item.id === noticiaId);
    if (!n) return;

    const box = document.getElementById('articleDetalheBox');
    const paragrafos = Array.isArray(n.conteudo) ? n.conteudo : [String(n.conteudo || '')];
    box.innerHTML = `
      <img class="article-cover" src="${escapeHtml(n.imagem || './noticia-1.jpg')}" alt="${escapeHtml(n.titulo)}" />
      <div class="article-content">
        <div class="article-meta">
          <span class="badge-status badge-azul">${escapeHtml(n.categoria)}</span>
          <span><strong>Publicado em:</strong> ${escapeHtml(n.dataPublicacao)}</span>
          <span><strong>Responsável:</strong> ${escapeHtml(n.autor)}</span>
        </div>
        <h2>${escapeHtml(n.titulo)}</h2>
        <div class="article-subtitle">${escapeHtml(n.subtitulo)}</div>
        <div class="article-body">
          ${paragrafos.map(p => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>
      </div>
    `;
    navigateTo('noticia-detalhe');
  }

  function renderCarrossel() {
    const destaques = getNoticiasDestaque();
    const track = document.getElementById('carouselTrack');
    const dots = document.getElementById('carouselDots');
    if (!track || !dots || !destaques.length) return;

    slideAtual = Math.min(slideAtual, destaques.length - 1);

    track.innerHTML = destaques.map((n, idx) => `
      <div class="carousel-slide ${idx === slideAtual ? 'active' : ''}" data-noticia-id="${escapeHtml(n.id)}">
        <img src="${escapeHtml(n.imagem || './noticia-1.jpg')}" alt="${escapeHtml(n.titulo)}" />
        <div class="carousel-overlay">
          <span class="carousel-tag">${escapeHtml(n.categoria)} &bull; ${escapeHtml(n.dataPublicacao)}</span>
          <h2>${escapeHtml(n.titulo)}</h2>
          <p>${escapeHtml(n.subtitulo)}</p>
        </div>
      </div>
    `).join('');

    dots.innerHTML = destaques.map((_, idx) => `
      <button class="carousel-dot ${idx === slideAtual ? 'active' : ''}" data-slide-idx="${idx}" aria-label="Ir para destaque ${idx + 1}"></button>
    `).join('');

    track.querySelectorAll('.carousel-slide').forEach(el => {
      el.addEventListener('click', () => abrirNoticia(el.getAttribute('data-noticia-id')));
    });

    dots.querySelectorAll('.carousel-dot').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        irParaSlide(Number(btn.getAttribute('data-slide-idx')));
      });
    });

    iniciarRotacaoCarrossel();
  }

  function irParaSlide(idx) {
    const destaques = getNoticiasDestaque();
    if (!destaques.length) return;
    slideAtual = (idx + destaques.length) % destaques.length;
    document.querySelectorAll('#carouselTrack .carousel-slide').forEach((s, i) => {
      s.classList.toggle('active', i === slideAtual);
    });
    document.querySelectorAll('#carouselDots .carousel-dot').forEach((d, i) => {
      d.classList.toggle('active', i === slideAtual);
    });
  }

  function iniciarRotacaoCarrossel() {
    clearInterval(timerCarrossel);
    timerCarrossel = setInterval(() => irParaSlide(slideAtual + 1), 6500);
  }

  document.getElementById('btnCarouselPrev').addEventListener('click', (e) => {
    e.stopPropagation();
    irParaSlide(slideAtual - 1);
    iniciarRotacaoCarrossel();
  });

  document.getElementById('btnCarouselNext').addEventListener('click', (e) => {
    e.stopPropagation();
    irParaSlide(slideAtual + 1);
    iniciarRotacaoCarrossel();
  });

  function criarCardNoticiaHtml(n) {
    return `
      <div class="news-card" data-noticia-id="${escapeHtml(n.id)}">
        <img class="news-card-img" src="${escapeHtml(n.imagem || './noticia-1.jpg')}" alt="${escapeHtml(n.titulo)}" />
        <div class="news-card-body">
          <div class="news-card-meta">
            <span class="badge-status badge-azul">${escapeHtml(n.categoria)}</span>
            <span>${escapeHtml(n.dataPublicacao)}</span>
          </div>
          <h3>${escapeHtml(n.titulo)}</h3>
          <p>${escapeHtml(n.subtitulo)}</p>
          <span class="card-link">Ler notícia completa &rarr;</span>
        </div>
      </div>
    `;
  }

  function renderGridsNoticias() {
    const todas = cmsData.noticias || [];

    // 4 mini-notícias abaixo do carrossel no Início
    const miniGrid = document.getElementById('homeMiniNewsGrid');
    if (miniGrid) {
      miniGrid.innerHTML = todas.slice(1, 5).map(n => `
        <div class="mini-news-card" data-noticia-id="${escapeHtml(n.id)}">
          <img class="mini-news-thumb" src="${escapeHtml(n.imagem || './noticia-1.jpg')}" alt="${escapeHtml(n.titulo)}" />
          <div class="mini-news-info">
            <span class="mini-news-cat">${escapeHtml(n.categoria)} &bull; ${escapeHtml(n.dataPublicacao)}</span>
            <h3>${escapeHtml(n.titulo)}</h3>
          </div>
        </div>
      `).join('');
      miniGrid.querySelectorAll('.mini-news-card').forEach(el => {
        el.addEventListener('click', () => abrirNoticia(el.getAttribute('data-noticia-id')));
      });
    }

    // Aba Notícias (todas registradas com filtro)
    const filtroTexto = normalizar((document.getElementById('filtroNoticiasInput') || {}).value || '');
    const filtroCat = (document.getElementById('filtroNoticiasCat') || {}).value || '';
    const filtradas = todas.filter(n => {
      const matchCat = !filtroCat || n.categoria === filtroCat;
      const matchTxt = !filtroTexto ||
        normalizar(n.titulo).includes(filtroTexto) ||
        normalizar(n.subtitulo).includes(filtroTexto) ||
        normalizar(n.categoria).includes(filtroTexto);
      return matchCat && matchTxt;
    });

    const todasGrid = document.getElementById('todasNoticiasGrid');
    if (todasGrid) {
      if (!filtradas.length) {
        todasGrid.innerHTML = '<div class="panel-box"><p>Nenhuma notícia localizada para o filtro informado.</p></div>';
      } else {
        todasGrid.innerHTML = filtradas.map(criarCardNoticiaHtml).join('');
        todasGrid.querySelectorAll('.news-card').forEach(el => {
          el.addEventListener('click', () => abrirNoticia(el.getAttribute('data-noticia-id')));
        });
      }
    }
  }

  document.getElementById('filtroNoticiasInput').addEventListener('input', renderGridsNoticias);
  document.getElementById('filtroNoticiasCat').addEventListener('change', renderGridsNoticias);

  // ==========================================================================
  // RENDERIZAÇÃO CMS
  // ==========================================================================
  function renderConteudoCMS() {
    renderCarrossel();
    renderGridsNoticias();

    const tbodyAtos = document.getElementById('tbodyAtosNormativos');
    if (tbodyAtos) {
      tbodyAtos.innerHTML = (cmsData.atos_normativos || []).map(a => {
        const cls = a.situacao === 'Vigente' ? 'badge-verde' : 'badge-amarelo';
        return `
          <tr>
            <td><strong>${escapeHtml(a.norma)}</strong></td>
            <td>${escapeHtml(a.ementa)}</td>
            <td>${escapeHtml(a.esfera)}</td>
            <td>${escapeHtml(a.setorResponsavel)}</td>
            <td><span class="badge-status ${cls}">${escapeHtml(a.situacao)}</span></td>
          </tr>
        `;
      }).join('');
    }

    const gridLic = document.getElementById('gridLicitacoes');
    if (gridLic) {
      gridLic.innerHTML = (cmsData.licitacoes || []).map(l => `
        <div class="panel-box">
          <h3>${escapeHtml(l.categoria)}</h3>
          <p>${escapeHtml(l.descricao)}</p>
          <p style="margin-top:10px;"><span class="badge-status ${escapeHtml(l.badge || 'badge-cinza')}">${escapeHtml(l.status)}</span></p>
        </div>
      `).join('');
    }

    const tbodyCont = document.getElementById('tbodyContratos');
    if (tbodyCont) {
      tbodyCont.innerHTML = (cmsData.contratos || []).map(c => `
        <tr>
          <td><strong>${escapeHtml(c.categoria)}</strong></td>
          <td>${escapeHtml(c.descricao)}</td>
          <td>${escapeHtml(c.integracao)}</td>
          <td><span class="badge-status badge-amarelo">${escapeHtml(c.status)}</span></td>
        </tr>
      `).join('');
    }

    const tbodyRel = document.getElementById('tbodyRelatoriosGestao');
    if (tbodyRel) {
      tbodyRel.innerHTML = (cmsData.relatorios_gestao || []).map(r => `
        <tr>
          <td><strong>${escapeHtml(r.titulo)}</strong></td>
          <td>${escapeHtml(r.periodo)}</td>
          <td>${escapeHtml(r.resumo)}</td>
          <td><span class="badge-status badge-amarelo">${escapeHtml(r.status)}</span></td>
        </tr>
      `).join('');
    }

    renderListaProtocolos();
  }

  // ==========================================================================
  // MENU LATERAL RETRÁTIL E MEGA-MENU
  // ==========================================================================
  const sidebarDrawer = document.getElementById('sidebarDrawer');
  const sidebarBackdrop = document.getElementById('sidebarBackdrop');
  const megaOverlay = document.getElementById('megaMenuOverlay');

  function openSidebar() {
    closeMegaMenu();
    sidebarDrawer.classList.add('open');
    sidebarBackdrop.classList.add('open');
  }

  function closeSidebar() {
    sidebarDrawer.classList.remove('open');
    sidebarBackdrop.classList.remove('open');
  }

  function toggleSidebar() {
    if (sidebarDrawer.classList.contains('open')) closeSidebar();
    else openSidebar();
  }

  function toggleMegaMenu() {
    closeSidebar();
    megaOverlay.classList.toggle('open');
  }

  function closeMegaMenu() {
    megaOverlay.classList.remove('open');
  }

  document.getElementById('btnToggleSidebar').addEventListener('click', toggleSidebar);
  document.getElementById('btnCloseSidebar').addEventListener('click', closeSidebar);
  sidebarBackdrop.addEventListener('click', closeSidebar);
  document.getElementById('btnToggleMegaMenu').addEventListener('click', toggleMegaMenu);
  document.getElementById('btnCloseMegaMenu').addEventListener('click', closeMegaMenu);
  megaOverlay.addEventListener('click', (e) => { if (e.target === megaOverlay) closeMegaMenu(); });

  // ==========================================================================
  // NAVEGAÇÃO E SUB-ABAS
  // ==========================================================================
  function ativarSubtabPlanejamento(subtabId) {
    if (!subtabId) return;
    document.querySelectorAll('#planejamentoSubtabs .subtab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-subtab-target') === subtabId);
    });
    document.querySelectorAll('#view-planejamento .subtab-panel').forEach(p => {
      p.classList.toggle('active', p.id === 'subtab-' + subtabId);
    });
  }

  document.querySelectorAll('#planejamentoSubtabs .subtab-btn').forEach(btn => {
    btn.addEventListener('click', () => ativarSubtabPlanejamento(btn.getAttribute('data-subtab-target')));
  });

  function ativarSubtabOuvidoria(ouvtabId) {
    if (!ouvtabId) return;
    document.querySelectorAll('#ouvidoriaSubtabs .subtab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-ouvtab-target') === ouvtabId);
    });
    document.querySelectorAll('#view-ouvidoria .subtab-panel').forEach(p => {
      p.classList.toggle('active', p.id === 'ouvtab-' + ouvtabId);
    });
  }

  document.querySelectorAll('#ouvidoriaSubtabs .subtab-btn').forEach(btn => {
    btn.addEventListener('click', () => ativarSubtabOuvidoria(btn.getAttribute('data-ouvtab-target')));
  });

  function navigateTo(viewId, ouvType, subtabId, ouvtabId) {
    document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
    const target = document.getElementById('view-' + viewId);
    if (target) target.classList.add('active');
    else document.getElementById('view-inicio').classList.add('active');

    document.querySelectorAll('.sidebar-item[data-view]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === viewId);
    });

    if (viewId === 'ouvidoria') {
      if (ouvType && ouvType !== 'inicio') selecionarTipoOuvidoria(ouvType);
      ativarSubtabOuvidoria(ouvtabId || 'registrar');
    }
    if (viewId === 'planejamento' && subtabId) {
      ativarSubtabPlanejamento(subtabId);
    }

    closeSidebar();
    closeMegaMenu();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('[data-view]').forEach(el => {
    el.addEventListener('click', () => navigateTo(
      el.getAttribute('data-view'),
      null,
      el.getAttribute('data-subtab'),
      el.getAttribute('data-ouvtab')
    ));
  });

  document.querySelectorAll('[data-nav]').forEach(el => {
    el.addEventListener('click', () => navigateTo(
      el.getAttribute('data-nav'),
      el.getAttribute('data-ouv'),
      el.getAttribute('data-subtab'),
      el.getAttribute('data-ouvtab')
    ));
  });

  document.getElementById('brandHomeBtn').addEventListener('click', () => navigateTo('inicio'));

  // ==========================================================================
  // BUSCA NO PORTAL
  // ==========================================================================
  const searchInput = document.getElementById('portalSearchInput');
  const searchDropdown = document.getElementById('searchResultsDropdown');

  searchInput.addEventListener('input', () => {
    const q = normalizar(searchInput.value.trim());
    if (!q) {
      searchDropdown.classList.remove('open');
      searchDropdown.innerHTML = '';
      return;
    }

    const newsHits = (cmsData.noticias || [])
      .filter(n => normalizar(n.titulo).includes(q) || normalizar(n.subtitulo).includes(q))
      .map(n => ({ titulo: n.titulo, cat: 'Notícia — ' + n.dataPublicacao, noticiaId: n.id }));

    const staticHits = SEARCH_INDEX.filter(item =>
      normalizar(item.titulo).includes(q) ||
      normalizar(item.cat).includes(q) ||
      normalizar(item.keys).includes(q)
    );

    const hits = newsHits.concat(staticHits).slice(0, 10);

    if (!hits.length) {
      searchDropdown.innerHTML = '<div class="search-result-item"><strong>Nenhum resultado encontrado</strong><span>Tente buscar por notícias, ouvidoria, protocolo, licitações ou plano estratégico.</span></div>';
    } else {
      searchDropdown.innerHTML = hits.map((h, i) => `
        <div class="search-result-item" data-hit="${i}">
          <strong>${escapeHtml(h.titulo)}</strong>
          <span>${escapeHtml(h.cat)}</span>
        </div>
      `).join('');

      searchDropdown.querySelectorAll('[data-hit]').forEach((el, idx) => {
        el.addEventListener('click', () => {
          const item = hits[idx];
          searchDropdown.classList.remove('open');
          searchInput.value = '';
          if (item.noticiaId) abrirNoticia(item.noticiaId);
          else if (item.action === 'intranet') openIntranet();
          else navigateTo(item.view, item.ouv, item.subtab, item.ouvtab);
        });
      });
    }
    searchDropdown.classList.add('open');
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.hero-search-center')) searchDropdown.classList.remove('open');
  });

  // ==========================================================================
  // OUVIDORIA: REGISTRO, ANEXOS, PDF E LINHA DO TEMPO DE ANDAMENTO
  // ==========================================================================
  function selecionarTipoOuvidoria(tipo) {
    tipoOuvidoriaAtual = tipo;
    document.querySelectorAll('.ouv-type-card').forEach(c => {
      c.classList.toggle('selected', c.getAttribute('data-type') === tipo);
    });
    document.getElementById('ouvFormTitle').textContent = 'Registrar Manifestação — ' + tipo;
  }

  document.querySelectorAll('.ouv-type-card').forEach(card => {
    card.addEventListener('click', () => selecionarTipoOuvidoria(card.getAttribute('data-type')));
  });

  const chkAnonimo = document.getElementById('ouvAnonimo');
  chkAnonimo.addEventListener('change', () => {
    const anon = chkAnonimo.checked;
    document.getElementById('grpOuvNome').style.display = anon ? 'none' : 'flex';
    document.getElementById('grpOuvContato').style.display = anon ? 'none' : 'flex';
  });

  const dropzone = document.getElementById('uploadDropzone');
  const fileInput = document.getElementById('ouvAnexosInput');
  dropzone.addEventListener('click', () => fileInput.click());

  function renderAnexosPendentes() {
    const list = document.getElementById('ouvAnexosList');
    if (!anexosPendentes.length) {
      list.innerHTML = '';
      return;
    }
    list.innerHTML = anexosPendentes.map((arq, i) => `
      <div class="attachment-item">
        <div>
          <strong>${escapeHtml(arq.nome)}</strong>
          <span style="color:#64748b; margin-left:6px;">(${escapeHtml(arq.tipoLabel)} &bull; ${escapeHtml(arq.tamanho)})</span>
        </div>
        <button type="button" class="attachment-remove" data-rm-anexo="${i}">Remover</button>
      </div>
    `).join('');

    list.querySelectorAll('[data-rm-anexo]').forEach(btn => {
      btn.addEventListener('click', () => {
        anexosPendentes.splice(Number(btn.getAttribute('data-rm-anexo')), 1);
        renderAnexosPendentes();
      });
    });
  }

  fileInput.addEventListener('change', () => {
    Array.from(fileInput.files || []).forEach(f => {
      let tipoLabel = 'Documento';
      if (f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')) tipoLabel = 'PDF';
      else if (f.type.startsWith('image/')) tipoLabel = 'Imagem';
      else if (f.type.startsWith('video/')) tipoLabel = 'Vídeo';
      anexosPendentes.push({
        nome: f.name,
        mime: f.type || 'application/octet-stream',
        tipoLabel: tipoLabel,
        tamanho: formatBytes(f.size)
      });
    });
    fileInput.value = '';
    renderAnexosPendentes();
  });

  document.getElementById('btnLimparOuv').addEventListener('click', () => {
    anexosPendentes = [];
    renderAnexosPendentes();
  });

  function gerarProtocolo() {
    const ano = new Date().getFullYear();
    const rand = String(Math.floor(100000 + Math.random() * 900000));
    return `GCM-VAL-${ano}-${rand}`;
  }

  // Renderiza a Linha do Tempo completa de um protocolo
  function exibirLinhaDoTempoProtocolo(reg) {
    const container = document.getElementById('timelineResultadoContainer');
    if (!container || !reg) return;

    const tramitacao = Array.isArray(reg.tramitacao) && reg.tramitacao.length
      ? reg.tramitacao
      : Bridge.criarTramitacaoInicial(reg);

    const etapaAtiva = tramitacao.find(t => t.status === 'em_andamento') || tramitacao[tramitacao.length - 1];
    const setorAtual = etapaAtiva ? etapaAtiva.setor : 'Ouvidoria GCM';
    const badgeLabel = (st) => {
      if (st === 'concluida') return '<span class="badge-status badge-verde">Concluída</span>';
      if (st === 'em_andamento') return '<span class="badge-status badge-amarelo">Em Andamento</span>';
      return '<span class="badge-status badge-cinza">Aguardando</span>';
    };

    container.innerHTML = `
      <div class="panel-box">
        <div class="timeline-header-card">
          <div>
            <div style="font-size:11.5px; color:#64748b; text-transform:uppercase; font-weight:700;">Acompanhamento de Protocolo</div>
            <h3 style="margin:2px 0 4px; font-size:19px;">${escapeHtml(reg.protocolo)}</h3>
            <div style="font-size:13px; color:#334155;">
              <strong>Tipo:</strong> ${escapeHtml(reg.tipo)} &bull;
              <strong>Assunto:</strong> ${escapeHtml(reg.assunto)} &bull;
              <strong>Setor Atual:</strong> ${escapeHtml(setorAtual)}
            </div>
            <div style="font-size:12px; color:#64748b; margin-top:3px;">
              Registrado em ${escapeHtml(reg.dataHora)} &bull; Anexos: ${(reg.anexos || []).length}
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-verde" id="btnTimelinePdf">Baixar Comprovante em PDF</button>
          </div>
        </div>

        <h3 style="margin-bottom:14px;">Linha do Tempo da Averiguação</h3>
        <div class="timeline-list">
          ${tramitacao.map(step => `
            <div class="timeline-step ${escapeHtml(step.status)}">
              <span class="tl-dot"></span>
              <div class="tl-top">
                <strong>${escapeHtml(step.etapa)}. ${escapeHtml(step.titulo)}</strong>
                ${badgeLabel(step.status)}
              </div>
              <div class="tl-sector">Setor: ${escapeHtml(step.setor)}</div>
              <div class="tl-date">${escapeHtml(step.dataHora)}</div>
              <p class="tl-desc" style="margin-top:6px;">${escapeHtml(step.descricao)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    document.getElementById('btnTimelinePdf').addEventListener('click', () => baixarComprovantePdf(reg));
  }

  function abrirAcompanhamentoProtocolo(protocoloNum) {
    const lista = cmsData.ouvidoria_manifestacoes || [];
    const achado = lista.find(r => r.protocolo.toUpperCase() === protocoloNum.toUpperCase());
    ativarSubtabOuvidoria('acompanhar');
    const inp = document.getElementById('consultaProtocoloInput');
    if (inp) inp.value = protocoloNum;
    if (achado) {
      exibirLinhaDoTempoProtocolo(achado);
    } else {
      document.getElementById('timelineResultadoContainer').innerHTML = `
        <div class="panel-box" style="border-left:4px solid #b91c1c;">
          <h3 style="color:#b91c1c;">Protocolo não localizado</h3>
          <p>O número <strong>${escapeHtml(protocoloNum)}</strong> não foi encontrado nos registros deste dispositivo. Verifique se o código foi digitado corretamente.</p>
        </div>
      `;
    }
  }

  function montarHtmlComprovantePdf(reg) {
    const listaAnexosHtml = (reg.anexos && reg.anexos.length)
      ? `<ul style="margin:6px 0 0 18px; padding:0;">${reg.anexos.map(a => `<li>${escapeHtml(a.nome)} (${escapeHtml(a.tipoLabel)} — ${escapeHtml(a.tamanho)})</li>`).join('')}</ul>`
      : 'Nenhum arquivo anexado.';
    const tramitacao = Array.isArray(reg.tramitacao) && reg.tramitacao.length ? reg.tramitacao : Bridge.criarTramitacaoInicial(reg);
    const etapaAtiva = tramitacao.find(t => t.status === 'em_andamento') || tramitacao[0];

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>Comprovante de Protocolo — ${escapeHtml(reg.protocolo)}</title>
<style>
  @page { size: A4 portrait; margin: 18mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111111; font-size: 11.5pt; line-height: 1.5; margin: 0; }
  .header { display: flex; align-items: center; gap: 16px; border-bottom: 2px solid #0d3b75; padding-bottom: 12px; margin-bottom: 18px; }
  .header img { width: 64px; height: 64px; object-fit: contain; }
  .header h1 { font-size: 13.5pt; margin: 0; color: #0d3b75; text-transform: uppercase; }
  .header p { font-size: 10pt; margin: 2px 0 0; color: #334155; }
  .proto-banner { background: #f1f5f9; border: 1.5px solid #0d3b75; padding: 12px 16px; margin-bottom: 16px; }
  .proto-banner span { font-size: 9.5pt; text-transform: uppercase; color: #475569; display: block; }
  .proto-banner strong { font-size: 16pt; color: #0d3b75; letter-spacing: 0.6px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 10.5pt; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #f8fafc; width: 28%; color: #0d3b75; }
  .relato-box { border: 1px solid #cbd5e1; padding: 12px; margin-bottom: 16px; text-align: justify; font-size: 11pt; }
  .legal { font-size: 9.5pt; color: #334155; text-align: justify; border-top: 1px solid #cbd5e1; padding-top: 12px; margin-top: 18px; }
  .footer { margin-top: 22px; font-size: 9pt; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    <img src="__LOGO__" alt="Brasão GCM Valparaíso de Goiás" />
    <div>
      <h1>Prefeitura Municipal de Valparaíso de Goiás</h1>
      <p>Guarda Civil Municipal — Ouvidoria Cidadã<br/>Comprovante Oficial de Registro e Acompanhamento de Manifestação</p>
    </div>
  </div>
  <div class="proto-banner">
    <span>Número do Protocolo Oficial</span>
    <strong>${escapeHtml(reg.protocolo)}</strong>
  </div>
  <table>
    <tr><th>Tipo de Manifestação</th><td><strong>${escapeHtml(reg.tipo)}</strong></td></tr>
    <tr><th>Etapa / Setor Atual</th><td>${escapeHtml(etapaAtiva.titulo)} — ${escapeHtml(etapaAtiva.setor)}</td></tr>
    <tr><th>Data e Hora do Registro</th><td>${escapeHtml(reg.dataHora)}</td></tr>
    <tr><th>Manifestante</th><td>${escapeHtml(reg.nome)}</td></tr>
    <tr><th>Contato</th><td>${escapeHtml(reg.contato)}</td></tr>
    <tr><th>Assunto / Setor</th><td>${escapeHtml(reg.assunto)}</td></tr>
    <tr><th>Bairro / Localidade</th><td>${escapeHtml(reg.bairro)}</td></tr>
    <tr><th>Arquivos Anexados</th><td>${listaAnexosHtml}</td></tr>
  </table>
  <div style="font-weight:bold; color:#0d3b75; margin-bottom:6px; font-size:11pt;">Relato Registrado:</div>
  <div class="relato-box">${escapeHtml(reg.descricao).replace(/\n/g, '<br/>')}</div>
  <div class="legal">
    Certificamos que a manifestação acima descrita foi registrada na Ouvidoria da Guarda Civil Municipal de Valparaíso de Goiás sob o protocolo <strong>${escapeHtml(reg.protocolo)}</strong>. O cidadão pode acompanhar a tramitação por setor diretamente no Portal Oficial, na aba "Acompanhar Andamento (Linha do Tempo)", observados os prazos da Lei Federal nº 13.460/2017 e da Lei Federal nº 12.527/2011.
  </div>
  <div class="footer">Documento gerado eletronicamente pelo Portal Oficial da Guarda Civil Municipal de Valparaíso de Goiás — Emergência 153.</div>
</body>
</html>`;
  }

  async function baixarComprovantePdf(reg) {
    if (!reg) return;
    const htmlBase = montarHtmlComprovantePdf(reg);
    const nomePdf = `Protocolo-Ouvidoria-${reg.protocolo}.pdf`;

    if (window.portalAPI && typeof window.portalAPI.salvarRelatorioPdf === 'function') {
      const res = await window.portalAPI.salvarRelatorioPdf(htmlBase, nomePdf, false);
      if (res && res.ok) showToast('Comprovante em PDF salvo com sucesso.');
      else if (!res || !res.cancelado) showToast('Não foi possível salvar o PDF.');
      return;
    }

    const logoUrl = new URL('./logo.png', window.location.href).href;
    const htmlWeb = htmlBase.replace(/__LOGO__/g, logoUrl);
    const win = window.open('', '_blank');
    if (!win) {
      showToast('Permita pop-ups no navegador para gerar o comprovante em PDF.');
      return;
    }
    win.document.open();
    win.document.write(htmlWeb + '<script>window.onload=function(){setTimeout(function(){window.print();},350);};<\/script>');
    win.document.close();
  }

  function renderListaProtocolos() {
    const box = document.getElementById('listaProtocolosLocais');
    const lista = cmsData.ouvidoria_manifestacoes || [];
    if (!lista.length) {
      box.innerHTML = 'Nenhuma manifestação registrada neste dispositivo.';
      return;
    }
    box.innerHTML = lista.slice(0, 5).map(r => `
      <div style="padding:10px 0; border-bottom:1px solid #eef2f6;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <strong style="color:#0d3b75;">${escapeHtml(r.protocolo)}</strong>
          <span class="badge-status badge-verde">${escapeHtml(r.status)}</span>
        </div>
        <div style="font-size:12px; color:#4b5a6b; margin-top:2px;">${escapeHtml(r.tipo)} &bull; ${escapeHtml(r.assunto)}</div>
        <div style="font-size:11px; color:#64748b; margin-top:2px;">Anexos: ${(r.anexos || []).length} &bull; ${escapeHtml(r.dataHora)}</div>
        <div style="display:flex; gap:6px; margin-top:6px; flex-wrap:wrap;">
          <button type="button" class="btn btn-azul" data-tl-proto="${escapeHtml(r.protocolo)}" style="height:28px; font-size:11px; padding:0 10px;">Ver Andamento</button>
          <button type="button" class="btn btn-outline" data-pdf-proto="${escapeHtml(r.protocolo)}" style="height:28px; font-size:11px; padding:0 10px;">PDF</button>
        </div>
      </div>
    `).join('');

    box.querySelectorAll('[data-tl-proto]').forEach(btn => {
      btn.addEventListener('click', () => abrirAcompanhamentoProtocolo(btn.getAttribute('data-tl-proto')));
    });

    box.querySelectorAll('[data-pdf-proto]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.getAttribute('data-pdf-proto');
        const reg = (cmsData.ouvidoria_manifestacoes || []).find(x => x.protocolo === p);
        if (reg) baixarComprovantePdf(reg);
      });
    });
  }

  document.getElementById('formOuvidoria').addEventListener('submit', (e) => {
    e.preventDefault();
    const anon = chkAnonimo.checked;
    const nome = anon ? 'Anônimo / Sigiloso' : (document.getElementById('ouvNome').value.trim() || 'Não informado');
    const contato = anon ? 'Sigiloso' : (document.getElementById('ouvContato').value.trim() || 'Não informado');
    const assunto = document.getElementById('ouvAssunto').value;
    const bairro = document.getElementById('ouvBairro').value.trim() || 'Valparaíso de Goiás';
    const descricao = document.getElementById('ouvDescricao').value.trim();

    if (!assunto || !descricao) {
      showToast('Preencha o assunto e o relato detalhado da manifestação.');
      return;
    }

    const protocolo = gerarProtocolo();
    const agora = new Date().toLocaleString('pt-BR');
    const registro = {
      protocolo: protocolo,
      tipo: tipoOuvidoriaAtual,
      anonimo: anon,
      nome: nome,
      contato: contato,
      assunto: assunto,
      bairro: bairro,
      descricao: descricao,
      anexos: anexosPendentes.slice(),
      dataHora: agora,
      status: 'Em Triagem'
    };
    registro.tramitacao = Bridge.criarTramitacaoInicial(registro);

    cmsData.ouvidoria_manifestacoes.unshift(registro);
    Bridge.salvarCMS(cmsData);
    ultimoProtocoloRegistrado = registro;

    document.getElementById('protocoloGerado').textContent = protocolo;
    document.getElementById('protocoloBox').classList.add('show');
    document.getElementById('formOuvidoria').reset();
    document.getElementById('grpOuvNome').style.display = 'flex';
    document.getElementById('grpOuvContato').style.display = 'flex';
    anexosPendentes = [];
    renderAnexosPendentes();
    renderListaProtocolos();
    showToast('Protocolo registrado: ' + protocolo);
  });

  document.getElementById('btnBaixarPdfProtocolo').addEventListener('click', () => {
    if (ultimoProtocoloRegistrado) baixarComprovantePdf(ultimoProtocoloRegistrado);
  });

  document.getElementById('btnVerLinhaDoTempoRecem').addEventListener('click', () => {
    if (ultimoProtocoloRegistrado) abrirAcompanhamentoProtocolo(ultimoProtocoloRegistrado.protocolo);
  });

  document.getElementById('btnConsultarProtocolo').addEventListener('click', () => {
    const num = document.getElementById('consultaProtocoloInput').value.trim().toUpperCase();
    if (!num) {
      showToast('Digite o número do protocolo para acompanhar o andamento.');
      return;
    }
    abrirAcompanhamentoProtocolo(num);
  });

  // ==========================================================================
  // MODAL: RECLAMAR UM ERRO
  // ==========================================================================
  const modalErro = document.getElementById('modalErro');
  function openModalErro() { modalErro.classList.add('open'); }
  function closeModalErro() { modalErro.classList.remove('open'); }

  document.getElementById('btnReclamarErro').addEventListener('click', openModalErro);
  document.getElementById('btnCloseModalErro').addEventListener('click', closeModalErro);
  document.getElementById('btnCancelarErro').addEventListener('click', closeModalErro);
  modalErro.addEventListener('click', (e) => { if (e.target === modalErro) closeModalErro(); });

  document.getElementById('formErroPortal').addEventListener('submit', (e) => {
    e.preventDefault();
    const pagina = document.getElementById('erroPagina').value.trim();
    const detalhes = document.getElementById('erroDetalhes').value.trim();
    cmsData.erros_portal.unshift({
      pagina: pagina,
      detalhes: detalhes,
      dataHora: new Date().toLocaleString('pt-BR')
    });
    Bridge.salvarCMS(cmsData);
    document.getElementById('formErroPortal').reset();
    closeModalErro();
    showToast('Relato de erro registrado para análise técnica.');
  });

  // ==========================================================================
  // TELA DE LOGIN DO PORTAL DO SERVIDOR (INTRANET — APENAS MATRÍCULA E SENHA)
  // ==========================================================================
  const intranetScreen = document.getElementById('intranetScreen');
  const intranetFeedback = document.getElementById('intranetFeedback');

  function openIntranet() {
    closeSidebar();
    closeMegaMenu();
    const sessaoAtiva = Bridge.lerSessaoIntranet();
    if (sessaoAtiva && sessaoAtiva.login) {
      window.location.href = './intranet/index.html';
      return;
    }
    intranetFeedback.classList.remove('show');
    intranetScreen.classList.add('open');
    intranetScreen.setAttribute('aria-hidden', 'false');
    setTimeout(() => document.getElementById('loginUsuario').focus(), 100);
  }

  function closeIntranet() {
    intranetScreen.classList.remove('open');
    intranetScreen.setAttribute('aria-hidden', 'true');
  }

  document.getElementById('btnOpenIntranet').addEventListener('click', openIntranet);
  document.getElementById('btnSideIntranet').addEventListener('click', openIntranet);
  document.getElementById('btnMegaIntranet').addEventListener('click', openIntranet);
  document.getElementById('btnFooterIntranet').addEventListener('click', openIntranet);
  document.getElementById('btnCloseIntranet').addEventListener('click', closeIntranet);

  document.getElementById('formLoginIntranet').addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('loginUsuario').value.trim();
    const p = document.getElementById('loginSenha').value;
    const res = Bridge.autenticarIntranet(u, p);
    if (!res.ok) {
      const ft = document.getElementById('intranetFeedbackText');
      if (ft) ft.textContent = res.erro || 'Credenciais inválidas.';
      intranetFeedback.classList.add('show');
      showToast(res.erro || 'Credenciais inválidas.');
      return;
    }
    intranetFeedback.classList.remove('show');
    showToast('Acesso autorizado! Abrindo a Intranet GCM...');
    setTimeout(() => {
      window.location.href = './intranet/index.html';
    }, 220);
  });

  function aplicarRedesSociais() {
    const redes = cmsData.redes_sociais || {};
    document.querySelectorAll('.social-icon-btn').forEach((link) => {
      const nomeRede = link.getAttribute('data-social') || '';
      const url = String(redes[nomeRede] || '').trim();
      if (url && /^https?:\/\//i.test(url)) {
        link.setAttribute('href', url);
        link.setAttribute('target', '_blank');
        link.setAttribute('rel', 'noopener noreferrer');
      } else {
        link.setAttribute('href', '#');
        link.removeAttribute('target');
      }
    });
  }

  document.querySelectorAll('.social-icon-btn').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') {
        e.preventDefault();
        const rede = link.getAttribute('data-social') || 'Rede Social';
        showToast('Perfil oficial do ' + rede + ' pode ser vinculado pela Intranet (Setor de Comunicação).');
      }
    });
  });

  if (window.portalAPI && typeof window.portalAPI.carregarDados === 'function') {
    window.portalAPI.carregarDados().then((d) => {
      if (d && d.versaoSchema) {
        cmsData = Object.assign(cmsData, d);
        renderConteudoCMS();
        aplicarRedesSociais();
      }
    }).catch(() => {});
  }
  aplicarRedesSociais();

  renderConteudoCMS();
})();
