export type AccessRole = 'viewer' | 'editor' | 'both' | 'revoked';

export type EffectiveRole = 'admin' | 'both' | 'editor' | 'viewer' | 'pending' | 'revoked';

export const ADMIN_EMAIL = 'jeanpierreowner@gmail.com';

// Volumetric bounds synchronized with firebase-blueprint.json & firestore.rules
export const LIMITS = {
  EMAIL_MAX: 128,
  DISPLAY_NAME_MAX: 100,
  PHOTO_URL_MAX: 500,
  PRODUTO_MAX: 200,
  SITUACAO_MAX: 40,
  DATA_HORA_MAX: 30,
  MATERIAL_MAX: 80,
  PRODUTO_PECA_MAX: 80,
  TAMANHO_MAX: 60,
  QUANTIDADE_MAX: 60,
  OBSERVACAO_MAX: 500,
  NOTE_TITLE_MAX: 120,
  NOTE_CONTENT_MAX: 5000,
  LINKED_ITEM_ID_MAX: 128,
  LOG_TARGET_LABEL_MAX: 200,
  LOG_FIELD_MAX: 60,
  LOG_VALUE_MAX: 300,
  LOG_DESCRIPTION_MAX: 500,
  MATERIALS_LIST_MAX: 150,
  PRODUCT_TYPES_LIST_MAX: 200,
  SIZES_LIST_MAX: 100,
  STATUSES_LIST_MAX: 40,
} as const;

export type TextDisplayMode = 'wrap' | 'marquee';

export type NotepadPresetColor = 'slate' | 'amber' | 'blue' | 'emerald' | 'rose' | 'red';

export type NotepadColor = NotepadPresetColor | (string & {});

export interface AccessGrant {
  id: string; // lowercase email
  email: string;
  displayName: string;
  role: AccessRole;
  addedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccessRequest {
  id: string; // uid
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  status: 'pending' | 'reviewed';
  requestedAt?: unknown;
}

export interface SheetItem {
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
  observacao: string;
  createdByUid: string;
  createdByName: string;
  updatedByUid: string;
  updatedByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NotepadBlock {
  id: string;
  title: string;
  content: string;
  color: NotepadColor;
  pinned: boolean;
  linkedItemId?: string;
  createdByUid: string;
  createdByName: string;
  updatedByUid: string;
  updatedByName: string;
  createdAt?: unknown;
  updatedAt?: { seconds: number; nanoseconds: number } | unknown;
}

export interface SheetLists {
  materials: string[];
  productTypes: string[];
  sizes: string[];
  statuses: string[];
  statusColors: Record<string, string>;
  updatedByUid: string;
  updatedAt?: unknown;
}

export interface CollaboratorPresence {
  id: string;
  uid: string;
  displayName: string;
  activeItemId: string;
  lastSeen?: { seconds: number; nanoseconds: number } | null;
}

export type ChangeLogCategory = 'item' | 'batch' | 'note' | 'list' | 'undo' | 'redo' | 'admin';

export type ChangeLogAction = 'create' | 'update' | 'delete' | 'batch_update' | 'restore';

export interface BatchChangeLogDetail {
  itemId: string;
  itemLabel: string;
  beforeValue: string;
  afterValue: string;
}

export interface ChangeLogEntry {
  id: string;
  userUid: string;
  userName: string;
  dateTimeLabel: string;
  category: ChangeLogCategory;
  action: ChangeLogAction;
  targetId: string;
  targetLabel: string;
  field: string;
  beforeValue: string;
  afterValue: string;
  description: string;
  batchDetails?: BatchChangeLogDetail[];
  createdAt?: { seconds: number; nanoseconds: number } | unknown;
}
