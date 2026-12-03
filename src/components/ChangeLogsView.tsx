import { useMemo, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Download, History, Search } from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import { parsePtBrDateTime } from '../data/seedData';
import type { ChangeLogCategory, ChangeLogEntry } from '../types/sheet';

type LogDateFilter = 'ALL' | 'TODAY' | 'LAST_7' | 'LAST_30';
type LogCategoryFilter = 'ALL' | ChangeLogCategory | 'HISTORY';

const CATEGORY_META: Record<ChangeLogCategory, { label: string; badge: string }> = {
  item: {
    label: 'Planilha',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  batch: {
    label: 'Lote',
    badge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  note: {
    label: 'Bloco de Notas',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  list: {
    label: 'Listas',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  undo: {
    label: 'Desfazer',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  redo: {
    label: 'Refazer',
    badge: 'bg-slate-100 text-slate-800 border-slate-300',
  },
  admin: {
    label: 'Admin',
    badge: 'bg-purple-50 text-purple-800 border-purple-200',
  },
};

function resolveLogTimestampMs(entry: ChangeLogEntry): number | null {
  if (
    entry.createdAt &&
    typeof entry.createdAt === 'object' &&
    'seconds' in entry.createdAt &&
    typeof (entry.createdAt as { seconds: unknown }).seconds === 'number'
  ) {
    return (entry.createdAt as { seconds: number }).seconds * 1000;
  }
  const parsed = parsePtBrDateTime(entry.dateTimeLabel);
  return parsed ? parsed.getTime() : null;
}

function formatLogDateTime(entry: ChangeLogEntry): string {
  if (entry.dateTimeLabel) return entry.dateTimeLabel;
  const ms = resolveLogTimestampMs(entry);
  if (ms === null) return '—';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

interface ChangeLogsViewProps {
  onGoToSheetItem?: (itemId: string) => void;
  onOpenNote?: (noteId: string) => void;
}

export function ChangeLogsView({ onGoToSheetItem, onOpenNote }: ChangeLogsViewProps) {
  const { changeLogs, changeLogsLoading, items, notes } = useSheet();

  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<LogCategoryFilter>('ALL');
  const [dateFilter, setDateFilter] = useState<LogDateFilter>('ALL');
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});

  const toggleBatchExpanded = (logId: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [logId]: !prev[logId] }));
  };

  const existingItemIds = useMemo(() => new Set(items.map((i) => i.id)), [items]);
  const existingNoteIds = useMemo(() => new Set(notes.map((n) => n.id)), [notes]);

  const userOptions = useMemo(() => {
    const names = new Set<string>();
    for (const log of changeLogs) {
      if (log.userName.trim()) names.add(log.userName.trim());
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' }));
  }, [changeLogs]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const endOfToday = startOfToday + 86400000 - 1;

    return changeLogs.filter((entry) => {
      if (userFilter !== 'ALL' && entry.userName.trim() !== userFilter) {
        return false;
      }

      if (categoryFilter === 'HISTORY') {
        if (entry.category !== 'undo' && entry.category !== 'redo') return false;
      } else if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) {
        return false;
      }

      if (dateFilter !== 'ALL') {
        const ms = resolveLogTimestampMs(entry);
        if (ms === null) return false;
        const d = new Date(ms);
        const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        if (dateFilter === 'TODAY' && dayStart !== startOfToday) return false;
        if (
          dateFilter === 'LAST_7' &&
          (dayStart < startOfToday - 6 * 86400000 || ms > endOfToday)
        ) {
          return false;
        }
        if (
          dateFilter === 'LAST_30' &&
          (dayStart < startOfToday - 29 * 86400000 || ms > endOfToday)
        ) {
          return false;
        }
      }

      if (!q) return true;
      return (
        entry.userName.toLowerCase().includes(q) ||
        entry.dateTimeLabel.toLowerCase().includes(q) ||
        entry.targetLabel.toLowerCase().includes(q) ||
        entry.field.toLowerCase().includes(q) ||
        entry.beforeValue.toLowerCase().includes(q) ||
        entry.afterValue.toLowerCase().includes(q) ||
        entry.description.toLowerCase().includes(q)
      );
    });
  }, [changeLogs, search, userFilter, categoryFilter, dateFilter]);

  const hasFilters =
    search.trim() !== '' ||
    userFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    dateFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setUserFilter('ALL');
    setCategoryFilter('ALL');
    setDateFilter('ALL');
  };

  const exportCsv = () => {
    const headers = [
      'Data e hora',
      'Usuário',
      'Tipo',
      'Item/Alvo',
      'Campo',
      'Valor anterior',
      'Novo valor',
      'Alteração',
    ];
    const escapeCsv = (val: string) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredLogs.map((log) => {
      const batchSummary =
        log.batchDetails && log.batchDetails.length > 0
          ? ` [${log.batchDetails
              .map(
                (d) =>
                  `${d.itemLabel}: ${d.beforeValue || '—'} -> ${d.afterValue || '—'}`
              )
              .join('; ')}]`
          : '';
      return [
        formatLogDateTime(log),
        log.userName,
        CATEGORY_META[log.category]?.label || log.category,
        log.targetLabel,
        log.field,
        log.beforeValue,
        log.afterValue,
        `${log.description}${batchSummary}`,
      ]
        .map(escapeCsv)
        .join(',');
    });
    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Log_de_Alteracoes.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header & Summary */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Log de Alterações</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Histórico em tempo real de quem alterou, data/hora e o que foi modificado na planilha, listas e anotações.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {filteredLogs.length}{' '}
            {filteredLogs.length === 1 ? 'registro' : 'registros'}
            {changeLogs.length !== filteredLogs.length ? ` de ${changeLogs.length}` : ''}
          </span>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar usuário, item ou alteração..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <select
          aria-label="Filtrar por usuário"
          value={userFilter}
          onChange={(e) => setUserFilter(e.target.value)}
          className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="ALL">Todos os usuários</option>
          {userOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por tipo de alteração"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as LogCategoryFilter)}
          className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="ALL">Todos os tipos</option>
          <option value="item">Planilha</option>
          <option value="batch">Edição em lote</option>
          <option value="note">Blocos de Notas</option>
          <option value="list">Listas</option>
          <option value="HISTORY">Desfazer / Refazer</option>
          <option value="admin">Admin</option>
        </select>

        <select
          aria-label="Filtrar por período"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value as LogDateFilter)}
          className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="ALL">Todas as datas</option>
          <option value="TODAY">Hoje</option>
          <option value="LAST_7">Últimos 7 dias</option>
          <option value="LAST_30">Últimos 30 dias</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* Change Log Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4 w-44 border-r border-slate-200">Data e hora</th>
                <th className="py-2.5 px-4 w-44 border-r border-slate-200">Usuário</th>
                <th className="py-2.5 px-4 w-36 border-r border-slate-200">Área</th>
                <th className="py-2.5 px-4">Alteração</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {changeLogsLoading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="h-10 bg-white">
                    <td colSpan={4} className="px-4 py-2">
                      <div className="h-4 bg-slate-100 rounded animate-pulse w-full" />
                    </td>
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-14 px-6 text-center text-slate-500">
                    <History className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">
                      {hasFilters
                        ? 'Nenhuma alteração encontrada para os filtros aplicados'
                        : 'Nenhuma alteração registrada ainda'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {hasFilters
                        ? 'Tente limpar ou ajustar os filtros acima.'
                        : 'Todas as edições, adições e exclusões feitas pelos usuários aparecerão aqui automaticamente.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((entry) => {
                  const meta = CATEGORY_META[entry.category] ?? CATEGORY_META.item;
                  const canJumpToItem =
                    (entry.category === 'item' ||
                      entry.category === 'undo' ||
                      entry.category === 'redo') &&
                    Boolean(entry.targetId) &&
                    existingItemIds.has(entry.targetId) &&
                    Boolean(onGoToSheetItem);
                  const canJumpToNote =
                    entry.category === 'note' &&
                    Boolean(entry.targetId) &&
                    existingNoteIds.has(entry.targetId) &&
                    Boolean(onOpenNote);

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 border-r border-slate-200 whitespace-nowrap align-top">
                        {formatLogDateTime(entry)}
                      </td>

                      <td className="py-2.5 px-4 font-medium text-slate-900 border-r border-slate-200 align-top">
                        <span className="block truncate max-w-[160px]" title={entry.userName}>
                          {entry.userName || 'Colaborador'}
                        </span>
                      </td>

                      <td className="py-2.5 px-4 border-r border-slate-200 align-top whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded border ${meta.badge}`}
                        >
                          {meta.label}
                        </span>
                      </td>

                      <td className="py-2.5 px-4 text-slate-800 align-top">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1 min-w-0 flex-1">
                            <p className="text-xs text-slate-900 leading-snug break-words">
                              {entry.description}
                            </p>
                            {(entry.beforeValue || entry.afterValue) && (
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                                {entry.field && (
                                  <span className="font-medium text-slate-600">
                                    {entry.field}:
                                  </span>
                                )}
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono break-all">
                                  {entry.beforeValue || '—'}
                                </span>
                                <span aria-hidden="true">→</span>
                                <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 font-mono break-all">
                                  {entry.afterValue || '—'}
                                </span>
                              </div>
                            )}

                            {entry.batchDetails && entry.batchDetails.length > 0 && (
                              <div className="pt-1">
                                <button
                                  type="button"
                                  onClick={() => toggleBatchExpanded(entry.id)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded transition-colors cursor-pointer"
                                >
                                  {expandedLogIds[entry.id] ? (
                                    <>
                                      <ChevronUp className="w-3 h-3" />
                                      Ocultar alterações ({entry.batchDetails.length})
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="w-3 h-3" />
                                      Ver mais ({entry.batchDetails.length})
                                    </>
                                  )}
                                </button>

                                {expandedLogIds[entry.id] && (
                                  <div className="mt-2 border border-slate-200 rounded-lg bg-slate-50/80 divide-y divide-slate-200 max-h-60 overflow-y-auto">
                                    {entry.batchDetails.map((detail, idx) => {
                                      const canJumpDetailItem =
                                        Boolean(detail.itemId) &&
                                        existingItemIds.has(detail.itemId) &&
                                        Boolean(onGoToSheetItem);
                                      return (
                                        <div
                                          key={`${entry.id}-${detail.itemId || idx}`}
                                          className="px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                                        >
                                          <div className="min-w-0 flex-1 flex flex-wrap items-center gap-1.5">
                                            <span
                                              className="font-medium text-slate-800 truncate max-w-[260px]"
                                              title={detail.itemLabel}
                                            >
                                              {detail.itemLabel || 'Item'}
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-mono break-all">
                                              {detail.beforeValue || '—'}
                                            </span>
                                            <span className="text-slate-400" aria-hidden="true">
                                              →
                                            </span>
                                            <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200 text-blue-800 font-mono break-all">
                                              {detail.afterValue || '—'}
                                            </span>
                                          </div>

                                          {canJumpDetailItem && (
                                            <button
                                              type="button"
                                              onClick={() => onGoToSheetItem?.(detail.itemId)}
                                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium text-blue-800 bg-white hover:bg-blue-50 border border-blue-200 rounded transition-colors cursor-pointer shrink-0"
                                            >
                                              Ver item
                                              <ArrowUpRight className="w-2.5 h-2.5" />
                                            </button>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {canJumpToItem && (
                            <button
                              type="button"
                              onClick={() => onGoToSheetItem?.(entry.targetId)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded transition-colors cursor-pointer shrink-0"
                            >
                              Ver item
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          )}

                          {canJumpToNote && (
                            <button
                              type="button"
                              onClick={() => onOpenNote?.(entry.targetId)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded transition-colors cursor-pointer shrink-0"
                            >
                              Ver nota
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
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
    </div>
  );
}
