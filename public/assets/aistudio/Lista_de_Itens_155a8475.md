# Lista de Itens

> Transcrição da planilha `Lista_de_Itens.xlsx`. Foram incluídas apenas as linhas com conteúdo.

## Aba “Lista”

Colunas A–G da planilha. Células vazias aparecem como “—”. Datas e horários foram formatados como `DD/MM/AAAA HH:MM:SS`.

| Linha | Produto | Situação | Data/hora | Material | Produto/peça | Tamanho | Quantidade |
|---:|---|---|---|---|---|---|---|
| 2 | 1testeira bodyenergy só parte trás | OK | 25/11/2026 14:37:41 | NOVO(RCC) | placa | 3m | — |
| 3 | roleta supermix | OK | 25/11/2026 14:38:01 | adesivo | roleta grande | — | — |
| 4 | pernas prosul | AGUARDANDO | 25/11/2026 15:03:39 | — | stand | 3m | — |
| 5 | testeiras prosul | AGUARDANDO | 25/11/2026 15:03:46 | — | stand | 3m | — |
| 6 | stand casinha allsec | OK | 26/11/2026 10:00:09 | NOVO(RCC) | stand casinha | 3m | — |
| 7 | body energy mini | OK | 26/11/2026 10:00:31 | NOVO(RCC) | mini balão | — | — |
| 8 | top brasil todas testeiras | OK | 26/11/2026 10:00:46 | VELHO(OYAPOQ LISO) | stand | 3m | — |
| 9 | JRPV | OK | 26/11/2026 10:03:13 | VELHO(OYAPOQ LISO) | stand | 3m | 1/2 |
| 10 | allsec balão | OK | 26/11/2026 10:08:23 | NOVO(RCC) | balão | 3m | — |
| 11 | balcão romanel | OK | 26/11/2026 10:11:39 | adesivo | balcão | — | — |
| 12 | arcanjo cooler | OK | 26/11/2026 10:12:07 | adesivo | cooler | — | — |
| 13 | bmi | FAZENDO | 26/11/2026 10:44:39 | VELHO(OYAPOQ LISO) | stand | 3m | — |
| 14 | santa energia | OK | 27/11/2026 08:34:14 | VELHO(OYAPOQ LISO) | medalhão | 4m | — |
| 15 | pernas top brasil | TECPRINTER | 27/11/2026 09:35:34 | NOVO(RCC) | stand | 3m | 4 |
| 16 | gaus mob | OK | 27/11/2026 09:45:55 | VELHO(OYAPOQ LISO) | stand | 3m | 1 |
| 17 | protefort | FAZENDO | 27/11/2026 10:06:28 | adesivo | cooler | — | 31/100 |
| 18 | união | AGUARDANDO | 27/11/2026 10:07:07 | adesivo | balcão | grande | 0/2 |
| 19 | união | AGUARDANDO | 27/11/2026 10:07:31 | adesivo | cooler | — | 0/55 |
| 20 | jrpv | OK | 27/11/2026 11:22:26 | — | mini balão | — | 2 |
| 21 | alo bebida | OK | 27/11/2026 11:39:23 | adesivo | cooler | pequeno | 1 |
| 22 | beats | AGUARDANDO | 27/11/2026 11:54:44 | ombrelone | ombrelone | — | — |

### Fórmulas

Não há fórmulas de célula nesta aba (nem nas demais abas da pasta). Portanto, não há fórmulas originais para transcrever. A automação mencionada no guia depende de macros VBA, não de fórmulas.

## Aba “Como usar”

| Tópico | Instruções |
|---|---|
| Adicionar itens com janela flutuante | No Excel para Windows: Alt+F11 > Arquivo > Importar arquivo... e importe AdicionarItem.bas. Salve como .xlsm. Execute AdicionarItem com Alt+F8. O item entra na próxima linha vazia, começando em A1. O status começa vazio; selecione na coluna B. |
| Salvar para usar a macro | Depois de importar o módulo, use Arquivo > Salvar como e escolha Pasta de Trabalho Habilitada para Macro do Excel (*.xlsm). Habilite macros ao reabrir. O arquivo .xlsx original permanece utilizável sem macros. |
| Status | Na coluna B escolha OK, FAZENDO, FEITO ou TECPRINTER. Não há caixas de seleção. As cores dos status são claras e o texto permanece preto. |
| Data e hora do status | A coluna D registra quando o status muda para OK ou FAZENDO se o código de evento VBA fornecido for instalado na aba Lista. Ao mudar para outro status, a célula D é limpa. A coluna C permanece como data/hora de inclusão do item. |
| Calendário / data | A coluna C registra data/hora de inclusão; a coluna D registra data/hora de OK ou FAZENDO via evento VBA. No Excel para computador, a validação de data não abre calendário automaticamente. |
| Organização | Cada item ocupa uma linha: item em A, status em B e data/hora em C. A1 é o primeiro item, A2 o segundo, e assim por diante. Para marcar pronto, selecione o status na coluna B. |
| Contador incremental | Foram adicionadas as colunas E (contador) e F (botão +). Para criar os botões clicáveis no Excel, importe o módulo VBA IncrementarContador.bas, salve uma cópia como .xlsm e execute CriarBotoesIncremento (Alt+F8). O botão + soma 1 ao contador da própria linha. O arquivo .xlsx mantém os contadores, mas controles de botão exigem macros. |

