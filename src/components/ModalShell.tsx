import { useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { useCompactMode } from './useCompactMode';

interface ModalShellProps {
  title: string;
  /** Context line: above the title in the full layout, first body line in compact. */
  eyebrow?: ReactNode;
  /** Short status next to the close button. */
  headerAside?: ReactNode;
  /** Pinned under the header, such as tabs. */
  toolbar?: ReactNode;
  /** Pinned under the body: primary actions stay visible while the body scrolls. */
  footer?: ReactNode;
  children: ReactNode;
  /** Omit for mandatory choices: no close button is rendered. */
  onClose?: () => void;
  /** Lets a tap outside the panel call onClose. Leave off when it could lose progress. */
  closeOnBackdrop?: boolean;
  /** Changing it scrolls the body back to the top. */
  bodyKey?: string;
  placement?: 'center' | 'bottom';
  /** Panel width and border classes. */
  panelClassName: string;
  /** Backdrop color class. */
  backdropClassName: string;
}

/**
 * Shared dialog frame: one-line header, scrollable body and pinned actions,
 * never taller than the visible viewport. The compact flag is set on the root
 * so the `wide:` variant works inside dialogs too.
 */
export function ModalShell({
  title,
  eyebrow,
  headerAside,
  toolbar,
  footer,
  children,
  onClose,
  closeOnBackdrop = false,
  bodyKey,
  placement = 'center',
  panelClassName,
  backdropClassName,
}: ModalShellProps) {
  const compact = useCompactMode();
  const titleId = useId();
  // The tap that opened the dialog may still deliver its click to the new
  // backdrop, so only a press that also started there counts.
  const pressedBackdrop = useRef(false);

  return (
    <div
      data-compact={compact || undefined}
      className={`fixed inset-x-0 top-0 z-30 flex h-dvh justify-center safe-pad [--pad:0.5rem] wide:[--pad:1rem] ${
        placement === 'bottom' ? 'items-end wide:md:[--pad:2rem]' : 'items-center'
      } ${backdropClassName}`}
      onPointerDown={(e) => {
        pressedBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        const startedHere = pressedBackdrop.current;
        pressedBackdrop.current = false;
        if (closeOnBackdrop && startedHere && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex max-h-full w-full flex-col overflow-hidden rounded-xl bg-[#f6efe2] text-[#241d15] shadow-2xl wide:max-h-[90dvh] ${panelClassName}`}
      >
        <div
          className={`flex min-h-12 shrink-0 items-center gap-3 border-b border-[#241d15]/12 bg-[#efe5d2] pl-4 wide:py-3 wide:pl-6 ${
            onClose ? 'wide:pr-3' : 'pr-4 wide:pr-6'
          }`}
        >
          <div className="min-w-0 flex-1">
            {eyebrow && (
              <div className="hidden wide:block text-xs font-medium text-[#7b5d33]">{eyebrow}</div>
            )}
            <h2
              id={titleId}
              title={title}
              className="truncate text-base wide:text-2xl font-bold text-[#1d1710]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {title}
            </h2>
          </div>
          {headerAside && <div className="shrink-0 text-right">{headerAside}</div>}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              title="Fechar"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-[#5c4d3c] hover:bg-[#241d15]/10 cursor-pointer"
            >
              <X className="h-6 w-6" aria-hidden="true" />
            </button>
          )}
        </div>

        {toolbar && <div className="shrink-0">{toolbar}</div>}

        <div
          key={bodyKey}
          className="min-h-0 flex-auto overflow-y-auto overscroll-contain journal-scroll px-4 py-2.5 wide:p-6"
        >
          {eyebrow && (
            <div className="wide:hidden mb-1.5 text-[11px] font-medium text-[#7b5d33]">{eyebrow}</div>
          )}
          {children}
        </div>

        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#241d15]/12 px-4 py-2 wide:gap-3 wide:px-6 wide:py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
