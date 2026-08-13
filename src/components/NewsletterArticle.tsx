import { Fragment } from 'react';
import type { NewsletterBriefing, NewsletterSection } from '@/types/briefing';
import { extrasAfter } from '@/types/briefing';
import { newsletterOffsets } from '@shared/readBlocks.js';
import { ReadBlock } from './ReadBlock';
import { SourceLine } from './SourceLine';
import { ConceptBox, MediaBlockView } from './blocks';

function Extras({ section, index }: { section: NewsletterSection; index: number }) {
  const { pullQuote, estatistica, concept, media, visual } = extrasAfter(section, index);
  if (!pullQuote && !estatistica && !concept && !media && !visual) return null;
  return (
    <>
      {media ? (
        <div className="nl-media">
          <MediaBlockView media={media.media} />
        </div>
      ) : null}
      {visual ? (
        <figure className="nl-custom-visual">
          {/* Trusted content: authored by the same pipeline that has write access to this repo. */}
          <div dangerouslySetInnerHTML={{ __html: visual.svg }} />
          {visual.legenda ? <figcaption className="cap">{visual.legenda}</figcaption> : null}
        </figure>
      ) : null}
      {estatistica ? (
        <div className="nl-stat">
          <div className="nl-stat-num">{estatistica.numero}</div>
          <div className="nl-stat-label">{estatistica.label}</div>
        </div>
      ) : null}
      {concept ? (
        <div className="nl-concept">
          <ConceptBox termo={concept.termo} texto={concept.texto} />
        </div>
      ) : null}
      {pullQuote ? (
        <div className="nl-pullquote">
          <div className="nl-pullquote-text">&ldquo;{pullQuote.texto}&rdquo;</div>
          {pullQuote.creditos ? <div className="nl-pullquote-credit">{pullQuote.creditos}</div> : null}
        </div>
      ) : null}
    </>
  );
}

function Section({ section, startIndex }: { section: NewsletterSection; startIndex: number }) {
  return (
    <section className="nl-section" id={section.id}>
      <div className="nl-wrap">
        {section.kicker ? <div className="nl-section-kicker">{section.kicker}</div> : null}
        <h2 className="nl-section-title">{section.titulo}</h2>
        <Extras section={section} index={-1} />
        {section.paragrafos.map((texto, i) => (
          <Fragment key={i}>
            <ReadBlock index={startIndex + i}>{texto}</ReadBlock>
            <Extras section={section} index={i} />
          </Fragment>
        ))}
        <SourceLine fonte={section.fonte} />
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
