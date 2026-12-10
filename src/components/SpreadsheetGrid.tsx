import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpDown,
  ArrowUpToLine,
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  GripVertical,
  ListOrdered,
  Pin,
  Plus,
  Redo2,
  Search,
  StickyNote,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import {
  decrementQuantityValue,
  evaluateQuantityExpression,
  getDateAgeStyle,
  getRowTintStyle,
  getStatusCellStyle,
  incrementQuantityValue,
  parsePtBrDateTime,
  resolveStatusInlineStyle,
} from '../data/seedData';
import { resolveLinkedItemForNote } from '../lib/noteLinks';
import { LIMITS, type NotepadBlock, type SheetItem, type TextDisplayMode } from '../types/sheet';
import { AddItemModal } from './AddItemModal';

type BulkField =
  | 'situacao'
  | 'material'
  | 'produtoPeca'
  | 'tamanho'
  | 'quantidade'
  | 'produto';

type DateFilterOption =
  | 'ALL'
  | 'TODAY'
  | 'LAST_7'
  | 'LAST_30'
  | 'OLDER_10'
  | 'OLDER_20'
  | 'CUSTOM';

type SortKey =
  | 'rowOrder'
  | 'date'
  | 'produto'
  | 'situacao'
  | 'material'
  | 'produtoPeca'
  | 'tamanho'
  | 'quantidade';

type SortOption = `${SortKey}-${'asc' | 'desc'}`;

function parseLocalDateInput(yyyyMmDd: string): number | null {
  const match = yyyyMmDd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [, y, m, d] = match;
  return new Date(Number(y), Number(m) - 1, Number(d)).getTime();
}

function parseQuantityNumber(val: string): number | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(\d+(?:[.,]\d+)?)/);
  if (!match) return null;
  const num = Number(match[1].replace(',', '.'));
  return Number.isNaN(num) ? null : num;
}

interface InlineQuickOptionModalProps {
  type: 'material' | 'productType' | 'size' | null;
  itemId: string | null;
  onClose: () => void;
}

function InlineQuickOptionModal({ type, itemId, onClose }: InlineQuickOptionModalProps) {
  const {
    addMaterialOption,
    addProductTypeOption,
    addSizeOption,
    updateSheetItemField,
  } = useSheet();
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);

  if (!type) return null;

  const title =
    type === 'material'
      ? 'Adicionar novo material à lista'
      : type === 'productType'
        ? 'Adicionar novo produto/peça à lista'
        : 'Adicionar novo tamanho à lista';

  const placeholder =
    type === 'material'
      ? 'Ex.: Lona Brilho 440g'
      : type === 'productType'
        ? 'Ex.: banner roll-up'
        : 'Ex.: 5m, médio';

  const maxLength =
    type === 'material'
      ? LIMITS.MATERIAL_MAX
      : type === 'productType'
        ? LIMITS.PRODUTO_PECA_MAX
        : LIMITS.TAMANHO_MAX;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = value.trim();
    if (!clean || saving) return;
    setSaving(true);
    try {
      if (type === 'material') {
        await addMaterialOption(clean);
        if (itemId) await updateSheetItemField(itemId, 'material', clean);
      } else if (type === 'productType') {
        await addProductTypeOption(clean);
        if (itemId) await updateSheetItemField(itemId, 'produtoPeca', clean);
      } else {
        await addSizeOption(clean);
        if (itemId) await updateSheetItemField(itemId, 'tamanho', clean);
      }
      setValue('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-500 hover:text-slate-900 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={(e) => void handleSave(e)} className="space-y-3">
          <input
            type="text"
            autoFocus
            required
            maxLength={maxLength}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!value.trim() || saving}
              className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Adicionar e selecionar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface EditableCellProps {
  value: string;
  canEdit: boolean;
  maxLength: number;
  placeholder?: string;
  mono?: boolean;
  editHint?: string;
  displayMode?: TextDisplayMode | 'truncate';
  transformOnCommit?: (draft: string, current: string) => string;
  onFocusRow: () => void;
  onSave: (next: string) => void;
}

function EditableTextCell({
  value,
  canEdit,
  maxLength,
  placeholder = '—',
  mono = false,
  editHint,
  displayMode = 'truncate',
  transformOnCommit,
  onFocusRow,
  onSave,
}: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const measureRef = useRef<HTMLSpanElement | null>(null);

  useLayoutEffect(() => {
    if (displayMode !== 'marquee' || editing) {
      setIsOverflowing(false);
      return;
    }

    const checkOverflow = () => {
      const btn = buttonRef.current;
      const measure = measureRef.current;
      if (!btn || !measure) return;
      // Subtract horizontal padding (px-2 = 16px)
      setIsOverflowing(measure.offsetWidth > btn.clientWidth - 16);
    };

    checkOverflow();
    if (typeof ResizeObserver === 'undefined' || !buttonRef.current) return;
    const observer = new ResizeObserver(checkOverflow);
    observer.observe(buttonRef.current);
    return () => observer.disconnect();
  }, [value, displayMode, editing]);

  const startEdit = () => {
    if (!canEdit) return;
    setDraft(value);
    setEditing(true);
    onFocusRow();
  };

  const commit = () => {
    setEditing(false);
    const nextValue = transformOnCommit ? transformOnCommit(draft, value) : draft;
    if (nextValue !== value) {
      onSave(nextValue);
    }
  };

  if (editing && canEdit) {
    return (
      <input
        type="text"
        autoFocus
        maxLength={maxLength}
        value={draft}
        title={editHint}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            setDraft(value);
            setEditing(false);
          }
        }}
        className={`w-full px-2 py-1 text-xs bg-white border border-blue-600 rounded focus:outline-none ${
          mono ? 'font-mono tabular-nums' : ''
        }`}
      />
    );
  }

  const label = value || placeholder;
  const hoverTitle = canEdit ? editHint || (value ? `${value} (clique para editar)` : 'Clique para editar') : value || undefined;

  const cellClass = `group relative w-full text-left px-2 py-1 rounded text-xs block overflow-hidden ${
    mono ? 'font-mono tabular-nums' : ''
  } ${
    canEdit
      ? 'hover:bg-slate-900/5 cursor-text focus-visible:outline-2 focus-visible:outline-blue-600'
      : 'cursor-inherit'
  } ${value ? 'text-slate-900' : 'text-slate-400'}`;

  const innerContent = (
    <>
      {displayMode === 'marquee' && (
        <span
          ref={measureRef}
          aria-hidden="true"
          className="invisible absolute left-2 top-1 whitespace-nowrap pointer-events-none"
        >
          {label}
        </span>
      )}

      {displayMode === 'wrap' ? (
        <span className="whitespace-normal break-words leading-snug block">{label}</span>
      ) : displayMode === 'marquee' && isOverflowing ? (
        <span className="block overflow-hidden w-full">
          <span className="animate-sheet-marquee">
            <span className="pr-8 whitespace-nowrap">{label}</span>
            <span className="pr-8 whitespace-nowrap" aria-hidden="true">
              {label}
            </span>
          </span>
        </span>
      ) : (
        <span className="truncate block">{label}</span>
      )}
    </>
  );

  if (!canEdit) {
    return (
      <div
        ref={(el) => {
          buttonRef.current = el as unknown as HTMLButtonElement | null;
        }}
        title={hoverTitle}
        className={cellClass}
      >
        {innerContent}
      </div>
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={startEdit}
      title={hoverTitle}
      className={cellClass}
    >
      {innerContent}
    </button>
  );
}

interface SpreadsheetGridProps {
  onCreateItemNote?: (item: SheetItem) => void | Promise<void>;
  onOpenNote?: (noteId: string) => void;
  targetItemId?: string | null;
  onClearTargetItem?: () => void;
}

