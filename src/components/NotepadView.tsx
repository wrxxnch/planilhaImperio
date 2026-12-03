import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Filter,
  Palette,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import { resolveLinkedItemForNote } from '../lib/noteLinks';
import { LIMITS, type NotepadBlock, type NotepadColor, type NotepadPresetColor } from '../types/sheet';

interface PresetStyle {
  label: string;
  hex: string;
  card: string;
  headerBorder: string;
  swatch: string;
}

const PRESET_STYLES: Record<NotepadPresetColor, PresetStyle> = {
  slate: {
    label: 'Branco',
    hex: '#ffffff',
    card: 'bg-white border-slate-200',
    headerBorder: 'border-slate-200',
    swatch: 'bg-white border-slate-300',
  },
  amber: {
    label: 'Amarelo',
    hex: '#fef3c7',
    card: 'bg-amber-50/80 border-amber-200',
    headerBorder: 'border-amber-200/80',
    swatch: 'bg-amber-200 border-amber-400',
  },
  blue: {
    label: 'Azul',
    hex: '#e0f2fe',
    card: 'bg-sky-50/80 border-sky-200',
    headerBorder: 'border-sky-200/80',
    swatch: 'bg-sky-200 border-sky-400',
  },
  rose: {
    label: 'Vermelho',
    hex: '#fecaca',
    card: 'bg-red-50/85 border-red-200',
    headerBorder: 'border-red-200/80',
    swatch: 'bg-red-300 border-red-500',
  },
  red: {
    label: 'Vermelho',
    hex: '#fecaca',
    card: 'bg-red-50/85 border-red-200',
    headerBorder: 'border-red-200/80',
    swatch: 'bg-red-300 border-red-500',
  },
  emerald: {
    label: 'Verde',
    hex: '#d1fae5',
    card: 'bg-emerald-50/80 border-emerald-200',
    headerBorder: 'border-emerald-200/80',
    swatch: 'bg-emerald-200 border-emerald-400',
  },
};

const COLOR_OPTIONS: NotepadPresetColor[] = ['slate', 'amber', 'blue', 'rose', 'emerald'];

function isHexColor(color: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

function colorToPickerHex(color: string): string {
  if (isHexColor(color)) return color;
  if (color in PRESET_STYLES) return PRESET_STYLES[color as NotepadPresetColor].hex;
  return '#ffffff';
}

function resolveNoteVisual(color: string) {
  if (color in PRESET_STYLES) {
    const preset = PRESET_STYLES[color as NotepadPresetColor];
    return {
      isCustom: false,
      isDark: false,
      cardClass: preset.card,
      headerBorderClass: preset.headerBorder,
      cardStyle: undefined as React.CSSProperties | undefined,
      dividerStyle: undefined as React.CSSProperties | undefined,
    };
  }
  if (isHexColor(color)) {
    const dark = isDarkHex(color);
    return {
      isCustom: true,
      isDark: dark,
      cardClass: '',
      headerBorderClass: '',
      cardStyle: {
        backgroundColor: color,
        borderColor: dark ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.18)',
      } as React.CSSProperties,
      dividerStyle: {
        borderColor: dark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(15, 23, 42, 0.14)',
      } as React.CSSProperties,
    };
  }
  const fallback = PRESET_STYLES.slate;
  return {
    isCustom: false,
    isDark: false,
    cardClass: fallback.card,
    headerBorderClass: fallback.headerBorder,
    cardStyle: undefined as React.CSSProperties | undefined,
    dividerStyle: undefined as React.CSSProperties | undefined,
  };
}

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

interface ColorSelectorProps {
  value: NotepadColor;
  onChange: (color: NotepadColor) => void;
  compact?: boolean;
}

