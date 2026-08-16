import { useState } from 'react';
import { cn } from '@/lib/utils';
import { imageSrc } from '@/lib/media';
import type { Caption, MediaBlock, SvgName } from '@/types/briefing';
import { SvgArt } from './SvgArt';

export { SvgArt, TerrainSvg } from './SvgArt';

/** Oversized figure with its unit label — the anchor of the "dark-number" variant. */
export function MegaNumber({
  numero,
  label,
  de,
}: {
  numero: string;
  label: string;
  de?: string;
}) {
  return (
    <div className="number-hero">
      <div>
        <div className="big-number">{numero}</div>
        <div className="big-number-label">{label}</div>
      </div>
      {de ? <div className="number-hero-of">{de}</div> : null}
    </div>
  );
}

export function StatCard({ numero, label }: { numero: string; label: string }) {
  return (
    <div className="stat-card">
      <div className="stat-card-num">{numero}</div>
      <div className="stat-card-label">{label}</div>
    </div>
  );
}

/** Glossary aside: a bolded term followed by its plain-language definition. */
export function ConceptBox({ termo, texto }: { termo: string; texto: string }) {
  return (
    <div className="concept-box">
      <b>{termo}</b> {texto}
    </div>
  );
}

function CaptionText({ caption }: { caption: Caption }) {
  return (
    <>
      {caption.strong ? <b>{caption.strong}</b> : null}
      {caption.text}
    </>
  );
}

/**
 * An `<img>` that never shows the browser's broken-image icon.
 *
 * Two layers, in order: the source is served through `/api/img`, which defeats
 * the hotlink and CORS refusals that were quietly turning real photos into
 * placeholders; and if even that fails, a failed load swaps in one of the
 * site's own illustrations rather than a broken-image icon.
 */
export function ImgWithFallback({
  src,
  alt,
  fallback = 'trend',
  className,
}: {
  src: string;
  alt: string;
  fallback?: SvgName;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <div className={cn('img-fallback-art', className)} role="img" aria-label={alt}>
        <SvgArt name={fallback} variant="hero" />
      </div>
    );
  }
  return (
    <img
      src={imageSrc(src)}
      alt={alt}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={() => setBroken(true)}
    />
  );
}

export function EditorialImage({
  src,
  alt,
  caption,
  style,
  fallback = 'trend',
}: {
  src: string;
  alt: string;
  caption: Caption;
  style?: React.CSSProperties;
  fallback?: SvgName;
}) {
  const [broken, setBroken] = useState(false);
  return (
    <div className={cn('editorial-img', broken && 'is-fallback')} style={style}>
      {broken ? (
        <div className="img-fallback-art">
          <SvgArt name={fallback} variant="hero" />
        </div>
      ) : (
        <img
          src={imageSrc(src)}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
        />
      )}
      <div className="cap">
        <CaptionText caption={caption} />
      </div>
    </div>
  );
}

export function SvgHero({
  name,
  legenda,
  className,
}: {
  name: SvgName;
  legenda?: string;
  className?: string;
}) {
  return (
    <div className={className ? `svg-hero ${className}` : 'svg-hero'}>
      <SvgArt name={name} variant="hero" />
      {legenda ? <div className="cap">{legenda}</div> : null}
    </div>
  );
}

export function VideoEmbed({
  youtubeId,
  start,
  legenda,
}: {
  youtubeId: string;
  start?: number;
  legenda: string;
}) {
  const src = `https://www.youtube.com/embed/${youtubeId}${start ? `?start=${start}` : ''}`;
  return (
    <>
      <div className="video-embed">
        <iframe src={src} title={legenda} allowFullScreen loading="lazy" />
      </div>
      <div className="video-cap">{legenda}</div>
    </>
  );
}

export function BarChart({
  rows,
  nota,
}: {
  rows: { label: string; valor: number; texto: string; cor: string }[];
  nota?: string;
}) {
  return (
    <div className="bar-chart">
      {rows.map((row) => (
        <div className="bar-row" key={row.label}>
          <div className="bar-label">{row.label}</div>
          <div className="bar-track">
            <div className={`bar-fill ${row.cor}`} style={{ width: `${row.valor}%` }}>
              <span>{row.texto}</span>
            </div>
          </div>
        </div>
      ))}
      {nota ? <div className="bar-chart-note">{nota}</div> : null}
    </div>
  );
}

/**
 * Renders any of the four media kinds (photo/video/svg/logo) the same way in
 * every context that embeds one — the cover, the radar cards, and now the
 * newsletter sections all go through this one switch.
 */
export function MediaBlockView({
  media,
  style,
  className,
  fallback = 'trend',
}: {
  media: MediaBlock;
  style?: React.CSSProperties;
  className?: string;
  fallback?: SvgName;
}) {
  switch (media.kind) {
    case 'photo':
      return (
        <EditorialImage
          src={media.src}
          alt={media.alt}
          caption={{ text: media.credito }}
          style={style}
          fallback={fallback}
        />
      );
    case 'video':
      return (
        <div className={className}>
          <VideoEmbed youtubeId={media.youtubeId} start={media.start} legenda={media.legenda} />
        </div>
      );
    case 'svg':
      return <SvgHero name={media.name} legenda={media.legenda} className={className} />;
    case 'logo':
      return (
        <div className={cn('svg-hero', className)} style={style}>
          <ImgWithFallback src={media.src} alt={media.alt} fallback={fallback} className="logo-img" />
        </div>
      );
  }
}
