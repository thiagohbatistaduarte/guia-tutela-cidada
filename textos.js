/* Textos-padrão do relatório preliminar de registro de área verde.
   Base: tese (caps. 2 a 5), Apêndice B (Guia de Tutela Cidadã) e base documental da Mata do Lareira.
   Normas vigentes em dezembro de 2026. Para alterar a redação, edite apenas este arquivo. */
window.TEXTOS = {
  versao: "dezembro de 2026",

  caracteristicas: [
    { k: "nascente", label: "Nascente ou olho d'água" },
    { k: "curso", label: "Córrego ou curso d'água" },
    { k: "represa", label: "Represa, lago ou barramento" },
    { k: "brejo", label: "Brejo ou área encharcada" },
    { k: "vegetacao", label: "Vegetação nativa ou mata" },
    { k: "arvores", label: "Árvores de grande porte" },
    { k: "fauna", label: "Presença de fauna (aves, mamíferos, outros)" },
    { k: "uso", label: "Uso comunitário (lazer, caminhada, memória do bairro)" },
    { k: "risco", label: "Encosta, erosão ou alagamento no entorno" }
  ],
  ameacas: [
    { k: "corte", label: "Corte ou poda drástica de árvores" },
    { k: "cerca", label: "Cercamento ou muro" },
    { k: "maquinas", label: "Máquinas ou movimentação de terra" },
    { k: "venda", label: "Placas de venda ou divisão em lotes" },
    { k: "aterro", label: "Aterro de nascente, brejo ou córrego" },
    { k: "entulho", label: "Entulho ou lixo" },
    { k: "obra", label: "Obra iniciada" },
    { k: "fogo", label: "Queimada" },
    { k: "canal", label: "Canalização ou desvio de água" },
    { k: "vazamento", label: "Vazamento, trinca ou erosão em represa" }
  ],

  apresentacao: (a) =>
    `Este relatório reúne as informações e o registro fotográfico produzidos pelo(a) responsável identificado(a) ao final sobre a área verde ${a.nome ? "denominada " + a.nome + ", " : ""}localizada em ${a.endereco || "endereço indicado na seção 2"}. Tem caráter preliminar e serve como ponto de partida para pedidos de informação, denúncias e representações aos órgãos competentes. Fundamenta-se no art. 225 da Constituição Federal, que assegura a todos o direito ao meio ambiente ecologicamente equilibrado e impõe ao Poder Público e à coletividade o dever de defendê-lo e preservá-lo para as presentes e futuras gerações.`,

  /* Cada fundamento: quando aparece (fn), título e texto. Só citações conferidas. */
  fundamentos: [
    { id: "dever", sempre: true, t: "Dever compartilhado de proteção",
      x: "A Constituição atribui a defesa do meio ambiente ao Poder Público e à coletividade (art. 225, caput). A participação dos cidadãos, porém, complementa e não substitui as responsabilidades da Administração, que deve manter cadastros atualizados, fiscalizar e aplicar a legislação. O Superior Tribunal de Justiça reconhece que a responsabilidade civil da Administração por danos ambientais decorrentes de sua omissão no dever de fiscalizar é solidária, de execução subsidiária (Súmula 652)." },
    { id: "info", sempre: true, t: "Direito à informação ambiental",
      x: "Qualquer pessoa tem direito de acesso às informações e aos documentos dos órgãos ambientais, sem necessidade de comprovar interesse específico (Lei n.º 12.527/2011; Lei n.º 10.650/2003). O Superior Tribunal de Justiça reconheceu o dever da Administração de divulgar a informação ambiental por iniciativa própria, de responder aos pedidos e de produzir a informação que deveria ter, com presunção em favor da publicidade (Tema 13 do IAC, REsp 1.857.098/MS). Se um dado que deveria existir não existe, como o registro de campo que fundamentou um parecer, essa ausência também é informação relevante." },
    { id: "conjunto", sempre: true, t: "A área deve ser avaliada como um conjunto",
      x: "Uma área verde não corresponde à soma de terrenos particulares. Ela integra um sistema que envolve vegetação, recursos hídricos, drenagem, estabilidade do solo, conectividade ecológica e qualidade de vida do entorno. A análise isolada de cada lote, licença ou intervenção pode deixar de considerar os efeitos cumulativos sobre esse conjunto, razão pela qual se pede a avaliação conjunta das intervenções na área." },
    { id: "nascente", quando: a => a.carac.nascente, t: "Nascentes",
      x: "O Código Florestal considera área de preservação permanente (APP) o entorno das nascentes e dos olhos d'água perenes, em raio mínimo de 50 metros (Lei n.º 12.651/2012, art. 4º, IV). O Supremo Tribunal Federal estendeu essa proteção às nascentes e olhos d'água intermitentes (ADI 4.903). A classificação de uma nascente como antrópica, que afasta a proteção, precisa apoiar-se em prova técnica de campo. No caso da Mata do Lareira, em Belo Horizonte, nascentes registradas como naturais foram reclassificadas como antrópicas sem sondagem do solo e sem fichas de campo, o que a própria Administração confirmou em resposta a pedido de informação." },
    { id: "curso", quando: a => a.carac.curso, t: "Cursos d'água",
      x: "As faixas marginais de qualquer curso d'água natural perene ou intermitente são APP, com largura mínima de 30 metros para cursos com menos de 10 metros de largura (Lei n.º 12.651/2012, art. 4º, I, a). O Superior Tribunal de Justiça firmou que essas faixas, também em área urbana consolidada, seguem o Código Florestal (Tema 1.010, REsp 1.770.760/SC). Desde a Lei n.º 14.285/2021, lei municipal pode definir faixas distintas em área urbana consolidada, ouvidos os conselhos de meio ambiente (art. 4º, §10). Na ausência dessa lei municipal, valem as faixas federais." },
    { id: "represa", quando: a => a.carac.represa || a.ameaca.vazamento, t: "Represas e barramentos",
      x: "O Código Florestal dispensa a faixa de proteção no entorno de acumulações de água com superfície inferior a 1 hectare, vedada nova supressão de vegetação nativa sem autorização do órgão ambiental (art. 4º, §4º). Essa dispensa alcança apenas as faixas dos incisos II e III do art. 4º, que tratam do entorno de lagos e reservatórios, e não a faixa marginal do curso d'água barrado (inciso I) nem o entorno das nascentes. No caso da Mata do Lareira, a decisão liminar na ação popular registrou que \"a dispensa de APP para reservatórios artificiais de pequenas dimensões não tem o condão de anular a proteção devida às nascentes naturais e às áreas brejosas\". Barramentos dependem de outorga do órgão estadual de recursos hídricos (Lei n.º 9.433/1997, art. 12) e podem estar sujeitos à Política Nacional de Segurança de Barragens (Lei n.º 12.334/2010)." },
    { id: "brejo", quando: a => a.carac.brejo, t: "Brejos e áreas úmidas",
      x: "Áreas brejosas cumprem funções de recarga hídrica e de drenagem e costumam estar associadas a nascentes. Na Mata do Lareira, foi a vistoria conjunta no local que levou à reclassificação de um ponto como brejo e à alteração da base cartográfica oficial, e a decisão liminar na ação popular protegeu expressamente as áreas brejosas. É preciso cuidado com o enquadramento: a lei só considera vereda a área úmida com presença de palmeiras de buriti (Lei n.º 12.651/2012, art. 3º, XII), e o uso impróprio dessa categoria enfraquece o pedido." },
    { id: "vegetacao", quando: a => a.carac.vegetacao || a.carac.arvores || a.ameaca.corte || a.ameaca.fogo, t: "Vegetação",
      x: "A supressão de vegetação depende de autorização do órgão ambiental. Em área de preservação permanente, a intervenção ou a supressão de vegetação nativa só é admitida nas hipóteses de utilidade pública, de interesse social ou de baixo impacto ambiental previstas em lei (Lei n.º 12.651/2012, art. 8º). O próprio Código prevê que o chefe do Poder Executivo declare de preservação permanente, por interesse social, áreas cobertas com vegetação destinadas, entre outras finalidades, a conter a erosão, proteger áreas úmidas e assegurar o bem-estar público (art. 6º)." },
    { id: "fato", quando: a => a.ameaca.venda || a.ameaca.obra || a.ameaca.maquinas || a.ameaca.cerca, t: "Loteamento antigo não autoriza degradação",
      x: "A aprovação antiga de um loteamento não autoriza, por si só, a supressão de vegetação ou a intervenção em área hoje protegida. O Superior Tribunal de Justiça não admite a teoria do fato consumado em matéria ambiental (Súmula 613). Esse fundamento foi utilizado na decisão liminar da Mata do Lareira para afastar o argumento de que a aprovação do loteamento, em 1948, legitimaria as intervenções." },
    { id: "prova", sempre: true, t: "Prova técnica e ônus da prova",
      x: "Nas ações de degradação ambiental, aplica-se a inversão do ônus da prova (Súmula 618 do Superior Tribunal de Justiça). Ainda assim, a experiência da Mata do Lareira mostra que os pedidos mais eficazes foram os apoiados em documentos da própria Administração e em prova técnica: a ação popular proposta por uma moradora com base nesses documentos obteve decisão liminar em cerca de dois meses, mantida pelo Tribunal de Justiça de Minas Gerais, ao passo que a ação civil pública proposta dois anos antes, sem prova técnica, não obteve a mesma proteção." }
  ],

  casos: {
    titulo: "Experiências de proteção em Belo Horizonte",
    intro: "A pesquisa que deu origem a este guia comparou cinco áreas verdes de Belo Horizonte. Em todas, a primeira resposta obtida pela mobilização foi uma lei que reconheceu o valor ecológico da área. A proteção material, porém, só se concretizou onde houve ato do Executivo acompanhado de meio de financiamento.",
    itens: [
      ["Mata do Lareira (Venda Nova)", "Lei municipal de reconhecimento do valor ecológico (Lei n.º 11.836/2025), sem restrições concretas à ocupação. Ação popular apoiada em documentos oficiais obteve liminar que suspendeu obras e alvarás de um lote e proibiu novas intervenções em nascentes, brejos e cursos d'água sem prévia vistoria técnica no local (1ª Vara dos Feitos da Fazenda Pública Municipal de Belo Horizonte, processo 1042913-60.2026.8.13.0024), decisão mantida pelo Tribunal de Justiça de Minas Gerais em agosto de 2026."],
      ["Mata do Jardim América (Oeste)", "A ação civil pública anterior havia sido julgada improcedente. Após ampla mobilização, a Lei n.º 11.712/2024 declarou o valor ecológico da área e o Decreto n.º 18.724/2024 a declarou de utilidade pública para desapropriação. A dívida de IPTU dos proprietários tornou viável a compensação."],
      ["Mata do Planalto (Norte)", "A Lei n.º 11.326/2021 declarou o valor ecológico da área e o Decreto n.º 17.775/2021 a declarou de utilidade pública para desapropriação, mas a indenização não havia sido paga, e a efetivação permanecia em discussão em 2026."],
      ["Lagoa do Nado (vetor norte)", "Mobilização comunitária iniciada em 1982. A aquisição do terreno foi autorizada em 1984 e o parque foi inaugurado em 1994."],
      ["Mata da Izidora (Norte)", "Projeto de lei de reconhecimento do valor ecológico aprovado em primeiro turno em 2025. O debate na Câmara expôs os limites da lei apenas declaratória, sem política pública e orçamento."]
    ]
  },

  pedidos: [
    { k: "vistoria", on: true, x: "a realização de vistoria técnica presencial na área, com registro de campo e com a participação de representantes da comunidade;" },
    { k: "info", on: true, x: "a informação sobre a existência de processos, alvarás, autorizações de supressão de vegetação ou licenças referentes à área, com cópia integral em formato digital;" },
    { k: "base", on: true, x: "a indicação da classificação da área no zoneamento e na base cartográfica oficial, com a data e o fundamento técnico de cada alteração;" },
    { k: "cautela", on: true, x: "que nenhuma nova licença, supressão de vegetação ou movimentação de terra seja autorizada em nascentes, brejos, cursos d'água e áreas de preservação permanente da área sem prévia vistoria técnica no local;" },
    { k: "conjunto", on: true, x: "a avaliação conjunta dos efeitos das intervenções pretendidas ou em curso na área, e não apenas lote a lote;" },
    { k: "fiscal", on: true, quando: a => Object.values(a.ameaca).some(Boolean), x: "a fiscalização imediata das intervenções descritas neste relatório, com verificação da existência e da validade das respectivas autorizações;" },
    { k: "retorno", on: true, x: "a comunicação ao(à) requerente das providências adotadas, com o número de protocolo deste pedido." }
  ],

  proximos: [
    "Protocole este relatório pelo canal oficial do órgão e guarde o número de protocolo.",
    "Envie um pedido de acesso à informação (Modelo 1 do guia) e anote o prazo de 20 dias.",
    "Se a resposta for incompleta, recorra em até 10 dias (Modelo 2).",
    "Continue fotografando os mesmos pontos ao longo do tempo e atualize este registro.",
    "Se houver risco imediato de dano, procure também o Ministério Público ou a Defensoria Pública (Modelo 3) e, em caso de risco a pessoas, a Defesa Civil (199)."
  ],

  aviso: "Relatório preliminar gerado pelo app Guia de Tutela Cidadã. Os fatos, as fotografias e as observações são de responsabilidade de quem fez o registro. Os fundamentos jurídicos são indicativos, referem-se às normas vigentes em dezembro de 2026 e não substituem a orientação de advogado, defensor público ou profissional técnico habilitado."
};
