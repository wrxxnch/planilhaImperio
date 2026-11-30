import React, { useEffect, useState } from 'react';
import { Clock, Plus, X } from 'lucide-react';
import { formatPtBrDateTime } from '../data/seedData';
import { LIMITS } from '../types/sheet';
import { useSheet } from '../context/SheetContext';

interface AddItemModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddItemModal({ open, onClose }: AddItemModalProps) {
  const { addSheetItem } = useSheet();
  const [produto, setProduto] = useState('');
  const [dataHora, setDataHora] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setProduto('');
      setDataHora(formatPtBrDateTime(new Date()));
    }
  }, [open]);

  if (!open) return null;

  const handleRefreshNow = () => {
    setDataHora(formatPtBrDateTime(new Date()));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!produto.trim() || submitting) return;
    setSubmitting(true);
    try {
      await addSheetItem(produto, dataHora);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-title"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="add-item-title" className="text-base font-semibold text-slate-900">
              Adicionar item à planilha
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Preencha o nome e a data/hora atual. Os demais campos podem ser editados direto na linha.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Fechar janela"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          <div>
            <label htmlFor="novo-item-produto" className="block text-xs font-medium text-slate-700 mb-1.5">
              Nome do produto / item
            </label>
            <input
              id="novo-item-produto"
              type="text"
              required
              autoFocus
              maxLength={LIMITS.PRODUTO_MAX}
              value={produto}
              onChange={(e) => setProduto(e.target.value)}
              placeholder="Ex.: stand casinha cliente X"
              className="w-full px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="novo-item-datahora" className="block text-xs font-medium text-slate-700">
                Data e hora atual
              </label>
              <button
                type="button"
                onClick={handleRefreshNow}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Clock className="w-3 h-3" />
                Atualizar agora
              </button>
            </div>
            <input
              id="novo-item-datahora"
              type="text"
              required
              maxLength={LIMITS.DATA_HORA_MAX}
              value={dataHora}
              onChange={(e) => setDataHora(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!produto.trim() || submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              {submitting ? 'Adicionando...' : 'Adicionar item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
