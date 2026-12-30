// Conteúdo da landing page pública (rota /).
// Tudo o que é texto comercial vive aqui para ser editado num só lugar.
// Os contactos usam os dados reais da Kamatambu; confirmar os preços antes de publicar.

export const marca = {
  nome: "KAMGEST",
};

export const navegacao = [
  { rotulo: "Como funciona", href: "#como-funciona" },
  { rotulo: "Funcionalidades", href: "#funcionalidades" },
  { rotulo: "Preços", href: "#precos" },
  { rotulo: "Perguntas", href: "#faq" },
  { rotulo: "Contacto", href: "#contacto" },
];

// Faixa em movimento do hero (equivalente ao marquee do Limelight).
export const ticker = [
  "Orçamentos",
  "Produção",
  "Stock e reservas",
  "Faturação AGT",
  "Tesouraria",
  "Comercial",
  "Compras",
  "Relatórios",
  "Permissões",
  "Contas correntes",
];

export const hero = {  titulo: "Comande a gráfica inteira a partir de",
  destaque: "um só sistema.",
  descricao:
    "Orçamentos, produção, stock, faturação certificada e tesouraria num único fluxo. Do primeiro contacto ao recibo, sem folhas de cálculo paralelas.",
  ctaPrimario: { rotulo: "Pedir demonstração", href: "#contacto" },
  ctaSecundario: { rotulo: "Ver como funciona", href: "#como-funciona" },
  prova: "Pensado para gráficas offset, digitais e de grande formato em Angola.",
  destaques: [
    { valor: "1", rotulo: "base de dados, sem duplicar" },
    { valor: "Kz", rotulo: "moeda e IVA configuráveis" },
    { valor: "AGT", rotulo: "documentos em conformidade" },
  ],
};

// Gráficas que usam o sistema.
export const clientes = {
  etiqueta: "Quem já produz com o KAMGEST",
  titulo: "Uma gráfica real, a produzir com o KAMGEST",
  itens: [
    {
      nome: "Kamatambu Oficinas de Artes Gráficas",
      cidade: "Luanda",
      segmento: "Offset, digital e grande formato",
      logo: "/landing/kamatambu.jpg",
    },
  ],
};

// Pessoas por trás do produto. As fotos ficam em /public/landing/equipa/.
export const equipa = {
  etiqueta: "Quem está por trás",
  titulo: "Pessoas que constroem o KAMGEST",
  descricao:
    "Sistema pensado e desenvolvido em Angola, com quem trabalha todos os dias na indústria gráfica.",
  membros: [
    {
      nome: "João Bemba",
      funcao: "Desenvolvedor e Ethical Hacking",
      nota: "Produto e desenvolvimento",
      foto: "/landing/joao-bemba.jpg",
      citacao:
        "Cada detalhe do KAMGEST nasce de ouvir quem trabalha todos os dias na gráfica.",
    },
    {
      nome: "Dr. Gabriel Mbangui",
      funcao: "Gerente Geral",
      nota: "Visão e estratégia",
      foto: "/landing/gabriel-mbangui.png",
      citacao:
        "Construímos o KAMGEST com bases sólidas e visão de futuro para as gráficas em Angola.",
    },
    {
      nome: "Celestino Moniz",
      funcao: "Desenvolvedor",
      nota: "Front-end e back-end",
      foto: "/landing/celestino-moniz.jpg",
      citacao:
        "Um bom sistema não se nota: só faz o trabalho da gráfica andar mais depressa.",
    },
  ],
};

