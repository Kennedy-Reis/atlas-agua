import { useEffect, useState } from 'react';
import { AGE_PROFILES } from '../data/worldData';
import { MISSION_PHASES } from '../game/missionLogic';
import type { SaveSlot, SlotId, SlotView } from '../game/saveSlots';
import { DEFAULT_STORY_STATE, FAROIS_DA_ROTA, faroisAcesos } from '../game/storyLogic';
import type { AgeProfile } from '../types/game';
import { FullscreenButton, InstallOption } from './ScreenOptions';

interface TitleScreenProps {
  /** School year used by new stories; saved stories keep their own. */
  ageProfile: AgeProfile;
  slots: SlotView[];
  /** Highlighted slot, also started by Enter and Space. */
  suggestedSlotId: SlotId | null;
  onSelectAgeProfile: (profile: AgeProfile) => void;
  onStartNew: (slotId: SlotId) => void;
  onResume: (slotId: SlotId) => void;
  onDelete: (slotId: SlotId) => void;
}

const primaryButton = 'bg-[#e5a93c] text-[#142019] font-semibold hover:bg-[#f0ba52]';
const secondaryButton =
  'bg-[#17382d] border border-[#f6efe2]/25 text-[#f6efe2] font-semibold hover:border-[#e5a93c]/60';

