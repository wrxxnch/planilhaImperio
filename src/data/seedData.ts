export const INITIAL_STATUSES: string[] = [
  'OK',
  'FAZENDO',
  'TECPRINTER',
  'CANCELADO',
  'FALTANDO PARTE',
  'AGUARDANDO',
  'FEITO',
];

export const INITIAL_STATUS_COLORS: Record<string, string> = {
  OK: '#86efac',
  FAZENDO: '#fef08a',
  TECPRINTER: '#fbcfe8',
  CANCELADO: '#ef4444',
  AGUARDANDO: '#fed7aa',
  'FALTANDO PARTE': '#fdba74',
  FEITO: '#A9D18E',
};

export const INITIAL_MATERIALS: string[] = [
  'NOVO(RCC)',
  'VELHO(OYAPOQ LISO)',
  'VELHO(OYAPOQ FOSCO)',
  'SANSUY',
  'adesivo',
  'ombrelone',
  'lona',
  'see-through',
];

export const INITIAL_PRODUCT_TYPES: string[] = [
  'placa',
  'stand',
  'stand casinha',
  'casinha',
  'ombrelone',
  'totem',
  'quadrada',
  'portal',
  'mini balão',
  'balão',
  'medalhão carro',
  'medalhão',
  'barão',
  'mochila',
  'roleta de mesa',
  'cooler',
  'roleta grande',
  'roleta premium',
  'mini balcão',
  'balcão',
  'balcão cooler',
  'foguete',
  'tenda iglu',
  'chute ao gol',
];

export const INITIAL_SIZES: string[] = [
  '3m',
  '4m',
  'grande',
  'pequeno',
];

export interface SeedRow {
  id: string;
  rowOrder: number;
  produto: string;
  situacao: string;
  dataHora: string;
  statusUpdatedAt: string;
  material: string;
  produtoPeca: string;
  tamanho: string;
  quantidade: string;
}

