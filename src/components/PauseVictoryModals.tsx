import { useState } from 'react';
import { ATLAS_PAGES } from '../data/worldData';
import { GRADE_BANDS } from '../game/gradeBand';
import { getRankTitle } from '../game/missionLogic';
import type { AdaptiveState, GradeBand } from '../types/game';
import { ModalShell } from './ModalShell';
import { FullscreenButton } from './ScreenOptions';

interface PauseModalProps {
  gradeBand: GradeBand;
  adaptive: AdaptiveState;
  muted: boolean;
  onSelectGradeBand: (band: GradeBand) => void;
  onToggleMute: () => void;
  onResume: () => void;
  onReturnToTitle: () => void;
  onResetExpedition: () => void;
}

export function PauseModal({
  gradeBand,
  adaptive,
  muted,
  onSelectGradeBand,
  onToggleMute,
  onResume,
  onReturnToTitle,
  onResetExpedition,
}: PauseModalProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  return (
    <ModalShell
      title="O Atlas das Águas"
      eyebrow="Expedição em Pausa"
      headerAside={
        <span className="text-xs font-mono tabular-nums text-[#186e66]">
          Nível<span className="hidden wide:inline"> adaptativo</span> {adaptive.level}/3
        </span>
      }
      onClose={onResume}
      closeOnBackdrop
      panelClassName="max-w-xl border border-[#c9b796]"
      backdropClassName="bg-[#071410]/72"
      footer={
        <>
          <button
            type="button"
            onClick={onReturnToTitle}
            className="min-h-[48px] px-4 rounded-lg bg-[#e6dac3] text-[#241d15] text-xs font-semibold hover:bg-[#dacab0] cursor-pointer"
          >
            Trocar de história
          </button>
          <button
            type="button"
            onClick={onResume}
            className="min-h-[48px] flex-1 wide:flex-none px-5 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-semibold hover:bg-[#1e4b3d] cursor-pointer"
          >
            Continuar Aventura
          </button>
        </>
      }
    >
      <div className="space-y-3 wide:space-y-5">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#5c4d3c]">
            Ano escolar: muda os próximos desafios e mantém o seu progresso
          </div>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Ano escolar">
            {GRADE_BANDS.map((p) => {
              const active = gradeBand === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectGradeBand(p.id)}
                  className={`text-left p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                      : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/15 hover:border-[#241d15]/35'
                  }`}
                >
                  <div className="font-semibold">{p.label}</div>
                  <div className={`text-[11px] mt-0.5 ${active ? 'text-[#e5a93c]' : 'text-[#6b5a45]'}`}>
                    {p.focus}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#e6dac3] text-[#241d15] text-xs font-semibold hover:bg-[#dacab0] cursor-pointer"
            >
              {muted ? 'Ativar Áudio' : 'Silenciar Áudio'}
            </button>
            <FullscreenButton className="px-3.5 py-2 rounded-lg bg-[#e6dac3] text-[#241d15] text-xs font-semibold hover:bg-[#dacab0]" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {confirmingReset ? (
              <>
                <span className="text-xs font-semibold text-[#9a2e23]">Apagar esta história e recomeçar?</span>
                <button
                  type="button"
                  onClick={onResetExpedition}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#c9382b] text-white text-xs font-bold cursor-pointer"
                >
                  Sim, apagar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg bg-[#e6dac3] text-xs font-semibold cursor-pointer"
                >
                  Voltar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold text-[#9a2e23] hover:bg-[#f9e1dc] cursor-pointer"
              >
                Reiniciar
              </button>
            )}
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-[#ede3cf] border border-[#241d15]/10 text-xs font-mono text-[#3a2f24] space-y-1">
          <div>WASD / Setas — Caminhar ou pilotar o barco · SHIFT — Correr / Turbo</div>
          <div>E — Interagir, Feira, Pescar [E/G] ou atracar · F / Clique — Pulso Sônico</div>
          <div>I — Inventário · L — Lanterna · 1/2 — Frutas e Kit de Socorro · U — Estaleiro</div>
          <div>M — Atlas &amp; Missões · T — Horário (muda preços da Feira) · Arrastar — Câmera</div>
        </div>
      </div>
    </ModalShell>
  );
}

interface GameOverModalProps {
  reason: 'hull' | 'timer';
  phaseLabel: string;
  coins: number;
  respect: number;
  onRetryPhase: () => void;
  onOpenWorkshop: () => void;
}

/** Mandatory choice: the phase only resumes through one of the two actions, so no close button. */
export function GameOverModal({
  reason,
  phaseLabel,
  coins,
  respect,
  onRetryPhase,
  onOpenWorkshop,
}: GameOverModalProps) {
  return (
    <ModalShell
      title={reason === 'hull' ? 'Barco Fora de Combate!' : 'O Comboio Atrasou!'}
      eyebrow={
        <span className="font-mono font-bold tracking-widest text-[#b83227]">
          {reason === 'hull' ? 'EMBARCAÇÃO AVARIADA' : 'TEMPO ESGOTADO'}
        </span>
      }
      panelClassName="max-w-lg border-2 border-[#d44034]"
      backdropClassName="bg-[#1a0908]/80"
      footer={
        <>
          <button
            type="button"
            onClick={onOpenWorkshop}
            className="min-h-[48px] flex-auto px-4 rounded-lg bg-[#e6dac3] text-[#241d15] text-sm font-semibold hover:bg-[#dacab0] cursor-pointer"
          >
            Melhorar no Estaleiro
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onRetryPhase}
            className="min-h-[48px] flex-auto px-4 rounded-lg bg-[#d44034] text-white text-sm font-semibold hover:bg-[#e24e42] cursor-pointer"
          >
            Voltar ao início da perseguição
          </button>
        </>
      }
    >
      <div className="space-y-3 wide:space-y-5 text-center">
        <p className="text-sm text-[#4a3e31] leading-relaxed">
          {reason === 'hull'
            ? 'As ondas de choque danificaram o casco. Use o Pulso Sônico para atordoar inimigos ou reforce o casco no Estaleiro!'
            : 'O cronômetro zerou antes do último portal. Use o Turbo nas retas e melhore o motor no Estaleiro!'}
        </p>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-2.5 rounded-lg bg-[#ede3cf]">
            <div className="text-xs font-bold text-[#143329] truncate">{phaseLabel}</div>
            <div className="text-[10px] text-[#6a5944]">Fase Atual</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#ede3cf]">
            <div className="text-base font-mono tabular-nums font-bold text-[#156b46]">R$ {coins}</div>
            <div className="text-[10px] text-[#6a5944]">Saldo</div>
          </div>
          <div className="p-2.5 rounded-lg bg-[#ede3cf]">
            <div className="text-base font-mono tabular-nums font-bold text-[#8f6118]">{respect}</div>
            <div className="text-[10px] text-[#6a5944]">{getRankTitle(respect)}</div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

interface VictoryModalProps {
  collectedPagesCount: number;
  respect: number;
  coins: number;
  adaptive: AdaptiveState;
  onContinueExploring: () => void;
  onOpenAtlas: () => void;
}

export function VictoryModal({
  collectedPagesCount,
  respect,
  coins,
  adaptive,
  onContinueExploring,
  onOpenAtlas,
}: VictoryModalProps) {
  // Backdrop taps are ignored: this screen is shown once and cannot be reopened.
  return (
    <ModalShell
      title="O Coração da Amazônia Despertou!"
      eyebrow={
        <span className="font-mono font-semibold text-[#186e66]">
          CAMPANHA COMPLETA · OS QUATRO PILARES RESSOAM EM HARMONIA
        </span>
      }
      onClose={onContinueExploring}
      panelClassName="max-w-2xl border-2 border-[#e5a93c]"
      backdropClassName="bg-[#071410]/75"
      footer={
        <>
          <button
            type="button"
            onClick={onOpenAtlas}
            className="min-h-[48px] flex-auto wide:flex-none px-5 rounded-lg bg-[#e6dac3] text-[#241d15] text-sm font-semibold hover:bg-[#dacab0] cursor-pointer"
          >
            Ler o Atlas Completo
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onContinueExploring}
            className="min-h-[48px] flex-auto wide:flex-none px-6 rounded-lg bg-[#e5a93c] text-[#142019] text-sm font-semibold hover:bg-[#f0ba52] cursor-pointer"
          >
            Explorar em Modo Livre
          </button>
        </>
      }
    >
      <div className="space-y-3 wide:space-y-5">
        <p className="text-sm wide:text-base text-center text-[#4a3e31] max-w-lg mx-auto leading-relaxed">
          De Manaus a Careiro da Várzea, de Novo Airão a Parintins, você venceu os piratas dos
          rios, desativou a Mega-Draga e uniu ciência, matemática e folclore amazônico.
        </p>

        <div className="p-3 wide:p-4 rounded-lg bg-[#143329] text-[#f6efe2] text-center space-y-1.5">
          <p className="text-sm italic text-[#f6efe2]/95">
            &ldquo;Para cuidar da Amazônia, precisamos, antes, compreendê-la.&rdquo;
          </p>
          <p className="text-xs text-[#e5a93c]">
            Em homenagem às contribuições científicas, culturais e socioambientais de Samuel Benchimol
            e Denis Minev.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-lg font-mono tabular-nums font-bold text-[#143329]">5 / 5</div>
            <div className="text-[11px] text-[#6a5944]">Fases Vencidas</div>
          </div>
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-lg font-mono tabular-nums font-bold text-[#156b46]">R$ {coins}</div>
            <div className="text-[11px] text-[#6a5944]">Tesouro Fluvial</div>
          </div>
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-lg font-mono tabular-nums font-bold text-[#186e66]">
              {collectedPagesCount} / {ATLAS_PAGES.length}
            </div>
            <div className="text-[11px] text-[#6a5944]">Páginas do Atlas</div>
          </div>
          <div className="p-3 rounded-lg bg-[#ede3cf]">
            <div className="text-lg font-mono tabular-nums font-bold text-[#8f6118]">
              {respect}
            </div>
            <div className="text-[11px] text-[#6a5944]">Respeito ({adaptive.solvedCount} enigmas)</div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
