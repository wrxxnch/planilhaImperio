import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import { LIMITS } from '../types/sheet';

interface ListSectionProps {
  title: string;
  description: string;
  items: string[];
  placeholder: string;
  maxLength: number;
  canEdit: boolean;
  onAdd: (val: string) => Promise<void>;
  onRemove: (val: string) => Promise<void>;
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
}: ListSectionProps) {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || submitting || !canEdit) return;
    setSubmitting(true);
    try {
      await onAdd(input);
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
        <form onSubmit={(e) => void handleAdd(e)} className="mt-4 flex gap-2">
          <input
            type="text"
            maxLength={maxLength}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={placeholder}
            className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={!input.trim() || submitting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar
          </button>
        </form>
      )}

      <ul className="mt-4 divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
        {items.map((opt) => (
          <li key={opt} className="py-2 flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-800 font-medium truncate">{opt}</span>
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
          </li>
        ))}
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
