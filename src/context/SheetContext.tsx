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
  type SheetItem,
  type SheetLists,
} from '../types/sheet';
import {
  formatPtBrDateTime,
  INITIAL_MATERIALS,
  INITIAL_PRODUCT_TYPES,
  INITIAL_ROWS,
  INITIAL_SIZES,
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
  lists: SheetLists;
  presence: CollaboratorPresence[];

  accessGrants: AccessGrant[];
  accessRequests: AccessRequest[];

  addSheetItem: (produto: string, dataHora: string) => Promise<void>;
  updateSheetItemField: (
    itemId: string,
    field: 'produto' | 'situacao' | 'dataHora' | 'material' | 'produtoPeca' | 'tamanho' | 'quantidade',
    value: string
  ) => Promise<void>;
  deleteSheetItem: (itemId: string) => Promise<void>;

  addMaterialOption: (name: string) => Promise<void>;
  removeMaterialOption: (name: string) => Promise<void>;
  addProductTypeOption: (name: string) => Promise<void>;
  removeProductTypeOption: (name: string) => Promise<void>;
  addSizeOption: (name: string) => Promise<void>;
  removeSizeOption: (name: string) => Promise<void>;
  addStatusOption: (name: string) => Promise<void>;
  removeStatusOption: (name: string) => Promise<void>;

  upsertAccessGrant: (email: string, displayName: string, role: AccessRole) => Promise<void>;
  removeAccessGrant: (emailKey: string) => Promise<void>;
  approveAccessRequest: (req: AccessRequest, role: AccessRole) => Promise<void>;
  dismissAccessRequest: (uid: string) => Promise<void>;

  setActiveItemPresence: (itemId: string) => void;
  seedInitialData: () => Promise<void>;
}

const SheetContext = createContext<SheetContextValue | null>(null);

