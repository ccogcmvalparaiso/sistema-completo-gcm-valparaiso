/* ==========================================================================
   INTRANET CORPORATIVA — GCM VALPARAÍSO DE GOIÁS (v9.0)
   Controle de Acesso por Setor (LC nº 102/2017) + SSO Escala & CCO + PDFs
   ========================================================================== */
(function () {
  'use strict';

  const Bridge = window.GCMIntranetBridge;
  let sessao = null;
  let cms = Bridge.carregarCMS();
  let intra = Bridge.carregarIntranet();
  let users = Bridge.carregarUsuarios();

  const CRITERIOS_ART22 = [
    { id: 'c_resp', label: 'Responsabilidade' },
    { id: 'c_inic', label: 'Iniciativa' },
    { id: 'c_lid', label: 'Liderança' },
    { id: 'c_prod', label: 'Produtividade' },
    { id: 'c_mot', label: 'Motivação para o trabalho' },
    { id: 'c_int', label: 'Integração' },
    { id: 'c_zelo', label: 'Zelo' },
    { id: 'c_ass', label: 'Assiduidade' },
    { id: 'c_pont', label: 'Pontualidade' },
    { id: 'c_acao', label: 'Capacidade de ação' },
    { id: 'c_urb', label: 'Urbanidade' }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3600);
  }

  function temPermissao(req) {
    if (!sessao) return false;
    if (!req || req === 'dashboard') return true;
    if (req === 'admin_only') return !!sessao.isAdmin;
    if (sessao.isAdmin) return true;
    return Array.isArray(sessao.setores) && sessao.setores.includes(req);
  }

  function gerarDocumentoPdf(titulo, subtitulo, corpoHtml, nomeArquivo) {
    const logoUrl = new URL('../logo.png', window.location.href).href;
    const docHtml = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8" /><title>${esc(titulo)}</title>
<style>
  @page { size: A4 portrait; margin: 18mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11pt; line-height: 1.5; margin: 0; }
  .head { display: flex; align-items: center; gap: 14px; border-bottom: 2px solid #0d3b75; padding-bottom: 10px; margin-bottom: 16px; }
  .head img { width: 60px; height: 60px; object-fit: contain; }
  .head h1 { font-size: 13pt; margin: 0; color: #0d3b75; text-transform: uppercase; }
  .head p { font-size: 9.5pt; margin: 2px 0 0; color: #334155; }
  h2 { font-size: 12.5pt; color: #0d3b75; margin: 12px 0 8px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-size: 10pt; }
  th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; color: #0d3b75; }
  .box { border: 1px solid #cbd5e1; padding: 12px; text-align: justify; margin: 10px 0; }
  .foot { margin-top: 24px; font-size: 9pt; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 10px; }
</style></head><body>
  <div class="head">
    <img src="${logoUrl}" alt="Brasão GCM" />
    <div>
      <h1>Prefeitura Municipal de Valparaíso de Goiás</h1>
      <p>Guarda Civil Municipal &bull; ${esc(subtitulo)}<br/>Lei Complementar Municipal nº 102/2017</p>
    </div>
  </div>
  <h2>${esc(titulo)}</h2>
  ${corpoHtml}
  <div class="foot">Documento emitido pela Intranet Oficial da GCM Valparaíso de Goiás em ${esc(new Date().toLocaleString('pt-BR'))} por ${esc(sessao ? sessao.nome : 'Servidor')}.</div>
</body></html>`;

    if (window.portalAPI && typeof window.portalAPI.salvarRelatorioPdf === 'function') {
      const htmlElec = docHtml.replace(logoUrl, '__LOGO__');
      window.portalAPI.salvarRelatorioPdf(htmlElec, nomeArquivo || 'documento-gcm.pdf', false).then((r) => {
        if (r && r.ok) toast('PDF salvo com sucesso.');
      });
      return;
    }
    const w = window.open('', '_blank');
    if (!w) { toast('Permita pop-ups para gerar o PDF.'); return; }
    w.document.open();
    w.document.write(docHtml + '<script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script>');
    w.document.close();
  }

  // ==========================================================================
  // 1. AUTENTICAÇÃO E INICIALIZAÇÃO
  // ==========================================================================
  function abrirIntranetLogada(s) {
    sessao = s;
    document.getElementById('loginGate').classList.add('oculto');
    document.getElementById('appShell').classList.remove('oculto');

    document.getElementById('chipNome').textContent = s.nome;
    document.getElementById('chipCargo').textContent = s.isAdmin ? 'Administrador Geral' : (s.cargo || 'Servidor');

    // Controla visibilidade dos botões do menu conforme os setores permitidos
    document.querySelectorAll('#sidebarMenu .nav-btn[data-req]').forEach((btn) => {
      const req = btn.getAttribute('data-req');
      btn.classList.toggle('oculto', !temPermissao(req));
    });

    // Ocultar rótulos de grupos vazios para servidores comuns
    const visGrupo = (labelId, mods) => {
      const el = document.getElementById(labelId);
      if (el) el.style.display = mods.some((m) => temPermissao(m)) ? 'block' : 'none';
    };
    visGrupo('lblDirGeral', ['comando', 'subcomando']);
    visGrupo('lblDirSetorial', ['pessoal_rh', 'logistica_licitacoes', 'operacoes', 'capacitacao']);
    visGrupo('lblEspeciais', ['corregedoria', 'ouvidoria', 'ascom']);

    // Atualiza badges de Escala e CCO no Dashboard
    document.getElementById('dashWelcomeTitle').textContent = 'Bem-vindo(a), ' + s.nome;
    document.getElementById('dashBadgeEscala').textContent = 'Escala e Ponto: ' + (s.escalaPerfil || 'AGENTE');
    document.getElementById('dashBadgeCCO').textContent = 'CCO Viaturas: ' + String(s.ccoPerfil || 'visualizador').toUpperCase();
    document.getElementById('cardDescEscala').textContent = s.escalaPerfil === 'ADMIN'
      ? 'Seu perfil entra como ADMINISTRADOR na Escala (ou via login próprio).'
      : (s.escalaPerfil === 'ESCALANTE' ? 'Seu perfil entra como ESCALANTE (edita escalas).' : 'Seu perfil entra como AGENTE normal (seu ponto e sua escala).');
    document.getElementById('cardDescCCO').textContent = s.ccoPerfil === 'admin'
      ? 'Seu perfil entra como ADMINISTRADOR no CCO Viaturas (ou via login próprio).'
      : (s.ccoPerfil === 'operador' ? 'Seu perfil entra como OPERADOR no CCO Viaturas.' : 'Seu perfil entra como VISUALIZADOR (acesso normal de consulta).');

    montarCheckboxesSetoresAdmin();
    montarInputsAvaliacaoArt22();
    renderTudo();
    abrirModulo('dashboard');
  }

  function mostrarLoginGate() {
    document.getElementById('appShell').classList.add('oculto');
    document.getElementById('loginGate').classList.remove('oculto');
    setTimeout(() => {
      const inp = document.getElementById('gateUsuario');
      if (inp) inp.focus();
    }, 80);
  }

  document.getElementById('formGateLogin').addEventListener('submit', (e) => {
    e.preventDefault();
    const u = document.getElementById('gateUsuario').value.trim();
    const p = document.getElementById('gateSenha').value;
    const err = document.getElementById('gateError');
    const res = Bridge.autenticarIntranet(u, p);
    if (!res.ok) {
      err.textContent = res.erro;
      err.classList.add('show');
      return;
    }
    err.classList.remove('show');
    abrirIntranetLogada(res.sessao);
  });

  document.getElementById('btnSairIntranet').addEventListener('click', () => {
    Bridge.encerrarSessaoIntranet();
    window.location.href = '../index.html';
  });

  // ==========================================================================
  // 2. NAVEGAÇÃO, MENU MOBILE E SUB-ABAS
  // ==========================================================================
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  document.getElementById('btnMobileMenu').addEventListener('click', () => {
    sidebar.classList.toggle('open');
    sidebarOverlay.classList.toggle('open');
  });
  sidebarOverlay.addEventListener('click', () => {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('open');
  });

  const TITULOS_MOD = {
    dashboard: 'Painel Geral e Sistemas Integrados',
    comando: 'Gabinete do Comando (Art. 9º e 10)',
    subcomando: 'Gabinete do Subcomando (Art. 11)',
    pessoal_rh: 'Inspetoria de Pessoal — RH e Carreira',
    logistica_licitacoes: 'Logística, Armamento e Licitações',
    operacoes: 'Inspetoria de Operações (Art. 12, IV)',
    capacitacao: 'Assessoria de Capacitação e Treinamento',
    corregedoria: 'Corregedoria GCM (Controle Interno)',
    ouvidoria: 'Ouvidoria GCM (Controle Externo)',
    ascom: 'Assessoria de Comunicação e Portal Público',
    agente: 'Área do Servidor / Agente GCM',
    admin_usuarios: 'Administração de Contas e Permissões'
  };

  function abrirModulo(modId) {
    const btn = document.querySelector(`#sidebarMenu .nav-btn[data-mod="${modId}"]`);
    if (btn && btn.hasAttribute('data-req') && !temPermissao(btn.getAttribute('data-req'))) {
      toast('Acesso restrito ao setor responsável.');
      return;
    }
    document.querySelectorAll('.mod-view').forEach((v) => v.classList.remove('active'));
    const alvo = document.getElementById('mod-' + modId);
    if (alvo) alvo.classList.add('active');
    document.querySelectorAll('#sidebarMenu .nav-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-mod') === modId);
    });
    document.getElementById('topbarModTitle').textContent = TITULOS_MOD[modId] || 'Intranet GCM';
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  document.querySelectorAll('#sidebarMenu .nav-btn[data-mod]').forEach((btn) => {
    btn.addEventListener('click', () => abrirModulo(btn.getAttribute('data-mod')));
  });

  function configurarSubtabs(barId) {
    const bar = document.getElementById(barId);
    if (!bar) return;
    bar.querySelectorAll('.subtab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const alvo = btn.getAttribute('data-sub');
        bar.querySelectorAll('.subtab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        const sec = bar.closest('.mod-view');
        if (sec) {
          sec.querySelectorAll('.subpanel').forEach((p) => p.classList.toggle('active', p.id === 'sub-' + alvo));
        }
      });
    });
  }
  configurarSubtabs('rhSubtabs');
  configurarSubtabs('logSubtabs');

  // ==========================================================================
  // 3. INTERCALAÇÃO DIRETA (SSO) COM ESCALA E CCO
  // ==========================================================================
  function irParaSistema(sistema, modo) {
    Bridge.prepararAcessoSistema(sistema, modo);
    window.location.href = sistema === 'escala' ? '../escala/index.html' : '../cco/index.html';
  }

  document.getElementById('btnAbrirEscalaAuto').addEventListener('click', () => irParaSistema('escala', 'auto'));
  document.getElementById('btnAbrirEscalaLogin').addEventListener('click', () => irParaSistema('escala', 'login'));
  document.getElementById('btnAbrirCCOAuto').addEventListener('click', () => irParaSistema('cco', 'auto'));
  document.getElementById('btnAbrirCCOLogin').addEventListener('click', () => irParaSistema('cco', 'login'));
  document.getElementById('btnOpAbrirEscala').addEventListener('click', () => irParaSistema('escala', 'auto'));
  document.getElementById('btnOpAbrirCCO').addEventListener('click', () => irParaSistema('cco', 'auto'));
  const btnCmdEsc = document.getElementById('btnCmdAbrirEscala');
  if (btnCmdEsc) btnCmdEsc.addEventListener('click', () => irParaSistema('escala', 'auto'));
  const btnCmdCco = document.getElementById('btnCmdAbrirCCO');
  if (btnCmdCco) btnCmdCco.addEventListener('click', () => irParaSistema('cco', 'auto'));
  const btnSubEsc = document.getElementById('btnSubAbrirEscala');
  if (btnSubEsc) btnSubEsc.addEventListener('click', () => irParaSistema('escala', 'auto'));
  const btnSubCco = document.getElementById('btnSubAbrirCCO');
  if (btnSubCco) btnSubCco.addEventListener('click', () => irParaSistema('cco', 'auto'));

  // ==========================================================================
  // 4. RENDERIZAÇÃO GERAL DOS MÓDULOS
  // ==========================================================================
  function statusToxicologico(dataStr) {
    if (!dataStr) return { txt: 'Não informado', cls: 'b-cinza' };
    const dt = new Date(dataStr + 'T12:00:00');
    if (isNaN(dt.getTime())) return { txt: dataStr, cls: 'b-cinza' };
    // Periodicidade legal: 2 anos e 6 meses (30 meses) — Art. 25, VI
    const venc = new Date(dt);
    venc.setMonth(venc.getMonth() + 30);
    const hoje = new Date();
    const diffDias = Math.ceil((venc - hoje) / 86400000);
    const vencBr = venc.toLocaleDateString('pt-BR');
    if (diffDias < 0) return { txt: 'VENCIDO (' + vencBr + ')', cls: 'b-vermelho' };
    if (diffDias <= 90) return { txt: 'Renovar até ' + vencBr, cls: 'b-amarelo' };
    return { txt: 'Regular (até ' + vencBr + ')', cls: 'b-verde' };
  }

  function renderTudo() {
    cms = Bridge.carregarCMS();
    intra = Bridge.carregarIntranet();
    users = Bridge.carregarUsuarios();

    const ouvLista = cms.ouvidoria_manifestacoes || [];
    const corLista = intra.corregedoria_procedimentos || [];
    const pillOuv = document.getElementById('pillOuv');
    const pillCor = document.getElementById('pillCorreg');
    if (pillOuv) pillOuv.textContent = String(ouvLista.length);
    if (pillCor) pillCor.textContent = String(corLista.length);

    // Dashboard KPIs
    const kpiBox = document.getElementById('dashKpis');
    if (kpiBox) {
      kpiBox.innerHTML = `
        <div class="kpi-card"><span>Efetivo Cadastrado (RH)</span><strong>${(intra.efetivo_rh || []).length}</strong><small>Limite legal: 469 cargos (Art. 31, § 4º)</small></div>
        <div class="kpi-card"><span>Protocolos na Ouvidoria</span><strong>${ouvLista.length}</strong><small>Sincronizado com Portal Público</small></div>
        <div class="kpi-card"><span>Procedimentos Corregedoria</span><strong>${corLista.length}</strong><small>Sindicâncias, PADs e Correições</small></div>
        <div class="kpi-card"><span>Notícias no Portal</span><strong>${(cms.noticias || []).length}</strong><small>5 últimas exibidas no carrossel</small></div>
      `;
    }

    // Dashboard Diretrizes
    const dashDir = document.getElementById('dashDiretrizesList');
    if (dashDir) {
      dashDir.innerHTML = (intra.diretrizes_comando || []).slice(0, 4).map((d) => `
        <div style="padding:9px 0; border-bottom:1px solid #eef2f6;">
          <strong style="color:#0d3b75; font-size:13px;">${esc(d.numero)} — ${esc(d.titulo)}</strong>
          <div style="font-size:11.5px; color:#64748b;">${esc(d.tipo)} &bull; ${esc(d.data)}</div>
        </div>
      `).join('') || '<p style="font-size:13px; color:#64748b;">Nenhuma diretriz registrada.</p>';
    }

    // Comando
    const tbCmd = document.getElementById('tbodyComandoDiretrizes');
    if (tbCmd) {
      tbCmd.innerHTML = (intra.diretrizes_comando || []).map((d, idx) => `
        <tr>
          <td class="no-justify"><strong>${esc(d.numero)}</strong></td>
          <td class="no-justify">${esc(d.tipo)}</td>
          <td><strong>${esc(d.titulo)}</strong><br/><small style="color:#64748b;">${esc(d.conteudo)}</small></td>
          <td class="no-justify">${esc(d.data)}</td>
          <td class="no-justify"><span class="badge b-verde">${esc(d.status)}</span></td>
          <td class="no-justify"><button class="btn btn-sm btn-outline" data-pdf-cmd="${idx}">PDF</button></td>
        </tr>
      `).join('');
      tbCmd.querySelectorAll('[data-pdf-cmd]').forEach((b) => {
        b.addEventListener('click', () => {
          const d = intra.diretrizes_comando[Number(b.getAttribute('data-pdf-cmd'))];
          if (d) gerarDocumentoPdf(`${d.numero} — ${d.titulo}`, 'Gabinete do Comando (Art. 10)', `
            <table><tr><th>Espécie</th><td>${esc(d.tipo)}</td></tr><tr><th>Data</th><td>${esc(d.data)}</td></tr><tr><th>Órgão Emissor</th><td>${esc(d.responsavel)}</td></tr></table>
            <div class="box">${esc(d.conteudo).replace(/\n/g, '<br/>')}</div>
          `, `Ato-Comando-${d.id}.pdf`);
        });
      });
    }

    // Comando — Apreciação de Propostas do Subcomando (Férias / Pessoal)
    const tbCmdFer = document.getElementById('tbodyCmdApreciacaoFerias');
    if (tbCmdFer) {
      const listaFer = intra.propostas_ferias_pessoal || [];
      tbCmdFer.innerHTML = listaFer.length ? listaFer.map((f, idx) => {
        const cls = /Aprovad/i.test(f.status) ? 'b-verde' : (/Indeferid/i.test(f.status) ? 'b-vermelho' : 'b-amarelo');
        return `<tr>
          <td class="no-justify"><strong>${esc(f.servidor)}</strong></td>
          <td class="no-justify">${esc(f.tipo)}</td>
          <td class="no-justify">${esc(f.periodo)}</td>
          <td>${esc(f.justificativa)}</td>
          <td class="no-justify"><span class="badge ${cls}">${esc(f.status)}</span></td>
          <td class="no-justify" style="white-space:nowrap;">
            <button class="btn btn-sm btn-azul" data-cmd-fer-ok="${idx}">Aprovar</button>
            <button class="btn btn-sm btn-outline" data-cmd-fer-no="${idx}">Indeferir</button>
          </td>
        </tr>`;
      }).join('') : '<tr><td colspan="6">Nenhuma proposta encaminhada pelo Subcomando.</td></tr>';
      tbCmdFer.querySelectorAll('[data-cmd-fer-ok]').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.getAttribute('data-cmd-fer-ok'));
          if (intra.propostas_ferias_pessoal[i]) {
            intra.propostas_ferias_pessoal[i].status = 'Aprovada pelo Comando (' + new Date().toLocaleDateString('pt-BR') + ')';
            Bridge.salvarIntranet(intra);
            renderTudo();
            toast('Proposta aprovada pelo Comando.');
          }
        });
      });
      tbCmdFer.querySelectorAll('[data-cmd-fer-no]').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.getAttribute('data-cmd-fer-no'));
          if (intra.propostas_ferias_pessoal[i]) {
            intra.propostas_ferias_pessoal[i].status = 'Indeferida pelo Comando (' + new Date().toLocaleDateString('pt-BR') + ')';
            Bridge.salvarIntranet(intra);
            renderTudo();
            toast('Proposta indeferida pelo Comando.');
          }
        });
      });
    }

    // Comando — Ciência de Providências Urgentes do Subcomando (Art. 11, IX)
    const tbCmdUrg = document.getElementById('tbodyCmdCienciaUrgencias');
    if (tbCmdUrg) {
      const listaUrg = intra.urgencias_subcomando || [];
      tbCmdUrg.innerHTML = listaUrg.length ? listaUrg.map((u, idx) => {
        const ciente = /Ciente/i.test(u.cienciaComando || '');
        return `<tr>
          <td class="no-justify"><strong>${esc(u.tipo)}</strong></td>
          <td><strong>${esc(u.titulo)}</strong><br/><small style="color:#64748b;">${esc(u.medida)}</small></td>
          <td class="no-justify">${esc(u.data)}</td>
          <td class="no-justify"><span class="badge ${ciente ? 'b-verde' : 'b-amarelo'}">${esc(u.cienciaComando || 'Pendente de Ciência')}</span></td>
          <td class="no-justify">${ciente ? '—' : `<button class="btn btn-sm btn-azul" data-cmd-urg-ok="${idx}">Registrar Ciência</button>`}</td>
        </tr>`;
      }).join('') : '<tr><td colspan="5">Nenhuma providência urgente registrada pelo Subcomando.</td></tr>';
      tbCmdUrg.querySelectorAll('[data-cmd-urg-ok]').forEach((b) => {
        b.addEventListener('click', () => {
          const i = Number(b.getAttribute('data-cmd-urg-ok'));
          if (intra.urgencias_subcomando[i]) {
            intra.urgencias_subcomando[i].cienciaComando = 'Ciente em ' + new Date().toLocaleDateString('pt-BR');
            Bridge.salvarIntranet(intra);
            renderTudo();
            toast('Ciência registrada pelo Comandante.');
          }
        });
      });
    }

    // Comando — Despachos de Processos e Propostas (Art. 10, II, IV e V)
    const tbCmdDsp = document.getElementById('tbodyComandoDespachos');
    if (tbCmdDsp) {
      const listaDsp = intra.despachos_comando || [];
      tbCmdDsp.innerHTML = listaDsp.length ? listaDsp.map((d, idx) => `
        <tr>
          <td class="no-justify"><strong>${esc(d.protocolo)}</strong></td>
          <td class="no-justify">${esc(d.categoria)}</td>
          <td><strong>${esc(d.assunto)}</strong><br/><small style="color:#64748b;">${esc(d.despacho)}</small></td>
          <td class="no-justify"><span class="badge b-azul">${esc(d.decisao)}</span></td>
          <td class="no-justify">${esc(d.data)}</td>
          <td class="no-justify"><button class="btn btn-sm btn-outline" data-pdf-dsp="${idx}">PDF</button></td>
        </tr>
      `).join('') : '<tr><td colspan="6">Nenhum despacho registrado.</td></tr>';
      tbCmdDsp.querySelectorAll('[data-pdf-dsp]').forEach((b) => {
        b.addEventListener('click', () => {
          const d = intra.despachos_comando[Number(b.getAttribute('data-pdf-dsp'))];
          if (d) gerarDocumentoPdf(`Despacho — ${d.protocolo}`, 'Gabinete do Comando (Art. 10, II, IV e V)', `
            <table>
              <tr><th>Protocolo</th><td>${esc(d.protocolo)}</td></tr>
              <tr><th>Matéria</th><td>${esc(d.categoria)}</td></tr>
              <tr><th>Assunto</th><td>${esc(d.assunto)}</td></tr>
              <tr><th>Decisão</th><td><strong>${esc(d.decisao)}</strong></td></tr>
              <tr><th>Data / Responsável</th><td>${esc(d.data)} — ${esc(d.responsavel)}</td></tr>
            </table>
            <div class="box">${esc(d.despacho).replace(/\n/g, '<br/>')}</div>
          `, `Despacho-Comando-${d.id}.pdf`);
        });
      });
    }

    // Comando — Reuniões Periódicas (Art. 10, XII)
    const tbCmdReu = document.getElementById('tbodyComandoReunioes');
    if (tbCmdReu) {
      const listaReu = intra.reunioes_comando || [];
      tbCmdReu.innerHTML = listaReu.length ? listaReu.map((r) => `
        <tr>
          <td class="no-justify"><strong>${esc(r.data)}</strong></td>
          <td class="no-justify">${esc(r.orgao)}</td>
          <td><strong>${esc(r.pauta)}</strong><br/><small style="color:#64748b;">${esc(r.encaminhamentos)}</small></td>
        </tr>
      `).join('') : '<tr><td colspan="3">Nenhuma reunião registrada.</td></tr>';
    }

    // Subcomando — Providências Urgentes / Substituição (Art. 11, III e IX)
    const tbSubUrg = document.getElementById('tbodySubUrgencias');
    if (tbSubUrg) {
      const listaUrg = intra.urgencias_subcomando || [];
      tbSubUrg.innerHTML = listaUrg.length ? listaUrg.map((u) => {
        const ciente = /Ciente/i.test(u.cienciaComando || '');
        return `<tr>
          <td class="no-justify"><strong>${esc(u.tipo)}</strong></td>
          <td><strong>${esc(u.titulo)}</strong><br/><small style="color:#64748b;">${esc(u.medida)}</small></td>
          <td class="no-justify">${esc(u.data)}</td>
          <td class="no-justify"><span class="badge ${ciente ? 'b-verde' : 'b-amarelo'}">${esc(u.cienciaComando || 'Pendente de Ciência')}</span></td>
        </tr>`;
      }).join('') : '<tr><td colspan="4">Nenhuma providência urgente registrada.</td></tr>';
    }

    // Subcomando
    const tbSubOc = document.getElementById('tbodySubOcorrencias');
    if (tbSubOc) {
      tbSubOc.innerHTML = (intra.ocorrencias_subcomando || []).map((o) => `
        <tr><td class="no-justify"><strong>${esc(o.tipo)}</strong></td><td><strong>${esc(o.titulo)}</strong><br/><small>${esc(o.detalhes)}</small></td><td class="no-justify">${esc(o.setor)}</td><td class="no-justify">${esc(o.data)}</td><td class="no-justify"><span class="badge b-amarelo">${esc(o.status)}</span></td></tr>
      `).join('');
    }
    const tbSubFer = document.getElementById('tbodySubFerias');
    if (tbSubFer) {
      tbSubFer.innerHTML = (intra.propostas_ferias_pessoal || []).map((f) => `
        <tr><td class="no-justify"><strong>${esc(f.servidor)}</strong></td><td class="no-justify">${esc(f.tipo)}</td><td class="no-justify">${esc(f.periodo)}</td><td>${esc(f.justificativa)}</td><td class="no-justify"><span class="badge b-azul">${esc(f.status)}</span></td></tr>
      `).join('');
    }

    // RH Efetivo
    const tbRh = document.getElementById('tbodyRhEfetivo');
    if (tbRh) {
      tbRh.innerHTML = (intra.efetivo_rh || []).map((e, idx) => {
        const tox = statusToxicologico(e.ultimoToxicologico);
        return `
          <tr>
            <td class="no-justify"><strong>${esc(e.matricula)}</strong></td>
            <td><strong>${esc(e.nome)}</strong><br/><small>${esc(e.cargo)} &bull; ${esc(e.classe)}</small></td>
            <td class="no-justify">${esc(e.estagioProbatorio)}<br/><small>${esc(e.equipe)}</small></td>
            <td class="no-justify">${esc(e.telefoneEmergencia)}<br/><small>${esc(e.endereco)}</small></td>
            <td class="no-justify"><span class="badge ${tox.cls}">${esc(tox.txt)}</span></td>
            <td class="no-justify"><button class="btn btn-sm btn-outline" data-pdf-rh="${idx}">Prontuário PDF</button></td>
          </tr>
        `;
      }).join('');
      tbRh.querySelectorAll('[data-pdf-rh]').forEach((b) => {
        b.addEventListener('click', () => {
          const e = intra.efetivo_rh[Number(b.getAttribute('data-pdf-rh'))];
          if (!e) return;
          const tox = statusToxicologico(e.ultimoToxicologico);
          gerarDocumentoPdf(`Prontuário Individual — ${e.nome}`, 'Inspetoria de Pessoal e Logística (Art. 12, III)', `
            <table>
              <tr><th>Matrícula</th><td>${esc(e.matricula)}</td></tr>
              <tr><th>Nome Completo</th><td>${esc(e.nome)}</td></tr>
              <tr><th>Cargo / Classe</th><td>${esc(e.cargo)} — ${esc(e.classe)}</td></tr>
              <tr><th>Estágio Probatório</th><td>${esc(e.estagioProbatorio)}</td></tr>
              <tr><th>Equipe / Lotação</th><td>${esc(e.equipe)}</td></tr>
              <tr><th>Chamada de Emergência</th><td>${esc(e.telefoneEmergencia)} — ${esc(e.endereco)}</td></tr>
              <tr><th>Exame Toxicológico (Art. 25, VI)</th><td>${esc(tox.txt)}</td></tr>
            </table>
          `, `Prontuario-${e.matricula}.pdf`);
        });
      });
    }

    // RH Juízo
    const tbJui = document.getElementById('tbodyRhJuizo');
    if (tbJui) {
      tbJui.innerHTML = (intra.apresentacoes_juizo || []).map((j) => `
        <tr><td class="no-justify"><strong>${esc(j.agente)}</strong></td><td>${esc(j.orgao)}</td><td class="no-justify">${esc(j.data)}</td><td class="no-justify">${esc(j.processo)}</td><td class="no-justify"><span class="badge b-verde">${esc(j.status)}</span></td></tr>
      `).join('') || '<tr><td colspan="5" style="text-align:center; color:#64748b;">Nenhuma requisição judicial registrada.</td></tr>';
    }

    // RH Avaliações Art. 22
    const tbAv = document.getElementById('tbodyRhAvaliacoes');
    if (tbAv) {
      tbAv.innerHTML = (intra.avaliacoes_desempenho || []).map((a, idx) => `
        <tr>
          <td class="no-justify"><strong>${esc(a.agente)}</strong></td>
          <td class="no-justify">${esc(a.semestre)}</td>
          <td class="no-justify"><strong>${esc(a.media)} / 10,0</strong></td>
          <td class="no-justify"><span class="badge ${Number(a.media) >= 7 ? 'b-verde' : 'b-amarelo'}">${Number(a.media) >= 7 ? 'Apto / Satisfatório' : 'Acompanhar'}</span></td>
          <td class="no-justify"><button class="btn btn-sm btn-outline" data-pdf-av="${idx}">Ficha PDF</button></td>
        </tr>
      `).join('') || '<tr><td colspan="5" style="text-align:center; color:#64748b;">Nenhuma avaliação semestral registrada.</td></tr>';
      tbAv.querySelectorAll('[data-pdf-av]').forEach((b) => {
        b.addEventListener('click', () => {
          const a = intra.avaliacoes_desempenho[Number(b.getAttribute('data-pdf-av'))];
          if (!a) return;
          const rows = Object.keys(a.notas || {}).map((k) => `<tr><th>${esc(k)}</th><td>${esc(a.notas[k])} / 10</td></tr>`).join('');
          gerarDocumentoPdf(`Ficha de Avaliação de Desempenho — ${a.agente}`, 'Comissão de Avaliação de Desempenho (Art. 22 — Sigiloso)', `
            <table><tr><th>Semestre</th><td>${esc(a.semestre)}</td></tr><tr><th>Comissão</th><td>${esc(a.comissao)}</td></tr><tr><th>Média Final</th><td><strong>${esc(a.media)} / 10,0</strong></td></tr></table>
            <table>${rows}</table>
          `, `Avaliacao-Desempenho-${a.id}.pdf`);
        });
      });
    }

    // Logística & Licitações
    const tbLog = document.getElementById('tbodyLogMaterial');
    if (tbLog) {
      tbLog.innerHTML = (intra.armamento_logistica || []).map((m) => `
        <tr>
          <td class="no-justify"><strong>${esc(m.categoria)}</strong></td>
          <td>${esc(m.descricao)}</td>
          <td class="no-justify">${esc(m.patrimonio)}</td>
          <td class="no-justify">${esc(m.responsavel)}</td>
          <td class="no-justify"><span class="badge ${String(m.porteStatus).includes('Suspenso') ? 'b-vermelho' : 'b-verde'}">${esc(m.porteStatus)}</span></td>
          <td class="no-justify"><span class="badge b-azul">${esc(m.situacao)}</span></td>
        </tr>
      `).join('');
    }
    const tbLogP = document.getElementById('tbodyLogPortal');
    if (tbLogP) {
      const lics = (cms.licitacoes || []).map((x) => ({ tipo: 'Licitação / PCA', tit: x.categoria, desc: x.descricao, st: x.status }));
      const cnts = (cms.contratos || []).map((x) => ({ tipo: 'Contrato', tit: x.categoria, desc: x.descricao, st: x.status }));
      tbLogP.innerHTML = lics.concat(cnts).map((i) => `
        <tr><td class="no-justify"><span class="badge b-azul">${esc(i.tipo)}</span></td><td class="no-justify"><strong>${esc(i.tit)}</strong></td><td>${esc(i.desc)}</td><td class="no-justify">${esc(i.st)}</td></tr>
      `).join('');
    }

    // Operações
    const tbOso = document.getElementById('tbodyOpOso');
    if (tbOso) {
      tbOso.innerHTML = (intra.ordens_operacoes || []).map((o, idx) => `
        <tr>
          <td class="no-justify"><strong>${esc(o.numero)}</strong></td>
          <td><strong>${esc(o.titulo)}</strong><br/><small>${esc(o.orientacoes)}</small></td>
          <td class="no-justify">${esc(o.equipes)}</td>
          <td class="no-justify">${esc(o.data)}</td>
          <td class="no-justify"><button class="btn btn-sm btn-outline" data-pdf-oso="${idx}">OSO PDF</button></td>
        </tr>
      `).join('');
      tbOso.querySelectorAll('[data-pdf-oso]').forEach((b) => {
        b.addEventListener('click', () => {
          const o = intra.ordens_operacoes[Number(b.getAttribute('data-pdf-oso'))];
          if (o) gerarDocumentoPdf(`${o.numero} — ${o.titulo}`, 'Inspetoria de Operações (Art. 12, IV, e)', `
            <table><tr><th>Equipes / Postos</th><td>${esc(o.equipes)}</td></tr><tr><th>Data</th><td>${esc(o.data)}</td></tr><tr><th>Status</th><td>${esc(o.status)}</td></tr></table>
            <div class="box">${esc(o.orientacoes).replace(/\n/g, '<br/>')}</div>
          `, `OSO-${o.id}.pdf`);
        });
      });
    }

    // Capacitação
    const tbCap = document.getElementById('tbodyCapCursos');
    if (tbCap) {
      tbCap.innerHTML = (intra.cursos_capacitacao || []).map((c) => `
        <tr><td class="no-justify"><strong>${esc(c.nome)}</strong></td><td class="no-justify">${esc(c.tipo)}</td><td class="no-justify">${esc(c.cargaHoraria)}</td><td class="no-justify">${esc(c.instrutor)}</td><td class="no-justify">${esc(c.periodo)}</td><td class="no-justify"><span class="badge b-verde">${esc(c.status)}</span></td></tr>
      `).join('');
    }

    // Corregedoria
    const tbCor = document.getElementById('tbodyCorregProcs');
    if (tbCor) {
      tbCor.innerHTML = corLista.map((c, idx) => `
        <tr>
          <td class="no-justify"><strong>${esc(c.id)}</strong></td>
          <td class="no-justify">${esc(c.tipo)}</td>
          <td class="no-justify">${esc(c.origem || 'Ofício')}</td>
          <td><strong>${esc(c.assunto)}</strong><br/><small>${esc(c.sintese)}</small></td>
          <td class="no-justify"><span class="badge ${c.status === 'Concluído' ? 'b-verde' : 'b-amarelo'}">${esc(c.status)}</span></td>
          <td class="no-justify"><button class="btn btn-sm btn-verde" data-cor-conc="${idx}">Concluir</button></td>
        </tr>
      `).join('') || '<tr><td colspan="6" style="text-align:center; color:#64748b;">Nenhum procedimento instaurado na Corregedoria.</td></tr>';
      tbCor.querySelectorAll('[data-cor-conc]').forEach((b) => {
        b.addEventListener('click', () => {
          const item = intra.corregedoria_procedimentos[Number(b.getAttribute('data-cor-conc'))];
          if (item) { item.status = 'Concluído'; Bridge.salvarIntranet(intra); renderTudo(); toast('Procedimento marcado como concluído.'); }
        });
      });
    }
    const tbDisp = document.getElementById('tbodyCorregDisparos');
    if (tbDisp) {
      tbDisp.innerHTML = (intra.corregedoria_disparos || []).map((d) => `
        <tr><td class="no-justify">${esc(d.dataRegistro)}</td><td class="no-justify"><strong>${esc(d.agente)}</strong></td><td class="no-justify">${esc(d.local)}</td><td class="no-justify"><span class="badge ${String(d.vitimas).includes('Com') ? 'b-vermelho' : 'b-amarelo'}">${esc(d.vitimas)}</span></td><td>${esc(d.relato)}</td></tr>
      `).join('') || '<tr><td colspan="5" style="text-align:center; color:#64748b;">Nenhum relatório de disparo registrado.</td></tr>';
    }

    // Ouvidoria (sincronizada em tempo real com Portal Público!)
    const tbOuv = document.getElementById('tbodyOuvidoriaFila');
    if (tbOuv) {
      tbOuv.innerHTML = ouvLista.map((r) => {
        const tr = Array.isArray(r.tramitacao) && r.tramitacao.length ? r.tramitacao : Bridge.criarTramitacaoInicial(r);
        const ativa = tr.find((t) => t.status === 'em_andamento') || tr[tr.length - 1];
        return `
          <tr>
            <td class="no-justify"><strong>${esc(r.protocolo)}</strong><br/><small>${esc(r.dataHora)}</small></td>
            <td><span class="badge b-azul">${esc(r.tipo)}</span><br/><strong>${esc(r.assunto)}</strong></td>
            <td class="no-justify">${esc(r.nome)}<br/><small>${esc(r.contato)}</small></td>
            <td class="no-justify"><span class="badge ${r.status === 'Concluído' ? 'b-verde' : 'b-amarelo'}">${esc(r.status)}</span><br/><small>${esc(ativa ? ativa.setor : 'Ouvidoria')}</small></td>
            <td class="no-justify"><button class="btn btn-sm btn-azul" data-tram-proto="${esc(r.protocolo)}">Movimentar Linha do Tempo</button></td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="5" style="text-align:center; color:#64748b;">Nenhuma manifestação registrada no Portal Público ou Ouvidoria Interna ainda.</td></tr>';

      tbOuv.querySelectorAll('[data-tram-proto]').forEach((b) => {
        b.addEventListener('click', () => abrirPainelTramitacaoOuv(b.getAttribute('data-tram-proto')));
      });
    }

    // ASCOM Notícias e Redes
    const redes = cms.redes_sociais || {};
    if (document.getElementById('redeInsta')) {
      document.getElementById('redeInsta').value = redes.Instagram || '';
      document.getElementById('redeFace').value = redes.Facebook || '';
      document.getElementById('redeYt').value = redes.YouTube || '';
      document.getElementById('redeWpp').value = redes.WhatsApp || '';
    }
    const tbNot = document.getElementById('tbodyAscomNoticias');
    if (tbNot) {
      tbNot.innerHTML = (cms.noticias || []).map((n, idx) => `
        <tr>
          <td class="no-justify">${esc(n.dataPublicacao)}</td>
          <td class="no-justify"><span class="badge b-azul">${esc(n.categoria)}</span></td>
          <td><strong>${esc(n.titulo)}</strong></td>
          <td class="no-justify"><button class="btn btn-sm btn-vermelho" data-del-not="${idx}">Excluir</button></td>
        </tr>
      `).join('');
      tbNot.querySelectorAll('[data-del-not]').forEach((b) => {
        b.addEventListener('click', () => {
          cms.noticias.splice(Number(b.getAttribute('data-del-not')), 1);
          Bridge.salvarCMS(cms);
          renderTudo();
          toast('Notícia removida do Portal Público.');
        });
      });
    }

    // Área do Agente
    const agBox = document.getElementById('agenteNormasCursosBox');
    if (agBox) {
      const dirs = (intra.diretrizes_comando || []).map((d) => `<li><strong>${esc(d.numero)}</strong> — ${esc(d.titulo)} (${esc(d.data)})</li>`).join('');
      const curs = (intra.cursos_capacitacao || []).map((c) => `<li><strong>${esc(c.nome)}</strong> — ${esc(c.periodo)} (${esc(c.cargaHoraria)}) [${esc(c.status)}]</li>`).join('');
      agBox.innerHTML = `<h4 style="color:#0d3b75; margin-bottom:6px;">Normas e POPs Vigentes</h4><ul style="padding-left:18px; margin-bottom:14px; font-size:13px;">${dirs}</ul>
                         <h4 style="color:#0d3b75; margin-bottom:6px;">Cursos e Instruções Programadas</h4><ul style="padding-left:18px; font-size:13px;">${curs}</ul>`;
    }

    // Admin Usuários
    const tbUsr = document.getElementById('tbodyAdminUsuarios');
    if (tbUsr) {
      tbUsr.innerHTML = users.map((u, idx) => {
        const ehMestre = u.login === 'administrador';
        const setLabels = u.isAdmin ? 'Todos (Admin Geral)' : (u.setores || []).map((s) => (Bridge.SETORES_LC102[s] ? Bridge.SETORES_LC102[s].nome : s)).join(', ');
        return `
          <tr>
            <td class="no-justify"><strong>${esc(u.login)}</strong><br/><small>Mat.: ${esc(u.matricula || '-')}</small></td>
            <td class="no-justify"><strong>${esc(u.nome)}</strong><br/><small>${esc(u.cargo || '')}</small></td>
            <td><small>${esc(setLabels)}</small></td>
            <td class="no-justify"><span class="badge b-amarelo">${esc(u.escalaPerfil || 'AGENTE')}</span></td>
            <td class="no-justify"><span class="badge b-azul">${esc(String(u.ccoPerfil || 'visualizador').toUpperCase())}</span></td>
            <td class="no-justify"><span class="badge ${u.ativo === false ? 'b-vermelho' : 'b-verde'}">${u.ativo === false ? 'Bloqueado' : 'Ativo'}</span></td>
            <td class="no-justify">
              ${ehMestre ? '<small style="color:#64748b;">Conta Mestre</small>' : `
                <button class="btn btn-sm btn-outline" data-tog-usr="${idx}">${u.ativo === false ? 'Ativar' : 'Bloquear'}</button>
                <button class="btn btn-sm btn-vermelho" data-del-usr="${idx}">Excluir</button>
              `}
            </td>
          </tr>
        `;
      }).join('');
      tbUsr.querySelectorAll('[data-tog-usr]').forEach((b) => {
        b.addEventListener('click', () => {
          const u = users[Number(b.getAttribute('data-tog-usr'))];
          if (u) { u.ativo = (u.ativo === false); Bridge.salvarUsuarios(users); renderTudo(); toast('Status da conta atualizado.'); }
        });
      });
      tbUsr.querySelectorAll('[data-del-usr]').forEach((b) => {
        b.addEventListener('click', () => {
          users.splice(Number(b.getAttribute('data-del-usr')), 1);
          Bridge.salvarUsuarios(users);
          renderTudo();
          toast('Conta removida da Intranet.');
        });
      });
    }
  }

  // ==========================================================================
  // 5. EVENTOS DE FORMULÁRIOS POR SETOR
  // ==========================================================================
  function montarCheckboxesSetoresAdmin() {
    const grid = document.getElementById('adminSetoresCheckGrid');
    if (!grid) return;
    grid.innerHTML = Object.values(Bridge.SETORES_LC102).map((s) => `
      <label class="check-item">
        <input type="checkbox" name="usrSetorChk" value="${esc(s.codigo)}" ${s.codigo === 'agente' ? 'checked' : ''} />
        <span><strong>${esc(s.nome)}</strong></span>
      </label>
    `).join('');
  }

  function montarInputsAvaliacaoArt22() {
    const box = document.getElementById('criteriosAvaliacaoInputs');
    if (!box) return;
    box.innerHTML = CRITERIOS_ART22.map((c) => `
      <div class="fg">
        <label for="${c.id}">${esc(c.label)} (0–10)</label>
        <input type="number" id="${c.id}" min="0" max="10" step="0.5" value="9" required />
      </div>
    `).join('');
  }

  // Comando
  document.getElementById('formComandoDiretriz').addEventListener('submit', (e) => {
    e.preventDefault();
    const num = document.getElementById('cmdNumero').value.trim();
    const tipo = document.getElementById('cmdTipo').value;
    const tit = document.getElementById('cmdTitulo').value.trim();
    const cont = document.getElementById('cmdConteudo').value.trim();
    const pub = document.getElementById('cmdPublicarPortal').checked;
    intra.diretrizes_comando.unshift({
      id: 'DIR-' + Date.now(), numero: num, tipo: tipo, titulo: tit,
      responsavel: sessao.nome, data: new Date().toLocaleDateString('pt-BR'), status: 'Vigente', conteudo: cont
    });
    Bridge.salvarIntranet(intra);
    if (pub) {
      cms.atos_normativos.unshift({
        id: 'AN-' + Date.now(), norma: num, ementa: tit + ' — ' + cont,
        esfera: 'Municipal', situacao: 'Vigente', setorResponsavel: 'Gabinete do Comando'
      });
      Bridge.salvarCMS(cms);
    }
    e.target.reset();
    renderTudo();
    toast(pub ? 'Diretriz registrada e publicada no Portal Público.' : 'Diretriz registrada na Intranet.');
  });

  // Subcomando
  document.getElementById('formSubOcorrencia').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.ocorrencias_subcomando.unshift({
      id: 'SUB-' + Date.now(),
      tipo: document.getElementById('subOcTipo').value,
      setor: document.getElementById('subOcSetor').value.trim(),
      titulo: document.getElementById('subOcTitulo').value.trim(),
      detalhes: document.getElementById('subOcDetalhes').value.trim(),
      data: new Date().toLocaleDateString('pt-BR'),
      status: 'Em Acompanhamento'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Ocorrência de destaque registrada.');
  });

  document.getElementById('formSubFerias').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.propostas_ferias_pessoal.unshift({
      id: 'FER-' + Date.now(),
      servidor: document.getElementById('subFerServidor').value.trim(),
      tipo: document.getElementById('subFerTipo').value,
      periodo: document.getElementById('subFerPeriodo').value.trim(),
      justificativa: document.getElementById('subFerJust').value.trim(),
      status: 'Encaminhada ao Comando'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Proposta registrada para apreciação do Comando.');
  });

  const formCmdDsp = document.getElementById('formComandoDespacho');
  if (formCmdDsp) {
    formCmdDsp.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!Array.isArray(intra.despachos_comando)) intra.despachos_comando = [];
      intra.despachos_comando.unshift({
        id: 'DSP-' + Date.now(),
        protocolo: document.getElementById('cmdDspProt').value.trim(),
        categoria: document.getElementById('cmdDspCat').value,
        assunto: document.getElementById('cmdDspAssunto').value.trim(),
        decisao: document.getElementById('cmdDspDecisao').value,
        despacho: document.getElementById('cmdDspTexto').value.trim(),
        data: new Date().toLocaleDateString('pt-BR'),
        responsavel: sessao.nome
      });
      Bridge.salvarIntranet(intra);
      e.target.reset();
      renderTudo();
      toast('Despacho do Comando registrado.');
    });
  }

  const formCmdReu = document.getElementById('formComandoReuniao');
  if (formCmdReu) {
    formCmdReu.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!Array.isArray(intra.reunioes_comando)) intra.reunioes_comando = [];
      const dtRaw = document.getElementById('cmdReuData').value;
      const dtFmt = dtRaw ? dtRaw.split('-').reverse().join('/') : new Date().toLocaleDateString('pt-BR');
      intra.reunioes_comando.unshift({
        id: 'REU-' + Date.now(),
        data: dtFmt,
        orgao: document.getElementById('cmdReuOrgao').value.trim(),
        pauta: document.getElementById('cmdReuPauta').value.trim(),
        encaminhamentos: document.getElementById('cmdReuEnc').value.trim(),
        responsavel: sessao.nome
      });
      Bridge.salvarIntranet(intra);
      e.target.reset();
      renderTudo();
      toast('Reunião periódica registrada.');
    });
  }

  const formSubUrg = document.getElementById('formSubUrgencia');
  if (formSubUrg) {
    formSubUrg.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!Array.isArray(intra.urgencias_subcomando)) intra.urgencias_subcomando = [];
      intra.urgencias_subcomando.unshift({
        id: 'URG-' + Date.now(),
        tipo: document.getElementById('subUrgTipo').value,
        titulo: document.getElementById('subUrgTitulo').value.trim(),
        medida: document.getElementById('subUrgMedida').value.trim(),
        data: new Date().toLocaleDateString('pt-BR'),
        cienciaComando: 'Pendente de Ciência'
      });
      Bridge.salvarIntranet(intra);
      e.target.reset();
      renderTudo();
      toast('Providência registrada e encaminhada para ciência do Comandante.');
    });
  }

  // RH
  document.getElementById('formRhEfetivo').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.efetivo_rh.unshift({
      id: 'EF-' + Date.now(),
      matricula: document.getElementById('rhMat').value.trim(),
      nome: document.getElementById('rhNome').value.trim(),
      cargo: document.getElementById('rhCargo').value.trim(),
      classe: document.getElementById('rhClasse').value.trim(),
      estagioProbatorio: document.getElementById('rhEstagio').value,
      equipe: document.getElementById('rhEquipe').value.trim(),
      telefoneEmergencia: document.getElementById('rhTel').value.trim(),
      endereco: document.getElementById('rhEnd').value.trim(),
      ultimoToxicologico: document.getElementById('rhTox').value,
      situacao: 'Ativo'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Prontuário salvo no controle de efetivo.');
  });

  document.getElementById('formRhJuizo').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.apresentacoes_juizo.unshift({
      id: 'JUI-' + Date.now(),
      agente: document.getElementById('juiAgente').value.trim(),
      orgao: document.getElementById('juiOrgao').value.trim(),
      data: document.getElementById('juiData').value.trim(),
      processo: document.getElementById('juiProc').value.trim() || '-',
      status: 'Agendada / Cientificado'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Apresentação em juízo registrada.');
  });

  document.getElementById('formRhAvaliacao').addEventListener('submit', (e) => {
    e.preventDefault();
    const notas = {};
    let soma = 0;
    CRITERIOS_ART22.forEach((c) => {
      const v = Number(document.getElementById(c.id).value || 0);
      notas[c.label] = v;
      soma += v;
    });
    const media = (soma / CRITERIOS_ART22.length).toFixed(2);
    intra.avaliacoes_desempenho.unshift({
      id: 'AV-' + Date.now(),
      agente: document.getElementById('avAgente').value.trim(),
      semestre: document.getElementById('avSemestre').value,
      comissao: document.getElementById('avComissao').value.trim(),
      notas: notas,
      media: media
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Avaliação de Desempenho registrada — Média: ' + media);
  });

  // Logística & Licitações
  document.getElementById('formLogMaterial').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.armamento_logistica.unshift({
      id: 'LOG-' + Date.now(),
      categoria: document.getElementById('logCat').value,
      descricao: document.getElementById('logDesc').value.trim(),
      patrimonio: document.getElementById('logPat').value.trim(),
      responsavel: document.getElementById('logResp').value.trim(),
      porteStatus: document.getElementById('logPorte').value,
      situacao: document.getElementById('logSit').value
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Item cadastrado no inventário logístico.');
  });

  document.getElementById('formLogLicitacao').addEventListener('submit', (e) => {
    e.preventDefault();
    const st = document.getElementById('licStatus').value;
    cms.licitacoes.unshift({
      id: 'LIC-' + Date.now(),
      categoria: document.getElementById('licCat').value.trim(),
      descricao: document.getElementById('licDesc').value.trim(),
      status: st,
      badge: st.includes('Homologada') ? 'badge-verde' : 'badge-amarelo',
      setorResponsavel: 'Inspetoria de Pessoal e Logística'
    });
    Bridge.salvarCMS(cms);
    e.target.reset();
    renderTudo();
    toast('Licitação/PCA publicada na aba Licitações do Portal Público.');
  });

  document.getElementById('formLogContrato').addEventListener('submit', (e) => {
    e.preventDefault();
    cms.contratos.unshift({
      id: 'CNT-' + Date.now(),
      categoria: document.getElementById('cntCat').value.trim(),
      descricao: document.getElementById('cntDesc').value.trim(),
      integracao: 'Intranet GCM -> Portal da Transparência',
      status: document.getElementById('cntStatus').value.trim()
    });
    Bridge.salvarCMS(cms);
    e.target.reset();
    renderTudo();
    toast('Contrato publicado no Portal Público.');
  });

  // Operações
  document.getElementById('formOpOso').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.ordens_operacoes.unshift({
      id: 'OSO-' + Date.now(),
      numero: document.getElementById('osoNum').value.trim(),
      equipes: document.getElementById('osoEq').value.trim(),
      titulo: document.getElementById('osoTit').value.trim(),
      orientacoes: document.getElementById('osoOri').value.trim(),
      data: new Date().toLocaleDateString('pt-BR'),
      status: 'Em Execução'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Ordem de Serviço Operacional emitida.');
  });

  document.getElementById('formOpEstat').addEventListener('submit', (e) => {
    e.preventDefault();
    const per = document.getElementById('estPer').value.trim();
    const rEsc = Number(document.getElementById('estEsc').value || 0);
    const rPat = Number(document.getElementById('estPat').value || 0);
    const r153 = Number(document.getElementById('est153').value || 0);
    const rEvt = Number(document.getElementById('estEvt').value || 0);
    const obs = document.getElementById('estObs').value.trim();
    intra.estatisticas_operacionais.unshift({ id: 'EST-' + Date.now(), periodo: per, rondasEscolares: rEsc, rondasPatrimoniais: rPat, ocorrencias153: r153, apoioEventos: rEvt, observacoes: obs });
    Bridge.salvarIntranet(intra);
    if (document.getElementById('estPubPortal').checked) {
      cms.relatorios_gestao.unshift({
        id: 'REL-' + Date.now(),
        titulo: 'Estatística Operacional — ' + per,
        periodo: per,
        resumo: `Rondas Escolares: ${rEsc} | Rondas Patrimoniais: ${rPat} | Ocorrências 153: ${r153} | Apoio a Eventos: ${rEvt}. ${obs}`,
        status: 'Publicado'
      });
      Bridge.salvarCMS(cms);
    }
    e.target.reset();
    renderTudo();
    toast('Estatística operacional registrada.');
  });

  // Capacitação
  document.getElementById('formCapCurso').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.cursos_capacitacao.unshift({
      id: 'CUR-' + Date.now(),
      nome: document.getElementById('capNome').value.trim(),
      tipo: document.getElementById('capTipo').value,
      cargaHoraria: document.getElementById('capCh').value.trim(),
      instrutor: document.getElementById('capInst').value.trim(),
      periodo: document.getElementById('capPer').value.trim(),
      status: 'Programado'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Curso cadastrado no calendário de capacitação.');
  });

  document.getElementById('formCapInstrutor').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.instrutores.unshift({
      id: 'INST-' + Date.now(),
      nome: document.getElementById('instNome').value.trim(),
      especialidade: document.getElementById('instEsp').value.trim(),
      contato: document.getElementById('instCont').value.trim(),
      situacao: 'Credenciado'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Instrutor registrado com sucesso.');
  });

  // Corregedoria
  document.getElementById('formCorregProc').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.corregedoria_procedimentos.unshift({
      id: 'COR-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000)),
      tipo: document.getElementById('corTipo').value,
      origem: document.getElementById('corOrigem').value.trim() || 'Ofício',
      assunto: document.getElementById('corAssunto').value.trim(),
      sintese: document.getElementById('corSintese').value.trim(),
      data: new Date().toLocaleDateString('pt-BR'),
      status: 'Em Apuração'
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Procedimento instaurado na Corregedoria.');
  });

  document.getElementById('formCorregDisparo').addEventListener('submit', (e) => {
    e.preventDefault();
    intra.corregedoria_disparos.unshift({
      id: 'DISP-' + Date.now(),
      agente: document.getElementById('dispAgente').value.trim(),
      local: document.getElementById('dispLocal').value.trim(),
      vitimas: document.getElementById('dispVitimas').value,
      arma: document.getElementById('dispArma').value.trim(),
      relato: document.getElementById('dispRelato').value.trim(),
      dataRegistro: new Date().toLocaleString('pt-BR')
    });
    Bridge.salvarIntranet(intra);
    e.target.reset();
    renderTudo();
    toast('Relatório circunstanciado de disparo registrado (Art. 15, XII).');
  });

  // Ouvidoria (Tramitação real na Linha do Tempo + Encaminhamento para Corregedoria)
  function abrirPainelTramitacaoOuv(proto) {
    const reg = (cms.ouvidoria_manifestacoes || []).find((x) => x.protocolo === proto);
    if (!reg) return;
    document.getElementById('ouvTramProto').value = reg.protocolo;
    document.getElementById('ouvTramTitulo').textContent = `Tramitar Protocolo ${reg.protocolo} (${reg.tipo} — ${reg.assunto})`;
    document.getElementById('ouvTramRelato').innerHTML = `<strong>Relato:</strong> ${esc(reg.descricao)}<br/><small><strong>Bairro:</strong> ${esc(reg.bairro || '-')} &bull; <strong>Anexos:</strong> ${(reg.anexos || []).length}</small>`;
    document.getElementById('panelOuvTramitar').style.display = 'block';
    document.getElementById('panelOuvTramitar').scrollIntoView({ behavior: 'smooth' });
  }

  document.getElementById('btnFecharOuvTram').addEventListener('click', () => {
    document.getElementById('panelOuvTramitar').style.display = 'none';
  });

  document.getElementById('formOuvMovimentar').addEventListener('submit', (e) => {
    e.preventDefault();
    const proto = document.getElementById('ouvTramProto').value;
    const etapaAlvo = Number(document.getElementById('ouvTramEtapa').value);
    const setor = document.getElementById('ouvTramSetor').value;
    const despacho = document.getElementById('ouvTramDespacho').value.trim();

    const reg = (cms.ouvidoria_manifestacoes || []).find((x) => x.protocolo === proto);
    if (!reg) return;
    if (!Array.isArray(reg.tramitacao) || !reg.tramitacao.length) {
      reg.tramitacao = Bridge.criarTramitacaoInicial(reg);
    }
    const agora = new Date().toLocaleString('pt-BR');
    reg.tramitacao.forEach((step) => {
      if (step.etapa < etapaAlvo) {
        step.status = 'concluida';
        if (step.dataHora.startsWith('Aguardando')) step.dataHora = agora;
      } else if (step.etapa === etapaAlvo) {
        step.status = etapaAlvo === 5 ? 'concluida' : 'em_andamento';
        step.setor = setor;
        step.dataHora = agora;
        step.descricao = despacho;
      } else {
        step.status = 'pendente';
      }
    });
    reg.status = etapaAlvo === 5 ? 'Concluído' : (etapaAlvo === 4 ? 'Em Averiguação' : 'Em Tramitação');
    Bridge.salvarCMS(cms);
    document.getElementById('panelOuvTramitar').style.display = 'none';
    document.getElementById('formOuvMovimentar').reset();
    renderTudo();
    toast('Linha do Tempo atualizada no Portal Público para o protocolo ' + proto + '.');
  });

  document.getElementById('btnEnviarCorregedoria').addEventListener('click', () => {
    const proto = document.getElementById('ouvTramProto').value;
    const reg = (cms.ouvidoria_manifestacoes || []).find((x) => x.protocolo === proto);
    if (!reg) return;
    intra.corregedoria_procedimentos.unshift({
      id: 'COR-' + new Date().getFullYear() + '-' + String(Math.floor(1000 + Math.random() * 9000)),
      tipo: 'Apuração de Denúncia (Art. 15, XIII)',
      origem: 'Ouvidoria — ' + reg.protocolo,
      assunto: reg.tipo + ' — ' + reg.assunto,
      sintese: reg.descricao,
      data: new Date().toLocaleDateString('pt-BR'),
      status: 'Recebido da Ouvidoria'
    });
    Bridge.salvarIntranet(intra);
    document.getElementById('ouvTramEtapa').value = '3';
    document.getElementById('ouvTramSetor').value = 'Corregedoria GCM';
    document.getElementById('ouvTramDespacho').value = 'Manifestação encaminhada à Corregedoria da Guarda Municipal para apuração, nos termos do art. 16, IV, e art. 15, XIII, da LC nº 102/2017.';
    toast('Encaminhado à fila da Corregedoria! Clique em "Atualizar Linha do Tempo" para salvar o despacho.');
    renderTudo();
  });

  document.getElementById('btnOuvRelatorioPdf').addEventListener('click', () => {
    const lista = cms.ouvidoria_manifestacoes || [];
    const linhas = lista.map((r) => `<tr><td>${esc(r.protocolo)}</td><td>${esc(r.tipo)}</td><td>${esc(r.assunto)}</td><td>${esc(r.dataHora)}</td><td>${esc(r.status)}</td></tr>`).join('') || '<tr><td colspan="5">Nenhuma manifestação registrada no período.</td></tr>';
    gerarDocumentoPdf('Relatório Anual de Atividades da Ouvidoria GCM', 'Ouvidoria GCM — Art. 16, VII, LC nº 102/2017', `
      <p>Total de manifestações registradas: <strong>${lista.length}</strong></p>
      <table><thead><tr><th>Protocolo</th><th>Tipo</th><th>Assunto</th><th>Data</th><th>Situação</th></tr></thead><tbody>${linhas}</tbody></table>
    `, 'Relatorio-Anual-Ouvidoria-GCM.pdf');
  });

  // ASCOM Notícias + Redes Sociais
  document.getElementById('formAscomNoticia').addEventListener('submit', (e) => {
    e.preventDefault();
    const fileInp = document.getElementById('notFotoUpload');
    const publicarComImg = (imgSrc) => {
      const paragrafos = document.getElementById('notTexto').value.split(/\n+/).map((x) => x.trim()).filter(Boolean);
      Bridge.publicarNoticia({
        categoria: document.getElementById('notCat').value,
        titulo: document.getElementById('notTit').value.trim(),
        subtitulo: document.getElementById('notSub').value.trim(),
        imagem: imgSrc,
        autor: sessao.nome + ' — ASCOM GCM',
        conteudo: paragrafos
      });
      e.target.reset();
      renderTudo();
      toast('Notícia publicada no Carrossel e na aba Notícias do Portal Público!');
    };
    if (fileInp.files && fileInp.files[0]) {
      const rd = new FileReader();
      rd.onload = () => publicarComImg(rd.result);
      rd.readAsDataURL(fileInp.files[0]);
    } else {
      publicarComImg(document.getElementById('notCapaPadrao').value);
    }
  });

  document.getElementById('formAscomRedes').addEventListener('submit', (e) => {
    e.preventDefault();
    cms.redes_sociais = {
      Instagram: document.getElementById('redeInsta').value.trim(),
      Facebook: document.getElementById('redeFace').value.trim(),
      YouTube: document.getElementById('redeYt').value.trim(),
      WhatsApp: document.getElementById('redeWpp').value.trim()
    };
    Bridge.salvarCMS(cms);
    toast('Links das Redes Sociais atualizados no rodapé do Portal Público.');
  });

  // Área do Agente: Ouvidoria Interna + Troca de Senha
  document.getElementById('formAgenteOuvInterna').addEventListener('submit', (e) => {
    e.preventDefault();
    const anon = document.getElementById('agOuvAnon').checked;
    const proto = 'GCM-INT-' + new Date().getFullYear() + '-' + String(Math.floor(100000 + Math.random() * 900000));
    const reg = {
      protocolo: proto,
      tipo: document.getElementById('agOuvTipo').value,
      anonimo: anon,
      nome: anon ? 'Servidor (Sigilo Art. 16, III)' : sessao.nome,
      contato: anon ? 'Sigiloso' : ('Mat. ' + (sessao.matricula || sessao.login)),
      assunto: 'Ouvidoria Interna do Servidor (LC 102/2017)',
      bairro: 'Corporação GCM',
      descricao: document.getElementById('agOuvDesc').value.trim(),
      anexos: [],
      dataHora: new Date().toLocaleString('pt-BR'),
      status: 'Em Triagem'
    };
    reg.tramitacao = Bridge.criarTramitacaoInicial(reg);
    cms.ouvidoria_manifestacoes.unshift(reg);
    Bridge.salvarCMS(cms);
    e.target.reset();
    renderTudo();
    toast('Manifestação enviada à Ouvidoria sob o protocolo ' + proto);
  });

  document.getElementById('formAgenteSenha').addEventListener('submit', (e) => {
    e.preventDefault();
    const atual = document.getElementById('senAtual').value;
    const nova = document.getElementById('senNova').value;
    const u = users.find((x) => x.login === sessao.login);
    if (!u || u.senha !== atual) { toast('Senha atual incorreta.'); return; }
    u.senha = nova;
    Bridge.salvarUsuarios(users);
    e.target.reset();
    toast('Senha atualizada com sucesso.');
  });

  // Admin: Cadastrar Usuário + Backup JSON
  document.getElementById('formAdminUsuario').addEventListener('submit', (e) => {
    e.preventDefault();
    const login = document.getElementById('usrLogin').value.trim().toLowerCase().replace(/\s+/g, '');
    if (users.some((u) => u.login === login)) { toast('Este login já existe.'); return; }
    const isAdmin = document.getElementById('usrIsAdmin').value === '1';
    const setores = isAdmin
      ? Object.keys(Bridge.SETORES_LC102)
      : Array.from(document.querySelectorAll('input[name="usrSetorChk"]:checked')).map((c) => c.value);
    if (!setores.length) setores.push('agente');

    users.push({
      id: 'USR-' + Date.now(),
      login: login,
      senha: document.getElementById('usrSenha').value,
      nome: document.getElementById('usrNome').value.trim(),
      matricula: document.getElementById('usrMat').value.trim(),
      cargo: document.getElementById('usrCargo').value.trim(),
      equipe: document.getElementById('usrEquipe').value.trim(),
      ativo: true,
      isAdmin: isAdmin,
      setores: setores,
      escalaPerfil: document.getElementById('usrEscalaPerfil').value,
      ccoPerfil: document.getElementById('usrCcoPerfil').value,
      criadoEm: new Date().toLocaleDateString('pt-BR')
    });
    Bridge.salvarUsuarios(users);
    e.target.reset();
    montarCheckboxesSetoresAdmin();
    renderTudo();
    toast('Conta cadastrada! O servidor já pode acessar a Intranet, Escala e CCO.');
  });

  document.getElementById('btnExportarBackup').addEventListener('click', () => {
    const pacote = { exportadoEm: new Date().toISOString(), cms, intra, users };
    const blob = new Blob([JSON.stringify(pacote, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'backup-sistema-gcm-valparaiso.json';
    a.click();
    toast('Backup JSON exportado.');
  });

  document.getElementById('btnImportarBackup').addEventListener('click', () => {
    document.getElementById('inpImportarBackup').click();
  });
  document.getElementById('inpImportarBackup').addEventListener('change', (ev) => {
    const f = ev.target.files && ev.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const obj = JSON.parse(rd.result);
        if (obj.cms) Bridge.salvarCMS(obj.cms);
        if (obj.intra) Bridge.salvarIntranet(obj.intra);
        if (Array.isArray(obj.users)) Bridge.salvarUsuarios(obj.users);
        renderTudo();
        toast('Backup restaurado com sucesso!');
      } catch (_) { toast('Arquivo de backup inválido.'); }
    };
    rd.readAsText(f);
    ev.target.value = '';
  });

  // Inicialização
  const sAtiva = Bridge.lerSessaoIntranet();
  if (sAtiva && sAtiva.login) {
    abrirIntranetLogada(sAtiva);
  } else {
    mostrarLoginGate();
  }
})();
