# Memória — Briefing Diário do Arthur

Arquivo de contexto durável do briefing. Lido no início de cada edição, atualizado no fim. Objetivo: cada edição partir de onde a anterior parou, em vez de começar do zero. Mantenha enxuto — fatos e preferências duráveis, não histórico de notícias já publicadas (isso já está versionado nos JSONs em `seed/briefings/`).

## Quem é o Arthur

- Constrói a **VitallCam**: produto de saúde, anamnese digital e fluxo de pacientes. Repo `ArthurGabrielCardoso/VitallCam`, deploy na Vercel.
- Usa agente de código (Claude Code / similar) todo dia pra construir a VitallCam — até 10/08/2026, sempre em cima de modelo fechado, via API.
- Está construindo repertório em economia. Não presuma que ele já conhece termo técnico (Selic, IPCA, oferta de ações etc.) — sempre explique antes de analisar.
- Caixa de e-mail cheia de newsletter, notificação de Twitch (assiste League of Legends, xadrez, poker) e promoção de banco/fintech. Isso é ruído, não sinal — não vira alerta do dia só por aparecer como "importante" no Gmail.

## Como ele quer o briefing (atualizado 10/08/2026, após feedback da 1ª edição)

- **Menos rigidez na seleção.** Não force um número fixo de matérias nem uma ordem de peso de categoria pré-definida. Um dia rende 2 matérias, outro rende 6 — deixe o dia decidir. Corte agressivamente qualquer coisa sem relação real com o que ele faz ou acompanha, mesmo que seja "notícia grande" na mídia geral.
- **Tom: leitura pessoal, não reportagem.** Não abra explicando o fato como notícia pra só no fim colar um parágrafo de conexão com ele. Inverta: lidere pelo motivo de isso importar pra ele (ou pra VitallCam, ou pro repertório de economia que está construindo), e use o fato como sustentação — não como manchete.
- **Memória de verdade.** Ler este arquivo antes de escrever, e atualizá-lo depois. Não é decoração — é pra edição de amanhã já começar sabendo o que a de hoje aprendeu.
- **Leitura mais funda antes de escrever.** O resumo que a busca devolve não basta. Abrir a fonte primária (e, quando valer a pena, uma segunda fonte) com web_fetch antes de decidir que uma história entra na edição — não só pra confirmar número e data, mas pra pegar a nuance que o resumo automático perde.
- Gostou do resultado da 1ª edição (10/08/2026) no geral, mas achou robótico/genérico demais — quer sentir que foi escrito pra ele especificamente, não uma seleção de notícias do dia com um parágrafo de conexão colado no fim.

## Preferência geral de escrita do Arthur (vale pro briefing também)

Direto e conciso. Testa se dá pra cortar palavra sem perder o ponto. Nada de encher linguiça.

## Log de aprendizados por edição

- **10/08/2026** — primeira edição gerada automaticamente (Meta Muse Glimmer na capa; Intel, Pix internacional, OpenAI x Apple como matérias; Anvisa, Focus e Anthropic/Cuéllar no radar). Feedback do Arthur logo depois: gostou, mas pediu mais liberdade editorial, menos estrutura rígida, uso de memória entre edições, tom mais "informação pra mim" do que "notícia", e leitura mais funda das fontes antes de escrever. Este arquivo foi criado e o SKILL.md reescrito no mesmo dia em resposta — a próxima edição é o primeiro teste real do novo processo.
- **10/08/2026 (2ª edição, mesmo dia)** — Arthur pediu explicitamente pra rodar de novo com o SKILL.md reescrito, só pra ver o resultado do novo processo. Primeiro teste real do novo fluxo: capa e matéria de abertura viraram "Claude Code muda o padrão pra modo automático em 14/08" (TechCrunch + Help Net Security, com números concretos — 89% vs 13,6% — e citação direta do Boris Cherny), puxando pela relevância pessoal (ele usa Claude Code todo dia na VitallCam) em vez de puxar pelo tamanho da notícia. A OpenAI travar o Astra por risco cibernético virou a 2ª matéria, emparelhada de propósito com a primeira pela tensão editorial (mesma semana, duas empresas líderes discordando sobre quanto confiar em autonomia de agente) — esse tipo de conexão temática entre matérias é algo que a 1ª edição não tinha feito e vale repetir quando surgir naturalmente. O Muse Glimmer da Meta (que tinha sido capa na 1ª edição do dia) foi rebaixado pro radar aqui — é notícia grande, mas mais genérica pro que o Arthur especificamente acompanha; Claude Code e Astra bateram o filtro de relevância real com mais força. Boletim Focus manteve-se como matéria de economia com conceptBox de Selic. Não achei nada novo e genuinamente urgente no Gmail além do Spotify (mesmo alerta de horas atrás, ainda não resolvido) — não forcei alerta novo só por ser 2ª edição.
- **Aprendizado de processo**: quando duas notícias do mesmo dia têm tensão ou contraste real entre si (ex.: autonomia de agente sendo expandida numa empresa e travada em outra, na mesma semana), vale considerar emparelhá-las nas 2 primeiras matérias em vez de tratar como itens isolados — isso é o tipo de "liberdade editorial" que o Arthur pediu na 1ª edição.