## Formatação condicional (aba “Lista”)

As regras abaixo foram transcritas da configuração da planilha. As fórmulas dependem do recálculo do Excel para atualizar as cores.

### Situação e idade do item

| Intervalo(s) | Condição | Aparência / efeito |
|---|---|---|
| `B2:B19`, `B21:B1048576` | Valor igual a `AGUARDANDO` | Preenchimento baseado na cor de tema 9 do arquivo. |
| `B2:B19`, `B21:B1048576` | Valor igual a `CANCELADO` | Vermelho (`#FF0000`). |
| `B2:B19`, `B21:B1048576` | Valor igual a `TECPRINTER` | Rosa (`#FF66CC`). |
| `B2:B19`, `B21:B1048576` | Valor igual a `FAZENDO` | Amarelo (`#FFFF00`). |
| `B2:B19`, `B21:B1048576` | Valor igual a `OK` | Verde (`#00FF00`). |
| `A2:D19`, `A21:D500`, `D1:D19`, `D21:D1048576`, `J2:J19` | `=AND($A1<>"",$B1="FEITO")` | Preenchimento verde (`#A9D18E`). |
| `A2:D19`, `A21:D500`, `D1:D16`, `D21:D1048576`, `J2:J19` | `=AND($A1<>"",$B1="FAZENDO")` | Azul claro (`#9DC3E6`). |
| Mesmos intervalos da regra acima | `=AND($A1<>"",$B1="OK")` | Creme/amarelo claro (`#FFF2CC`). |
| Mesmos intervalos da regra acima | `=AND($A1<>"",$B1="TECPRINTER")` | Azul acinzentado claro (`#D9E1F2`). |
| Mesmos intervalos da regra acima | `=AND($A1<>"",$B1="",$C1<>"",NOW()-$C1<1/24)` | Amarelo claro (`#FFF2CC`); item sem status há menos de 1 hora. |
| Mesmos intervalos da regra acima | `=AND($A1<>"",$B1="",$C1<>"",NOW()-$C1>=1/24,NOW()-$C1<4/24)` | Laranja claro (`#F4B183`); de 1 a menos de 4 horas. |
| Mesmos intervalos da regra acima | `=AND($A1<>"",$B1="",$C1<>"",NOW()-$C1>=4/24,NOW()-$C1<1)` | Laranja (`#ED7D31`); de 4 horas a menos de 1 dia. |
| Mesmos intervalos da regra acima | `=AND($A1<>"",$B1="",$C1<>"",NOW()-$C1>=1)` | Vermelho escuro (`#C00000`); 1 dia ou mais. |
| `C2:C19`, `C21:C1048576` | `=AND($C2<>"",$C2>NOW()-0)` | Preenchimento com cor de tema 0 para data posterior ao momento atual. |
| Mesmos intervalos de C | `=AND($C2<>"",$C2>NOW()-10)` | Verde (`#92D050`); data nos últimos 10 dias. |
| Mesmos intervalos de C | `=AND($C2<>"",$C2>NOW()-20,$C2<=NOW()-10)` | Amarelo (`#FFFF00`); entre 10 e 20 dias. |
| Mesmos intervalos de C | `=AND($C2<>"",$C2<=NOW()-20)` | Vermelho escuro (`#C00000`); 20 dias ou mais. |
| `J2:J19` | `=E($C2<>"",$C2>AGORA()-20,$C2<=AGORA()-10)` | Amarelo (`#FFFF00`). |
| `J2:J19` | `=E($C2<>"",$C2<=AGORA()-20)` | Vermelho escuro (`#C00000`). |
| `J1:J19`, `J21:J1048576` | Regra de texto `"<=HOJE()-20"` | Verde claro (`#C6EFCE`), fonte verde escura. |

### Validação de dados — listas

| Intervalo(s) | Opções configuradas |
|---|---|
| `B2:B12`, `B13`, `B14:B1048576` | `OK`; `FAZENDO`; `TECPRINTER`; `CANCELADO`; `FALTANDO PARTE`; `AGUARDANDO` |
| `D2:D1048576` | `NOVO(RCC)`; `VELHO(OYAPOQ LISO)`; `VELHO(OYAPOQ FOSCO)`; `SANSUY`; `adesivo`; `ombrelone`; `lona`; `see-through` |
| `E2:E1048576` | `placa`; `stand`; `stand casinha`; `casinha`; `ombrelone`; `totem`; `quadrada`; `portal`; `mini balão`; `balão`; `medalhão carro`; `medalhão`; `barão`; `mochila`; `roleta de mesa`; `cooler`; `roleta grande`; `roleta premium`; `mini balcão`; `balcão`; `balcão cooler`; `foguete`; `tenda iglu`; `chute ao gol` |
| `E1` e `F1:F1048576` | Existe validação do tipo lista, mas sem fonte/opções definida no arquivo. |

### Validação de data

| Intervalo(s) | Limite permitido |
|---|---|
| `C2:C19`, `C21:C500`, `J2:J19` | Datas entre `01/01/2000` e `31/12/2099` (inclusive); células vazias permitidas. |

Na aba “Como usar” não há validações de dados nem regras de formatação condicional.
