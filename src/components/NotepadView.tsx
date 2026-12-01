import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, Pencil, Pin, Plus, Search, Trash2, X } from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import { resolveLinkedItemForNote } from '../lib/noteLinks';
import { LIMITS, type NotepadBlock, type NotepadColor } from '../types/sheet';

const COLOR_STYLES: Record<
  NotepadColor,
  { label: string; card: string; headerBorder: string; swatch: string }
> = {
  slate: {
    label: 'Branco',
    card: 'bg-white border-slate-200',
    headerBorder: 'border-slate-200',
    swatch: 'bg-white border-slate-300',
  },
  amber: {
    label: 'Amarelo',
    card: 'bg-amber-50/80 border-amber-200',
    headerBorder: 'border-amber-200/80',
    swatch: 'bg-amber-200 border-amber-400',
  },
  blue: {
    label: 'Azul',
    card: 'bg-sky-50/80 border-sky-200',
    headerBorder: 'border-sky-200/80',
    swatch: 'bg-sky-200 border-sky-400',
  },
  emerald: {
    label: 'Verde',
    card: 'bg-emerald-50/80 border-emerald-200',
    headerBorder: 'border-emerald-200/80',
    swatch: 'bg-emerald-200 border-emerald-400',
  },
  rose: {
    label: 'Rosa',
    card: 'bg-rose-50/80 border-rose-200',
    headerBorder: 'border-rose-200/80',
    swatch: 'bg-rose-200 border-rose-400',
  },
};

const COLOR_OPTIONS: NotepadColor[] = ['slate', 'amber', 'blue', 'emerald', 'rose'];