export const INITIAL_ROWS: SeedRow[] = [
  { id: 'row_002', rowOrder: 2, produto: '1testeira bodyenergy só parte trás', situacao: 'OK', dataHora: '25/11/2026 14:37:41', statusUpdatedAt: '', material: 'NOVO(RCC)', produtoPeca: 'placa', tamanho: '3m', quantidade: '' },
  { id: 'row_003', rowOrder: 3, produto: 'roleta supermix', situacao: 'OK', dataHora: '25/11/2026 14:38:01', statusUpdatedAt: '', material: 'adesivo', produtoPeca: 'roleta grande', tamanho: '', quantidade: '' },
  { id: 'row_004', rowOrder: 4, produto: 'pernas prosul', situacao: 'AGUARDANDO', dataHora: '25/11/2026 15:03:39', statusUpdatedAt: '', material: '', produtoPeca: 'stand', tamanho: '3m', quantidade: '' },
  { id: 'row_005', rowOrder: 5, produto: 'testeiras prosul', situacao: 'AGUARDANDO', dataHora: '25/11/2026 15:03:46', statusUpdatedAt: '', material: '', produtoPeca: 'stand', tamanho: '3m', quantidade: '' },
  { id: 'row_006', rowOrder: 6, produto: 'stand casinha allsec', situacao: 'OK', dataHora: '26/11/2026 10:00:09', statusUpdatedAt: '', material: 'NOVO(RCC)', produtoPeca: 'stand casinha', tamanho: '3m', quantidade: '' },
  { id: 'row_007', rowOrder: 7, produto: 'body energy mini', situacao: 'OK', dataHora: '26/11/2026 10:00:31', statusUpdatedAt: '', material: 'NOVO(RCC)', produtoPeca: 'mini balão', tamanho: '', quantidade: '' },
  { id: 'row_008', rowOrder: 8, produto: 'top brasil todas testeiras', situacao: 'OK', dataHora: '26/11/2026 10:00:46', statusUpdatedAt: '', material: 'VELHO(OYAPOQ LISO)', produtoPeca: 'stand', tamanho: '3m', quantidade: '' },
  { id: 'row_009', rowOrder: 9, produto: 'JRPV', situacao: 'OK', dataHora: '26/11/2026 10:03:13', statusUpdatedAt: '', material: 'VELHO(OYAPOQ LISO)', produtoPeca: 'stand', tamanho: '3m', quantidade: '1/2' },
  { id: 'row_010', rowOrder: 10, produto: 'allsec balão', situacao: 'OK', dataHora: '26/11/2026 10:08:23', statusUpdatedAt: '', material: 'NOVO(RCC)', produtoPeca: 'balão', tamanho: '3m', quantidade: '' },
  { id: 'row_011', rowOrder: 11, produto: 'balcão romanel', situacao: 'OK', dataHora: '26/11/2026 10:11:39', statusUpdatedAt: '', material: 'adesivo', produtoPeca: 'balcão', tamanho: '', quantidade: '' },
  { id: 'row_012', rowOrder: 12, produto: 'arcanjo cooler', situacao: 'OK', dataHora: '26/11/2026 10:12:07', statusUpdatedAt: '', material: 'adesivo', produtoPeca: 'cooler', tamanho: '', quantidade: '' },
  { id: 'row_013', rowOrder: 13, produto: 'bmi', situacao: 'FAZENDO', dataHora: '26/11/2026 10:44:39', statusUpdatedAt: '', material: 'VELHO(OYAPOQ LISO)', produtoPeca: 'stand', tamanho: '3m', quantidade: '' },
  { id: 'row_014', rowOrder: 14, produto: 'santa energia', situacao: 'OK', dataHora: '27/11/2026 08:34:14', statusUpdatedAt: '', material: 'VELHO(OYAPOQ LISO)', produtoPeca: 'medalhão', tamanho: '4m', quantidade: '' },
  { id: 'row_015', rowOrder: 15, produto: 'pernas top brasil', situacao: 'TECPRINTER', dataHora: '27/11/2026 09:35:34', statusUpdatedAt: '', material: 'NOVO(RCC)', produtoPeca: 'stand', tamanho: '3m', quantidade: '4' },
  { id: 'row_016', rowOrder: 16, produto: 'gaus mob', situacao: 'OK', dataHora: '27/11/2026 09:45:55', statusUpdatedAt: '', material: 'VELHO(OYAPOQ LISO)', produtoPeca: 'stand', tamanho: '3m', quantidade: '1' },
  { id: 'row_017', rowOrder: 17, produto: 'protefort', situacao: 'FAZENDO', dataHora: '27/11/2026 10:06:28', statusUpdatedAt: '', material: 'adesivo', produtoPeca: 'cooler', tamanho: '', quantidade: '31/100' },
  { id: 'row_018', rowOrder: 18, produto: 'união', situacao: 'AGUARDANDO', dataHora: '27/11/2026 10:07:07', statusUpdatedAt: '', material: 'adesivo', produtoPeca: 'balcão', tamanho: 'grande', quantidade: '0/2' },
  { id: 'row_019', rowOrder: 19, produto: 'união', situacao: 'AGUARDANDO', dataHora: '27/11/2026 10:07:31', statusUpdatedAt: '', material: 'adesivo', produtoPeca: 'cooler', tamanho: '', quantidade: '0/55' },
  { id: 'row_020', rowOrder: 20, produto: 'jrpv', situacao: 'OK', dataHora: '27/11/2026 11:22:26', statusUpdatedAt: '', material: '', produtoPeca: 'mini balão', tamanho: '', quantidade: '2' },
  { id: 'row_021', rowOrder: 21, produto: 'alo bebida', situacao: 'OK', dataHora: '27/11/2026 11:39:23', statusUpdatedAt: '', material: 'adesivo', produtoPeca: 'cooler', tamanho: 'pequeno', quantidade: '1' },
  { id: 'row_022', rowOrder: 22, produto: 'beats', situacao: 'AGUARDANDO', dataHora: '27/11/2026 11:54:44', statusUpdatedAt: '', material: 'ombrelone', produtoPeca: 'ombrelone', tamanho: '', quantidade: '' },
];

export function formatPtBrDateTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = pad(date.getDate());
  const month = pad(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad(date.getHours());
  const mins = pad(date.getMinutes());
  const secs = pad(date.getSeconds());
  return `${day}/${month}/${year} ${hours}:${mins}:${secs}`;
}

