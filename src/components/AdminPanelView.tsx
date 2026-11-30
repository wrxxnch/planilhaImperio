import React, { useState } from 'react';
import { ListChecks, RotateCcw, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { useSheet } from '../context/SheetContext';
import { ADMIN_EMAIL, LIMITS, type AccessRole } from '../types/sheet';
import { ListsEditorGrid } from './ListsManagerView';

const ROLE_OPTIONS: { value: AccessRole; label: string }[] = [
  { value: 'viewer', label: 'Visualizador' },
  { value: 'editor', label: 'Editor' },
  { value: 'both', label: 'Ambos' },
  { value: 'revoked', label: 'Sem acesso' },
];

export function AdminPanelView() {
  const {
    isAdmin,
    accessGrants,
    accessRequests,
    upsertAccessGrant,
    removeAccessGrant,
    approveAccessRequest,
    dismissAccessRequest,
    seedInitialData,
  } = useSheet();

  const [adminSection, setAdminSection] = useState<'permissions' | 'lists'>('permissions');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<AccessRole>('editor');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedSuccess, setSeedSuccess] = useState(false);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm font-medium text-slate-900">
          Acesso restrito ao administrador ({ADMIN_EMAIL}).
        </p>
      </div>
    );
  }

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const normalized = email.trim().toLowerCase();
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(normalized)) {
      setFormError('Informe um endereço de e-mail Google válido.');
      return;
    }
    if (normalized === ADMIN_EMAIL) {
      setFormError('Esta conta já é o administrador principal com acesso total.');
      return;
    }
    setSaving(true);
    try {
      await upsertAccessGrant(normalized, displayName, role);
      setEmail('');
      setDisplayName('');
      setRole('editor');
    } finally {
      setSaving(false);
    }
  };

  const handleReseed = async () => {
    setSeeding(true);
    setSeedSuccess(false);
    try {
      await seedInitialData();
      setSeedSuccess(true);
      setTimeout(() => setSeedSuccess(false), 3000);
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header summary & Admin Menu */}
      <div className="bg-white border border-slate-200 rounded-xl px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Painel de Administração
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Gerencie permissões de acesso (Visualizador, Editor ou Ambos) e edite as listas de Produtos, Materiais, Tamanhos e Situações.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setAdminSection('permissions')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                adminSection === 'permissions'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Permissões e Usuários
            </button>
            <button
              type="button"
              onClick={() => setAdminSection('lists')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                adminSection === 'lists'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              Editar Listas
            </button>
          </div>

          {seedSuccess && (
            <span className="text-xs font-medium text-emerald-700">
              Dados originais sincronizados
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleReseed()}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {seeding ? 'Restaurando...' : 'Restaurar dados base'}
          </button>
        </div>
      </div>

      {adminSection === 'lists' ? (
        <ListsEditorGrid />
      ) : (
        <>
      {/* Add User Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-slate-900">
          Autorizar nova conta Google
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Adicione o e-mail Google da pessoa e defina se ela será Visualizador, Editor ou Ambos.
        </p>

        <form onSubmit={(e) => void handleAddUser(e)} className="mt-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <label htmlFor="admin-email" className="block text-xs font-medium text-slate-700 mb-1">
              E-mail Google
            </label>
            <input
              id="admin-email"
              type="email"
              required
              maxLength={LIMITS.EMAIL_MAX}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="colaborador@gmail.com"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-3">
            <label htmlFor="admin-name" className="block text-xs font-medium text-slate-700 mb-1">
              Nome (opcional)
            </label>
            <input
              id="admin-name"
              type="text"
              maxLength={LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Nome do usuário"
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="admin-role" className="block text-xs font-medium text-slate-700 mb-1">
              Perfil
            </label>
            <select
              id="admin-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AccessRole)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="viewer">Visualizador</option>
              <option value="editor">Editor</option>
              <option value="both">Ambos (Editor + Visualizador)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {saving ? 'Salvando...' : 'Autorizar'}
            </button>
          </div>
        </form>

        {formError && (
          <p className="mt-2.5 text-xs text-red-600">{formError}</p>
        )}
      </section>

      {/* Pending Access Requests */}
      {accessRequests.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Solicitações pendentes ({accessRequests.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Usuários que fizeram login com Google e aguardam definição de perfil.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {accessRequests.map((req) => (
              <div
                key={req.uid}
                className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {req.displayName}
                  </p>
                  <p className="text-xs font-mono text-slate-500 truncate">{req.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void approveAccessRequest(req, 'viewer')}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Liberar Visualizador
                  </button>
                  <button
                    type="button"
                    onClick={() => void approveAccessRequest(req, 'editor')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Liberar Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => void approveAccessRequest(req, 'both')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Liberar Ambos
                  </button>
                  <button
                    type="button"
                    onClick={() => void dismissAccessRequest(req.uid)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                    title="Recusar solicitação"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Existing Users & Roles Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Usuários configurados
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Alterações de perfil entram em vigor instantaneamente sem recarregar a página.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {accessGrants.length + 1} contas
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-6">Nome</th>
                <th className="py-2.5 px-4">Conta Google</th>
                <th className="py-2.5 px-4">Permissão</th>
                <th className="py-2.5 px-6 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {/* Root Admin pinned */}
              <tr className="bg-slate-50/60">
                <td className="py-3 px-6 font-semibold text-slate-900">
                  Administrador Principal
                </td>
                <td className="py-3 px-4 font-mono text-slate-700">{ADMIN_EMAIL}</td>
                <td className="py-3 px-4 font-medium text-slate-900">
                  Admin · Editor · Visualizador
                </td>
                <td className="py-3 px-6 text-right text-slate-400">Conta raiz</td>
              </tr>

              {accessGrants.map((grant) => (
                <tr key={grant.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-6 font-medium text-slate-900">
                    {grant.displayName || '—'}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700">{grant.email}</td>
                  <td className="py-3 px-4">
                    <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {ROLE_OPTIONS.map((opt) => {
                        const active = grant.role === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              void upsertAccessGrant(grant.email, grant.displayName, opt.value)
                            }
                            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              active
                                ? opt.value === 'revoked'
                                  ? 'bg-red-600 text-white shadow-sm'
                                  : 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="py-3 px-6 text-right">
                    <button
                      type="button"
                      onClick={() => void removeAccessGrant(grant.id)}
                      title="Remover usuário"
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}

              {accessGrants.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-8 px-6 text-center text-xs text-slate-500">
                    Nenhum usuário adicional configurado além do administrador. Use o formulário acima para autorizar contas Google.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
        </>
      )}
    </div>
  );
}
