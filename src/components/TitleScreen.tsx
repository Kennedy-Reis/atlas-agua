import { useEffect, useState } from 'react';
import { AGE_PROFILES } from '../data/worldData';
import type { AgeProfile } from '../types/game';

interface TitleScreenProps {
  ageProfile: AgeProfile;
  hasSavedProgress: boolean;
  savedChapterLabel: string;
  onSelectAgeProfile: (profile: AgeProfile) => void;
  onStartNew: () => void;
  onContinue: () => void;
}

export function TitleScreen({
  ageProfile,
  hasSavedProgress,
  savedChapterLabel,
  onSelectAgeProfile,
  onStartNew,
  onContinue,
}: TitleScreenProps) {
  const [confirmingNew, setConfirmingNew] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        if (hasSavedProgress) {
          onContinue();
        } else {
          onStartNew();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasSavedProgress, onContinue, onStartNew]);

  return (
    // Spread out on tall screens; on short ones the column overflows downwards and scrolls.
    <div className="fixed inset-x-0 top-0 h-dvh z-20 flex flex-col justify-between gap-5 overflow-x-hidden overflow-y-auto overscroll-contain p-6 md:p-10 bg-gradient-to-r from-[#081713]/92 via-[#081713]/68 to-transparent">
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

        {/* Age-Group Selector */}
        <div className="space-y-2">
          <div className="text-xs font-medium text-[#d7ccb5]">
            Ensino fundamental: escolha seu ano para os desafios de matemática do mundo real
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="Ano escolar">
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
                  <div className="text-[11px] text-[#cfe0d8]/85 mt-1 leading-snug">
                    {p.focus}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Action CTAs */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {hasSavedProgress ? (
            <>
              <button
                type="button"
                data-start="true"
                onClick={onContinue}
                className="min-h-[48px] max-w-full px-6 py-3 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-sm hover:bg-[#f0ba52] transition-colors cursor-pointer"
              >
                Continuar a história ({savedChapterLabel})
              </button>
              {confirmingNew ? (
                <span className="flex flex-wrap items-center gap-2 rounded-lg bg-[#2c1712]/95 border border-[#e04a3a]/70 px-3 py-2">
                  <span className="text-sm text-[#ffe8e5]">
                    Apagar o progresso salvo e começar do zero?
                  </span>
                  <button
                    type="button"
                    onClick={onStartNew}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[#c9382b] text-white font-semibold text-sm cursor-pointer"
                  >
                    Sim, apagar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingNew(false)}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-[#17382d] border border-[#f6efe2]/25 text-[#f6efe2] font-semibold text-sm cursor-pointer"
                  >
                    Voltar
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingNew(true)}
                  className="min-h-[48px] px-5 py-3 rounded-lg bg-[#142c24] border border-[#f6efe2]/20 text-[#f6efe2] font-medium text-sm hover:border-[#e5a93c]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Nova Campanha
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onStartNew}
              className="px-7 py-3.5 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-sm hover:bg-[#f0ba52] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Começar a história
            </button>
          )}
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
