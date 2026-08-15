import { z } from 'zod';

/** Where a block sits inside a matéria's layout. */
export const slotSchema = z.enum(['top', 'inline', 'aside', 'bottom']);

export const fonteSchema = z.object({
  nome: z.string(),
  url: z.string(),
});

export const svgNameSchema = z.enum(['perimetro', 'bars', 'trend']);

/** Discriminated union used for cover art and radar thumbnails. */
export const mediaBlockSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('photo'),
    src: z.string(),
    alt: z.string(),
    credito: z.string(),
  }),
  z.object({
    kind: z.literal('video'),
    youtubeId: z.string(),
    start: z.number().optional(),
    legenda: z.string(),
  }),
  z.object({
    kind: z.literal('svg'),
    name: svgNameSchema,
    legenda: z.string().optional(),
  }),
  z.object({
    kind: z.literal('logo'),
    src: z.string(),
    alt: z.string(),
  }),
]);

/** Caption fragment that supports a single leading bold run. */
export const captionSchema = z.object({
  strong: z.string().optional(),
  text: z.string(),
});

const blockBase = {
  /** Layout slot. Defaults to 'inline'. */
  slot: slotSchema.optional(),
  /**
   * For inline blocks: render right after this paragraph index.
   * -1 places the block before the first paragraph.
   */
  afterParagraph: z.number().optional(),
};

/** Rich blocks that can be composed into a matéria. */
export const blockSchema = z.discriminatedUnion('kind', [
  z.object({
    ...blockBase,
    kind: z.literal('megaNumber'),
    numero: z.string(),
    label: z.string(),
    de: z.string().optional(),
  }),
  z.object({
    ...blockBase,
    kind: z.literal('statCard'),
    numero: z.string(),
    label: z.string(),
  }),
  z.object({
    ...blockBase,
    kind: z.literal('conceptBox'),
    termo: z.string(),
    texto: z.string(),
  }),
  z.object({
    ...blockBase,
    kind: z.literal('editorialImage'),
    src: z.string(),
    alt: z.string(),
    height: z.number(),
    caption: captionSchema,
    /** Extra bottom margin, matching the original spacer div. */
    marginBottom: z.number().optional(),
  }),
  z.object({
    ...blockBase,
    kind: z.literal('svgHero'),
    name: svgNameSchema,
    legenda: z.string().optional(),
  }),
  z.object({
    ...blockBase,
    kind: z.literal('videoEmbed'),
    youtubeId: z.string(),
    start: z.number().optional(),
    legenda: z.string(),
  }),
  z.object({
    ...blockBase,
    kind: z.literal('barChart'),
    rows: z.array(
      z.object({
        label: z.string(),
        valor: z.number(),
        texto: z.string(),
        cor: z.enum(['copilot-before', 'copilot-after', 'cursor', 'claude']),
      })
    ),
    nota: z.string().optional(),
  }),
]);

export const tagSchema = z.enum(['essencial', 'importante', 'acompanhar', 'curiosidade']);

export const variantSchema = z.enum([
  'dark-number',
  'side-image',
  'image-video',
  'dark-chart',
]);

export const materiaSchema = z.object({
  id: z.string(),
  tag: tagSchema,
  variant: variantSchema,
  titulo: z.string(),
  /** Each item becomes a clickable read block. */
  paragrafos: z.array(z.string()),
  blocks: z.array(blockSchema).optional(),
  /** Shows the "toque em qualquer parágrafo" affordance under the body. */
  readHint: z.boolean().optional(),
  fonte: fonteSchema,
});

export const radarItemSchema = z.object({
  categoria: z.string(),
  titulo: z.string(),
  texto: z.string(),
  thumb: mediaBlockSchema,
  fonte: fonteSchema,
});

export const briefingSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekday: z.string(),
  stats: z.object({
    destaques: z.number(),
  }),
  seuDia: z.object({
    agenda: z.string(),
    alerta: z.string().optional(),
  }),
  capa: z.object({
    eyebrow: z.string(),
    headline: z.string(),
    sub: z.string(),
    frase: z.string(),
    media: mediaBlockSchema,
    fonte: fonteSchema,
  }),
  materias: z.array(materiaSchema),
  radar: z.array(radarItemSchema),
  encerramento: z.object({
    ideiaPrincipal: z.string(),
    conceito: z.string(),
    reflexao: z.string(),
    assinatura: z.string(),
  }),
});

export type Fonte = z.infer<typeof fonteSchema>;
export type MediaBlock = z.infer<typeof mediaBlockSchema>;
export type Caption = z.infer<typeof captionSchema>;
export type Block = z.infer<typeof blockSchema>;
export type Slot = z.infer<typeof slotSchema>;
export type SvgName = z.infer<typeof svgNameSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type Variant = z.infer<typeof variantSchema>;
export type Materia = z.infer<typeof materiaSchema>;
export type RadarItem = z.infer<typeof radarItemSchema>;
export type Briefing = z.infer<typeof briefingSchema>;

export function parseBriefing(input: unknown): Briefing {
  return briefingSchema.parse(input);
}

