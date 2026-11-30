import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import { getContrastTextColor, INITIAL_STATUS_COLORS } from '../data/seedData';
import { LIMITS } from '../types/sheet';

const STATUS_COLOR_PRESETS = [
  '#86efac',
  '#fef08a',
  '#fbcfe8',
  '#93c5fd',
  '#fed7aa',
  '#fdba74',
  '#ef4444',
  '#c4b5fd',
];

interface ListSectionProps {
  title: string;
  description: string;
  items: string[];
  placeholder: string;
  maxLength: number;
  canEdit: boolean;
  onAdd: (val: string, color?: string) => Promise<void>;
  onRemove: (val: string) => Promise<void>;
  enableColorPicker?: boolean;
  statusColors?: Record<string, string>;
  onChangeColor?: (name: string, color: string) => Promise<void>;
}

function ListSection({
  title,
  description,
  items,
  placeholder,
  maxLength,
  canEdit,
  onAdd,
  onRemove,
  enableColorPicker = false,
  statusColors,
  onChangeColor,
}: ListSectionProps) {
  const [input, setInput] = useState('');
  const [selectedColor, setSelectedColor] = useState('#93c5fd');
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || submitting || !canEdit) return;
    setSubmitting(true);
    try {
      await onAdd(input, enableColorPicker ? selectedColor : undefined);
      setInput('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
      <div className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
          {items.length} opções
        </span>
      </div>

      {canEdit && (
        <form onSubmit={(e) => void handleAdd(e)} className="mt-4 space-y-2.5">
          <div className="flex gap-2 items-center">
            {enableColorPicker && (
              <label
                className="relative flex items-center justify-center w-9 h-[34px] rounded-lg border border-slate-300 bg-white cursor-pointer shrink-0 overflow-hidden"
                title="Selecionar cor da situação"
              >
                <span
                  className="w-6 h-6 rounded border border-slate-300"
                  style={{ backgroundColor: selectedColor }}
                />
                <input
                  type="color"
                  aria-label="Cor da nova situação"
                  value={selectedColor}
                  onChange={(e) => setSelectedColor(e.target.value)}
                  className="sr-only"
                />
              </label>
            )}
            <input
              type="text"
              maxLength={maxLength}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={placeholder}
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || submitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar
            </button>
          </div>

          {enableColorPicker && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">Cor rápida:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {STATUS_COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setSelectedColor(hex)}
                    title={`Selecionar cor ${hex}`}
                    className={`w-4 h-4 rounded border transition-transform cursor-pointer ${
                      selectedColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-slate-900 scale-110 ring-1 ring-slate-900'
                        : 'border-slate-300 hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </form>
      )}

      <ul className="mt-4 divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
        {items.map((opt) => {
          const resolvedHex = enableColorPicker
            ? statusColors?.[opt] ||
              statusColors?.[opt.toUpperCase()] ||
              INITIAL_STATUS_COLORS[opt.toUpperCase()] ||
              '#e2e8f0'
            : undefined;

          return (
            <li key={opt} className="py-2 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                {enableColorPicker && resolvedHex ? (
                  <span
                    className="px-2 py-0.5 rounded border border-slate-300 font-semibold truncate"
                    style={{
                      backgroundColor: resolvedHex,
                      color: getContrastTextColor(resolvedHex),
                    }}
                  >
                    {opt}
                  </span>
                ) : (
                  <span className="text-slate-800 font-medium truncate">{opt}</span>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {enableColorPicker && canEdit && onChangeColor && resolvedHex && (
                  <label
                    className="relative flex items-center justify-center w-6 h-6 rounded border border-slate-300 hover:border-slate-500 cursor-pointer overflow-hidden"
                    title={`Alterar cor de "${opt}"`}
                  >
                    <span
                      className="w-4 h-4 rounded-sm"
                      style={{ backgroundColor: resolvedHex }}
                    />
                    <input
                      type="color"
                      aria-label={`Alterar cor de ${opt}`}
                      value={resolvedHex}
                      onChange={(e) => void onChangeColor(opt, e.target.value)}
                      className="sr-only"
                    />
                  </label>
                )}

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => void onRemove(opt)}
                    title={`Remover "${opt}"`}
                    className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {items.length === 0 && (
          <li className="py-6 text-center text-xs text-slate-400">
            Nenhuma opção cadastrada.
          </li>
        )}
      </ul>
    </section>
  );
}

export function ListsEditorGrid() {
  const {
    lists,
    canEdit,
    addMaterialOption,
    removeMaterialOption,
    addProductTypeOption,
    removeProductTypeOption,
    addSizeOption,
    removeSizeOption,
    addStatusOption,
    updateStatusColor,
    removeStatusOption,
  } = useSheet();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
      <ListSection
        title="Produtos / Peças (Coluna E)"
        description="Ex.: placa, stand, cooler, balão, totem..."
        items={lists.productTypes}
        placeholder="Novo produto ou peça..."
        maxLength={LIMITS.PRODUTO_PECA_MAX}
        canEdit={canEdit}
        onAdd={addProductTypeOption}
        onRemove={removeProductTypeOption}
      />

      <ListSection
        title="Materiais (Coluna D)"
        description="Ex.: NOVO(RCC), adesivo, lona, SANSUY..."
        items={lists.materials}
        placeholder="Novo material..."
        maxLength={LIMITS.MATERIAL_MAX}
        canEdit={canEdit}
        onAdd={addMaterialOption}
        onRemove={removeMaterialOption}
      />

      <ListSection
        title="Tamanhos (Coluna F)"
        description="Ex.: 3m, 4m, grande, pequeno..."
        items={lists.sizes}
        placeholder="Novo tamanho..."
        maxLength={LIMITS.TAMANHO_MAX}
        canEdit={canEdit}
        onAdd={addSizeOption}
        onRemove={removeSizeOption}
      />

      <ListSection
        title="Situações (Coluna B)"
        description="Ex.: OK, FAZENDO, TECPRINTER, AGUARDANDO..."
        items={lists.statuses}
        placeholder="Nova situação..."
        maxLength={LIMITS.SITUACAO_MAX}
        canEdit={canEdit}
        onAdd={addStatusOption}
        onRemove={removeStatusOption}
        enableColorPicker
        statusColors={lists.statusColors}
        onChangeColor={updateStatusColor}
      />
    </div>
  );
}

export function ListsManagerView() {
  const { canEdit } = useSheet();

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Listas de Produtos/Peças, Materiais, Tamanhos e Situações
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            As opções adicionadas aqui ficam disponíveis imediatamente nos menus suspensos da planilha para todos os usuários.
          </p>
        </div>
        {!canEdit && (
          <span className="text-xs text-amber-800 font-medium">
            Somente leitura (perfil Visualizador)
          </span>
        )}
      </div>

      <ListsEditorGrid />
    </div>
  );
}
