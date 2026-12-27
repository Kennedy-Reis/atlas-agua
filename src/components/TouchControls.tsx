import { useCallback, useEffect, useRef, useState } from 'react';

export interface VirtualInput {
  x: number;
  y: number;
  boost: boolean;
}

interface TouchControlsProps {
  /** Modo atual para rotular os botões (barco x a pé). */
  mode: 'boat' | 'foot';
  /** Há algo interagível por perto? Mostra o botão grande de ação. */
  canInteract: boolean;
  interactLabel?: string;
  onInput: (input: VirtualInput) => void;
  onInteract: () => void;
}

const RADIUS = 44;

/**
 * Controles de toque: joystick virtual (polegar esquerdo) + botões grandes
 * (polegar direito). Só aparece em aparelho de toque / tela estreita.
 * Alvos de pelo menos 56px, acima do mínimo de 44px para criança.
 */
export function TouchControls({
  mode,
  canInteract,
  interactLabel,
  onInput,
  onInteract,
}: TouchControlsProps) {
  const [isTouch, setIsTouch] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [boost, setBoost] = useState(false);
  const inputRef = useRef<VirtualInput>({ x: 0, y: 0, boost: false });
  const stickRef = useRef<HTMLDivElement | null>(null);
  const activePointer = useRef<number | null>(null);
  // The parent passes a new callback on every render; the ref keeps effects stable.
  const onInputRef = useRef(onInput);

  useEffect(() => {
    onInputRef.current = onInput;
  }, [onInput]);

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setIsTouch(mq.matches || window.innerWidth < 640);
    update();
    mq.addEventListener?.('change', update);
    window.addEventListener('resize', update);
    return () => {
      mq.removeEventListener?.('change', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const emit = useCallback((patch: Partial<VirtualInput>) => {
    inputRef.current = { ...inputRef.current, ...patch };
    onInputRef.current(inputRef.current);
  }, []);

  // Zero the movement only on unmount (modal opens, screen changes).
  useEffect(
    () => () => {
      onInputRef.current({ x: 0, y: 0, boost: false });
    },
    [],
  );

  const handleStick = (clientX: number, clientY: number) => {
    const el = stickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > RADIUS) {
      dx = (dx / dist) * RADIUS;
      dy = (dy / dist) * RADIUS;
    }
    setKnob({ x: dx, y: dy });
    // y do joystick: empurrar para cima = andar/navegar para frente (+1).
    emit({ x: dx / RADIUS, y: -dy / RADIUS });
  };

  const releaseStick = (pointerId: number) => {
    if (activePointer.current !== pointerId) return;
    activePointer.current = null;
    setKnob({ x: 0, y: 0 });
    emit({ x: 0, y: 0 });
  };

  if (!isTouch) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 pointer-events-none" aria-label="Controles de toque">
      <div className="flex items-end justify-between px-3 sm:px-4 pb-[92px] sm:pb-6">
        {/* Joystick */}
        <div
          ref={stickRef}
          role="application"
          aria-label={mode === 'boat' ? 'Joystick para navegar' : 'Joystick para andar'}
          className="pointer-events-auto relative w-[112px] h-[112px] sm:w-[128px] sm:h-[128px] rounded-full bg-[#0b1c17]/55 border-2 border-[#f6efe2]/35 touch-none select-none"
          onPointerDown={(e) => {
            // A second finger on the stick must not take over from the first.
            if (activePointer.current !== null && activePointer.current !== e.pointerId) return;
            activePointer.current = e.pointerId;
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
            handleStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (activePointer.current === e.pointerId) handleStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => releaseStick(e.pointerId)}
          onPointerCancel={(e) => releaseStick(e.pointerId)}
        >
          <div
            className="absolute left-1/2 top-1/2 w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-full bg-[#e5a93c]/90 border-2 border-[#fff0b3] shadow-lg"
            style={{
              transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
            }}
          />
          <span className="hidden sm:block absolute inset-x-0 -bottom-6 text-center text-[11px] font-semibold text-[#f6efe2]/90">
            {mode === 'boat' ? 'Navegar' : 'Andar'}
          </span>
        </div>

        {/* Botões do polegar direito */}
        <div className="pointer-events-auto flex flex-col items-end gap-3">
          {canInteract && (
            <button
              type="button"
              onClick={onInteract}
              className="min-h-[56px] min-w-[56px] px-5 rounded-full bg-[#f6efe2] text-[#142019] border-2 border-[#e5a93c] font-bold text-sm shadow-xl cursor-pointer touch-none"
            >
              {interactLabel ?? 'Interagir'}
            </button>
          )}
          <button
            type="button"
            aria-pressed={boost}
            className={`w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full border-2 font-bold text-xs shadow-xl cursor-pointer touch-none select-none ${
              boost
                ? 'bg-[#e5a93c] text-[#142019] border-[#fff0b3]'
                : 'bg-[#0b1c17]/70 text-[#f6efe2] border-[#f6efe2]/40'
            }`}
            onPointerDown={(e) => {
              e.preventDefault();
              setBoost(true);
              emit({ boost: true });
            }}
            onPointerUp={() => {
              setBoost(false);
              emit({ boost: false });
            }}
            onPointerLeave={() => {
              if (boost) {
                setBoost(false);
                emit({ boost: false });
              }
            }}
            onPointerCancel={() => {
              setBoost(false);
              emit({ boost: false });
            }}
          >
            {mode === 'boat' ? 'TURBO' : 'CORRER'}
          </button>
        </div>
      </div>
    </div>
  );
}
