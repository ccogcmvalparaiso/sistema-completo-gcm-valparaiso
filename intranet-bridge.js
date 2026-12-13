/* ==========================================================================
   CAMADA UNIFICADA: PORTAL PÚBLICO + INTRANET + ESCALA + CCO (v9.0)
   GUARDA CIVIL MUNICIPAL DE VALPARAÍSO DE GOIÁS
   Base Legal: Lei Complementar Municipal nº 102, de 12 de maio de 2017
               e Lei Federal nº 13.022/2014 (Estatuto Geral das Guardas)
   ========================================================================== */

(function (global) {
  'use strict';

  const CMS_STORAGE_KEY = 'gcm_valparaiso_portal_cms_v3';
  const INTRANET_STORAGE_KEY = 'gcm_valparaiso_intranet_v9';
  const USERS_STORAGE_KEY = 'gcm_valparaiso_intranet_users_v9';
  const SESSION_STORAGE_KEY = 'gcm_valparaiso_intranet_session_v9';
  const SSO_STORAGE_KEY = 'gcm_intranet_sso_v1';

  // Setores oficiais conforme Art. 6º e Art. 7º da Lei Complementar nº 102/2017
  const SETORES_LC102 = {
    comando: {
      codigo: 'comando',
      nome: 'Gabinete do Comando',
      artigo: 'Art. 7º, I; Art. 9º e 10',
      descricao: 'Planejamento geral, normas gerais de ação (NGA), diretrizes, manuais e atos administrativos.'
    },
    subcomando: {
      codigo: 'subcomando',
      nome: 'Gabinete do Subcomando',
      artigo: 'Art. 7º, II; Art. 11',
      descricao: 'Coordenação das Inspetorias, ocorrências de destaque, propostas de distribuição de pessoal e férias.'
    },
    pessoal_rh: {
      codigo: 'pessoal_rh',
      nome: 'Inspetoria de Pessoal (RH e Carreira)',
      artigo: 'Art. 7º, III; Art. 12, III; Art. 22 e 25',
      descricao: 'Efetivo (limite 469), prontuários, chamada de emergência, juízo, toxicológico (2a6m) e avaliação semestral.'
    },
    logistica_licitacoes: {
      codigo: 'logistica_licitacoes',
      nome: 'Logística, Armamento e Licitações',
      artigo: 'Art. 12, III, g–i; Art. 26 e 28',
      descricao: 'Armamento, munições, IMPO/DEC, porte de arma, fardamento azul-marinho, patrimônio, PCA, licitações e contratos.'
    },
    operacoes: {
      codigo: 'operacoes',
      nome: 'Inspetoria de Operações',
      artigo: 'Art. 7º, IV; Art. 12, IV',
      descricao: 'Ordens de Serviço Operacionais, Equipes e Postos, Telefone 153, radiocomunicação e estatística operacional.'
    },
    capacitacao: {
      codigo: 'capacitacao',
      nome: 'Assessoria de Capacitação e Treinamento',
      artigo: 'Art. 7º, II, b; Art. 13, 19 e 34',
      descricao: 'Cursos de formação (Matriz Nacional), atualização, especialização, frequência e cadastro de instrutores.'
    },
    corregedoria: {
      codigo: 'corregedoria',
      nome: 'Corregedoria GCM',
      artigo: 'Art. 7º, V e § 3º; Art. 15 e 29',
      descricao: 'Órgão de controle interno independente: sindicâncias, PAD, correições, estágio probatório e relatórios de disparo.'
    },
    ouvidoria: {
      codigo: 'ouvidoria',
      nome: 'Ouvidoria GCM',
      artigo: 'Art. 7º, VI; Art. 8º, 16 e 29',
      descricao: 'Órgão de controle externo independente: protocolos do Portal Público, linha do tempo, sigilo e relatórios.'
    },
    ascom: {
      codigo: 'ascom',
      nome: 'Assessoria de Comunicação (Portal e Redes)',
      artigo: 'Art. 14, III',
      descricao: 'Publicação de notícias com foto no Portal Público, redes sociais oficiais e transparência.'
    },
    agente: {
      codigo: 'agente',
      nome: 'Área do Servidor (Agente GCM)',
      artigo: 'Art. 23, 24 e 25',
      descricao: 'Acesso do servidor: Escala e Ponto, CCO Viaturas, normas, cursos e ouvidoria interna.'
    }
  };

  function normLogin(txt) {
    return String(txt || '').trim().toLowerCase().replace(/\s+/g, '');
  }

  function clonar(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Contas padrão: Administrador (administrador / admin123) + exemplo de servidor comum
  const DEFAULT_USERS = [
    {
      id: 'USR-ADMIN-001',
      login: 'administrador',
      senha: 'admin123',
      nome: 'Administrador Geral — GCM Valparaíso',
      matricula: '0000',
      cargo: 'Administrador do Sistema',
      equipe: 'Comando / Adm',
      ativo: true,
      isAdmin: true,
      setores: Object.keys(SETORES_LC102),
      escalaPerfil: 'ADMIN',
      ccoPerfil: 'admin',
      criadoEm: '13/12/2026'
    },
    {
      id: 'USR-CMD-002',
      login: 'comandante',
      senha: 'cmd123',
      nome: 'Comandante da Guarda Municipal (CC-AE)',
      matricula: '0001',
      cargo: 'Comandante da Guarda Municipal',
      equipe: 'Gabinete do Comando',
      ativo: true,
      isAdmin: false,
      setores: ['comando', 'operacoes', 'pessoal_rh', 'logistica_licitacoes', 'capacitacao', 'ascom'],
      escalaPerfil: 'ADMIN',
      ccoPerfil: 'admin',
      criadoEm: '13/12/2026'
    },
    {
      id: 'USR-SUB-003',
      login: 'subcomandante',
      senha: 'sub123',
      nome: 'Subcomandante da Guarda Municipal (CC-01)',
      matricula: '0002',
      cargo: 'Subcomandante da Guarda Municipal',
      equipe: 'Gabinete do Subcomando',
      ativo: true,
      isAdmin: false,
      setores: ['subcomando', 'operacoes', 'pessoal_rh', 'logistica_licitacoes', 'capacitacao'],
      escalaPerfil: 'ADMIN',
      ccoPerfil: 'admin',
      criadoEm: '13/12/2026'
    },
    {
      id: 'USR-INSP-OP-004',
      login: 'inspetor.op',
      senha: 'insp123',
      nome: 'Inspetor de Operações (CC-03)',
      matricula: '0003',
      cargo: 'Inspetor de Operações',
      equipe: 'Inspetoria de Operações',
      ativo: true,
      isAdmin: false,
      setores: ['operacoes', 'agente'],
      escalaPerfil: 'ADMIN',
      ccoPerfil: 'admin',
      criadoEm: '13/12/2026'
    },
    {
      id: 'USR-INSP-RH-005',
      login: 'inspetor.rh',
      senha: 'rh123',
      nome: 'Inspetor de Pessoal e Logística (CC-03)',
      matricula: '0004',
      cargo: 'Inspetor de Pessoal e Logística',
      equipe: 'Inspetoria de Pessoal e Logística',
      ativo: true,
      isAdmin: false,
      setores: ['pessoal_rh', 'logistica_licitacoes', 'capacitacao', 'agente'],
      escalaPerfil: 'ADMIN',
      ccoPerfil: 'visualizador',
      criadoEm: '13/12/2026'
    },
    {
      id: 'USR-CORR-006',
      login: 'corregedor',
      senha: 'corr123',
      nome: 'Corregedor da Guarda Municipal (CC-03)',
      matricula: '0005',
      cargo: 'Corregedor da Guarda Municipal',
      equipe: 'Corregedoria (Independente)',
      ativo: true,
      isAdmin: false,
      setores: ['corregedoria'],
      escalaPerfil: 'AGENTE',
      ccoPerfil: 'visualizador',
      criadoEm: '13/12/2026'
    },
    {
      id: 'USR-OUV-007',
      login: 'ouvidor',
      senha: 'ouv123',
      nome: 'Ouvidor da Guarda Municipal (CC-03)',
      matricula: '0006',
      cargo: 'Ouvidor da Guarda Municipal',
      equipe: 'Ouvidoria (Independente)',
      ativo: true,
      isAdmin: false,
      setores: ['ouvidoria'],
      escalaPerfil: 'AGENTE',
      ccoPerfil: 'visualizador',
      criadoEm: '13/12/2026'
    },
    {
      id: 'USR-AGENTE-008',
      login: 'agente01',
      senha: '123456',
      nome: 'Agente GCM Padrão (Exemplo Normal)',
      matricula: '0050',
      cargo: 'Agente da Guarda Municipal',
      equipe: 'Equipe Alfa',
      ativo: true,
      isAdmin: false,
      setores: ['agente'],
      escalaPerfil: 'AGENTE',
      ccoPerfil: 'visualizador',
      criadoEm: '13/12/2026'
    }
  ];

  // Dados CMS públicos (lidos pelo Portal Público e editados pela Intranet)
  const CMS_DEFAULTS = {
    versaoSchema: '10.0',
    ultimaSincronizacao: '13/12/2026',
    redes_sociais: {
      Instagram: '',
      Facebook: '',
      YouTube: '',
      WhatsApp: ''
    },
    noticias: [
      {
        id: 'NOT-2026-05',
        categoria: 'TRANSPARÊNCIA',
        titulo: 'Guarda Civil Municipal de Valparaíso de Goiás lança Portal Oficial de Transparência e Ouvidoria',
        subtitulo: 'Novo ambiente digital reúne informações institucionais, notícias, acompanhamento de processos em linha do tempo e integração com a Intranet.',
        imagem: './noticia-1.jpg',
        dataPublicacao: '13/12/2026',
        autor: 'Assessoria de Comunicação — GCM Valparaíso',
        conteudo: [
          'A Guarda Civil Municipal de Valparaíso de Goiás disponibiliza à população o seu Portal Oficial integrado à Intranet da corporação, estruturado conforme a Lei Complementar Municipal nº 102/2017 e a Lei Federal nº 13.022/2014.',
          'Por meio da plataforma, o cidadão pode consultar atos normativos, licitações, contratos, o Plano Estratégico 2026–2030 e registrar manifestações na Ouvidoria — incluindo solicitações, elogios, sugestões, reclamações e denúncias — com envio de documentos em PDF, fotos e vídeos e acompanhamento em linha do tempo.',
          'Na área restrita da Intranet, os órgãos de direção, inspetorias, corregedoria, ouvidoria e servidores contam com módulos dedicados e acesso integrado aos sistemas de Escala e Ponto e CCO Viaturas.'
        ]
      },
      {
        id: 'NOT-2026-04',
        categoria: 'OPERAÇÕES',
        titulo: 'Patrulhamento preventivo reforça a segurança nas unidades escolares e praças públicas do município',
        subtitulo: 'Rondas setoriais ampliam a presença comunitária nos horários de entrada e saída de estudantes e em espaços de convivência.',
        imagem: './noticia-2.jpg',
        dataPublicacao: '10/12/2026',
        autor: 'Inspetoria de Operações — GCM Valparaíso',
        conteudo: [
          'Em conformidade com o art. 5º, XVIII, da Lei Complementar nº 102/2017 e o Estatuto Geral das Guardas Municipais (Lei Federal nº 13.022/2014), a Guarda Civil Municipal intensificou o patrulhamento preventivo voltado à segurança escolar e proteção do patrimônio público.',
          'A atuação prioriza a prevenção primária, o diálogo contínuo com gestores escolares e o emprego organizado das equipes operacionais por setores, com pronta resposta pelo telefone 153.'
        ]
      },
      {
        id: 'NOT-2026-03',
        categoria: 'TECNOLOGIA',
        titulo: 'Modernização tecnológica integra Centro de Controle Operacional, Escala e Intranet Corporativa',
        subtitulo: 'Sistemas desenvolvidos para a corporação elevam a rastreabilidade, a transparência operacional e a eficiência do serviço público.',
        imagem: './noticia-3.jpg',
        dataPublicacao: '08/12/2026',
        autor: 'Gabinete do Comando — GCM Valparaíso',
        conteudo: [
          'Como parte do Eixo de Modernização Tecnológica do Plano Estratégico 2026–2030, a corporação unifica o acesso ao Centro de Controle Operacional (CCO Viaturas), à Escala e Folha de Ponto e aos módulos administrativos da Intranet.',
          'Cada servidor acessa os módulos correspondentes à sua função e nível hierárquico, garantindo controle interno, segurança da informação e prestação de contas.'
        ]
      },
      {
        id: 'NOT-2026-02',
        categoria: 'CAPACITAÇÃO',
        titulo: 'Efetivo participa de qualificação técnica em Instrumentos de Menor Potencial Ofensivo e atuação preventiva',
        subtitulo: 'Formação continuada fortalece o preparo técnico, a legalidade e o uso progressivo da força nas ações cotidianas.',
        imagem: './noticia-4.jpg',
        dataPublicacao: '04/12/2026',
        autor: 'Assessoria de Capacitação e Treinamento — GCM Valparaíso',
        conteudo: [
          'A qualificação técnica permanente constitui pilar previsto no art. 13 e art. 34 da Lei Complementar nº 102/2017. Os treinamentos contemplam o emprego responsável de IMPO/DEC, direitos humanos, atendimento ao cidadão e legislação aplicada.',
          'O controle de frequência, instrutores e aproveitamento é mantido de forma centralizada na Intranet para fins de progressão funcional na carreira.'
        ]
      },
      {
        id: 'NOT-2026-01',
        categoria: 'OUVIDORIA',
        titulo: 'Ouvidoria da GCM disponibiliza envio de anexos e acompanhamento em Linha do Tempo',
        subtitulo: 'Cidadãos podem enviar documentos, fotos e vídeos junto às manifestações e acompanhar cada etapa da tramitação por setor.',
        imagem: './noticia-5.jpg',
        dataPublicacao: '01/12/2026',
        autor: 'Ouvidoria — GCM Valparaíso',
        conteudo: [
          'O canal de Ouvidoria da Guarda Civil Municipal oferece o envio integrado de anexos e a consulta online em Linha do Tempo, exibindo a passagem do protocolo entre Ouvidoria, Corregedoria, Inspetorias e Comando.',
          'Todas as manifestações sigilosas têm sua fonte resguardada nos termos do art. 8º, parágrafo único, da Lei Complementar nº 102/2017 e da Lei Federal nº 13.460/2017.'
        ]
      }
    ],
    atos_normativos: [
      {
        id: 'AN-001',
        norma: 'Lei Complementar nº 102/2017',
        ementa: 'Dispõe sobre a Organização Básica da Guarda Municipal e a criação da respectiva carreira no Quadro de Pessoal do Município de Valparaíso de Goiás.',
        esfera: 'Municipal',
        situacao: 'Vigente',
        setorResponsavel: 'Gabinete do Comando'
      },
      {
        id: 'AN-002',
        norma: 'Lei Federal nº 13.022/2014',
        ementa: 'Dispõe sobre o Estatuto Geral das Guardas Municipais em todo o território nacional.',
        esfera: 'Federal',
        situacao: 'Vigente',
        setorResponsavel: 'Gabinete do Comando'
      },
      {
        id: 'AN-003',
        norma: 'Lei Complementar Municipal nº 001/1997',
        ementa: 'Regime Jurídico Único dos Servidores Públicos do Município de Valparaíso de Goiás (aplicação subsidiária — Art. 27 da LC 102/2017).',
        esfera: 'Municipal',
        situacao: 'Vigente',
        setorResponsavel: 'Inspetoria de Pessoal'
      },
      {
        id: 'AN-004',
        norma: 'Lei Federal nº 12.527/2011 (LAI)',
        ementa: 'Regula o acesso a informações públicas previsto na Constituição Federal.',
        esfera: 'Federal',
        situacao: 'Vigente',
        setorResponsavel: 'Ouvidoria GCM'
      }
    ],
    licitacoes: [
      {
        id: 'LIC-001',
        categoria: 'Licitações Fracassadas e Desertas',
        descricao: 'Divulgação transparente de certames sem interessados (desertos) ou com propostas desclassificadas (fracassados), acompanhada de justificativa administrativa.',
        status: 'Sem registros no exercício atual',
        badge: 'badge-cinza',
        setorResponsavel: 'Inspetoria de Pessoal e Logística'
      },
      {
        id: 'LIC-002',
        categoria: 'Plano de Contratações Anual (PCA)',
        descricao: 'Planejamento anual de aquisições de fardamento azul-marinho (Art. 28), equipamentos IMPO/DEC, armamento, viaturas, radiocomunicação e manutenção predial.',
        status: 'Em Elaboração — Exercício 2026/2027',
        badge: 'badge-amarelo',
        setorResponsavel: 'Inspetoria de Pessoal e Logística'
      },
      {
        id: 'LIC-003',
        categoria: 'Sanções Administrativas',
        descricao: 'Registro público de penalidades aplicadas a fornecedores por descumprimento contratual, conforme art. 156 da Lei Federal nº 14.133/2021.',
        status: 'Sem sanções vigentes',
        badge: 'badge-verde',
        setorResponsavel: 'Inspetoria de Pessoal e Logística'
      }
    ],
    contratos: [
      {
        id: 'CNT-001',
        categoria: 'Fornecimento de Bens',
        descricao: 'Aquisição de fardamentos azul-marinho, equipamentos de proteção, armamentos e materiais operacionais.',
        integracao: 'Portal da Transparência Municipal',
        status: 'Ativo / Monitorado'
      },
      {
        id: 'CNT-002',
        categoria: 'Prestação de Serviços',
        descricao: 'Manutenção de frota, conectividade, radiocomunicação, exames toxicológicos e sistemas operacionais.',
        integracao: 'Portal da Transparência Municipal',
        status: 'Ativo / Monitorado'
      },
      {
        id: 'CNT-003',
        categoria: 'Locações e Obras',
        descricao: 'Adequação da base operacional, reserva de armamento e infraestrutura física da corporação.',
        integracao: 'Portal da Transparência Municipal',
        status: 'Em Planejamento'
      }
    ],
    relatorios_gestao: [
      {
        id: 'REL-001',
        titulo: 'Relatório Trimestral de Atividades Operacionais',
        periodo: 'Exercício 2026',
        resumo: 'Consolidado de patrulhamento preventivo, segurança escolar, proteção patrimonial e atendimentos pelo 153.',
        status: 'Atualizado via Intranet'
      },
      {
        id: 'REL-002',
        titulo: 'Relatório Anual da Ouvidoria GCM (Art. 16, VII — LC 102/2017)',
        periodo: 'Exercício 2026',
        resumo: 'Indicadores de manifestações recebidas, encaminhamentos à Corregedoria e índice de resolutividade.',
        status: 'Atualização Automática'
      }
    ],
    ouvidoria_manifestacoes: [],
    erros_portal: []
  };

  // Dados internos exclusivos da Intranet (estruturados pelos artigos da LC 102/2017)
  const INTRANET_DEFAULTS = {
    versao: '10.0',
    limiteCargosLei: 469,
    totalCargosCriados: 480,
    despachos_comando: [
      {
        id: 'DSP-2026-01',
        protocolo: 'PROC-GCM-001/2026',
        categoria: 'Efetivo e Orçamento (Art. 10, II)',
        assunto: 'Proposta de nomeação do efetivo aprovado e dotação de viaturas e equipamentos',
        decisao: 'Aprovado / Encaminhado ao Executivo',
        despacho: 'Encaminhe-se à Secretaria competente com manifestação favorável do Comando para estruturação operacional.',
        data: '13/12/2026',
        responsavel: 'Comandante da GCM'
      }
    ],
    reunioes_comando: [
      {
        id: 'REU-2026-01',
        data: '15/12/2026',
        orgao: 'Comando, Subcomando e Inspetorias',
        pauta: 'Alinhamento operacional, escalas 24x72 e procedimentos do Centro de Operações (153)',
        encaminhamentos: 'Definir setores prioritários no CCO Viaturas e padronizar cartões-programa na Escala.',
        responsavel: 'Gabinete do Comando'
      }
    ],
    urgencias_subcomando: [
      {
        id: 'URG-2026-01',
        tipo: 'Providência Urgente (Art. 11, IX)',
        titulo: 'Reforço preventivo em área escolar e praças públicas no turno noturno',
        medida: 'Redirecionada guarnição de apoio com registro no CCO e ciência imediata encaminhada ao Comandante.',
        data: '13/12/2026',
        cienciaComando: 'Pendente de Ciência'
      }
    ],
    diretrizes_comando: [
      {
        id: 'DIR-2026-01',
        numero: 'NGA nº 001/2026',
        tipo: 'Norma Geral de Ação',
        titulo: 'Padronização de Uniforme Azul-Marinho e Apresentação Individual (Art. 28 — LC 102/2017)',
        responsavel: 'Gabinete do Comando',
        data: '13/12/2026',
        status: 'Vigente',
        conteudo: 'Estabelece o padrão de uso do uniforme azul-marinho, brasão institucional e equipamentos operacionais em serviço.'
      },
      {
        id: 'DIR-2026-02',
        numero: 'POP nº 002/2026',
        tipo: 'Manual / POP',
        titulo: 'Protocolo de Uso Progressivo da Força e Emprego de IMPO/DEC (Art. 3º, V)',
        responsavel: 'Gabinete do Comando / Inspetoria de Operações',
        data: '13/12/2026',
        status: 'Vigente',
        conteudo: 'Define critérios técnicos de legalidade, necessidade e proporcionalidade no uso de instrumentos de menor potencial ofensivo.'
      }
    ],
    ocorrencias_subcomando: [
      {
        id: 'SUB-2026-01',
        tipo: 'Acompanhamento Operacional',
        titulo: 'Planejamento de Rondas Escolares e Proteção Patrimonial por Setores',
        setor: 'Inspetoria de Operações',
        data: '13/12/2026',
        status: 'Em Acompanhamento',
        detalhes: 'Alinhamento entre Subcomando e Inspetoria de Operações para cobertura nos horários de entrada e saída escolar.'
      }
    ],
    propostas_ferias_pessoal: [
      {
        id: 'FER-2026-01',
        servidor: 'Turma 2026 — Efetivo Geral',
        tipo: 'Distribuição de Efetivo',
        periodo: '1º Semestre / 2027',
        status: 'Em Análise pelo Comando',
        justificativa: 'Proposta de alocação equilibrada entre Equipes Alfa, Bravo, Charlie, Delta e expediente administrativo.'
      }
    ],
    efetivo_rh: [
      {
        id: 'EF-001',
        matricula: '0050',
        nome: 'Anderson Pereira Costa',
        cargo: 'Agente da Guarda Municipal',
        classe: 'Classe Inicial — Padrão I',
        estagioProbatorio: 'Em Curso',
        equipe: 'Equipe Alfa',
        telefoneEmergencia: '(61) 99999-0000',
        endereco: 'Valparaíso de Goiás - GO',
        cnh: 'AB',
        ultimoToxicologico: '2026-06-15',
        situacao: 'Ativo'
      }
    ],
    apresentacoes_juizo: [],
    avaliacoes_desempenho: [],
    armamento_logistica: [
      {
        id: 'LOG-001',
        categoria: 'IMPO / DEC',
        descricao: 'Dispositivo Elétrico Incapacitante (DEC) — Kit Operacional',
        patrimonio: 'PAT-GCM-001',
        responsavel: 'Reserva de Material — Inspetoria de Logística',
        porteStatus: 'Regular / Certificado',
        situacao: 'Disponível na Reserva'
      },
      {
        id: 'LOG-002',
        categoria: 'Fardamento (Art. 28)',
        descricao: 'Uniforme Operacional Azul-Marinho Padronizado + Brasão GCM',
        patrimonio: 'EST-UNIF-2026',
        responsavel: 'Almoxarifado GCM',
        porteStatus: 'Não se aplica',
        situacao: 'Em Estoque'
      }
    ],
    ordens_operacoes: [
      {
        id: 'OSO-2026-01',
        numero: 'OSO nº 001/2026',
        titulo: 'Operação Ronda Escolar Preventiva e Praças Públicas',
        equipes: 'Equipes Alfa, Bravo, Charlie e Delta',
        canalRadio: 'Canal 01 — CCO / Telefone 153',
        data: '13/12/2026',
        status: 'Em Execução',
        orientacoes: 'Presença ostensiva preventiva nas unidades escolares municipais e logradouros prioritários, reportando via CCO Viaturas.'
      }
    ],
    estatisticas_operacionais: [
      {
        id: 'EST-2026-12',
        periodo: 'Dezembro/2026',
        rondasEscolares: 42,
        rondasPatrimoniais: 118,
        ocorrencias153: 27,
        apoioEventos: 4,
        observacoes: 'Consolidação inicial de indicadores operacionais da Inspetoria de Operações.'
      }
    ],
    cursos_capacitacao: [
      {
        id: 'CUR-2026-01',
        nome: 'Curso de Capacitação Técnica em IMPO e DEC',
        tipo: 'Especialização Operacional',
        cargaHoraria: '40h',
        instrutor: 'Instrutores Credenciados GCM',
        periodo: 'Novembro/2026',
        vagas: 64,
        status: 'Concluído'
      },
      {
        id: 'CUR-2027-01',
        nome: 'Atualização em Direitos Humanos, Lei 13.022/2014 e Atendimento ao Cidadão',
        tipo: 'Atualização Obrigatória (Art. 21, III)',
        cargaHoraria: '30h',
        instrutor: 'Assessoria de Capacitação e Treinamento',
        periodo: '1º Semestre/2027',
        vagas: 64,
        status: 'Programado'
      }
    ],
    instrutores: [
      {
        id: 'INST-001',
        nome: 'Corpo Docente — Matriz Curricular Nacional',
        especialidade: 'Legislação Aplicada, IMPO/DEC e Patrulhamento Preventivo',
        contato: 'capacitacao@gcmvalparaiso.go.gov.br',
        situacao: 'Credenciado'
      }
    ],
    corregedoria_procedimentos: [],
    corregedoria_disparos: []
  };

  function carregarCMS() {
    try {
      const bruto = localStorage.getItem(CMS_STORAGE_KEY);
      if (!bruto) {
        const inicial = clonar(CMS_DEFAULTS);
        localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(inicial));
        return inicial;
      }
      const parsed = JSON.parse(bruto);
      const merged = Object.assign(clonar(CMS_DEFAULTS), parsed);
      merged.redes_sociais = Object.assign(clonar(CMS_DEFAULTS.redes_sociais), parsed.redes_sociais || {});
      return merged;
    } catch (_) {
      return clonar(CMS_DEFAULTS);
    }
  }

  function salvarCMS(dados) {
    dados.ultimaSincronizacao = new Date().toLocaleString('pt-BR');
    try { localStorage.setItem(CMS_STORAGE_KEY, JSON.stringify(dados)); } catch (_) {}
    if (global.portalAPI && typeof global.portalAPI.salvarDados === 'function') {
      global.portalAPI.salvarDados(dados).catch(() => {});
    }
    return dados;
  }

  function carregarIntranet() {
    try {
      const bruto = localStorage.getItem(INTRANET_STORAGE_KEY);
      if (!bruto) {
        const inicial = clonar(INTRANET_DEFAULTS);
        localStorage.setItem(INTRANET_STORAGE_KEY, JSON.stringify(inicial));
        return inicial;
      }
      const parsed = JSON.parse(bruto);
      return Object.assign(clonar(INTRANET_DEFAULTS), parsed);
    } catch (_) {
      return clonar(INTRANET_DEFAULTS);
    }
  }

  function salvarIntranet(dados) {
    try { localStorage.setItem(INTRANET_STORAGE_KEY, JSON.stringify(dados)); } catch (_) {}
    return dados;
  }

  function carregarUsuarios() {
    try {
      const bruto = localStorage.getItem(USERS_STORAGE_KEY);
      let lista = bruto ? JSON.parse(bruto) : clonar(DEFAULT_USERS);
      if (!Array.isArray(lista) || !lista.length) lista = clonar(DEFAULT_USERS);
      // Garante que as contas-base da LC 102/2017 existam sem apagar contas criadas pelo admin
      DEFAULT_USERS.forEach((padrao) => {
        if (!lista.some(u => normLogin(u.login) === normLogin(padrao.login))) {
          lista.push(clonar(padrao));
        }
      });
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(lista));
      return lista;
    } catch (_) {
      return clonar(DEFAULT_USERS);
    }
  }

  function salvarUsuarios(lista) {
    try { localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(lista)); } catch (_) {}
    return lista;
  }

  function autenticarIntranet(loginDigitado, senhaDigitada) {
    const l = normLogin(loginDigitado);
    const s = String(senhaDigitada || '');
    if (!l || !s) return { ok: false, erro: 'Informe sua matrícula/login e senha.' };
    const users = carregarUsuarios();
    const u = users.find(x =>
      normLogin(x.login) === l ||
      (x.matricula && normLogin(x.matricula) === l)
    );
    if (!u) return { ok: false, erro: 'Matrícula ou login não encontrado no cadastro da Intranet.' };
    if (u.ativo === false) return { ok: false, erro: 'Conta desativada pelo Administrador do sistema.' };
    if (String(u.senha) !== s) return { ok: false, erro: 'Senha incorreta. Verifique e tente novamente.' };

    const sessao = {
      id: u.id,
      login: u.login,
      nome: u.nome,
      matricula: u.matricula || '',
      cargo: u.cargo || 'Agente da Guarda Municipal',
      equipe: u.equipe || '',
      isAdmin: !!u.isAdmin,
      setores: u.isAdmin ? Object.keys(SETORES_LC102) : (Array.isArray(u.setores) && u.setores.length ? u.setores : ['agente']),
      escalaPerfil: u.escalaPerfil || (u.isAdmin ? 'ADMIN' : 'AGENTE'),
      ccoPerfil: u.ccoPerfil || (u.isAdmin ? 'admin' : 'visualizador'),
      autenticadoEm: new Date().toLocaleString('pt-BR')
    };
    try { localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessao)); } catch (_) {}
    return { ok: true, sessao };
  }

  function lerSessaoIntranet() {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return (obj && obj.login) ? obj : null;
    } catch (_) {
      return null;
    }
  }

  function encerrarSessaoIntranet() {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(SSO_STORAGE_KEY);
    } catch (_) {}
  }

  // Prepara o passe SSO (Single Sign-On) antes de abrir Escala ou CCO
  // modo: 'auto' (entra automaticamente no perfil do usuário) ou 'login' (abre a tela de login própria do sistema)
  function prepararAcessoSistema(sistema, modo) {
    const s = lerSessaoIntranet();
    if (!s) return false;
    const payload = {
      ativo: true,
      sistema: sistema,
      modo: modo === 'login' ? 'login' : 'auto',
      login: s.login,
      nome: s.nome,
      matricula: s.matricula || '',
      isAdminIntranet: !!s.isAdmin,
      escalaPerfil: s.escalaPerfil || (s.isAdmin ? 'ADMIN' : 'AGENTE'),
      ccoPerfil: s.ccoPerfil || (s.isAdmin ? 'admin' : 'visualizador'),
      criadoEm: Date.now()
    };
    try {
      localStorage.setItem(SSO_STORAGE_KEY, JSON.stringify(payload));
      if (modo === 'login') {
        if (sistema === 'escala') localStorage.removeItem('gcm_valp_escala_sessao');
        if (sistema === 'cco') {
          localStorage.removeItem('cco_sessao_v3');
          sessionStorage.removeItem('cco_sessao_v3');
        }
      }
    } catch (_) {}
    return true;
  }

  function publicarNoticia(novaNoticia) {
    const dados = carregarCMS();
    const item = Object.assign({
      id: 'NOT-' + Date.now(),
      categoria: 'INSTITUCIONAL',
      dataPublicacao: new Date().toLocaleDateString('pt-BR'),
      autor: 'Assessoria de Comunicação — GCM Valparaíso',
      imagem: './noticia-1.jpg',
      conteudo: []
    }, novaNoticia);
    dados.noticias.unshift(item);
    return salvarCMS(dados);
  }

  function definirSetorDestinoOuvidoria(assunto) {
    const a = String(assunto || '').toLowerCase();
    if (a.includes('corregedoria') || a.includes('conduta')) return 'Corregedoria GCM';
    if (a.includes('patrulhamento') || a.includes('ronda') || a.includes('trânsito') || a.includes('transito')) return 'Inspetoria de Operações';
    if (a.includes('patrimônio') || a.includes('patrimonio') || a.includes('escola')) return 'Gabinete do Subcomando';
    if (a.includes('processo') || a.includes('transparência') || a.includes('transparencia')) return 'Inspetoria de Pessoal e Logística';
    return 'Gabinete do Comando / Ouvidoria';
  }

  function criarTramitacaoInicial(reg) {
    const setorDestino = definirSetorDestinoOuvidoria(reg.assunto);
    const qtdAnexos = (reg.anexos || []).length;
    const textoAnexos = qtdAnexos > 0 ? (' com ' + qtdAnexos + ' arquivo(s) anexado(s)') : '';
    return [
      {
        etapa: 1,
        titulo: 'Protocolo Registrado',
        setor: 'Portal Público — Ouvidoria Digital',
        status: 'concluida',
        dataHora: reg.dataHora,
        descricao: 'Manifestação do tipo ' + reg.tipo + ' registrada oficialmente' + textoAnexos + ' sob o protocolo ' + reg.protocolo + '.'
      },
      {
        etapa: 2,
        titulo: 'Triagem e Análise Preliminar',
        setor: 'Ouvidoria GCM (Art. 16 — LC 102/2017)',
        status: 'em_andamento',
        dataHora: reg.dataHora,
        descricao: 'Manifestação recebida na fila da Ouvidoria para conferência documental, classificação de prioridade e garantia de sigilo.'
      },
      {
        etapa: 3,
        titulo: 'Encaminhamento ao Setor Competente',
        setor: setorDestino,
        status: 'pendente',
        dataHora: 'Aguardando movimentação',
        descricao: 'Será encaminhada eletronicamente via Intranet ao setor responsável (' + setorDestino + ') para conhecimento e providências.'
      },
      {
        etapa: 4,
        titulo: 'Em Averiguação e Diligência',
        setor: setorDestino,
        status: 'pendente',
        dataHora: 'Aguardando movimentação',
        descricao: 'Apuração técnica dos fatos relatados, análise dos anexos enviados e emissão de parecer setorial.'
      },
      {
        etapa: 5,
        titulo: 'Resposta Oficial e Conclusão',
        setor: 'Ouvidoria GCM',
        status: 'pendente',
        dataHora: 'Prazo legal: até 30 dias (Lei nº 13.460/2017)',
        descricao: 'Consolidação da resposta oficial e disponibilização da conclusão ao manifestante.'
      }
    ];
  }

  global.GCMIntranetBridge = {
    STORAGE_KEY: CMS_STORAGE_KEY,
    INTRANET_STORAGE_KEY: INTRANET_STORAGE_KEY,
    USERS_STORAGE_KEY: USERS_STORAGE_KEY,
    SESSION_STORAGE_KEY: SESSION_STORAGE_KEY,
    SSO_STORAGE_KEY: SSO_STORAGE_KEY,
    SETORES_LC102: SETORES_LC102,
    MAX_DESTAQUES_HOME: 5,
    carregarCMS: carregarCMS,
    salvarCMS: salvarCMS,
    carregarIntranet: carregarIntranet,
    salvarIntranet: salvarIntranet,
    carregarUsuarios: carregarUsuarios,
    salvarUsuarios: salvarUsuarios,
    autenticarIntranet: autenticarIntranet,
    lerSessaoIntranet: lerSessaoIntranet,
    encerrarSessaoIntranet: encerrarSessaoIntranet,
    prepararAcessoSistema: prepararAcessoSistema,
    publicarNoticia: publicarNoticia,
    definirSetorDestinoOuvidoria: definirSetorDestinoOuvidoria,
    criarTramitacaoInicial: criarTramitacaoInicial
  };
})(window);
