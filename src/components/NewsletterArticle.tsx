import { Fragment } from 'react';
import type { NewsletterBriefing, NewsletterSection, SectionBlock, Leitura } from '@/types/briefing';
import { blocksAfterParagraph } from '@/types/briefing';
import { newsletterOffsets } from '@shared/readBlocks.js';
import { ReadBlock } from './ReadBlock';
import { SourceLine } from './SourceLine';
import { ConceptBox, MediaBlockView } from './blocks';

function Block({ block }: { block: SectionBlock }) {
  switch (block.kind) {
    case 'subtitulo':
      return <h3 className="nl-subhead">{block.texto}</h3>;

    case 'lista':
      return (
        <ul className="nl-list">
          {block.itens.map((item, i) => (
            <li key={i}>
              {item.strong ? <b>{item.strong}</b> : null}
              {item.strong ? ' ' : null}
              {item.texto}
            </li>
          ))}
        </ul>
      );

    case 'media':
      return (
        <div className="nl-media">
          <MediaBlockView media={block.media} />
        </div>
      );

    case 'visual':
      return (
        <figure className="nl-custom-visual">
          {/* Trusted content: authored by the same pipeline that has write access to this repo. */}
          <div dangerouslySetInnerHTML={{ __html: block.svg }} />
          {block.legenda ? <figcaption className="cap">{block.legenda}</figcaption> : null}
        </figure>
      );

    case 'estatistica':
      return (
        <div className="nl-stat">
          <div className="nl-stat-num">{block.numero}</div>
          <div className="nl-stat-label">{block.label}</div>
        </div>
      );

    case 'concept':
      return (
        <div className="nl-concept">
          <ConceptBox termo={block.termo} texto={block.texto} />
        </div>
      );

    case 'pullQuote':
      return (
        <div className="nl-pullquote">
          <div className="nl-pullquote-text">&ldquo;{block.texto}&rdquo;</div>
          {block.creditos ? <div className="nl-pullquote-credit">{block.creditos}</div> : null}
        </div>
      );
  }
}

function Blocks({ section, index }: { section: NewsletterSection; index: number }) {
  const blocks = blocksAfterParagraph(section, index);
  if (!blocks.length) return null;
  return (
    <>
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </>
  );
}

function Section({ section, startIndex }: { section: NewsletterSection; startIndex: number }) {
  return (
    <section className="nl-section" id={section.id}>
      <div className="nl-wrap">
        {section.kicker ? <div className="nl-section-kicker">{section.kicker}</div> : null}
        <h2 className="nl-section-title">{section.titulo}</h2>
        <Blocks section={section} index={-1} />
        {section.paragrafos.map((texto, i) => (
          <Fragment key={i}>
            <ReadBlock index={startIndex + i}>{texto}</ReadBlock>
            <Blocks section={section} index={i} />
          </Fragment>
        ))}
        <SourceLine fonte={section.fonte} />
      </div>
    </section>
  );
}

/**
 * The other people's writing behind today's edition. Sits between the last
 * section and the sign-off — read it after the argument, not instead of it.
 */
function Leituras({ leituras }: { leituras: Leitura[] }) {
  return (
    <section className="nl-leituras" id="leituras">
      <div className="nl-wrap">
        <div className="nl-section-kicker">O que eu li por aí</div>
        <ul className="nl-leituras-list">
          {leituras.map((leitura) => (
            <li key={leitura.url}>
              <a href={leitura.url} target="_blank" rel="noopener">
                {leitura.titulo} ↗
              </a>
              <span className="nl-leitura-autor">{leitura.autor}</span>
              <p className="nl-leitura-porque">{leitura.porque}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function NewsletterArticle({ briefing }: { briefing: NewsletterBriefing }) {
  const { sectionStarts, fechamentoStart } = newsletterOffsets(briefing);

  return (
    <main className="newsletter">
      <div className="nl-hero nl-wrap" id="topo">
        <div className="nl-kicker">
          {briefing.kicker}
          <span className="nl-reading-time">{briefing.tempoLeitura}</span>
        </div>
        <h1 className="nl-title">{briefing.titulo}</h1>
        {briefing.subtitulo ? <p className="nl-subtitle">{briefing.subtitulo}</p> : null}
      </div>

      {briefing.epigrafe ? (
        <div className="nl-wrap">
          <div className="nl-epigraph">
            <div className="nl-epigraph-text">&ldquo;{briefing.epigrafe.texto}&rdquo;</div>
            <div className="nl-epigraph-author">{briefing.epigrafe.autor}</div>
          </div>
        </div>
      ) : null}

      <div className="nl-wrap nl-open">
        <div className="nl-greeting">{briefing.saudacao}</div>
        {briefing.abertura.map((texto, i) => (
          <ReadBlock key={i} index={i}>
            {texto}
          </ReadBlock>
        ))}
      </div>

      {briefing.secoes.map((section, i) => (
        <Section key={section.id} section={section} startIndex={sectionStarts[i]} />
      ))}

      {briefing.leituras?.length ? <Leituras leituras={briefing.leituras} /> : null}

      <div className="nl-close" id="fechamento">
        <div className="nl-wrap">
          {briefing.fechamento.paragrafos.map((texto, i) => (
            <ReadBlock key={i} index={fechamentoStart + i}>
              {texto}
            </ReadBlock>
          ))}
          <div className="nl-signature">{briefing.fechamento.assinatura}</div>
        </div>
      </div>
    </main>
  );
}
