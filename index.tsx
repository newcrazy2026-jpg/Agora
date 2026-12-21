
import React, { Component, ErrorInfo, ReactNode } from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught application error:", error, errorInfo);
  }

  private clearIDBNavigationMeta = (): Promise<void> => {
    return new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      const timer = setTimeout(done, 800);
      try {
        if (typeof window === 'undefined' || !window.indexedDB) {
          clearTimeout(timer);
          done();
          return;
        }
        const req = window.indexedDB.open('AgoraMusicDatabase', 2);
        req.onsuccess = () => {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains('metadata')) {
              db.close();
              clearTimeout(timer);
              done();
              return;
            }
            const tx = db.transaction(['metadata'], 'readwrite');
            const store = tx.objectStore('metadata');
            store.put({ key: 'agora_view', value: 'SAVES' });
            store.put({ key: 'agora_active_slot_id', value: null });
            tx.oncomplete = () => {
              try { db.close(); } catch {}
              clearTimeout(timer);
              done();
            };
            tx.onerror = () => {
              try { db.close(); } catch {}
              clearTimeout(timer);
              done();
            };
          } catch {
            clearTimeout(timer);
            done();
          }
        };
        req.onerror = () => {
          clearTimeout(timer);
          done();
        };
      } catch {
        clearTimeout(timer);
        done();
      }
    });
  };

  private handleReset = async () => {
    try {
      sessionStorage.setItem('agora_force_saves_menu', '1');
      localStorage.removeItem('agora_view');
      localStorage.removeItem('agora_active_slot_id');
      localStorage.removeItem('agora_active_festival_id');
    } catch (e) {}
    await this.clearIDBNavigationMeta();
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleFullReset = async () => {
    try {
      sessionStorage.setItem('agora_force_saves_menu', '1');
      localStorage.clear();
    } catch (e) {}
    await this.clearIDBNavigationMeta();
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          style={{ backgroundColor: '#050505', color: '#ffffff' }}
          className="w-screen h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 text-center"
        >
          <div className="max-w-md w-full p-8 rounded-3xl bg-zinc-900/95 border border-zinc-800 shadow-2xl space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center mx-auto text-indigo-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-black uppercase tracking-tight text-white">Something went wrong</h2>
              <p className="text-xs text-zinc-400 mt-2">
                An unexpected error occurred while displaying this view. Your saves are preserved—click below to return safely to Save Slots.
              </p>
              {this.state.error?.message && (
                <p className="text-[11px] text-zinc-500 mt-3 px-3 py-2 rounded-xl bg-black/40 border border-white/5 break-words">
                  {this.state.error.message.slice(0, 200)}
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3 pt-2">
              <button
                onClick={this.handleReset}
                className="w-full py-3.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-widest transition-all cursor-pointer shadow-lg shadow-indigo-600/30"
              >
                Return to Save Slots
              </button>
              <button
                onClick={this.handleFullReset}
                className="w-full py-2.5 px-6 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-zinc-200 text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              >
                Clear View Cache & Restart
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

let recoveryShown = false;

const isChunkLoadError = (err: unknown): boolean => {
  const msg =
    typeof err === 'string'
      ? err
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : '';
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('dynamically imported module')
  );
};

const showBootRecoveryScreen = (reasonText: string) => {
  if (recoveryShown) return;
  recoveryShown = true;
  (window as any).__AGORA_MOUNTED__ = true;

  const wrapper = document.createElement('div');
  wrapper.style.cssText =
    'position:fixed;inset:0;z-index:99999;background:#050505;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;font-family:Inter,system-ui,sans-serif;';

  const card = document.createElement('div');
  card.style.cssText =
    'max-width:420px;width:100%;padding:28px;border-radius:24px;background:#111114;border:1px solid rgba(255,255,255,0.1);text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.8);';

  const title = document.createElement('h2');
  title.textContent = 'Unable to load app';
  title.style.cssText = 'margin:0;font-size:18px;font-weight:800;letter-spacing:-0.02em;text-transform:uppercase;';

  const desc = document.createElement('p');
  desc.textContent =
    'A required app script failed to start. Reload to fetch the latest version, or return to the Save Slots menu.';
  desc.style.cssText = 'margin:10px 0 0;font-size:12px;line-height:1.5;color:#a1a1aa;';

  const detail = document.createElement('p');
  detail.textContent = reasonText.slice(0, 180);
  detail.style.cssText =
    'margin:12px 0 0;padding:8px 10px;border-radius:10px;background:rgba(255,255,255,0.04);font-size:11px;color:#71717a;word-break:break-word;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin-top:18px;';

  const reloadBtn = document.createElement('button');
  reloadBtn.textContent = 'Reload App';
  reloadBtn.style.cssText =
    'width:100%;padding:12px 16px;border-radius:12px;border:none;background:#4f46e5;color:#fff;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;cursor:pointer;';
  reloadBtn.onclick = () => window.location.reload();

  const resetBtn = document.createElement('button');
  resetBtn.textContent = 'Return to Save Slots';
  resetBtn.style.cssText =
    'width:100%;padding:10px 16px;border-radius:12px;border:1px solid rgba(255,255,255,0.08);background:rgba(255,255,255,0.05);color:#d4d4d8;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;cursor:pointer;';
  resetBtn.onclick = () => {
    try {
      sessionStorage.setItem('agora_force_saves_menu', '1');
      localStorage.removeItem('agora_view');
      localStorage.removeItem('agora_active_slot_id');
      localStorage.removeItem('agora_active_festival_id');
    } catch {}
    window.location.reload();
  };

  actions.appendChild(reloadBtn);
  actions.appendChild(resetBtn);
  card.appendChild(title);
  card.appendChild(desc);
  if (reasonText) card.appendChild(detail);
  card.appendChild(actions);
  wrapper.appendChild(card);

  rootElement.replaceChildren(wrapper);
};

window.addEventListener('error', (event) => {
  if (event.target !== window) return;
  const err = event.error || event.message;
  if (rootElement.childElementCount === 0 || isChunkLoadError(err)) {
    showBootRecoveryScreen(String(event.message || 'Startup error'));
  }
});

window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadError(event.reason)) {
    const msg =
      event.reason instanceof Error ? event.reason.message : String(event.reason || 'Module load failure');
    showBootRecoveryScreen(msg);
  }
});

try {
  (window as any).__AGORA_MOUNTED__ = true;
  try {
    sessionStorage.removeItem('agora_boot_bust_done');
  } catch {}
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </React.StrictMode>
  );
} catch (err) {
  (window as any).__AGORA_MOUNTED__ = false;
  showBootRecoveryScreen(err instanceof Error ? err.message : String(err));
}