/** Blocks assigned to a given slot, in declaration order. */
export function blocksIn(blocks: Block[] | undefined, slot: Slot): Block[] {
  if (!blocks) return [];
  return blocks.filter((b) => (b.slot ?? 'inline') === slot);
}

/** Inline blocks that follow a given paragraph index (-1 = before the first). */
export function blocksAfter(blocks: Block[] | undefined, index: number): Block[] {
  return blocksIn(blocks, 'inline').filter((b) => (b.afterParagraph ?? -1) === index);
}

/* =========================================================================
 * NEWSLETTER FORMAT (v2)
 * ---------------------------------------------------------------------
 * Introduced 13/08/2026 at Arthur's request: a single flowing long-read,
 * written in first person by Claude as a personal mentor — voice, opinion
 * and narrative structure, not a digest of cards. Editions before this date
 * keep using the schema above (`briefingSchema` / `Briefing`); this file
 * only ever *adds* types, it never repurposes the old ones, so every old
 * edition in seed/briefings/ keeps rendering exactly as it always has.
 *
 * Both formats share the same `fonteSchema` and `mediaBlockSchema` above.
 * ======================================================================= */

/** A short pulled quote, dropped into the flow of a section. */
export const pullQuoteSchema = z.object({
  texto: z.string(),
  creditos: z.string().optional(),
  /** Paragraph index (within the section) this quote follows. -1 = before the first. */
  afterParagraph: z.number(),
});

/** A single emphasized figure, woven inline rather than boxed like the old statCard. */
export const inlineStatSchema = z.object({
  numero: z.string(),
  label: z.string(),
  afterParagraph: z.number(),
});

/** Same glossary aside as the card format, just positioned by paragraph index. */
export const inlineConceptSchema = z.object({
  termo: z.string(),
  texto: z.string(),
  afterParagraph: z.number(),
});

/** One embedded photo/video/svg/logo, positioned by paragraph index. */
export const inlineMediaSchema = z.object({
  media: mediaBlockSchema,
  afterParagraph: z.number(),
});

/**
 * A hand-authored SVG, dropped in verbatim — the escape hatch for whatever
 * chart or illustration a given day calls for that the fixed `perimetro` /
 * `bars` / `trend` set does not cover. Added 13/08/2026 at Arthur's request
 * for real creative freedom day to day, not a fixed component per idea.
 * Must be a self-contained `<svg>...</svg>` string (no <script>, no external
 * refs) — it renders directly, sized by its container.
 */
export const inlineCustomVisualSchema = z.object({
  svg: z.string(),
  legenda: z.string().optional(),
  afterParagraph: z.number(),
});

/**
 * A subheading *inside* a section — "O que ele defende", "Minha visão",
 * "O que não é". Added 15/08/2026: a long section written as one flat run of
 * paragraphs reads as a wall, and the reference newsletter breaks its longest
 * pieces exactly this way, which is what makes a 14-minute read scannable.
 */
export const inlineSubheadSchema = z.object({
  texto: z.string(),
  afterParagraph: z.number(),
});

/**
 * A bullet list. `strong` is the lead-in that gets bolded — "O eSIM que
 * ativava antes do avião parar", then the explanation.
 *
 * Deliberately *not* part of the narration sequence (same as pull quotes and
 * stats): the audio walks `paragrafos` only, so a list must stay a scannable
 * restatement of something the surrounding prose already says. Substance that
 * exists only inside a list is substance the audio version silently loses.
 */
export const inlineListSchema = z.object({
  itens: z
    .array(
      z.object({
        strong: z.string().optional(),
        texto: z.string(),
      })
    )
    .min(1),
  afterParagraph: z.number(),
});

/**
 * Anything that can be dropped between two paragraphs of a section.
 *
 * This replaces the original one-of-each fields (`pullQuote`, `estatistica`,
 * `concept`, `media`, `visual`), which capped a section at a single photo and a
 * single quote — a real constraint on any day with more than one thing worth
 * showing. Those fields still parse and still render, so every edition already
 * published keeps working untouched; new editions should use `blocos`.
 */
export const sectionBlockSchema = z.discriminatedUnion('kind', [
  inlineSubheadSchema.extend({ kind: z.literal('subtitulo') }),
  inlineListSchema.extend({ kind: z.literal('lista') }),
  pullQuoteSchema.extend({ kind: z.literal('pullQuote') }),
  inlineStatSchema.extend({ kind: z.literal('estatistica') }),
  inlineConceptSchema.extend({ kind: z.literal('concept') }),
  inlineMediaSchema.extend({ kind: z.literal('media') }),
  inlineCustomVisualSchema.extend({ kind: z.literal('visual') }),
]);

