/**
 * The narration sequence of an edition, in document order.
 *
 * Shared by the browser (highlighting, click-to-read) and the server (audio
 * generation) so the two can never disagree about which block is index N —
 * a mismatch would make the wrong paragraph light up mid-narration.
 *
 * Two edition shapes exist:
 *  - legacy ("cards"): capa.sub, then every matéria's paragrafos, in order.
 *  - newsletter (`formato === 'newsletter'`): abertura, then every seção's
 *    paragrafos, then fechamento — a single flowing read top to bottom.
 *
 * @param {object} briefing
 * @returns {string[]}
 */
export function readBlocksOf(briefing) {
  if (briefing.formato === 'newsletter') {
    const blocks = [...briefing.abertura];
    for (const secao of briefing.secoes) blocks.push(...secao.paragrafos);
    blocks.push(...briefing.fechamento.paragrafos);
    return blocks;
  }
  const blocks = [briefing.capa.sub];
  for (const materia of briefing.materias) blocks.push(...materia.paragrafos);
  return blocks;
}

/**
 * Global reading index of each matéria's first paragraph (legacy format only).
 * Index 0 is the cover lede, so the first matéria starts at 1.
 *
 * @param {{ materias: { paragrafos: string[] }[] }} briefing
 * @returns {number[]}
 */
export function materiaOffsets(briefing) {
  let next = 1;
  return briefing.materias.map((materia) => {
    const start = next;
    next += materia.paragrafos.length;
    return start;
  });
}

/**
 * Global reading index of each seção's first paragraph (newsletter format).
 * Index 0 is the first opening paragraph; `abertura.length` is where the
 * first seção starts, and the index right after the last seção is where
 * `fechamento` begins.
 *
 * @param {{ abertura: string[], secoes: { paragrafos: string[] }[] }} briefing
 * @returns {{ aberturaStart: number, sectionStarts: number[], fechamentoStart: number }}
 */
export function newsletterOffsets(briefing) {
  let next = briefing.abertura.length;
  const sectionStarts = briefing.secoes.map((secao) => {
    const start = next;
    next += secao.paragrafos.length;
    return start;
  });
  return { aberturaStart: 0, sectionStarts, fechamentoStart: next };
}