function formatTimestamp(ts: NotepadBlock['updatedAt']): string {
  if (!ts || typeof ts !== 'object' || !('seconds' in ts)) return 'Agora';
  const seconds = (ts as { seconds: number }).seconds;
  if (!Number.isFinite(seconds)) return 'Agora';
  const d = new Date(seconds * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

interface NotepadViewProps {
  initialEditNoteId?: string | null;
  onClearInitialEdit?: () => void;
  targetNoteId?: string | null;
  onClearTargetNote?: () => void;
  onGoToSheetItem?: (itemId: string) => void;
}

export function NotepadView({
  initialEditNoteId,
  onClearInitialEdit,
  targetNoteId,
  onClearTargetNote,
  onGoToSheetItem,
}: NotepadViewProps) {
  const {
    items,
    notes,
    notesLoading,
    canEdit,
    addNotepadBlock,
    updateNotepadBlock,
    deleteNotepadBlock,
  } = useSheet();

  const [search, setSearch] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newColor, setNewColor] = useState<NotepadColor>('amber');
  const [newPinned, setNewPinned] = useState(false);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editColor, setEditColor] = useState<NotepadColor>('slate');
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [highlightedNoteId, setHighlightedNoteId] = useState<string | null>(null);
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.updatedByName.toLowerCase().includes(q)
    );
  }, [notes, search]);

  useEffect(() => {
    if (!initialEditNoteId || !canEdit) return;
    const target = notes.find((n) => n.id === initialEditNoteId);
    if (!target) return;
    if (search.trim() && !filteredNotes.some((n) => n.id === initialEditNoteId)) {
      setSearch('');
      return;
    }
    setEditingId(target.id);
    setEditTitle(target.title);
    setEditContent(target.content.endsWith('Anotação:') ? `${target.content}\n` : target.content);
    setEditColor(target.color);
    setConfirmDeleteId(null);
    onClearInitialEdit?.();
    requestAnimationFrame(() => {
      document.getElementById(`note-card-${target.id}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      const el = editTextareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  }, [initialEditNoteId, notes, filteredNotes, search, canEdit, onClearInitialEdit]);

  useEffect(() => {
    if (!targetNoteId || notesLoading) return;
    const target = notes.find((n) => n.id === targetNoteId);
    if (!target) {
      onClearTargetNote?.();
      return;
    }
    if (search.trim() && !filteredNotes.some((n) => n.id === targetNoteId)) {
      setSearch('');
      return;
    }
    onClearTargetNote?.();
    setHighlightedNoteId(targetNoteId);
    requestAnimationFrame(() => {
      document.getElementById(`note-card-${targetNoteId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  }, [targetNoteId, notesLoading, notes, filteredNotes, search, onClearTargetNote]);

  useEffect(() => {
    if (!highlightedNoteId) return;
    const timer = window.setTimeout(() => {
      setHighlightedNoteId(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [highlightedNoteId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newTitle.trim() && !newContent.trim()) || creating) return;
    setCreating(true);
    try {
      await addNotepadBlock({
        title: newTitle,
        content: newContent,
        color: newColor,
        pinned: newPinned,
      });
      setNewTitle('');
      setNewContent('');
      setNewColor('amber');
      setNewPinned(false);
      setComposerOpen(false);
    } finally {
      setCreating(false);
    }
  };

  const startEditing = (note: NotepadBlock) => {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditColor(note.color);
    setConfirmDeleteId(null);
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditTitle('');
    setEditContent('');
  };

  const saveEditing = async (noteId: string) => {
    if ((!editTitle.trim() && !editContent.trim()) || savingEdit) return;
    setSavingEdit(true);
    try {
      await updateNotepadBlock(noteId, {
        title: editTitle.trim(),
        content: editContent,
        color: editColor,
      });
      setEditingId(null);
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Blocos de Notas</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Anotações rápidas, recados de turno e lembretes compartilhados separados da planilha ({notes.length}{' '}
            {notes.length === 1 ? 'bloco' : 'blocos'}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar nas anotações..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {canEdit && (
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {composerOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {composerOpen ? 'Fechar novo bloco' : 'Novo Bloco de Notas'}
            </button>
          )}
        </div>
      </div>

      {/* Create Note Composer */}
      {canEdit && composerOpen && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className={`border rounded-xl p-5 space-y-3 transition-colors ${COLOR_STYLES[newColor].card}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              autoFocus
              maxLength={LIMITS.NOTE_TITLE_MAX}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título da anotação (ex.: Recados de produção, Compras pendentes...)"
              className="flex-1 min-w-[240px] px-3 py-2 text-sm font-semibold text-slate-900 bg-white/90 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 bg-white/80 border border-slate-200 rounded-lg px-2 py-1.5">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewColor(c)}
                    title={`Cor: ${COLOR_STYLES[c].label}`}
                    aria-label={`Selecionar cor ${COLOR_STYLES[c].label}`}
                    className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                      COLOR_STYLES[c].swatch
                    } ${newColor === c ? 'ring-2 ring-slate-900 scale-110' : 'opacity-80 hover:opacity-100'}`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => setNewPinned((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
                  newPinned
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Pin className="w-3.5 h-3.5" />
                {newPinned ? 'Fixado' : 'Fixar'}
              </button>
            </div>
          </div>

          <textarea
            rows={5}
            maxLength={LIMITS.NOTE_CONTENT_MAX}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Escreva aqui instruções, listas rápidas, observações gerais do dia..."
            className="w-full px-3 py-2 text-sm text-slate-800 bg-white/90 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y leading-relaxed"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500 tabular-nums">
              {newContent.length}/{LIMITS.NOTE_CONTENT_MAX} caracteres
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={(!newTitle.trim() && !newContent.trim()) || creating}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                {creating ? 'Salvando...' : 'Salvar bloco'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Notes Grid */}
      {notesLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
            />
          ))}
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl py-14 px-6 text-center text-slate-500">
          <p className="text-sm font-medium text-slate-700">
            {search.trim()
              ? 'Nenhum bloco de notas encontrado para essa busca'
              : 'Nenhum bloco de notas criado ainda'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {canEdit
              ? 'Crie um bloco de notas separado da planilha para recados, prioridades ou checklist rápido.'
              : 'Quando um editor adicionar anotações, elas aparecerão aqui em tempo real.'}
          </p>
          {canEdit && !composerOpen && !search.trim() && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Criar primeiro bloco
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {filteredNotes.map((note) => {
            const style = COLOR_STYLES[note.color] || COLOR_STYLES.slate;
            const isEditing = editingId === note.id;
            const isHighlighted = highlightedNoteId === note.id;
            const linkedItem = resolveLinkedItemForNote(note, items);

            if (isEditing && canEdit) {
              return (
                <article
                  key={note.id}
                  id={`note-card-${note.id}`}
                  className={`border rounded-xl p-4 space-y-3 shadow-sm ${COLOR_STYLES[editColor].card}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      autoFocus
                      maxLength={LIMITS.NOTE_TITLE_MAX}
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Título..."
                      className="flex-1 px-2.5 py-1.5 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      {COLOR_OPTIONS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setEditColor(c)}
                          title={`Cor: ${COLOR_STYLES[c].label}`}
                          className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${
                            COLOR_STYLES[c].swatch
                          } ${editColor === c ? 'ring-2 ring-slate-900' : 'opacity-75'}`}
                        />
                      ))}
                    </div>
                  </div>

                  <textarea
                    ref={editTextareaRef}
                    rows={6}
                    maxLength={LIMITS.NOTE_CONTENT_MAX}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    placeholder="Conteúdo da anotação..."
                    className="w-full px-2.5 py-2 text-xs text-slate-800 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y leading-relaxed"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {editContent.length}/{LIMITS.NOTE_CONTENT_MAX}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={cancelEditing}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={(!editTitle.trim() && !editContent.trim()) || savingEdit}
                        onClick={() => void saveEditing(note.id)}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-md cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        {savingEdit ? 'Salvando...' : 'Salvar'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={note.id}
                id={`note-card-${note.id}`}
                className={`border rounded-xl flex flex-col overflow-hidden transition-shadow hover:shadow-sm ${style.card} ${
                  isHighlighted ? 'ring-2 ring-amber-400 shadow-md' : ''
                }`}
              >
                <div
                  className={`px-4 py-3 border-b flex items-start justify-between gap-2 ${style.headerBorder}`}
                >
                  <div className="min-w-0 flex-1">
                    <h2 className="text-sm font-semibold text-slate-900 break-words">
                      {note.title || 'Sem título'}
                    </h2>
                  </div>

                  {canEdit && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void updateNotepadBlock(note.id, { pinned: !note.pinned })
                        }
                        title={note.pinned ? 'Desafixar bloco' : 'Fixar no topo'}
                        className={`p-1 rounded transition-colors cursor-pointer ${
                          note.pinned
                            ? 'text-slate-900 bg-slate-900/10'
                            : 'text-slate-400 hover:text-slate-800'
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditing(note)}
                        title="Editar bloco"
                        className="p-1 text-slate-500 hover:text-slate-900 rounded transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {confirmDeleteId === note.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              void deleteNotepadBlock(note.id);
                              setConfirmDeleteId(null);
                            }}
                            title="Confirmar exclusão"
                            className="p-1 text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            title="Cancelar"
                            className="p-1 text-slate-600 bg-white border border-slate-200 hover:bg-slate-100 rounded cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(note.id)}
                          title="Excluir bloco"
                          className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="px-4 py-3.5 flex-1">
                  <p className="text-xs text-slate-800 whitespace-pre-wrap break-words leading-relaxed">
                    {note.content || '—'}
                  </p>
                </div>

                {(linkedItem || note.linkedItemId) && (
                  <div
                    className={`px-4 py-2 border-t flex items-center justify-between gap-2 ${style.headerBorder}`}
                  >
                    {linkedItem ? (
                      <button
                        type="button"
                        onClick={() => onGoToSheetItem?.(linkedItem.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors cursor-pointer max-w-full"
                        title={`Ir para o item #${linkedItem.rowOrder} (${linkedItem.produto}) na Planilha`}
                      >
                        <Pin className="w-3 h-3 text-amber-500 fill-amber-400 shrink-0" />
                        <span className="truncate">
                          Ir para item #{linkedItem.rowOrder} na lista
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 italic">
                        Item vinculado removido da planilha
                      </span>
                    )}
                  </div>
                )}

                <div
                  className={`px-4 py-2 border-t text-[11px] text-slate-500 flex items-center justify-between gap-2 ${style.headerBorder}`}
                >
                  <span className="truncate">
                    {note.updatedByName?.split(' ')[0] || 'Colaborador'}
                    {note.pinned ? ' · Fixado' : ''}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatTimestamp(note.updatedAt)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