export function parsePtBrDateTime(value: string): Date | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!match) return null;
  const [, dd, mm, yyyy, hh = '00', min = '00', ss = '00'] = match;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), Number(ss));
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getStatusCellStyle(situacao: string): { bg: string; text: string; border: string } {
  switch (situacao.trim().toUpperCase()) {
    case 'OK':
      return { bg: 'bg-[#86efac]', text: 'text-slate-950', border: 'border-[#22c55e]' };
    case 'FAZENDO':
      return { bg: 'bg-[#fef08a]', text: 'text-slate-950', border: 'border-[#eab308]' };
    case 'TECPRINTER':
      return { bg: 'bg-[#fbcfe8]', text: 'text-slate-950', border: 'border-[#ec4899]' };
    case 'CANCELADO':
      return { bg: 'bg-[#ef4444]', text: 'text-white', border: 'border-[#dc2626]' };
    case 'AGUARDANDO':
      return { bg: 'bg-[#fed7aa]', text: 'text-slate-950', border: 'border-[#f97316]' };
    case 'FALTANDO PARTE':
      return { bg: 'bg-[#fdba74]', text: 'text-slate-950', border: 'border-[#ea580c]' };
    case 'FEITO':
      return { bg: 'bg-[#A9D18E]', text: 'text-slate-950', border: 'border-[#70ad47]' };
    default:
      return { bg: 'bg-white', text: 'text-slate-700', border: 'border-slate-200' };
  }
}

export function getRowTintStyle(situacao: string, dataHora: string): string {
  const status = situacao.trim().toUpperCase();
  if (status === 'FEITO') return 'bg-[#A9D18E]/35';
  if (status === 'FAZENDO') return 'bg-[#9DC3E6]/35';
  if (status === 'OK') return 'bg-[#FFF2CC]/55';
  if (status === 'TECPRINTER') return 'bg-[#D9E1F2]/55';

  if (!status && dataHora) {
    const parsed = parsePtBrDateTime(dataHora);
    if (parsed) {
      const diffHours = (Date.now() - parsed.getTime()) / (1000 * 60 * 60);
      if (diffHours >= 24) return 'bg-[#C00000]/15';
      if (diffHours >= 4) return 'bg-[#ED7D31]/20';
      if (diffHours >= 1) return 'bg-[#F4B183]/25';
      if (diffHours >= 0) return 'bg-[#FFF2CC]/60';
    }
  }
  return 'bg-white';
}

export function getDateAgeStyle(dataHora: string, situacao: string = ''): string {
  const status = situacao.trim().toUpperCase();
  if (
    status === 'OK' ||
    status === 'FEITO' ||
    status === 'TECPRINTER' ||
    status === 'FEITO TECPRINTER'
  ) {
    return 'bg-[#92D050]/35 text-slate-900';
  }
  const parsed = parsePtBrDateTime(dataHora);
  if (!parsed) return '';
  const diffDays = (Date.now() - parsed.getTime()) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return 'bg-slate-100 text-slate-900';
  if (diffDays <= 10) return 'bg-[#92D050]/35 text-slate-900';
  if (diffDays <= 20) return 'bg-[#FFFF00]/45 text-slate-900';
  return 'bg-[#C00000]/85 text-white';
}

export function getContrastTextColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#0f172a';
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance < 0.45 ? '#ffffff' : '#0f172a';
}

export function resolveStatusInlineStyle(
  situacao: string,
  statusColors?: Record<string, string>
): { backgroundColor: string; color: string; borderColor: string } | undefined {
  const key = situacao.trim();
  if (!key) return undefined;
  const upper = key.toUpperCase();
  const hex =
    statusColors?.[key] ||
    statusColors?.[upper] ||
    INITIAL_STATUS_COLORS[upper];
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return undefined;
  return {
    backgroundColor: hex,
    color: getContrastTextColor(hex),
    borderColor: '#cbd5e1',
  };
}

export function incrementQuantityValue(current: string): string {
  const trimmed = current.trim();
  if (!trimmed) return '1';
  // Fraction like "31/100" or "0/2" -> increment numerator
  const fracMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]) + 1;
    const den = fracMatch[2];
    return `${num}/${den}`;
  }
  // Plain integer like "4" -> "5"
  if (/^\d+$/.test(trimmed)) {
    return String(Number(trimmed) + 1);
  }
  return trimmed;
}

