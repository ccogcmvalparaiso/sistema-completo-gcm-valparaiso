/* ==========================================================================
   INTRANET INSTITUCIONAL — GCM VALPARAÍSO DE GOIÁS (v3.0)
   Padrão Corporativo | Modo Claro (Azul Institucional) & Modo Noturno (Preto)
   Sem emojis | Rich Text completo | PDF + Hash SHA-256 | Sistema de Extras
   ========================================================================== */

(function () {
  'use strict';

  const KEYS = {
    DATA: 'gcm_intranet_v2_data',
    NOTICIAS: 'gcm_portal_noticias',
    OUVIDORIA: 'gcm_ouvidoria_manifestacoes',
    HASHES: 'gcm_hash_registry',
    THEME: 'gcm_theme_mode_v3'
  };

  const MODULE_META = {
    dashboard: { title: 'Painel Executivo', sub: 'Acesso integrado à Escala, CCO, Portal Público, indicadores e validação de documentos' },
    comando: { title: 'Gabinete de Comando', sub: 'Portarias, Despachos, Ofícios, Agenda Oficial e Relatórios Gerenciais' },
    subcomando: { title: 'Gabinete de Subcomando', sub: 'Diretrizes Operacionais, Supervisão de Plantões e Memorandos Internos' },
    rh: { title: 'RH e Efetivo de Carreira', sub: 'Efetivo com Foto, Sistema de Extras, Atestados Médicos, Toxicológico em PDF e Histórico' },
    armamento: { title: 'Armamento, Munição e Porte', sub: 'Cautela por Plantão (Abertura e Fechamento), Estoque, Baixas Auditáveis e Porte de Arma' },
    patrimonio: { title: 'Gestão de Patrimônio', sub: 'Bens Tombados, Movimentação de Carga, Termos de Responsabilidade e Manutenção' },
    inspetoria: { title: 'Inspetoria de Operações', sub: 'Ordens de Serviço (OS), Relatórios de Plantão e Planejamento Operacional' },
    capacitacao: { title: 'Capacitação e Ensino', sub: 'Cursos, Ementas, Turmas, Frequência e Emissão de Certificados Autenticados' },
    ouvidoria: { title: 'Ouvidoria', sub: 'Manifestações recebidas do Portal Público, triagem, resposta e encaminhamento à Corregedoria' },
    corregedoria: { title: 'Corregedoria', sub: 'Averiguações Preliminares, Sindicâncias, PADs, Oitivas, Prazos e Decisões' },
    comunicacao: { title: 'Comunicação & Portal Público', sub: 'Publicação direta de notícias com foto e formatação completa para o Portal Público' }
  };

  let state = {
    module: 'dashboard',
    subtabs: {},
    drawers: {},
    editingOfficerId: null,
    editingNewsId: null,
    selectedShift: 'Alfa',
    shiftQuota: 16
  };

  // =========================================================================
  // UTILITÁRIOS
  // =========================================================================
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  function uid(prefix = 'ID') {
    return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayISO() {
    const d = new Date();
    const tz = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return tz.toISOString().slice(0, 10);
  }

  function nowBR() {
    return new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' });
  }

  function fmtDate(iso) {
    if (!iso) return '-';
    const parts = String(iso).slice(0, 10).split('-');
    if (parts.length !== 3) return iso;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function daysUntil(iso) {
    if (!iso) return null;
    const target = new Date(iso + 'T23:59:59');
    const now = new Date();
    return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  }

  function addDaysISO(iso, days) {
    if (!iso) return '';
    const d = new Date(iso + 'T12:00:00');
    d.setDate(d.getDate() + Number(days || 0));
    return d.toISOString().slice(0, 10);
  }

  function currentMonthPrefix() {
    return todayISO().slice(0, 7);
  }

  function toast(msg, type = 'info') {
    const stack = $('#toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function resizeImageFile(file, maxW = 720, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxW) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  }

  // =========================================================================
  // ARMAZENAMENTO E ESTRUTURA DE DADOS
  // =========================================================================
  function defaultData() {
    const today = todayISO();
    return {
      comando: {
        portarias: [
          {
            id: 'PORT-001',
            numero: 'PORTARIA Nº 001/2026-CGCM',
            titulo: 'Institui o Fluxo Digital de Cautela de Armamento e Autenticação por Hash',
            data: today,
            status: 'Vigente',
            conteudo: '<p><strong>O COMANDANTE DA GUARDA CIVIL MUNICIPAL DE VALPARAÍSO DE GOIÁS</strong>, no uso de suas atribuições legais, resolve:</p><p><strong>Art. 1º</strong> Fica instituído o controle informatizado de abertura e fechamento de cautela de armamento, munições e equipamentos por plantão, vinculado à matrícula funcional.</p><p><strong>Art. 2º</strong> Todo documento emitido em PDF pela Intranet conterá código de autenticação <em>Hash SHA-256</em> verificável.</p>'
          }
        ],
        despachos: [
          {
            id: 'DESP-001',
            numero: 'OFÍCIO Nº 012/2026-CGCM',
            tipo: 'Ofício',
            destinatario: 'Secretaria Municipal de Segurança',
            assunto: 'Solicitação de reposição de munição de treinamento',
            data: today,
            status: 'Enviado',
            conteudo: '<p>Encaminhamos para ciência e providências o levantamento de munições previstas para instrução continuada do efetivo.</p>'
          }
        ],
        agenda: [
          { id: 'AG-01', data: today, hora: '09:00', titulo: 'Reunião de Alinhamento Operacional com Inspetoria', local: 'Sede GCM - Sala de Comando', status: 'Confirmada' }
        ]
      },
      subcomando: {
        diretrizes: [
          {
            id: 'DIR-001',
            numero: 'DIRETRIZ OP Nº 004/2026-SUBGCM',
            titulo: 'Padronização de Passagem de Serviço e Conferência de Munições',
            data: today,
            prioridade: 'Alta',
            conteudo: '<p>Os chefes de plantão deverão assegurar que todos os <strong>16 servidores</strong> da equipe realizem abertura de cautela no início do turno e devolução conferida ao término, apresentando nota circunstanciada em caso de qualquer consumo ou ocorrência.</p>'
          }
        ],
        memorandos: [
          {
            id: 'MEM-001',
            numero: 'MEMO Nº 008/2026-SUBGCM',
            destino: 'Inspetoria de Operações',
            assunto: 'Escala de reforço preventivo em áreas escolares',
            data: today,
            status: 'Em Andamento',
            conteudo: '<p>Solicita-se o mapeamento das unidades escolares prioritárias para cobertura nos horários de entrada e saída.</p>'
          }
        ]
      },
      rh: {
        efetivo: [
          { id: 'SRV-01', matricula: 'GCM-0050', nome: 'Anderson Pereira Costa', guerra: 'PEREIRA', graduacao: 'GCM 3ª Classe', plantao: 'Alfa', telefone: '(61) 99999-0050', email: 'pereira@gcmvalparaiso.go.gov.br', admissao: '2026-12-09', status: 'Ativo', foto: '' },
          { id: 'SRV-02', matricula: 'GCM-0038', nome: 'Juliana Iza de Oliveira Nunes', guerra: 'NUNES', graduacao: 'GCM 3ª Classe', plantao: 'Alfa', telefone: '(61) 99999-0038', email: 'nunes@gcmvalparaiso.go.gov.br', admissao: '2026-12-09', status: 'Ativo', foto: '' },
          { id: 'SRV-03', matricula: 'GCM-0049', nome: 'Anderson Silva', guerra: 'SILVA', graduacao: 'GCM 3ª Classe', plantao: 'Alfa', telefone: '(61) 99999-0049', email: 'silva@gcmvalparaiso.go.gov.br', admissao: '2026-12-09', status: 'Ativo', foto: '' },
          { id: 'SRV-04', matricula: 'GCM-0012', nome: 'Carlos Eduardo Mendes', guerra: 'MENDES', graduacao: 'Inspetor', plantao: 'Bravo', telefone: '(61) 99999-0012', email: 'mendes@gcmvalparaiso.go.gov.br', admissao: '2025-02-01', status: 'Ativo', foto: '' }
        ],
        extras: [
          {
            id: 'EXT-001',
            matricula: 'GCM-0050',
            data: today,
            turno: 'Diurno (07h às 19h)',
            horas: 12,
            tipo: 'Extra Voluntário (Serviço Extraordinário)',
            plantaoDestino: 'Alfa',
            local: 'Reforço Escolar / Praças Públicas',
            justificativa: 'Disponibilidade voluntária para cobertura operacional no turno diurno.',
            status: 'Solicitado',
            aprovador: '',
            criadoEm: nowBR()
          }
        ],
        limiteMensalExtraHoras: 60,
        atestados: [],
        toxicologicos: [
          {
            id: 'TOX-01',
            matricula: 'GCM-0050',
            laboratorio: 'Lab. Pardini Toxicologia',
            coleta: '2026-07-15',
            validade: '2028-07-15',
            arquivoNome: '',
            arquivoData: '',
            observacao: 'Anexar PDF digitalizado do laudo oficial.'
          }
        ],
        historico: []
      },
      armamento: {
        arsenal: [
          { id: 'ARM-01', tipo: 'Pistola', modelo: 'Taurus TS9 9mm', calibre: '9mm', serie: 'TS9-VAL-0001', tombo: 'PAT-ARM-001', status: 'Disponível' },
          { id: 'ARM-02', tipo: 'Pistola', modelo: 'Taurus TS9 9mm', calibre: '9mm', serie: 'TS9-VAL-0002', tombo: 'PAT-ARM-002', status: 'Disponível' },
          { id: 'ARM-03', tipo: 'Pistola', modelo: 'Taurus TS9 9mm', calibre: '9mm', serie: 'TS9-VAL-0003', tombo: 'PAT-ARM-003', status: 'Disponível' },
          { id: 'ARM-04', tipo: 'Pistola', modelo: 'Glock G17 Gen5', calibre: '9mm', serie: 'GLK-VAL-0004', tombo: 'PAT-ARM-004', status: 'Disponível' },
          { id: 'ARM-05', tipo: 'IMPO / DEC', modelo: 'Spark Z2.0 (DEC)', calibre: 'Cartucho DEC', serie: 'SPK-VAL-0101', tombo: 'PAT-DEC-001', status: 'Disponível' },
          { id: 'ARM-06', tipo: 'Colete Balístico', modelo: 'Nível III-A', calibre: 'N/A', serie: 'COL-VAL-0201', tombo: 'PAT-COL-001', status: 'Disponível' }
        ],
        municoes: [
          { id: 'MUN-9MM', calibre: '9mm Luger', estoqueAtual: 1200, acautelado: 0, baixado: 0 },
          { id: 'MUN-380', calibre: '.380 ACP', estoqueAtual: 450, acautelado: 0, baixado: 0 },
          { id: 'MUN-12', calibre: 'Calibre 12 (Elastomero)', estoqueAtual: 300, acautelado: 0, baixado: 0 },
          { id: 'MUN-DEC', calibre: 'Cartucho DEC (Spark)', estoqueAtual: 80, acautelado: 0, baixado: 0 }
        ],
        cautelas: [],
        baixas: [],
        portes: [
          { id: 'PRT-01', matricula: 'GCM-0050', numeroPorte: 'SINARM-GO-2026-0050', categoria: 'Porte Funcional Institucional', emissao: '2026-12-09', validade: '2028-12-09', status: 'Ativo' }
        ]
      },
      patrimonio: {
        bens: [
          { id: 'PAT-01', tombo: 'GCM-PAT-0001', descricao: 'Rádio Comunicador Digital Motorola DEP450', categoria: 'Comunicação', setor: 'CCO / Plantão Alfa', responsavelMatricula: 'GCM-0050', estado: 'Novo', valor: 2450.00, dataAquisicao: '2026-11-01', status: 'Ativo' },
          { id: 'PAT-02', tombo: 'GCM-PAT-0002', descricao: 'Notebook Dell Latitude 5440 - Estação CCO', categoria: 'Informática', setor: 'Gabinete de Comando', responsavelMatricula: 'GCM-0038', estado: 'Bom', valor: 5800.00, dataAquisicao: '2026-10-15', status: 'Ativo' }
        ],
        movimentacoes: [],
        manutencoes: []
      },
      inspetoria: {
        ordens: [
          {
            id: 'OS-001',
            numero: 'OS Nº 001/2026-INSP',
            titulo: 'Operação Patrulhamento Escolar e Praças Públicas',
            plantao: 'Alfa',
            efetivoPrevisto: 16,
            viaturas: 'VTR-01, VTR-02, VTR-03',
            inicio: today,
            fim: addDaysISO(today, 7),
            status: 'Em Execução',
            conteudo: '<p><strong>1. OBJETIVO:</strong> Intensificar o patrulhamento preventivo nas áreas escolares, postos de saúde e praças de Valparaíso de Goiás.</p><p><strong>2. PRESCRIÇÕES:</strong> Conferência obrigatória de armamento no início e fim do turno, com registro de pontos base no CCO.</p>'
          }
        ],
        relatorios: [],
        planejamentos: [
          { id: 'PLN-01', operacao: 'Ronda Preventiva Noturna - Céu Azul / Etapa A', responsavel: 'GCM-0012', periodo: 'Diário 19h-07h', pontosBase: 'Praça Central, UBS, Escolas Municipais', status: 'Ativo' }
        ]
      },
      capacitacao: {
        cursos: [
          {
            id: 'CUR-01',
            titulo: 'Habilitação em Dispositivos Elétricos Incapacitantes (DEC / IMPO)',
            instrutor: 'Subcomando - Instrução Técnica',
            cargaHoraria: 20,
            inicio: '2026-11-10',
            fim: '2026-11-14',
            status: 'Concluído',
            ementa: '<p>Uso diferenciado da força, legislação aplicável, manuseio seguro de DEC Spark, protocolos pós-disparo e atendimento pré-hospitalar básico.</p>'
          }
        ],
        matriculas: [
          { id: 'MAT-01', cursoId: 'CUR-01', matricula: 'GCM-0050', frequencia: 100, nota: 9.8, situacao: 'Aprovado' }
        ]
      },
      corregedoria: {
        procedimentos: [
          {
            id: 'COR-001',
            numero: 'AVP-001/2026-CORREG',
            tipo: 'Averiguação Preliminar',
            origem: 'Ofício Interno',
            protocoloOuvidoria: '',
            investigadoMatricula: 'GCM-0012',
            comissao: 'Comissão Permanente de Corregedoria',
            dataInstauracao: today,
            prazoDias: 30,
            fase: 'Instrução',
            status: 'Em Andamento',
            conteudo: '<p>Procedimento instaurado para apuração preliminar de fatos relatados em ocorrência de rotina, assegurado o contraditório e a ampla defesa.</p>'
          }
        ],
        oitivas: [],
        decisoes: []
      }
    };
  }

  function defaultNoticias() {
    return [
      {
        id: 'NOT-001',
        titulo: 'GCM Valparaíso implementa Intranet Integrada e Controle Digital de Armamento',
        resumo: 'Sistema institucional integra comunicação com o Portal Público, Ouvidoria e autenticação de documentos por código Hash.',
        categoria: 'Institucional',
        autor: 'Assessoria de Comunicação GCM',
        data: todayISO(),
        destaque: true,
        status: 'Publicado',
        foto: '../noticia-1.jpg',
        conteudo: '<p>A Guarda Civil Municipal de Valparaíso de Goiás colocou em operação a <strong>Intranet Institucional</strong>, conectada diretamente ao Portal Público.</p><p>Entre os avanços estão a publicação instantânea de notícias oficiais, o recebimento direto das manifestações da Ouvidoria e a emissão de documentos com <strong>código Hash SHA-256</strong> para conferência de autenticidade.</p>'
      }
    ];
  }

  function defaultOuvidoria() {
    return [
      {
        id: 'OUV-001',
        protocolo: 'OUV-2026-1001',
        origem: 'Portal Público',
        tipo: 'Solicitação de Patrulhamento',
        sigilo: false,
        cidadao: 'Morador do Jardim Céu Azul',
        contato: 'cidadao@exemplo.com',
        data: todayISO(),
        local: 'Jardim Céu Azul - Próximo à Escola Municipal',
        relato: 'Solicitamos reforço no patrulhamento preventivo da GCM nos horários de saída escolar (12h e 17h30).',
        status: 'Nova',
        resposta: '',
        encaminhadoCorregedoria: false
      }
    ];
  }

  function readJSON(key, fallbackFn) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e) {
      console.warn('Erro ao ler localStorage:', key, e);
    }
    const seed = fallbackFn();
    writeJSON(key, seed);
    return seed;
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      toast('Armazenamento cheio. Reduza o tamanho de anexos ou exporte os dados em JSON.', 'danger');
      return false;
    }
  }

  let db = readJSON(KEYS.DATA, defaultData);
  // Garante compatibilidade com bancos salvos na v2.0 (adiciona extras caso não exista)
  if (!db.rh.extras) db.rh.extras = [];
  if (!db.rh.limiteMensalExtraHoras) db.rh.limiteMensalExtraHoras = 60;

  let noticias = readJSON(KEYS.NOTICIAS, defaultNoticias);
  let ouvidoria = readJSON(KEYS.OUVIDORIA, defaultOuvidoria);
  let hashRegistry = readJSON(KEYS.HASHES, () => []);

  function saveDB() {
    writeJSON(KEYS.DATA, db);
    updateSidebarBadges();
  }

  function saveNoticias() { writeJSON(KEYS.NOTICIAS, noticias); }
  function saveOuvidoria() { writeJSON(KEYS.OUVIDORIA, ouvidoria); updateSidebarBadges(); }
  function saveHashes() { writeJSON(KEYS.HASHES, hashRegistry); }

  function findOfficer(matricula) {
    return db.rh.efetivo.find((o) => o.matricula === matricula) || null;
  }

  function officerLabel(matricula) {
    const o = findOfficer(matricula);
    return o ? `${o.matricula} - ${o.guerra || o.nome}` : (matricula || 'Não vinculado');
  }

  function officerOptionsHTML(selected = '', includeEmpty = true) {
    let html = includeEmpty ? '<option value="">Selecione pela matrícula</option>' : '';
    db.rh.efetivo.forEach((o) => {
      const sel = o.matricula === selected ? 'selected' : '';
      html += `<option value="${esc(o.matricula)}" ${sel}>${esc(o.matricula)} - ${esc(o.nome)} (${esc(o.plantao)})</option>`;
    });
    return html;
  }

  function getOfficerToxStatus(matricula) {
    const list = db.rh.toxicologicos.filter((t) => t.matricula === matricula);
    if (!list.length) return { code: 'pendente', label: 'Sem Toxicológico', badge: 'badge-danger' };
    const latest = list.slice().sort((a, b) => (b.validade || '').localeCompare(a.validade || ''))[0];
    const diff = daysUntil(latest.validade);
    if (!latest.arquivoData) return { code: 'sem_pdf', label: 'Sem PDF Anexado', badge: 'badge-warning', record: latest };
    if (diff !== null && diff < 0) return { code: 'vencido', label: `Vencido há ${Math.abs(diff)}d`, badge: 'badge-danger', record: latest };
    if (diff !== null && diff <= 30) return { code: 'vencendo', label: `Vence em ${diff}d`, badge: 'badge-warning', record: latest };
    return { code: 'valido', label: 'Regular (PDF OK)', badge: 'badge-success', record: latest };
  }

  function getOfficerExtraHoursInMonth(matricula, ym = currentMonthPrefix()) {
    return db.rh.extras
      .filter((x) => x.matricula === matricula && String(x.data || '').startsWith(ym) && (x.status === 'Aprovado' || x.status === 'Realizado'))
      .reduce((acc, x) => acc + Number(x.horas || 0), 0);
  }

  // =========================================================================
  // TEMA (MODO CLARO AZUL INSTITUCIONAL PADRÃO | MODO NOTURNO PRETO FOSCO)
  // =========================================================================
  function applyTheme(mode) {
    const isDark = mode === 'dark';
    document.body.classList.toggle('theme-dark', isDark);
    document.body.classList.toggle('theme-light', !isDark);
    localStorage.setItem(KEYS.THEME, isDark ? 'dark' : 'light');
    const btn = $('#btn-theme-toggle');
    if (btn) {
      btn.textContent = isDark ? 'Modo Claro' : 'Modo Noturno';
    }
  }

  function toggleTheme() {
    const cur = localStorage.getItem(KEYS.THEME) || 'light';
    applyTheme(cur === 'dark' ? 'light' : 'dark');
  }

  // =========================================================================
  // MODAL GENÉRICO & DRAWERS
  // =========================================================================
  function openModal(title, bodyHTML, footerHTML = '', large = false) {
    $('#app-modal-title').textContent = title;
    $('#app-modal-body').innerHTML = bodyHTML;
    $('#app-modal-footer').innerHTML = footerHTML || '<button class="btn" onclick="window.__closeModal()">Fechar</button>';
    $('#app-modal-box').classList.toggle('modal-lg', !!large);
    $('#app-modal').classList.add('open');
  }

  function closeModal() {
    $('#app-modal').classList.remove('open');
  }
  window.__closeModal = closeModal;

  function bindDrawers(root) {
    $$('[data-toggle-drawer]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleDrawer;
        const el = document.getElementById(id);
        if (!el) return;
        const open = !el.classList.contains('open');
        el.classList.toggle('open', open);
        state.drawers[id] = open;
      });
    });
  }

  // =========================================================================
  // EDITOR DE TEXTO COMPLETO (SEM EMOJIS, PADRÃO WORD)
  // =========================================================================
  const SWATCH_TEXT = ['#111827', '#1b4d8f', '#991b1b', '#166534', '#92400e', '#4b5563', '#f3f4f6'];
  const SWATCH_BG = ['transparent', '#fef08a', '#dcfce7', '#dbeafe', '#fee2e2'];

  function richEditorHTML(id, placeholder = 'Digite e formate o texto completo aqui...', initialHTML = '') {
    const textSwatches = SWATCH_TEXT.map(
      (c) => `<button type="button" class="rte-swatch" style="background:${c};" title="Cor do texto ${c}" data-rte-cmd="foreColor" data-rte-val="${c}"></button>`
    ).join('');
    const bgSwatches = SWATCH_BG.map(
      (c) => `<button type="button" class="rte-swatch" style="background:${c === 'transparent' ? 'linear-gradient(135deg,#fff 45%,#b91c1c 45%,#b91c1c 55%,#fff 55%)' : c};" title="Cor de destaque" data-rte-cmd="hiliteColor" data-rte-val="${c}"></button>`
    ).join('');

    return `
      <div class="rte-wrapper" data-rte-root="${id}">
        <div class="rte-toolbar">
          <select class="rte-select" data-rte-select="fontName" title="Tipo de Fonte">
            <option value="Arial">Arial</option>
            <option value="Times New Roman">Times New Roman</option>
            <option value="Georgia">Georgia</option>
            <option value="Verdana">Verdana</option>
            <option value="Courier New">Courier New</option>
          </select>
          <select class="rte-select" data-rte-select="fontSize" title="Tamanho da Fonte">
            <option value="2">Pequeno</option>
            <option value="3" selected>Normal (12pt)</option>
            <option value="4">Médio (14pt)</option>
            <option value="5">Grande (18pt)</option>
            <option value="6">Título (24pt)</option>
          </select>
          <span class="rte-sep"></span>
          <button type="button" class="rte-btn" data-rte-cmd="bold" title="Negrito"><b>N</b></button>
          <button type="button" class="rte-btn" data-rte-cmd="italic" title="Itálico"><i>I</i></button>
          <button type="button" class="rte-btn" data-rte-cmd="underline" title="Sublinhado"><u>S</u></button>
          <button type="button" class="rte-btn" data-rte-cmd="strikeThrough" title="Tachado"><s>T</s></button>
          <span class="rte-sep"></span>
          <div class="rte-color-group" title="Cor do Texto">
            <label>Cor</label>
            ${textSwatches}
            <input type="color" class="rte-color-input" data-rte-color="foreColor" value="#1b4d8f" title="Selecionar outra cor de texto">
          </div>
          <div class="rte-color-group" title="Cor de Destaque">
            <label>Fundo</label>
            ${bgSwatches}
            <input type="color" class="rte-color-input" data-rte-color="hiliteColor" value="#fef08a" title="Selecionar outra cor de fundo">
          </div>
          <span class="rte-sep"></span>
          <button type="button" class="rte-btn" data-rte-cmd="justifyLeft" title="Alinhar à Esquerda">Esq.</button>
          <button type="button" class="rte-btn" data-rte-cmd="justifyCenter" title="Centralizar">Centro</button>
          <button type="button" class="rte-btn" data-rte-cmd="justifyRight" title="Alinhar à Direita">Dir.</button>
          <button type="button" class="rte-btn" data-rte-cmd="justifyFull" title="Justificar">Justif.</button>
          <span class="rte-sep"></span>
          <button type="button" class="rte-btn" data-rte-cmd="insertUnorderedList" title="Lista com Marcadores">Lista</button>
          <button type="button" class="rte-btn" data-rte-cmd="insertOrderedList" title="Lista Numerada">1. Lista</button>
          <button type="button" class="rte-btn" data-rte-cmd="insertHorizontalRule" title="Linha Divisória">Linha</button>
          <button type="button" class="rte-btn" data-rte-cmd="removeFormat" title="Limpar Formatação">Limpar</button>
        </div>
        <div class="rte-editor" id="${id}" contenteditable="true" data-placeholder="${esc(placeholder)}">${initialHTML}</div>
      </div>
    `;
  }

  function bindRichEditors(container = document) {
    $$('.rte-wrapper', container).forEach((wrap) => {
      if (wrap.dataset.bound === '1') return;
      wrap.dataset.bound = '1';
      const editor = $('.rte-editor', wrap);

      $$('[data-rte-cmd]', wrap).forEach((btn) => {
        btn.addEventListener('mousedown', (e) => e.preventDefault());
        btn.addEventListener('click', () => {
          editor.focus();
          document.execCommand(btn.dataset.rteCmd, false, btn.dataset.rteVal || null);
        });
      });

      $$('[data-rte-select]', wrap).forEach((sel) => {
        sel.addEventListener('change', () => {
          editor.focus();
          document.execCommand(sel.dataset.rteSelect, false, sel.value);
        });
      });

      $$('[data-rte-color]', wrap).forEach((inp) => {
        inp.addEventListener('input', () => {
          editor.focus();
          document.execCommand(inp.dataset.rteColor, false, inp.value);
        });
      });
    });
  }

  function getRichHTML(id) {
    const el = document.getElementById(id);
    return el ? el.innerHTML.trim() : '';
  }

  // =========================================================================
  // MOTOR SHA-256 + GERADOR DE PDF PADRÃO INSTITUCIONAL (SEM EMOJIS)
  // =========================================================================
  function fallbackSha256(ascii) {
    function rightRotate(value, amount) {
      return (value >>> amount) | (value << (32 - amount));
    }
    const maxWord = Math.pow(2, 32);
    let result = '';
    const words = [];
    const asciiBitLength = ascii.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while ((ascii.length % 64) - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] = i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  async function computeSHA256(text) {
    const utf8 = unescape(encodeURIComponent(text));
    if (window.crypto && window.crypto.subtle) {
      try {
        const buf = new TextEncoder().encode(text);
        const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(hashBuf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch (e) {
        return fallbackSha256(utf8);
      }
    }
    return fallbackSha256(utf8);
  }

  async function generatePDFWithHash({ modulo, tipo, titulo, numero = '', responsavel = 'Intranet GCM Valparaíso', bodyHTML, existingRecord = null }) {
    let record = existingRecord;
    if (!record) {
      const emitidoEm = nowBR();
      const isoStamp = new Date().toISOString();
      const payload = `${modulo}|${tipo}|${numero}|${titulo}|${responsavel}|${isoStamp}|${bodyHTML.slice(0, 500)}`;
      const sha256 = await computeSHA256(payload);
      const year = new Date().getFullYear();
      const code = `GCM-VAL-${year}-${sha256.slice(0, 12).toUpperCase()}`;

      record = {
        code,
        sha256: sha256.toUpperCase(),
        modulo,
        tipo,
        numero: numero || code,
        titulo,
        responsavel,
        emitidoEm,
        isoStamp,
        bodyHTML
      };
      hashRegistry.unshift(record);
      saveHashes();
    }

    const stage = $('#pdf-print-stage');
    stage.innerHTML = `
      <div style="border: 1.5px solid #0f172a; padding: 18px 22px; min-height: 255mm; display: flex; flex-direction: column; justify-content: space-between; color: #000; background: #fff;">
        <div>
          <div style="display:flex; align-items:center; justify-content:space-between; border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 16px;">
            <div style="display:flex; align-items:center; gap: 12px;">
              <img src="../logo.png" alt="Brasão" style="width:52px; height:52px; object-fit:contain;" onerror="this.style.display='none';">
              <div>
                <div style="font-size:9.5pt; font-weight:700; letter-spacing:0.5px;">PREFEITURA MUNICIPAL DE VALPARAÍSO DE GOIÁS</div>
                <div style="font-size:11.5pt; font-weight:800;">GUARDA CIVIL MUNICIPAL - GCM VALPARAÍSO</div>
                <div style="font-size:9pt; color:#334155;">${esc(record.modulo)} | ${esc(record.tipo)}</div>
              </div>
            </div>
            <div style="text-align:right; font-size:9pt;">
              <div><strong>DOC:</strong> ${esc(record.numero)}</div>
              <div><strong>EMISSÃO:</strong> ${esc(record.emitidoEm)}</div>
              <div style="margin-top:3px; font-family:Consolas,monospace; font-weight:700; font-size:9pt; border:1px solid #0f172a; padding:2px 6px;">${esc(record.code)}</div>
            </div>
          </div>

          <h1 style="font-size:13pt; font-weight:800; text-align:center; text-transform:uppercase; margin: 10px 0 16px; border-bottom:1px solid #cbd5e1; padding-bottom:8px;">
            ${esc(record.titulo)}
          </h1>

          <div style="font-size:11pt; line-height:1.55; color:#000; text-align:justify;">
            ${record.bodyHTML}
          </div>
        </div>

        <div style="margin-top: 26px;">
          <div style="display:flex; justify-content:space-around; margin: 28px 0 22px; text-align:center; font-size:10pt;">
            <div style="width:42%; border-top:1px solid #000; padding-top:5px;">
              <strong>${esc(record.responsavel)}</strong><br>Responsável pela Emissão
            </div>
            <div style="width:42%; border-top:1px solid #000; padding-top:5px;">
              <strong>Conferência / Ciência</strong><br>Matrícula / Assinatura
            </div>
          </div>

          <div style="border: 1px solid #0f172a; background: #f8fafc; padding: 9px 12px; font-size: 8.5pt; line-height: 1.4;">
            <div style="font-weight:800; text-transform:uppercase; margin-bottom:3px;">
              AUTENTICAÇÃO DIGITAL INSTITUCIONAL - VERIFICÁVEL NA INTRANET E PORTAL GCM
            </div>
            <div><strong>Código de Consulta:</strong> <span style="font-family:Consolas,monospace; font-weight:700;">${esc(record.code)}</span> | <strong>Emitido em:</strong> ${esc(record.emitidoEm)}</div>
            <div style="word-break:break-all;"><strong>Hash SHA-256:</strong> <span style="font-family:Consolas,monospace;">${esc(record.sha256)}</span></div>
          </div>
        </div>
      </div>
    `;

    toast(`PDF autenticado. Código Hash: ${record.code}`, 'success');
    setTimeout(() => window.print(), 180);
    return record;
  }

  function openHashVerifierModal(prefill = '') {
    const body = `
      <div class="form-group">
        <label>Informe o Código de Consulta (ex: GCM-VAL-2026-...) ou o Hash SHA-256</label>
        <div style="display:flex; gap:8px;">
          <input type="text" class="form-control" id="modal-hash-input" value="${esc(prefill)}" placeholder="Cole o código Hash do documento PDF">
          <button class="btn btn-primary" id="modal-hash-search-btn">Validar</button>
        </div>
      </div>
      <div id="modal-hash-result" style="margin-top:10px;"></div>
      <hr style="border:none; border-top:1px solid var(--border-color); margin:16px 0;">
      <div style="font-size:12px; font-weight:700; color:var(--text-secondary); margin-bottom:8px;">Últimos PDFs Autenticados (${hashRegistry.length})</div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Código Hash</th><th>Módulo / Tipo</th><th>Título</th><th>Emissão</th><th>Ação</th></tr></thead>
          <tbody>
            ${
              hashRegistry.length
                ? hashRegistry.slice(0, 15).map((h) => `
                  <tr>
                    <td><span class="hash-code">${esc(h.code)}</span></td>
                    <td>${esc(h.modulo)}<br><small style="color:var(--text-muted);">${esc(h.tipo)}</small></td>
                    <td>${esc(h.titulo)}</td>
                    <td>${esc(h.emitidoEm)}</td>
                    <td><button class="btn btn-xs btn-primary" onclick="window.__reprintHash('${esc(h.code)}')">PDF</button></td>
                  </tr>
                `).join('')
                : '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhum PDF gerado ainda nesta sessão.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    `;
    openModal('Consulta de Autenticidade - Código Hash SHA-256', body, '<button class="btn" onclick="window.__closeModal()">Fechar</button>', true);

    const runCheck = () => {
      const q = ($('#modal-hash-input').value || '').trim().toUpperCase();
      const box = $('#modal-hash-result');
      if (!q) { box.innerHTML = ''; return; }
      const found = hashRegistry.find((h) => h.code.toUpperCase() === q || h.sha256.toUpperCase() === q || h.sha256.toUpperCase().startsWith(q));
      if (found) {
        box.innerHTML = `
          <div class="notice-bar success">
            <div style="width:100%;">
              <strong>DOCUMENTO AUTÊNTICO CONFIRMADO</strong><br>
              Código: <span class="hash-code">${esc(found.code)}</span> | Emitido em: ${esc(found.emitidoEm)}<br>
              Módulo: ${esc(found.modulo)} - ${esc(found.tipo)}<br>
              Título: ${esc(found.titulo)}<br>
              Responsável: ${esc(found.responsavel)}<br>
              <div style="margin-top:4px; font-size:11px; word-break:break-all; color:var(--text-secondary);">SHA-256: ${esc(found.sha256)}</div>
              <div style="margin-top:8px;">
                <button class="btn btn-xs btn-primary" onclick="window.__reprintHash('${esc(found.code)}')">Reimprimir PDF Original</button>
              </div>
            </div>
          </div>
        `;
      } else {
        box.innerHTML = `
          <div class="notice-bar danger">
            <div><strong>CÓDIGO NÃO LOCALIZADO:</strong> Nenhum documento registrado com o código <code>${esc(q)}</code>.</div>
          </div>
        `;
      }
    };

    $('#modal-hash-search-btn').addEventListener('click', runCheck);
    $('#modal-hash-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') runCheck(); });
    if (prefill) runCheck();
  }

  window.__reprintHash = (code) => {
    const rec = hashRegistry.find((h) => h.code === code);
    if (!rec) return toast('Registro Hash não encontrado.', 'danger');
    generatePDFWithHash({ existingRecord: rec });
  };

  // =========================================================================
  // HELPER DE SUB-ABAS
  // =========================================================================
  function getActiveSubtab(mod, defaultTab) {
    return state.subtabs[mod] || defaultTab;
  }

  function bindFolderTabs(mod, root) {
    const activeTab = getActiveSubtab(mod, $$('.folder-tab', root)[0]?.dataset.subtab);
    $$('.folder-tab', root).forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.subtab === activeTab);
      btn.addEventListener('click', () => {
        state.subtabs[mod] = btn.dataset.subtab;
        $$('.folder-tab', root).forEach((b) => b.classList.toggle('active', b === btn));
        $$('.subtab-pane', root).forEach((p) => p.classList.toggle('active', p.dataset.pane === btn.dataset.subtab));
      });
    });
    $$('.subtab-pane', root).forEach((p) => {
      p.classList.toggle('active', p.dataset.pane === activeTab);
    });
  }

  // =========================================================================
  // 1. PAINEL EXECUTIVO (COM ESCALA, CCO E PORTAL INTEGRADOS NO PAINEL)
  // =========================================================================
  function renderDashboard(root) {
    const openCautelas = db.armamento.cautelas.filter((c) => c.status === 'Aberta');
    const novasOuvidoria = ouvidoria.filter((o) => o.status === 'Nova');
    const procsAtivos = db.corregedoria.procedimentos.filter((p) => p.status === 'Em Andamento');
    const toxAlertas = db.rh.efetivo.filter((o) => getOfficerToxStatus(o.matricula).code !== 'valido');
    const extrasPendentes = db.rh.extras.filter((x) => x.status === 'Solicitado');
    const totalMunicaoDisp = db.armamento.municoes.reduce((acc, m) => acc + Number(m.estoqueAtual || 0), 0);
    const armasDisp = db.armamento.arsenal.filter((a) => a.status === 'Disponível').length;

    root.innerHTML = `
      <!-- Acesso Direto aos Sistemas Integrados -->
      <div class="card" style="padding:14px 16px;">
        <div class="card-header" style="margin-bottom:12px;">
          <div class="card-title">Sistemas Operacionais Integrados</div>
          <span class="badge badge-info">Acesso Direto</span>
        </div>
        <div class="systems-grid" style="margin-bottom:0;">
          <a class="system-tile" href="../escala/index.html" target="_blank" rel="noopener">
            <div class="system-tile-icon">
              <svg class="icon-svg lg" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
            <div class="system-tile-body">
              <h3>Sistema de Escala e Ponto</h3>
              <p>Plantões 24x72, cartão-programa, trocas e frequência</p>
            </div>
            <span class="system-tile-arrow">Abrir &rarr;</span>
          </a>

          <a class="system-tile" href="../cco/index.html" target="_blank" rel="noopener">
            <div class="system-tile-icon">
              <svg class="icon-svg lg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>
            </div>
            <div class="system-tile-body">
              <h3>CCO Viaturas e Despacho</h3>
              <p>Monitoramento de frota, geolocalização e ocorrências</p>
            </div>
            <span class="system-tile-arrow">Abrir &rarr;</span>
          </a>

          <a class="system-tile" href="../index.html" target="_blank" rel="noopener">
            <div class="system-tile-icon">
              <svg class="icon-svg lg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            </div>
            <div class="system-tile-body">
              <h3>Portal Público GCM</h3>
              <p>Notícias oficiais, ouvidoria cidadã e transparência</p>
            </div>
            <span class="system-tile-arrow">Abrir &rarr;</span>
          </a>
        </div>
      </div>

      <!-- Indicadores Principais -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Efetivo Cadastrado (RH)</span>
          <span class="kpi-value">${db.rh.efetivo.length}</span>
          <span class="kpi-sub">${toxAlertas.length} pendência(s) de toxicológico PDF</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Plantão Extra (RH)</span>
          <span class="kpi-value">${extrasPendentes.length}</span>
          <span class="kpi-sub">Solicitação(ões) aguardando aprovação</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Arsenal e Munições</span>
          <span class="kpi-value">${armasDisp} / ${totalMunicaoDisp}</span>
          <span class="kpi-sub">${openCautelas.length} cautela(s) aberta(s) em plantão</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Ouvidoria / Corregedoria</span>
          <span class="kpi-value">${novasOuvidoria.length} / ${procsAtivos.length}</span>
          <span class="kpi-sub">Novas manifestações / Processos ativos</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">PDFs Autenticados (Hash)</span>
          <span class="kpi-value">${hashRegistry.length}</span>
          <span class="kpi-sub">${noticias.filter((n) => n.status === 'Publicado').length} notícia(s) no Portal Público</span>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Pendências e Atalhos Administrativos</div>
          </div>
          ${
            extrasPendentes.length
              ? `<div class="notice-bar warn"><div><strong>Plantão Extra:</strong> ${extrasPendentes.length} solicitação(ões) de hora extra aguardando análise.</div><button class="btn btn-xs btn-primary" onclick="window.__goModule('rh','extras')">Analisar Extras</button></div>`
              : ''
          }
          ${
            novasOuvidoria.length
              ? `<div class="notice-bar danger"><div><strong>Ouvidoria:</strong> ${novasOuvidoria.length} nova(s) manifestação(ões) recebida(s) do Portal Público.</div><button class="btn btn-xs btn-primary" onclick="window.__goModule('ouvidoria')">Abrir Ouvidoria</button></div>`
              : ''
          }
          ${
            toxAlertas.length
              ? `<div class="notice-bar warn"><div><strong>Toxicológico PDF:</strong> ${toxAlertas.length} servidor(es) com laudo pendente ou próximo do vencimento.</div><button class="btn btn-xs" onclick="window.__goModule('rh','toxicologico')">Ver RH</button></div>`
              : '<div class="notice-bar success"><div><strong>Toxicológico:</strong> Efetivo regularizado com laudos em PDF.</div></div>'
          }
          ${
            openCautelas.length
              ? `<div class="notice-bar"><div><strong>Armamento:</strong> ${openCautelas.length} cautela(s) em aberto aguardando fechamento de plantão.</div><button class="btn btn-xs" onclick="window.__goModule('armamento','plantao')">Abrir Cautelas</button></div>`
              : ''
          }

          <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:12px;">
            <button class="btn btn-sm btn-primary" onclick="window.__goModule('rh','extras')">Registrar Plantão Extra</button>
            <button class="btn btn-sm" onclick="window.__goModule('armamento','plantao')">Cautela de Armamento</button>
            <button class="btn btn-sm" onclick="window.__goModule('inspetoria','os')">Emitir Ordem de Serviço</button>
            <button class="btn btn-sm" onclick="window.__goModule('comunicacao','publicar')">Publicar Notícia</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">Validação de Documentos PDF (Código Hash)</div>
          </div>
          <p style="font-size:12.5px; color:var(--text-secondary); margin-bottom:10px;">
            Todo documento PDF emitido pela Intranet gera um código SHA-256 consultável. Insira o código abaixo para verificar autenticidade:
          </p>
          <div style="display:flex; gap:8px; margin-bottom:12px;">
            <input type="text" class="form-control" id="dash-hash-input" placeholder="Ex: GCM-VAL-2026-...">
            <button class="btn btn-primary" id="dash-hash-btn">Consultar</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Código</th><th>Documento</th><th>Emissão</th></tr></thead>
              <tbody>
                ${
                  hashRegistry.length
                    ? hashRegistry.slice(0, 5).map((h) => `
                        <tr>
                          <td><span class="hash-code">${esc(h.code)}</span></td>
                          <td>${esc(h.titulo)}<br><small style="color:var(--text-muted);">${esc(h.modulo)}</small></td>
                          <td>${esc(h.emitidoEm)}</td>
                        </tr>
                      `).join('')
                    : '<tr><td colspan="3" style="text-align:center; color:var(--text-muted);">Nenhum PDF emitido ainda.</td></tr>'
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    $('#dash-hash-btn').addEventListener('click', () => {
      openHashVerifierModal($('#dash-hash-input').value.trim());
    });
  }

  // =========================================================================
  // 2. GABINETE DE COMANDO (ESTRUTURA EM ABAS / PASTAS)
  // =========================================================================
  function renderComando(root) {
    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="painel">Resumo Gerencial</button>
        <button class="folder-tab" data-subtab="portarias">Portarias e Atos <span class="tab-count">${db.comando.portarias.length}</span></button>
        <button class="folder-tab" data-subtab="despachos">Despachos e Ofícios <span class="tab-count">${db.comando.despachos.length}</span></button>
        <button class="folder-tab" data-subtab="agenda">Agenda Oficial <span class="tab-count">${db.comando.agenda.length}</span></button>
      </div>

      <!-- Painel -->
      <div class="subtab-pane" data-pane="painel">
        <div class="kpi-grid">
          <div class="kpi-card"><span class="kpi-label">Portarias Vigentes</span><span class="kpi-value">${db.comando.portarias.length}</span></div>
          <div class="kpi-card"><span class="kpi-label">Despachos e Ofícios</span><span class="kpi-value">${db.comando.despachos.length}</span></div>
          <div class="kpi-card"><span class="kpi-label">Efetivo Ativo</span><span class="kpi-value">${db.rh.efetivo.filter((o) => o.status === 'Ativo').length}</span></div>
          <div class="kpi-card"><span class="kpi-label">Extras Aprovados/Mês</span><span class="kpi-value">${db.rh.extras.filter((x) => x.status === 'Aprovado' || x.status === 'Realizado').length}</span></div>
        </div>
        <div class="card">
          <div class="card-header">
            <div class="card-title">Relatório Gerencial Consolidado</div>
            <button class="btn btn-sm btn-primary" id="btn-cmd-relatorio-pdf">Emitir Relatório em PDF (com Hash)</button>
          </div>
          <p style="color:var(--text-secondary);">Emite documento oficial consolidando efetivo, horas extras, armamento, patrimônio, ouvidoria e corregedoria com autenticação digital SHA-256.</p>
        </div>
      </div>

      <!-- Portarias -->
      <div class="subtab-pane" data-pane="portarias">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Portarias e Atos Normativos</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cmd-portaria">+ Nova Portaria</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cmd-portaria'] ? 'open' : ''}" id="drawer-cmd-portaria">
            <div class="form-drawer-title">
              <span>Redigir Nova Portaria</span>
              <button class="btn btn-xs btn-ghost" data-toggle-drawer="drawer-cmd-portaria">Fechar</button>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Número da Portaria</label><input type="text" class="form-control" id="cmd-port-num" value="PORTARIA Nº ${String(db.comando.portarias.length + 1).padStart(3, '0')}/2026-CGCM"></div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="cmd-port-data" value="${todayISO()}"></div>
              <div class="form-group"><label>Status</label><select class="form-control" id="cmd-port-status"><option>Vigente</option><option>Rascunho</option><option>Revogada</option></select></div>
            </div>
            <div class="form-group"><label>Ementa / Título</label><input type="text" class="form-control" id="cmd-port-titulo" placeholder="Assunto da portaria"></div>
            <div class="form-group"><label>Texto Oficial</label>${richEditorHTML('rte-cmd-portaria', 'Redija o texto completo da portaria...')}</div>
            <button class="btn btn-primary" id="btn-save-portaria">Salvar Portaria</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Número</th><th>Ementa</th><th>Data</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.comando.portarias.map((p) => `
                  <tr>
                    <td><strong>${esc(p.numero)}</strong></td>
                    <td>${esc(p.titulo)}</td>
                    <td>${fmtDate(p.data)}</td>
                    <td><span class="badge ${p.status === 'Vigente' ? 'badge-success' : ''}">${esc(p.status)}</span></td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-portaria="${p.id}">PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-portaria="${p.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhuma portaria cadastrada.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Despachos e Ofícios -->
      <div class="subtab-pane" data-pane="despachos">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Despachos, Ofícios e Notas Técnicas</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cmd-despacho">+ Novo Expediente</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cmd-despacho'] ? 'open' : ''}" id="drawer-cmd-despacho">
            <div class="form-drawer-title">
              <span>Emitir Novo Expediente</span>
              <button class="btn btn-xs btn-ghost" data-toggle-drawer="drawer-cmd-despacho">Fechar</button>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Tipo</label><select class="form-control" id="cmd-desp-tipo"><option>Ofício</option><option>Despacho Decisório</option><option>Circular</option><option>Nota Técnica</option></select></div>
              <div class="form-group"><label>Número</label><input type="text" class="form-control" id="cmd-desp-num" value="OFÍCIO Nº ${String(db.comando.despachos.length + 13).padStart(3, '0')}/2026-CGCM"></div>
              <div class="form-group"><label>Destinatário</label><input type="text" class="form-control" id="cmd-desp-dest" placeholder="Órgão ou setor destinatário"></div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="cmd-desp-data" value="${todayISO()}"></div>
            </div>
            <div class="form-group"><label>Assunto</label><input type="text" class="form-control" id="cmd-desp-assunto" placeholder="Objeto do expediente"></div>
            <div class="form-group"><label>Conteúdo</label>${richEditorHTML('rte-cmd-despacho', 'Escreva o corpo do documento...')}</div>
            <button class="btn btn-primary" id="btn-save-despacho">Salvar Expediente</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Número</th><th>Tipo</th><th>Destinatário</th><th>Assunto</th><th>Data</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.comando.despachos.map((d) => `
                  <tr>
                    <td><strong>${esc(d.numero)}</strong></td>
                    <td><span class="badge badge-info">${esc(d.tipo)}</span></td>
                    <td>${esc(d.destinatario)}</td>
                    <td>${esc(d.assunto)}</td>
                    <td>${fmtDate(d.data)}</td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-despacho="${d.id}">PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-despacho="${d.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhum expediente registrado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Agenda -->
      <div class="subtab-pane" data-pane="agenda">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Agenda Oficial do Comando</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cmd-agenda">+ Novo Compromisso</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cmd-agenda'] ? 'open' : ''}" id="drawer-cmd-agenda">
            <div class="form-row">
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="cmd-ag-data" value="${todayISO()}"></div>
              <div class="form-group"><label>Horário</label><input type="time" class="form-control" id="cmd-ag-hora" value="09:00"></div>
              <div class="form-group"><label>Local</label><input type="text" class="form-control" id="cmd-ag-local" placeholder="Local da reunião"></div>
              <div class="form-group"><label>Status</label><select class="form-control" id="cmd-ag-status"><option>Confirmada</option><option>Pendente</option><option>Concluída</option></select></div>
            </div>
            <div class="form-group"><label>Pauta / Compromisso</label><input type="text" class="form-control" id="cmd-ag-titulo" placeholder="Descrição do compromisso"></div>
            <button class="btn btn-primary" id="btn-save-agenda">Adicionar à Agenda</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Data / Hora</th><th>Compromisso</th><th>Local</th><th>Status</th><th>Ação</th></tr></thead>
              <tbody>
                ${db.comando.agenda.map((a) => `
                  <tr>
                    <td>${fmtDate(a.data)} às ${esc(a.hora)}</td>
                    <td><strong>${esc(a.titulo)}</strong></td>
                    <td>${esc(a.local)}</td>
                    <td><span class="badge badge-info">${esc(a.status)}</span></td>
                    <td><button class="btn btn-xs btn-danger" data-del-agenda="${a.id}">Excluir</button></td>
                  </tr>
                `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Sem compromissos agendados.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('comando', root);
    bindDrawers(root);
    bindRichEditors(root);

    $('#btn-cmd-relatorio-pdf').addEventListener('click', () => {
      const bodyHTML = `
        <p>Síntese gerencial emitida pelo Gabinete de Comando da Guarda Civil Municipal de Valparaíso de Goiás.</p>
        <table style="width:100%; border-collapse:collapse; margin-top:12px;" border="1" cellpadding="6">
          <tr><td><strong>Efetivo Cadastrado no RH</strong></td><td>${db.rh.efetivo.length} servidores</td></tr>
          <tr><td><strong>Plantões Extras Registrados</strong></td><td>${db.rh.extras.length} solicitação(ões)</td></tr>
          <tr><td><strong>Armamento / Equipamentos no Arsenal</strong></td><td>${db.armamento.arsenal.length} itens</td></tr>
          <tr><td><strong>Cautelas Abertas no Momento</strong></td><td>${db.armamento.cautelas.filter((c) => c.status === 'Aberta').length}</td></tr>
          <tr><td><strong>Bens Patrimoniais Tombados</strong></td><td>${db.patrimonio.bens.length} itens</td></tr>
          <tr><td><strong>Manifestações de Ouvidoria</strong></td><td>${ouvidoria.length} registros</td></tr>
          <tr><td><strong>Procedimentos na Corregedoria</strong></td><td>${db.corregedoria.procedimentos.length} procedimentos</td></tr>
        </table>
      `;
      generatePDFWithHash({
        modulo: 'Gabinete de Comando',
        tipo: 'Relatório Executivo',
        titulo: 'Relatório Gerencial Consolidado da Corporação',
        responsavel: 'Comandante GCM Valparaíso',
        bodyHTML
      });
    });

    $('#btn-save-portaria').addEventListener('click', () => {
      const titulo = $('#cmd-port-titulo').value.trim();
      const conteudo = getRichHTML('rte-cmd-portaria');
      if (!titulo || !conteudo) return toast('Preencha a ementa e o texto da portaria.', 'warning');
      db.comando.portarias.unshift({
        id: uid('PORT'),
        numero: $('#cmd-port-num').value.trim(),
        titulo,
        data: $('#cmd-port-data').value,
        status: $('#cmd-port-status').value,
        conteudo
      });
      state.drawers['drawer-cmd-portaria'] = false;
      saveDB();
      toast('Portaria salva com sucesso.', 'success');
      renderCurrentModule();
    });

    $$('[data-pdf-portaria]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = db.comando.portarias.find((x) => x.id === btn.dataset.pdfPortaria);
        if (!p) return;
        generatePDFWithHash({
          modulo: 'Gabinete de Comando',
          tipo: 'Portaria Oficial',
          numero: p.numero,
          titulo: p.titulo,
          responsavel: 'Comandante GCM Valparaíso',
          bodyHTML: `<p><strong>Data:</strong> ${fmtDate(p.data)} | <strong>Situação:</strong> ${esc(p.status)}</p><hr>${p.conteudo}`
        });
      });
    });

    $$('[data-del-portaria]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        db.comando.portarias = db.comando.portarias.filter((x) => x.id !== btn.dataset.delPortaria);
        saveDB();
        renderCurrentModule();
      });
    });

    $('#btn-save-despacho').addEventListener('click', () => {
      const assunto = $('#cmd-desp-assunto').value.trim();
      const conteudo = getRichHTML('rte-cmd-despacho');
      if (!assunto || !conteudo) return toast('Preencha assunto e conteúdo.', 'warning');
      db.comando.despachos.unshift({
        id: uid('DESP'),
        tipo: $('#cmd-desp-tipo').value,
        numero: $('#cmd-desp-num').value.trim(),
        destinatario: $('#cmd-desp-dest').value.trim() || 'A quem interessar',
        assunto,
        data: $('#cmd-desp-data').value,
        status: 'Emitido',
        conteudo
      });
      state.drawers['drawer-cmd-despacho'] = false;
      saveDB();
      toast('Expediente registrado.', 'success');
      renderCurrentModule();
    });

    $$('[data-pdf-despacho]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = db.comando.despachos.find((x) => x.id === btn.dataset.pdfDespacho);
        if (!d) return;
        generatePDFWithHash({
          modulo: 'Gabinete de Comando',
          tipo: d.tipo,
          numero: d.numero,
          titulo: d.assunto,
          responsavel: 'Comandante GCM Valparaíso',
          bodyHTML: `<p><strong>Destinatário:</strong> ${esc(d.destinatario)}<br><strong>Data:</strong> ${fmtDate(d.data)}</p><hr>${d.conteudo}`
        });
      });
    });

    $$('[data-del-despacho]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        db.comando.despachos = db.comando.despachos.filter((x) => x.id !== btn.dataset.delDespacho);
        saveDB();
        renderCurrentModule();
      });
    });

    $('#btn-save-agenda').addEventListener('click', () => {
      const titulo = $('#cmd-ag-titulo').value.trim();
      if (!titulo) return toast('Informe a pauta do compromisso.', 'warning');
      db.comando.agenda.unshift({
        id: uid('AG'),
        data: $('#cmd-ag-data').value,
        hora: $('#cmd-ag-hora').value,
        local: $('#cmd-ag-local').value.trim() || 'Sede GCM',
        status: $('#cmd-ag-status').value,
        titulo
      });
      state.drawers['drawer-cmd-agenda'] = false;
      saveDB();
      toast('Compromisso agendado.', 'success');
      renderCurrentModule();
    });

    $$('[data-del-agenda]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        db.comando.agenda = db.comando.agenda.filter((x) => x.id !== btn.dataset.delAgenda);
        saveDB();
        renderCurrentModule();
      });
    });
  }

  // =========================================================================
  // 3. GABINETE DE SUBCOMANDO
  // =========================================================================
  function renderSubcomando(root) {
    const plantoes = ['Alfa', 'Bravo', 'Charlie', 'Delta', 'Administrativo'];
    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="diretrizes">Diretrizes Operacionais <span class="tab-count">${db.subcomando.diretrizes.length}</span></button>
        <button class="folder-tab" data-subtab="plantoes">Supervisão de Plantões</button>
        <button class="folder-tab" data-subtab="memorandos">Memorandos Internos <span class="tab-count">${db.subcomando.memorandos.length}</span></button>
      </div>

      <div class="subtab-pane" data-pane="diretrizes">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Diretrizes do Subcomando</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-sub-dir">+ Nova Diretriz</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-sub-dir'] ? 'open' : ''}" id="drawer-sub-dir">
            <div class="form-row">
              <div class="form-group"><label>Número</label><input type="text" class="form-control" id="sub-dir-num" value="DIRETRIZ OP Nº ${String(db.subcomando.diretrizes.length + 5).padStart(3, '0')}/2026-SUBGCM"></div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="sub-dir-data" value="${todayISO()}"></div>
              <div class="form-group"><label>Prioridade</label><select class="form-control" id="sub-dir-prio"><option>Alta</option><option>Normal</option><option>Urgente</option></select></div>
            </div>
            <div class="form-group"><label>Título</label><input type="text" class="form-control" id="sub-dir-titulo" placeholder="Título da diretriz operacional"></div>
            <div class="form-group"><label>Conteúdo</label>${richEditorHTML('rte-sub-dir', 'Detalhe a diretriz operacional...')}</div>
            <button class="btn btn-primary" id="btn-save-subdir">Salvar Diretriz</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Número</th><th>Título</th><th>Data</th><th>Prioridade</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.subcomando.diretrizes.map((d) => `
                  <tr>
                    <td><strong>${esc(d.numero)}</strong></td>
                    <td>${esc(d.titulo)}</td>
                    <td>${fmtDate(d.data)}</td>
                    <td><span class="badge ${d.prioridade === 'Urgente' ? 'badge-danger' : 'badge-warning'}">${esc(d.prioridade)}</span></td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-subdir="${d.id}">PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-subdir="${d.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="plantoes">
        <div class="card">
          <div class="card-header"><div class="card-title">Quadro Consolidado por Plantão</div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Plantão / Equipe</th><th>Efetivo (RH)</th><th>Cautelas Abertas</th><th>Extras Aprovados</th><th>Atestados Ativos</th><th>Acesso</th></tr></thead>
              <tbody>
                ${plantoes.map((pl) => {
                  const eff = db.rh.efetivo.filter((o) => o.plantao === pl);
                  const caut = db.armamento.cautelas.filter((c) => c.plantao === pl && c.status === 'Aberta');
                  const ext = db.rh.extras.filter((x) => x.plantaoDestino === pl && (x.status === 'Aprovado' || x.status === 'Solicitado'));
                  const atest = db.rh.atestados.filter((a) => eff.some((e) => e.matricula === a.matricula) && (daysUntil(a.retorno) ?? -1) >= 0);
                  return `
                    <tr>
                      <td><strong>Plantão ${pl}</strong></td>
                      <td>${eff.length} servidor(es)</td>
                      <td><span class="badge ${caut.length ? 'badge-info' : ''}">${caut.length} aberta(s)</span></td>
                      <td><span class="badge ${ext.length ? 'badge-info' : ''}">${ext.length} extra(s)</span></td>
                      <td><span class="badge ${atest.length ? 'badge-warning' : 'badge-success'}">${atest.length} afastado(s)</span></td>
                      <td><button class="btn btn-xs btn-primary" onclick="window.__goModule('armamento','plantao')">Cautelas</button></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="memorandos">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Memorandos Internos</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-sub-mem">+ Novo Memorando</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-sub-mem'] ? 'open' : ''}" id="drawer-sub-mem">
            <div class="form-row">
              <div class="form-group"><label>Número</label><input type="text" class="form-control" id="sub-mem-num" value="MEMO Nº ${String(db.subcomando.memorandos.length + 9).padStart(3, '0')}/2026-SUBGCM"></div>
              <div class="form-group"><label>Setor Destino</label><input type="text" class="form-control" id="sub-mem-dest" placeholder="Inspetoria / RH / Armamento"></div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="sub-mem-data" value="${todayISO()}"></div>
              <div class="form-group"><label>Status</label><select class="form-control" id="sub-mem-status"><option>Em Andamento</option><option>Concluído</option><option>Urgente</option></select></div>
            </div>
            <div class="form-group"><label>Assunto</label><input type="text" class="form-control" id="sub-mem-assunto" placeholder="Assunto do memorando"></div>
            <div class="form-group"><label>Texto Completo</label>${richEditorHTML('rte-sub-mem', 'Escreva o memorando...')}</div>
            <button class="btn btn-primary" id="btn-save-submem">Salvar Memorando</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Número</th><th>Destino</th><th>Assunto</th><th>Data</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.subcomando.memorandos.map((m) => `
                  <tr>
                    <td><strong>${esc(m.numero)}</strong></td>
                    <td>${esc(m.destino)}</td>
                    <td>${esc(m.assunto)}</td>
                    <td>${fmtDate(m.data)}</td>
                    <td><span class="badge badge-info">${esc(m.status)}</span></td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-submem="${m.id}">PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-submem="${m.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('subcomando', root);
    bindDrawers(root);
    bindRichEditors(root);

    $('#btn-save-subdir').addEventListener('click', () => {
      const titulo = $('#sub-dir-titulo').value.trim();
      const conteudo = getRichHTML('rte-sub-dir');
      if (!titulo || !conteudo) return toast('Informe título e conteúdo da diretriz.', 'warning');
      db.subcomando.diretrizes.unshift({
        id: uid('DIR'),
        numero: $('#sub-dir-num').value.trim(),
        titulo,
        data: $('#sub-dir-data').value,
        prioridade: $('#sub-dir-prio').value,
        conteudo
      });
      state.drawers['drawer-sub-dir'] = false;
      saveDB();
      toast('Diretriz registrada.', 'success');
      renderCurrentModule();
    });

    $$('[data-pdf-subdir]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = db.subcomando.diretrizes.find((x) => x.id === btn.dataset.pdfSubdir);
        if (!d) return;
        generatePDFWithHash({
          modulo: 'Gabinete de Subcomando',
          tipo: 'Diretriz Operacional',
          numero: d.numero,
          titulo: d.titulo,
          responsavel: 'Subcomandante GCM Valparaíso',
          bodyHTML: `<p><strong>Data:</strong> ${fmtDate(d.data)} | <strong>Prioridade:</strong> ${esc(d.prioridade)}</p><hr>${d.conteudo}`
        });
      });
    });

    $$('[data-del-subdir]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        db.subcomando.diretrizes = db.subcomando.diretrizes.filter((x) => x.id !== btn.dataset.delSubdir);
        saveDB();
        renderCurrentModule();
      });
    });

    $('#btn-save-submem').addEventListener('click', () => {
      const assunto = $('#sub-mem-assunto').value.trim();
      const conteudo = getRichHTML('rte-sub-mem');
      if (!assunto || !conteudo) return toast('Informe assunto e conteúdo.', 'warning');
      db.subcomando.memorandos.unshift({
        id: uid('MEM'),
        numero: $('#sub-mem-num').value.trim(),
        destino: $('#sub-mem-dest').value.trim() || 'Setor Interno',
        assunto,
        data: $('#sub-mem-data').value,
        status: $('#sub-mem-status').value,
        conteudo
      });
      state.drawers['drawer-sub-mem'] = false;
      saveDB();
      toast('Memorando salvo.', 'success');
      renderCurrentModule();
    });

    $$('[data-pdf-submem]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = db.subcomando.memorandos.find((x) => x.id === btn.dataset.pdfSubmem);
        if (!m) return;
        generatePDFWithHash({
          modulo: 'Gabinete de Subcomando',
          tipo: 'Memorando Interno',
          numero: m.numero,
          titulo: m.assunto,
          responsavel: 'Subcomandante GCM Valparaíso',
          bodyHTML: `<p><strong>Destino:</strong> ${esc(m.destino)} | <strong>Data:</strong> ${fmtDate(m.data)}</p><hr>${m.conteudo}`
        });
      });
    });

    $$('[data-del-submem]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        db.subcomando.memorandos = db.subcomando.memorandos.filter((x) => x.id !== btn.dataset.delSubmem);
        saveDB();
        renderCurrentModule();
      });
    });
  }

  // =========================================================================
  // 4. RH E EFETIVO DE CARREIRA (FOTOS + SISTEMA DE EXTRA + ATESTADOS + TOXICOLÓGICO PDF)
  // =========================================================================
  function renderRH(root) {
    const editing = state.editingOfficerId ? db.rh.efetivo.find((o) => o.id === state.editingOfficerId) : null;
    const ym = currentMonthPrefix();
    const extrasSolic = db.rh.extras.filter((x) => x.status === 'Solicitado').length;
    const extrasAprovHoras = db.rh.extras
      .filter((x) => String(x.data || '').startsWith(ym) && (x.status === 'Aprovado' || x.status === 'Realizado'))
      .reduce((acc, x) => acc + Number(x.horas || 0), 0);

    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="efetivo">Efetivo e Fichas <span class="tab-count">${db.rh.efetivo.length}</span></button>
        <button class="folder-tab" data-subtab="extras">Plantão Extra / Horas Extras <span class="tab-count">${db.rh.extras.length}</span></button>
        <button class="folder-tab" data-subtab="atestados">Atestados Médicos <span class="tab-count">${db.rh.atestados.length}</span></button>
        <button class="folder-tab" data-subtab="toxicologico">Toxicológico (PDF) <span class="tab-count">${db.rh.toxicologicos.length}</span></button>
        <button class="folder-tab" data-subtab="historico">Férias e Histórico <span class="tab-count">${db.rh.historico.length}</span></button>
      </div>

      <!-- SUB-ABA 1: EFETIVO COM FOTO -->
      <div class="subtab-pane" data-pane="efetivo">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Efetivo Cadastrado</div>
            <div class="filter-bar">
              <input type="text" class="form-control" id="rh-search" placeholder="Buscar nome ou matrícula">
              <select class="form-control" id="rh-filter-plantao">
                <option value="">Todos os Plantões</option>
                <option>Alfa</option><option>Bravo</option><option>Charlie</option><option>Delta</option><option>Administrativo</option><option>CCO</option>
              </select>
              <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-rh-efetivo">+ Cadastrar Servidor</button>
            </div>
          </div>

          <div class="form-drawer ${(editing || state.drawers['drawer-rh-efetivo']) ? 'open' : ''}" id="drawer-rh-efetivo">
            <div class="form-drawer-title">
              <span>${editing ? 'Editar Servidor: ' + esc(editing.nome) : 'Novo Cadastro no Efetivo'}</span>
              <div>
                ${editing ? '<button class="btn btn-xs btn-ghost" id="btn-rh-cancel-edit">Cancelar Edição</button>' : '<button class="btn btn-xs btn-ghost" data-toggle-drawer="drawer-rh-efetivo">Fechar</button>'}
              </div>
            </div>
            <div style="display:flex; gap:18px; flex-wrap:wrap; align-items:flex-start;">
              <div>
                <div class="photo-preview-box" id="rh-photo-preview">
                  ${editing && editing.foto ? `<img src="${editing.foto}" alt="Foto">` : 'Foto 3x4'}
                </div>
                <label class="btn btn-xs btn-secondary" style="margin-top:7px; width:92px; cursor:pointer;">
                  Enviar Foto
                  <input type="file" id="rh-foto-input" accept="image/*" style="display:none;">
                </label>
                <input type="hidden" id="rh-foto-data" value="${editing && editing.foto ? editing.foto : ''}">
              </div>
              <div style="flex:1; min-width:260px;">
                <div class="form-row">
                  <div class="form-group"><label>Matrícula *</label><input type="text" class="form-control" id="rh-mat" value="${esc(editing?.matricula || '')}" placeholder="Ex: GCM-0051"></div>
                  <div class="form-group"><label>Nome Completo *</label><input type="text" class="form-control" id="rh-nome" value="${esc(editing?.nome || '')}" placeholder="Nome completo"></div>
                  <div class="form-group"><label>Nome de Guerra</label><input type="text" class="form-control" id="rh-guerra" value="${esc(editing?.guerra || '')}" placeholder="Ex: PEREIRA"></div>
                </div>
                <div class="form-row">
                  <div class="form-group">
                    <label>Cargo / Graduação</label>
                    <select class="form-control" id="rh-grad">
                      ${['GCM 3ª Classe', 'GCM 2ª Classe', 'GCM 1ª Classe', 'Subinspetor', 'Inspetor', 'Subcomandante', 'Comandante'].map((g) => `<option ${editing?.graduacao === g ? 'selected' : ''}>${g}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group">
                    <label>Plantão / Lotação</label>
                    <select class="form-control" id="rh-plantao">
                      ${['Alfa', 'Bravo', 'Charlie', 'Delta', 'Administrativo', 'CCO'].map((p) => `<option ${editing?.plantao === p ? 'selected' : ''}>${p}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-group"><label>Telefone</label><input type="text" class="form-control" id="rh-tel" value="${esc(editing?.telefone || '')}" placeholder="(61) 99999-0000"></div>
                  <div class="form-group"><label>Data de Admissão</label><input type="date" class="form-control" id="rh-adm" value="${esc(editing?.admissao || todayISO())}"></div>
                  <div class="form-group">
                    <label>Situação</label>
                    <select class="form-control" id="rh-status">
                      ${['Ativo', 'Afastado (Atestado)', 'Férias', 'Licença', 'Suspenso'].map((s) => `<option ${editing?.status === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </div>
                </div>
                <button class="btn btn-primary" id="btn-save-officer">${editing ? 'Atualizar Servidor' : 'Salvar no Efetivo'}</button>
              </div>
            </div>
          </div>

          <div class="officer-grid" id="rh-officer-grid"></div>
        </div>
      </div>

      <!-- SUB-ABA 2: SISTEMA DE PLANTÃO EXTRA / HORAS EXTRAS -->
      <div class="subtab-pane" data-pane="extras">
        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Solicitações Pendentes</span>
            <span class="kpi-value">${extrasSolic}</span>
            <span class="kpi-sub">Aguardando aprovação da chefia/RH</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Horas Extras no Mês (${ym})</span>
            <span class="kpi-value">${extrasAprovHoras}h</span>
            <span class="kpi-sub">Soma de extras aprovados e realizados</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Teto Mensal por Servidor</span>
            <span class="kpi-value">${db.rh.limiteMensalExtraHoras}h</span>
            <span class="kpi-sub">Limite configurável pelo RH/Comando</span>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">Solicitações e Escala de Serviço Extraordinário (Extra)</div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              <label style="font-size:12px; color:var(--text-secondary);">Teto/mês (h):</label>
              <input type="number" min="6" max="200" class="form-control" id="ext-limit-input" value="${db.rh.limiteMensalExtraHoras}" style="width:74px;">
              <button class="btn btn-sm" id="btn-pdf-folha-extras">Folha Mensal PDF + Hash</button>
              <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-rh-extra">+ Solicitar / Lançar Extra</button>
            </div>
          </div>

          <div class="form-drawer ${state.drawers['drawer-rh-extra'] ? 'open' : ''}" id="drawer-rh-extra">
            <div class="form-drawer-title">
              <span>Registrar Solicitação ou Convocação de Serviço Extra</span>
              <button class="btn btn-xs btn-ghost" data-toggle-drawer="drawer-rh-extra">Fechar</button>
            </div>
            <div id="ext-officer-balance"></div>
            <div class="form-row">
              <div class="form-group"><label>Servidor (Matrícula) *</label><select class="form-control" id="ext-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Data do Extra *</label><input type="date" class="form-control" id="ext-data" value="${todayISO()}"></div>
              <div class="form-group">
                <label>Turno / Horário *</label>
                <select class="form-control" id="ext-turno">
                  <option>Diurno (07h às 19h)</option>
                  <option>Noturno (19h às 07h)</option>
                  <option>Manhã (07h às 13h)</option>
                  <option>Tarde (13h às 19h)</option>
                  <option>Plantão 24h (07h às 07h)</option>
                  <option>Evento / Operação Especial</option>
                </select>
              </div>
              <div class="form-group"><label>Carga Horária (h) *</label><input type="number" min="2" max="24" class="form-control" id="ext-horas" value="12"></div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Modalidade</label>
                <select class="form-control" id="ext-tipo">
                  <option>Extra Voluntário (Serviço Extraordinário)</option>
                  <option>Convocação de Comando</option>
                  <option>Cobertura de Atestado / Falta</option>
                  <option>Operação / Evento Municipal</option>
                </select>
              </div>
              <div class="form-group">
                <label>Plantão de Apoio</label>
                <select class="form-control" id="ext-plantao">
                  <option>Alfa</option><option>Bravo</option><option>Charlie</option><option>Delta</option><option>Evento / Extra</option>
                </select>
              </div>
              <div class="form-group"><label>Local / Posto de Serviço</label><input type="text" class="form-control" id="ext-local" placeholder="Ex: Escolas, Praças, CCO, Evento"></div>
            </div>
            <div class="form-group"><label>Justificativa / Observação</label><textarea class="form-control" id="ext-just" placeholder="Informe disponibilidade voluntária ou necessidade operacional..."></textarea></div>
            <button class="btn btn-primary" id="btn-save-extra">Registrar Solicitação de Extra</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Servidor (Matrícula)</th>
                  <th>Data / Turno</th>
                  <th>Horas / Acumulado Mês</th>
                  <th>Modalidade / Local</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${db.rh.extras.map((x) => {
                  const ymItem = String(x.data || '').slice(0, 7);
                  const acum = getOfficerExtraHoursInMonth(x.matricula, ymItem);
                  const stBadge = x.status === 'Realizado' ? 'badge-success' : x.status === 'Aprovado' ? 'badge-info' : x.status === 'Recusado' ? 'badge-danger' : 'badge-warning';
                  return `
                    <tr>
                      <td><strong>${esc(officerLabel(x.matricula))}</strong><br><small style="color:var(--text-muted);">Apoio: Plantão ${esc(x.plantaoDestino)}</small></td>
                      <td>${fmtDate(x.data)}<br><small style="color:var(--text-muted);">${esc(x.turno)}</small></td>
                      <td><strong>${x.horas}h</strong><br><small style="color:var(--text-muted);">Mês: ${acum}h / ${db.rh.limiteMensalExtraHoras}h</small></td>
                      <td>${esc(x.tipo)}<br><small style="color:var(--text-muted);">${esc(x.local || '-')}</small></td>
                      <td><span class="badge ${stBadge}">${esc(x.status)}</span></td>
                      <td style="white-space:nowrap;">
                        ${x.status === 'Solicitado' ? `<button class="btn btn-xs btn-success" data-ext-status="${x.id}" data-new-st="Aprovado">Aprovar</button> <button class="btn btn-xs btn-danger" data-ext-status="${x.id}" data-new-st="Recusado">Recusar</button>` : ''}
                        ${x.status === 'Aprovado' ? `<button class="btn btn-xs btn-success" data-ext-status="${x.id}" data-new-st="Realizado">Confirmar Cumprido</button>` : ''}
                        <button class="btn btn-xs btn-primary" data-pdf-extra="${x.id}">PDF + Hash</button>
                        <button class="btn btn-xs btn-danger" data-del-extra="${x.id}">Excluir</button>
                      </td>
                    </tr>
                  `;
                }).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhuma solicitação de plantão extra registrada.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- SUB-ABA 3: ATESTADOS MÉDICOS -->
      <div class="subtab-pane" data-pane="atestados">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Controle de Atestados Médicos e Afastamentos</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-rh-atestado">+ Registrar Atestado</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-rh-atestado'] ? 'open' : ''}" id="drawer-rh-atestado">
            <div class="form-row">
              <div class="form-group"><label>Servidor (Matrícula) *</label><select class="form-control" id="at-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Data de Início *</label><input type="date" class="form-control" id="at-inicio" value="${todayISO()}"></div>
              <div class="form-group"><label>Dias *</label><input type="number" min="1" class="form-control" id="at-dias" value="2"></div>
              <div class="form-group"><label>CID (Opcional)</label><input type="text" class="form-control" id="at-cid" placeholder="Ex: J06.9"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Médico / CRM</label><input type="text" class="form-control" id="at-medico" placeholder="Nome e CRM"></div>
              <div class="form-group"><label>Anexo (PDF ou Imagem)</label><input type="file" class="form-control" id="at-file" accept=".pdf,image/*"></div>
            </div>
            <div class="form-group"><label>Observações</label><textarea class="form-control" id="at-obs" placeholder="Acompanhamento do RH"></textarea></div>
            <button class="btn btn-primary" id="btn-save-atestado">Salvar Atestado</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Servidor</th><th>Período</th><th>Dias</th><th>CID / Médico</th><th>Anexo</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.rh.atestados.map((a) => `
                  <tr>
                    <td><strong>${esc(officerLabel(a.matricula))}</strong></td>
                    <td>${fmtDate(a.inicio)} até ${fmtDate(a.retorno)}</td>
                    <td><span class="badge badge-warning">${a.dias} dia(s)</span></td>
                    <td>${esc(a.cid || '-')}<br><small style="color:var(--text-muted);">${esc(a.medico || '')}</small></td>
                    <td>${a.arquivoData ? `<button class="btn btn-xs" data-view-file="${a.id}">Ver Anexo</button>` : '<span class="badge">Sem anexo</span>'}</td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-atestado="${a.id}">PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-atestado="${a.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhum atestado médico registrado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- SUB-ABA 4: TOXICOLÓGICO EM PDF -->
      <div class="subtab-pane" data-pane="toxicologico">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Exames Toxicológicos Digitalizados (PDF Obrigatório)</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-rh-tox">+ Anexar Toxicológico PDF</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-rh-tox'] ? 'open' : ''}" id="drawer-rh-tox">
            <div class="form-row">
              <div class="form-group"><label>Servidor (Matrícula) *</label><select class="form-control" id="tox-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Laboratório Credenciado *</label><input type="text" class="form-control" id="tox-lab" placeholder="Nome do laboratório"></div>
              <div class="form-group"><label>Data da Coleta *</label><input type="date" class="form-control" id="tox-coleta" value="${todayISO()}"></div>
              <div class="form-group"><label>Validade *</label><input type="date" class="form-control" id="tox-val" value="${addDaysISO(todayISO(), 730)}"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Arquivo PDF do Laudo *</label><input type="file" class="form-control" id="tox-pdf-file" accept="application/pdf,.pdf"></div>
              <div class="form-group"><label>Nº do Laudo / Observação</label><input type="text" class="form-control" id="tox-obs" placeholder="Cadeia de custódia"></div>
            </div>
            <button class="btn btn-primary" id="btn-save-tox">Salvar Toxicológico com PDF</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Servidor</th><th>Laboratório</th><th>Coleta / Validade</th><th>Situação</th><th>PDF Digitalizado</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.rh.toxicologicos.map((t) => {
                  const st = getOfficerToxStatus(t.matricula);
                  return `
                    <tr>
                      <td><strong>${esc(officerLabel(t.matricula))}</strong></td>
                      <td>${esc(t.laboratorio)}<br><small style="color:var(--text-muted);">${esc(t.observacao || '')}</small></td>
                      <td>Coleta: ${fmtDate(t.coleta)}<br>Validade: <strong>${fmtDate(t.validade)}</strong></td>
                      <td><span class="badge ${st.badge}">${esc(st.label)}</span></td>
                      <td>${t.arquivoData ? `<button class="btn btn-xs btn-success" data-view-tox="${t.id}">Abrir PDF (${esc(t.arquivoNome || 'laudo.pdf')})</button>` : '<span class="badge badge-danger">Pendente de PDF</span>'}</td>
                      <td style="white-space:nowrap;">
                        <button class="btn btn-xs btn-primary" data-pdf-tox="${t.id}">Certidão + Hash</button>
                        <button class="btn btn-xs btn-danger" data-del-tox="${t.id}">Excluir</button>
                      </td>
                    </tr>
                  `;
                }).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhum exame toxicológico cadastrado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- SUB-ABA 5: HISTÓRICO -->
      <div class="subtab-pane" data-pane="historico">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Férias, Licenças e Histórico Funcional</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-rh-hist">+ Novo Registro</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-rh-hist'] ? 'open' : ''}" id="drawer-rh-hist">
            <div class="form-row">
              <div class="form-group"><label>Servidor (Matrícula) *</label><select class="form-control" id="hist-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group">
                <label>Tipo de Evento</label>
                <select class="form-control" id="hist-tipo">
                  <option>Férias Regulamentares</option>
                  <option>Licença Prêmio / Especial</option>
                  <option>Elogio Funcional</option>
                  <option>Progressão / Promoção</option>
                  <option>Transferência de Plantão</option>
                </select>
              </div>
              <div class="form-group"><label>Data Início</label><input type="date" class="form-control" id="hist-ini" value="${todayISO()}"></div>
              <div class="form-group"><label>Data Fim</label><input type="date" class="form-control" id="hist-fim" value="${addDaysISO(todayISO(), 30)}"></div>
            </div>
            <div class="form-group"><label>Descrição / Portaria</label><textarea class="form-control" id="hist-desc" placeholder="Detalhes do registro funcional"></textarea></div>
            <button class="btn btn-primary" id="btn-save-hist">Salvar no Histórico</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Servidor</th><th>Tipo</th><th>Período</th><th>Detalhes</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.rh.historico.map((h) => `
                  <tr>
                    <td><strong>${esc(officerLabel(h.matricula))}</strong></td>
                    <td><span class="badge badge-info">${esc(h.tipo)}</span></td>
                    <td>${fmtDate(h.inicio)} a ${fmtDate(h.fim)}</td>
                    <td>${esc(h.descricao)}</td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-hist="${h.id}">PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-hist="${h.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhum registro funcional lançado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('rh', root);
    bindDrawers(root);

    // Foto
    $('#rh-foto-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const dataUrl = await resizeImageFile(file, 320, 0.8);
        $('#rh-foto-data').value = dataUrl;
        $('#rh-photo-preview').innerHTML = `<img src="${dataUrl}" alt="Foto">`;
        toast('Foto carregada. Clique em Salvar para gravar na ficha.', 'success');
      } catch (err) {
        toast('Erro ao processar imagem.', 'danger');
      }
    });

    if ($('#btn-rh-cancel-edit')) {
      $('#btn-rh-cancel-edit').addEventListener('click', () => {
        state.editingOfficerId = null;
        state.drawers['drawer-rh-efetivo'] = false;
        renderCurrentModule();
      });
    }

    $('#btn-save-officer').addEventListener('click', () => {
      const matricula = $('#rh-mat').value.trim().toUpperCase();
      const nome = $('#rh-nome').value.trim();
      if (!matricula || !nome) return toast('Matrícula e Nome Completo são obrigatórios.', 'warning');
      const dup = db.rh.efetivo.find((o) => o.matricula === matricula && o.id !== state.editingOfficerId);
      if (dup) return toast('Já existe um servidor com esta matrícula.', 'danger');

      const payload = {
        id: state.editingOfficerId || uid('SRV'),
        matricula,
        nome,
        guerra: $('#rh-guerra').value.trim().toUpperCase() || nome.split(' ')[0].toUpperCase(),
        graduacao: $('#rh-grad').value,
        plantao: $('#rh-plantao').value,
        telefone: $('#rh-tel').value.trim(),
        admissao: $('#rh-adm').value,
        status: $('#rh-status').value,
        foto: $('#rh-foto-data').value || ''
      };

      if (state.editingOfficerId) {
        const idx = db.rh.efetivo.findIndex((o) => o.id === state.editingOfficerId);
        if (idx >= 0) db.rh.efetivo[idx] = payload;
        state.editingOfficerId = null;
        toast('Ficha atualizada.', 'success');
      } else {
        db.rh.efetivo.push(payload);
        toast('Servidor cadastrado no efetivo.', 'success');
      }
      state.drawers['drawer-rh-efetivo'] = false;
      saveDB();
      renderCurrentModule();
    });

    function drawOfficerCards() {
      const q = ($('#rh-search').value || '').toLowerCase();
      const pl = $('#rh-filter-plantao').value;
      const list = db.rh.efetivo.filter((o) => {
        const okQ = !q || o.nome.toLowerCase().includes(q) || o.matricula.toLowerCase().includes(q) || (o.guerra || '').toLowerCase().includes(q);
        const okP = !pl || o.plantao === pl;
        return okQ && okP;
      });
      const grid = $('#rh-officer-grid');
      if (!list.length) {
        grid.innerHTML = '<div class="empty-state">Nenhum servidor encontrado.</div>';
        return;
      }
      grid.innerHTML = list.map((o) => {
        const tox = getOfficerToxStatus(o.matricula);
        const hExt = getOfficerExtraHoursInMonth(o.matricula);
        const initials = (o.guerra || o.nome).slice(0, 2).toUpperCase();
        return `
          <div class="officer-card">
            <div class="officer-top">
              <div class="officer-photo">
                ${o.foto ? `<img src="${o.foto}" alt="${esc(o.nome)}">` : esc(initials)}
              </div>
              <div class="officer-meta">
                <h4>${esc(o.nome)}</h4>
                <p><strong>${esc(o.matricula)}</strong> | QRA: ${esc(o.guerra || '-')}</p>
                <p>${esc(o.graduacao)} | Plantão ${esc(o.plantao)}</p>
                <p>${esc(o.telefone || 'Sem telefone')}</p>
              </div>
            </div>
            <div class="officer-tags">
              <span class="badge ${o.status === 'Ativo' ? 'badge-success' : 'badge-warning'}">${esc(o.status)}</span>
              <span class="badge ${tox.badge}">Tox: ${esc(tox.label)}</span>
              <span class="badge badge-info">Extras/Mês: ${hExt}h</span>
            </div>
            <div class="officer-actions">
              <button class="btn btn-xs btn-primary" data-pdf-officer="${o.id}">Ficha PDF + Hash</button>
              <button class="btn btn-xs" data-edit-officer="${o.id}">Editar / Foto</button>
              <button class="btn btn-xs btn-danger" data-del-officer="${o.id}">Excluir</button>
            </div>
          </div>
        `;
      }).join('');

      $$('[data-edit-officer]', grid).forEach((b) => {
        b.addEventListener('click', () => {
          state.editingOfficerId = b.dataset.editOfficer;
          state.drawers['drawer-rh-efetivo'] = true;
          renderCurrentModule();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      $$('[data-del-officer]', grid).forEach((b) => {
        b.addEventListener('click', () => {
          if (!confirm('Remover este servidor do cadastro do RH?')) return;
          db.rh.efetivo = db.rh.efetivo.filter((x) => x.id !== b.dataset.delOfficer);
          saveDB();
          renderCurrentModule();
        });
      });

      $$('[data-pdf-officer]', grid).forEach((b) => {
        b.addEventListener('click', () => {
          const o = db.rh.efetivo.find((x) => x.id === b.dataset.pdfOfficer);
          if (!o) return;
          const tox = getOfficerToxStatus(o.matricula);
          const porte = db.armamento.portes.find((p) => p.matricula === o.matricula);
          const hExt = getOfficerExtraHoursInMonth(o.matricula);
          const bodyHTML = `
            <div style="display:flex; gap:18px; align-items:flex-start; margin-bottom:14px;">
              ${o.foto ? `<img src="${o.foto}" style="width:95px; height:115px; object-fit:cover; border:1px solid #000;">` : '<div style="width:95px; height:115px; border:1px solid #000; display:flex; align-items:center; justify-content:center; font-size:9pt;">SEM FOTO</div>'}
              <table style="flex:1; border-collapse:collapse;" border="1" cellpadding="5">
                <tr><td><strong>Matrícula:</strong> ${esc(o.matricula)}</td><td><strong>Nome de Guerra:</strong> ${esc(o.guerra)}</td></tr>
                <tr><td colspan="2"><strong>Nome Completo:</strong> ${esc(o.nome)}</td></tr>
                <tr><td><strong>Cargo/Graduação:</strong> ${esc(o.graduacao)}</td><td><strong>Plantão:</strong> ${esc(o.plantao)}</td></tr>
                <tr><td><strong>Admissão:</strong> ${fmtDate(o.admissao)}</td><td><strong>Situação:</strong> ${esc(o.status)}</td></tr>
                <tr><td><strong>Exame Toxicológico:</strong> ${esc(tox.label)}</td><td><strong>Porte:</strong> ${porte ? esc(porte.numeroPorte) : 'Não cadastrado'}</td></tr>
                <tr><td colspan="2"><strong>Horas Extras Aprovadas no Mês Atual:</strong> ${hExt}h / ${db.rh.limiteMensalExtraHoras}h</td></tr>
              </table>
            </div>
          `;
          generatePDFWithHash({
            modulo: 'RH e Efetivo de Carreira',
            tipo: 'Ficha Funcional Individual',
            numero: `FICHA-${o.matricula}`,
            titulo: `Ficha Funcional - ${o.nome} (${o.matricula})`,
            responsavel: 'Diretoria de Recursos Humanos GCM',
            bodyHTML
          });
        });
      });
    }

    drawOfficerCards();
    $('#rh-search').addEventListener('input', drawOfficerCards);
    $('#rh-filter-plantao').addEventListener('change', drawOfficerCards);

    // === SISTEMA DE PLANTÃO EXTRA ===
    $('#ext-limit-input').addEventListener('change', (e) => {
      db.rh.limiteMensalExtraHoras = Math.max(6, parseInt(e.target.value, 10) || 60);
      saveDB();
      renderCurrentModule();
    });

    const updateExtraBalanceNotice = () => {
      const mat = $('#ext-mat').value;
      const box = $('#ext-officer-balance');
      if (!mat) { box.innerHTML = ''; return; }
      const dt = ($('#ext-data').value || todayISO()).slice(0, 7);
      const used = getOfficerExtraHoursInMonth(mat, dt);
      const rem = db.rh.limiteMensalExtraHoras - used;
      const atestAtivo = db.rh.atestados.some((a) => a.matricula === mat && (daysUntil(a.retorno) ?? -1) >= 0);
      if (atestAtivo) {
        box.innerHTML = `<div class="notice-bar danger"><div><strong>Atenção:</strong> O servidor ${esc(mat)} possui atestado médico vigente. Saldo no mês (${dt}): ${used}h / ${db.rh.limiteMensalExtraHoras}h.</div></div>`;
      } else if (rem <= 0) {
        box.innerHTML = `<div class="notice-bar warn"><div><strong>Limite Atingido:</strong> O servidor ${esc(mat)} já atingiu ${used}h de ${db.rh.limiteMensalExtraHoras}h no mês ${dt}.</div></div>`;
      } else {
        box.innerHTML = `<div class="notice-bar"><div><strong>Saldo Disponível (${dt}):</strong> ${used}h utilizadas | Restam <strong>${rem}h</strong> dentro do teto mensal de ${db.rh.limiteMensalExtraHoras}h.</div></div>`;
      }
    };

    $('#ext-mat').addEventListener('change', updateExtraBalanceNotice);
    $('#ext-data').addEventListener('change', updateExtraBalanceNotice);

    $('#btn-save-extra').addEventListener('click', () => {
      const matricula = $('#ext-mat').value;
      const data = $('#ext-data').value;
      const horas = parseInt($('#ext-horas').value, 10) || 0;
      if (!matricula || !data || horas <= 0) return toast('Selecione o servidor, a data e a carga horária.', 'warning');

      db.rh.extras.unshift({
        id: uid('EXT'),
        matricula,
        data,
        turno: $('#ext-turno').value,
        horas,
        tipo: $('#ext-tipo').value,
        plantaoDestino: $('#ext-plantao').value,
        local: $('#ext-local').value.trim() || 'Conforme Escala',
        justificativa: $('#ext-just').value.trim(),
        status: 'Solicitado',
        aprovador: '',
        criadoEm: nowBR()
      });
      state.drawers['drawer-rh-extra'] = false;
      saveDB();
      toast('Solicitação de plantão extra registrada.', 'success');
      renderCurrentModule();
    });

    $$('[data-ext-status]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const item = db.rh.extras.find((x) => x.id === b.dataset.extStatus);
        if (!item) return;
        const newSt = b.dataset.newSt;
        if (newSt === 'Aprovado') {
          const ymItem = String(item.data || '').slice(0, 7);
          const acum = getOfficerExtraHoursInMonth(item.matricula, ymItem);
          if (acum + Number(item.horas) > db.rh.limiteMensalExtraHoras) {
            if (!confirm(`Este extra ultrapassa o limite mensal (${acum + Number(item.horas)}h / ${db.rh.limiteMensalExtraHoras}h). Deseja aprovar excepcionalmente?`)) return;
          }
          item.aprovador = 'Chefia / RH GCM';
        }
        item.status = newSt;
        saveDB();
        toast(`Status do extra atualizado para: ${newSt}`, 'success');
        renderCurrentModule();
      });
    });

    $$('[data-pdf-extra]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const x = db.rh.extras.find((i) => i.id === b.dataset.pdfExtra);
        if (!x) return;
        generatePDFWithHash({
          modulo: 'RH - Serviço Extraordinário',
          tipo: 'Autorização / Comprovante de Extra',
          numero: x.id,
          titulo: `Termo de Serviço Extraordinário - ${officerLabel(x.matricula)}`,
          responsavel: x.aprovador || 'Diretoria de RH / Comando GCM',
          bodyHTML: `
            <table style="width:100%; border-collapse:collapse;" border="1" cellpadding="6">
              <tr><td><strong>Servidor (Matrícula):</strong></td><td>${esc(officerLabel(x.matricula))}</td></tr>
              <tr><td><strong>Data do Extra:</strong></td><td>${fmtDate(x.data)}</td></tr>
              <tr><td><strong>Turno / Carga Horária:</strong></td><td>${esc(x.turno)} (${x.horas} horas)</td></tr>
              <tr><td><strong>Modalidade:</strong></td><td>${esc(x.tipo)}</td></tr>
              <tr><td><strong>Plantão / Local:</strong></td><td>Plantão ${esc(x.plantaoDestino)} - ${esc(x.local)}</td></tr>
              <tr><td><strong>Situação:</strong></td><td><strong>${esc(x.status)}</strong></td></tr>
              <tr><td><strong>Justificativa:</strong></td><td>${esc(x.justificativa || '-')}</td></tr>
            </table>
          `
        });
      });
    });

    $$('[data-del-extra]', root).forEach((b) => {
      b.addEventListener('click', () => {
        db.rh.extras = db.rh.extras.filter((x) => x.id !== b.dataset.delExtra);
        saveDB();
        renderCurrentModule();
      });
    });

    $('#btn-pdf-folha-extras').addEventListener('click', () => {
      const itens = db.rh.extras.filter((x) => String(x.data || '').startsWith(ym) && (x.status === 'Aprovado' || x.status === 'Realizado'));
      const rows = itens.map((x) => `
        <tr>
          <td>${esc(officerLabel(x.matricula))}</td>
          <td>${fmtDate(x.data)}</td>
          <td>${esc(x.turno)}</td>
          <td>${x.horas}h</td>
          <td>${esc(x.status)}</td>
        </tr>
      `).join('') || '<tr><td colspan="5">Nenhum extra aprovado ou realizado neste mês.</td></tr>';
      generatePDFWithHash({
        modulo: 'RH - Serviço Extraordinário',
        tipo: 'Folha Consolidada de Extras',
        numero: `FOLHA-EXTRA-${ym}`,
        titulo: `Relatório Mensal de Plantões Extras (${ym})`,
        responsavel: 'Diretoria de Recursos Humanos GCM',
        bodyHTML: `
          <p><strong>Competência:</strong> ${ym} | <strong>Total de Horas:</strong> ${extrasAprovHoras}h | <strong>Limite Individual:</strong> ${db.rh.limiteMensalExtraHoras}h</p>
          <table style="width:100%; border-collapse:collapse; margin-top:10px;" border="1" cellpadding="5">
            <thead><tr><th>Servidor</th><th>Data</th><th>Turno</th><th>Horas</th><th>Status</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        `
      });
    });

    // Atestados
    $('#btn-save-atestado').addEventListener('click', async () => {
      const matricula = $('#at-mat').value;
      const inicio = $('#at-inicio').value;
      const dias = parseInt($('#at-dias').value, 10) || 1;
      if (!matricula || !inicio) return toast('Selecione o servidor e a data de início.', 'warning');

      let arquivoNome = '';
      let arquivoData = '';
      const f = $('#at-file').files[0];
      if (f) {
        if (f.size > 2.5 * 1024 * 1024) return toast('Anexo muito grande (máx. 2,5 MB).', 'warning');
        arquivoNome = f.name;
        arquivoData = f.type.startsWith('image/') ? await resizeImageFile(f, 900, 0.78) : await fileToDataURL(f);
      }

      db.rh.atestados.unshift({
        id: uid('AT'),
        matricula,
        inicio,
        dias,
        retorno: addDaysISO(inicio, dias),
        cid: $('#at-cid').value.trim(),
        medico: $('#at-medico').value.trim(),
        obs: $('#at-obs').value.trim(),
        arquivoNome,
        arquivoData
      });
      state.drawers['drawer-rh-atestado'] = false;
      saveDB();
      toast('Atestado registrado.', 'success');
      renderCurrentModule();
    });

    $$('[data-view-file]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const a = db.rh.atestados.find((x) => x.id === b.dataset.viewFile);
        if (!a || !a.arquivoData) return;
        const isPdf = a.arquivoData.startsWith('data:application/pdf');
        const body = isPdf
          ? `<iframe src="${a.arquivoData}" style="width:100%; height:68vh; border:1px solid var(--border-color);"></iframe>`
          : `<img src="${a.arquivoData}" style="max-width:100%;">`;
        openModal(`Anexo de Atestado - ${a.arquivoNome}`, body, `<a class="btn btn-primary" href="${a.arquivoData}" download="${esc(a.arquivoNome || 'atestado')}">Baixar</a><button class="btn" onclick="window.__closeModal()">Fechar</button>`, true);
      });
    });

    $$('[data-pdf-atestado]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const a = db.rh.atestados.find((x) => x.id === b.dataset.pdfAtestado);
        if (!a) return;
        generatePDFWithHash({
          modulo: 'RH e Efetivo de Carreira',
          tipo: 'Registro de Atestado Médico',
          numero: a.id,
          titulo: `Comprovante de Afastamento Médico - ${officerLabel(a.matricula)}`,
          responsavel: 'RH - GCM Valparaíso',
          bodyHTML: `<p><strong>Servidor:</strong> ${esc(officerLabel(a.matricula))}</p><p><strong>Período:</strong> ${fmtDate(a.inicio)} até ${fmtDate(a.retorno)} (${a.dias} dia(s))</p><p><strong>CID:</strong> ${esc(a.cid || 'Não informado')} | <strong>Médico/CRM:</strong> ${esc(a.medico || '-')}</p><p><strong>Observações:</strong> ${esc(a.obs || '-')}</p>`
        });
      });
    });

    $$('[data-del-atestado]', root).forEach((b) => {
      b.addEventListener('click', () => {
        db.rh.atestados = db.rh.atestados.filter((x) => x.id !== b.dataset.delAtestado);
        saveDB();
        renderCurrentModule();
      });
    });

    // Toxicológico PDF
    $('#btn-save-tox').addEventListener('click', async () => {
      const matricula = $('#tox-mat').value;
      const laboratorio = $('#tox-lab').value.trim();
      const coleta = $('#tox-coleta').value;
      const validade = $('#tox-val').value;
      const file = $('#tox-pdf-file').files[0];

      if (!matricula || !laboratorio || !coleta || !validade) return toast('Preencha servidor, laboratório, coleta e validade.', 'warning');
      if (!file) return toast('Anexe obrigatoriamente o exame toxicológico digitalizado em PDF.', 'danger');
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return toast('O arquivo precisa estar em formato PDF (.pdf).', 'danger');
      if (file.size > 3.5 * 1024 * 1024) return toast('O arquivo PDF excede 3,5 MB.', 'warning');

      const arquivoData = await fileToDataURL(file);
      db.rh.toxicologicos.unshift({
        id: uid('TOX'),
        matricula,
        laboratorio,
        coleta,
        validade,
        arquivoNome: file.name,
        arquivoData,
        observacao: $('#tox-obs').value.trim()
      });
      state.drawers['drawer-rh-tox'] = false;
      saveDB();
      toast('Exame toxicológico em PDF anexado.', 'success');
      renderCurrentModule();
    });

    $$('[data-view-tox]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const t = db.rh.toxicologicos.find((x) => x.id === b.dataset.viewTox);
        if (!t || !t.arquivoData) return;
        openModal(
          `Exame Toxicológico Digitalizado - ${officerLabel(t.matricula)}`,
          `<iframe src="${t.arquivoData}" style="width:100%; height:70vh; border:1px solid var(--border-color);"></iframe>`,
          `<a class="btn btn-primary" href="${t.arquivoData}" download="${esc(t.arquivoNome || 'toxicologico.pdf')}">Baixar PDF</a><button class="btn" onclick="window.__closeModal()">Fechar</button>`,
          true
        );
      });
    });

    $$('[data-pdf-tox]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const t = db.rh.toxicologicos.find((x) => x.id === b.dataset.pdfTox);
        if (!t) return;
        generatePDFWithHash({
          modulo: 'RH e Efetivo de Carreira',
          tipo: 'Certidão de Exame Toxicológico',
          numero: t.id,
          titulo: `Certidão de Regularidade Toxicológica - ${officerLabel(t.matricula)}`,
          responsavel: 'RH - GCM Valparaíso',
          bodyHTML: `<p><strong>Servidor:</strong> ${esc(officerLabel(t.matricula))}</p><p><strong>Laboratório:</strong> ${esc(t.laboratorio)}</p><p><strong>Coleta:</strong> ${fmtDate(t.coleta)} | <strong>Validade:</strong> ${fmtDate(t.validade)}</p><p><strong>PDF Anexado:</strong> ${esc(t.arquivoNome || 'PENDENTE')}</p><p><strong>Observações:</strong> ${esc(t.observacao || '-')}</p>`
        });
      });
    });

    $$('[data-del-tox]', root).forEach((b) => {
      b.addEventListener('click', () => {
        db.rh.toxicologicos = db.rh.toxicologicos.filter((x) => x.id !== b.dataset.delTox);
        saveDB();
        renderCurrentModule();
      });
    });

    // Histórico
    $('#btn-save-hist').addEventListener('click', () => {
      const matricula = $('#hist-mat').value;
      if (!matricula) return toast('Selecione o servidor.', 'warning');
      db.rh.historico.unshift({
        id: uid('HIS'),
        matricula,
        tipo: $('#hist-tipo').value,
        inicio: $('#hist-ini').value,
        fim: $('#hist-fim').value,
        descricao: $('#hist-desc').value.trim()
      });
      state.drawers['drawer-rh-hist'] = false;
      saveDB();
      toast('Registro funcional salvo.', 'success');
      renderCurrentModule();
    });

    $$('[data-pdf-hist]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const h = db.rh.historico.find((x) => x.id === b.dataset.pdfHist);
        if (!h) return;
        generatePDFWithHash({
          modulo: 'RH e Efetivo de Carreira',
          tipo: h.tipo,
          numero: h.id,
          titulo: `Registro Funcional - ${officerLabel(h.matricula)}`,
          responsavel: 'RH - GCM Valparaíso',
          bodyHTML: `<p><strong>Servidor:</strong> ${esc(officerLabel(h.matricula))}</p><p><strong>Tipo:</strong> ${esc(h.tipo)}</p><p><strong>Período:</strong> ${fmtDate(h.inicio)} a ${fmtDate(h.fim)}</p><p><strong>Descrição:</strong> ${esc(h.descricao)}</p>`
        });
      });
    });

    $$('[data-del-hist]', root).forEach((b) => {
      b.addEventListener('click', () => {
        db.rh.historico = db.rh.historico.filter((x) => x.id !== b.dataset.delHist);
        saveDB();
        renderCurrentModule();
      });
    });
  }

  // =========================================================================
  // 5. ARMAMENTO, MUNIÇÃO E PORTE
  // =========================================================================
  function renderArmamento(root) {
    const armasDisponiveis = db.armamento.arsenal.filter((a) => a.status === 'Disponível');
    const cautelasPlantao = db.armamento.cautelas.filter((c) => c.plantao === state.selectedShift);
    const abertasPlantao = cautelasPlantao.filter((c) => c.status === 'Aberta');
    const fechadasPlantao = cautelasPlantao.filter((c) => c.status === 'Fechada');
    const pct = Math.min(100, Math.round((abertasPlantao.length / Math.max(1, state.shiftQuota)) * 100));

    const totalMunicao = db.armamento.municoes.reduce((acc, m) => acc + Number(m.estoqueAtual || 0), 0);
    const totalAcautelada = db.armamento.municoes.reduce((acc, m) => acc + Number(m.acautelado || 0), 0);
    const totalBaixada = db.armamento.municoes.reduce((acc, m) => acc + Number(m.baixado || 0), 0);

    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="plantao">Cautela por Plantão <span class="tab-count">${abertasPlantao.length}</span></button>
        <button class="folder-tab" data-subtab="arsenal">Arsenal e Estoque <span class="tab-count">${db.armamento.arsenal.length}</span></button>
        <button class="folder-tab" data-subtab="baixas">Baixas e Notas de Uso <span class="tab-count">${db.armamento.baixas.length}</span></button>
        <button class="folder-tab" data-subtab="porte">Porte de Arma <span class="tab-count">${db.armamento.portes.length}</span></button>
      </div>

      <!-- SUB-ABA 1: CAUTELA POR PLANTÃO -->
      <div class="subtab-pane" data-pane="plantao">
        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">Armas / Equip. Disponíveis</span>
            <span class="kpi-value">${armasDisponiveis.length}</span>
            <span class="kpi-sub">de ${db.armamento.arsenal.length} itens no arsenal</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Munição Disponível (Cofre)</span>
            <span class="kpi-value">${totalMunicao}</span>
            <span class="kpi-sub">${totalAcautelada} em cautela | ${totalBaixada} baixadas</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Plantão ${esc(state.selectedShift)} - Abertas</span>
            <span class="kpi-value">${abertasPlantao.length} / ${state.shiftQuota}</span>
            <span class="kpi-sub">${fechadasPlantao.length} fechamento(s) registrado(s)</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">Notas de Baixa / Uso</span>
            <span class="kpi-value">${db.armamento.baixas.length}</span>
            <span class="kpi-sub">Disparos, falhas ou avarias auditadas</span>
          </div>
        </div>

        <div class="shift-banner">
          <div style="flex:1; min-width:240px;">
            <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
              <strong>Plantão:</strong>
              <select class="form-control" id="arm-shift-select" style="width:auto;">
                ${['Alfa', 'Bravo', 'Charlie', 'Delta', 'Extra'].map((p) => `<option ${state.selectedShift === p ? 'selected' : ''}>${p}</option>`).join('')}
              </select>
              <label style="font-size:12px; color:var(--text-secondary);">Efetivo previsto:</label>
              <input type="number" min="1" max="100" class="form-control" id="arm-shift-quota" value="${state.shiftQuota}" style="width:76px;">
            </div>
            <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;"></div></div>
            <small style="color:var(--text-secondary);">${abertasPlantao.length} servidor(es) com armamento acautelado de ${state.shiftQuota} vagas previstas no Plantão ${esc(state.selectedShift)}.</small>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-sm" id="btn-pdf-resumo-plantao">Mapa do Plantão PDF + Hash</button>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-arm-cautela">+ Abrir Cautela</button>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title">Cautelas do Plantão ${esc(state.selectedShift)} (Início e Fechamento)</div>
          </div>

          <div class="form-drawer ${state.drawers['drawer-arm-cautela'] ? 'open' : ''}" id="drawer-arm-cautela">
            <div class="form-drawer-title">
              <span>Abertura de Cautela - Início de Plantão</span>
              <button class="btn btn-xs btn-ghost" data-toggle-drawer="drawer-arm-cautela">Fechar</button>
            </div>
            <div id="arm-officer-alert"></div>
            <div class="form-row">
              <div class="form-group"><label>Matrícula do Servidor (RH) *</label><select class="form-control" id="caut-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group">
                <label>Armamento / Equipamento Disponível *</label>
                <select class="form-control" id="caut-arma">
                  <option value="">Selecione do arsenal disponível (${armasDisponiveis.length})</option>
                  ${armasDisponiveis.map((a) => `<option value="${a.id}">${esc(a.tipo)} - ${esc(a.modelo)} [Série: ${esc(a.serie)}]</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label>Calibre da Munição *</label>
                <select class="form-control" id="caut-mun-id">
                  ${db.armamento.municoes.map((m) => `<option value="${m.id}">${esc(m.calibre)} (Disp: ${m.estoqueAtual})</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Qtd. Munições Entregues *</label><input type="number" min="0" class="form-control" id="caut-mun-qtd" value="34"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Carregadores</label><input type="number" min="0" class="form-control" id="caut-carreg" value="2"></div>
              <div class="form-group"><label>Acessórios / Colete</label><input type="text" class="form-control" id="caut-acess" placeholder="Ex: Colete III-A, Coldre, Algema"></div>
              <div class="form-group"><label>Observação de Abertura</label><input type="text" class="form-control" id="caut-obs" placeholder="Condição na retirada"></div>
            </div>
            <button class="btn btn-primary" id="btn-abrir-cautela">Registrar Abertura de Cautela</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Servidor (Matrícula)</th>
                  <th>Armamento / Série</th>
                  <th>Munições (Saída / Retorno / Baixa)</th>
                  <th>Abertura / Fechamento</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${cautelasPlantao.map((c) => `
                  <tr>
                    <td><strong>${esc(officerLabel(c.matricula))}</strong><br><small style="color:var(--text-muted);">${esc(c.acessorios || '')}</small></td>
                    <td>${esc(c.armaDesc)}<br><small style="color:var(--text-muted);">${c.carregadores} carregador(es)</small></td>
                    <td>
                      Saída: <strong>${c.municaoSaida}</strong> (${esc(c.calibre)})<br>
                      ${c.status === 'Fechada'
                        ? `Retorno: <strong>${c.municaoRetorno}</strong> ${c.municaoBaixa > 0 ? `<span class="badge badge-danger">Baixa: -${c.municaoBaixa}</span>` : '<span class="badge badge-success">Conferido</span>'}`
                        : '<small style="color:var(--text-muted);">Em uso no plantão</small>'}
                    </td>
                    <td>Início: ${esc(c.aberturaEm)}<br>${c.fechamentoEm ? 'Fim: ' + esc(c.fechamentoEm) : '-'}</td>
                    <td><span class="badge ${c.status === 'Aberta' ? 'badge-warning' : 'badge-success'}">${esc(c.status)}</span></td>
                    <td style="white-space:nowrap;">
                      ${c.status === 'Aberta' ? `<button class="btn btn-xs btn-secondary" data-fechar-cautela="${c.id}">Fechar / Devolver</button>` : ''}
                      <button class="btn btn-xs btn-primary" data-pdf-cautela="${c.id}">Termo PDF + Hash</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhuma cautela aberta neste plantão.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- SUB-ABA 2: ARSENAL & ESTOQUE -->
      <div class="subtab-pane" data-pane="arsenal">
        <div class="grid-2">
          <div class="card">
            <div class="card-header"><div class="card-title">Cadastrar Armamento / Equipamento</div></div>
            <div class="form-row">
              <div class="form-group">
                <label>Tipo</label>
                <select class="form-control" id="ars-tipo">
                  <option>Pistola</option><option>Espingarda Cal. 12</option><option>Carabina</option><option>IMPO / DEC</option><option>Colete Balístico</option><option>Espargidor / Gás</option>
                </select>
              </div>
              <div class="form-group"><label>Modelo *</label><input type="text" class="form-control" id="ars-modelo" placeholder="Ex: Taurus TS9 9mm"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Calibre</label><input type="text" class="form-control" id="ars-cal" placeholder="Ex: 9mm"></div>
              <div class="form-group"><label>Nº de Série *</label><input type="text" class="form-control" id="ars-serie" placeholder="Ex: TS9-VAL-0010"></div>
              <div class="form-group"><label>Tombo</label><input type="text" class="form-control" id="ars-tombo" placeholder="PAT-ARM-010"></div>
            </div>
            <button class="btn btn-primary" id="btn-add-arsenal">Adicionar ao Arsenal</button>
          </div>

          <div class="card">
            <div class="card-header"><div class="card-title">Estoque de Munições</div></div>
            <div class="form-row">
              <div class="form-group">
                <label>Calibre</label>
                <select class="form-control" id="mun-add-id">
                  ${db.armamento.municoes.map((m) => `<option value="${m.id}">${esc(m.calibre)} (Atual: ${m.estoqueAtual})</option>`).join('')}
                </select>
              </div>
              <div class="form-group"><label>Qtd. Entrada</label><input type="number" min="1" class="form-control" id="mun-add-qtd" value="100"></div>
            </div>
            <button class="btn btn-primary" id="btn-add-municao">Registrar Entrada</button>
            <div class="table-wrap" style="margin-top:12px;">
              <table>
                <thead><tr><th>Calibre</th><th>Disponível</th><th>Em Cautela</th><th>Baixadas</th></tr></thead>
                <tbody>
                  ${db.armamento.municoes.map((m) => `
                    <tr>
                      <td><strong>${esc(m.calibre)}</strong></td>
                      <td><span class="badge badge-success">${m.estoqueAtual}</span></td>
                      <td><span class="badge badge-warning">${m.acautelado}</span></td>
                      <td><span class="badge badge-danger">${m.baixado}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-header"><div class="card-title">Inventário do Arsenal (${db.armamento.arsenal.length})</div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Tipo</th><th>Modelo</th><th>Calibre</th><th>Nº Série</th><th>Tombo</th><th>Status</th><th>Ação</th></tr></thead>
              <tbody>
                ${db.armamento.arsenal.map((a) => `
                  <tr>
                    <td>${esc(a.tipo)}</td>
                    <td><strong>${esc(a.modelo)}</strong></td>
                    <td>${esc(a.calibre)}</td>
                    <td><code>${esc(a.serie)}</code></td>
                    <td>${esc(a.tombo)}</td>
                    <td><span class="badge ${a.status === 'Disponível' ? 'badge-success' : a.status === 'Acautelada' ? 'badge-warning' : 'badge-danger'}">${esc(a.status)}</span></td>
                    <td><button class="btn btn-xs btn-danger" data-del-arma="${a.id}" ${a.status === 'Acautelada' ? 'disabled' : ''}>Excluir</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- SUB-ABA 3: BAIXAS -->
      <div class="subtab-pane" data-pane="baixas">
        <div class="card">
          <div class="card-header"><div class="card-title">Auditoria de Baixas de Munição e Ocorrências com Armamento</div></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Data / Plantão</th><th>Servidor</th><th>Armamento / Calibre</th><th>Baixa</th><th>Motivo / BO-RO</th><th>Nota Justificativa</th><th>PDF</th></tr></thead>
              <tbody>
                ${db.armamento.baixas.map((b) => `
                  <tr>
                    <td>${esc(b.data)}<br><small style="color:var(--text-muted);">Plantão ${esc(b.plantao)}</small></td>
                    <td><strong>${esc(officerLabel(b.matricula))}</strong></td>
                    <td>${esc(b.armaDesc)}<br><small style="color:var(--text-muted);">${esc(b.calibre)}</small></td>
                    <td><span class="badge badge-danger">-${b.qtdBaixada} un.</span></td>
                    <td><strong>${esc(b.motivo)}</strong><br><small>BO/RO: ${esc(b.numeroOcorrencia)}</small></td>
                    <td>${esc(b.nota)}</td>
                    <td><button class="btn btn-xs btn-primary" data-pdf-baixa="${b.id}">Nota PDF + Hash</button></td>
                  </tr>
                `).join('') || '<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">Nenhuma baixa registrada.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- SUB-ABA 4: PORTE -->
      <div class="subtab-pane" data-pane="porte">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Controle de Porte de Arma (Integrado ao Toxicológico do RH)</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-arm-porte">+ Cadastrar Porte</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-arm-porte'] ? 'open' : ''}" id="drawer-arm-porte">
            <div class="form-row">
              <div class="form-group"><label>Servidor (Matrícula) *</label><select class="form-control" id="porte-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Nº Porte / SINARM *</label><input type="text" class="form-control" id="porte-num" placeholder="SINARM-GO-2026-..."></div>
              <div class="form-group"><label>Categoria</label><select class="form-control" id="porte-cat"><option>Porte Funcional Institucional</option><option>Porte em Serviço</option><option>Porte Integral 24h</option></select></div>
              <div class="form-group"><label>Emissão</label><input type="date" class="form-control" id="porte-emi" value="${todayISO()}"></div>
              <div class="form-group"><label>Validade *</label><input type="date" class="form-control" id="porte-val" value="${addDaysISO(todayISO(), 730)}"></div>
            </div>
            <button class="btn btn-primary" id="btn-save-porte">Salvar Porte</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Servidor</th><th>Nº Porte / Categoria</th><th>Validade</th><th>Toxicológico (RH)</th><th>Situação</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.armamento.portes.map((p) => {
                  const tox = getOfficerToxStatus(p.matricula);
                  const d = daysUntil(p.validade);
                  const ok = (d === null || d >= 0) && tox.code === 'valido';
                  return `
                    <tr>
                      <td><strong>${esc(officerLabel(p.matricula))}</strong></td>
                      <td><strong>${esc(p.numeroPorte)}</strong><br><small style="color:var(--text-muted);">${esc(p.categoria)}</small></td>
                      <td>${fmtDate(p.validade)} ${d !== null ? `<br><small>(${d >= 0 ? d + ' dias' : 'Vencido'})</small>` : ''}</td>
                      <td><span class="badge ${tox.badge}">${esc(tox.label)}</span></td>
                      <td><span class="badge ${ok ? 'badge-success' : 'badge-warning'}">${ok ? 'Apto' : 'Pendência'}</span></td>
                      <td style="white-space:nowrap;">
                        <button class="btn btn-xs btn-primary" data-pdf-porte="${p.id}">Certidão + Hash</button>
                        <button class="btn btn-xs btn-danger" data-del-porte="${p.id}">Excluir</button>
                      </td>
                    </tr>
                  `;
                }).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhum porte cadastrado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('armamento', root);
    bindDrawers(root);

    $('#arm-shift-select').addEventListener('change', (e) => { state.selectedShift = e.target.value; renderCurrentModule(); });
    $('#arm-shift-quota').addEventListener('change', (e) => { state.shiftQuota = Math.max(1, parseInt(e.target.value, 10) || 16); renderCurrentModule(); });

    $('#caut-mat').addEventListener('change', (e) => {
      const mat = e.target.value;
      const box = $('#arm-officer-alert');
      if (!mat) { box.innerHTML = ''; return; }
      const tox = getOfficerToxStatus(mat);
      const porte = db.armamento.portes.find((p) => p.matricula === mat);
      const msgs = [];
      if (tox.code !== 'valido') msgs.push(`Toxicológico no RH: <strong>${esc(tox.label)}</strong>`);
      if (!porte) msgs.push('Sem registro de Porte na aba Porte de Arma.');
      box.innerHTML = msgs.length
        ? `<div class="notice-bar warn"><div><strong>Atenção (${esc(mat)}):</strong> ${msgs.join(' | ')}</div></div>`
        : `<div class="notice-bar success"><div><strong>Matrícula ${esc(mat)} Regular:</strong> Toxicológico PDF válido e Porte ativo (${esc(porte.numeroPorte)}).</div></div>`;
    });

    $('#btn-abrir-cautela').addEventListener('click', () => {
      const matricula = $('#caut-mat').value;
      const armaId = $('#caut-arma').value;
      const munId = $('#caut-mun-id').value;
      const munQtd = Math.max(0, parseInt($('#caut-mun-qtd').value, 10) || 0);
      const carreg = Math.max(0, parseInt($('#caut-carreg').value, 10) || 0);

      if (!matricula || !armaId) return toast('Selecione a matrícula e o armamento disponível.', 'warning');
      const arma = db.armamento.arsenal.find((a) => a.id === armaId && a.status === 'Disponível');
      if (!arma) return toast('Armamento não está disponível.', 'danger');
      const mun = db.armamento.municoes.find((m) => m.id === munId);
      if (mun && munQtd > mun.estoqueAtual) return toast(`Estoque insuficiente (${mun.estoqueAtual} disponíveis).`, 'danger');

      arma.status = 'Acautelada';
      if (mun) { mun.estoqueAtual -= munQtd; mun.acautelado += munQtd; }

      db.armamento.cautelas.unshift({
        id: uid('CAUT'),
        plantao: state.selectedShift,
        matricula,
        armaId: arma.id,
        armaDesc: `${arma.tipo} ${arma.modelo} (Série: ${arma.serie})`,
        munId: mun ? mun.id : '',
        calibre: mun ? mun.calibre : 'N/A',
        municaoSaida: munQtd,
        municaoRetorno: null,
        municaoBaixa: 0,
        carregadores: carreg,
        acessorios: $('#caut-acess').value.trim(),
        obsAbertura: $('#caut-obs').value.trim(),
        aberturaEm: nowBR(),
        fechamentoEm: null,
        status: 'Aberta',
        notaBaixa: null
      });
      state.drawers['drawer-arm-cautela'] = false;
      saveDB();
      toast(`Cautela aberta para ${matricula}.`, 'success');
      renderCurrentModule();
    });

    $$('[data-fechar-cautela]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = db.armamento.cautelas.find((x) => x.id === btn.dataset.fecharCautela);
        if (!c) return;
        const body = `
          <div class="notice-bar">
            <div>
              <strong>Servidor:</strong> ${esc(officerLabel(c.matricula))} | <strong>Plantão:</strong> ${esc(c.plantao)}<br>
              <strong>Armamento:</strong> ${esc(c.armaDesc)}<br>
              <strong>Munições entregues na abertura:</strong> ${c.municaoSaida} (${esc(c.calibre)})
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Qtd. Munições Devolvidas *</label>
              <input type="number" min="0" max="${c.municaoSaida}" class="form-control" id="fech-mun-ret" value="${c.municaoSaida}">
            </div>
            <div class="form-group">
              <label>Estado do Armamento *</label>
              <select class="form-control" id="fech-cond">
                <option value="Integro">Íntegro / Sem alteração</option>
                <option value="Avaria">Com Avaria / Defeito</option>
                <option value="Apreendido">Retido / Apreendido em Ocorrência</option>
              </select>
            </div>
          </div>
          <div id="fech-baixa-box" style="display:none; border:1px solid var(--danger-border); background:var(--danger-bg); padding:13px; border-radius:6px; margin-top:8px;">
            <div style="font-weight:700; color:var(--danger); margin-bottom:8px;">
              NOTA OBRIGATÓRIA PARA BAIXA EXATA (<span id="fech-diff-label">0</span> un.)
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Motivo *</label>
                <select class="form-control" id="fech-motivo">
                  <option>Disparo em Ocorrência Operacional</option>
                  <option>Disparo Acidental / Incidente</option>
                  <option>Erro / Falha de Munição (Negou Fogo)</option>
                  <option>Extravio / Perda</option>
                  <option>Avaria / Dano no Armamento</option>
                </select>
              </div>
              <div class="form-group"><label>Nº BO / RO / Termo *</label><input type="text" class="form-control" id="fech-bo" placeholder="Ex: RO-2026-0452"></div>
            </div>
            <div class="form-group">
              <label>Nota Explicativa do Servidor *</label>
              <textarea class="form-control" id="fech-nota" placeholder="Informe detalhadamente o motivo do consumo, erro ou avaria para baixa exata..."></textarea>
            </div>
          </div>
        `;
        const footer = `<button class="btn" onclick="window.__closeModal()">Cancelar</button><button class="btn btn-primary" id="btn-confirmar-fechamento">Confirmar Fechamento</button>`;
        openModal('Fechamento de Cautela - Fim de Plantão', body, footer);

        const checkDiff = () => {
          const ret = Math.max(0, Math.min(c.municaoSaida, parseInt($('#fech-mun-ret').value, 10) || 0));
          const diff = c.municaoSaida - ret;
          const cond = $('#fech-cond').value;
          $('#fech-baixa-box').style.display = (diff > 0 || cond !== 'Integro') ? 'block' : 'none';
          $('#fech-diff-label').textContent = diff;
        };
        $('#fech-mun-ret').addEventListener('input', checkDiff);
        $('#fech-cond').addEventListener('change', checkDiff);

        $('#btn-confirmar-fechamento').addEventListener('click', () => {
          const ret = parseInt($('#fech-mun-ret').value, 10);
          if (isNaN(ret) || ret < 0 || ret > c.municaoSaida) return toast(`Informe entre 0 e ${c.municaoSaida}.`, 'danger');
          const diff = c.municaoSaida - ret;
          const cond = $('#fech-cond').value;
          let baixaObj = null;
          if (diff > 0 || cond !== 'Integro') {
            const bo = $('#fech-bo').value.trim();
            const nota = $('#fech-nota').value.trim();
            if (!bo || !nota) return toast('Preencha o Nº do BO/RO e a Nota Explicativa para efetuar a baixa.', 'danger');
            baixaObj = {
              id: uid('BAIXA'),
              cautelaId: c.id,
              data: nowBR(),
              plantao: c.plantao,
              matricula: c.matricula,
              armaDesc: c.armaDesc,
              calibre: c.calibre,
              qtdBaixada: diff,
              condicaoArma: cond,
              motivo: $('#fech-motivo').value,
              numeroOcorrencia: bo,
              nota
            };
            db.armamento.baixas.unshift(baixaObj);
          }
          const arma = db.armamento.arsenal.find((a) => a.id === c.armaId);
          if (arma) arma.status = cond === 'Integro' ? 'Disponível' : cond === 'Avaria' ? 'Manutenção' : 'Apreendida';
          const mun = db.armamento.municoes.find((m) => m.id === c.munId);
          if (mun) {
            mun.acautelado = Math.max(0, mun.acautelado - c.municaoSaida);
            mun.estoqueAtual += ret;
            mun.baixado += diff;
          }
          c.municaoRetorno = ret;
          c.municaoBaixa = diff;
          c.condicaoRetorno = cond;
          c.notaBaixa = baixaObj;
          c.fechamentoEm = nowBR();
          c.status = 'Fechada';
          saveDB();
          closeModal();
          toast('Cautela fechada e estoque atualizado.', 'success');
          renderCurrentModule();
        });
      });
    });

    $$('[data-pdf-cautela]', root).forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = db.armamento.cautelas.find((x) => x.id === btn.dataset.pdfCautela);
        if (!c) return;
        const baixaHTML = c.notaBaixa
          ? `<div style="border:1.5px solid #000; padding:10px; margin-top:12px;"><strong>NOTA DE BAIXA / OCORRÊNCIA:</strong><br>Motivo: ${esc(c.notaBaixa.motivo)} | Nº BO/RO: ${esc(c.notaBaixa.numeroOcorrencia)} | Baixa: ${c.notaBaixa.qtdBaixada} un.<br>Relato: ${esc(c.notaBaixa.nota)}</div>`
          : '';
        generatePDFWithHash({
          modulo: 'Armamento, Munição e Porte',
          tipo: c.status === 'Fechada' ? 'Termo de Cautela e Fechamento' : 'Termo de Abertura de Cautela',
          numero: c.id,
          titulo: `Termo de Cautela de Armamento - Plantão ${c.plantao}`,
          responsavel: `Reserva de Armamento / ${officerLabel(c.matricula)}`,
          bodyHTML: `
            <table style="width:100%; border-collapse:collapse;" border="1" cellpadding="6">
              <tr><td><strong>Servidor:</strong></td><td>${esc(officerLabel(c.matricula))}</td></tr>
              <tr><td><strong>Plantão:</strong></td><td>${esc(c.plantao)}</td></tr>
              <tr><td><strong>Armamento:</strong></td><td>${esc(c.armaDesc)}</td></tr>
              <tr><td><strong>Carregadores / Acessórios:</strong></td><td>${c.carregadores} | ${esc(c.acessorios || '-')}</td></tr>
              <tr><td><strong>Abertura:</strong></td><td>${c.municaoSaida} un. (${esc(c.calibre)}) - ${esc(c.aberturaEm)}</td></tr>
              <tr><td><strong>Fechamento:</strong></td><td>${c.status === 'Fechada' ? `${c.municaoRetorno} devolvida(s) | ${c.municaoBaixa} baixada(s) - ${esc(c.fechamentoEm)}` : 'EM ABERTO'}</td></tr>
            </table>${baixaHTML}
          `
        });
      });
    });

    $('#btn-pdf-resumo-plantao').addEventListener('click', () => {
      const rows = cautelasPlantao.map((c) => `
        <tr><td>${esc(officerLabel(c.matricula))}</td><td>${esc(c.armaDesc)}</td><td>${c.municaoSaida} / ${c.municaoRetorno ?? '-'} / ${c.municaoBaixa}</td><td>${esc(c.status)}</td></tr>
      `).join('') || '<tr><td colspan="4">Sem registros</td></tr>';
      generatePDFWithHash({
        modulo: 'Armamento, Munição e Porte',
        tipo: 'Mapa de Cautela de Plantão',
        numero: `MAPA-${state.selectedShift.toUpperCase()}-${todayISO()}`,
        titulo: `Mapa de Cautela - Plantão ${state.selectedShift}`,
        responsavel: 'Chefe de Plantão / Reserva de Armamento',
        bodyHTML: `
          <p><strong>Efetivo Previsto:</strong> ${state.shiftQuota} | <strong>Abertas:</strong> ${abertasPlantao.length} | <strong>Fechadas:</strong> ${fechadasPlantao.length}</p>
          <table style="width:100%; border-collapse:collapse; margin-top:10px;" border="1" cellpadding="5">
            <thead><tr><th>Servidor</th><th>Armamento</th><th>Munição (Saída/Ret/Baixa)</th><th>Status</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        `
      });
    });

    $('#btn-add-arsenal').addEventListener('click', () => {
      const modelo = $('#ars-modelo').value.trim();
      const serie = $('#ars-serie').value.trim().toUpperCase();
      if (!modelo || !serie) return toast('Informe Modelo e Número de Série.', 'warning');
      db.armamento.arsenal.push({ id: uid('ARM'), tipo: $('#ars-tipo').value, modelo, calibre: $('#ars-cal').value.trim() || 'N/A', serie, tombo: $('#ars-tombo').value.trim() || 'S/N', status: 'Disponível' });
      saveDB(); toast('Item adicionado ao arsenal.', 'success'); renderCurrentModule();
    });

    $('#btn-add-municao').addEventListener('click', () => {
      const m = db.armamento.municoes.find((x) => x.id === $('#mun-add-id').value);
      const qtd = parseInt($('#mun-add-qtd').value, 10) || 0;
      if (!m || qtd <= 0) return toast('Informe quantidade válida.', 'warning');
      m.estoqueAtual += qtd; saveDB(); toast(`+${qtd} munições registradas no estoque.`, 'success'); renderCurrentModule();
    });

    $$('[data-del-arma]', root).forEach((b) => {
      b.addEventListener('click', () => { db.armamento.arsenal = db.armamento.arsenal.filter((x) => x.id !== b.dataset.delArma); saveDB(); renderCurrentModule(); });
    });

    $$('[data-pdf-baixa]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const bx = db.armamento.baixas.find((x) => x.id === b.dataset.pdfBaixa);
        if (!bx) return;
        generatePDFWithHash({
          modulo: 'Armamento, Munição e Porte',
          tipo: 'Nota de Baixa de Munição / Armamento',
          numero: bx.id,
          titulo: `Nota Oficial de Baixa - ${bx.motivo}`,
          responsavel: officerLabel(bx.matricula),
          bodyHTML: `<p><strong>Servidor:</strong> ${esc(officerLabel(bx.matricula))} | <strong>Plantão:</strong> ${esc(bx.plantao)} | <strong>Data:</strong> ${esc(bx.data)}</p><p><strong>Armamento:</strong> ${esc(bx.armaDesc)} | <strong>Calibre:</strong> ${esc(bx.calibre)}</p><p><strong>Quantidade Baixada:</strong> ${bx.qtdBaixada} un. | <strong>BO/RO:</strong> ${esc(bx.numeroOcorrencia)}</p><hr><p><strong>Nota Circunstanciada:</strong><br>${esc(bx.nota)}</p>`
        });
      });
    });

    $('#btn-save-porte').addEventListener('click', () => {
      const matricula = $('#porte-mat').value;
      const numeroPorte = $('#porte-num').value.trim();
      const validade = $('#porte-val').value;
      if (!matricula || !numeroPorte || !validade) return toast('Preencha matrícula, nº do porte e validade.', 'warning');
      db.armamento.portes.unshift({ id: uid('PRT'), matricula, numeroPorte, categoria: $('#porte-cat').value, emissao: $('#porte-emi').value, validade, status: 'Ativo' });
      state.drawers['drawer-arm-porte'] = false; saveDB(); toast('Porte salvo.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-porte]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const p = db.armamento.portes.find((x) => x.id === b.dataset.pdfPorte);
        if (!p) return;
        const tox = getOfficerToxStatus(p.matricula);
        generatePDFWithHash({
          modulo: 'Armamento, Munição e Porte',
          tipo: 'Certidão de Porte de Arma',
          numero: p.numeroPorte,
          titulo: `Declaração de Porte - ${officerLabel(p.matricula)}`,
          responsavel: 'Divisão de Armamento e Porte GCM',
          bodyHTML: `<p><strong>Servidor:</strong> ${esc(officerLabel(p.matricula))}</p><p><strong>Nº Porte:</strong> ${esc(p.numeroPorte)} (${esc(p.categoria)})</p><p><strong>Emissão:</strong> ${fmtDate(p.emissao)} | <strong>Validade:</strong> ${fmtDate(p.validade)}</p><p><strong>Toxicológico (RH):</strong> ${esc(tox.label)}</p>`
        });
      });
    });

    $$('[data-del-porte]', root).forEach((b) => {
      b.addEventListener('click', () => { db.armamento.portes = db.armamento.portes.filter((x) => x.id !== b.dataset.delPorte); saveDB(); renderCurrentModule(); });
    });
  }

  // =========================================================================
  // 6. PATRIMÔNIO
  // =========================================================================
  function renderPatrimonio(root) {
    const valorTotal = db.patrimonio.bens.filter((b) => b.status !== 'Baixado').reduce((acc, b) => acc + Number(b.valor || 0), 0);
    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="bens">Bens Tombados <span class="tab-count">${db.patrimonio.bens.length}</span></button>
        <button class="folder-tab" data-subtab="mov">Movimentação de Carga <span class="tab-count">${db.patrimonio.movimentacoes.length}</span></button>
        <button class="folder-tab" data-subtab="manut">Manutenção e Baixas <span class="tab-count">${db.patrimonio.manutencoes.length}</span></button>
      </div>

      <div class="subtab-pane" data-pane="bens">
        <div class="kpi-grid">
          <div class="kpi-card"><span class="kpi-label">Bens Ativos</span><span class="kpi-value">${db.patrimonio.bens.filter((b) => b.status === 'Ativo').length}</span></div>
          <div class="kpi-card"><span class="kpi-label">Valor Estimado</span><span class="kpi-value">R$ ${valorTotal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span></div>
          <div class="kpi-card"><span class="kpi-label">Em Manutenção</span><span class="kpi-value">${db.patrimonio.bens.filter((b) => b.status === 'Manutenção').length}</span></div>
        </div>
        <div class="card">
          <div class="card-header">
            <div class="card-title">Inventário Patrimonial</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-pat-bem">+ Tombar Bem</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-pat-bem'] ? 'open' : ''}" id="drawer-pat-bem">
            <div class="form-row">
              <div class="form-group"><label>Nº de Tombo *</label><input type="text" class="form-control" id="pat-tombo" value="GCM-PAT-${String(db.patrimonio.bens.length + 1).padStart(4, '0')}"></div>
              <div class="form-group"><label>Descrição *</label><input type="text" class="form-control" id="pat-desc" placeholder="Descrição do bem"></div>
              <div class="form-group"><label>Categoria</label><select class="form-control" id="pat-cat"><option>Comunicação</option><option>Informática</option><option>Mobiliário</option><option>Equipamento Tático</option><option>Viatura / Acessório</option><option>Outros</option></select></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Setor</label><input type="text" class="form-control" id="pat-setor" placeholder="Sede CCO / Gabinete"></div>
              <div class="form-group"><label>Responsável (Matrícula)</label><select class="form-control" id="pat-resp">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Estado</label><select class="form-control" id="pat-est"><option>Novo</option><option>Bom</option><option>Regular</option><option>Inservível</option></select></div>
              <div class="form-group"><label>Valor (R$)</label><input type="number" step="0.01" class="form-control" id="pat-val" value="0"></div>
            </div>
            <button class="btn btn-primary" id="btn-save-pat">Salvar Bem</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Tombo</th><th>Descrição / Categoria</th><th>Setor / Responsável</th><th>Estado / Status</th><th>Valor</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.patrimonio.bens.map((b) => `
                  <tr>
                    <td><strong>${esc(b.tombo)}</strong></td>
                    <td>${esc(b.descricao)}<br><small style="color:var(--text-muted);">${esc(b.categoria)}</small></td>
                    <td>${esc(b.setor)}<br><small style="color:var(--text-muted);">${esc(officerLabel(b.responsavelMatricula))}</small></td>
                    <td><span class="badge ${b.status === 'Ativo' ? 'badge-success' : b.status === 'Manutenção' ? 'badge-warning' : 'badge-danger'}">${esc(b.estado)} | ${esc(b.status)}</span></td>
                    <td>R$ ${Number(b.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-pat="${b.id}">Termo PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-pat="${b.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="mov">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Movimentações e Termos de Carga</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-pat-mov">+ Transferir Bem</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-pat-mov'] ? 'open' : ''}" id="drawer-pat-mov">
            <div class="form-row">
              <div class="form-group"><label>Bem *</label><select class="form-control" id="mov-bem">${db.patrimonio.bens.map((b) => `<option value="${b.id}">${esc(b.tombo)} - ${esc(b.descricao)}</option>`).join('')}</select></div>
              <div class="form-group"><label>Novo Setor *</label><input type="text" class="form-control" id="mov-setor" placeholder="Setor destino"></div>
              <div class="form-group"><label>Novo Responsável *</label><select class="form-control" id="mov-resp">${officerOptionsHTML()}</select></div>
            </div>
            <div class="form-group"><label>Motivo</label><input type="text" class="form-control" id="mov-obs" placeholder="Motivo da movimentação"></div>
            <button class="btn btn-primary" id="btn-save-mov">Registrar Transferência</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Data</th><th>Bem</th><th>Novo Setor</th><th>Responsável</th><th>Motivo</th><th>PDF</th></tr></thead>
              <tbody>
                ${db.patrimonio.movimentacoes.map((m) => `
                  <tr>
                    <td>${esc(m.data)}</td>
                    <td><strong>${esc(m.bemDesc)}</strong></td>
                    <td>${esc(m.setorDestino)}</td>
                    <td>${esc(officerLabel(m.responsavelMatricula))}</td>
                    <td>${esc(m.motivo)}</td>
                    <td><button class="btn btn-xs btn-primary" data-pdf-mov="${m.id}">Termo + Hash</button></td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhuma movimentação registrada.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="manut">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Manutenção e Baixas Patrimoniais</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-pat-man">+ Nova Ocorrência</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-pat-man'] ? 'open' : ''}" id="drawer-pat-man">
            <div class="form-row">
              <div class="form-group"><label>Bem *</label><select class="form-control" id="man-bem">${db.patrimonio.bens.map((b) => `<option value="${b.id}">${esc(b.tombo)} - ${esc(b.descricao)}</option>`).join('')}</select></div>
              <div class="form-group"><label>Ação</label><select class="form-control" id="man-tipo"><option value="Manutenção">Enviar para Manutenção</option><option value="Ativo">Retorno de Manutenção</option><option value="Baixado">Baixa Patrimonial Definitiva</option></select></div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="man-data" value="${todayISO()}"></div>
            </div>
            <div class="form-group"><label>Laudo / Justificativa *</label><textarea class="form-control" id="man-just" placeholder="Detalhes da manutenção ou baixa"></textarea></div>
            <button class="btn btn-primary" id="btn-save-man">Registrar</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Data</th><th>Bem</th><th>Ação</th><th>Justificativa</th><th>PDF</th></tr></thead>
              <tbody>
                ${db.patrimonio.manutencoes.map((m) => `
                  <tr>
                    <td>${fmtDate(m.data)}</td>
                    <td><strong>${esc(m.bemDesc)}</strong></td>
                    <td><span class="badge ${m.tipo === 'Baixado' ? 'badge-danger' : 'badge-warning'}">${esc(m.tipo)}</span></td>
                    <td>${esc(m.justificativa)}</td>
                    <td><button class="btn btn-xs btn-primary" data-pdf-man="${m.id}">PDF + Hash</button></td>
                  </tr>
                `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhum registro lançado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('patrimonio', root);
    bindDrawers(root);

    $('#btn-save-pat').addEventListener('click', () => {
      const tombo = $('#pat-tombo').value.trim(), descricao = $('#pat-desc').value.trim();
      if (!tombo || !descricao) return toast('Informe Tombo e Descrição.', 'warning');
      db.patrimonio.bens.unshift({ id: uid('PAT'), tombo, descricao, categoria: $('#pat-cat').value, setor: $('#pat-setor').value.trim() || 'Sede GCM', responsavelMatricula: $('#pat-resp').value, estado: $('#pat-est').value, valor: parseFloat($('#pat-val').value) || 0, dataAquisicao: todayISO(), status: 'Ativo' });
      state.drawers['drawer-pat-bem'] = false; saveDB(); toast('Bem tombado.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-pat]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const item = db.patrimonio.bens.find((x) => x.id === b.dataset.pdfPat);
        if (!item) return;
        generatePDFWithHash({
          modulo: 'Gestão de Patrimônio', tipo: 'Termo de Carga Patrimonial', numero: item.tombo,
          titulo: `Termo de Responsabilidade - ${item.tombo}`, responsavel: officerLabel(item.responsavelMatricula),
          bodyHTML: `<p><strong>Tombo:</strong> ${esc(item.tombo)}<br><strong>Descrição:</strong> ${esc(item.descricao)} (${esc(item.categoria)})<br><strong>Setor:</strong> ${esc(item.setor)}<br><strong>Responsável:</strong> ${esc(officerLabel(item.responsavelMatricula))}<br><strong>Estado:</strong> ${esc(item.estado)} | <strong>Valor:</strong> R$ ${Number(item.valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>`
        });
      });
    });

    $$('[data-del-pat]', root).forEach((b) => { b.addEventListener('click', () => { db.patrimonio.bens = db.patrimonio.bens.filter((x) => x.id !== b.dataset.delPat); saveDB(); renderCurrentModule(); }); });

    $('#btn-save-mov').addEventListener('click', () => {
      const bemId = $('#mov-bem').value, setor = $('#mov-setor').value.trim(), resp = $('#mov-resp').value;
      if (!bemId || !setor || !resp) return toast('Preencha bem, setor e responsável.', 'warning');
      const bem = db.patrimonio.bens.find((x) => x.id === bemId);
      if (bem) {
        bem.setor = setor; bem.responsavelMatricula = resp;
        db.patrimonio.movimentacoes.unshift({ id: uid('MOV'), data: nowBR(), bemId, bemDesc: `${bem.tombo} - ${bem.descricao}`, setorDestino: setor, responsavelMatricula: resp, motivo: $('#mov-obs').value.trim() || 'Transferência interna' });
        state.drawers['drawer-pat-mov'] = false; saveDB(); toast('Transferência registrada.', 'success'); renderCurrentModule();
      }
    });

    $$('[data-pdf-mov]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const m = db.patrimonio.movimentacoes.find((x) => x.id === b.dataset.pdfMov);
        if (!m) return;
        generatePDFWithHash({
          modulo: 'Gestão de Patrimônio', tipo: 'Termo de Transferência de Carga', numero: m.id,
          titulo: `Transferência Patrimonial - ${m.bemDesc}`, responsavel: officerLabel(m.responsavelMatricula),
          bodyHTML: `<p><strong>Bem:</strong> ${esc(m.bemDesc)}<br><strong>Data:</strong> ${esc(m.data)}<br><strong>Novo Setor:</strong> ${esc(m.setorDestino)}<br><strong>Responsável:</strong> ${esc(officerLabel(m.responsavelMatricula))}<br><strong>Motivo:</strong> ${esc(m.motivo)}</p>`
        });
      });
    });

    $('#btn-save-man').addEventListener('click', () => {
      const bemId = $('#man-bem').value, tipo = $('#man-tipo').value, just = $('#man-just').value.trim();
      if (!bemId || !just) return toast('Informe o bem e a justificativa.', 'warning');
      const bem = db.patrimonio.bens.find((x) => x.id === bemId);
      if (bem) {
        bem.status = tipo;
        db.patrimonio.manutencoes.unshift({ id: uid('MAN'), data: $('#man-data').value, bemDesc: `${bem.tombo} - ${bem.descricao}`, tipo, justificativa: just });
        state.drawers['drawer-pat-man'] = false; saveDB(); toast('Registro patrimonial atualizado.', 'success'); renderCurrentModule();
      }
    });

    $$('[data-pdf-man]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const m = db.patrimonio.manutencoes.find((x) => x.id === b.dataset.pdfMan);
        if (!m) return;
        generatePDFWithHash({
          modulo: 'Gestão de Patrimônio', tipo: `Termo de ${m.tipo}`, numero: m.id,
          titulo: `Registro Patrimonial (${m.tipo}) - ${m.bemDesc}`, responsavel: 'Setor de Patrimônio GCM',
          bodyHTML: `<p><strong>Bem:</strong> ${esc(m.bemDesc)} | <strong>Data:</strong> ${fmtDate(m.data)} | <strong>Ação:</strong> ${esc(m.tipo)}</p><hr><p>${esc(m.justificativa)}</p>`
        });
      });
    });
  }

  // =========================================================================
  // 7. INSPETORIA DE OPERAÇÕES
  // =========================================================================
  function renderInspetoria(root) {
    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="os">Ordens de Serviço (OS) <span class="tab-count">${db.inspetoria.ordens.length}</span></button>
        <button class="folder-tab" data-subtab="relatorios">Relatórios de Plantão <span class="tab-count">${db.inspetoria.relatorios.length}</span></button>
        <button class="folder-tab" data-subtab="planejamento">Planejamento Operacional <span class="tab-count">${db.inspetoria.planejamentos.length}</span></button>
      </div>

      <div class="subtab-pane" data-pane="os">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Ordens de Serviço Emitidas</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-insp-os">+ Nova Ordem de Serviço</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-insp-os'] ? 'open' : ''}" id="drawer-insp-os">
            <div class="form-row">
              <div class="form-group"><label>Número da OS</label><input type="text" class="form-control" id="os-num" value="OS Nº ${String(db.inspetoria.ordens.length + 1).padStart(3, '0')}/2026-INSP"></div>
              <div class="form-group"><label>Plantão</label><select class="form-control" id="os-plantao"><option>Alfa</option><option>Bravo</option><option>Charlie</option><option>Delta</option><option>Todos</option></select></div>
              <div class="form-group"><label>Efetivo Previsto</label><input type="number" class="form-control" id="os-efet" value="16"></div>
              <div class="form-group"><label>Viaturas</label><input type="text" class="form-control" id="os-vtr" placeholder="VTR-01, VTR-02"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Título da Operação *</label><input type="text" class="form-control" id="os-titulo" placeholder="Nome da operação"></div>
              <div class="form-group"><label>Início</label><input type="date" class="form-control" id="os-ini" value="${todayISO()}"></div>
              <div class="form-group"><label>Término</label><input type="date" class="form-control" id="os-fim" value="${todayISO()}"></div>
            </div>
            <div class="form-group"><label>Prescrições e Detalhamento</label>${richEditorHTML('rte-insp-os', 'Escreva toda a Ordem de Serviço com formatação completa...')}</div>
            <button class="btn btn-primary" id="btn-save-os">Emitir Ordem de Serviço</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Nº OS</th><th>Operação</th><th>Plantão / Efetivo</th><th>Vigência</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.inspetoria.ordens.map((o) => `
                  <tr>
                    <td><strong>${esc(o.numero)}</strong></td>
                    <td>${esc(o.titulo)}<br><small style="color:var(--text-muted);">Viaturas: ${esc(o.viaturas || '-')}</small></td>
                    <td>Plantão ${esc(o.plantao)} (${o.efetivoPrevisto} GCMs)</td>
                    <td>${fmtDate(o.inicio)} a ${fmtDate(o.fim)}</td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-os="${o.id}">OS PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-os="${o.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="relatorios">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Relatórios Operacionais de Plantão</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-insp-rel">+ Novo Relatório</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-insp-rel'] ? 'open' : ''}" id="drawer-insp-rel">
            <div class="form-row">
              <div class="form-group"><label>Plantão</label><select class="form-control" id="rel-plantao"><option>Alfa</option><option>Bravo</option><option>Charlie</option><option>Delta</option></select></div>
              <div class="form-group"><label>Chefe de Plantão</label><select class="form-control" id="rel-chefe">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="rel-data" value="${todayISO()}"></div>
              <div class="form-group"><label>Ocorrências</label><input type="number" min="0" class="form-control" id="rel-ocorr" value="0"></div>
            </div>
            <div class="form-group"><label>Relato Operacional</label>${richEditorHTML('rte-insp-rel', 'Descreva o resumo operacional do plantão...')}</div>
            <button class="btn btn-primary" id="btn-save-rel">Salvar Relatório</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Data</th><th>Plantão</th><th>Chefe de Plantão</th><th>Ocorrências</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.inspetoria.relatorios.map((r) => `
                  <tr>
                    <td>${fmtDate(r.data)}</td>
                    <td><strong>Plantão ${esc(r.plantao)}</strong></td>
                    <td>${esc(officerLabel(r.chefeMatricula))}</td>
                    <td><span class="badge badge-info">${r.ocorrencias} ocorrência(s)</span></td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-rel="${r.id}">PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-rel="${r.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhum relatório registrado.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="planejamento">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Planejamento Operacional</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-insp-pln">+ Novo Planejamento</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-insp-pln'] ? 'open' : ''}" id="drawer-insp-pln">
            <div class="form-row">
              <div class="form-group"><label>Operação *</label><input type="text" class="form-control" id="pln-op" placeholder="Nome da operação"></div>
              <div class="form-group"><label>Responsável</label><select class="form-control" id="pln-resp">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Período</label><input type="text" class="form-control" id="pln-per" placeholder="Ex: Seg a Sex - 07h às 19h"></div>
            </div>
            <div class="form-group"><label>Pontos Base / Setores</label><input type="text" class="form-control" id="pln-pb" placeholder="Bairros e unidades prioritárias"></div>
            <button class="btn btn-primary" id="btn-save-pln">Salvar Planejamento</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Operação</th><th>Responsável</th><th>Período</th><th>Pontos Base</th><th>Ação</th></tr></thead>
              <tbody>
                ${db.inspetoria.planejamentos.map((p) => `
                  <tr>
                    <td><strong>${esc(p.operacao)}</strong></td>
                    <td>${esc(officerLabel(p.responsavel))}</td>
                    <td>${esc(p.periodo)}</td>
                    <td>${esc(p.pontosBase)}</td>
                    <td><button class="btn btn-xs btn-danger" data-del-pln="${p.id}">Excluir</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('inspetoria', root);
    bindDrawers(root);
    bindRichEditors(root);

    $('#btn-save-os').addEventListener('click', () => {
      const titulo = $('#os-titulo').value.trim(), conteudo = getRichHTML('rte-insp-os');
      if (!titulo || !conteudo) return toast('Preencha título e conteúdo da OS.', 'warning');
      db.inspetoria.ordens.unshift({ id: uid('OS'), numero: $('#os-num').value.trim(), titulo, plantao: $('#os-plantao').value, efetivoPrevisto: parseInt($('#os-efet').value, 10) || 16, viaturas: $('#os-vtr').value.trim(), inicio: $('#os-ini').value, fim: $('#os-fim').value, status: 'Em Execução', conteudo });
      state.drawers['drawer-insp-os'] = false; saveDB(); toast('Ordem de Serviço emitida.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-os]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const o = db.inspetoria.ordens.find((x) => x.id === b.dataset.pdfOs);
        if (!o) return;
        generatePDFWithHash({
          modulo: 'Inspetoria de Operações', tipo: 'Ordem de Serviço (OS)', numero: o.numero, titulo: o.titulo, responsavel: 'Inspetoria de Operações GCM',
          bodyHTML: `<p><strong>Plantão:</strong> ${esc(o.plantao)} | <strong>Efetivo:</strong> ${o.efetivoPrevisto} | <strong>Viaturas:</strong> ${esc(o.viaturas || '-')}<br><strong>Vigência:</strong> ${fmtDate(o.inicio)} a ${fmtDate(o.fim)}</p><hr>${o.conteudo}`
        });
      });
    });

    $$('[data-del-os]', root).forEach((b) => { b.addEventListener('click', () => { db.inspetoria.ordens = db.inspetoria.ordens.filter((x) => x.id !== b.dataset.delOs); saveDB(); renderCurrentModule(); }); });

    $('#btn-save-rel').addEventListener('click', () => {
      const conteudo = getRichHTML('rte-insp-rel');
      if (!conteudo) return toast('Redija o relato do plantão.', 'warning');
      db.inspetoria.relatorios.unshift({ id: uid('REL'), plantao: $('#rel-plantao').value, chefeMatricula: $('#rel-chefe').value, data: $('#rel-data').value, ocorrencias: parseInt($('#rel-ocorr').value, 10) || 0, conteudo });
      state.drawers['drawer-insp-rel'] = false; saveDB(); toast('Relatório salvo.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-rel]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const r = db.inspetoria.relatorios.find((x) => x.id === b.dataset.pdfRel);
        if (!r) return;
        generatePDFWithHash({
          modulo: 'Inspetoria de Operações', tipo: 'Relatório de Plantão', numero: r.id,
          titulo: `Relatório Operacional - Plantão ${r.plantao} (${fmtDate(r.data)})`, responsavel: officerLabel(r.chefeMatricula),
          bodyHTML: `<p><strong>Chefe de Plantão:</strong> ${esc(officerLabel(r.chefeMatricula))} | <strong>Ocorrências:</strong> ${r.ocorrencias}</p><hr>${r.conteudo}`
        });
      });
    });

    $$('[data-del-rel]', root).forEach((b) => { b.addEventListener('click', () => { db.inspetoria.relatorios = db.inspetoria.relatorios.filter((x) => x.id !== b.dataset.delRel); saveDB(); renderCurrentModule(); }); });

    $('#btn-save-pln').addEventListener('click', () => {
      const operacao = $('#pln-op').value.trim();
      if (!operacao) return toast('Informe o nome da operação.', 'warning');
      db.inspetoria.planejamentos.unshift({ id: uid('PLN'), operacao, responsavel: $('#pln-resp').value, periodo: $('#pln-per').value.trim(), pontosBase: $('#pln-pb').value.trim(), status: 'Ativo' });
      state.drawers['drawer-insp-pln'] = false; saveDB(); toast('Planejamento salvo.', 'success'); renderCurrentModule();
    });

    $$('[data-del-pln]', root).forEach((b) => { b.addEventListener('click', () => { db.inspetoria.planejamentos = db.inspetoria.planejamentos.filter((x) => x.id !== b.dataset.delPln); saveDB(); renderCurrentModule(); }); });
  }

  // =========================================================================
  // 8. CAPACITAÇÃO E ENSINO
  // =========================================================================
  function renderCapacitacao(root) {
    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="cursos">Cursos e Planos de Ensino <span class="tab-count">${db.capacitacao.cursos.length}</span></button>
        <button class="folder-tab" data-subtab="turmas">Turmas e Certificados <span class="tab-count">${db.capacitacao.matriculas.length}</span></button>
      </div>

      <div class="subtab-pane" data-pane="cursos">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Cursos e Treinamentos</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cap-curso">+ Novo Curso</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cap-curso'] ? 'open' : ''}" id="drawer-cap-curso">
            <div class="form-row">
              <div class="form-group"><label>Título do Curso *</label><input type="text" class="form-control" id="cap-titulo" placeholder="Título do curso ou instrução"></div>
              <div class="form-group"><label>Instrutor</label><input type="text" class="form-control" id="cap-inst" placeholder="Nome do instrutor"></div>
              <div class="form-group"><label>Carga Horária (h)</label><input type="number" min="1" class="form-control" id="cap-ch" value="20"></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Início</label><input type="date" class="form-control" id="cap-ini" value="${todayISO()}"></div>
              <div class="form-group"><label>Término</label><input type="date" class="form-control" id="cap-fim" value="${addDaysISO(todayISO(), 5)}"></div>
              <div class="form-group"><label>Status</label><select class="form-control" id="cap-st"><option>Aberto</option><option>Em Andamento</option><option>Concluído</option></select></div>
            </div>
            <div class="form-group"><label>Ementa / Conteúdo Programático</label>${richEditorHTML('rte-cap-ementa', 'Descreva módulos e critérios do treinamento...')}</div>
            <button class="btn btn-primary" id="btn-save-curso">Salvar Curso</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Curso</th><th>Instrutor</th><th>CH</th><th>Período</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.capacitacao.cursos.map((c) => `
                  <tr>
                    <td><strong>${esc(c.titulo)}</strong></td>
                    <td>${esc(c.instrutor)}</td>
                    <td>${c.cargaHoraria}h</td>
                    <td>${fmtDate(c.inicio)} a ${fmtDate(c.fim)}</td>
                    <td><span class="badge ${c.status === 'Concluído' ? 'badge-success' : 'badge-info'}">${esc(c.status)}</span></td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-pdf-curso="${c.id}">Plano PDF + Hash</button>
                      <button class="btn btn-xs btn-danger" data-del-curso="${c.id}">Excluir</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="turmas">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Matrículas, Frequência e Certificados</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cap-turma">+ Matricular Servidor</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cap-turma'] ? 'open' : ''}" id="drawer-cap-turma">
            <div class="form-row">
              <div class="form-group"><label>Curso *</label><select class="form-control" id="tur-curso">${db.capacitacao.cursos.map((c) => `<option value="${c.id}">${esc(c.titulo)}</option>`).join('')}</select></div>
              <div class="form-group"><label>Servidor *</label><select class="form-control" id="tur-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Frequência (%)</label><input type="number" min="0" max="100" class="form-control" id="tur-freq" value="100"></div>
              <div class="form-group"><label>Nota</label><input type="number" step="0.1" min="0" max="10" class="form-control" id="tur-nota" value="9.5"></div>
              <div class="form-group"><label>Situação</label><select class="form-control" id="tur-sit"><option>Aprovado</option><option>Cursando</option><option>Reprovado</option></select></div>
            </div>
            <button class="btn btn-primary" id="btn-save-turma">Salvar Matrícula</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Servidor</th><th>Curso</th><th>Frequência / Nota</th><th>Situação</th><th>Certificado</th></tr></thead>
              <tbody>
                ${db.capacitacao.matriculas.map((m) => {
                  const cur = db.capacitacao.cursos.find((c) => c.id === m.cursoId);
                  return `
                    <tr>
                      <td><strong>${esc(officerLabel(m.matricula))}</strong></td>
                      <td>${esc(cur ? cur.titulo : 'Curso removido')}</td>
                      <td>${m.frequencia}% | Nota ${m.nota}</td>
                      <td><span class="badge ${m.situacao === 'Aprovado' ? 'badge-success' : 'badge-warning'}">${esc(m.situacao)}</span></td>
                      <td style="white-space:nowrap;">
                        <button class="btn btn-xs btn-primary" data-pdf-cert="${m.id}">Certificado PDF + Hash</button>
                        <button class="btn btn-xs btn-danger" data-del-tur="${m.id}">Excluir</button>
                      </td>
                    </tr>
                  `;
                }).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhuma matrícula registrada.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('capacitacao', root);
    bindDrawers(root);
    bindRichEditors(root);

    $('#btn-save-curso').addEventListener('click', () => {
      const titulo = $('#cap-titulo').value.trim();
      if (!titulo) return toast('Informe o título do curso.', 'warning');
      db.capacitacao.cursos.unshift({ id: uid('CUR'), titulo, instrutor: $('#cap-inst').value.trim() || 'Instrutor GCM', cargaHoraria: parseInt($('#cap-ch').value, 10) || 10, inicio: $('#cap-ini').value, fim: $('#cap-fim').value, status: $('#cap-st').value, ementa: getRichHTML('rte-cap-ementa') });
      state.drawers['drawer-cap-curso'] = false; saveDB(); toast('Curso salvo.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-curso]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const c = db.capacitacao.cursos.find((x) => x.id === b.dataset.pdfCurso);
        if (!c) return;
        generatePDFWithHash({
          modulo: 'Capacitação e Ensino', tipo: 'Plano de Curso', numero: c.id, titulo: c.titulo, responsavel: c.instrutor,
          bodyHTML: `<p><strong>Instrutor:</strong> ${esc(c.instrutor)} | <strong>Carga Horária:</strong> ${c.cargaHoraria}h | <strong>Período:</strong> ${fmtDate(c.inicio)} a ${fmtDate(c.fim)}</p><hr>${c.ementa}`
        });
      });
    });

    $$('[data-del-curso]', root).forEach((b) => { b.addEventListener('click', () => { db.capacitacao.cursos = db.capacitacao.cursos.filter((x) => x.id !== b.dataset.delCurso); saveDB(); renderCurrentModule(); }); });

    $('#btn-save-turma').addEventListener('click', () => {
      const cursoId = $('#tur-curso').value, matricula = $('#tur-mat').value;
      if (!cursoId || !matricula) return toast('Selecione curso e servidor.', 'warning');
      db.capacitacao.matriculas.unshift({ id: uid('MAT'), cursoId, matricula, frequencia: parseInt($('#tur-freq').value, 10) || 100, nota: parseFloat($('#tur-nota').value) || 0, situacao: $('#tur-sit').value });
      state.drawers['drawer-cap-turma'] = false; saveDB(); toast('Matrícula registrada.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-cert]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const m = db.capacitacao.matriculas.find((x) => x.id === b.dataset.pdfCert);
        if (!m) return;
        const cur = db.capacitacao.cursos.find((c) => c.id === m.cursoId), srv = findOfficer(m.matricula);
        generatePDFWithHash({
          modulo: 'Capacitação e Ensino', tipo: 'Certificado de Conclusão', numero: `CERT-${m.id}`,
          titulo: 'Certificado de Conclusão de Curso', responsavel: cur ? cur.instrutor : 'Coordenação de Ensino GCM',
          bodyHTML: `<div style="text-align:center; padding:18px 10px; border:2px double #0f172a;"><p>Certificamos que</p><h2 style="margin:10px 0;">${esc(srv ? srv.nome : m.matricula)}</h2><p>Matrícula: <strong>${esc(m.matricula)}</strong></p><p style="margin-top:12px;">concluiu com aproveitamento o curso <strong>${esc(cur ? cur.titulo : '')}</strong>, com carga horária de <strong>${cur ? cur.cargaHoraria : 0} horas</strong>, frequência de <strong>${m.frequencia}%</strong> e nota <strong>${m.nota}</strong>.</p></div>`
        });
      });
    });

    $$('[data-del-tur]', root).forEach((b) => { b.addEventListener('click', () => { db.capacitacao.matriculas = db.capacitacao.matriculas.filter((x) => x.id !== b.dataset.delTur); saveDB(); renderCurrentModule(); }); });
  }

  // =========================================================================
  // 9. OUVIDORIA (INTEGRADA AO PORTAL PÚBLICO)
  // =========================================================================
  function renderOuvidoria(root) {
    ouvidoria = readJSON(KEYS.OUVIDORIA, defaultOuvidoria);

    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="caixa">Caixa de Entrada (Portal e Presencial) <span class="tab-count">${ouvidoria.length}</span></button>
        <button class="folder-tab" data-subtab="nova">Registrar Manifestação Presencial</button>
      </div>

      <div class="subtab-pane" data-pane="caixa">
        <div class="notice-bar">
          <div><strong>Integração com Portal Público:</strong> Manifestações enviadas pelo cidadão no Portal Público entram automaticamente nesta fila com protocolo.</div>
          <div style="display:flex; gap:6px;">
            <button class="btn btn-xs btn-primary" id="btn-ouv-refresh">Sincronizar</button>
            <button class="btn btn-xs" id="btn-ouv-simular">Testar Recebimento</button>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Protocolo / Origem</th><th>Tipo / Cidadão</th><th>Data / Local</th><th>Relato</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                ${ouvidoria.map((o) => `
                  <tr>
                    <td>
                      <strong>${esc(o.protocolo)}</strong><br>
                      <span class="badge ${o.origem === 'Portal Público' ? 'badge-info' : ''}">${esc(o.origem)}</span>
                    </td>
                    <td>
                      <strong>${esc(o.tipo)}</strong><br>
                      <small style="color:var(--text-muted);">${o.sigilo ? 'Anônimo / Sigiloso' : esc(o.cidadao || 'Não identificado')}</small>
                    </td>
                    <td>${fmtDate(o.data)}<br><small style="color:var(--text-muted);">${esc(o.local || '-')}</small></td>
                    <td style="max-width:280px;">${esc(o.relato)}</td>
                    <td>
                      <span class="badge ${o.status === 'Nova' ? 'badge-danger' : o.status === 'Respondida' ? 'badge-success' : 'badge-warning'}">${esc(o.status)}</span>
                      ${o.encaminhadoCorregedoria ? '<br><span class="badge badge-warning" style="margin-top:4px;">Na Corregedoria</span>' : ''}
                    </td>
                    <td style="white-space:nowrap;">
                      <button class="btn btn-xs btn-primary" data-tratar-ouv="${o.id}">Tratar</button>
                      <button class="btn btn-xs" data-enc-correg="${o.id}" ${o.encaminhadoCorregedoria ? 'disabled' : ''}>Corregedoria</button>
                      <button class="btn btn-xs" data-pdf-ouv="${o.id}">PDF + Hash</button>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align:center; color:var(--text-muted);">Nenhuma manifestação recebida.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="nova">
        <div class="card">
          <div class="card-header"><div class="card-title">Registro Presencial / Telefone / Ofício</div></div>
          <div class="form-row">
            <div class="form-group">
              <label>Tipo</label>
              <select class="form-control" id="ouv-tipo">
                <option>Denúncia</option><option>Reclamação</option><option>Solicitação de Patrulhamento</option><option>Elogio</option><option>Sugestão</option>
              </select>
            </div>
            <div class="form-group"><label>Nome do Cidadão</label><input type="text" class="form-control" id="ouv-cid" placeholder="Deixe vazio se anônimo"></div>
            <div class="form-group"><label>Contato</label><input type="text" class="form-control" id="ouv-cont" placeholder="Telefone ou e-mail"></div>
            <div class="form-group"><label>Sigilo</label><select class="form-control" id="ouv-sig"><option value="0">Identificado</option><option value="1">Sigiloso / Anônimo</option></select></div>
          </div>
          <div class="form-group"><label>Local do Fato</label><input type="text" class="form-control" id="ouv-local" placeholder="Bairro ou unidade pública"></div>
          <div class="form-group"><label>Relato Completo *</label><textarea class="form-control" id="ouv-relato" placeholder="Transcreva o relato..."></textarea></div>
          <button class="btn btn-primary" id="btn-save-ouv">Protocolar Manifestação</button>
        </div>
      </div>
    `;

    bindFolderTabs('ouvidoria', root);

    $('#btn-ouv-refresh').addEventListener('click', () => {
      ouvidoria = readJSON(KEYS.OUVIDORIA, defaultOuvidoria);
      toast('Fila sincronizada com o Portal Público.', 'success');
      renderCurrentModule();
    });

    $('#btn-ouv-simular').addEventListener('click', () => {
      const proto = `OUV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      ouvidoria.unshift({
        id: uid('OUV'), protocolo: proto, origem: 'Portal Público', tipo: 'Denúncia', sigilo: true,
        cidadao: 'Anônimo', contato: 'Portal Web', data: todayISO(), local: 'Parque Esplanada III',
        relato: 'Manifestação de teste enviada pelo Portal Público para validação da fila integrada.',
        status: 'Nova', resposta: '', encaminhadoCorregedoria: false
      });
      saveOuvidoria(); toast(`Manifestação recebida (${proto}).`, 'warning'); renderCurrentModule();
    });

    $('#btn-save-ouv').addEventListener('click', () => {
      const relato = $('#ouv-relato').value.trim();
      if (!relato) return toast('Preencha o relato.', 'warning');
      const proto = `OUV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      ouvidoria.unshift({
        id: uid('OUV'), protocolo: proto, origem: 'Presencial / Intranet', tipo: $('#ouv-tipo').value,
        sigilo: $('#ouv-sig').value === '1', cidadao: $('#ouv-cid').value.trim() || 'Anônimo',
        contato: $('#ouv-cont').value.trim(), data: todayISO(), local: $('#ouv-local').value.trim(),
        relato, status: 'Nova', resposta: '', encaminhadoCorregedoria: false
      });
      saveOuvidoria(); toast(`Protocolo gerado: ${proto}`, 'success'); state.subtabs.ouvidoria = 'caixa'; renderCurrentModule();
    });

    $$('[data-tratar-ouv]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const o = ouvidoria.find((x) => x.id === b.dataset.tratarOuv);
        if (!o) return;
        const body = `
          <div class="notice-bar"><div><strong>Protocolo:</strong> ${esc(o.protocolo)} | <strong>Tipo:</strong> ${esc(o.tipo)}<br><strong>Relato:</strong> ${esc(o.relato)}</div></div>
          <div class="form-group">
            <label>Situação</label>
            <select class="form-control" id="modal-ouv-st">${['Nova', 'Em Análise', 'Encaminhada', 'Respondida', 'Arquivada'].map((s) => `<option ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>Despacho / Resposta Oficial</label>${richEditorHTML('rte-modal-ouv', 'Redija o despacho ou resposta...', o.resposta || '')}</div>
        `;
        openModal(`Tratar Manifestação - ${o.protocolo}`, body, '<button class="btn" onclick="window.__closeModal()">Cancelar</button><button class="btn btn-primary" id="btn-modal-ouv-save">Salvar</button>', true);
        bindRichEditors($('#app-modal-body'));
        $('#btn-modal-ouv-save').addEventListener('click', () => {
          o.status = $('#modal-ouv-st').value; o.resposta = getRichHTML('rte-modal-ouv');
          saveOuvidoria(); closeModal(); toast('Manifestação atualizada.', 'success'); renderCurrentModule();
        });
      });
    });

    $$('[data-enc-correg]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const o = ouvidoria.find((x) => x.id === b.dataset.encCorreg);
        if (!o) return;
        const num = `AVP-${String(db.corregedoria.procedimentos.length + 1).padStart(3, '0')}/2026-CORREG`;
        db.corregedoria.procedimentos.unshift({
          id: uid('COR'), numero: num, tipo: 'Averiguação Preliminar', origem: 'Ouvidoria (Portal Público)',
          protocoloOuvidoria: o.protocolo, investigadoMatricula: '', comissao: 'Comissão Permanente de Corregedoria',
          dataInstauracao: todayISO(), prazoDias: 30, fase: 'Triagem / Instauração', status: 'Em Andamento',
          conteudo: `<p><strong>Origem:</strong> Ouvidoria - Protocolo ${esc(o.protocolo)} (${esc(o.tipo)}).</p><p><strong>Local:</strong> ${esc(o.local || '-')}</p><p><strong>Relato:</strong> ${esc(o.relato)}</p>`
        });
        o.encaminhadoCorregedoria = true; o.status = 'Encaminhada';
        saveOuvidoria(); saveDB(); toast(`Encaminhado à Corregedoria (${num}).`, 'success'); renderCurrentModule();
      });
    });

    $$('[data-pdf-ouv]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const o = ouvidoria.find((x) => x.id === b.dataset.pdfOuv);
        if (!o) return;
        generatePDFWithHash({
          modulo: 'Ouvidoria GCM', tipo: 'Extrato de Manifestação', numero: o.protocolo,
          titulo: `Protocolo de Ouvidoria - ${o.protocolo}`, responsavel: 'Ouvidoria GCM Valparaíso',
          bodyHTML: `<p><strong>Origem:</strong> ${esc(o.origem)} | <strong>Data:</strong> ${fmtDate(o.data)} | <strong>Status:</strong> ${esc(o.status)}</p><p><strong>Manifestante:</strong> ${o.sigilo ? 'SIGILOSO' : esc(o.cidadao)} | <strong>Local:</strong> ${esc(o.local || '-')}</p><hr><p><strong>Relato:</strong><br>${esc(o.relato)}</p><hr><p><strong>Resposta:</strong></p>${o.resposta || '<p>Em tramitação.</p>'}`
        });
      });
    });
  }

  // =========================================================================
  // 10. CORREGEDORIA
  // =========================================================================
  function renderCorregedoria(root) {
    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="procs">Procedimentos (AVP / Sindicância / PAD) <span class="tab-count">${db.corregedoria.procedimentos.length}</span></button>
        <button class="folder-tab" data-subtab="oitivas">Oitivas e Diligências <span class="tab-count">${db.corregedoria.oitivas.length}</span></button>
        <button class="folder-tab" data-subtab="decisoes">Decisões e Histórico <span class="tab-count">${db.corregedoria.decisoes.length}</span></button>
      </div>

      <div class="subtab-pane" data-pane="procs">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Procedimentos Disciplinares e Correcionais</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cor-proc">+ Instaurar Procedimento</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cor-proc'] ? 'open' : ''}" id="drawer-cor-proc">
            <div class="form-row">
              <div class="form-group">
                <label>Tipo *</label>
                <select class="form-control" id="cor-tipo">
                  <option>Averiguação Preliminar</option><option>Sindicância Investigativa</option><option>Sindicância Punitiva</option><option>PAD - Processo Administrativo Disciplinar</option>
                </select>
              </div>
              <div class="form-group"><label>Número *</label><input type="text" class="form-control" id="cor-num" value="PROC-${String(db.corregedoria.procedimentos.length + 1).padStart(3, '0')}/2026-CORREG"></div>
              <div class="form-group"><label>Origem</label><select class="form-control" id="cor-orig"><option>Ouvidoria (Portal Público)</option><option>Ofício do Comando</option><option>Relatório de Plantão</option><option>Ministério Público / Judiciário</option><option>De Ofício</option></select></div>
              <div class="form-group"><label>Protocolo Ouvidoria</label><input type="text" class="form-control" id="cor-proto" placeholder="OUV-2026-..."></div>
            </div>
            <div class="form-row">
              <div class="form-group"><label>Servidor Investigado</label><select class="form-control" id="cor-mat">${officerOptionsHTML()}</select></div>
              <div class="form-group"><label>Comissão / Corregedor</label><input type="text" class="form-control" id="cor-com" value="Comissão Permanente de Corregedoria"></div>
              <div class="form-group"><label>Instauração</label><input type="date" class="form-control" id="cor-data" value="${todayISO()}"></div>
              <div class="form-group"><label>Prazo Legal (Dias)</label><input type="number" min="5" class="form-control" id="cor-prazo" value="30"></div>
            </div>
            <div class="form-group"><label>Portaria Instauradora / Objeto</label>${richEditorHTML('rte-cor-proc', 'Descreva os fatos e determinações da portaria instauradora...')}</div>
            <button class="btn btn-primary" id="btn-save-corproc">Instaurar Procedimento</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Processo / Tipo</th><th>Origem</th><th>Investigado</th><th>Prazo Legal</th><th>Fase / Status</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.corregedoria.procedimentos.map((p) => {
                  const limite = addDaysISO(p.dataInstauracao, p.prazoDias || 30);
                  const rest = daysUntil(limite);
                  const prazoBadge = p.status === 'Concluído' ? 'badge-success' : rest < 0 ? 'badge-danger' : rest <= 7 ? 'badge-warning' : 'badge-info';
                  return `
                    <tr>
                      <td><strong>${esc(p.numero)}</strong><br><small style="color:var(--text-muted);">${esc(p.tipo)}</small></td>
                      <td>${esc(p.origem)}${p.protocoloOuvidoria ? '<br><small>Proto: ' + esc(p.protocoloOuvidoria) + '</small>' : ''}</td>
                      <td><strong>${esc(officerLabel(p.investigadoMatricula))}</strong></td>
                      <td>Até ${fmtDate(limite)}<br><span class="badge ${prazoBadge}">${p.status === 'Concluído' ? 'Encerrado' : rest < 0 ? 'Vencido (' + Math.abs(rest) + 'd)' : rest + ' dias'}</span></td>
                      <td>${esc(p.fase)}<br><span class="badge ${p.status === 'Concluído' ? 'badge-success' : 'badge-warning'}">${esc(p.status)}</span></td>
                      <td style="white-space:nowrap;">
                        <button class="btn btn-xs btn-primary" data-pdf-cor="${p.id}">Autos PDF + Hash</button>
                        <button class="btn btn-xs btn-danger" data-del-cor="${p.id}">Excluir</button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="oitivas">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Termos de Oitiva e Diligências</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cor-oit">+ Nova Oitiva</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cor-oit'] ? 'open' : ''}" id="drawer-cor-oit">
            <div class="form-row">
              <div class="form-group"><label>Procedimento *</label><select class="form-control" id="oit-proc">${db.corregedoria.procedimentos.map((p) => `<option value="${p.id}">${esc(p.numero)} - ${esc(p.tipo)}</option>`).join('')}</select></div>
              <div class="form-group"><label>Qualificação</label><input type="text" class="form-control" id="oit-qual" placeholder="Testemunha / Investigado"></div>
              <div class="form-group"><label>Nome do Depoente *</label><input type="text" class="form-control" id="oit-nome" placeholder="Nome completo"></div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="oit-data" value="${todayISO()}"></div>
            </div>
            <div class="form-group"><label>Termo de Declarações</label>${richEditorHTML('rte-cor-oitiva', 'Transcreva perguntas e declarações...')}</div>
            <button class="btn btn-primary" id="btn-save-oitiva">Salvar Termo de Oitiva</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Procedimento</th><th>Depoente / Qualificação</th><th>Data</th><th>Ações</th></tr></thead>
              <tbody>
                ${db.corregedoria.oitivas.map((o) => {
                  const pr = db.corregedoria.procedimentos.find((p) => p.id === o.procId);
                  return `
                    <tr>
                      <td><strong>${esc(pr ? pr.numero : '-')}</strong></td>
                      <td>${esc(o.depoente)}<br><small style="color:var(--text-muted);">${esc(o.qualificacao)}</small></td>
                      <td>${fmtDate(o.data)}</td>
                      <td style="white-space:nowrap;">
                        <button class="btn btn-xs btn-primary" data-pdf-oit="${o.id}">Termo PDF + Hash</button>
                        <button class="btn btn-xs btn-danger" data-del-oit="${o.id}">Excluir</button>
                      </td>
                    </tr>
                  `;
                }).join('') || '<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">Nenhuma oitiva registrada.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="subtab-pane" data-pane="decisoes">
        <div class="card">
          <div class="card-header">
            <div class="card-title">Relatórios Conclusivos e Decisões</div>
            <button class="btn btn-sm btn-primary" data-toggle-drawer="drawer-cor-dec">+ Registrar Decisão</button>
          </div>
          <div class="form-drawer ${state.drawers['drawer-cor-dec'] ? 'open' : ''}" id="drawer-cor-dec">
            <div class="form-row">
              <div class="form-group"><label>Procedimento *</label><select class="form-control" id="dec-proc">${db.corregedoria.procedimentos.map((p) => `<option value="${p.id}">${esc(p.numero)} - ${esc(officerLabel(p.investigadoMatricula))}</option>`).join('')}</select></div>
              <div class="form-group">
                <label>Resultado / Decisão *</label>
                <select class="form-control" id="dec-res">
                  <option>Arquivamento por Improcedência</option><option>Arquivamento por Falta de Provas</option><option>Termo de Ajustamento de Conduta (TAC)</option><option>Advertência Escrita</option><option>Suspensão Disciplinar</option><option>Conversão em PAD</option><option>Encaminhamento ao Comando</option>
                </select>
              </div>
              <div class="form-group"><label>Data</label><input type="date" class="form-control" id="dec-data" value="${todayISO()}"></div>
            </div>
            <div class="form-group"><label>Relatório Final / Fundamentação</label>${richEditorHTML('rte-cor-dec', 'Redija o relatório conclusivo e decisão...')}</div>
            <button class="btn btn-primary" id="btn-save-dec">Registrar Decisão e Concluir</button>
          </div>

          <div class="table-wrap">
            <table>
              <thead><tr><th>Processo</th><th>Servidor</th><th>Decisão</th><th>Data</th><th>PDF</th></tr></thead>
              <tbody>
                ${db.corregedoria.decisoes.map((d) => `
                  <tr>
                    <td><strong>${esc(d.procNumero)}</strong></td>
                    <td>${esc(officerLabel(d.matricula))}</td>
                    <td><span class="badge ${d.resultado.includes('Arquivamento') ? 'badge-success' : 'badge-danger'}">${esc(d.resultado)}</span></td>
                    <td>${fmtDate(d.data)}</td>
                    <td><button class="btn btn-xs btn-primary" data-pdf-dec="${d.id}">Relatório PDF + Hash</button></td>
                  </tr>
                `).join('') || '<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">Nenhuma decisão registrada.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    bindFolderTabs('corregedoria', root);
    bindDrawers(root);
    bindRichEditors(root);

    $('#btn-save-corproc').addEventListener('click', () => {
      const numero = $('#cor-num').value.trim(), conteudo = getRichHTML('rte-cor-proc');
      if (!numero || !conteudo) return toast('Preencha número e conteúdo.', 'warning');
      db.corregedoria.procedimentos.unshift({
        id: uid('COR'), numero, tipo: $('#cor-tipo').value, origem: $('#cor-orig').value, protocoloOuvidoria: $('#cor-proto').value.trim(),
        investigadoMatricula: $('#cor-mat').value, comissao: $('#cor-com').value.trim(), dataInstauracao: $('#cor-data').value,
        prazoDias: parseInt($('#cor-prazo').value, 10) || 30, fase: 'Instaurado / Instrução', status: 'Em Andamento', conteudo
      });
      state.drawers['drawer-cor-proc'] = false; saveDB(); toast(`Procedimento ${numero} instaurado.`, 'success'); renderCurrentModule();
    });

    $$('[data-pdf-cor]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const p = db.corregedoria.procedimentos.find((x) => x.id === b.dataset.pdfCor);
        if (!p) return;
        generatePDFWithHash({
          modulo: 'Corregedoria GCM', tipo: p.tipo, numero: p.numero, titulo: `Autos de ${p.tipo} - ${p.numero}`, responsavel: p.comissao,
          bodyHTML: `<p><strong>Origem:</strong> ${esc(p.origem)} | <strong>Investigado:</strong> ${esc(officerLabel(p.investigadoMatricula))}<br><strong>Instauração:</strong> ${fmtDate(p.dataInstauracao)} | <strong>Prazo:</strong> ${p.prazoDias} dias</p><hr>${p.conteudo}`
        });
      });
    });

    $$('[data-del-cor]', root).forEach((b) => { b.addEventListener('click', () => { db.corregedoria.procedimentos = db.corregedoria.procedimentos.filter((x) => x.id !== b.dataset.delCor); saveDB(); renderCurrentModule(); }); });

    $('#btn-save-oitiva').addEventListener('click', () => {
      const procId = $('#oit-proc').value, depoente = $('#oit-nome').value.trim(), conteudo = getRichHTML('rte-cor-oitiva');
      if (!procId || !depoente || !conteudo) return toast('Preencha procedimento, depoente e termo.', 'warning');
      db.corregedoria.oitivas.unshift({ id: uid('OIT'), procId, qualificacao: $('#oit-qual').value.trim() || 'Depoente', depoente, data: $('#oit-data').value, conteudo });
      state.drawers['drawer-cor-oit'] = false; saveDB(); toast('Termo de oitiva salvo.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-oit]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const o = db.corregedoria.oitivas.find((x) => x.id === b.dataset.pdfOit);
        if (!o) return;
        const pr = db.corregedoria.procedimentos.find((p) => p.id === o.procId);
        generatePDFWithHash({
          modulo: 'Corregedoria GCM', tipo: 'Termo de Oitiva', numero: o.id, titulo: `Termo de Oitiva - ${pr ? pr.numero : ''}`, responsavel: 'Corregedoria GCM Valparaíso',
          bodyHTML: `<p><strong>Procedimento:</strong> ${esc(pr ? pr.numero : '-')} | <strong>Data:</strong> ${fmtDate(o.data)}<br><strong>Depoente:</strong> ${esc(o.depoente)} (${esc(o.qualificacao)})</p><hr>${o.conteudo}`
        });
      });
    });

    $$('[data-del-oit]', root).forEach((b) => { b.addEventListener('click', () => { db.corregedoria.oitivas = db.corregedoria.oitivas.filter((x) => x.id !== b.dataset.delOit); saveDB(); renderCurrentModule(); }); });

    $('#btn-save-dec').addEventListener('click', () => {
      const procId = $('#dec-proc').value, conteudo = getRichHTML('rte-cor-dec');
      if (!procId || !conteudo) return toast('Selecione o procedimento e redija a decisão.', 'warning');
      const pr = db.corregedoria.procedimentos.find((p) => p.id === procId);
      if (pr) { pr.status = 'Concluído'; pr.fase = 'Decisão Final'; }
      db.corregedoria.decisoes.unshift({ id: uid('DEC'), procId, procNumero: pr ? pr.numero : procId, matricula: pr ? pr.investigadoMatricula : '', resultado: $('#dec-res').value, data: $('#dec-data').value, conteudo });
      state.drawers['drawer-cor-dec'] = false; saveDB(); toast('Decisão registrada.', 'success'); renderCurrentModule();
    });

    $$('[data-pdf-dec]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const d = db.corregedoria.decisoes.find((x) => x.id === b.dataset.pdfDec);
        if (!d) return;
        generatePDFWithHash({
          modulo: 'Corregedoria GCM', tipo: 'Relatório Conclusivo e Decisão', numero: d.procNumero, titulo: `Decisão Correcional - ${d.procNumero}`, responsavel: 'Corregedor Geral GCM Valparaíso',
          bodyHTML: `<p><strong>Processo:</strong> ${esc(d.procNumero)} | <strong>Servidor:</strong> ${esc(officerLabel(d.matricula))}<br><strong>Resultado:</strong> ${esc(d.resultado)} | <strong>Data:</strong> ${fmtDate(d.data)}</p><hr>${d.conteudo}`
        });
      });
    });
  }

  // =========================================================================
  // 11. COMUNICAÇÃO & PORTAL PÚBLICO
  // =========================================================================
  function renderComunicacao(root) {
    noticias = readJSON(KEYS.NOTICIAS, defaultNoticias);
    const ed = state.editingNewsId ? noticias.find((n) => n.id === state.editingNewsId) : null;

    root.innerHTML = `
      <div class="folder-tabs">
        <button class="folder-tab" data-subtab="publicar">${ed ? 'Editando Matéria' : 'Publicar Nova Notícia no Portal'}</button>
        <button class="folder-tab" data-subtab="lista">Notícias Publicadas <span class="tab-count">${noticias.length}</span></button>
      </div>

      <div class="subtab-pane" data-pane="publicar">
        <div class="notice-bar success">
          <div><strong>Publicação Integrada:</strong> Toda matéria salva com status <strong>Publicado</strong> cai automaticamente na seção de Notícias do Portal Público com a foto anexada e toda a formatação.</div>
          <a class="btn btn-xs" href="../index.html" target="_blank" rel="noopener">Abrir Portal Público</a>
        </div>
        <div class="card">
          <div class="card-header">
            <div class="card-title">${ed ? 'Editar Matéria: ' + esc(ed.titulo) : 'Nova Matéria para o Portal Público'}</div>
            ${ed ? '<button class="btn btn-xs btn-ghost" id="btn-news-cancel-edit">Cancelar Edição</button>' : ''}
          </div>
          <div class="form-row">
            <div class="form-group" style="grid-column: span 2;">
              <label>Título da Matéria *</label>
              <input type="text" class="form-control" id="news-titulo" value="${esc(ed?.titulo || '')}" placeholder="Título principal da matéria">
            </div>
            <div class="form-group">
              <label>Categoria</label>
              <select class="form-control" id="news-cat">
                ${['Institucional', 'Operações', 'Capacitação', 'Prevenção', 'Utilidade Pública', 'Eventos'].map((c) => `<option ${ed?.categoria === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Resumo / Chamada (exibido no card do Portal) *</label>
            <input type="text" class="form-control" id="news-resumo" value="${esc(ed?.resumo || '')}" placeholder="Resumo objetivo da notícia">
          </div>
          <div class="form-row">
            <div class="form-group"><label>Autor / Assessoria</label><input type="text" class="form-control" id="news-autor" value="${esc(ed?.autor || 'Assessoria de Comunicação GCM')}"></div>
            <div class="form-group"><label>Data</label><input type="date" class="form-control" id="news-data" value="${esc(ed?.data || todayISO())}"></div>
            <div class="form-group">
              <label>Status</label>
              <select class="form-control" id="news-status">
                <option value="Publicado" ${(!ed || ed.status === 'Publicado') ? 'selected' : ''}>Publicado (Enviar ao Portal)</option>
                <option value="Rascunho" ${ed?.status === 'Rascunho' ? 'selected' : ''}>Rascunho (Somente Intranet)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Destaque</label>
              <select class="form-control" id="news-dest">
                <option value="1" ${ed?.destaque ? 'selected' : ''}>Sim</option>
                <option value="0" ${!ed?.destaque ? 'selected' : ''}>Normal</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label>Foto da Matéria (JPG / PNG / WebP)</label>
            <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
              <input type="file" class="form-control" id="news-foto-input" accept="image/*" style="max-width:340px;">
              <input type="hidden" id="news-foto-data" value="${esc(ed?.foto || '')}">
              <div id="news-foto-preview" style="width:136px; height:80px; border:1px dashed var(--border-strong); border-radius:5px; overflow:hidden; display:flex; align-items:center; justify-content:center; font-size:11px; color:var(--text-muted); background:var(--bg-input);">
                ${ed?.foto ? `<img src="${ed.foto}" style="width:100%; height:100%; object-fit:cover;">` : 'Prévia da Foto'}
              </div>
            </div>
          </div>

          <div class="form-group">
            <label>Texto Completo da Matéria (Editor de Texto Completo) *</label>
            ${richEditorHTML('rte-news-body', 'Redija o texto completo da notícia...', ed?.conteudo || '')}
          </div>

          <button class="btn btn-primary" id="btn-save-news">${ed ? 'Atualizar Matéria' : 'Publicar Nova Notícia no Portal'}</button>
        </div>
      </div>

      <div class="subtab-pane" data-pane="lista">
        <div class="news-grid">
          ${noticias.map((n) => `
            <div class="news-card">
              <div class="news-thumb">
                ${n.foto ? `<img src="${n.foto}" alt="${esc(n.titulo)}" style="width:100%; height:100%; object-fit:cover;" onerror="this.style.display='none';">` : 'Sem imagem'}
              </div>
              <div class="news-body">
                <div style="display:flex; justify-content:space-between; gap:6px;">
                  <span class="badge badge-info">${esc(n.categoria)}</span>
                  <span class="badge ${n.status === 'Publicado' ? 'badge-success' : ''}">${esc(n.status)}</span>
                </div>
                <h4 style="font-size:14px;">${esc(n.titulo)}</h4>
                <p style="font-size:12px; color:var(--text-secondary);">${esc(n.resumo)}</p>
                <small style="color:var(--text-muted);">${fmtDate(n.data)} | ${esc(n.autor)}</small>
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:auto; padding-top:8px; border-top:1px solid var(--border-color);">
                  <button class="btn btn-xs btn-primary" data-prev-news="${n.id}">Prévia</button>
                  <button class="btn btn-xs" data-edit-news="${n.id}">Editar</button>
                  <button class="btn btn-xs" data-pdf-news="${n.id}">PDF + Hash</button>
                  <button class="btn btn-xs btn-danger" data-del-news="${n.id}">Excluir</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    bindFolderTabs('comunicacao', root);
    bindRichEditors(root);

    if ($('#btn-news-cancel-edit')) {
      $('#btn-news-cancel-edit').addEventListener('click', () => { state.editingNewsId = null; renderCurrentModule(); });
    }

    $('#news-foto-input').addEventListener('change', async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const dataUrl = await resizeImageFile(f, 900, 0.8);
        $('#news-foto-data').value = dataUrl;
        $('#news-foto-preview').innerHTML = `<img src="${dataUrl}" style="width:100%; height:100%; object-fit:cover;">`;
        toast('Foto anexada.', 'success');
      } catch (err) {
        toast('Erro ao carregar imagem.', 'danger');
      }
    });

    $('#btn-save-news').addEventListener('click', () => {
      const titulo = $('#news-titulo').value.trim(), resumo = $('#news-resumo').value.trim(), conteudo = getRichHTML('rte-news-body');
      if (!titulo || !resumo || !conteudo) return toast('Preencha Título, Resumo e Texto Completo.', 'warning');
      const item = {
        id: state.editingNewsId || uid('NOT'), titulo, resumo, categoria: $('#news-cat').value,
        autor: $('#news-autor').value.trim() || 'Assessoria GCM', data: $('#news-data').value || todayISO(),
        status: $('#news-status').value, destaque: $('#news-dest').value === '1',
        foto: $('#news-foto-data').value || '', conteudo
      };
      if (state.editingNewsId) {
        const idx = noticias.findIndex((n) => n.id === state.editingNewsId);
        if (idx >= 0) noticias[idx] = item;
        state.editingNewsId = null;
      } else {
        noticias.unshift(item);
      }
      saveNoticias();
      toast(item.status === 'Publicado' ? 'Notícia publicada no Portal Público.' : 'Rascunho salvo.', 'success');
      state.subtabs.comunicacao = 'lista';
      renderCurrentModule();
    });

    $$('[data-prev-news]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const n = noticias.find((x) => x.id === b.dataset.prevNews);
        if (!n) return;
        openModal('Pré-visualização no Portal Público', `
          ${n.foto ? `<img src="${n.foto}" style="width:100%; max-height:280px; object-fit:cover; border-radius:6px; margin-bottom:12px;">` : ''}
          <span class="badge badge-info">${esc(n.categoria)}</span> <small style="color:var(--text-muted); margin-left:6px;">${fmtDate(n.data)} | ${esc(n.autor)}</small>
          <h2 style="margin:8px 0 6px;">${esc(n.titulo)}</h2>
          <p style="color:var(--text-secondary); margin-bottom:12px;"><em>${esc(n.resumo)}</em></p>
          <hr style="border:none; border-top:1px solid var(--border-color); margin-bottom:12px;">
          <div>${n.conteudo}</div>
        `, '<button class="btn" onclick="window.__closeModal()">Fechar</button>', true);
      });
    });

    $$('[data-edit-news]', root).forEach((b) => {
      b.addEventListener('click', () => { state.editingNewsId = b.dataset.editNews; state.subtabs.comunicacao = 'publicar'; renderCurrentModule(); });
    });

    $$('[data-pdf-news]', root).forEach((b) => {
      b.addEventListener('click', () => {
        const n = noticias.find((x) => x.id === b.dataset.pdfNews);
        if (!n) return;
        generatePDFWithHash({
          modulo: 'Comunicação Social GCM', tipo: 'Release / Nota Oficial', numero: n.id, titulo: n.titulo, responsavel: n.autor,
          bodyHTML: `<p><strong>Categoria:</strong> ${esc(n.categoria)} | <strong>Data:</strong> ${fmtDate(n.data)}</p><p><em>${esc(n.resumo)}</em></p>${n.foto ? `<p><img src="${n.foto}" style="max-width:100%; max-height:220px; object-fit:cover;"></p>` : ''}<hr>${n.conteudo}`
        });
      });
    });

    $$('[data-del-news]', root).forEach((b) => {
      b.addEventListener('click', () => { if (!confirm('Remover esta notícia?')) return; noticias = noticias.filter((x) => x.id !== b.dataset.delNews); saveNoticias(); renderCurrentModule(); });
    });
  }

  // =========================================================================
  // ROTEAMENTO, BADGES, BACKUP E INICIALIZAÇÃO
  // =========================================================================
  const RENDERERS = {
    dashboard: renderDashboard,
    comando: renderComando,
    subcomando: renderSubcomando,
    rh: renderRH,
    armamento: renderArmamento,
    patrimonio: renderPatrimonio,
    inspetoria: renderInspetoria,
    capacitacao: renderCapacitacao,
    ouvidoria: renderOuvidoria,
    corregedoria: renderCorregedoria,
    comunicacao: renderComunicacao
  };

  function updateSidebarBadges() {
    const rhPend = db.rh.extras.filter((x) => x.status === 'Solicitado').length + db.rh.efetivo.filter((o) => getOfficerToxStatus(o.matricula).code !== 'valido').length;
    const cautAbertas = db.armamento.cautelas.filter((c) => c.status === 'Aberta').length;
    const ouvNovas = ouvidoria.filter((o) => o.status === 'Nova').length;
    const corAtivos = db.corregedoria.procedimentos.filter((p) => p.status === 'Em Andamento').length;

    const setB = (id, n) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = n;
      el.style.display = n > 0 ? 'inline-block' : 'none';
    };
    setB('badge-rh', rhPend);
    setB('badge-armamento', cautAbertas);
    setB('badge-ouvidoria', ouvNovas);
    setB('badge-corregedoria', corAtivos);
  }

  function renderCurrentModule() {
    const root = $('#module-root');
    const meta = MODULE_META[state.module] || MODULE_META.dashboard;
    $('#topbar-module-title').textContent = meta.title;
    $('#topbar-module-sub').textContent = meta.sub;
    $$('.nav-item').forEach((btn) => btn.classList.toggle('active', btn.dataset.module === state.module));
    const fn = RENDERERS[state.module];
    if (fn) fn(root);
    updateSidebarBadges();
  }

  window.__goModule = (mod, subtab = null) => {
    state.module = mod;
    if (subtab) state.subtabs[mod] = subtab;
    $('#sidebar').classList.remove('open');
    renderCurrentModule();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function init() {
    // Modo Claro (Azul Institucional) por padrão; Modo Noturno = Preto fosco
    const savedTheme = localStorage.getItem(KEYS.THEME) || 'light';
    applyTheme(savedTheme);

    $('#btn-theme-toggle').addEventListener('click', toggleTheme);
    $('#btn-open-hash-modal').addEventListener('click', () => openHashVerifierModal());
    $('#app-modal-close').addEventListener('click', closeModal);
    $('#app-modal').addEventListener('click', (e) => { if (e.target.id === 'app-modal') closeModal(); });
    $('#btn-menu-toggle').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

    $$('.nav-item').forEach((btn) => btn.addEventListener('click', () => window.__goModule(btn.dataset.module)));

    $('#btn-backup-export').addEventListener('click', () => {
      const pack = { exportedAt: nowBR(), db, noticias, ouvidoria, hashRegistry };
      const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `backup-intranet-gcm-${todayISO()}.json`; a.click();
      URL.revokeObjectURL(url);
      toast('Backup JSON exportado.', 'success');
    });

    $('#btn-backup-import').addEventListener('click', () => $('#input-backup-file').click());
    $('#input-backup-file').addEventListener('change', (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const pack = JSON.parse(reader.result);
          if (pack.db) { db = pack.db; if (!db.rh.extras) db.rh.extras = []; saveDB(); }
          if (pack.noticias) { noticias = pack.noticias; saveNoticias(); }
          if (pack.ouvidoria) { ouvidoria = pack.ouvidoria; saveOuvidoria(); }
          if (pack.hashRegistry) { hashRegistry = pack.hashRegistry; saveHashes(); }
          toast('Backup restaurado com sucesso.', 'success');
          renderCurrentModule();
        } catch (err) {
          toast('Arquivo de backup inválido.', 'danger');
        }
      };
      reader.readAsText(f);
      e.target.value = '';
    });

    window.addEventListener('storage', (e) => {
      if (e.key === KEYS.OUVIDORIA) {
        ouvidoria = readJSON(KEYS.OUVIDORIA, defaultOuvidoria);
        toast('Nova manifestação recebida do Portal Público.', 'warning');
        updateSidebarBadges();
        if (state.module === 'ouvidoria' || state.module === 'dashboard') renderCurrentModule();
      }
      if (e.key === KEYS.NOTICIAS) {
        noticias = readJSON(KEYS.NOTICIAS, defaultNoticias);
        if (state.module === 'comunicacao') renderCurrentModule();
      }
      if (e.key === KEYS.THEME && e.newValue) applyTheme(e.newValue);
    });

    renderCurrentModule();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