function formatUpdatedAt(updatedAt: number): string {
  return new Date(updatedAt).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function SlotSummary({ save }: { save: SaveSlot }) {
  const { expedition, updatedAt } = save;
  const lit = faroisAcesos(expedition.story ?? DEFAULT_STORY_STATE);
  const year = AGE_PROFILES.find((p) => p.id === expedition.ageProfile)?.label;
  return (
    <>
      <div className="text-xs text-[#e8dec9]">
        Faróis {lit}/{FAROIS_DA_ROTA.length} · R$ {expedition.coins}
        {year ? ` · ${year}` : ''}
      </div>
      <div className="text-[11px] text-[#cfe0d8]/85">
        {expedition.story?.historiaCompleta
          ? 'Rio Livre'
          : MISSION_PHASES[expedition.missionPhase].chapterName}
        {updatedAt > 0 ? ` · Salva em ${formatUpdatedAt(updatedAt)}` : ''}
      </div>
    </>
  );
}

export function TitleScreen({
  ageProfile,
  slots,
  suggestedSlotId,
  onSelectAgeProfile,
  onStartNew,
  onResume,
  onDelete,
}: TitleScreenProps) {
  const [confirmingDelete, setConfirmingDelete] = useState<SlotId | null>(null);
  const newStoryYear = AGE_PROFILES.find((p) => p.id === ageProfile)?.ageRange;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Enter' && e.code !== 'Space') return;
      // A focused button (such as delete) must receive its own key press.
      if (e.target instanceof Element && e.target.closest('button')) return;
      const slot = slots.find((s) => s.slotId === suggestedSlotId);
      if (!slot || confirmingDelete !== null) return;
      e.preventDefault();
      if (slot.status === 'ready') onResume(slot.slotId);
      else if (slot.status === 'empty') onStartNew(slot.slotId);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slots, suggestedSlotId, confirmingDelete, onResume, onStartNew]);

  return (
    // Spread out on tall screens; on short ones the column overflows downwards and scrolls.
    <div className="fixed inset-x-0 top-0 h-dvh z-20 flex flex-col justify-between gap-5 overflow-x-hidden overflow-y-auto overscroll-contain safe-pad [--pad:1.5rem] md:[--pad:2.5rem] bg-gradient-to-r from-[#081713]/92 via-[#081713]/68 to-transparent">
      {/* Top quiet dedication line */}
      <div className="flex items-center justify-between text-xs tracking-wide text-[#e8dec9]/85">
        <span>Manaus · Careiro da Várzea · Novo Airão · Parintins</span>
        <span className="hidden sm:inline">História dos faróis · Mundo vasto · Folclore & Matemática</span>
      </div>

      {/* Main Left-Aligned Hero Lockup over negative space leaving the golden-hour 3D Amazonas basin visible on the right */}
      <div className="max-w-xl space-y-5 my-auto">
        <div className="space-y-3">
          {/* Bespoke inline SVG crest: Compass Star + River Wave */}
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="text-[#e5a93c]"
          >
            <circle cx="32" cy="32" r="29" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.7" />
            <circle cx="32" cy="32" r="22" stroke="#26c6b8" strokeWidth="1.3" strokeDasharray="3 4" />
            <path d="M32 7L36.5 27.5L57 32L36.5 36.5L32 57L27.5 36.5L7 32L27.5 27.5L32 7Z" fill="currentColor" fillOpacity="0.95" />
            <circle cx="32" cy="32" r="4.5" fill="#0d221c" stroke="#f6efe2" strokeWidth="1.5" />
            <path d="M13 47C21 43 27 51 35 47C42 43.5 47 48.5 51 46" stroke="#26c6b8" strokeWidth="2.4" strokeLinecap="round" />
          </svg>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#f6efe2] leading-[1.05]"
            style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
          >
            O Atlas das Águas
          </h1>
          <p className="text-lg sm:text-xl font-semibold text-[#e5a93c]">
            Denis e o Coração da Amazônia
          </p>
          <p className="text-sm sm:text-base text-[#e8dec9]/90 leading-relaxed max-w-lg">
            Denis recebe o Atlas do avô Samuel e precisa reacender os faróis do rio antes da
            grande cheia. Navegue por um mundo vasto entre Manaus, Careiro, Novo Airão e
            Parintins, sem cair no atalho da Veloz do Rio.
          </p>
        </div>

        {/* Save slots */}
        <section className="space-y-2" aria-label="Histórias salvas">
          <h2 className="text-xs font-medium text-[#d7ccb5]">
            Histórias salvas neste navegador
          </h2>
          <ul className="space-y-2">
            {slots.map((slot) => {
              const suggested = slot.slotId === suggestedSlotId;
              const mainStyle = suggested ? primaryButton : secondaryButton;
              return (
                <li
                  key={slot.slotId}
                  className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg border bg-[#0e231c]/92 px-3.5 py-2.5 ${
                    suggested ? 'border-[#e5a93c]' : 'border-[#f6efe2]/15'
                  }`}
                >
                  <div className="min-w-0 flex-auto">
                    <div className="text-sm font-semibold text-[#f6efe2]">História {slot.slotId}</div>
                    {slot.status === 'ready' && <SlotSummary save={slot.save} />}
                    {slot.status === 'empty' && (
                      // The year picker may be below the fold, so its value shows where it applies.
                      <div className="text-xs text-[#cfe0d8]/85">
                        Espaço livre{newStoryYear ? ` · ${newStoryYear}` : ''}
                      </div>
                    )}
                    {slot.status === 'unreadable' && (
                      <div className="text-xs text-[#ffcf6b]">
                        Não foi possível ler esta história nesta versão do jogo.
                      </div>
                    )}
                  </div>

                  {confirmingDelete === slot.slotId ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm text-[#ffe8e5]">
                        Apagar a História {slot.slotId} para sempre?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmingDelete(null);
                          onDelete(slot.slotId);
                        }}
                        className="min-h-[44px] px-4 rounded-lg bg-[#c9382b] text-white font-semibold text-sm cursor-pointer"
                      >
                        Sim, apagar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(null)}
                        className={`min-h-[44px] px-4 rounded-lg text-sm cursor-pointer ${secondaryButton}`}
                      >
                        Voltar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      {slot.status === 'ready' && (
                        <button
                          type="button"
                          data-start={suggested || undefined}
                          onClick={() => onResume(slot.slotId)}
                          className={`min-h-[48px] px-5 rounded-lg text-sm transition-colors cursor-pointer ${mainStyle}`}
                        >
                          Continuar
                        </button>
                      )}
                      {slot.status === 'empty' && (
                        <button
                          type="button"
                          data-start={suggested || undefined}
                          onClick={() => onStartNew(slot.slotId)}
                          className={`min-h-[48px] px-5 rounded-lg text-sm transition-colors cursor-pointer ${mainStyle}`}
                        >
                          Nova história
                        </button>
                      )}
                      {slot.status !== 'empty' && (
                        <button
                          type="button"
                          onClick={() => setConfirmingDelete(slot.slotId)}
                          aria-label={`Apagar a História ${slot.slotId}`}
                          className="min-h-[48px] px-3 rounded-lg text-sm font-medium text-[#ffb4a8] hover:bg-[#2c1712] cursor-pointer"
                        >
                          Apagar
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {/* Both options can be unavailable, leaving the row empty */}
        <div className="flex flex-wrap items-center gap-2.5 empty:hidden">
          <FullscreenButton className={`px-4 rounded-lg text-sm ${secondaryButton}`} />
          <InstallOption className={`px-4 rounded-lg text-sm ${secondaryButton}`} />
        </div>

        {/* Age-Group Selector */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#d7ccb5]">
            Ano escolar para novas histórias (nas histórias salvas, a troca fica na pausa)
          </div>
          <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Ano escolar">
            {AGE_PROFILES.map((p) => {
              const active = ageProfile === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectAgeProfile(p.id)}
                  className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#17382d] border-[#e5a93c] text-[#f6efe2]'
                      : 'bg-[#0e231c]/88 border-[#f6efe2]/15 text-[#d7ccb5] hover:border-[#f6efe2]/35'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#f6efe2] whitespace-nowrap">
                    {p.label}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#e5a93c] mt-0.5">
                    {p.ageRange}
                  </div>
                  <div className="hidden sm:block text-[11px] text-[#cfe0d8]/85 mt-1 leading-snug">
                    {p.focus}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="text-xs font-mono text-[#d7ccb5]/85">
        <span className="sm:hidden">Joystick para navegar · TURBO para acelerar · toque no botão para interagir</span>
        <span className="hidden sm:inline">WASD Mover · SHIFT Turbo · E Interagir · U Estaleiro · M Atlas · T Horário · Esc Pausa</span>
      </div>
    </div>
  );
}
