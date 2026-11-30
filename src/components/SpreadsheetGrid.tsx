import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  EyeOff,
  Plus,
  Redo2,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import {
  decrementQuantityValue,
  getDateAgeStyle,
  getRowTintStyle,
  getStatusCellStyle,
  incrementQuantityValue,
  resolveStatusInlineStyle,
} from '../data/seedData';
import { LIMITS, type SheetItem } from '../types/sheet';
import { AddItemModal } from './AddItemModal';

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
  onFocusRow: () => void;
  onSave: (next: string) => void;
}

function EditableTextCell({
  value,
  canEdit,
  maxLength,
  placeholder = '—',
  mono = false,
  onFocusRow,
  onSave,
}: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const startEdit = () => {
    if (!canEdit) return;
    setDraft(value);
    setEditing(true);
    onFocusRow();
  };

  const commit = () => {
    setEditing(false);
    if (draft !== value) {
      onSave(draft);
    }
  };

  if (editing && canEdit) {
    return (
      <input
        type="text"
        autoFocus
        maxLength={maxLength}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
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

  return (
    <button
      type="button"
      onClick={startEdit}
      disabled={!canEdit}
      title={canEdit ? 'Clique para editar' : undefined}
      className={`w-full text-left px-2 py-1 rounded text-xs truncate block ${
        mono ? 'font-mono tabular-nums' : ''
      } ${
        canEdit
          ? 'hover:bg-slate-900/5 cursor-text focus-visible:outline-2 focus-visible:outline-blue-600'
          : 'cursor-default'
      } ${value ? 'text-slate-900' : 'text-slate-400'}`}
    >
      {value || placeholder}
    </button>
  );
}

export function SpreadsheetGrid() {
  const {
    user,
    items,
    itemsLoading,
    lists,
    presence,
    canEdit,
    effectiveRole,
    viewOnlyPreview,
    setViewOnlyPreview,
    updateSheetItemField,
    deleteSheetItem,
    setActiveItemPresence,
    canUndo,
    canRedo,
    undo,
    redo,
    historyNotice,
    dismissHistoryNotice,
  } = useSheet();

  useEffect(() => {
    if (!canEdit) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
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
  }, [canEdit, canUndo, canRedo, undo, redo]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [materialFilter, setMaterialFilter] = useState<string>('ALL');
  const [showConditional, setShowConditional] = useState(true);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [quickOptionModal, setQuickOptionModal] = useState<{
    type: 'material' | 'productType' | 'size' | null;
    itemId: string | null;
  }>({ type: null, itemId: null });

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === 'EMPTY' && item.situacao.trim() !== '') return false;
      if (statusFilter !== 'ALL' && statusFilter !== 'EMPTY' && item.situacao !== statusFilter) {
        return false;
      }
      if (materialFilter !== 'ALL' && item.material !== materialFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.produto.toLowerCase().includes(q) ||
        item.material.toLowerCase().includes(q) ||
        item.produtoPeca.toLowerCase().includes(q) ||
        item.situacao.toLowerCase().includes(q) ||
        item.tamanho.toLowerCase().includes(q) ||
        item.quantidade.toLowerCase().includes(q)
      );
    });
  }, [items, search, statusFilter, materialFilter]);

  const otherCollaborators = useMemo(
    () => presence.filter((p) => p.uid !== user?.uid),
    [presence, user?.uid]
  );

  const exportCsv = () => {
    const headers = ['Linha', 'Produto', 'Situação', 'Data/hora', 'Material', 'Produto/peça', 'Tamanho', 'Quantidade'];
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
      else if (s === 'FAZENDO' || s === 'TECPRINTER') fazendo += 1;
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

      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar produto, material, peça..."
              className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filtrar por situação"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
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
            className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">Todos materiais</option>
            {lists.materials.map((mat) => (
              <option key={mat} value={mat}>
                {mat}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowConditional((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              showConditional
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {showConditional ? 'Cores da planilha: ON' : 'Cores da planilha: OFF'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canSwitchPreviewMode && (
            <button
              type="button"
              onClick={() => setViewOnlyPreview(!viewOnlyPreview)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewOnlyPreview
                  ? 'bg-amber-50 text-amber-900 border-amber-300'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="Alternar entre edição e modo somente visualização"
            >
              {viewOnlyPreview ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {viewOnlyPreview ? 'Modo Visualizador ativo' : 'Modo Visualizador'}
            </button>
          )}

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                  disabled={!canUndo}
                  title="Desfazer última ação (Ctrl+Z)"
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 border-r border-slate-200"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Desfazer
                </button>
                <button
                  type="button"
                  onClick={() => void redo()}
                  disabled={!canRedo}
                  title="Refazer ação desfeita (Ctrl+Y)"
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                  Refazer
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <Plus className="w-4 h-4" />
                Adicionar Item
              </button>
            </>
          )}
        </div>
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
                <th className="py-2.5 px-3 w-12 text-right font-mono border-r border-slate-200">#</th>
                <th className="py-2.5 px-3 min-w-[220px] border-r border-slate-200">A · Produto</th>
                <th className="py-2.5 px-3 w-40 border-r border-slate-200">B · Situação</th>
                <th className="py-2.5 px-3 w-44 border-r border-slate-200">C · Data/hora</th>
                <th className="py-2.5 px-3 min-w-[180px] border-r border-slate-200">D · Material</th>
                <th className="py-2.5 px-3 min-w-[165px] border-r border-slate-200">E · Produto/peça</th>
                <th className="py-2.5 px-3 w-28 border-r border-slate-200">F · Tamanho</th>
                <th className="py-2.5 px-3 w-32 border-r border-slate-200">G · Quantidade</th>
                <th className="py-2.5 px-3 min-w-[130px]">Edição</th>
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
              ) : filteredItems.length === 0 ? (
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
                filteredItems.map((item) => {
                  const rowTint = showConditional
                    ? getRowTintStyle(item.situacao, item.dataHora)
                    : 'bg-white';
                  const statusStyle = showConditional
                    ? getStatusCellStyle(item.situacao)
                    : { bg: 'bg-white', text: 'text-slate-900', border: 'border-slate-200' };
                  const customStatusStyle = showConditional
                    ? resolveStatusInlineStyle(item.situacao, lists.statusColors)
                    : undefined;
                  const dateStyle = showConditional ? getDateAgeStyle(item.dataHora) : '';
                  const activePeers = otherCollaborators.filter(
                    (p) => p.activeItemId === item.id
                  );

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

                  return (
                    <tr
                      key={item.id}
                      className={`${rowTint} hover:bg-slate-100/70 transition-colors ${
                        activePeers.length > 0 ? 'ring-1 ring-inset ring-blue-500' : ''
                      }`}
                    >
                      {/* Row number */}
                      <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-500 border-r border-slate-200 select-none">
                        {item.rowOrder}
                      </td>

                      {/* A · Produto */}
                      <td className="py-1 px-1.5 border-r border-slate-200">
                        <EditableTextCell
                          value={item.produto}
                          canEdit={canEdit}
                          maxLength={LIMITS.PRODUTO_MAX}
                          onFocusRow={() => setActiveItemPresence(item.id)}
                          onSave={(next) => void updateSheetItemField(item.id, 'produto', next)}
                        />
                      </td>

                      {/* B · Situação */}
                      <td className="py-1 px-1.5 border-r border-slate-200">
                        {canEdit ? (
                          <select
                            aria-label={`Situação de ${item.produto}`}
                            value={item.situacao}
                            onFocus={() => setActiveItemPresence(item.id)}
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
                      <td className="py-1 px-1.5 border-r border-slate-200">
                        {canEdit ? (
                          <select
                            aria-label={`Material de ${item.produto}`}
                            value={item.material}
                            onFocus={() => setActiveItemPresence(item.id)}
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
                      <td className="py-1 px-1.5 border-r border-slate-200">
                        {canEdit ? (
                          <select
                            aria-label={`Produto/peça de ${item.produto}`}
                            value={item.produtoPeca}
                            onFocus={() => setActiveItemPresence(item.id)}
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
                      <td className="py-1 px-1.5 border-r border-slate-200">
                        {canEdit ? (
                          <select
                            aria-label={`Tamanho de ${item.produto}`}
                            value={item.tamanho}
                            onFocus={() => setActiveItemPresence(item.id)}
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

                      {/* G · Quantidade + Decrement / Increment buttons */}
                      <td className="py-1 px-1.5 border-r border-slate-200">
                        {(() => {
                          const qtyTrimmed = item.quantidade.trim();
                          const canStepQty =
                            canEdit &&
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
                                  canEdit={canEdit}
                                  maxLength={LIMITS.QUANTIDADE_MAX}
                                  mono
                                  onFocusRow={() => setActiveItemPresence(item.id)}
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

                      {/* Última edição & delete */}
                      <td className="py-1 px-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="text-[11px] text-slate-500 truncate block max-w-[96px]">
                              {activePeers.length > 0
                                ? `Editando: ${activePeers[0].displayName.split(' ')[0]}`
                                : item.updatedByName?.split(' ')[0] || '—'}
                            </span>
                          </div>

                          {canEdit && (
                            <div className="shrink-0">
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