export function decrementQuantityValue(current: string): string {
  const trimmed = current.trim();
  if (!trimmed) return '0';
  const fracMatch = trimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (fracMatch) {
    const num = Math.max(0, Number(fracMatch[1]) - 1);
    const den = fracMatch[2];
    return `${num}/${den}`;
  }
  if (/^\d+$/.test(trimmed)) {
    return String(Math.max(0, Number(trimmed) - 1));
  }
  return trimmed;
}

function evaluateArithmeticString(rawExpr: string): number | null {
  const normalized = rawExpr
    .replace(/,/g, '.')
    .replace(/[xX×]/g, '*')
    .replace(/÷/g, '/')
    .replace(/\s+/g, '');

  if (!normalized || !/^[0-9.+\-*/()]+$/.test(normalized)) {
    return null;
  }

  let pos = 0;

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (pos < normalized.length && (normalized[pos] === '+' || normalized[pos] === '-')) {
      const op = normalized[pos++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;
    while (pos < normalized.length && (normalized[pos] === '*' || normalized[pos] === '/')) {
      const op = normalized[pos++];
      const right = parseFactor();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  };

  const parseFactor = (): number | null => {
    if (pos >= normalized.length) return null;
    if (normalized[pos] === '+') {
      pos++;
      return parseFactor();
    }
    if (normalized[pos] === '-') {
      pos++;
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (normalized[pos] === '(') {
      pos++;
      const inner = parseExpression();
      if (inner === null || normalized[pos] !== ')') return null;
      pos++;
      return inner;
    }
    const start = pos;
    let seenDot = false;
    while (pos < normalized.length) {
      const ch = normalized[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !seenDot) {
        seenDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (pos === start) return null;
    const num = Number(normalized.slice(start, pos));
    return Number.isFinite(num) ? num : null;
  };

  const value = parseExpression();
  if (value === null || pos !== normalized.length || !Number.isFinite(value)) {
    return null;
  }
  return Math.round(value * 1_000_000) / 1_000_000;
}

export function evaluateQuantityExpression(rawInput: string, currentValue: string = ''): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  const curTrimmed = currentValue.trim();
  const hasExplicitEquals = trimmed.startsWith('=');
  let expr = hasExplicitEquals ? trimmed.slice(1).trim() : trimmed;

  // Handle fraction current values like "31/100" when user types "+10" or "31/100+10"
  const curFrac = curTrimmed.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (!hasExplicitEquals && curFrac) {
    if (/^[+\-*xX×/÷]/.test(expr)) {
      const numVal = evaluateArithmeticString(`${curFrac[1]}${expr}`);
      if (numVal !== null) {
        return `${Math.max(0, Math.round(numVal))}/${curFrac[2]}`;
      }
    }
    const fracExprMatch = expr.match(/^(\d+)\s*\/\s*(\d+)\s*([+\-*xX×].+)$/);
    if (fracExprMatch) {
      const numVal = evaluateArithmeticString(`${fracExprMatch[1]}${fracExprMatch[3]}`);
      if (numVal !== null) {
        return `${Math.max(0, Math.round(numVal))}/${fracExprMatch[2]}`;
      }
    }
  }

  // Preserve plain progress fractions like "0/2", "1/2", "31/100" when numerator < denominator unless prefixed with "="
  if (!hasExplicitEquals) {
    const plainFrac = expr.match(/^(\d+)\s*\/\s*(\d+)$/);
    if (plainFrac && Number(plainFrac[1]) < Number(plainFrac[2])) {
      return `${plainFrac[1]}/${plainFrac[2]}`;
    }
  }

  // Support typing "quantidade+50" literally
  const baseMatch = curTrimmed.match(/^-?\d+(?:[.,]\d+)?/);
  const baseStr = curFrac ? curFrac[1] : baseMatch ? baseMatch[0].replace(',', '.') : '0';
  if (/quantidade/i.test(expr)) {
    expr = expr.replace(/quantidade/gi, baseStr);
  }

  // Support relative operator prefix like "+50", "-10", "*2", "x2", "/2"
  if (!hasExplicitEquals && /^[+\-*xX×/÷]/.test(expr)) {
    expr = `${baseStr}${expr}`;
  }

  const hasOperator = /[+\-*xX×/÷]/.test(expr);
  if (!hasOperator && !hasExplicitEquals) {
    return trimmed;
  }

  const computed = evaluateArithmeticString(expr);
  if (computed === null) {
    return trimmed;
  }
  return String(computed);
}
