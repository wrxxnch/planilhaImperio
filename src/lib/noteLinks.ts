import type { NotepadBlock, SheetItem } from '../types/sheet';

/**
 * Resolves the SheetItem associated with a NotepadBlock.
 * Uses the canonical `linkedItemId` field first, and falls back to matching
 * legacy item headers (`Item #N · Produto: ...`) for notes created before `linkedItemId` existed.
 */
export function resolveLinkedItemForNote(
  note: NotepadBlock,
  items: SheetItem[]
): SheetItem | undefined {
  if (note.linkedItemId) {
    return items.find((item) => item.id === note.linkedItemId);
  }
  const match = note.content.match(/^Item #(\d+)\s*·\s*Produto:\s*(.+)$/m);
  if (!match) return undefined;
  const rowOrder = Number(match[1]);
  const produto = match[2].trim();
  if (!Number.isFinite(rowOrder) || !produto) return undefined;
  return items.find((item) => item.rowOrder === rowOrder && item.produto.trim() === produto);
}
