import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
} from '../lib/firebase';
import {
  ADMIN_EMAIL,
  LIMITS,
  type AccessGrant,
  type AccessRequest,
  type AccessRole,
  type CollaboratorPresence,
  type EffectiveRole,
  type NotepadBlock,
  type NotepadColor,
  type SheetItem,
  type SheetLists,
  type TextDisplayMode,
} from '../types/sheet';
import {
  evaluateQuantityExpression,
  formatPtBrDateTime,
  INITIAL_MATERIALS,
  INITIAL_PRODUCT_TYPES,
  INITIAL_ROWS,
  INITIAL_SIZES,
  INITIAL_STATUS_COLORS,
  INITIAL_STATUSES,
} from '../data/seedData';

interface SheetContextValue {
  user: User | null;
  authReady: boolean;
  roleLoading: boolean;
  effectiveRole: EffectiveRole;
  isAdmin: boolean;
  canView: boolean;
  canEdit: boolean;
  viewOnlyPreview: boolean;
  setViewOnlyPreview: (value: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  authError: string | null;

  items: SheetItem[];
  itemsLoading: boolean;
  notes: NotepadBlock[];
  notesLoading: boolean;
  lists: SheetLists;
  presence: CollaboratorPresence[];

  textDisplayMode: TextDisplayMode;
  setTextDisplayMode: (mode: TextDisplayMode) => void;

  accessGrants: AccessGrant[];
  accessRequests: AccessRequest[];

  addSheetItem: (produto: string, dataHora: string, observacao?: string) => Promise<void>;
  updateSheetItemField: (
    itemId: string,
    field:
      | 'produto'
      | 'situacao'
      | 'dataHora'
      | 'material'
      | 'produtoPeca'
      | 'tamanho'
      | 'quantidade'
      | 'observacao',
    value: string
  ) => Promise<void>;
  batchUpdateSheetItemsField: (
    itemIds: string[],
    field:
      | 'produto'
      | 'situacao'
      | 'material'
      | 'produtoPeca'
      | 'tamanho'
      | 'quantidade'
      | 'observacao',
    value: string
  ) => Promise<void>;
  deleteSheetItem: (itemId: string) => Promise<void>;

  addNotepadBlock: (payload: {
    title: string;
    content: string;
    color?: NotepadColor;
    pinned?: boolean;
    linkedItemId?: string;
  }) => Promise<string | null>;
  updateNotepadBlock: (
    noteId: string,
    updates: Partial<Pick<NotepadBlock, 'title' | 'content' | 'color' | 'pinned' | 'linkedItemId'>>
  ) => Promise<void>;
  deleteNotepadBlock: (noteId: string) => Promise<void>;

  addMaterialOption: (name: string) => Promise<void>;
  removeMaterialOption: (name: string) => Promise<void>;
  addProductTypeOption: (name: string) => Promise<void>;
  removeProductTypeOption: (name: string) => Promise<void>;
  addSizeOption: (name: string) => Promise<void>;
  removeSizeOption: (name: string) => Promise<void>;
  addStatusOption: (name: string, color?: string) => Promise<void>;
  updateStatusColor: (name: string, color: string) => Promise<void>;
  removeStatusOption: (name: string) => Promise<void>;

  canUndo: boolean;
  canRedo: boolean;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  historyNotice: { message: string; canQuickUndo?: boolean } | null;
  dismissHistoryNotice: () => void;

  upsertAccessGrant: (email: string, displayName: string, role: AccessRole) => Promise<void>;
  removeAccessGrant: (emailKey: string) => Promise<void>;
  approveAccessRequest: (req: AccessRequest, role: AccessRole) => Promise<void>;
  dismissAccessRequest: (uid: string) => Promise<void>;

  setActiveItemPresence: (itemId: string) => void;
  seedInitialData: () => Promise<void>;
}

type EditableSheetField =
  | 'produto'
  | 'situacao'
  | 'dataHora'
  | 'material'
  | 'produtoPeca'
  | 'tamanho'
  | 'quantidade'
  | 'observacao';

type BatchUpdateChange = {
  itemId: string;
  oldValue: string;
  newValue: string;
  oldStatusUpdatedAt: string;
  newStatusUpdatedAt: string;
};

type HistoryAction =
  | { type: 'create'; item: SheetItem }
  | { type: 'delete'; item: SheetItem }
  | {
      type: 'update';
      itemId: string;
      produtoLabel: string;
      field: EditableSheetField;
      oldValue: string;
      newValue: string;
      oldStatusUpdatedAt: string;
      newStatusUpdatedAt: string;
    }
  | {
      type: 'batchUpdate';
      field: EditableSheetField;
      changes: BatchUpdateChange[];
    };

const MAX_HISTORY = 40;

const SheetContext = createContext<SheetContextValue | null>(null);

const DEFAULT_LISTS: SheetLists = {
  materials: INITIAL_MATERIALS,
  productTypes: INITIAL_PRODUCT_TYPES,
  sizes: INITIAL_SIZES,
  statuses: INITIAL_STATUSES,
  statusColors: INITIAL_STATUS_COLORS,
  updatedByUid: '',
};

export function SheetProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [grantRole, setGrantRole] = useState<AccessRole | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);
  const [viewOnlyPreview, setViewOnlyPreview] = useState(false);

  const [items, setItems] = useState<SheetItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(true);
  const [notes, setNotes] = useState<NotepadBlock[]>([]);
  const [notesLoading, setNotesLoading] = useState(true);
  const [lists, setLists] = useState<SheetLists>(DEFAULT_LISTS);
  const [presence, setPresence] = useState<CollaboratorPresence[]>([]);
  const [textDisplayMode, setTextDisplayModeState] = useState<TextDisplayMode>('wrap');

  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);

  const [undoStack, setUndoStack] = useState<HistoryAction[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryAction[]>([]);
  const [historyNotice, setHistoryNotice] = useState<{
    message: string;
    canQuickUndo?: boolean;
  } | null>(null);

  const autoSeededRef = useRef(false);
  const requestSentRef = useRef<string | null>(null);
  const activeItemRef = useRef<string>('');
  const historyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const historyBusyRef = useRef(false);

  const showNotice = useCallback((message: string, canQuickUndo = false) => {
    if (historyTimerRef.current) {
      clearTimeout(historyTimerRef.current);
    }
    setHistoryNotice({ message, canQuickUndo });
    historyTimerRef.current = setTimeout(() => {
      setHistoryNotice(null);
      historyTimerRef.current = null;
    }, 4500);
  }, []);

  const dismissHistoryNotice = useCallback(() => {
    if (historyTimerRef.current) {
      clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }
    setHistoryNotice(null);
  }, []);

  // 1. Auth listener
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      setRoleLoading(false);
      setItemsLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setGrantRole(null);
        setRoleLoading(false);
        setItems([]);
        setItemsLoading(false);
        setNotes([]);
        setNotesLoading(false);
        setAccessGrants([]);
        setAccessRequests([]);
        setPresence([]);
        setUndoStack([]);
        setRedoStack([]);
        setHistoryNotice(null);
        setViewOnlyPreview(false);
        requestSentRef.current = null;
      }
    });
    return () => unsub();
  }, []);

  // Client-side per-user preference for long product name display (breakline vs marquee)
  useEffect(() => {
    if (!user?.uid) {
      setTextDisplayModeState('wrap');
      return;
    }
    try {
      const saved = window.localStorage.getItem(`sheet_pref_text_mode_${user.uid}`);
      if (saved === 'marquee' || saved === 'wrap') {
        setTextDisplayModeState(saved);
      } else {
        setTextDisplayModeState('wrap');
      }
    } catch {
      setTextDisplayModeState('wrap');
    }
  }, [user?.uid]);

  const setTextDisplayMode = useCallback(
    (mode: TextDisplayMode) => {
      setTextDisplayModeState(mode);
      if (!user?.uid) return;
      try {
        window.localStorage.setItem(`sheet_pref_text_mode_${user.uid}`, mode);
      } catch {
        // Ignore storage quota / privacy mode errors
      }
    },
    [user?.uid]
  );

  const userEmail = user?.email?.trim().toLowerCase() ?? '';
  const isAdmin = Boolean(user && user.emailVerified && userEmail === ADMIN_EMAIL);

  // 2. Role listener
  useEffect(() => {
    if (!authReady || !user || !userEmail || !db) {
      return;
    }

    if (isAdmin) {
      setGrantRole('both');
      setRoleLoading(false);
      return;
    }

    setRoleLoading(true);
    const grantPath = `access_grants/${userEmail}`;
    const unsub = onSnapshot(
      doc(db, 'access_grants', userEmail),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as AccessGrant;
          setGrantRole(data.role);
        } else {
          setGrantRole(null);
        }
        setRoleLoading(false);
      },
      (error) => {
        setRoleLoading(false);
        handleFirestoreError(error, OperationType.GET, grantPath);
      }
    );

    return () => unsub();
  }, [authReady, user, userEmail, isAdmin]);

  const effectiveRole: EffectiveRole = useMemo(() => {
    if (isAdmin) return 'admin';
    if (grantRole === 'both') return 'both';
    if (grantRole === 'editor') return 'editor';
    if (grantRole === 'viewer') return 'viewer';
    if (grantRole === 'revoked') return 'revoked';
    return 'pending';
  }, [isAdmin, grantRole]);

  const canView =
    effectiveRole === 'admin' ||
    effectiveRole === 'both' ||
    effectiveRole === 'editor' ||
    effectiveRole === 'viewer';

  const canEdit =
    !viewOnlyPreview &&
    (effectiveRole === 'admin' || effectiveRole === 'both' || effectiveRole === 'editor');

  // 3. Auto-register access request when signed-in user has no grant yet
  useEffect(() => {
    if (!authReady || !user || roleLoading || isAdmin || !db) return;
    if (effectiveRole !== 'pending') return;
    if (!user.emailVerified || !userEmail) return;
    if (requestSentRef.current === user.uid) return;

    requestSentRef.current = user.uid;
    const reqRef = doc(db, 'access_requests', user.uid);
    const reqPath = `access_requests/${user.uid}`;

    const ensureRequest = async () => {
      try {
        const snap = await getDoc(reqRef);
        if (!snap.exists()) {
          await setDoc(reqRef, {
            uid: user.uid,
            email: userEmail.slice(0, LIMITS.EMAIL_MAX),
            displayName: (user.displayName || userEmail.split('@')[0] || 'Usuário').slice(0, LIMITS.DISPLAY_NAME_MAX),
            photoURL: (user.photoURL || '').slice(0, LIMITS.PHOTO_URL_MAX),
            status: 'pending',
            requestedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, reqPath);
      }
    };

    void ensureRequest();
  }, [authReady, user, roleLoading, isAdmin, effectiveRole, userEmail]);

  // 4. Seed initial data from Markdown (idempotent)
  const seedInitialData = useCallback(async () => {
    if (!user || !db) return;
    const firestore = db;
    const displayName = (user.displayName || user.email || 'Administrador').slice(0, LIMITS.DISPLAY_NAME_MAX);
    try {
      const batch = writeBatch(firestore);
      for (const row of INITIAL_ROWS) {
        const itemRef = doc(firestore, 'sheet_items', row.id);
        batch.set(itemRef, {
          rowOrder: row.rowOrder,
          produto: row.produto.slice(0, LIMITS.PRODUTO_MAX),
          situacao: row.situacao.slice(0, LIMITS.SITUACAO_MAX),
          dataHora: row.dataHora.slice(0, LIMITS.DATA_HORA_MAX),
          statusUpdatedAt: row.statusUpdatedAt.slice(0, LIMITS.DATA_HORA_MAX),
          material: row.material.slice(0, LIMITS.MATERIAL_MAX),
          produtoPeca: row.produtoPeca.slice(0, LIMITS.PRODUTO_PECA_MAX),
          tamanho: row.tamanho.slice(0, LIMITS.TAMANHO_MAX),
          quantidade: row.quantidade.slice(0, LIMITS.QUANTIDADE_MAX),
          observacao: (row.observacao || '').slice(0, LIMITS.OBSERVACAO_MAX),
          createdByUid: user.uid,
          createdByName: displayName,
          updatedByUid: user.uid,
          updatedByName: displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const listsRef = doc(firestore, 'sheet_config', 'lists');
      batch.set(listsRef, {
        materials: INITIAL_MATERIALS,
        productTypes: INITIAL_PRODUCT_TYPES,
        sizes: INITIAL_SIZES,
        statuses: INITIAL_STATUSES,
        statusColors: INITIAL_STATUS_COLORS,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sheet_items');
    }
  }, [user]);

  // 5. Real-time listeners for sheet_items, notepad_blocks, sheet_config/lists, presence
  useEffect(() => {
    if (!authReady || !user || roleLoading || !canView || !db) {
      setItemsLoading(false);
      setNotesLoading(false);
      return;
    }
    const firestore = db;

    setItemsLoading(true);
    setNotesLoading(true);
    const itemsQuery = query(collection(firestore, 'sheet_items'), orderBy('rowOrder', 'asc'));

    const unsubItems = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const nextItems: SheetItem[] = snapshot.docs.map((d) => {
          const data = d.data() as Omit<SheetItem, 'id' | 'observacao'> & { observacao?: string };
          return {
            id: d.id,
            ...data,
            observacao: data.observacao ?? '',
          };
        });
        setItems(nextItems);
        setItemsLoading(false);

        if (isAdmin && nextItems.length === 0 && !autoSeededRef.current) {
          autoSeededRef.current = true;
          void seedInitialData();
        }
      },
      (error) => {
        setItemsLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'sheet_items');
      }
    );

    const notesQuery = query(collection(firestore, 'notepad_blocks'), orderBy('updatedAt', 'desc'));
    const unsubNotes = onSnapshot(
      notesQuery,
      (snapshot) => {
        const nextNotes: NotepadBlock[] = snapshot.docs
          .map((d) => {
            const data = d.data() as Omit<NotepadBlock, 'id'>;
            return {
              id: d.id,
              title: data.title ?? '',
              content: data.content ?? '',
              color: data.color ?? 'slate',
              pinned: Boolean(data.pinned),
              linkedItemId: data.linkedItemId ?? '',
              createdByUid: data.createdByUid ?? '',
              createdByName: data.createdByName ?? '',
              updatedByUid: data.updatedByUid ?? '',
              updatedByName: data.updatedByName ?? '',
              createdAt: data.createdAt,
              updatedAt: data.updatedAt,
            };
          })
          .sort((a, b) => Number(b.pinned) - Number(a.pinned));
        setNotes(nextNotes);
        setNotesLoading(false);
      },
      (error) => {
        setNotesLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'notepad_blocks');
      }
    );

    const unsubLists = onSnapshot(
      doc(firestore, 'sheet_config', 'lists'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SheetLists>;
          setLists({
            materials: data.materials ?? INITIAL_MATERIALS,
            productTypes: data.productTypes ?? INITIAL_PRODUCT_TYPES,
            sizes: data.sizes ?? INITIAL_SIZES,
            statuses: data.statuses ?? INITIAL_STATUSES,
            statusColors: data.statusColors ?? INITIAL_STATUS_COLORS,
            updatedByUid: data.updatedByUid ?? '',
            updatedAt: data.updatedAt,
          });
        } else if (isAdmin && !autoSeededRef.current) {
          setLists({
            materials: INITIAL_MATERIALS,
            productTypes: INITIAL_PRODUCT_TYPES,
            sizes: INITIAL_SIZES,
            statuses: INITIAL_STATUSES,
            statusColors: INITIAL_STATUS_COLORS,
            updatedByUid: user.uid,
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, 'sheet_config/lists');
      }
    );

    const unsubPresence = onSnapshot(
      collection(firestore, 'presence'),
      (snap) => {
        const nowSec = Math.floor(Date.now() / 1000);
        const active: CollaboratorPresence[] = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CollaboratorPresence, 'id'>),
          }))
          .filter((p) => !p.lastSeen || nowSec - p.lastSeen.seconds < 90);
        setPresence(active);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'presence');
      }
    );

    return () => {
      unsubItems();
      unsubNotes();
      unsubLists();
      unsubPresence();
    };
  }, [authReady, user, roleLoading, canView, isAdmin, seedInitialData]);

  // 6. Real-time presence heartbeat
  const publishPresence = useCallback(
    async (activeItemId: string) => {
      if (!user || !canView || !db) return;
      const presenceRef = doc(db, 'presence', user.uid);
      const displayName = (user.displayName || user.email?.split('@')[0] || 'Usuário').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );
      try {
        await setDoc(presenceRef, {
          uid: user.uid,
          displayName,
          activeItemId: activeItemId.slice(0, 128),
          lastSeen: serverTimestamp(),
        });
      } catch {
        // Silent heartbeat failure does not crash UI
      }
    },
    [user, canView]
  );

  useEffect(() => {
    if (!authReady || !user || !canView || !db) return;
    const firestore = db;
    void publishPresence(activeItemRef.current);
    const interval = setInterval(() => {
      void publishPresence(activeItemRef.current);
    }, 25000);

    const handleBeforeUnload = () => {
      void deleteDoc(doc(firestore, 'presence', user.uid)).catch(() => {});
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearInterval(interval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      void deleteDoc(doc(firestore, 'presence', user.uid)).catch(() => {});
    };
  }, [authReady, user, canView, publishPresence]);

  const setActiveItemPresence = useCallback(
    (itemId: string) => {
      activeItemRef.current = itemId;
      void publishPresence(itemId);
    },
    [publishPresence]
  );

  // 7. Admin listeners for access_grants & access_requests
  useEffect(() => {
    if (!authReady || !user || !isAdmin || !db) {
      setAccessGrants([]);
      setAccessRequests([]);
      return;
    }

    const unsubGrants = onSnapshot(
      collection(db, 'access_grants'),
      (snap) => {
        const rows: AccessGrant[] = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AccessGrant, 'id'>),
          }))
          .sort((a, b) => a.email.localeCompare(b.email));
        setAccessGrants(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'access_grants');
      }
    );

    const unsubRequests = onSnapshot(
      collection(db, 'access_requests'),
      (snap) => {
        const rows: AccessRequest[] = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AccessRequest, 'id'>),
          }))
          .filter((r) => r.status === 'pending');
        setAccessRequests(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'access_requests');
      }
    );

    return () => {
      unsubGrants();
      unsubRequests();
    };
  }, [authReady, user, isAdmin]);

  // 8. Auth actions (Google ONLY)
  const signInWithGoogle = useCallback(async () => {
    if (!auth) {
      setAuthError('Configuração do Firebase incompleta.');
      return;
    }
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Falha ao entrar com Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Não foi possível concluir o login com Google. Tente novamente.');
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    if (user && db) {
      await deleteDoc(doc(db, 'presence', user.uid)).catch(() => {});
    }
    if (auth) {
      await signOut(auth);
    }
  }, [user]);

  const pushHistory = useCallback((action: HistoryAction) => {
    setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), action]);
    setRedoStack([]);
  }, []);

  // 9. Sheet Item CRUD
  const addSheetItem = useCallback(
    async (produto: string, dataHora: string, observacao = '') => {
      if (!user || !canEdit || !db) return;
      const cleanProduto = produto.trim().slice(0, LIMITS.PRODUTO_MAX);
      if (!cleanProduto) return;

      const cleanDataHora = (dataHora.trim() || formatPtBrDateTime()).slice(0, LIMITS.DATA_HORA_MAX);
      const cleanObs = observacao.trim().slice(0, LIMITS.OBSERVACAO_MAX);
      const maxOrder = items.reduce((max, item) => Math.max(max, item.rowOrder || 1), 1);
      const nextOrder = maxOrder + 1;
      const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const displayName = (user.displayName || user.email || 'Colaborador').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );

      const snapshotItem: SheetItem = {
        id: newId,
        rowOrder: nextOrder,
        produto: cleanProduto,
        situacao: '',
        dataHora: cleanDataHora,
        statusUpdatedAt: '',
        material: '',
        produtoPeca: '',
        tamanho: '',
        quantidade: '',
        observacao: cleanObs,
        createdByUid: user.uid,
        createdByName: displayName,
        updatedByUid: user.uid,
        updatedByName: displayName,
      };

      try {
        await setDoc(doc(db, 'sheet_items', newId), {
          rowOrder: snapshotItem.rowOrder,
          produto: snapshotItem.produto,
          situacao: snapshotItem.situacao,
          dataHora: snapshotItem.dataHora,
          statusUpdatedAt: snapshotItem.statusUpdatedAt,
          material: snapshotItem.material,
          produtoPeca: snapshotItem.produtoPeca,
          tamanho: snapshotItem.tamanho,
          quantidade: snapshotItem.quantidade,
          observacao: snapshotItem.observacao,
          createdByUid: snapshotItem.createdByUid,
          createdByName: snapshotItem.createdByName,
          updatedByUid: snapshotItem.updatedByUid,
          updatedByName: snapshotItem.updatedByName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushHistory({ type: 'create', item: snapshotItem });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `sheet_items/${newId}`);
      }
    },
    [user, canEdit, items, pushHistory]
  );

  const updateSheetItemField = useCallback(
    async (itemId: string, field: EditableSheetField, value: string) => {
      if (!user || !canEdit || !db) return;
      const maxMap: Record<EditableSheetField, number> = {
        produto: LIMITS.PRODUTO_MAX,
        situacao: LIMITS.SITUACAO_MAX,
        dataHora: LIMITS.DATA_HORA_MAX,
        material: LIMITS.MATERIAL_MAX,
        produtoPeca: LIMITS.PRODUTO_PECA_MAX,
        tamanho: LIMITS.TAMANHO_MAX,
        quantidade: LIMITS.QUANTIDADE_MAX,
        observacao: LIMITS.OBSERVACAO_MAX,
      };
      const truncated = value.slice(0, maxMap[field]);
      if (field === 'produto' && !truncated.trim()) return;
      if (field === 'dataHora' && !truncated.trim()) return;

      const existing = items.find((i) => i.id === itemId);
      if (existing && (existing[field] ?? '') === truncated) return;

      const displayName = (user.displayName || user.email || 'Colaborador').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );

      const updates: Record<string, unknown> = {
        [field]: truncated,
        updatedByUid: user.uid,
        updatedByName: displayName,
        updatedAt: serverTimestamp(),
      };

      let nextStatusUpdatedAt = existing?.statusUpdatedAt || '';
      // Replicate VBA "Data e hora do status" behavior from "Como usar"
      if (field === 'situacao') {
        const upper = truncated.trim().toUpperCase();
        nextStatusUpdatedAt = upper === 'OK' || upper === 'FAZENDO' ? formatPtBrDateTime() : '';
        updates.statusUpdatedAt = nextStatusUpdatedAt;
      }

      try {
        await updateDoc(doc(db, 'sheet_items', itemId), updates);
        if (existing) {
          pushHistory({
            type: 'update',
            itemId,
            produtoLabel: existing.produto,
            field,
            oldValue: existing[field] ?? '',
            newValue: truncated,
            oldStatusUpdatedAt: existing.statusUpdatedAt || '',
            newStatusUpdatedAt: nextStatusUpdatedAt,
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `sheet_items/${itemId}`);
      }
    },
    [user, canEdit, items, pushHistory]
  );

  const deleteSheetItem = useCallback(
    async (itemId: string) => {
      if (!user || !canEdit || !db) return;
      const existing = items.find((i) => i.id === itemId);
      try {
        await deleteDoc(doc(db, 'sheet_items', itemId));
        if (existing) {
          pushHistory({ type: 'delete', item: existing });
          showNotice(`Linha "${existing.produto}" removida. Use Ctrl+Z para desfazer.`, true);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `sheet_items/${itemId}`);
      }
    },
    [user, canEdit, items, pushHistory, showNotice]
  );

  const batchUpdateSheetItemsField = useCallback(
    async (
      itemIds: string[],
      field:
        | 'produto'
        | 'situacao'
        | 'material'
        | 'produtoPeca'
        | 'tamanho'
        | 'quantidade'
        | 'observacao',
      value: string
    ) => {
      if (!user || !canEdit || !db || itemIds.length === 0) return;
      const maxMap: Record<typeof field, number> = {
        produto: LIMITS.PRODUTO_MAX,
        situacao: LIMITS.SITUACAO_MAX,
        material: LIMITS.MATERIAL_MAX,
        produtoPeca: LIMITS.PRODUTO_PECA_MAX,
        tamanho: LIMITS.TAMANHO_MAX,
        quantidade: LIMITS.QUANTIDADE_MAX,
        observacao: LIMITS.OBSERVACAO_MAX,
      };
      if (field === 'produto' && !value.trim()) return;

      const displayName = (user.displayName || user.email || 'Colaborador').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );
      const uniqueIds = Array.from(new Set(itemIds));
      const targetItems = uniqueIds
        .map((id) => items.find((i) => i.id === id))
        .filter((item): item is SheetItem => Boolean(item));

      const changes: BatchUpdateChange[] = [];
      for (const item of targetItems) {
        const resolved =
          field === 'quantidade'
            ? evaluateQuantityExpression(value, item.quantidade).slice(0, maxMap[field])
            : value.slice(0, maxMap[field]);
        if (item[field] === resolved) continue;
        let nextStatusUpdatedAt = item.statusUpdatedAt || '';
        if (field === 'situacao') {
          const upper = resolved.trim().toUpperCase();
          nextStatusUpdatedAt = upper === 'OK' || upper === 'FAZENDO' ? formatPtBrDateTime() : '';
        }
        changes.push({
          itemId: item.id,
          oldValue: item[field],
          newValue: resolved,
          oldStatusUpdatedAt: item.statusUpdatedAt || '',
          newStatusUpdatedAt: nextStatusUpdatedAt,
        });
      }

      if (changes.length === 0) return;

      try {
        for (let i = 0; i < changes.length; i += 450) {
          const chunk = changes.slice(i, i + 450);
          const batch = writeBatch(db);
          for (const ch of chunk) {
            const updates: Record<string, unknown> = {
              [field]: ch.newValue,
              updatedByUid: user.uid,
              updatedByName: displayName,
              updatedAt: serverTimestamp(),
            };
            if (field === 'situacao') {
              updates.statusUpdatedAt = ch.newStatusUpdatedAt;
            }
            batch.update(doc(db, 'sheet_items', ch.itemId), updates);
          }
          await batch.commit();
        }
        pushHistory({ type: 'batchUpdate', field, changes });
        showNotice(`${changes.length} ${changes.length === 1 ? 'item atualizado' : 'itens atualizados'} em lote.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'sheet_items');
      }
    },
    [user, canEdit, items, pushHistory, showNotice]
  );

  const undo = useCallback(async () => {
    if (!user || !canEdit || !db || historyBusyRef.current) return;
    const lastAction = undoStack[undoStack.length - 1];
    if (!lastAction) return;

    historyBusyRef.current = true;
    const displayName = (user.displayName || user.email || 'Colaborador').slice(
      0,
      LIMITS.DISPLAY_NAME_MAX
    );

    try {
      if (lastAction.type === 'create') {
        await deleteDoc(doc(db, 'sheet_items', lastAction.item.id));
        showNotice(`Adição de "${lastAction.item.produto}" desfeita.`);
      } else if (lastAction.type === 'delete') {
        const item = lastAction.item;
        await setDoc(doc(db, 'sheet_items', item.id), {
          rowOrder: item.rowOrder,
          produto: item.produto.slice(0, LIMITS.PRODUTO_MAX),
          situacao: item.situacao.slice(0, LIMITS.SITUACAO_MAX),
          dataHora: item.dataHora.slice(0, LIMITS.DATA_HORA_MAX),
          statusUpdatedAt: (item.statusUpdatedAt || '').slice(0, LIMITS.DATA_HORA_MAX),
          material: item.material.slice(0, LIMITS.MATERIAL_MAX),
          produtoPeca: item.produtoPeca.slice(0, LIMITS.PRODUTO_PECA_MAX),
          tamanho: item.tamanho.slice(0, LIMITS.TAMANHO_MAX),
          quantidade: item.quantidade.slice(0, LIMITS.QUANTIDADE_MAX),
          observacao: (item.observacao || '').slice(0, LIMITS.OBSERVACAO_MAX),
          createdByUid: user.uid,
          createdByName: (item.createdByName || displayName).slice(0, LIMITS.DISPLAY_NAME_MAX),
          updatedByUid: user.uid,
          updatedByName: displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showNotice(`Linha "${item.produto}" restaurada.`);
      } else if (lastAction.type === 'update') {
        const updates: Record<string, unknown> = {
          [lastAction.field]: lastAction.oldValue,
          updatedByUid: user.uid,
          updatedByName: displayName,
          updatedAt: serverTimestamp(),
        };
        if (lastAction.field === 'situacao') {
          updates.statusUpdatedAt = lastAction.oldStatusUpdatedAt;
        }
        await updateDoc(doc(db, 'sheet_items', lastAction.itemId), updates);
        showNotice(`Alteração em "${lastAction.produtoLabel}" desfeita.`);
      } else {
        for (let i = 0; i < lastAction.changes.length; i += 450) {
          const chunk = lastAction.changes.slice(i, i + 450);
          const batch = writeBatch(db);
          for (const ch of chunk) {
            const updates: Record<string, unknown> = {
              [lastAction.field]: ch.oldValue,
              updatedByUid: user.uid,
              updatedByName: displayName,
              updatedAt: serverTimestamp(),
            };
            if (lastAction.field === 'situacao') {
              updates.statusUpdatedAt = ch.oldStatusUpdatedAt;
            }
            batch.update(doc(db, 'sheet_items', ch.itemId), updates);
          }
          await batch.commit();
        }
        showNotice(`Edição em lote de ${lastAction.changes.length} itens desfeita.`);
      }

      setUndoStack((prev) => prev.slice(0, -1));
      setRedoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), lastAction]);
    } catch (error) {
      const op =
        lastAction.type === 'delete'
          ? OperationType.CREATE
          : lastAction.type === 'create'
            ? OperationType.DELETE
            : OperationType.UPDATE;
      const targetPath =
        lastAction.type === 'update'
          ? `sheet_items/${lastAction.itemId}`
          : lastAction.type === 'batchUpdate'
            ? 'sheet_items'
            : `sheet_items/${lastAction.item.id}`;
      handleFirestoreError(error, op, targetPath);
    } finally {
      historyBusyRef.current = false;
    }
  }, [user, canEdit, undoStack, showNotice]);

  const redo = useCallback(async () => {
    if (!user || !canEdit || !db || historyBusyRef.current) return;
    const nextAction = redoStack[redoStack.length - 1];
    if (!nextAction) return;

    historyBusyRef.current = true;
    const displayName = (user.displayName || user.email || 'Colaborador').slice(
      0,
      LIMITS.DISPLAY_NAME_MAX
    );

    try {
      if (nextAction.type === 'create') {
        const item = nextAction.item;
        await setDoc(doc(db, 'sheet_items', item.id), {
          rowOrder: item.rowOrder,
          produto: item.produto.slice(0, LIMITS.PRODUTO_MAX),
          situacao: item.situacao.slice(0, LIMITS.SITUACAO_MAX),
          dataHora: item.dataHora.slice(0, LIMITS.DATA_HORA_MAX),
          statusUpdatedAt: (item.statusUpdatedAt || '').slice(0, LIMITS.DATA_HORA_MAX),
          material: item.material.slice(0, LIMITS.MATERIAL_MAX),
          produtoPeca: item.produtoPeca.slice(0, LIMITS.PRODUTO_PECA_MAX),
          tamanho: item.tamanho.slice(0, LIMITS.TAMANHO_MAX),
          quantidade: item.quantidade.slice(0, LIMITS.QUANTIDADE_MAX),
          observacao: (item.observacao || '').slice(0, LIMITS.OBSERVACAO_MAX),
          createdByUid: user.uid,
          createdByName: (item.createdByName || displayName).slice(0, LIMITS.DISPLAY_NAME_MAX),
          updatedByUid: user.uid,
          updatedByName: displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showNotice(`Adição de "${item.produto}" refeita.`);
      } else if (nextAction.type === 'delete') {
        await deleteDoc(doc(db, 'sheet_items', nextAction.item.id));
        showNotice(`Exclusão de "${nextAction.item.produto}" refeita.`, true);
      } else if (nextAction.type === 'update') {
        const updates: Record<string, unknown> = {
          [nextAction.field]: nextAction.newValue,
          updatedByUid: user.uid,
          updatedByName: displayName,
          updatedAt: serverTimestamp(),
        };
        if (nextAction.field === 'situacao') {
          updates.statusUpdatedAt = nextAction.newStatusUpdatedAt;
        }
        await updateDoc(doc(db, 'sheet_items', nextAction.itemId), updates);
        showNotice(`Alteração em "${nextAction.produtoLabel}" refeita.`);
      } else {
        for (let i = 0; i < nextAction.changes.length; i += 450) {
          const chunk = nextAction.changes.slice(i, i + 450);
          const batch = writeBatch(db);
          for (const ch of chunk) {
            const updates: Record<string, unknown> = {
              [nextAction.field]: ch.newValue,
              updatedByUid: user.uid,
              updatedByName: displayName,
              updatedAt: serverTimestamp(),
            };
            if (nextAction.field === 'situacao') {
              updates.statusUpdatedAt = ch.newStatusUpdatedAt;
            }
            batch.update(doc(db, 'sheet_items', ch.itemId), updates);
          }
          await batch.commit();
        }
        showNotice(`Edição em lote de ${nextAction.changes.length} itens refeita.`);
      }

      setRedoStack((prev) => prev.slice(0, -1));
      setUndoStack((prev) => [...prev.slice(-(MAX_HISTORY - 1)), nextAction]);
    } catch (error) {
      const op =
        nextAction.type === 'create'
          ? OperationType.CREATE
          : nextAction.type === 'delete'
            ? OperationType.DELETE
            : OperationType.UPDATE;
      const targetPath =
        nextAction.type === 'update'
          ? `sheet_items/${nextAction.itemId}`
          : nextAction.type === 'batchUpdate'
            ? 'sheet_items'
            : `sheet_items/${nextAction.item.id}`;
      handleFirestoreError(error, op, targetPath);
    } finally {
      historyBusyRef.current = false;
    }
  }, [user, canEdit, redoStack, showNotice]);

  // 9b. Standalone Notepad Blocks CRUD
  const addNotepadBlock = useCallback(
    async (payload: {
      title: string;
      content: string;
      color?: NotepadColor;
      pinned?: boolean;
      linkedItemId?: string;
    }): Promise<string | null> => {
      if (!user || !canEdit || !db) return null;
      const cleanTitle = payload.title.trim().slice(0, LIMITS.NOTE_TITLE_MAX);
      const cleanContent = payload.content.trim().slice(0, LIMITS.NOTE_CONTENT_MAX);
      if (!cleanTitle && !cleanContent) return null;

      const noteId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const displayName = (user.displayName || user.email || 'Colaborador').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );
      const color: NotepadColor = payload.color ?? 'slate';
      const pinned = Boolean(payload.pinned);
      const cleanLinkedItemId = (payload.linkedItemId ?? '')
        .trim()
        .slice(0, LIMITS.LINKED_ITEM_ID_MAX);

      try {
        await setDoc(doc(db, 'notepad_blocks', noteId), {
          title: cleanTitle,
          content: cleanContent,
          color,
          pinned,
          ...(cleanLinkedItemId ? { linkedItemId: cleanLinkedItemId } : {}),
          createdByUid: user.uid,
          createdByName: displayName,
          updatedByUid: user.uid,
          updatedByName: displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return noteId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `notepad_blocks/${noteId}`);
        return null;
      }
    },
    [user, canEdit]
  );

  const updateNotepadBlock = useCallback(
    async (
      noteId: string,
      updates: Partial<Pick<NotepadBlock, 'title' | 'content' | 'color' | 'pinned' | 'linkedItemId'>>
    ) => {
      if (!user || !canEdit || !db) return;
      const existing = notes.find((n) => n.id === noteId);
      if (!existing) return;

      const nextTitle = (updates.title !== undefined ? updates.title : existing.title).slice(
        0,
        LIMITS.NOTE_TITLE_MAX
      );
      const nextContent = (
        updates.content !== undefined ? updates.content : existing.content
      ).slice(0, LIMITS.NOTE_CONTENT_MAX);
      if (!nextTitle.trim() && !nextContent.trim()) return;

      const displayName = (user.displayName || user.email || 'Colaborador').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );

      const firestoreUpdates: Record<string, unknown> = {
        updatedByUid: user.uid,
        updatedByName: displayName,
        updatedAt: serverTimestamp(),
      };
      if (updates.title !== undefined) firestoreUpdates.title = nextTitle;
      if (updates.content !== undefined) firestoreUpdates.content = nextContent;
      if (updates.color !== undefined) firestoreUpdates.color = updates.color;
      if (updates.pinned !== undefined) firestoreUpdates.pinned = updates.pinned;
      if (updates.linkedItemId !== undefined) {
        firestoreUpdates.linkedItemId = updates.linkedItemId
          .trim()
          .slice(0, LIMITS.LINKED_ITEM_ID_MAX);
      }

      try {
        await updateDoc(doc(db, 'notepad_blocks', noteId), firestoreUpdates);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notepad_blocks/${noteId}`);
      }
    },
    [user, canEdit, notes]
  );

  const deleteNotepadBlock = useCallback(
    async (noteId: string) => {
      if (!user || !canEdit || !db) return;
      try {
        await deleteDoc(doc(db, 'notepad_blocks', noteId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `notepad_blocks/${noteId}`);
      }
    },
    [user, canEdit]
  );

  // 10. Configurable Lists CRUD (Material, Produto/peça, Tamanho, Situação)
  const saveLists = useCallback(
    async (next: {
      materials: string[];
      productTypes: string[];
      sizes: string[];
      statuses: string[];
      statusColors: Record<string, string>;
    }) => {
      if (!user || !canEdit || !db) return;
      const listsRef = doc(db, 'sheet_config', 'lists');
      const trimmedColors: Record<string, string> = {};
      for (const [key, val] of Object.entries(next.statusColors).slice(0, LIMITS.STATUSES_LIST_MAX)) {
        if (/^#[0-9a-fA-F]{6}$/.test(val)) {
          trimmedColors[key] = val;
        }
      }
      const payload = {
        materials: next.materials.slice(0, LIMITS.MATERIALS_LIST_MAX),
        productTypes: next.productTypes.slice(0, LIMITS.PRODUCT_TYPES_LIST_MAX),
        sizes: next.sizes.slice(0, LIMITS.SIZES_LIST_MAX),
        statuses: next.statuses.slice(0, LIMITS.STATUSES_LIST_MAX),
        statusColors: trimmedColors,
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      };
      try {
        const snap = await getDoc(listsRef);
        if (snap.exists()) {
          await updateDoc(listsRef, payload);
        } else {
          await setDoc(listsRef, payload);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'sheet_config/lists');
      }
    },
    [user, canEdit]
  );

  const addMaterialOption = useCallback(
    async (name: string) => {
      const clean = name.trim().slice(0, LIMITS.MATERIAL_MAX);
      if (!clean) return;
      if (lists.materials.some((m) => m.toLowerCase() === clean.toLowerCase())) return;
      await saveLists({
        materials: [...lists.materials, clean],
        productTypes: lists.productTypes,
        sizes: lists.sizes,
        statuses: lists.statuses,
        statusColors: lists.statusColors,
      });
    },
    [lists, saveLists]
  );

  const removeMaterialOption = useCallback(
    async (name: string) => {
      await saveLists({
        materials: lists.materials.filter((m) => m !== name),
        productTypes: lists.productTypes,
        sizes: lists.sizes,
        statuses: lists.statuses,
        statusColors: lists.statusColors,
      });
    },
    [lists, saveLists]
  );

  const addProductTypeOption = useCallback(
    async (name: string) => {
      const clean = name.trim().slice(0, LIMITS.PRODUTO_PECA_MAX);
      if (!clean) return;
      if (lists.productTypes.some((p) => p.toLowerCase() === clean.toLowerCase())) return;
      await saveLists({
        materials: lists.materials,
        productTypes: [...lists.productTypes, clean],
        sizes: lists.sizes,
        statuses: lists.statuses,
        statusColors: lists.statusColors,
      });
    },
    [lists, saveLists]
  );

  const removeProductTypeOption = useCallback(
    async (name: string) => {
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes.filter((p) => p !== name),
        sizes: lists.sizes,
        statuses: lists.statuses,
        statusColors: lists.statusColors,
      });
    },
    [lists, saveLists]
  );

  const addSizeOption = useCallback(
    async (name: string) => {
      const clean = name.trim().slice(0, LIMITS.TAMANHO_MAX);
      if (!clean) return;
      if (lists.sizes.some((s) => s.toLowerCase() === clean.toLowerCase())) return;
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes,
        sizes: [...lists.sizes, clean],
        statuses: lists.statuses,
        statusColors: lists.statusColors,
      });
    },
    [lists, saveLists]
  );

  const removeSizeOption = useCallback(
    async (name: string) => {
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes,
        sizes: lists.sizes.filter((s) => s !== name),
        statuses: lists.statuses,
        statusColors: lists.statusColors,
      });
    },
    [lists, saveLists]
  );

  const addStatusOption = useCallback(
    async (name: string, color?: string) => {
      const clean = name.trim().toUpperCase().slice(0, LIMITS.SITUACAO_MAX);
      if (!clean) return;
      if (lists.statuses.some((s) => s.toUpperCase() === clean)) return;
      const validHex =
        color && /^#[0-9a-fA-F]{6}$/.test(color)
          ? color
          : INITIAL_STATUS_COLORS[clean] || '#93c5fd';
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes,
        sizes: lists.sizes,
        statuses: [...lists.statuses, clean],
        statusColors: {
          ...lists.statusColors,
          [clean]: validHex,
        },
      });
    },
    [lists, saveLists]
  );

  const updateStatusColor = useCallback(
    async (name: string, color: string) => {
      const clean = name.trim().toUpperCase();
      if (!clean || !/^#[0-9a-fA-F]{6}$/.test(color)) return;
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes,
        sizes: lists.sizes,
        statuses: lists.statuses,
        statusColors: {
          ...lists.statusColors,
          [clean]: color,
        },
      });
    },
    [lists, saveLists]
  );

  const removeStatusOption = useCallback(
    async (name: string) => {
      const nextColors = { ...lists.statusColors };
      delete nextColors[name];
      delete nextColors[name.toUpperCase()];
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes,
        sizes: lists.sizes,
        statuses: lists.statuses.filter((s) => s !== name),
        statusColors: nextColors,
      });
    },
    [lists, saveLists]
  );

  // 11. Admin Access Control CRUD
  const upsertAccessGrant = useCallback(
    async (email: string, displayName: string, role: AccessRole) => {
      if (!user || !isAdmin || !db) return;
      const emailKey = email.trim().toLowerCase().slice(0, LIMITS.EMAIL_MAX);
      if (!emailKey || emailKey === ADMIN_EMAIL) return;
      const cleanName = (displayName.trim() || emailKey.split('@')[0]).slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );
      const ref = doc(db, 'access_grants', emailKey);
      try {
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            displayName: cleanName,
            role,
            addedBy: user.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            email: emailKey,
            displayName: cleanName,
            role,
            addedBy: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `access_grants/${emailKey}`);
      }
    },
    [user, isAdmin]
  );

  const removeAccessGrant = useCallback(
    async (emailKey: string) => {
      if (!user || !isAdmin || !db) return;
      try {
        await deleteDoc(doc(db, 'access_grants', emailKey));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `access_grants/${emailKey}`);
      }
    },
    [user, isAdmin]
  );

  const approveAccessRequest = useCallback(
    async (req: AccessRequest, role: AccessRole) => {
      if (!user || !isAdmin || !db) return;
      await upsertAccessGrant(req.email, req.displayName, role);
      try {
        await updateDoc(doc(db, 'access_requests', req.uid), {
          status: 'reviewed',
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `access_requests/${req.uid}`);
      }
    },
    [user, isAdmin, upsertAccessGrant]
  );

  const dismissAccessRequest = useCallback(
    async (uid: string) => {
      if (!user || !isAdmin || !db) return;
      try {
        await deleteDoc(doc(db, 'access_requests', uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `access_requests/${uid}`);
      }
    },
    [user, isAdmin]
  );

  const value: SheetContextValue = {
    user,
    authReady,
    roleLoading,
    effectiveRole,
    isAdmin,
    canView,
    canEdit,
    viewOnlyPreview,
    setViewOnlyPreview,
    signInWithGoogle,
    signOutUser,
    authError,
    items,
    itemsLoading,
    notes,
    notesLoading,
    lists,
    presence,
    textDisplayMode,
    setTextDisplayMode,
    accessGrants,
    accessRequests,
    addSheetItem,
    updateSheetItemField,
    batchUpdateSheetItemsField,
    deleteSheetItem,
    addNotepadBlock,
    updateNotepadBlock,
    deleteNotepadBlock,
    addMaterialOption,
    removeMaterialOption,
    addProductTypeOption,
    removeProductTypeOption,
    addSizeOption,
    removeSizeOption,
    addStatusOption,
    updateStatusColor,
    removeStatusOption,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    undo,
    redo,
    historyNotice,
    dismissHistoryNotice,
    upsertAccessGrant,
    removeAccessGrant,
    approveAccessRequest,
    dismissAccessRequest,
    setActiveItemPresence,
    seedInitialData,
  };

  return <SheetContext.Provider value={value}>{children}</SheetContext.Provider>;
}

export function useSheet() {
  const ctx = useContext(SheetContext);
  if (!ctx) throw new Error('useSheet must be used inside SheetProvider');
  return ctx;
}
