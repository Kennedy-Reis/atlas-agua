import { X } from 'lucide-react';

export interface Notice {
  id: string;
  tone: 'info' | 'warning';
  message: string;
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
}

/** Non-blocking notices above every screen and dialog; only the notices take touches. */
export function NoticeStack({ notices }: { notices: Notice[] }) {
  if (notices.length === 0) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 safe-pad [--pad:0.5rem] pointer-events-none">
      {notices.map((notice) => (
        <div
          key={notice.id}
          role={notice.tone === 'warning' ? 'alert' : 'status'}
          className={`pointer-events-auto flex w-full max-w-md items-center gap-2 rounded-lg border py-1.5 pl-4 pr-1.5 text-sm font-medium shadow-2xl ${
            notice.tone === 'warning'
              ? 'bg-[#2c1712] border-[#e04a3a] text-[#ffe8e5]'
              : 'bg-[#102921] border-[#e5a93c] text-[#f6efe2]'
          }`}
        >
          <span className="min-w-0 flex-1 py-1.5 leading-snug">{notice.message}</span>
          {notice.action && (
            <button
              type="button"
              onClick={notice.action.onClick}
              className="min-h-[44px] shrink-0 rounded-lg bg-[#e5a93c] px-4 font-semibold text-[#142019] hover:bg-[#f0ba52] cursor-pointer"
            >
              {notice.action.label}
            </button>
          )}
          {notice.onDismiss && (
            <button
              type="button"
              onClick={notice.onDismiss}
              aria-label="Dispensar aviso"
              title="Dispensar aviso"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