export const passos = {
  etiqueta: "Do pedido ao recibo",
  titulo: "Quatro passos, sempre o mesmo fluxo",
  descricao:
    "Cada passo usa os dados do anterior. Ninguém volta a escrever o mesmo cliente, material ou preço.",
  itens: [
    {
      numero: "01",
      etiqueta: "Comercial",
      titulo: "Orçamente e feche",
      texto:
        "Propostas com tabelas de preço, descontos e materiais. Aprovado o orçamento, nasce a encomenda sem reescrever dados.",
    },
    {
      numero: "02",
      etiqueta: "Produção",
      titulo: "Produza com controlo",
      texto:
        "Pré-impressão, impressão, acabamento e qualidade com estados, responsáveis e prazos visíveis para toda a equipa.",
    },
    {
      numero: "03",
      etiqueta: "Faturação",
      titulo: "Fature e conforme",
      texto:
        "Faturas, recibos e notas com séries, IVA e retenções configuráveis, prontos para os requisitos da AGT.",
    },
    {
      numero: "04",
      etiqueta: "Gestão",
      titulo: "Feche o mês",
      texto:
        "Stock, reservas, contas correntes e tesouraria reconciliados. Relatórios que respondem antes da pergunta chegar.",
    },
  ],
};

export const funcionalidades = {
  etiqueta: "Um sistema, não sete ferramentas",
  titulo: "O trabalho todo no mesmo sítio",
  descricao:
    "Cada módulo partilha a mesma base. O que entra no stock aparece na produção; o que sai da produção chega à fatura.",
  itens: [
    {
      icone: "producao",
      metrica: "Fluxo único",
      titulo: "Produção que não se perde em papéis",
      texto:
        "Ordens de produção com pré-impressão, impressão, acabamento e controlo de qualidade. Atrasos e responsáveis à vista.",
    },
    {
      icone: "faturacao",
      metrica: "AGT",
      titulo: "Faturação que passa na auditoria",
      texto:
        "Séries documentais, IVA e retenções configuráveis. Emite faturas, recibos e notas sem sair do sistema.",
    },
    {
      icone: "stock",
      metrica: "Tempo real",
      titulo: "Stock sem roturas nem surpresas",
      texto:
        "Entradas, saídas, reservas e mínimos por material. Alertas antes de faltar papel a meio de uma tiragem.",
    },
    {
      icone: "tesouraria",
      metrica: "Kz",
      titulo: "Tesouraria com histórico",
      texto:
        "Caixa, bancos, dívidas e recebimentos num só extrato. Cada movimento com quem, quando e porquê.",
    },
  ],
};

export const resultados = {
  etiqueta: "O que muda",
  titulo: "Menos retrabalho, mais produção",
  itens: [
    {
      antes: "Orçamentos em folhas de cálculo",
      depois: "Proposta aprovada vira encomenda num clique",
    },
    {
      antes: "Produção em quadros e mensagens",
      depois: "Cada ordem com estado, prazo e responsável",
    },
    {
      antes: "Faturas conferidas à mão",
      depois: "Documentos emitidos com séries e IVA corretos",
    },
  ],
};

export const precos = {
  etiqueta: "Preços",
  titulo: "Um plano para cada dimensão de gráfica",
  descricao:
    "Escolha o plano adequado à sua gráfica. Cada plano indica os módulos e utilizadores incluídos.",
  nota: "Valores em kwanzas, por empresa. Sem custos de instalação.",
  planos: [
    {
      nome: "Essencial",
      resumo: "Para a gráfica que quer sair das folhas de cálculo.",
      precoMensal: 35000,
      precoAnualMensal: 29000,
      cta: "Pedir demonstração",
      href: "#contacto",
      itens: [
        "3 utilizadores",
        "Orçamentos e encomendas",
        "Produção e stock",
        "Faturação e recibos",
        "Suporte por email",
      ],
    },
    {
      nome: "Profissional",
      resumo: "Para quem já tem volume e precisa de controlo total.",
      precoMensal: 75000,
      precoAnualMensal: 62000,
      destaque: true,
      cta: "Pedir demonstração",
      href: "#contacto",
      itens: [
        "Utilizadores ilimitados",
        "Tudo do Essencial",
        "Tesouraria e contas correntes",
        "Relatórios e indicadores",
        "Perfis e permissões por módulo",
        "Suporte prioritário",
      ],
    },
    {
      nome: "Empresa",
      resumo: "Para grupos com várias unidades e requisitos próprios.",
      precoMensal: null,
      precoAnualMensal: null,
      cta: "Falar com vendas",
      href: "#contacto",
      itens: [
        "Tudo do Profissional",
        "Várias unidades de negócio",
        "Formação da equipa",
        "Integrações à medida",
        "Acompanhamento dedicado",
      ],
    },
  ],
  garantias: [
    "14 dias de teste",
    "Sem cartão",
    "Cancele quando quiser",
    "Dados exportáveis",
  ],
};