export const newsletterSectionSchema = z.object({
  id: z.string(),
  /** Small label above the heading — a date, a place, a one-word frame. Optional. */
  kicker: z.string().optional(),
  titulo: z.string(),
  /** Flowing prose. Each entry is one read-aloud block, same contract as the old format. */
  paragrafos: z.array(z.string()).min(1),
  /** Blocks woven between paragraphs, rendered in declaration order within each slot. */
  blocos: z.array(sectionBlockSchema).optional(),
  /* Legacy single-block fields — kept so published editions keep rendering. */
  pullQuote: pullQuoteSchema.optional(),
  estatistica: inlineStatSchema.optional(),
  concept: inlineConceptSchema.optional(),
  media: inlineMediaSchema.optional(),
  visual: inlineCustomVisualSchema.optional(),
  fonte: fonteSchema,
});

/**
 * Other people's writing that fed this edition — the Substack that landed in
 * the inbox that morning, the piece that argued the opposite. Added 15/08/2026
 * at Arthur's request: he wants the day's newsletters read and built on, and
 * when someone else's work shapes an edition, the edition should say so and
 * send him to the original.
 */
export const leituraSchema = z.object({
  titulo: z.string(),
  /** Author or publication — "Leonardo Zeferino, IA para Negócios". */
  autor: z.string(),
  url: z.string(),
  /** One line, in first person, on why it is worth his time. */
  porque: z.string(),
});

export const newsletterBriefingSchema = z.object({
  formato: z.literal('newsletter'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekday: z.string(),
  /** e.g. "~9 minutos de leitura" */
  tempoLeitura: z.string(),
  /** Small eyebrow above the title. */
  kicker: z.string(),
  titulo: z.string(),
  subtitulo: z.string().optional(),
  /**
   * Opening epigraph — a real, verifiable quote (book, speech, film, poem)
   * that sets the day's mood. Required every edition since 13/08/2026, at
   * Arthur's request. It does not need to relate to the news below — its job
   * is tone, the way the Mia Couto line does in the reference newsletter.
   * Never invent the quote or the attribution; verify if in doubt.
   */
  epigrafe: z.object({
    texto: z.string(),
    autor: z.string(),
  }),
  /** Ritual opening line — "E aí, Arthur." or whatever the mentor voice settles into. */
  saudacao: z.string(),
  /** Personal opening paragraphs: the day, the inbox, the frame for what follows. Read-blocks. */
  abertura: z.array(z.string()).min(1),
  /** The raw facts behind the opening — kept structured even though `abertura` is where they get woven into prose. */
  seuDia: z.object({
    agenda: z.string(),
    alerta: z.string().optional(),
  }),
  secoes: z.array(newsletterSectionSchema).min(1),
  /** "O que eu li por aí" — the other newsletters and pieces behind today's edition. */
  leituras: z.array(leituraSchema).optional(),
  fechamento: z.object({
    paragrafos: z.array(z.string()).min(1),
    assinatura: z.string(),
  }),
});

export type PullQuote = z.infer<typeof pullQuoteSchema>;
export type InlineStat = z.infer<typeof inlineStatSchema>;
export type InlineConcept = z.infer<typeof inlineConceptSchema>;
export type InlineMedia = z.infer<typeof inlineMediaSchema>;
export type InlineCustomVisual = z.infer<typeof inlineCustomVisualSchema>;
export type InlineSubhead = z.infer<typeof inlineSubheadSchema>;
export type InlineList = z.infer<typeof inlineListSchema>;
export type SectionBlock = z.infer<typeof sectionBlockSchema>;
export type Leitura = z.infer<typeof leituraSchema>;
export type NewsletterSection = z.infer<typeof newsletterSectionSchema>;
export type NewsletterBriefing = z.infer<typeof newsletterBriefingSchema>;

/** Union of every edition shape the site can render. */
export const anyBriefingSchema = z.union([newsletterBriefingSchema, briefingSchema]);
export type AnyBriefing = Briefing | NewsletterBriefing;

export function parseAnyBriefing(input: unknown): AnyBriefing {
  return anyBriefingSchema.parse(input);
}

export function isNewsletter(b: AnyBriefing): b is NewsletterBriefing {
  return (b as { formato?: string }).formato === 'newsletter';
}

/**
 * Blocks that sit after a given paragraph of a section (-1 = before the first),
 * in render order.
 *
 * Legacy single-block fields come first, in the order the original renderer
 * used, so an edition published before `blocos` existed lays out byte for byte
 * as it did on the day — then anything from `blocos`, in declaration order.
 */
export function blocksAfterParagraph(section: NewsletterSection, index: number): SectionBlock[] {
  const out: SectionBlock[] = [];
  const at = (b: { afterParagraph: number } | undefined) => b && b.afterParagraph === index;

  if (at(section.media)) out.push({ kind: 'media', ...section.media! });
  if (at(section.visual)) out.push({ kind: 'visual', ...section.visual! });
  if (at(section.estatistica)) out.push({ kind: 'estatistica', ...section.estatistica! });
  if (at(section.concept)) out.push({ kind: 'concept', ...section.concept! });
  if (at(section.pullQuote)) out.push({ kind: 'pullQuote', ...section.pullQuote! });

  for (const bloco of section.blocos ?? []) {
    if (bloco.afterParagraph === index) out.push(bloco);
  }
  return out;
}
