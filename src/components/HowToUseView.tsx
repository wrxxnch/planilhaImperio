export function HowToUseView() {
  const topics = [
    {
      topic: 'Adicionar itens com janela flutuante',
      detail:
        'Clique no botão "Adicionar Item" na aba Planilha para informar o nome do produto e confirmar a data e hora atual (DD/MM/AAAA HH:MM:SS). O item entra na próxima linha da lista com situação vazia para preenchimento direto na tabela.',
    },
    {
      topic: 'Edição direta, duplicar e editar ordem',
      detail:
        'Clique em qualquer célula editável da tabela (Produto, Situação, Material, Produto/peça, Tamanho ou Quantidade) para alterar. A coluna C (Data/hora) é registrada na criação e permanece somente leitura. Use o ícone de cópia na linha para duplicar um item, clique em "Editar ordem" para arrastar e reorganizar as linhas e use Ctrl+Z / Ctrl+Y para desfazer ou refazer.',
    },
    {
      topic: 'Status e cores personalizadas (Coluna B)',
      detail:
        'Escolha OK, FAZENDO, FEITO, TECPRINTER, AGUARDANDO, FALTANDO PARTE, CANCELADO ou novas situações criadas no painel Admin > Editar Listas com seletor de cores. O contador "Em produção" contabiliza FAZENDO, TECPRINTER e FALTANDO PARTE.',
    },
    {
      topic: 'Data e hora do status',
      detail:
        'Ao alterar a situação de um item para OK ou FAZENDO, o sistema registra automaticamente o momento da atualização. A coluna C (Data/hora) preserva a data e hora de inclusão do item sem permitir edição.',
    },
    {
      topic: 'Listas de Produtos, Materiais e Tamanhos',
      detail:
        'Editores e administradores podem adicionar novas opções de Material, Produto/peça e Tamanho diretamente pelo menu suspenso da célula ("+ Adicionar..."), pela aba Listas ou no menu Admin > Editar Listas.',
    },
    {
      topic: 'Contadores e contas na quantidade (Coluna G)',
      detail:
        'Para quantidades numéricas ou fracionadas (ex.: 31/100), clique nos botões "-" e "+" ou edite a célula usando operações (+, -, *, x). Por exemplo, digite +50, 10*2 ou 10x2 e pressione Enter para calcular.',
    },
    {
      topic: 'Seleção múltipla com Shift e Ctrl',
      detail:
        'Segure Shift ou Ctrl e clique em várias células ou linhas (ou use as caixas na coluna #) para selecionar múltiplos itens e aplicar o mesmo valor de Situação, Material, Peça, Tamanho ou Quantidade de uma vez na barra fixa superior.',
    },
    {
      topic: 'Anotações e preferência de nome longo',
      detail:
        'Clique no botão pequeno de anotação na linha do item para criar um bloco em "Blocos de Notas" com data/hora e nome do item/produto. Itens que possuem anotação exibem um alfinete amarelo ao lado do nome: clique nele para ir direto à anotação, e use "Ir para item #... na lista" no bloco de notas para voltar ao item na planilha. Em "Nome longo", cada usuário escolhe localmente entre Quebra de linha ou Rolante (marquee).',
    },
    {
      topic: 'Log de Alterações e sessão salva',
      detail:
        'A aba "Log de Alterações" registra automaticamente quem fez cada mudança, a data e hora exata e os valores anteriores e novos (com filtros por usuário, tipo e data). Sua sessão Google permanece salva localmente para evitar novos logins ao recarregar ou reabrir a página até você clicar em "Sair".',
    },
  ];

  const colorRules = [
    { label: 'OK', meaning: 'Item finalizado / aprovado', bg: 'bg-[#86efac] text-slate-950' },
    { label: 'FAZENDO', meaning: 'Item em produção', bg: 'bg-[#fef08a] text-slate-950' },
    { label: 'TECPRINTER', meaning: 'Em impressão', bg: 'bg-[#fbcfe8] text-slate-950' },
    { label: 'AGUARDANDO', meaning: 'Aguardando material ou início', bg: 'bg-[#fed7aa] text-slate-950' },
    { label: 'FALTANDO PARTE', meaning: 'Produção incompleta', bg: 'bg-[#fdba74] text-slate-950' },
    { label: 'FEITO', meaning: 'Concluído (linha verde suave)', bg: 'bg-[#A9D18E] text-slate-950' },
    { label: 'CANCELADO', meaning: 'Item cancelado', bg: 'bg-[#ef4444] text-white' },
  ];

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h1 className="text-lg font-bold text-slate-900">Como usar a planilha</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Guia adaptado da aba “Como usar” da planilha original Lista_de_Itens.xlsx.
          </p>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-6 w-64">Tópico</th>
              <th className="py-2.5 px-6">Instruções</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {topics.map((row) => (
              <tr key={row.topic}>
                <td className="py-3.5 px-6 font-semibold text-slate-900 align-top">
                  {row.topic}
                </td>
                <td className="py-3.5 px-6 text-slate-600 leading-relaxed">{row.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Formatação condicional (Situação e idade do item)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Regras visuais aplicadas automaticamente na coluna Situação, idade de itens sem status e idade pela Data/hora (0–10 dias verde, 10–20 dias amarelo, 20+ dias vermelho; itens com status OK, FEITO ou TECPRINTER mantêm a data verde).
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {colorRules.map((rule) => (
            <div
              key={rule.label}
              className="border border-slate-200 rounded-lg p-3 flex flex-col justify-between gap-2"
            >
              <span
                className={`inline-block px-2.5 py-1 text-xs font-semibold rounded w-fit ${rule.bg}`}
              >
                {rule.label}
              </span>
              <span className="text-xs text-slate-600">{rule.meaning}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
