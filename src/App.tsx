import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SheetProvider, useSheet } from './context/SheetContext';
import { LoginView, PendingAccessView } from './components/LoginView';
import { SpreadsheetGrid } from './components/SpreadsheetGrid';
import { NotepadView } from './components/NotepadView';
import { ListsManagerView } from './components/ListsManagerView';
import { AdminPanelView } from './components/AdminPanelView';
import { HowToUseView } from './components/HowToUseView';
import { ChangeLogsView } from './components/ChangeLogsView';
import { formatPtBrDateTime } from './data/seedData';
import { isFirebaseConfigured, missingConfigFields } from './lib/firebase';
import { LIMITS, type EffectiveRole, type SheetItem } from './types/sheet';

type TabKey = 'sheet' | 'notes' | 'logs' | 'lists' | 'guide' | 'admin';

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
    notes,
    addNotepadBlock,
  } = useSheet();

  const [activeTab, setActiveTab] = useState<TabKey>('sheet');
  const [focusedNoteId, setFocusedNoteId] = useState<string | null>(null);
  const [highlightNoteId, setHighlightNoteId] = useState<string | null>(null);
  const [highlightItemId, setHighlightItemId] = useState<string | null>(null);

  const handleCreateItemNote = async (item: SheetItem) => {
    const nowStr = formatPtBrDateTime(new Date());
    const title = [item.produto, item.produtoPeca]
      .filter(Boolean)
      .join(' · ')
      .slice(0, LIMITS.NOTE_TITLE_MAX);
    const details = [
      `Data e hora: ${nowStr}`,
      `Item #${item.rowOrder} · Produto: ${item.produto}`,
      item.produtoPeca ? `Peça: ${item.produtoPeca}` : '',
      item.material ? `Material: ${item.material}` : '',
      item.tamanho ? `Tamanho: ${item.tamanho}` : '',
      item.quantidade ? `Quantidade: ${item.quantidade}` : '',
      item.dataHora ? `Data na planilha: ${item.dataHora}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const content = `${details}\n\nAnotação:`;

    const noteId = await addNotepadBlock({
      title,
      content,
      color: 'amber',
      pinned: false,
      linkedItemId: item.id,
    });
    if (noteId) {
      setHighlightNoteId(null);
      setFocusedNoteId(noteId);
      setActiveTab('notes');
    }
  };

  const handleOpenItemNote = (noteId: string) => {
    setFocusedNoteId(null);
    setHighlightNoteId(noteId);
    setActiveTab('notes');
  };

  const handleGoToSheetItem = (itemId: string) => {
    setHighlightItemId(itemId);
    setActiveTab('sheet');
  };

  if (!isFirebaseConfigured) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="text-lg font-bold text-slate-900">
            Configuração do Firebase pendente
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Os campos abaixo ainda estão vazios ou com marcadores de exemplo no{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">.env</code> e
            no{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              firebase-applet-config.json
            </code>
            :
          </p>
          <p className="mt-3 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3">
            {missingConfigFields.join(', ')}
          </p>
          <p className="mt-3 text-xs text-slate-500 leading-relaxed">
            Preencha as variáveis <code className="font-mono">VITE_FIREBASE_*</code> no arquivo{' '}
            <code className="font-mono">.env</code> (e reinicie o servidor) para conectar ao seu
            projeto Firebase.
          </p>
        </div>
      </div>
    );
  }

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
    {
      key: 'notes',
      label: notes.length > 0 ? `Blocos de Notas (${notes.length})` : 'Blocos de Notas',
    },
    { key: 'logs', label: 'Log de Alterações' },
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
        {activeTab === 'sheet' && (
          <SpreadsheetGrid
            onCreateItemNote={handleCreateItemNote}
            onOpenNote={handleOpenItemNote}
            targetItemId={highlightItemId}
            onClearTargetItem={() => setHighlightItemId(null)}
          />
        )}
        {activeTab === 'notes' && (
          <NotepadView
            initialEditNoteId={focusedNoteId}
            onClearInitialEdit={() => setFocusedNoteId(null)}
            targetNoteId={highlightNoteId}
            onClearTargetNote={() => setHighlightNoteId(null)}
            onGoToSheetItem={handleGoToSheetItem}
          />
        )}
        {activeTab === 'logs' && (
          <ChangeLogsView
            onGoToSheetItem={handleGoToSheetItem}
            onOpenNote={handleOpenItemNote}
          />
        )}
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