function ColorSelector({ value, onChange, compact = false }: ColorSelectorProps) {
  const customActive = isHexColor(value);
  const swatchSize = compact ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <div className="flex items-center gap-1.5 bg-white/85 border border-slate-200 rounded-lg px-2 py-1">
      {COLOR_OPTIONS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          title={`Cor: ${PRESET_STYLES[c].label}`}
          aria-label={`Selecionar cor ${PRESET_STYLES[c].label}`}
          className={`${swatchSize} rounded-full border cursor-pointer transition-transform ${
            PRESET_STYLES[c].swatch
          } ${value === c ? 'ring-2 ring-slate-900 scale-110' : 'opacity-80 hover:opacity-100'}`}
        />
      ))}

      <span className="h-3.5 w-px bg-slate-200 mx-0.5" aria-hidden="true" />

      <label
        title="Escolher cor personalizada"
        className={`relative inline-flex items-center justify-center ${
          compact ? 'w-5 h-5' : 'w-6 h-5'
        } rounded border cursor-pointer transition-transform ${
          customActive
            ? 'ring-2 ring-slate-900 border-slate-400 scale-105'
            : 'border-slate-300 bg-white hover:bg-slate-50'
        }`}
        style={customActive ? { backgroundColor: value } : undefined}
      >
        <Palette
          className={`w-3 h-3 pointer-events-none ${
            customActive
              ? isDarkHex(value)
                ? 'text-white'
                : 'text-slate-900'
              : 'text-slate-600'
          }`}
        />
        <input
          type="color"
          aria-label="Selecionar cor personalizada"
          value={colorToPickerHex(value)}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </label>
    </div>
  );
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
  const [itemFilterId, setItemFilterId] = useState<string | null>(null);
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

  const activeFilterItem = useMemo(
    () => (itemFilterId ? items.find((i) => i.id === itemFilterId) ?? null : null),
    [itemFilterId, items]
  );

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      if (itemFilterId) {
        const resolved = resolveLinkedItemForNote(n, items);
        const matchesItem = n.linkedItemId === itemFilterId || resolved?.id === itemFilterId;
        if (!matchesItem) return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.updatedByName.toLowerCase().includes(q)
      );
    });
  }, [notes, items, itemFilterId, search]);

  useEffect(() => {
    if (!initialEditNoteId || !canEdit) return;
    const target = notes.find((n) => n.id === initialEditNoteId);
    if (!target) return;
    if (!filteredNotes.some((n) => n.id === initialEditNoteId)) {
      if (itemFilterId) setItemFilterId(null);
      if (search.trim()) setSearch('');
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
  }, [initialEditNoteId, notes, filteredNotes, search, itemFilterId, canEdit, onClearInitialEdit]);

  useEffect(() => {
    if (!targetNoteId || notesLoading) return;
    const target = notes.find((n) => n.id === targetNoteId);
    if (!target) {
      onClearTargetNote?.();
      return;
    }
    if (!filteredNotes.some((n) => n.id === targetNoteId)) {
      if (itemFilterId) setItemFilterId(null);
      if (search.trim()) setSearch('');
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
  }, [targetNoteId, notesLoading, notes, filteredNotes, search, itemFilterId, onClearTargetNote]);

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

  const composerVisual = resolveNoteVisual(newColor);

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

      {/* Active Per-Item Filter Banner */}
      {itemFilterId && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-amber-950 min-w-0">
            <Filter className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="truncate">
              Mostrando apenas notas do item{' '}
              <strong className="font-semibold">
                {activeFilterItem
                  ? `#${activeFilterItem.rowOrder} · ${activeFilterItem.produto}`
                  : 'vinculado'}
              </strong>{' '}
              ({filteredNotes.length} {filteredNotes.length === 1 ? 'nota' : 'notas'})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setItemFilterId(null)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-950 bg-white hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Mostrar todas as notas
          </button>
        </div>
      )}

      {/* Create Note Composer */}
      {canEdit && composerOpen && (
        <form
          onSubmit={(e) => void handleCreate(e)}
          className={`border rounded-xl p-5 space-y-3 transition-colors ${composerVisual.cardClass}`}
          style={composerVisual.cardStyle}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              autoFocus
              maxLength={LIMITS.NOTE_TITLE_MAX}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título da anotação (ex.: Recados de produção, Compras pendentes...)"
              className="flex-1 min-w-[240px] px-3 py-2 text-sm font-semibold text-slate-900 bg-white/95 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <ColorSelector value={newColor} onChange={setNewColor} />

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
            className="w-full px-3 py-2 text-sm text-slate-800 bg-white/95 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y leading-relaxed"
          />

          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[11px] tabular-nums ${
                composerVisual.isDark ? 'text-white/80' : 'text-slate-500'
              }`}
            >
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
            {itemFilterId || search.trim()
              ? 'Nenhum bloco de notas encontrado para esse filtro'
              : 'Nenhum bloco de notas criado ainda'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {itemFilterId
              ? 'Limpe o filtro do item para voltar a visualizar todos os blocos de notas.'
              : canEdit
                ? 'Crie um bloco de notas separado da planilha para recados, prioridades ou checklist rápido.'
                : 'Quando um editor adicionar anotações, elas aparecerão aqui em tempo real.'}
          </p>
          {itemFilterId && (
            <button
              type="button"
              onClick={() => setItemFilterId(null)}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Mostrar todas as notas
            </button>
          )}
          {canEdit && !composerOpen && !search.trim() && !itemFilterId && (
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
            const visual = resolveNoteVisual(note.color);
            const editVisual = resolveNoteVisual(editColor);
            const isEditing = editingId === note.id;
            const isHighlighted = highlightedNoteId === note.id;
            const linkedItem = resolveLinkedItemForNote(note, items);
            const filterTargetId = linkedItem?.id || note.linkedItemId || '';
            const isFilteringThisItem = Boolean(filterTargetId && itemFilterId === filterTargetId);

            if (isEditing && canEdit) {
              return (
                <article
                  key={note.id}
                  id={`note-card-${note.id}`}
                  className={`border rounded-xl p-4 space-y-3 shadow-sm ${editVisual.cardClass}`}
                  style={editVisual.cardStyle}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      autoFocus
                      maxLength={LIMITS.NOTE_TITLE_MAX}
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Título..."
                      className="flex-1 min-w-[140px] px-2.5 py-1.5 text-sm font-semibold text-slate-900 bg-white/95 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <ColorSelector value={editColor} onChange={setEditColor} compact />
                  </div>

                  <textarea
                    ref={editTextareaRef}
                    rows={6}
                    maxLength={LIMITS.NOTE_CONTENT_MAX}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    placeholder="Conteúdo da anotação..."
                    className="w-full px-2.5 py-2 text-xs text-slate-800 bg-white/95 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y leading-relaxed"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] tabular-nums ${
                        editVisual.isDark ? 'text-white/80' : 'text-slate-500'
                      }`}
                    >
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

            const titleClass = visual.isDark ? 'text-white' : 'text-slate-900';
            const contentClass = visual.isDark ? 'text-white/90' : 'text-slate-800';
            const metaClass = visual.isDark ? 'text-white/75' : 'text-slate-500';
            const actionIconClass = visual.isDark
              ? 'text-white/75 hover:text-white'
              : 'text-slate-500 hover:text-slate-900';

            return (
              <article
                key={note.id}
                id={`note-card-${note.id}`}
                className={`border rounded-xl flex flex-col overflow-hidden transition-shadow hover:shadow-sm ${
                  visual.cardClass
                } ${isHighlighted ? 'ring-2 ring-amber-400 shadow-md' : ''}`}
                style={visual.cardStyle}
              >
                <div
                  className={`px-4 py-3 border-b flex items-start justify-between gap-2 ${visual.headerBorderClass}`}
                  style={visual.dividerStyle}
                >
                  <div className="min-w-0 flex-1">
                    <h2 className={`text-sm font-semibold break-words ${titleClass}`}>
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
                            ? visual.isDark
                              ? 'text-white bg-white/20'
                              : 'text-slate-900 bg-slate-900/10'
                            : actionIconClass
                        }`}
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditing(note)}
                        title="Editar bloco"
                        className={`p-1 rounded transition-colors cursor-pointer ${actionIconClass}`}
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
                          className={`p-1 rounded transition-colors cursor-pointer ${
                            visual.isDark
                              ? 'text-white/75 hover:text-red-200'
                              : 'text-slate-400 hover:text-red-600'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="px-4 py-3.5 flex-1">
                  <p
                    className={`text-xs whitespace-pre-wrap break-words leading-relaxed ${contentClass}`}
                  >
                    {note.content || '—'}
                  </p>
                </div>

                {(linkedItem || note.linkedItemId) && (
                  <div
                    className={`px-4 py-2 border-t flex flex-wrap items-center gap-1.5 ${visual.headerBorderClass}`}
                    style={visual.dividerStyle}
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
                      <span
                        className={`text-[11px] italic ${
                          visual.isDark ? 'text-white/70' : 'text-slate-400'
                        }`}
                      >
                        Item vinculado removido da planilha
                      </span>
                    )}

                    {filterTargetId && (
                      <button
                        type="button"
                        onClick={() =>
                          setItemFilterId((prev) =>
                            prev === filterTargetId ? null : filterTargetId
                          )
                        }
                        title={
                          isFilteringThisItem
                            ? 'Mostrar todas as notas'
                            : 'Filtrar para ver apenas notas deste item'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                          isFilteringThisItem
                            ? 'bg-amber-200 text-amber-950 border-amber-400 hover:bg-amber-300'
                            : 'bg-white/95 text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <Filter className="w-3 h-3 shrink-0" />
                        {isFilteringThisItem ? 'Mostrar todas' : 'Ver notas deste item'}
                      </button>
                    )}
                  </div>
                )}

                <div
                  className={`px-4 py-2 border-t text-[11px] flex items-center justify-between gap-2 ${visual.headerBorderClass} ${metaClass}`}
                  style={visual.dividerStyle}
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
