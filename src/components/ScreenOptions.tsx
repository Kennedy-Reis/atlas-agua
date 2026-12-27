import { Download, Maximize, Minimize } from 'lucide-react';
import type { FullscreenAction, InstallOffer } from '../game/installLogic';
import {
  promptInstall,
  toggleFullscreen,
  useFullscreenAction,
  useInstallOffer,
} from './useScreenOptions';

const buttonLayout = 'min-h-[44px] inline-flex items-center gap-2 cursor-pointer';

interface FullscreenButtonProps {
  /** Color, padding and text classes, which differ between the title and the pause. */
  className: string;
}

export function FullscreenButtonView({
  action,
  className,
}: FullscreenButtonProps & { action: FullscreenAction }) {
  if (action === 'hidden') return null;
  const Icon = action === 'exit' ? Minimize : Maximize;
  return (
    <button
      type="button"
      onClick={() => void toggleFullscreen()}
      className={`${buttonLayout} ${className}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {action === 'exit' ? 'Sair da tela cheia' : 'Tela cheia'}
    </button>
  );
}

export function FullscreenButton({ className }: FullscreenButtonProps) {
  return <FullscreenButtonView action={useFullscreenAction()} className={className} />;
}

interface InstallOptionProps {
  /** Color, padding and text classes of the install button. */
  className: string;
}

export function InstallOptionView({ offer, className }: InstallOptionProps & { offer: InstallOffer }) {
  if (offer === 'hidden') return null;
  if (offer === 'ios_hint') {
    return (
      <p className="text-xs leading-snug text-[#e8dec9]">
        Para instalar o jogo: <strong>Compartilhar → Adicionar à Tela de Início</strong>
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className={`${buttonLayout} ${className}`}
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      Instalar o jogo
    </button>
  );
}

export function InstallOption({ className }: InstallOptionProps) {
  return <InstallOptionView offer={useInstallOffer()} className={className} />;
}