const DEFAULT_LISTS: SheetLists = {
  materials: INITIAL_MATERIALS,
  productTypes: INITIAL_PRODUCT_TYPES,
  sizes: INITIAL_SIZES,
  statuses: INITIAL_STATUSES,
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
  const [lists, setLists] = useState<SheetLists>(DEFAULT_LISTS);
  const [presence, setPresence] = useState<CollaboratorPresence[]>([]);

  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);

  const autoSeededRef = useRef(false);
  const requestSentRef = useRef<string | null>(null);
  const activeItemRef = useRef<string>('');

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
        setAccessGrants([]);
        setAccessRequests([]);
        setPresence([]);
        setViewOnlyPreview(false);
        requestSentRef.current = null;
      }
    });
    return () => unsub();
  }, []);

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
        updatedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'sheet_items');
    }
  }, [user]);

  // 5. Real-time listeners for sheet_items, sheet_config/lists, presence
  useEffect(() => {
    if (!authReady || !user || roleLoading || !canView || !db) {
      setItemsLoading(false);
      return;
    }
    const firestore = db;

    setItemsLoading(true);
    const itemsQuery = query(collection(firestore, 'sheet_items'), orderBy('rowOrder', 'asc'));

    const unsubItems = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const nextItems: SheetItem[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SheetItem, 'id'>),
        }));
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
            updatedByUid: data.updatedByUid ?? '',
            updatedAt: data.updatedAt,
          });
        } else if (isAdmin && !autoSeededRef.current) {
          setLists({
            materials: INITIAL_MATERIALS,
            productTypes: INITIAL_PRODUCT_TYPES,
            sizes: INITIAL_SIZES,
            statuses: INITIAL_STATUSES,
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

  // 9. Sheet Item CRUD
  const addSheetItem = useCallback(
    async (produto: string, dataHora: string) => {
      if (!user || !canEdit || !db) return;
      const cleanProduto = produto.trim().slice(0, LIMITS.PRODUTO_MAX);
      if (!cleanProduto) return;

      const cleanDataHora = (dataHora.trim() || formatPtBrDateTime()).slice(0, LIMITS.DATA_HORA_MAX);
      const maxOrder = items.reduce((max, item) => Math.max(max, item.rowOrder || 1), 1);
      const nextOrder = maxOrder + 1;
      const newId = `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const displayName = (user.displayName || user.email || 'Colaborador').slice(
        0,
        LIMITS.DISPLAY_NAME_MAX
      );

      try {
        await setDoc(doc(db, 'sheet_items', newId), {
          rowOrder: nextOrder,
          produto: cleanProduto,
          situacao: '',
          dataHora: cleanDataHora,
          statusUpdatedAt: '',
          material: '',
          produtoPeca: '',
          tamanho: '',
          quantidade: '',
          createdByUid: user.uid,
          createdByName: displayName,
          updatedByUid: user.uid,
          updatedByName: displayName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `sheet_items/${newId}`);
      }
    },
    [user, canEdit, items]
  );

  const updateSheetItemField = useCallback(
    async (
      itemId: string,
      field: 'produto' | 'situacao' | 'dataHora' | 'material' | 'produtoPeca' | 'tamanho' | 'quantidade',
      value: string
    ) => {
      if (!user || !canEdit || !db) return;
      const maxMap: Record<typeof field, number> = {
        produto: LIMITS.PRODUTO_MAX,
        situacao: LIMITS.SITUACAO_MAX,
        dataHora: LIMITS.DATA_HORA_MAX,
        material: LIMITS.MATERIAL_MAX,
        produtoPeca: LIMITS.PRODUTO_PECA_MAX,
        tamanho: LIMITS.TAMANHO_MAX,
        quantidade: LIMITS.QUANTIDADE_MAX,
      };
      const truncated = value.slice(0, maxMap[field]);
      if (field === 'produto' && !truncated.trim()) return;
      if (field === 'dataHora' && !truncated.trim()) return;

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

      // Replicate VBA "Data e hora do status" behavior from "Como usar"
      if (field === 'situacao') {
        const upper = truncated.trim().toUpperCase();
        if (upper === 'OK' || upper === 'FAZENDO') {
          updates.statusUpdatedAt = formatPtBrDateTime();
        } else {
          updates.statusUpdatedAt = '';
        }
      }

      try {
        await updateDoc(doc(db, 'sheet_items', itemId), updates);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `sheet_items/${itemId}`);
      }
    },
    [user, canEdit]
  );

  const deleteSheetItem = useCallback(
    async (itemId: string) => {
      if (!user || !canEdit || !db) return;
      try {
        await deleteDoc(doc(db, 'sheet_items', itemId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `sheet_items/${itemId}`);
      }
    },
    [user, canEdit]
  );

  // 10. Configurable Lists CRUD (Material, Produto/peça, Tamanho, Situação)
  const saveLists = useCallback(
    async (next: { materials: string[]; productTypes: string[]; sizes: string[]; statuses: string[] }) => {
      if (!user || !canEdit || !db) return;
      const listsRef = doc(db, 'sheet_config', 'lists');
      const payload = {
        materials: next.materials.slice(0, LIMITS.MATERIALS_LIST_MAX),
        productTypes: next.productTypes.slice(0, LIMITS.PRODUCT_TYPES_LIST_MAX),
        sizes: next.sizes.slice(0, LIMITS.SIZES_LIST_MAX),
        statuses: next.statuses.slice(0, LIMITS.STATUSES_LIST_MAX),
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
      });
    },
    [lists, saveLists]
  );

  const addStatusOption = useCallback(
    async (name: string) => {
      const clean = name.trim().toUpperCase().slice(0, LIMITS.SITUACAO_MAX);
      if (!clean) return;
      if (lists.statuses.some((s) => s.toUpperCase() === clean)) return;
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes,
        sizes: lists.sizes,
        statuses: [...lists.statuses, clean],
      });
    },
    [lists, saveLists]
  );

  const removeStatusOption = useCallback(
    async (name: string) => {
      await saveLists({
        materials: lists.materials,
        productTypes: lists.productTypes,
        sizes: lists.sizes,
        statuses: lists.statuses.filter((s) => s !== name),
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
    lists,
    presence,
    accessGrants,
    accessRequests,
    addSheetItem,
    updateSheetItemField,
    deleteSheetItem,
    addMaterialOption,
    removeMaterialOption,
    addProductTypeOption,
    removeProductTypeOption,
    addSizeOption,
    removeSizeOption,
    addStatusOption,
    removeStatusOption,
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