export function SpreadsheetGrid({
  onCreateItemNote,
  onOpenNote,
  targetItemId,
  onClearTargetItem,
}: SpreadsheetGridProps) {
  const {
    user,
    items,
    itemsLoading,
    notes,
    lists,
    presence,
    canEdit,
    effectiveRole,
    viewOnlyPreview,
    setViewOnlyPreview,
    textDisplayMode,
    setTextDisplayMode,
    updateSheetItemField,
    batchUpdateSheetItemsField,
    deleteSheetItem,
    duplicateSheetItem,
    reorderSheetItems,
    setActiveItemPresence,
    canUndo,
    canRedo,
    undo,
    redo,
    historyNotice,
    dismissHistoryNotice,
  } = useSheet();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [materialFilter, setMaterialFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<DateFilterOption>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('rowOrder-asc');
  const [showConditional, setShowConditional] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [creatingNoteId, setCreatingNoteId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [pendingFocusItemId, setPendingFocusItemId] = useState<string | null>(null);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);
  const [quickOptionModal, setQuickOptionModal] = useState<{
    type: 'material' | 'productType' | 'size' | null;
    itemId: string | null;
  }>({ type: null, itemId: null });

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkField, setBulkField] = useState<BulkField>('situacao');
  const [bulkValue, setBulkValue] = useState('');
  const [bulkApplying, setBulkApplying] = useState(false);
  const anchorRowIdRef = useRef<string | null>(null);

  const [reorderMode, setReorderMode] = useState(false);
  const [draftOrderIds, setDraftOrderIds] = useState<string[]>([]);
  const [reorderSelectedIds, setReorderSelectedIds] = useState<string[]>([]);
  const reorderAnchorIdRef = useRef<string | null>(null);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    itemId: string;
    position: 'before' | 'after';
  } | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);

  useEffect(() => {
    if (!canEdit) {
      setSelectedIds([]);
      setReorderMode(false);
      setDraftOrderIds([]);
      setReorderSelectedIds([]);
      reorderAnchorIdRef.current = null;
      setDraggingItemId(null);
      setDropTarget(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      const inTextInput =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if (e.key === 'Escape' && reorderMode && !inTextInput && !savingOrder) {
        if (reorderSelectedIds.length > 0) {
          setReorderSelectedIds([]);
          return;
        }
        setReorderMode(false);
        setDraftOrderIds([]);
        setReorderSelectedIds([]);
        reorderAnchorIdRef.current = null;
        setDraggingItemId(null);
        setDropTarget(null);
        return;
      }

      if (e.key === 'Escape' && selectedIds.length > 0 && !inTextInput) {
        setSelectedIds([]);
        return;
      }

      if (inTextInput || reorderMode) return;
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          void undo();
        }
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        if (canRedo) {
          e.preventDefault();
          void redo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    canEdit,
    canUndo,
    canRedo,
    undo,
    redo,
    selectedIds.length,
    reorderMode,
    reorderSelectedIds.length,
    savingOrder,
  ]);

  const hasActiveFilters =
    search.trim() !== '' ||
    statusFilter !== 'ALL' ||
    materialFilter !== 'ALL' ||
    dateFilter !== 'ALL' ||
    sortBy !== 'rowOrder-asc';

  const resetFiltersAndSort = () => {
    setSearch('');
    setStatusFilter('ALL');
    setMaterialFilter('ALL');
    setDateFilter('ALL');
    setDateFrom('');
    setDateTo('');
    setSortBy('rowOrder-asc');
  };

  const toggleColumnSort = (key: SortKey, defaultDir: 'asc' | 'desc' = 'asc') => {
    const [curKey, curDir] = sortBy.split('-') as [SortKey, 'asc' | 'desc'];
    if (curKey === key) {
      setSortBy(`${key}-${curDir === 'asc' ? 'desc' : 'asc'}`);
    } else {
      setSortBy(`${key}-${defaultDir}`);
    }
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000 - 1;
    const fromTs = dateFrom ? parseLocalDateInput(dateFrom) : null;
    const toTs = dateTo ? parseLocalDateInput(dateTo) : null;

    const filtered = items.filter((item) => {
      if (statusFilter === 'EMPTY' && item.situacao.trim() !== '') return false;
      if (statusFilter !== 'ALL' && statusFilter !== 'EMPTY' && item.situacao !== statusFilter) {
        return false;
      }
      if (materialFilter !== 'ALL' && item.material !== materialFilter) {
        return false;
      }

      if (dateFilter !== 'ALL') {
        const parsed = parsePtBrDateTime(item.dataHora);
        if (!parsed) return false;
        const itemDayStart = new Date(
          parsed.getFullYear(),
          parsed.getMonth(),
          parsed.getDate()
        ).getTime();

        if (dateFilter === 'TODAY' && itemDayStart !== startOfToday) return false;
        if (
          dateFilter === 'LAST_7' &&
          (itemDayStart < startOfToday - 6 * 86400000 || parsed.getTime() > endOfToday)
        ) {
          return false;
        }
        if (
          dateFilter === 'LAST_30' &&
          (itemDayStart < startOfToday - 29 * 86400000 || parsed.getTime() > endOfToday)
        ) {
          return false;
        }
        if (dateFilter === 'OLDER_10') {
          const diffDays = (Date.now() - parsed.getTime()) / 86400000;
          if (diffDays <= 10) return false;
        }
        if (dateFilter === 'OLDER_20') {
          const diffDays = (Date.now() - parsed.getTime()) / 86400000;
          if (diffDays <= 20) return false;
        }
        if (dateFilter === 'CUSTOM') {
          if (fromTs !== null && itemDayStart < fromTs) return false;
          if (toTs !== null && itemDayStart > toTs) return false;
        }
      }

      if (!q) return true;
      return (
        item.produto.toLowerCase().includes(q) ||
        item.material.toLowerCase().includes(q) ||
        item.produtoPeca.toLowerCase().includes(q) ||
        item.situacao.toLowerCase().includes(q) ||
        item.tamanho.toLowerCase().includes(q) ||
        item.quantidade.toLowerCase().includes(q) ||
        item.dataHora.toLowerCase().includes(q)
      );
    });

    const [sortKey, sortDir] = sortBy.split('-') as [SortKey, 'asc' | 'desc'];
    const dir = sortDir === 'asc' ? 1 : -1;

    const cmpText = (aVal: string, bVal: string) => {
      const a = aVal.trim();
      const b = bVal.trim();
      if (!a && !b) return 0;
      if (!a) return 1;
      if (!b) return -1;
      return a.localeCompare(b, 'pt-BR', { sensitivity: 'base', numeric: true }) * dir;
    };

    return [...filtered].sort((a, b) => {
      let result = 0;
      switch (sortKey) {
        case 'rowOrder':
          result = (a.rowOrder - b.rowOrder) * dir;
          break;
        case 'date': {
          const aTime = parsePtBrDateTime(a.dataHora)?.getTime() ?? null;
          const bTime = parsePtBrDateTime(b.dataHora)?.getTime() ?? null;
          if (aTime === null && bTime === null) result = 0;
          else if (aTime === null) result = 1;
          else if (bTime === null) result = -1;
          else result = (aTime - bTime) * dir;
          break;
        }
        case 'produto':
          result = cmpText(a.produto, b.produto);
          break;
        case 'situacao':
          result = cmpText(a.situacao, b.situacao);
          break;
        case 'material':
          result = cmpText(a.material, b.material);
          break;
        case 'produtoPeca':
          result = cmpText(a.produtoPeca, b.produtoPeca);
          break;
        case 'tamanho':
          result = cmpText(a.tamanho, b.tamanho);
          break;
        case 'quantidade': {
          const aQty = parseQuantityNumber(a.quantidade);
          const bQty = parseQuantityNumber(b.quantidade);
          if (aQty === null && bQty === null) result = cmpText(a.quantidade, b.quantidade);
          else if (aQty === null) result = 1;
          else if (bQty === null) result = -1;
          else result = (aQty - bQty) * dir;
          break;
        }
      }
      if (result !== 0) return result;
      return a.rowOrder - b.rowOrder;
    });
  }, [items, search, statusFilter, materialFilter, dateFilter, dateFrom, dateTo, sortBy]);

  const notesByItemId = useMemo(() => {
    const map = new Map<string, NotepadBlock[]>();
    for (const note of notes) {
      const linked = resolveLinkedItemForNote(note, items);
      if (!linked) continue;
      const existingList = map.get(linked.id);
      if (existingList) existingList.push(note);
      else map.set(linked.id, [note]);
    }
    return map;
  }, [notes, items]);

  useEffect(() => {
    const focusId = targetItemId || pendingFocusItemId;
    if (!focusId || itemsLoading) return;
    const exists = items.some((i) => i.id === focusId);
    if (!exists) {
      if (targetItemId) onClearTargetItem?.();
      return;
    }
    const isVisible = filteredItems.some((i) => i.id === focusId);
    if (!isVisible) {
      resetFiltersAndSort();
      return;
    }
    if (targetItemId) onClearTargetItem?.();
    if (pendingFocusItemId === focusId) setPendingFocusItemId(null);
    setHighlightedItemId(focusId);
    requestAnimationFrame(() => {
      document.getElementById(`sheet-row-${focusId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  }, [targetItemId, pendingFocusItemId, itemsLoading, items, filteredItems, onClearTargetItem]);

  useEffect(() => {
    if (!highlightedItemId) return;
    const timer = window.setTimeout(() => {
      setHighlightedItemId(null);
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [highlightedItemId]);

  const sortedByOrderItems = useMemo(
    () => [...items].sort((a, b) => a.rowOrder - b.rowOrder),
    [items]
  );

  const uniqueOrderSlots = useMemo(() => {
    const slots: number[] = [];
    for (const item of sortedByOrderItems) {
      const prev = slots[slots.length - 1];
      slots.push(prev !== undefined && item.rowOrder <= prev ? prev + 1 : item.rowOrder);
    }
    return slots;
  }, [sortedByOrderItems]);

  const reorderRows = useMemo(() => {
    if (!reorderMode) return [];
    const itemMap = new Map(items.map((i) => [i.id, i]));
    const seen = new Set<string>();
    const ordered: SheetItem[] = [];
    for (const id of draftOrderIds) {
      const found = itemMap.get(id);
      if (found && !seen.has(id)) {
        seen.add(id);
        ordered.push(found);
      }
    }
    for (const item of sortedByOrderItems) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        ordered.push(item);
      }
    }
    return ordered;
  }, [reorderMode, items, draftOrderIds, sortedByOrderItems]);

  const hasOrderChanges = useMemo(() => {
    if (!reorderMode || reorderRows.length !== sortedByOrderItems.length) return false;
    return reorderRows.some((item, idx) => item.id !== sortedByOrderItems[idx]?.id);
  }, [reorderMode, reorderRows, sortedByOrderItems]);

  const enterReorderMode = () => {
    if (!canEdit || sortedByOrderItems.length < 2) return;
    resetFiltersAndSort();
    setSelectedIds([]);
    setConfirmDeleteId(null);
    setDraftOrderIds(sortedByOrderItems.map((i) => i.id));
    setReorderSelectedIds([]);
    reorderAnchorIdRef.current = null;
    setDraggingItemId(null);
    setDropTarget(null);
    setReorderMode(true);
  };

  const cancelReorderMode = () => {
    setReorderMode(false);
    setDraftOrderIds([]);
    setReorderSelectedIds([]);
    reorderAnchorIdRef.current = null;
    setDraggingItemId(null);
    setDropTarget(null);
  };

  const reorderSelectedSet = useMemo(() => new Set(reorderSelectedIds), [reorderSelectedIds]);

  const activeDraggingGroupSet = useMemo(() => {
    if (!draggingItemId) return new Set<string>();
    if (reorderSelectedSet.has(draggingItemId) && reorderSelectedIds.length > 1) {
      return reorderSelectedSet;
    }
    return new Set([draggingItemId]);
  }, [draggingItemId, reorderSelectedSet, reorderSelectedIds.length]);

  const handleReorderMultiSelect = (
    itemId: string,
    isShift: boolean,
    isCtrl: boolean,
    toggleWithoutModifier = false
  ) => {
    if (!reorderMode || savingOrder) return;
    const orderedIds = reorderRows.map((r) => r.id);

    if (isShift) {
      const anchorId =
        reorderAnchorIdRef.current ||
        reorderSelectedIds[reorderSelectedIds.length - 1] ||
        itemId;
      const startIdx = orderedIds.indexOf(anchorId);
      const endIdx = orderedIds.indexOf(itemId);
      if (startIdx !== -1 && endIdx !== -1) {
        const minIdx = Math.min(startIdx, endIdx);
        const maxIdx = Math.max(startIdx, endIdx);
        const rangeIds = orderedIds.slice(minIdx, maxIdx + 1);
        if (isCtrl) {
          setReorderSelectedIds((prev) => Array.from(new Set([...prev, ...rangeIds])));
        } else {
          setReorderSelectedIds(rangeIds);
        }
        return;
      }
    }

    if (isCtrl || toggleWithoutModifier) {
      reorderAnchorIdRef.current = itemId;
      setReorderSelectedIds((prev) =>
        prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
      );
      return;
    }

    reorderAnchorIdRef.current = itemId;
    setReorderSelectedIds([itemId]);
  };

  const handleToggleAllReorder = () => {
    if (!reorderMode || reorderRows.length === 0) return;
    if (reorderSelectedIds.length === reorderRows.length) {
      setReorderSelectedIds([]);
    } else {
      setReorderSelectedIds(reorderRows.map((r) => r.id));
    }
  };

  const reorderDraftByDrop = (
    sourceId: string,
    targetId: string,
    position: 'before' | 'after'
  ) => {
    const movingIds =
      reorderSelectedSet.has(sourceId) && reorderSelectedIds.length > 1
        ? reorderSelectedIds
        : [sourceId];
    const movingSet = new Set(movingIds);
    if (movingSet.has(targetId)) return;

    setDraftOrderIds((prev) => {
      const current = prev.length > 0 ? [...prev] : reorderRows.map((i) => i.id);
      const movingOrdered = current.filter((id) => movingSet.has(id));
      if (movingOrdered.length === 0) return current;
      const remaining = current.filter((id) => !movingSet.has(id));
      const targetIdx = remaining.indexOf(targetId);
      if (targetIdx === -1) return current;
      const insertIdx = position === 'after' ? targetIdx + 1 : targetIdx;
      remaining.splice(insertIdx, 0, ...movingOrdered);
      return remaining;
    });
  };

  const moveReorderGroupByOffset = (idsToMove: string[], delta: -1 | 1) => {
    if (idsToMove.length === 0) return;
    const moveSet = new Set(idsToMove);
    setDraftOrderIds((prev) => {
      const current = prev.length > 0 ? [...prev] : reorderRows.map((i) => i.id);
      const next = [...current];
      let moved = false;
      if (delta === -1) {
        for (let i = 1; i < next.length; i++) {
          if (moveSet.has(next[i]) && !moveSet.has(next[i - 1])) {
            [next[i - 1], next[i]] = [next[i], next[i - 1]];
            moved = true;
          }
        }
      } else {
        for (let i = next.length - 2; i >= 0; i--) {
          if (moveSet.has(next[i]) && !moveSet.has(next[i + 1])) {
            [next[i], next[i + 1]] = [next[i + 1], next[i]];
            moved = true;
          }
        }
      }
      return moved ? next : current;
    });
  };

  const moveReorderGroupToEdge = (idsToMove: string[], edge: 'top' | 'bottom') => {
    if (idsToMove.length === 0) return;
    const moveSet = new Set(idsToMove);
    setDraftOrderIds((prev) => {
      const current = prev.length > 0 ? [...prev] : reorderRows.map((i) => i.id);
      const selectedPart = current.filter((id) => moveSet.has(id));
      const remainingPart = current.filter((id) => !moveSet.has(id));
      return edge === 'top'
        ? [...selectedPart, ...remainingPart]
        : [...remainingPart, ...selectedPart];
    });
  };

  const canMoveSelectionUp = useMemo(() => {
    if (!reorderMode || reorderSelectedIds.length === 0) return false;
    return reorderRows.some(
      (row, idx) => idx > 0 && reorderSelectedSet.has(row.id) && !reorderSelectedSet.has(reorderRows[idx - 1].id)
    );
  }, [reorderMode, reorderRows, reorderSelectedIds.length, reorderSelectedSet]);

  const canMoveSelectionDown = useMemo(() => {
    if (!reorderMode || reorderSelectedIds.length === 0) return false;
    return reorderRows.some(
      (row, idx) =>
        idx < reorderRows.length - 1 &&
        reorderSelectedSet.has(row.id) &&
        !reorderSelectedSet.has(reorderRows[idx + 1].id)
    );
  }, [reorderMode, reorderRows, reorderSelectedIds.length, reorderSelectedSet]);

  const handleSaveOrder = async () => {
    if (savingOrder) return;
    if (!hasOrderChanges) {
      cancelReorderMode();
      return;
    }
    setSavingOrder(true);
    try {
      await reorderSheetItems(reorderRows.map((i) => i.id));
      cancelReorderMode();
    } finally {
      setSavingOrder(false);
    }
  };

  const handleDuplicateItem = async (itemId: string) => {
    if (!canEdit || duplicatingId || reorderMode) return;
    setDuplicatingId(itemId);
    try {
      const newId = await duplicateSheetItem(itemId);
      if (newId) {
        setPendingFocusItemId(newId);
      }
    } finally {
      setDuplicatingId(null);
    }
  };

  const displayItems = reorderMode ? reorderRows : filteredItems;
  const isRowEditEnabled = canEdit && !reorderMode;

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleSelectedCount = useMemo(
    () => filteredItems.filter((item) => selectedSet.has(item.id)).length,
    [filteredItems, selectedSet]
  );

  const handleMultiSelect = (
    itemId: string,
    field: BulkField | null,
    isShift: boolean,
    isCtrl: boolean,
    toggleWithoutModifier = false
  ) => {
    if (!canEdit) return;
    if (field) {
      setBulkField(field);
    }

    if (isShift) {
      const anchorId = anchorRowIdRef.current || selectedIds[selectedIds.length - 1] || itemId;
      const startIdx = filteredItems.findIndex((i) => i.id === anchorId);
      const endIdx = filteredItems.findIndex((i) => i.id === itemId);
      if (startIdx !== -1 && endIdx !== -1) {
        const minIdx = Math.min(startIdx, endIdx);
        const maxIdx = Math.max(startIdx, endIdx);
        const rangeIds = filteredItems.slice(minIdx, maxIdx + 1).map((i) => i.id);
        if (isCtrl) {
          setSelectedIds((prev) => Array.from(new Set([...prev, ...rangeIds])));
        } else {
          setSelectedIds(rangeIds);
        }
        return;
      }
    }

    if (isCtrl || toggleWithoutModifier) {
      anchorRowIdRef.current = itemId;
      setSelectedIds((prev) =>
        prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
      );
      return;
    }

    anchorRowIdRef.current = itemId;
    setSelectedIds([itemId]);
  };

  const handleCellMouseDownCapture = (
    e: React.MouseEvent<HTMLElement>,
    itemId: string,
    field: BulkField
  ) => {
    if (!canEdit) return;
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
      handleMultiSelect(itemId, field, e.shiftKey, e.ctrlKey || e.metaKey);
    }
  };

  const handleCellClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (!canEdit) return;
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleFocusRow = (itemId: string, field?: BulkField) => {
    setActiveItemPresence(itemId);
    anchorRowIdRef.current = itemId;
    if (field && selectedIds.length === 0) {
      setBulkField(field);
    }
  };

  const handleToggleAllVisible = () => {
    if (!canEdit || filteredItems.length === 0) return;
    if (visibleSelectedCount === filteredItems.length) {
      const visibleIds = new Set(filteredItems.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredItems.map((i) => i.id)]);
      setSelectedIds(Array.from(merged));
    }
  };

  const handleBulkApply = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!canEdit || selectedIds.length === 0 || bulkApplying) return;
    if (bulkField === 'produto' && !bulkValue.trim()) return;
    setBulkApplying(true);
    try {
      await batchUpdateSheetItemsField(selectedIds, bulkField, bulkValue);
    } finally {
      setBulkApplying(false);
    }
  };

  const otherCollaborators = useMemo(
    () => presence.filter((p) => p.uid !== user?.uid),
    [presence, user?.uid]
  );

  const exportCsv = () => {
    const headers = [
      'Linha',
      'Produto',
      'Situação',
      'Data/hora',
      'Material',
      'Produto/peça',
      'Tamanho',
      'Quantidade',
    ];
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredItems.map((item) =>
      [
        item.rowOrder,
        item.produto,
        item.situacao,
        item.dataHora,
        item.material,
        item.produtoPeca,
        item.tamanho,
        item.quantidade,
      ]
        .map(escapeCsv)
        .join(',')
    );
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Lista_de_Itens.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleSelectOption = (
    item: SheetItem,
    field: 'material' | 'produtoPeca' | 'tamanho',
    val: string
  ) => {
    if (val === '__add_new_material__') {
      setQuickOptionModal({ type: 'material', itemId: item.id });
      return;
    }
    if (val === '__add_new_product__') {
      setQuickOptionModal({ type: 'productType', itemId: item.id });
      return;
    }
    if (val === '__add_new_size__') {
      setQuickOptionModal({ type: 'size', itemId: item.id });
      return;
    }
    void updateSheetItemField(item.id, field, val);
  };

  const canSwitchPreviewMode = effectiveRole === 'both' || effectiveRole === 'admin';

  const statusCounts = useMemo(() => {
    let ok = 0;
    let fazendo = 0;
    let aguardando = 0;
    for (const item of items) {
      const s = item.situacao.trim().toUpperCase();
      if (s === 'OK' || s === 'FEITO') ok += 1;
      else if (s === 'FAZENDO' || s === 'TECPRINTER' || s === 'FALTANDO PARTE') fazendo += 1;
      else if (s === 'AGUARDANDO' || s === '') aguardando += 1;
    }
    return { total: items.length, ok, fazendo, aguardando };
  }, [items]);

  return (
    <div className="space-y-4">
      {/* Compact Summary & Collaborator Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="font-medium text-slate-900 tabular-nums">
            {statusCounts.total} itens na planilha
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="tabular-nums">OK/Feito: <strong className="text-slate-900">{statusCounts.ok}</strong></span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="tabular-nums">Em produção: <strong className="text-slate-900">{statusCounts.fazendo}</strong></span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="tabular-nums">Aguardando: <strong className="text-slate-900">{statusCounts.aguardando}</strong></span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span>
            Conectados agora:{' '}
            <strong className="text-slate-900 font-medium">
              {otherCollaborators.length === 0
                ? 'Somente você'
                : `Você e mais ${otherCollaborators.length} (${otherCollaborators
                    .map((c) => c.displayName.split(' ')[0])
                    .join(', ')})`}
            </strong>
          </span>
        </div>
      </div>

      {/* Sticky Hero Workspace Toolbar */}
      <div className="sticky top-3 z-30 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl px-4 py-3 shadow-md shadow-slate-900/5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 max-w-xs min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar produto, material, peça..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <select
              aria-label="Filtrar por situação"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">Todas situações</option>
              <option value="EMPTY">Sem situação</option>
              {lists.statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por material"
              value={materialFilter}
              onChange={(e) => setMaterialFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">Todos materiais</option>
              {lists.materials.map((mat) => (
                <option key={mat} value={mat}>
                  {mat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por data"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as DateFilterOption)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="ALL">Todas as datas</option>
              <option value="TODAY">Hoje</option>
              <option value="LAST_7">Últimos 7 dias</option>
              <option value="LAST_30">Últimos 30 dias</option>
              <option value="OLDER_10">Mais de 10 dias</option>
              <option value="OLDER_20">Mais de 20 dias</option>
              <option value="CUSTOM">Período específico...</option>
            </select>

            {dateFilter === 'CUSTOM' && (
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  aria-label="Data inicial"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <span className="text-xs text-slate-400">até</span>
                <input
                  type="date"
                  aria-label="Data final"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-0.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                aria-label="Ordenar por"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="py-1 text-xs bg-transparent text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value="rowOrder-asc">Ordenar: Linha (padrão)</option>
                <option value="rowOrder-desc">Linha (decrescente)</option>
                <option value="date-desc">Data: mais recentes</option>
                <option value="date-asc">Data: mais antigas</option>
                <option value="produto-asc">Produto (A–Z)</option>
                <option value="produto-desc">Produto (Z–A)</option>
                <option value="situacao-asc">Situação (A–Z)</option>
                <option value="situacao-desc">Situação (Z–A)</option>
                <option value="material-asc">Material (A–Z)</option>
                <option value="produtoPeca-asc">Produto/peça (A–Z)</option>
                <option value="tamanho-asc">Tamanho (A–Z)</option>
                <option value="quantidade-desc">Quantidade (maior–menor)</option>
                <option value="quantidade-asc">Quantidade (menor–maior)</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFiltersAndSort}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Limpar filtros
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowConditional((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showConditional
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {showConditional ? 'Cores: ON' : 'Cores: OFF'}
            </button>

            {/* Client-side per-user preference: Breakline vs Marquee rolling-text */}
            <div
              className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden shrink-0"
              title="Preferência local do seu usuário para nomes longos: quebra de linha ou texto rolante"
            >
              <span className="px-2 py-1.5 text-[11px] font-medium text-slate-500 bg-slate-50 border-r border-slate-200 whitespace-nowrap">
                Nome longo:
              </span>
              <button
                type="button"
                onClick={() => setTextDisplayMode('wrap')}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border-r border-slate-200 ${
                  textDisplayMode === 'wrap'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                Quebra
              </button>
              <button
                type="button"
                onClick={() => setTextDisplayMode('marquee')}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  textDisplayMode === 'marquee'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                Rolante
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canSwitchPreviewMode && (
              <button
                type="button"
                onClick={() => setViewOnlyPreview(!viewOnlyPreview)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  viewOnlyPreview
                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
                title="Alternar entre edição e modo somente visualização"
              >
                {viewOnlyPreview ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {viewOnlyPreview ? 'Visualizador ativo' : 'Visualizador'}
              </button>
            )}

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar CSV
            </button>

            {canEdit && (
              <>
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white overflow-hidden">
                  <button
                    type="button"
                    onClick={() => void undo()}
                    disabled={!canUndo || reorderMode}
                    title="Desfazer última ação (Ctrl+Z)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 border-r border-slate-200"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    Desfazer
                  </button>
                  <button
                    type="button"
                    onClick={() => void redo()}
                    disabled={!canRedo || reorderMode}
                    title="Refazer ação desfeita (Ctrl+Y)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    Refazer
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => (reorderMode ? cancelReorderMode() : enterReorderMode())}
                  disabled={(!reorderMode && sortedByOrderItems.length < 2) || savingOrder}
                  title="Ativar modo arrastável para reorganizar a ordem das linhas"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                    reorderMode
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <ListOrdered className="w-3.5 h-3.5" />
                  {reorderMode ? 'Editando ordem' : 'Editar ordem'}
                </button>

                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  disabled={reorderMode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar Item
                </button>
              </>
            )}
          </div>
        </div>

        {/* Reorder Mode Bar (inside sticky hero) */}
        {canEdit && reorderMode && (
          <div className="pt-2.5 border-t border-slate-200 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <GripVertical className="w-4 h-4 text-blue-700 shrink-0" />
                <span>
                  <strong>Modo Editar Ordem:</strong> arraste linhas pela tabela (ou use Shift/Ctrl + clique para selecionar várias e mover em lote).
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={cancelReorderMode}
                  disabled={savingOrder}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveOrder()}
                  disabled={savingOrder}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  {savingOrder
                    ? 'Salvando...'
                    : hasOrderChanges
                      ? 'Salvar ordem'
                      : 'Concluir'}
                </button>
              </div>
            </div>

            {reorderSelectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/80 border border-blue-200 rounded-lg px-3 py-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-blue-900 tabular-nums">
                    {reorderSelectedIds.length}{' '}
                    {reorderSelectedIds.length === 1
                      ? 'item selecionado'
                      : 'itens selecionados'}
                  </span>
                  <span className="text-[11px] text-blue-700 hidden sm:inline">
                    (Arraste qualquer item selecionado para mover todos juntos)
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={!canMoveSelectionUp || savingOrder}
                    onClick={() => moveReorderGroupToEdge(reorderSelectedIds, 'top')}
                    title="Mover seleção para o topo"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowUpToLine className="w-3.5 h-3.5" />
                    Topo
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveSelectionUp || savingOrder}
                    onClick={() => moveReorderGroupByOffset(reorderSelectedIds, -1)}
                    title="Subir seleção 1 posição"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    Subir
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveSelectionDown || savingOrder}
                    onClick={() => moveReorderGroupByOffset(reorderSelectedIds, 1)}
                    title="Descer seleção 1 posição"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    Descer
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveSelectionDown || savingOrder}
                    onClick={() => moveReorderGroupToEdge(reorderSelectedIds, 'bottom')}
                    title="Mover seleção para o final"
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-800 bg-white hover:bg-slate-100 border border-slate-300 rounded disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" />
                    Final
                  </button>
                  <button
                    type="button"
                    onClick={() => setReorderSelectedIds([])}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Limpar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Multi-selection Bulk Edit Bar (inside sticky hero) */}
        {canEdit && !reorderMode && selectedIds.length > 0 && (
          <form
            onSubmit={(e) => void handleBulkApply(e)}
            className="pt-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-blue-800 tabular-nums">
                {selectedIds.length} {selectedIds.length === 1 ? 'selecionado' : 'selecionados'}
              </span>
              <span className="text-[11px] text-slate-500 hidden sm:inline">
                (Shift ou Ctrl + clique para selecionar mais)
              </span>

              <select
                aria-label="Coluna para edição em lote"
                value={bulkField}
                onChange={(e) => {
                  setBulkField(e.target.value as BulkField);
                  setBulkValue('');
                }}
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="situacao">Situação (Coluna B)</option>
                <option value="material">Material (Coluna D)</option>
                <option value="produtoPeca">Produto/peça (Coluna E)</option>
                <option value="tamanho">Tamanho (Coluna F)</option>
                <option value="quantidade">Quantidade (Coluna G)</option>
                <option value="produto">Produto (Coluna A)</option>
              </select>

              {bulkField === 'situacao' && (
                <select
                  aria-label="Valor de situação em lote"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 min-w-[160px]"
                >
                  <option value="">— (Limpar situação)</option>
                  {lists.statuses.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              )}

              {bulkField === 'material' && (
                <select
                  aria-label="Valor de material em lote"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 min-w-[160px]"
                >
                  <option value="">— (Limpar material)</option>
                  {lists.materials.map((mat) => (
                    <option key={mat} value={mat}>
                      {mat}
                    </option>
                  ))}
                </select>
              )}

              {bulkField === 'produtoPeca' && (
                <select
                  aria-label="Valor de produto/peça em lote"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 min-w-[160px]"
                >
                  <option value="">— (Limpar produto/peça)</option>
                  {lists.productTypes.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              )}

              {bulkField === 'tamanho' && (
                <select
                  aria-label="Valor de tamanho em lote"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 min-w-[140px]"
                >
                  <option value="">— (Limpar tamanho)</option>
                  {lists.sizes.map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
              )}

              {(bulkField === 'quantidade' || bulkField === 'produto') && (
                <input
                  type="text"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  maxLength={
                    bulkField === 'quantidade' ? LIMITS.QUANTIDADE_MAX : LIMITS.PRODUTO_MAX
                  }
                  placeholder={
                    bulkField === 'quantidade'
                      ? 'Ex.: 10, +50, *2, x2'
                      : 'Novo nome do produto...'
                  }
                  className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 min-w-[180px]"
                />
              )}

              <button
                type="submit"
                disabled={bulkApplying || (bulkField === 'produto' && !bulkValue.trim())}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                {bulkApplying ? 'Aplicando...' : `Aplicar em ${selectedIds.length}`}
              </button>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Limpar seleção
              </button>
            </div>
          </form>
        )}
      </div>

      {historyNotice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white rounded-xl px-4 py-2.5 text-xs"
        >
          <span>{historyNotice.message}</span>
          <div className="flex items-center gap-2 shrink-0">
            {historyNotice.canQuickUndo && canUndo && (
              <button
                type="button"
                onClick={() => void undo()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer whitespace-nowrap"
              >
                <Undo2 className="w-3 h-3" />
                Desfazer agora
              </button>
            )}
            <button
              type="button"
              onClick={dismissHistoryNotice}
              aria-label="Fechar aviso"
              className="p-1 text-slate-300 hover:text-white rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* High-Density Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                {(
                  [
                    { key: 'rowOrder', label: '#', cls: reorderMode ? 'w-32 text-right font-mono' : 'w-16 text-right font-mono', def: 'asc' },
                    { key: 'produto', label: 'A · Produto', cls: 'w-[240px] min-w-[200px] max-w-[280px]', def: 'asc' },
                    { key: 'situacao', label: 'B · Situação', cls: 'w-40', def: 'asc' },
                    { key: 'date', label: 'C · Data/hora', cls: 'w-44', def: 'desc' },
                    { key: 'material', label: 'D · Material', cls: 'min-w-[175px]', def: 'asc' },
                    { key: 'produtoPeca', label: 'E · Produto/peça', cls: 'min-w-[160px]', def: 'asc' },
                    { key: 'tamanho', label: 'F · Tamanho', cls: 'w-28', def: 'asc' },
                    { key: 'quantidade', label: 'G · Quantidade', cls: 'w-32', def: 'desc' },
                  ] as const
                ).map((col) => {
                  const [activeKey, activeDir] = sortBy.split('-') as [SortKey, 'asc' | 'desc'];
                  const isActive = activeKey === col.key;
                  return (
                    <th key={col.key} className={`py-2 px-3 border-r border-slate-200 ${col.cls}`}>
                      <div
                        className={`flex items-center gap-1.5 ${
                          col.key === 'rowOrder' ? 'justify-between' : ''
                        }`}
                      >
                        {col.key === 'rowOrder' && canEdit && (
                          <input
                            type="checkbox"
                            aria-label={
                              reorderMode
                                ? 'Selecionar todos os itens para mover em lote'
                                : 'Selecionar todos os itens visíveis'
                            }
                            checked={
                              reorderMode
                                ? reorderRows.length > 0 &&
                                  reorderSelectedIds.length === reorderRows.length
                                : filteredItems.length > 0 &&
                                  visibleSelectedCount === filteredItems.length
                            }
                            onChange={reorderMode ? handleToggleAllReorder : handleToggleAllVisible}
                            className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer shrink-0"
                          />
                        )}
                        <button
                          type="button"
                          disabled={reorderMode}
                          onClick={() => toggleColumnSort(col.key, col.def)}
                          title={reorderMode ? 'Ordenação bloqueada no modo Editar Ordem' : `Ordenar por ${col.label}`}
                          className={`inline-flex items-center gap-1 hover:text-slate-900 select-none ${
                            reorderMode ? 'cursor-default opacity-80' : 'cursor-pointer'
                          } ${
                            col.key === 'rowOrder' ? 'justify-end' : ''
                          } ${isActive ? 'text-slate-900 font-bold' : ''}`}
                        >
                          <span>{col.label}</span>
                          {isActive &&
                            (activeDir === 'asc' ? (
                              <ArrowUp className="w-3 h-3 text-blue-700 shrink-0" />
                            ) : (
                              <ArrowDown className="w-3 h-3 text-blue-700 shrink-0" />
                            ))}
                        </button>
                      </div>
                    </th>
                  );
                })}
                <th className="py-2.5 px-3 min-w-[140px]">Edição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {itemsLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="h-10 bg-white">
                    <td colSpan={9} className="px-4 py-2">
                      <div className="h-4 bg-slate-100 rounded animate-pulse w-full" />
                    </td>
                  </tr>
                ))
              ) : displayItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 px-6 text-center text-slate-500">
                    <p className="text-sm font-medium text-slate-700">
                      Nenhum item encontrado para os filtros aplicados
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ajuste a busca ou adicione um novo item na planilha.
                    </p>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setAddModalOpen(true)}
                        className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Adicionar primeiro item
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                displayItems.map((item, rowIdx) => {
                  const isRowSelected = !reorderMode && selectedSet.has(item.id);
                  const isReorderSelected = reorderMode && reorderSelectedSet.has(item.id);
                  const previewOrder = reorderMode
                    ? (uniqueOrderSlots[rowIdx] ?? rowIdx + 1)
                    : item.rowOrder;
                  const orderChanged = reorderMode && previewOrder !== item.rowOrder;
                  const isDraggingRow = reorderMode && activeDraggingGroupSet.has(item.id);
                  const dropLineClass =
                    reorderMode &&
                    dropTarget?.itemId === item.id &&
                    !activeDraggingGroupSet.has(item.id)
                      ? dropTarget.position === 'before'
                        ? 'shadow-[inset_0_3px_0_0_#2563eb]'
                        : 'shadow-[inset_0_-3px_0_0_#2563eb]'
                      : '';
                  const rowTint = isRowSelected || isReorderSelected
                    ? 'bg-blue-100/75'
                    : orderChanged
                      ? 'bg-blue-50/50'
                      : showConditional
                        ? getRowTintStyle(item.situacao, item.dataHora)
                        : 'bg-white';
                  const statusStyle = showConditional
                    ? getStatusCellStyle(item.situacao)
                    : { bg: 'bg-white', text: 'text-slate-900', border: 'border-slate-200' };
                  const customStatusStyle = showConditional
                    ? resolveStatusInlineStyle(item.situacao, lists.statusColors)
                    : undefined;
                  const dateStyle = showConditional
                    ? getDateAgeStyle(item.dataHora, item.situacao)
                    : '';
                  const activePeers = otherCollaborators.filter(
                    (p) => p.activeItemId === item.id
                  );

                  const cellSelRing = (field: BulkField) =>
                    isRowSelected && bulkField === field
                      ? 'ring-2 ring-inset ring-blue-600 bg-blue-100/50'
                      : '';

                  // Ensure dropdowns still display legacy values even if removed from config
                  const materialOptions =
                    item.material && !lists.materials.includes(item.material)
                      ? [item.material, ...lists.materials]
                      : lists.materials;

                  const productOptions =
                    item.produtoPeca && !lists.productTypes.includes(item.produtoPeca)
                      ? [item.produtoPeca, ...lists.productTypes]
                      : lists.productTypes;

                  const sizeOptions =
                    item.tamanho && !lists.sizes.includes(item.tamanho)
                      ? [item.tamanho, ...lists.sizes]
                      : lists.sizes;

                  const statusOptions =
                    item.situacao && !lists.statuses.includes(item.situacao)
                      ? [item.situacao, ...lists.statuses]
                      : lists.statuses;

                  const linkedNotes = notesByItemId.get(item.id) ?? [];
                  const isHighlightedRow = highlightedItemId === item.id;

                  return (
                    <tr
                      key={item.id}
                      id={`sheet-row-${item.id}`}
                      draggable={reorderMode && !savingOrder}
                      onClick={(e) => {
                        if (!reorderMode || savingOrder) return;
                        const targetEl = e.target as HTMLElement;
                        if (targetEl.closest('button') || targetEl.tagName === 'INPUT') return;
                        handleReorderMultiSelect(
                          item.id,
                          e.shiftKey,
                          e.ctrlKey || e.metaKey,
                          false
                        );
                      }}
                      onDragStart={(e) => {
                        if (!reorderMode || savingOrder) return;
                        setDraggingItemId(item.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', item.id);
                      }}
                      onDragOver={(e) => {
                        if (!reorderMode || !draggingItemId || activeDraggingGroupSet.has(item.id)) {
                          return;
                        }
                        e.preventDefault();
                        e.dataTransfer.dropEffect = 'move';
                        const rect = e.currentTarget.getBoundingClientRect();
                        const position =
                          e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
                        setDropTarget((prev) =>
                          prev?.itemId === item.id && prev.position === position
                            ? prev
                            : { itemId: item.id, position }
                        );
                      }}
                      onDrop={(e) => {
                        if (!reorderMode) return;
                        e.preventDefault();
                        const sourceId = draggingItemId || e.dataTransfer.getData('text/plain');
                        if (!sourceId || activeDraggingGroupSet.has(item.id)) {
                          setDropTarget(null);
                          setDraggingItemId(null);
                          return;
                        }
                        const position =
                          dropTarget?.itemId === item.id ? dropTarget.position : 'before';
                        reorderDraftByDrop(sourceId, item.id, position);
                        setDropTarget(null);
                        setDraggingItemId(null);
                      }}
                      onDragEnd={() => {
                        setDraggingItemId(null);
                        setDropTarget(null);
                      }}
                      className={`${rowTint} ${
                        reorderMode
                          ? 'cursor-grab active:cursor-grabbing select-none hover:bg-blue-50/70'
                          : 'hover:bg-slate-100/70'
                      } transition-colors ${isDraggingRow ? 'opacity-45' : ''} ${dropLineClass} ${
                        isReorderSelected
                          ? 'ring-1 ring-inset ring-blue-500'
                          : isHighlightedRow
                            ? 'ring-2 ring-inset ring-amber-400 bg-amber-100/70'
                            : activePeers.length > 0
                              ? 'ring-1 ring-inset ring-blue-500'
                              : ''
                      }`}
                    >
                      {/* Row number + Multi-select checkbox OR Reorder handle */}
                      <td
                        onClick={(e) => {
                          if (!isRowEditEnabled) return;
                          if ((e.target as HTMLElement).tagName === 'INPUT') return;
                          handleMultiSelect(
                            item.id,
                            null,
                            e.shiftKey,
                            e.ctrlKey || e.metaKey,
                            true
                          );
                        }}
                        className={`py-1.5 px-2.5 text-right font-mono tabular-nums border-r border-slate-200 select-none ${
                          reorderMode
                            ? 'cursor-grab active:cursor-grabbing'
                            : isRowEditEnabled
                              ? 'cursor-pointer'
                              : ''
                        } ${isRowSelected || isReorderSelected || orderChanged ? 'text-blue-800 font-semibold' : 'text-slate-500'}`}
                        title={
                          reorderMode
                            ? 'Arraste esta linha (ou use Shift/Ctrl + clique para selecionar várias)'
                            : isRowEditEnabled
                              ? 'Clique para selecionar (Shift ou Ctrl para seleção múltipla)'
                              : undefined
                        }
                      >
                        {reorderMode ? (
                          <div className="flex items-center justify-between gap-1">
                            <span className="inline-flex items-center gap-1 text-slate-400">
                              <input
                                type="checkbox"
                                aria-label={`Selecionar linha ${item.rowOrder} para mover em lote`}
                                checked={isReorderSelected}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const native = e.nativeEvent as MouseEvent;
                                  if (native.shiftKey) {
                                    handleReorderMultiSelect(item.id, true, native.ctrlKey || native.metaKey);
                                  } else if (native.ctrlKey || native.metaKey) {
                                    handleReorderMultiSelect(item.id, false, true);
                                  } else {
                                    handleReorderMultiSelect(item.id, false, false, true);
                                  }
                                }}
                                onChange={() => {}}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer shrink-0"
                              />
                              <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              <button
                                type="button"
                                disabled={
                                  savingOrder ||
                                  (isReorderSelected && reorderSelectedIds.length > 1
                                    ? !canMoveSelectionUp
                                    : rowIdx === 0)
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isReorderSelected && reorderSelectedIds.length > 1) {
                                    moveReorderGroupByOffset(reorderSelectedIds, -1);
                                  } else {
                                    moveReorderGroupByOffset([item.id], -1);
                                  }
                                }}
                                title={
                                  isReorderSelected && reorderSelectedIds.length > 1
                                    ? `Subir ${reorderSelectedIds.length} itens selecionados`
                                    : 'Mover linha para cima'
                                }
                                aria-label={`Mover ${item.produto} para cima`}
                                className="p-0.5 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  savingOrder ||
                                  (isReorderSelected && reorderSelectedIds.length > 1
                                    ? !canMoveSelectionDown
                                    : rowIdx === displayItems.length - 1)
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (isReorderSelected && reorderSelectedIds.length > 1) {
                                    moveReorderGroupByOffset(reorderSelectedIds, 1);
                                  } else {
                                    moveReorderGroupByOffset([item.id], 1);
                                  }
                                }}
                                title={
                                  isReorderSelected && reorderSelectedIds.length > 1
                                    ? `Descer ${reorderSelectedIds.length} itens selecionados`
                                    : 'Mover linha para baixo'
                                }
                                aria-label={`Mover ${item.produto} para baixo`}
                                className="p-0.5 rounded hover:bg-slate-200 text-slate-600 disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </span>
                            <span className="whitespace-nowrap">
                              {previewOrder}
                              {orderChanged && (
                                <span className="ml-1 text-[10px] font-normal text-slate-400">
                                  ({item.rowOrder})
                                </span>
                              )}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-1.5">
                            {isRowEditEnabled ? (
                              <input
                                type="checkbox"
                                aria-label={`Selecionar linha ${item.rowOrder}`}
                                checked={isRowSelected}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (e.shiftKey || e.ctrlKey || e.metaKey) {
                                    handleMultiSelect(
                                      item.id,
                                      null,
                                      e.shiftKey,
                                      e.ctrlKey || e.metaKey
                                    );
                                  }
                                }}
                                onChange={(e) => {
                                  if ((e.nativeEvent as MouseEvent).shiftKey) return;
                                  handleMultiSelect(item.id, null, false, false, true);
                                }}
                                className="w-3.5 h-3.5 rounded border-slate-300 text-blue-700 focus:ring-blue-600 cursor-pointer shrink-0"
                              />
                            ) : (
                              <span />
                            )}
                            <span>{item.rowOrder}</span>
                          </div>
                        )}
                      </td>

                      {/* A · Produto + Yellow Pin indicator when item has annotations */}
                      <td
                        onMouseDownCapture={(e) =>
                          isRowEditEnabled && handleCellMouseDownCapture(e, item.id, 'produto')
                        }
                        onClickCapture={(e) => isRowEditEnabled && handleCellClickCapture(e)}
                        className={`py-1 px-1.5 border-r border-slate-200 max-w-[280px] ${cellSelRing('produto')}`}
                      >
                        <div className="flex items-center gap-1">
                          <div className="flex-1 min-w-0">
                            <EditableTextCell
                              value={item.produto}
                              canEdit={isRowEditEnabled}
                              maxLength={LIMITS.PRODUTO_MAX}
                              displayMode={textDisplayMode}
                              onFocusRow={() => handleFocusRow(item.id, 'produto')}
                              onSave={(next) => void updateSheetItemField(item.id, 'produto', next)}
                            />
                          </div>
                          {linkedNotes.length > 0 && !reorderMode && (
                            <button
                              type="button"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenNote?.(linkedNotes[0].id);
                              }}
                              title={
                                linkedNotes.length === 1
                                  ? `Este item tem 1 anotação ("${linkedNotes[0].title || 'Sem título'}") — clique para abrir em Blocos de Notas`
                                  : `Este item tem ${linkedNotes.length} anotações — clique para abrir em Blocos de Notas`
                              }
                              aria-label={`Abrir anotação de ${item.produto} em Blocos de Notas`}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-800 transition-colors cursor-pointer shrink-0"
                            >
                              <Pin className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                              {linkedNotes.length > 1 && (
                                <span className="text-[10px] font-bold tabular-nums">
                                  {linkedNotes.length}
                                </span>
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      {/* B · Situação */}
                      <td
                        onMouseDownCapture={(e) =>
                          isRowEditEnabled && handleCellMouseDownCapture(e, item.id, 'situacao')
                        }
                        onClickCapture={(e) => isRowEditEnabled && handleCellClickCapture(e)}
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellSelRing('situacao')}`}
                      >
                        {isRowEditEnabled ? (
                          <select
                            aria-label={`Situação de ${item.produto}`}
                            value={item.situacao}
                            onFocus={() => handleFocusRow(item.id, 'situacao')}
                            onChange={(e) =>
                              void updateSheetItemField(item.id, 'situacao', e.target.value)
                            }
                            style={customStatusStyle}
                            className={`w-full px-2 py-1 text-xs font-semibold rounded border focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer ${
                              customStatusStyle
                                ? ''
                                : `${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`
                            }`}
                          >
                            <option value="" className="bg-white text-slate-900">
                              —
                            </option>
                            {statusOptions.map((st) => (
                              <option key={st} value={st} className="bg-white text-slate-900">
                                {st}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            style={customStatusStyle}
                            className={`inline-block w-full px-2 py-1 text-xs font-semibold rounded border ${
                              customStatusStyle
                                ? ''
                                : `${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`
                            }`}
                          >
                            {item.situacao || '—'}
                          </span>
                        )}
                      </td>

                      {/* C · Data/hora (somente leitura) */}
                      <td className={`py-1 px-2 border-r border-slate-200 ${dateStyle}`}>
                        <span
                          className="px-1 py-1 block text-xs font-mono tabular-nums truncate"
                          title="Data e hora registradas na inclusão do item (não editável)"
                        >
                          {item.dataHora || '—'}
                        </span>
                      </td>

                      {/* D · Material */}
                      <td
                        onMouseDownCapture={(e) =>
                          isRowEditEnabled && handleCellMouseDownCapture(e, item.id, 'material')
                        }
                        onClickCapture={(e) => isRowEditEnabled && handleCellClickCapture(e)}
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellSelRing('material')}`}
                      >
                        {isRowEditEnabled ? (
                          <select
                            aria-label={`Material de ${item.produto}`}
                            value={item.material}
                            onFocus={() => handleFocusRow(item.id, 'material')}
                            onChange={(e) => handleSelectOption(item, 'material', e.target.value)}
                            className="w-full px-2 py-1 text-xs bg-transparent hover:bg-white/80 border border-transparent hover:border-slate-300 rounded focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer text-slate-900"
                          >
                            <option value="">—</option>
                            {materialOptions.map((mat) => (
                              <option key={mat} value={mat}>
                                {mat}
                              </option>
                            ))}
                            <option value="__add_new_material__">
                              + Adicionar material à lista...
                            </option>
                          </select>
                        ) : (
                          <span className="px-2 py-1 block text-xs text-slate-800 truncate">
                            {item.material || '—'}
                          </span>
                        )}
                      </td>

                      {/* E · Produto/peça */}
                      <td
                        onMouseDownCapture={(e) =>
                          isRowEditEnabled && handleCellMouseDownCapture(e, item.id, 'produtoPeca')
                        }
                        onClickCapture={(e) => isRowEditEnabled && handleCellClickCapture(e)}
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellSelRing('produtoPeca')}`}
                      >
                        {isRowEditEnabled ? (
                          <select
                            aria-label={`Produto/peça de ${item.produto}`}
                            value={item.produtoPeca}
                            onFocus={() => handleFocusRow(item.id, 'produtoPeca')}
                            onChange={(e) =>
                              handleSelectOption(item, 'produtoPeca', e.target.value)
                            }
                            className="w-full px-2 py-1 text-xs bg-transparent hover:bg-white/80 border border-transparent hover:border-slate-300 rounded focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer text-slate-900"
                          >
                            <option value="">—</option>
                            {productOptions.map((pt) => (
                              <option key={pt} value={pt}>
                                {pt}
                              </option>
                            ))}
                            <option value="__add_new_product__">
                              + Adicionar produto/peça à lista...
                            </option>
                          </select>
                        ) : (
                          <span className="px-2 py-1 block text-xs text-slate-800 truncate">
                            {item.produtoPeca || '—'}
                          </span>
                        )}
                      </td>

                      {/* F · Tamanho */}
                      <td
                        onMouseDownCapture={(e) =>
                          isRowEditEnabled && handleCellMouseDownCapture(e, item.id, 'tamanho')
                        }
                        onClickCapture={(e) => isRowEditEnabled && handleCellClickCapture(e)}
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellSelRing('tamanho')}`}
                      >
                        {isRowEditEnabled ? (
                          <select
                            aria-label={`Tamanho de ${item.produto}`}
                            value={item.tamanho}
                            onFocus={() => handleFocusRow(item.id, 'tamanho')}
                            onChange={(e) =>
                              handleSelectOption(item, 'tamanho', e.target.value)
                            }
                            className="w-full px-2 py-1 text-xs bg-transparent hover:bg-white/80 border border-transparent hover:border-slate-300 rounded focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer text-slate-900"
                          >
                            <option value="">—</option>
                            {sizeOptions.map((sz) => (
                              <option key={sz} value={sz}>
                                {sz}
                              </option>
                            ))}
                            <option value="__add_new_size__">
                              + Adicionar tamanho à lista...
                            </option>
                          </select>
                        ) : (
                          <span className="px-2 py-1 block text-xs text-slate-800 truncate">
                            {item.tamanho || '—'}
                          </span>
                        )}
                      </td>

                      {/* G · Quantidade + Math expressions + Decrement / Increment buttons */}
                      <td
                        onMouseDownCapture={(e) =>
                          isRowEditEnabled && handleCellMouseDownCapture(e, item.id, 'quantidade')
                        }
                        onClickCapture={(e) => isRowEditEnabled && handleCellClickCapture(e)}
                        className={`py-1 px-1.5 border-r border-slate-200 ${cellSelRing('quantidade')}`}
                      >
                        {(() => {
                          const qtyTrimmed = item.quantidade.trim();
                          const canStepQty =
                            isRowEditEnabled &&
                            (qtyTrimmed === '' || /^\d+(\s*\/\s*\d+)?$/.test(qtyTrimmed));
                          const canDecrementQty =
                            canStepQty &&
                            qtyTrimmed !== '' &&
                            decrementQuantityValue(qtyTrimmed) !== qtyTrimmed;

                          return (
                            <div className="flex items-center gap-1">
                              <div className="flex-1 min-w-0">
                                <EditableTextCell
                                  value={item.quantidade}
                                  canEdit={isRowEditEnabled}
                                  maxLength={LIMITS.QUANTIDADE_MAX}
                                  mono
                                  editHint="Suporta contas (+, -, *, x). Ex.: +50, 10*2, 10x2 e Enter"
                                  transformOnCommit={evaluateQuantityExpression}
                                  onFocusRow={() => handleFocusRow(item.id, 'quantidade')}
                                  onSave={(next) =>
                                    void updateSheetItemField(item.id, 'quantidade', next)
                                  }
                                />
                              </div>
                              {canStepQty && (
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    disabled={!canDecrementQty}
                                    onClick={() =>
                                      void updateSheetItemField(
                                        item.id,
                                        'quantidade',
                                        decrementQuantityValue(item.quantidade)
                                      )
                                    }
                                    title="Subtrair -1 na quantidade"
                                    className="px-1.5 py-0.5 text-[11px] font-mono font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-35 disabled:cursor-not-allowed border border-slate-300 rounded transition-colors cursor-pointer shrink-0"
                                  >
                                    -
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void updateSheetItemField(
                                        item.id,
                                        'quantidade',
                                        incrementQuantityValue(item.quantidade)
                                      )
                                    }
                                    title="Somar +1 na quantidade"
                                    className="px-1.5 py-0.5 text-[11px] font-mono font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors cursor-pointer shrink-0"
                                  >
                                    +
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Última edição, anotação & delete */}
                      <td className="py-1 px-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] text-slate-500 truncate block max-w-[96px]">
                              {activePeers.length > 0
                                ? `Editando: ${activePeers[0].displayName.split(' ')[0]}`
                                : item.updatedByName?.split(' ')[0] || '—'}
                            </span>
                          </div>

                          {isRowEditEnabled && (
                            <div className="flex items-center gap-1 shrink-0">
                              {onCreateItemNote && (
                                <button
                                  type="button"
                                  disabled={creatingNoteId === item.id}
                                  onClick={() => {
                                    setCreatingNoteId(item.id);
                                    void Promise.resolve(onCreateItemNote(item)).finally(() =>
                                      setCreatingNoteId((cur) => (cur === item.id ? null : cur))
                                    );
                                  }}
                                  className="p-1 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded transition-colors cursor-pointer disabled:opacity-50"
                                  title={`Criar anotação para "${item.produto}" em Blocos de Notas`}
                                  aria-label={`Criar anotação para ${item.produto}`}
                                >
                                  <StickyNote className="w-3.5 h-3.5" />
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={duplicatingId === item.id}
                                onClick={() => void handleDuplicateItem(item.id)}
                                className="p-1 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors cursor-pointer disabled:opacity-50"
                                title={`Duplicar item "${item.produto}"`}
                                aria-label={`Duplicar ${item.produto}`}
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>

                              {confirmDeleteId === item.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void deleteSheetItem(item.id);
                                      setConfirmDeleteId(null);
                                    }}
                                    className="p-1 text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                                    title="Confirmar exclusão"
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="p-1 text-slate-600 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                                    title="Cancelar"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                                  title="Remover linha"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddItemModal open={addModalOpen} onClose={() => setAddModalOpen(false)} />
      <InlineQuickOptionModal
        type={quickOptionModal.type}
        itemId={quickOptionModal.itemId}
        onClose={() => setQuickOptionModal({ type: null, itemId: null })}
      />
    </div>
  );
}
