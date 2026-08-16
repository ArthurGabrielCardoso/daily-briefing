import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { parseAnyBriefing, isNewsletter, type AnyBriefing } from '@/types/briefing';
import { useAudioManifest, useNarration } from '@/hooks/useNarration';
import { materiaOffsets, readBlocksOf } from '@shared/readBlocks.js';
import { ReadingProvider } from '@/components/ReadBlock';
import { Masthead } from '@/components/Masthead';
import { SeuDia } from '@/components/SeuDia';
import { Capa } from '@/components/Capa';
import { Materia } from '@/components/Materia';
import { RadarRapido } from '@/components/RadarRapido';
import { Encerramento } from '@/components/Encerramento';
import { NewsletterArticle } from '@/components/NewsletterArticle';
import { StickyPlayer } from '@/components/StickyPlayer';
import { EditionNav } from '@/components/EditionNav';
import { SectionRail, type RailItem } from '@/components/SectionRail';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; briefing: AnyBriefing };

export function BriefingPage() {
  const { date } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const url = date ? `/api/briefings/${date}` : '/api/briefings/latest';
    setState({ kind: 'loading' });

    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error('Edição não encontrada.');
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        const briefing = parseAnyBriefing(json);
        // "/" resolves to the newest edition and settles on its permalink.
        if (!date) {
          navigate(`/briefing/${briefing.date}`, { replace: true });
          return;
        }
        setState({ kind: 'ready', briefing });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          kind: 'error',
          message: err instanceof Error ? err.message : 'Não foi possível carregar a edição.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [date, navigate]);

  if (state.kind === 'loading') {
    return <div className="state-screen">Carregando o briefing…</div>;
  }
  if (state.kind === 'error') {
    return <div className="state-screen">{state.message}</div>;
  }
  return <BriefingView briefing={state.briefing} />;
}

function useEditionDates() {
  const [dates, setDates] = useState<string[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch('/api/briefings')
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled && Array.isArray(json.dates)) setDates(json.dates);
      })
      .catch(() => {
        /* navigation between editions is a bonus — the page works without it */
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return dates;
}

function BriefingView({ briefing }: { briefing: AnyBriefing }) {
  useEffect(() => {
    document.title = `Briefing Diário — Arthur — ${new Date(
      briefing.date + 'T12:00:00'
    ).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  }, [briefing.date]);

  if (isNewsletter(briefing)) {
    return <NewsletterView briefing={briefing} />;
  }
  return <CardsView briefing={briefing} />;
}

/** The flowing, first-person long-read — the current format (from 13/08/2026). */
function NewsletterView({ briefing }: { briefing: Extract<AnyBriefing, { formato: 'newsletter' }> }) {
  const playerRef = useRef<HTMLDivElement>(null);
  const dates = useEditionDates();

  const readBlocks = useMemo(() => readBlocksOf(briefing), [briefing]);

  const railItems = useMemo<RailItem[]>(() => {
    const items: RailItem[] = [{ id: 'topo', label: 'Abertura' }];
    briefing.secoes.forEach((s) => items.push({ id: s.id, label: s.titulo }));
    if (briefing.leituras?.length) items.push({ id: 'leituras', label: 'O que eu li por aí' });
    items.push({ id: 'fechamento', label: 'Pra fechar' });
    return items;
  }, [briefing]);

  const { manifest } = useAudioManifest(briefing.date);
  const speech = useNarration(readBlocks, manifest, `briefing:pos:${briefing.date}`);

  return (
    <ReadingProvider
      value={{ activeIndex: speech.activeIndex, playFrom: speech.playFrom, enabled: speech.supported }}
    >
      <div className="briefing newsletter-page">
        <StickyPlayer speech={speech} anchorRef={playerRef} />
        <SectionRail items={railItems} />
        <Masthead edition={briefing} speech={speech} playerRef={playerRef} />
        <NewsletterArticle briefing={briefing} />
        <EditionNav dates={dates} current={briefing.date} />
      </div>
    </ReadingProvider>
  );
}

/** The original card-based layout — kept so every edition before 13/08/2026 still renders as published. */
function CardsView({ briefing }: { briefing: Extract<AnyBriefing, { materias: unknown }> }) {
  const playerRef = useRef<HTMLDivElement>(null);
  const dates = useEditionDates();

  const readBlocks = useMemo(() => readBlocksOf(briefing), [briefing]);
  const offsets = useMemo(() => materiaOffsets(briefing), [briefing]);

  const railItems = useMemo<RailItem[]>(() => {
    const items: RailItem[] = [{ id: 'capa', label: 'Capa' }];
    briefing.materias.forEach((m) => items.push({ id: m.id, label: m.titulo }));
    if (briefing.radar.length) items.push({ id: 'radar', label: 'Radar rápido' });
    items.push({ id: 'encerramento', label: 'Para fechar o dia' });
    return items;
  }, [briefing]);

  const { manifest } = useAudioManifest(briefing.date);
  const speech = useNarration(readBlocks, manifest, `briefing:pos:${briefing.date}`);

  return (
    <ReadingProvider
      value={{ activeIndex: speech.activeIndex, playFrom: speech.playFrom, enabled: speech.supported }}
    >
      <div className="briefing">
        <StickyPlayer speech={speech} anchorRef={playerRef} />
        <SectionRail items={railItems} />

        <Masthead edition={briefing} speech={speech} playerRef={playerRef} />
        <SeuDia seuDia={briefing.seuDia} />

        <main>
          <Capa capa={briefing.capa} readIndex={0} />
          {briefing.materias.map((materia, i) => (
            <Materia key={materia.id} materia={materia} readIndexOffset={offsets[i]} />
          ))}
          <RadarRapido radar={briefing.radar} />
        </main>

        <Encerramento encerramento={briefing.encerramento} />
        <EditionNav dates={dates} current={briefing.date} />
      </div>
    </ReadingProvider>
  );
}
