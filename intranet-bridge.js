/* ==========================================================================
   INTRANET-BRIDGE.JS — PONTE EM TEMPO REAL ENTRE INTRANET v2.0 E PORTAL PÚBLICO
   Coloque este arquivo na RAIZ do repositório (junto ao index.html do Portal)
   ========================================================================== */

(function () {
  'use strict';

  const KEYS = {
    NOTICIAS: 'gcm_portal_noticias',
    OUVIDORIA: 'gcm_ouvidoria_manifestacoes',
    HASHES: 'gcm_hash_registry',
    THEME: 'gcm_theme_mode'
  };

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function readList(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function fmtDate(iso) {
    if (!iso) return '';
    const p = String(iso).slice(0, 10).split('-');
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : iso;
  }

  function fixPhotoPath(src) {
    if (!src) return '';
    if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) return src;
    // Na intranet caminhos relativos usam ../noticia-1.jpg; no portal raiz vira noticia-1.jpg
    return src.replace(/^\.\.\//, '');
  }

  // Estilos próprios do modal de leitura de notícias, ouvidoria e validador Hash no Portal
  function injectBridgeStyles() {
    if (document.getElementById('gcm-bridge-styles')) return;
    const style = document.createElement('style');
    style.id = 'gcm-bridge-styles';
    style.textContent = `
      .gcm-bridge-modal-bg {
        position: fixed; inset: 0; background: rgba(2, 6, 23, 0.82); backdrop-filter: blur(4px);
        z-index: 99999; display: flex; align-items: center; justify-content: center; padding: 16px;
      }
      .gcm-bridge-modal {
        background: #0f172a; color: #f1f5f9; border: 1px solid #334155; border-radius: 12px;
        max-width: 780px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 22px;
        box-shadow: 0 20px 50px rgba(0,0,0,0.6); font-family: 'Segoe UI', system-ui, Arial, sans-serif;
      }
      .gcm-bridge-modal h2, .gcm-bridge-modal h3 { color: #f8fafc; margin-top: 0; }
      .gcm-bridge-close {
        float: right; background: #1e293b; color: #e2e8f0; border: 1px solid #475569;
        border-radius: 6px; padding: 5px 11px; cursor: pointer; font-weight: 700;
      }
      .gcm-bridge-news-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 18px; margin-top: 14px;
      }
      .gcm-bridge-card {
        background: #111b2e; color: #e2e8f0; border: 1px solid #243554; border-radius: 10px;
        overflow: hidden; display: flex; flex-direction: column; cursor: pointer;
        transition: transform 0.15s ease, border-color 0.15s ease;
      }
      .gcm-bridge-card:hover { transform: translateY(-2px); border-color: #3b82f6; }
      .gcm-bridge-card img { width: 100%; height: 175px; object-fit: cover; display: block; }
      .gcm-bridge-card-body { padding: 14px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
      .gcm-bridge-badge {
        display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 8px;
        border-radius: 99px; background: rgba(59,130,246,0.2); color: #60a5fa; width: fit-content;
      }
      .gcm-bridge-dock {
        position: fixed; right: 16px; bottom: 16px; z-index: 9990; display: flex; gap: 8px; flex-wrap: wrap;
      }
      .gcm-bridge-dock-btn {
        background: #0f172a; color: #f8fafc; border: 1px solid #3b82f6; border-radius: 99px;
        padding: 9px 14px; font-size: 12px; font-weight: 700; cursor: pointer;
        box-shadow: 0 6px 18px rgba(0,0,0,0.45);
      }
      .gcm-bridge-dock-btn:hover { background: #1d4ed8; }
      .gcm-bridge-input {
        width: 100%; padding: 9px 11px; border-radius: 6px; border: 1px solid #334155;
        background: #0b1324; color: #f8fafc; margin-bottom: 10px; font-family: inherit;
      }
      .gcm-bridge-btn {
        background: #2563eb; color: #fff; border: none; border-radius: 6px;
        padding: 9px 15px; font-weight: 700; cursor: pointer;
      }
    `;
    document.head.appendChild(style);
  }

  function showBridgeModal(innerHTML) {
    injectBridgeStyles();
    const existing = document.getElementById('gcm-bridge-modal-root');
    if (existing) existing.remove();
    const bg = document.createElement('div');
    bg.id = 'gcm-bridge-modal-root';
    bg.className = 'gcm-bridge-modal-bg';
    bg.innerHTML = `<div class="gcm-bridge-modal"><button class="gcm-bridge-close" id="gcm-bridge-close-btn">✕ Fechar</button>${innerHTML}</div>`;
    document.body.appendChild(bg);
    bg.addEventListener('click', (e) => { if (e.target === bg) bg.remove(); });
    document.getElementById('gcm-bridge-close-btn').addEventListener('click', () => bg.remove());
  }

  // 1. NOTÍCIAS PUBLICADAS NA INTRANET -> PORTAL PÚBLICO
  function getPublishedNoticias() {
    return readList(KEYS.NOTICIAS).filter((n) => n && n.status === 'Publicado');
  }

  function openNoticiaModal(noticia) {
    const foto = fixPhotoPath(noticia.foto);
    showBridgeModal(`
      <span class="gcm-bridge-badge">${esc(noticia.categoria || 'Institucional')}</span>
      <div style="font-size:12px; color:#94a3b8; margin:6px 0;">${fmtDate(noticia.data)} • ${esc(noticia.autor || 'GCM Valparaíso')}</div>
      <h2 style="margin-bottom:8px;">${esc(noticia.titulo)}</h2>
      <p style="color:#cbd5e1; font-style:italic; margin-bottom:14px;">${esc(noticia.resumo)}</p>
      ${foto ? `<img src="${foto}" alt="${esc(noticia.titulo)}" style="width:100%; max-height:320px; object-fit:cover; border-radius:8px; margin-bottom:16px;">` : ''}
      <div style="line-height:1.65; color:#f1f5f9;">${noticia.conteudo || ''}</div>
    `);
  }

  function syncNoticiasToPortal() {
    const lista = getPublishedNoticias();
    if (!lista.length) return;
    injectBridgeStyles();

    // Tenta localizar containers de notícias já existentes no Portal Público
    const target =
      document.querySelector('[data-intranet-noticias]') ||
      document.querySelector('#noticias-grid') ||
      document.querySelector('#lista-noticias') ||
      document.querySelector('#news-grid') ||
      document.querySelector('.noticias-grid') ||
      document.querySelector('.news-grid') ||
      document.querySelector('#noticias .grid') ||
      document.querySelector('#noticias');

    if (!target) return;

    let mount = target.querySelector('#gcm-intranet-noticias-mount');
    if (!mount) {
      mount = document.createElement('div');
      mount.id = 'gcm-intranet-noticias-mount';
      mount.className = 'gcm-bridge-news-grid';
      // Se o alvo for o próprio grid dedicado, substitui; se for uma section inteira, adiciona no topo do conteúdo
      if (target.id === 'noticias-grid' || target.id === 'lista-noticias' || target.id === 'news-grid' || target.hasAttribute('data-intranet-noticias')) {
        target.innerHTML = '';
        target.appendChild(mount);
      } else {
        target.appendChild(mount);
      }
    }

    mount.innerHTML = lista.map((n, i) => {
      const foto = fixPhotoPath(n.foto);
      return `
        <article class="gcm-bridge-card" data-bridge-news-idx="${i}">
          ${foto ? `<img src="${foto}" alt="${esc(n.titulo)}" onerror="this.style.display='none';">` : ''}
          <div class="gcm-bridge-card-body">
            <span class="gcm-bridge-badge">${esc(n.categoria || 'Institucional')}</span>
            <h3 style="font-size:15px; margin:4px 0;">${esc(n.titulo)}</h3>
            <p style="font-size:13px; color:#94a3b8; margin:0;">${esc(n.resumo)}</p>
            <div style="margin-top:auto; padding-top:8px; font-size:11px; color:#64748b; display:flex; justify-content:space-between;">
              <span>${fmtDate(n.data)}</span>
              <span style="color:#60a5fa; font-weight:700;">Ler matéria →</span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    mount.querySelectorAll('[data-bridge-news-idx]').forEach((card) => {
      card.addEventListener('click', () => {
        const item = lista[Number(card.dataset.bridgeNewsIdx)];
        if (item) openNoticiaModal(item);
      });
    });
  }

  // 2. OUVIDORIA DO PORTAL PÚBLICO -> INTRANET
  function enviarOuvidoria({ tipo = 'Denúncia', cidadao = 'Anônimo', contato = '', local = '', relato = '', sigilo = false }) {
    if (!relato || !relato.trim()) return null;
    const lista = readList(KEYS.OUVIDORIA);
    const protocolo = `OUV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const tz = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    const entry = {
      id: 'OUV-' + Date.now().toString(36).toUpperCase(),
      protocolo,
      origem: 'Portal Público',
      tipo,
      sigilo: !!sigilo,
      cidadao: sigilo ? 'Anônimo' : (cidadao || 'Anônimo'),
      contato: sigilo ? '' : contato,
      data: tz.toISOString().slice(0, 10),
      local,
      relato: relato.trim(),
      status: 'Nova',
      resposta: '',
      encaminhadoCorregedoria: false
    };
    lista.unshift(entry);
    localStorage.setItem(KEYS.OUVIDORIA, JSON.stringify(lista));
    return entry;
  }

  function openOuvidoriaPortalModal() {
    showBridgeModal(`
      <h2>📣 Ouvidoria Pública — GCM Valparaíso</h2>
      <p style="font-size:13px; color:#94a3b8; margin-bottom:14px;">Sua denúncia, reclamação, elogio ou solicitação será enviada diretamente para a caixa de entrada da Ouvidoria na Intranet com número de protocolo.</p>
      <label style="font-size:12px;">Tipo de Manifestação</label>
      <select class="gcm-bridge-input" id="br-ouv-tipo">
        <option>Denúncia</option>
        <option>Reclamação</option>
        <option>Solicitação de Patrulhamento</option>
        <option>Elogio</option>
        <option>Sugestão</option>
      </select>
      <label style="font-size:12px;">Sigilo / Anonimato</label>
      <select class="gcm-bridge-input" id="br-ouv-sig">
        <option value="0">Quero me identificar</option>
        <option value="1">Manifestação Anônima / Sigilosa</option>
      </select>
      <label style="font-size:12px;">Seu Nome (opcional se anônimo)</label>
      <input class="gcm-bridge-input" id="br-ouv-nome" placeholder="Nome completo">
      <label style="font-size:12px;">Telefone ou E-mail</label>
      <input class="gcm-bridge-input" id="br-ouv-cont" placeholder="(61) ...">
      <label style="font-size:12px;">Bairro / Local do Fato</label>
      <input class="gcm-bridge-input" id="br-ouv-local" placeholder="Ex: Jardim Céu Azul, Etapa A...">
      <label style="font-size:12px;">Relato Completo *</label>
      <textarea class="gcm-bridge-input" id="br-ouv-relato" rows="4" placeholder="Descreva os fatos com clareza..."></textarea>
      <button class="gcm-bridge-btn" id="br-ouv-send">📨 Enviar à Ouvidoria GCM</button>
      <div id="br-ouv-feedback" style="margin-top:12px;"></div>
    `);

    document.getElementById('br-ouv-send').addEventListener('click', () => {
      const relato = document.getElementById('br-ouv-relato').value;
      const fb = document.getElementById('br-ouv-feedback');
      if (!relato.trim()) {
        fb.innerHTML = '<div style="color:#f87171;">Descreva o relato antes de enviar.</div>';
        return;
      }
      const res = enviarOuvidoria({
        tipo: document.getElementById('br-ouv-tipo').value,
        sigilo: document.getElementById('br-ouv-sig').value === '1',
        cidadao: document.getElementById('br-ouv-nome').value,
        contato: document.getElementById('br-ouv-cont').value,
        local: document.getElementById('br-ouv-local').value,
        relato
      });
      fb.innerHTML = `<div style="padding:10px; background:rgba(34,197,94,0.18); border:1px solid #22c55e; border-radius:8px; color:#bbf7d0;">
        <strong>✅ Manifestação registrada e enviada à Intranet!</strong><br>
        Protocolo: <strong>${esc(res.protocolo)}</strong>
      </div>`;
      document.getElementById('br-ouv-relato').value = '';
    });
  }

  // Intercepta automaticamente formulários de Ouvidoria que já existam no Portal
  function hookExistingOuvidoriaForms() {
    const forms = document.querySelectorAll('#form-ouvidoria, form[data-ouvidoria], #ouvidoria form');
    forms.forEach((form) => {
      if (form.dataset.bridgeHooked === '1') return;
      form.dataset.bridgeHooked = '1';
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const getVal = (sels) => {
          for (const s of sels) {
            const el = form.querySelector(s);
            if (el && el.value) return el.value;
          }
          return '';
        };
        const relato = getVal(['textarea', '[name*="relato"]', '[name*="mensagem"]', '[name*="descricao"]']);
        if (!relato.trim()) return;
        const entry = enviarOuvidoria({
          tipo: getVal(['select', '[name*="tipo"]', '[name*="assunto"]']) || 'Denúncia',
          cidadao: getVal(['[name*="nome"]', '[id*="nome"]']) || 'Anônimo',
          contato: getVal(['[name*="email"]', '[name*="tel"]', '[name*="contato"]']),
          local: getVal(['[name*="local"]', '[name*="bairro"]', '[name*="endereco"]']),
          relato
        });
        alert(`Manifestação enviada à Ouvidoria da GCM Valparaíso!\nProtocolo: ${entry.protocolo}`);
        form.reset();
      });
    });
  }

  // 3. VALIDADOR DE CÓDIGO HASH DE PDFs NO PORTAL PÚBLICO
  function validarHash(codigo) {
    const q = (codigo || '').trim().toUpperCase();
    if (!q) return null;
    const lista = readList(KEYS.HASHES);
    return lista.find((h) => h.code.toUpperCase() === q || h.sha256.toUpperCase() === q || h.sha256.toUpperCase().startsWith(q)) || null;
  }

  function openHashModalPortal() {
    showBridgeModal(`
      <h2>🔐 Validar Autenticidade de Documento PDF (Hash)</h2>
      <p style="font-size:13px; color:#94a3b8;">Informe o código Hash impresso no rodapé do documento oficial da GCM Valparaíso:</p>
      <input class="gcm-bridge-input" id="br-hash-code" placeholder="Ex: GCM-VAL-2026-...">
      <button class="gcm-bridge-btn" id="br-hash-btn">🔍 Consultar Autenticidade</button>
      <div id="br-hash-out" style="margin-top:12px;"></div>
    `);
    document.getElementById('br-hash-btn').addEventListener('click', () => {
      const code = document.getElementById('br-hash-code').value;
      const out = document.getElementById('br-hash-out');
      const found = validarHash(code);
      if (found) {
        out.innerHTML = `<div style="padding:12px; background:rgba(34,197,94,0.18); border:1px solid #22c55e; border-radius:8px; color:#dcfce7;">
          <strong>✅ DOCUMENTO AUTÊNTICO</strong><br>
          Código: <strong>${esc(found.code)}</strong><br>
          Módulo: ${esc(found.modulo)} • Tipo: ${esc(found.tipo)}<br>
          Título: ${esc(found.titulo)}<br>
          Emitido em: ${esc(found.emitidoEm)}
        </div>`;
      } else {
        out.innerHTML = `<div style="padding:12px; background:rgba(239,68,68,0.18); border:1px solid #ef4444; border-radius:8px; color:#fecaca;">
          <strong>❌ Código Hash não encontrado.</strong> Confira se digitou corretamente.
        </div>`;
      }
    });
  }

  function mountFloatingDock() {
    if (document.getElementById('gcm-bridge-dock')) return;
    // Só monta dock no Portal (fora da pasta /intranet/)
    if (window.location.pathname.includes('/intranet')) return;
    injectBridgeStyles();
    const dock = document.createElement('div');
    dock.id = 'gcm-bridge-dock';
    dock.className = 'gcm-bridge-dock';
    dock.innerHTML = `
      <button class="gcm-bridge-dock-btn" id="dock-btn-ouv">📣 Enviar à Ouvidoria</button>
      <button class="gcm-bridge-dock-btn" id="dock-btn-hash">🔐 Validar PDF (Hash)</button>
    `;
    document.body.appendChild(dock);
    document.getElementById('dock-btn-ouv').addEventListener('click', openOuvidoriaPortalModal);
    document.getElementById('dock-btn-hash').addEventListener('click', openHashModalPortal);
  }

  // API pública para o Portal chamar se desejar
  window.GCMBridge = {
    getNoticias: getPublishedNoticias,
    syncNoticias: syncNoticiasToPortal,
    enviarOuvidoria,
    validarHash,
    abrirOuvidoria: openOuvidoriaPortalModal,
    abrirValidadorHash: openHashModalPortal
  };

  function boot() {
    syncNoticiasToPortal();
    hookExistingOuvidoriaForms();
    mountFloatingDock();
    window.addEventListener('storage', (e) => {
      if (e.key === KEYS.NOTICIAS) syncNoticiasToPortal();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
