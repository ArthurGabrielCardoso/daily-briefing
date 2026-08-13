import type { Briefing } from '@/types/briefing';
import { ReadBlock } from './ReadBlock';
import { SourceLine } from './SourceLine';
import { MediaBlockView, SvgArt } from './blocks';

interface CapaProps {
  capa: Briefing['capa'];
  readIndex: number;
}

export function Capa({ capa, readIndex }: CapaProps) {
  const isPhoto = capa.media.kind === 'photo';
  return (
    <section className="capa" id="capa">
      <div className="wrap capa-grid">
        <div>
          <div className="eyebrow">{capa.eyebrow}</div>
          <h1 className="capa-headline">{capa.headline}</h1>
          <ReadBlock index={readIndex} className="capa-sub">
            {capa.sub}
          </ReadBlock>
          <p className="capa-frase">{capa.frase}</p>
          <SourceLine fonte={capa.fonte} />
        </div>
        <MediaBlockView
          media={capa.media}
          className="capa-media"
          style={isPhoto ? { height: '100%', minHeight: 340 } : undefined}
        />
      </div>
    </section>
  );
}

export { SvgArt };
