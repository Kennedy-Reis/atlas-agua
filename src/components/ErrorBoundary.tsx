import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

/** Rede de segurança: erro de render/WebGL vira mensagem amigável, nunca tela branca. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Sem coleta de dados: só console local para depuração de quem desenvolve.
    console.error('[Atlas das Águas] erro capturado:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d221c] text-[#f6efe2] p-6">
        <div className="max-w-md text-center space-y-4">
          <div className="text-5xl" aria-hidden="true">🛶</div>
          <h1
            className="text-2xl font-bold text-[#e5a93c]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            O barco encalhou num banco de areia
          </h1>
          <p className="text-sm leading-relaxed text-[#d7ccb5]">
            Algo deu errado ao desenhar o rio neste aparelho. Seu progresso fica salvo
            neste navegador. Recarregue a página para voltar à expedição; se continuar,
            tente fechar outras abas ou usar outro navegador.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[48px] px-6 py-3 rounded-lg bg-[#e5a93c] text-[#142019] font-semibold text-base cursor-pointer"
          >
            Recarregar a expedição
          </button>
        </div>
      </div>
    );
  }
}
