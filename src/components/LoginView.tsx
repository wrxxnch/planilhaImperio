import { LogOut, ShieldAlert } from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import { ADMIN_EMAIL } from '../types/sheet';

export function LoginView() {
  const { signInWithGoogle, authError } = useSheet();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-6 py-10">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between border-b border-slate-200 pb-4">
        <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0">
          Lista de Itens
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          Planilha Compartilhada
        </span>
      </header>

      <main className="max-w-lg w-full mx-auto my-auto py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <p className="text-xs font-medium text-slate-500">
            Acesso exclusivo via conta Google
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 text-balance">
            Planilha compartilhada de produção em tempo real
          </h1>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            Entre com sua conta Google autorizada para visualizar ou editar a lista de itens,
            materiais e peças com sincronização instantânea entre todos os usuários conectados.
          </p>

          {authError && (
            <div className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
              {authError}
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="mt-6 w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 10.2v3.9h5.5c-.2 1.2-1 2.3-2.1 3l3.4 2.6c2-1.8 3.2-4.6 3.2-7.8 0-.8-.1-1.5-.2-2.2H12z"
              />
              <path
                fill="#34A853"
                d="M12 22c2.9 0 5.3-1 7.1-2.6l-3.4-2.6c-1 .7-2.2 1.1-3.7 1.1-2.8 0-5.2-1.9-6.1-4.5H2.4v2.8C4.2 19.7 7.8 22 12 22z"
              />
              <path
                fill="#4A90E2"
                d="M5.9 13.4c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V6.2H2.4C1.5 7.9 1 9.9 1 12s.5 4.1 1.4 5.8l3.5-2.4z"
              />
              <path
                fill="#FBBC05"
                d="M12 5.1c1.6 0 3 .5 4.1 1.6l3.1-3.1C17.3 1.8 14.9 1 12 1 7.8 1 4.2 3.3 2.4 6.2l3.5 2.8c.9-2.6 3.3-3.9 6.1-3.9z"
              />
            </svg>
            Entrar com Google
          </button>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Administrador</span>
            <span className="font-mono text-slate-700">{ADMIN_EMAIL}</span>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-slate-500 flex items-center justify-between border-t border-slate-200 pt-4">
        <span>Lista de Itens</span>
        <span>Controle de acesso Google</span>
      </footer>
    </div>
  );
}

export function PendingAccessView() {
  const { user, effectiveRole, signOutUser, signInWithGoogle } = useSheet();
  const isRevoked = effectiveRole === 'revoked';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between px-6 py-10">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between border-b border-slate-200 pb-4">
        <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0">
          Lista de Itens
        </span>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sair
        </button>
      </header>

      <main className="max-w-lg w-full mx-auto my-auto py-12">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="flex items-center gap-2.5 text-amber-700">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <h1 className="text-xl font-bold text-slate-900">
              {isRevoked ? 'Acesso suspenso pelo administrador' : 'Aguardando liberação de acesso'}
            </h1>
          </div>

          <p className="mt-3 text-sm text-slate-600 leading-relaxed">
            {isRevoked
              ? 'Sua conta Google está com permissão suspensa no momento.'
              : 'Sua conta Google foi autenticada e sua solicitação já aparece no painel do administrador para atribuição de perfil (Visualizador, Editor ou Ambos).'}
          </p>

          <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-500">Conta conectada</span>
              <span className="font-mono text-slate-900 truncate">{user?.email}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-500">Administrador</span>
              <span className="font-mono text-slate-900 truncate">{ADMIN_EMAIL}</span>
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Assim que o administrador liberar seu acesso, a planilha abrirá automaticamente em tempo real.
          </p>

          <div className="mt-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Trocar conta Google
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Sair
            </button>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-slate-500 border-t border-slate-200 pt-4">
        Lista de Itens · Acesso restrito
      </footer>
    </div>
  );
}
