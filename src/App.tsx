import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SheetProvider, useSheet } from './context/SheetContext';
import { LoginView, PendingAccessView } from './components/LoginView';
import { SpreadsheetGrid } from './components/SpreadsheetGrid';
import { ListsManagerView } from './components/ListsManagerView';
import { AdminPanelView } from './components/AdminPanelView';
import { HowToUseView } from './components/HowToUseView';
import type { EffectiveRole } from './types/sheet';

type TabKey = 'sheet' | 'lists' | 'guide' | 'admin';

function getRoleLabel(role: EffectiveRole): string {
  switch (role) {
    case 'admin':
      return 'Admin';
    case 'both':
      return 'Editor + Visualizador';
    case 'editor':
      return 'Editor';
    case 'viewer':
      return 'Visualizador';
    case 'revoked':
      return 'Sem acesso';
    default:
      return 'Pendente';
  }
}

function WorkspaceShell() {
  const {
    user,
    authReady,
    roleLoading,
    effectiveRole,
    isAdmin,
    canView,
    signOutUser,
    accessRequests,
  } = useSheet();

  const [activeTab, setActiveTab] = useState<TabKey>('sheet');

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-xs font-medium text-slate-500">Carregando sessão Google...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  if (roleLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-xs font-medium text-slate-500">Verificando permissões...</div>
      </div>
    );
  }

  if (!canView) {
    return <PendingAccessView />;
  }

  const navItems: { key: TabKey; label: string; hidden?: boolean }[] = [
    { key: 'sheet', label: 'Planilha' },
    { key: 'lists', label: 'Listas' },
    { key: 'guide', label: 'Como usar' },
    {
      key: 'admin',
      label: accessRequests.length > 0 ? `Admin (${accessRequests.length})` : 'Admin',
      hidden: !isAdmin,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 px-6 py-3.5">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('sheet')}
            className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap shrink-0 cursor-pointer"
          >
            Lista de Itens
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 overflow-x-auto">
            {navItems
              .filter((item) => !item.hidden)
              .map((item) => {
                const isActive = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-slate-900 text-slate-900 font-semibold'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
          </nav>

          {/* Zone 3: Account info + Sign out action */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
              <span className="text-slate-900 font-medium truncate max-w-[180px]">
                {user.email}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap shrink-0">{getRoleLabel(effectiveRole)}</span>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-6 py-6">
        {activeTab === 'sheet' && <SpreadsheetGrid />}
        {activeTab === 'lists' && <ListsManagerView />}
        {activeTab === 'guide' && <HowToUseView />}
        {activeTab === 'admin' && isAdmin && <AdminPanelView />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SheetProvider>
        <WorkspaceShell />
      </SheetProvider>
    </ErrorBoundary>
  );
}