export const faq = {
  etiqueta: "Perguntas frequentes",
  titulo: "O que costumam perguntar antes de decidir",
  itens: [
    {
      pergunta: "Preciso de instalar alguma coisa?",
      resposta:
        "Não. O KAMGEST funciona no browser e pode ser instalado como aplicação no computador ou no telemóvel. Não há servidores para montar nem licenças por posto.",
    },
    {
      pergunta: "Serve para a minha gráfica?",
      resposta:
        "Foi desenhado para gráficas offset, digitais e de grande formato. Se trabalha com orçamentos, materiais, produção por etapas e faturação, encaixa no fluxo.",
    },
    {
      pergunta: "A faturação está conforme a AGT?",
      resposta:
        "O sistema trata séries documentais, IVA e retenções configuráveis. A conformidade final depende da parametrização da sua empresa e deve ser validada com o seu contabilista.",
    },
    {
      pergunta: "Os meus dados ficam seguros?",
      resposta:
        "Cada empresa tem os seus próprios dados, com perfis e permissões por módulo. O acesso é autenticado e as ações ficam registadas para auditoria.",
    },
    {
      pergunta: "Consigo trazer o que já tenho?",
      resposta:
        "Sim. Clientes, materiais e histórico podem ser importados a partir de ficheiros, com acompanhamento no arranque.",
    },
    {
      pergunta: "Quanto tempo demora a arrancar?",
      resposta:
        "Dias, não meses. A configuração inicial é guiada e a equipa começa a emitir documentos enquanto os dados são carregados.",
    },
  ],
};

export const contacto = {
  etiqueta: "Contacto",
  titulo: "Veja o KAMGEST com os seus dados",
  descricao:
    "Uma demonstração de 30 minutos, com o fluxo da sua gráfica: do orçamento à fatura. Sem apresentação genérica.",
  email: "comercial@kamatambu.com",
  telefone: "+244 936 192 668",
  telefoneHref: "+244936192668",
  whatsappHref:
    "https://wa.me/244936192668?text=Ol%C3%A1%2C%20gostaria%20de%20saber%20mais%20sobre%20o%20KAMGEST.",
  morada: "Luanda, Angola",
  horario: "Segunda a sexta, 8h às 17h",
  nota: "Resposta típica em menos de um dia útil.",
};

export const pedidoDemonstracao = {
  etiqueta: "Demonstração personalizada",
  titulo: "Vamos falar sobre a sua gráfica.",
  descricao: "Preencha os seus dados e entraremos em contacto.",
  sucesso: "Pedido enviado. A nossa equipa entra em contacto consigo em breve.",
  aviso: "Sem compromisso. Respondemos normalmente em 1 dia útil.",
};

export const rodape = {
  descricao:
    "Orçamentos, produção, stock, faturação e tesouraria num só lugar.",
  colunas: [
    {
      titulo: "Produto",
      links: [
        { rotulo: "Como funciona", href: "#como-funciona" },
        { rotulo: "Funcionalidades", href: "#funcionalidades" },
        { rotulo: "Preços", href: "#precos" },
      ],
    },
    {
      titulo: "Empresa",
      links: [
        { rotulo: "Contacto", href: "#contacto" },
        { rotulo: "Perguntas frequentes", href: "#faq" },
      ],
    },
    {
      titulo: "Acesso",
      links: [
        { rotulo: "Entrar na conta", href: "/login" },
      ],
    },
  ],
  notaFinal: "Feito para gráficas em Angola.",
};
