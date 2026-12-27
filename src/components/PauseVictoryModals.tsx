import { useState } from 'react';
import { AGE_PROFILES, ATLAS_PAGES } from '../data/worldData';
import { getRankTitle } from '../game/missionLogic';
import type { AdaptiveState, AgeProfile } from '../types/game';

interface PauseModalProps {
  ageProfile: AgeProfile;
  adaptive: AdaptiveState;
  muted: boolean;
  onSelectAgeProfile: (profile: AgeProfile) => void;
  onToggleMute: () => void;
  onResume: () => void;
  onReturnToTitle: () => void;
  onResetExpedition: () => void;
}

export function PauseModal({
  ageProfile,
  adaptive,
  muted,
  onSelectAgeProfile,
  onToggleMute,
  onResume,
  onReturnToTitle,
  onResetExpedition,
}: PauseModalProps) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#071410]/72">
      <div className="w-full max-w-xl bg-[#f6efe2] text-[#241d15] rounded-xl border border-[#c9b796] shadow-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#241d15]/12 pb-3">
          <div>
            <div className="text-xs font-medium text-[#7b5d33]">Expedição em Pausa</div>
            <h2
              className="text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              O Atlas das Águas
            </h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#186e66]">
            Nível adaptativo {adaptive.level}/3
          </span>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#5c4d3c]">
            Alterar faixa etária (atualiza os próximos desafios automaticamente)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {AGE_PROFILES.map((p) => {
              const active = ageProfile === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectAgeProfile(p.id)}
                  className={`text-left p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#143329] text-[#f6efe2] border-[#e5a93c]'
                      : 'bg-[#fbf7ee] text-[#241d15] border-[#241d15]/15 hover:border-[#241d15]/35'
                  }`}
                >
                  <div className="font-semibold">{p.label}</div>
                  <div className="font-mono tabular-nums text-[11px] text-[#e5a93c] mt-0.5">
                    {p.ageRange}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 rounded-lg bg-[#ede3cf] border border-[#241d15]/10 text-xs font-mono text-[#3a2f24] space-y-1">
          <div>WASD / Setas — Caminhar ou pilotar o barco · SHIFT — Correr / Turbo</div>
          <div>E — Interagir, Feira, Pescar [E/G] ou atracar · F / Clique — Pulso Sônico</div>
          <div>I — Inventário · L — Lanterna · 1/2 — Frutas e Kit de Socorro · U — Estaleiro</div>
          <div>M — Atlas &amp; Missões · T — Horário (muda preços da Feira) · Arrastar — Câmera</div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="px-3.5 py-2 rounded-lg bg-[#e6dac3] text-[#241d15] text-xs font-semibold hover:bg-[#dacab0] cursor-pointer"
          >
            {muted ? 'Ativar Áudio' : 'Silenciar Áudio'}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {confirmingReset ? (
              <>
                <span className="text-xs font-semibold text-[#9a2e23]">Apagar tudo?</span>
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
            <button
              type="button"
              onClick={onReturnToTitle}
              className="px-4 py-2 rounded-lg bg-[#e6dac3] text-[#241d15] text-xs font-semibold hover:bg-[#dacab0] cursor-pointer"
            >
              Tela Inicial
            </button>
            <button
              type="button"
              onClick={onResume}
              className="px-5 py-2 rounded-lg bg-[#143329] text-[#f6efe2] text-sm font-semibold hover:bg-[#1e4b3d] cursor-pointer"
            >
              Continuar Aventura
            </button>
          </div>
        </div>
      </div>
    </div>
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

export function GameOverModal({
  reason,
  phaseLabel,
  coins,
  respect,
  onRetryPhase,
  onOpenWorkshop,
}: GameOverModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#1a0908]/80">
      <div className="w-full max-w-lg bg-[#f6efe2] text-[#241d15] rounded-xl border-2 border-[#d44034] shadow-2xl p-6 space-y-5 text-center">
        <div className="space-y-1.5">
          <div className="text-xs font-mono font-bold tracking-widest text-[#b83227]">
            {reason === 'hull' ? 'EMBARCAÇÃO AVARIADA' : 'TEMPO ESGOTADO'}
          </div>
          <h2
            className="text-3xl font-bold text-[#1d1710]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {reason === 'hull' ? 'Barco Fora de Combate!' : 'O Comboio Atrasou!'}
          </h2>
          <p className="text-sm text-[#4a3e31] leading-relaxed">
            {reason === 'hull'
              ? 'As ondas de choque danificaram o casco. Use o Pulso Sônico para atordoar inimigos ou reforce o casco no Estaleiro!'
              : 'O cronômetro zerou antes do último portal. Use o Turbo nas retas e melhore o motor no Estaleiro!'}
          </p>
        </div>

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

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenWorkshop}
            className="px-4 py-2.5 rounded-lg bg-[#e6dac3] text-[#241d15] text-sm font-semibold hover:bg-[#dacab0] cursor-pointer"
          >
            Melhorar no Estaleiro
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onRetryPhase}
            className="px-6 py-2.5 rounded-lg bg-[#d44034] text-white text-sm font-semibold hover:bg-[#e24e42] cursor-pointer"
          >
            Voltar ao início da perseguição
          </button>
        </div>
      </div>
    </div>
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
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#071410]/75">
      <div className="w-full max-w-2xl bg-[#f6efe2] text-[#241d15] rounded-xl border-2 border-[#e5a93c] shadow-2xl p-7 space-y-5">
        <div className="text-center space-y-2">
          <div className="text-xs font-mono text-[#186e66] font-semibold">
            CAMPANHA COMPLETA · OS QUATRO PILARES RESSOAM EM HARMONIA
          </div>
          <h2
            className="text-3xl sm:text-4xl font-bold text-[#142019]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            O Coração da Amazônia Despertou!
          </h2>
          <p className="text-sm sm:text-base text-[#4a3e31] max-w-lg mx-auto leading-relaxed">
            De Manaus a Careiro da Várzea, de Novo Airão a Parintins, você venceu os piratas dos
            rios, desativou a Mega-Draga e uniu ciência, matemática e folclore amazônico.
          </p>
        </div>

        <div className="p-4 rounded-lg bg-[#143329] text-[#f6efe2] text-center space-y-1.5">
          <p className="text-sm italic text-[#f6efe2]/95">
            &ldquo;Para cuidar da Amazônia, precisamos, antes, compreendê-la.&rdquo;
          </p>
          <p className="text-xs text-[#e5a93c]">
            Em homenagem às contribuições científicas, culturais e socioambientais de Samuel Benchimol
            e Denis Minev.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-2.5 text-center">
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

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenAtlas}
            className="px-5 py-2.5 rounded-lg bg-[#e6dac3] text-[#241d15] text-sm font-semibold hover:bg-[#dacab0] cursor-pointer"
          >
            Ler o Atlas Completo
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onContinueExploring}
            className="px-6 py-2.5 rounded-lg bg-[#e5a93c] text-[#142019] text-sm font-semibold hover:bg-[#f0ba52] cursor-pointer"
          >
            Explorar em Modo Livre
          </button>
        </div>
      </div>
    </div>
  );
}
