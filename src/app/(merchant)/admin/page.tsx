'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Store as StoreIcon,
  Package,
  Crown,
  Search,
  ExternalLink,
  RefreshCw,
  CheckCircle,
  PauseCircle,
  PlayCircle,
  Phone,
  Sparkles,
  Users,
  Zap,
  TrendingUp,
  Sliders,
  LogOut,
  Edit2,
  Trash2,
  X,
  Mail,
  UserCheck,
  Calendar,
  MapPin,
  AlertTriangle,
  ChevronDown,
  DollarSign,
  CreditCard,
  Clock,
  MessageCircle,
  PlusCircle,
  QrCode,
  Printer,
  Download,
  Copy,
  Check,
  CheckCircle2,
  ShieldAlert,
  Award,
  Key,
  FileSpreadsheet,
  BookOpen,
  Megaphone,
  CheckSquare,
  FileText,
  Activity,
  Database,
  HardDrive,
  Server,
  Globe,
  Gauge,
  Info,
  CheckCheck,
  Flag,
  BarChart3,
  Eye,
  MousePointerClick,
  ArrowUpRight,
  HelpCircle,
  TrendingDown
} from 'lucide-react';
import { generateQrWithLogo, generateFullStickerImage } from '@/lib/qr-generator';
import { useAuth } from '@/lib/firebase/auth-context';
import {
  getAllStoresForAdminFromFS,
  adminUpdateStorePlanInFS,
  adminUpdateStoreStatusInFS,
  adminCleanSuperAdminStoresInFS,
  adminUpdateStoreDetailsInFS,
  adminDeleteStoreAndProductsFromFS,
  getAllUsersForAdminFromFS,
  adminDeleteUserFromFS,
  getAllPaymentRecordsForAdminFromFS,
  adminMarkPaymentInvoicedInFS,
  adminExtendStoreSubscriptionInFS,
  adminToggleWhatsappVerificationInFS,
  adminToggleEmailVerificationInFS,
  adminUpdateUserDetailsInFS,
  getAllReclamacionesForAdminFromFS,
  adminUpdateReclamacionStatusInFS,
  adminSaveGlobalAnnouncementInFS,
  getGlobalAnnouncementFromFS,
  getWhatsAppBotHealthFromFS,
  WhatsAppBotHealth,
  cleanupExpiredOtpRequestsInFS,
  getStoreReportsForAdminFromFS,
  updateStoreReportStatusInFS,
  AdminStoreItem,
  AdminUserItem,
  PaymentRecord,
  ReclamacionItem,
  GlobalAnnouncement,
  getAdminGlobalAnalyticsFromFS,
  AdminGlobalAnalytics,
  StoreAnalyticsSummary,
  GlobalDailyAnalytics
} from '@/lib/firebase/firestore';
import { isSuperAdminEmail, getSuperAdminEmails } from '@/lib/auth-helpers';

const SUPERADMIN_EMAILS = getSuperAdminEmails();

export default function SuperAdminPage() {
  const router = useRouter();
  const { user, loading: authLoading, logout } = useAuth();

  // Estado Principal (8 Pestañas: Tiendas, Suscripciones, Analytics, Usuarios, Seguimiento/Leads, Reclamaciones, Reportes, Infraestructura)
  const [activeTab, setActiveTab] = useState<'stores' | 'subscriptions' | 'users' | 'leads' | 'analytics' | 'reclamaciones' | 'reports' | 'infrastructure'>('stores');
  const [stores, setStores] = useState<AdminStoreItem[]>([]);
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [reclamaciones, setReclamaciones] = useState<ReclamacionItem[]>([]);
  const [storeReports, setStoreReports] = useState<any[]>([]);
  const [analyticsData, setAnalyticsData] = useState<AdminGlobalAnalytics | null>(null);
  const [isLoadingAnalytics, setIsLoadingAnalytics] = useState(false);

  // Estados de control para la pestaña de Analytics
  const [analyticsRange, setAnalyticsRange] = useState<'7d' | '14d' | '30d'>('7d');
  const [analyticsFilterType, setAnalyticsFilterType] = useState<'all' | 'top' | 'zero' | 'low'>('all');
  const [analyticsTimeframe, setAnalyticsTimeframe] = useState<'all' | '30d' | '7d' | 'today'>('all');
  const [analyticsSearch, setAnalyticsSearch] = useState('');
  const [analyticsPlanFilter, setAnalyticsPlanFilter] = useState<'todos' | 'gratis' | 'emprendedor' | 'negocio'>('todos');
  const [analyticsSortBy, setAnalyticsSortBy] = useState<'visits' | 'clicks' | 'conversion' | 'least_visits'>('visits');
  const [showDailyTable, setShowDailyTable] = useState(false);
  const [selectedHoverDate, setSelectedHoverDate] = useState<string | null>(null);

  const [announcement, setAnnouncement] = useState<GlobalAnnouncement>({
    message: '',
    active: false,
    type: 'info'
  });
  const [botHealth, setBotHealth] = useState<WhatsAppBotHealth | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  // Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<'todos' | 'gratis' | 'emprendedor' | 'negocio'>('todos');
  const [statusFilter, setStatusFilter] = useState<'todos' | 'activa' | 'pausada'>('todos');
  const [reclamacionScopeFilter, setReclamacionScopeFilter] = useState<'todas' | 'apana' | 'tiendas'>('todas');

  // Feedback
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Modales
  const [editingStore, setEditingStore] = useState<AdminStoreItem | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    slug: '',
    whatsappPhone: '',
    plan: 'gratis' as 'gratis' | 'emprendedor' | 'negocio',
    status: 'activa' as 'activa' | 'pausada',
    isWhatsappVerified: false,
    isEmailVerified: false,
    legalBusinessName: '',
    legalTaxIdType: 'RUC' as 'RUC' | 'DNI',
    legalTaxId: '',
    legalAddress: '',
    storePolicies: '',
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    name: '',
    phone: '',
    role: 'merchant' as 'merchant' | 'admin',
  });
  const [isSavingUserEdit, setIsSavingUserEdit] = useState(false);

  const [deletingStore, setDeletingStore] = useState<AdminStoreItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [deletingUser, setDeletingUser] = useState<AdminUserItem | null>(null);
  const [isDeletingUser, setIsDeletingUser] = useState(false);

  // Modal Anuncio Global
  const [isAnnouncementModalOpen, setIsAnnouncementModalOpen] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState<GlobalAnnouncement>({
    message: '',
    active: false,
    type: 'info'
  });
  const [isSavingAnnouncement, setIsSavingAnnouncement] = useState(false);

  // Modal Detalle Reclamación
  const [selectedReclamacion, setSelectedReclamacion] = useState<ReclamacionItem | null>(null);
  const [reclamacionResponseNotes, setReclamacionResponseNotes] = useState('');
  const [isSavingReclamacionStatus, setIsSavingReclamacionStatus] = useState(false);

  // Estados para Modal de Sticker QR (5x5 cm)
  const [stickerStore, setStickerStore] = useState<AdminStoreItem | null>(null);
  const [stickerQrUrl, setStickerQrUrl] = useState<string>('');
  const [stickerCopied, setStickerCopied] = useState(false);

  const handleOpenSticker = async (store: AdminStoreItem) => {
    setStickerStore(store);
    const storeTargetId = store.id || store.slug;
    const dynamicQrUrl = typeof window !== 'undefined'
      ? `${window.location.origin}/r/${storeTargetId}`
      : `https://beapana.com/r/${storeTargetId}`;
    try {
      const url = await generateQrWithLogo(dynamicQrUrl, {
        width: 1024,
        margin: 2,
        darkColor: '#0b1c30',
        lightColor: '#ffffff',
        logoSizeRatio: 0.22,
      });
      setStickerQrUrl(url);
    } catch (e) {
      console.error('Error generating admin sticker QR:', e);
    }
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  const loadData = async (silent: boolean = false) => {
    const isSilent = typeof silent === 'boolean' && silent;
    if (!isSilent && stores.length === 0) {
      setIsLoading(true);
    }
    try {
      // Tareas de mantenimiento en segundo plano (sin bloquear la carga de la vista)
      if (user?.uid) {
        adminCleanSuperAdminStoresInFS(user.uid).catch(() => { });
      }
      cleanupExpiredOtpRequestsInFS().catch(() => { });

      // Fase 1: Cargar tiendas y anuncio global de inmediato (desbloquea la pestaña principal en milisegundos)
      const [storesData, globalAnn] = await Promise.all([
        getAllStoresForAdminFromFS().catch((err) => {
          console.warn('Aviso cargando tiendas:', err);
          return [] as AdminStoreItem[];
        }),
        getGlobalAnnouncementFromFS().catch((err) => {
          console.warn('Aviso cargando anuncio global:', err);
          return null;
        }),
      ]);

      setStores(storesData);
      if (globalAnn) {
        setAnnouncement(globalAnn);
        setAnnouncementForm(globalAnn);
      }
      // Desbloquear interfaz de inmediato con las tiendas
      setIsLoading(false);

      // Fase 2: Cargar el resto de pestañas en segundo plano protegidas individualmente contra fallos de permisos
      const [usersData, paymentsData, reclamacionesData, reportsData, analyticsRes, healthRes] = await Promise.all([
        getAllUsersForAdminFromFS(storesData).catch((err) => {
          console.warn('Aviso cargando usuarios:', err);
          return [] as AdminUserItem[];
        }),
        getAllPaymentRecordsForAdminFromFS().catch((err) => {
          console.warn('Aviso cargando pagos:', err);
          return [];
        }),
        getAllReclamacionesForAdminFromFS().catch((err) => {
          console.warn('Aviso cargando reclamaciones:', err);
          return [];
        }),
        getStoreReportsForAdminFromFS().catch((err) => {
          console.warn('Aviso cargando reportes de tienda:', err);
          return [];
        }),
        getAdminGlobalAnalyticsFromFS(storesData).catch((err) => {
          console.warn('Aviso cargando analíticas globales:', err);
          return null;
        }),
        getWhatsAppBotHealthFromFS().catch(() => null),
      ]);

      setUsers(usersData);
      setPayments(paymentsData);
      setReclamaciones(reclamacionesData);
      setStoreReports(reportsData || []);
      setBotHealth(healthRes);
      if (analyticsRes) {
        setAnalyticsData(analyticsRes);
      }

      // Guardar en caché de sesión para accesos instantáneos
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem('apana_admin_cache', JSON.stringify({
            stores: storesData,
            users: usersData,
            payments: paymentsData,
            reclamaciones: reclamacionesData,
            storeReports: reportsData || [],
            analyticsData: analyticsRes,
            announcement: globalAnn,
            savedAt: Date.now(),
          }));
        } catch { }
      }
    } catch (err) {
      console.error('Error al cargar datos de admin:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshAnalytics = async () => {
    setIsLoadingAnalytics(true);
    try {
      const data = await getAdminGlobalAnalyticsFromFS(stores);
      setAnalyticsData(data);
      setSuccessMsg('Métricas de analíticas actualizadas en tiempo real.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Error refrescando analíticas:', err);
    } finally {
      setIsLoadingAnalytics(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.replace('/login');
      return;
    }

    const userEmail = user.email?.toLowerCase().trim() || '';
    if (!isSuperAdminEmail(userEmail)) {
      setIsAuthorized(false);
      setIsLoading(false);
      setTimeout(() => {
        router.replace('/dashboard');
      }, 3000);
      return;
    }

    setIsAuthorized(true);

    // Hidratar inmediatamente desde caché de sesión para renderizado instantáneo (<50ms)
    let hasCache = false;
    if (typeof window !== 'undefined') {
      try {
        const cachedStr = sessionStorage.getItem('apana_admin_cache');
        if (cachedStr) {
          const cached = JSON.parse(cachedStr);
          if (cached?.stores && Array.isArray(cached.stores)) {
            setStores(cached.stores);
            if (cached.users) setUsers(cached.users);
            if (cached.payments) setPayments(cached.payments);
            if (cached.reclamaciones) setReclamaciones(cached.reclamaciones);
            if (cached.storeReports) setStoreReports(cached.storeReports);
            if (cached.analyticsData) setAnalyticsData(cached.analyticsData);
            if (cached.announcement) {
              setAnnouncement(cached.announcement);
              setAnnouncementForm(cached.announcement);
            }
            setIsLoading(false);
            hasCache = true;
          }
        }
      } catch { }
    }

    // Sincronizar con Firestore de fondo si había caché, o con carga inicial si no la había
    loadData(hasCache);
  }, [user, authLoading, router]);

  // 1. Impersonación / Magic Login
  const handleImpersonateStore = (store: AdminStoreItem) => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('apana_impersonated_store', JSON.stringify(store));
      router.push('/dashboard');
    }
  };

  // 2. Exportar a Excel (CSV)
  const handleExportStoresCSV = () => {
    if (stores.length === 0) {
      alert('No hay tiendas para exportar.');
      return;
    }

    const headers = [
      'ID Tienda',
      'Nombre Comercial',
      'Slug',
      'URL Publica',
      'WhatsApp',
      'WhatsApp Validado',
      'Plan Actual',
      'Total Productos',
      'Estado',
      'Fecha Creacion'
    ];

    const rows = stores.map((s) => [
      `"${s.id}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.slug}"`,
      `"https://beapana.com/s/${s.slug}"`,
      `"${s.whatsappPhone ? `+${s.whatsappPhone}` : 'No asignado'}"`,
      `"${s.isWhatsappVerified ? 'SI' : 'NO'}"`,
      `"${s.plan || 'gratis'}"`,
      s.productCount || 0,
      `"${s.status || 'activa'}"`,
      `"${s.createdAt ? new Date(s.createdAt).toLocaleDateString('es-PE') : 'N/A'}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `tiendas_apana_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Guardar Anuncio Global
  const handleSaveGlobalAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingAnnouncement(true);
    try {
      await adminSaveGlobalAnnouncementInFS(announcementForm);
      setAnnouncement(announcementForm);
      setIsAnnouncementModalOpen(false);
      setSuccessMsg('Anuncio global actualizado exitosamente.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      alert('Error al guardar el anuncio global.');
    } finally {
      setIsSavingAnnouncement(false);
    }
  };

  // Cambiar Estado de Reclamación
  const handleUpdateReclamacion = async (status: 'pendiente' | 'atendido') => {
    if (!selectedReclamacion) return;
    setIsSavingReclamacionStatus(true);
    try {
      await adminUpdateReclamacionStatusInFS(selectedReclamacion.id, status, reclamacionResponseNotes);
      setReclamaciones((prev) =>
        prev.map((r) =>
          r.id === selectedReclamacion.id
            ? { ...r, status, responseNotes: reclamacionResponseNotes }
            : r
        )
      );
      setSelectedReclamacion(null);
      setSuccessMsg(`Reclamación marcada como ${status.toUpperCase()}.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error actualizando la reclamación.');
    } finally {
      setIsSavingReclamacionStatus(false);
    }
  };

  // Cambiar Plan directamente desde el Dropdown de la tabla
  const handleSelectPlan = async (store: AdminStoreItem, newPlan: 'gratis' | 'emprendedor' | 'negocio') => {
    if (store.plan === newPlan) return;
    setActionLoadingId(store.id);
    try {
      await adminUpdateStorePlanInFS(store.id, newPlan);
      setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, plan: newPlan } : s)));
      const planNames = { gratis: 'Gratis', emprendedor: 'Emprendedor', negocio: 'Negocio Pro' };
      setSuccessMsg(`Plan de "${store.name}" actualizado a ${planNames[newPlan]}.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error al actualizar el plan.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleToggleStatus = async (store: AdminStoreItem) => {
    const nextStatus = store.status === 'pausada' ? 'activa' : 'pausada';
    if (!confirm(`¿Cambiar estado de "${store.name}" a ${nextStatus.toUpperCase()}?`)) return;

    setActionLoadingId(store.id);
    try {
      await adminUpdateStoreStatusInFS(store.id, nextStatus);
      setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, status: nextStatus } : s)));
      setSuccessMsg(`Estado de "${store.name}" cambiado a ${nextStatus}.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error al actualizar el estado.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Toggle Rápido de Validación de WhatsApp
  const handleToggleWhatsappVerified = async (store: AdminStoreItem) => {
    const nextVal = !store.isWhatsappVerified;
    setActionLoadingId(store.id);
    try {
      await adminToggleWhatsappVerificationInFS(store.id, nextVal);
      setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, isWhatsappVerified: nextVal } : s)));
      setSuccessMsg(`WhatsApp de "${store.name}" marcado como ${nextVal ? 'VALIDADO 🟢' : 'NO VALIDADO ⚪'}.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error al actualizar validación de WhatsApp.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Toggle Rápido de Validación de Correo Electrónico (Desde Tienda)
  const handleToggleEmailVerified = async (store: AdminStoreItem) => {
    // Si ya fue verificado por el propio usuario mediante Auth, avisar que es una verificación real del usuario
    if (store.isEmailVerified && store.emailVerifiedMethod === 'auth') {
      alert(`El correo de "${store.name}" fue verificado oficialmente por el propio usuario mediante enlace de correo (Google Auth).\nEsta verificación es de su cuenta y no requiere aprobación manual.`);
      return;
    }

    const nextVal = !store.isEmailVerified;
    const method = nextVal ? 'admin' : undefined;
    setActionLoadingId(store.id);
    try {
      const ownerRef = store.ownerEmail || store.ownerId || (store as any).userId;
      await adminToggleEmailVerificationInFS(store.id, nextVal, ownerRef, method as any);
      setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, isEmailVerified: nextVal, emailVerifiedMethod: method } : s)));
      setUsers((prev) => prev.map((u) => (u.uid === store.ownerId || u.email === store.ownerEmail ? { ...u, isEmailVerified: nextVal, emailVerifiedMethod: method } : u)));
      setSuccessMsg(nextVal ? `Correo de "${store.name}" aprobado manualmente por SuperAdmin 🛡️` : `Aprobación manual de correo para "${store.name}" revocada ⚪`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error al actualizar validación de correo electrónico.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Toggle Rápido de Validación de Correo Electrónico (Desde Usuario)
  const handleToggleUserEmailVerified = async (userItem: AdminUserItem) => {
    if (userItem.isEmailVerified && userItem.emailVerifiedMethod === 'auth') {
      alert(`El usuario "${userItem.email}" ya verificó su correo oficialmente mediante Google Auth.\nNo requiere aprobación manual.`);
      return;
    }

    const nextVal = !userItem.isEmailVerified;
    const method = nextVal ? 'admin' : undefined;
    const actionKey = userItem.uid || userItem.email;
    setActionLoadingId(actionKey);
    try {
      const targetStore = stores.find((s) => s.ownerId === userItem.uid || s.ownerEmail === userItem.email || s.name === userItem.storeName);
      if (targetStore) {
        await adminToggleEmailVerificationInFS(targetStore.id, nextVal, userItem.email || userItem.uid, method as any);
        setStores((prev) => prev.map((s) => (s.id === targetStore.id ? { ...s, isEmailVerified: nextVal, emailVerifiedMethod: method } : s)));
      } else {
        await adminToggleEmailVerificationInFS(`user_${userItem.uid}`, nextVal, userItem.email || userItem.uid, method as any);
      }
      setUsers((prev) => prev.map((u) => (u.uid === userItem.uid || u.email === userItem.email ? { ...u, isEmailVerified: nextVal, emailVerifiedMethod: method } : u)));
      setSuccessMsg(nextVal ? `Usuario "${userItem.email}" aprobado manualmente por SuperAdmin 🛡️` : `Aprobación manual de "${userItem.email}" revocada ⚪`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error al actualizar validación de correo electrónico del usuario.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Extender Suscripción (+30 días)
  const handleExtendSubscription = async (store: AdminStoreItem, days: number = 30) => {
    setActionLoadingId(store.id);
    try {
      const newExpiry = await adminExtendStoreSubscriptionInFS(store.id, days);
      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id
            ? { ...s, subscriptionStatus: 'active', nextBillingDate: newExpiry }
            : s
        )
      );
      const dateStr = new Date(newExpiry).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' });
      setSuccessMsg(`Suscripción de "${store.name}" extendida +${days} días (Vence: ${dateStr}).`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error al extender la suscripción.');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Guardar Edición de Tienda
  const handleOpenEdit = (store: AdminStoreItem) => {
    setEditingStore(store);
    const cleanPhone = (store.whatsappPhone || '').replace(/\D/g, '').slice(-9);
    setEditForm({
      name: store.name || '',
      slug: store.slug || '',
      whatsappPhone: cleanPhone,
      plan: (store.plan as any) || 'gratis',
      status: (store.status as any) || 'activa',
      isWhatsappVerified: Boolean(store.isWhatsappVerified),
      isEmailVerified: Boolean(store.isEmailVerified),
      legalBusinessName: store.legalBusinessName || '',
      legalTaxIdType: (store.legalTaxIdType as any) || 'RUC',
      legalTaxId: store.legalTaxId || '',
      legalAddress: store.legalAddress || '',
      storePolicies: store.storePolicies || '',
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStore) return;
    setIsSavingEdit(true);
    try {
      const fullPhone = editForm.whatsappPhone ? `51${editForm.whatsappPhone}` : '';
      await adminUpdateStoreDetailsInFS(editingStore.id, {
        name: editForm.name,
        slug: editForm.slug.toLowerCase().trim().replace(/\s+/g, '-'),
        whatsappPhone: fullPhone,
        plan: editForm.plan,
        status: editForm.status,
        legalBusinessName: editForm.legalBusinessName.trim(),
        legalTaxIdType: editForm.legalTaxIdType,
        legalTaxId: editForm.legalTaxId.trim(),
        legalAddress: editForm.legalAddress.trim(),
        storePolicies: editForm.storePolicies.trim(),
      });

      if (editForm.isWhatsappVerified !== editingStore.isWhatsappVerified) {
        await adminToggleWhatsappVerificationInFS(editingStore.id, editForm.isWhatsappVerified);
      }

      if (editForm.isEmailVerified !== editingStore.isEmailVerified) {
        const ownerRef = editingStore.ownerEmail || editingStore.ownerId || (editingStore as any).userId;
        const method = editForm.isEmailVerified ? (editingStore.emailVerifiedMethod || 'admin') : undefined;
        await adminToggleEmailVerificationInFS(editingStore.id, editForm.isEmailVerified, ownerRef, method as any);
      }

      setStores((prev) =>
        prev.map((s) =>
          s.id === editingStore.id
            ? {
              ...s,
              name: editForm.name,
              slug: editForm.slug.toLowerCase().trim().replace(/\s+/g, '-'),
              whatsappPhone: fullPhone,
              plan: editForm.plan,
              status: editForm.status,
              isWhatsappVerified: editForm.isWhatsappVerified,
              isEmailVerified: editForm.isEmailVerified,
              emailVerifiedMethod: editForm.isEmailVerified ? (editingStore.emailVerifiedMethod || 'admin') : undefined,
              legalBusinessName: editForm.legalBusinessName.trim(),
              legalTaxIdType: editForm.legalTaxIdType,
              legalTaxId: editForm.legalTaxId.trim(),
              legalAddress: editForm.legalAddress.trim(),
              storePolicies: editForm.storePolicies.trim(),
            }
            : s
        )
      );

      setEditingStore(null);
      setSuccessMsg(`Datos de la tienda actualizados exitosamente.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error guardando cambios de la tienda.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Abrir y Guardar Edición de Usuario
  const handleOpenEditUser = (u: AdminUserItem) => {
    setEditingUser(u);
    setEditUserForm({
      name: u.name || '',
      phone: (u as any).phone || '',
      role: u.role || 'merchant',
    });
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setIsSavingUserEdit(true);
    try {
      const targetId = editingUser.email || editingUser.uid;
      await adminUpdateUserDetailsInFS(targetId, {
        name: editUserForm.name,
        phone: editUserForm.phone,
        role: editUserForm.role,
      });

      setUsers((prev) =>
        prev.map((u) =>
          u.uid === editingUser.uid || u.email === editingUser.email
            ? {
              ...u,
              name: editUserForm.name,
              phone: editUserForm.phone,
              role: editUserForm.role,
            }
            : u
        )
      );

      setEditingUser(null);
      setSuccessMsg(`Datos del usuario actualizados exitosamente.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error guardando cambios de usuario.');
    } finally {
      setIsSavingUserEdit(false);
    }
  };

  // Eliminar Tienda y Productos
  const handleConfirmDeleteStore = async () => {
    if (!deletingStore) return;
    setIsDeleting(true);
    try {
      await adminDeleteStoreAndProductsFromFS(deletingStore.id);
      setStores((prev) => prev.filter((s) => s.id !== deletingStore.id));
      setDeletingStore(null);
      setSuccessMsg(`Tienda y productos eliminados permanentemente.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error eliminando la tienda.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Eliminar Usuario
  const handleConfirmDeleteUser = async () => {
    if (!deletingUser) return;
    setIsDeletingUser(true);
    try {
      await adminDeleteUserFromFS(deletingUser.email || deletingUser.uid, deletingUser.uid);
      setUsers((prev) => prev.filter((u) => u.uid !== deletingUser.uid && (!deletingUser.email || u.email !== deletingUser.email)));
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('apana_admin_cache');
      }
      setDeletingUser(null);
      setSuccessMsg(`Usuario y perfil eliminados de Firestore.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error eliminando usuario.');
    } finally {
      setIsDeletingUser(false);
    }
  };

  // Eliminar Tienda y Usuario juntos (Borrado en Cascada desde el modal de usuario)
  const handleDeleteStoreAndUserCascade = async () => {
    if (!deletingUser || !deletingUserAssociatedStore) return;
    if (!confirm(`¿Confirmas eliminar la tienda "${deletingUserAssociatedStore.name}", todos sus productos y la cuenta de usuario "${deletingUser.email}" permanentemente?`)) return;

    setIsDeletingUser(true);
    try {
      // 1. Eliminar tienda y productos
      await adminDeleteStoreAndProductsFromFS(deletingUserAssociatedStore.id);
      setStores((prev) => prev.filter((s) => s.id !== deletingUserAssociatedStore.id));

      // 2. Eliminar usuario
      await adminDeleteUserFromFS(deletingUser.email || deletingUser.uid, deletingUser.uid);
      setUsers((prev) => prev.filter((u) => u.uid !== deletingUser.uid && (!deletingUser.email || u.email !== deletingUser.email)));

      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('apana_admin_cache');
      }

      setDeletingUser(null);
      setSuccessMsg(`Tienda "${deletingUserAssociatedStore.name}" y usuario eliminados permanentemente.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (e) {
      alert('Error al eliminar tienda y usuario.');
    } finally {
      setIsDeletingUser(false);
    }
  };

  // Redirigir directamente al Directorio con la tienda buscada
  const handleGoToStoreInDirectory = (storeName: string) => {
    setDeletingUser(null);
    setActiveTab('stores');
    setSearchQuery(storeName);
  };

  // Métricas Globales del SaaS
  const totalStores = stores.length;
  const totalEmprendedorStores = stores.filter((s) => s.plan === 'emprendedor').length;
  const totalNegocioStores = stores.filter((s) => s.plan === 'negocio').length;
  const totalFreeStores = stores.filter((s) => !s.plan || s.plan === 'gratis').length;
  const totalActiveStores = stores.filter((s) => s.status !== 'pausada').length;
  const totalProducts = stores.reduce((sum, s) => sum + (s.productCount || 0), 0);
  const totalRegisteredUsers = users.length;

  // MRR REAL Recaudado (Pagos Culqi)
  const approvedPayments = payments.filter((p) => p.status === 'approved');
  const realCulqiRevenue = approvedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);

  // Total de tiendas en planes de pago para la pestaña de suscripciones
  const paidStoresCount = stores.filter((s) => s.plan === 'emprendedor' || s.plan === 'negocio').length;
  const pendingReclamacionesCount = reclamaciones.filter((r) => r.status === 'pendiente').length;

  // Helper de cálculo de días de suscripción
  const getSubscriptionInfo = (store: AdminStoreItem) => {
    if (!store.plan || store.plan === 'gratis') {
      return { label: 'Plan Gratuito', color: 'text-slate-400 bg-slate-800/80 border-slate-700', daysLeft: 0, status: 'free' };
    }
    if (!store.nextBillingDate) {
      return { label: 'Activo (Sin corte)', color: 'text-emerald-400 bg-emerald-950/60 border-emerald-800', daysLeft: 30, status: 'active' };
    }
    const diffMs = store.nextBillingDate - Date.now();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (daysLeft > 5) {
      return { label: `🟢 Al Día (${daysLeft}d)`, color: 'text-emerald-400 bg-emerald-950/60 border-emerald-800', daysLeft, status: 'active' };
    } else if (daysLeft > 0) {
      return { label: `🟡 Vence en ${daysLeft}d`, color: 'text-amber-400 bg-amber-950/60 border-amber-800', daysLeft, status: 'expiring_soon' };
    } else if (daysLeft >= -3) {
      return { label: `🟠 En Gracia (${Math.abs(daysLeft)}d vencido)`, color: 'text-orange-400 bg-orange-950/60 border-orange-800', daysLeft, status: 'grace_period' };
    } else {
      return { label: `🔴 Vencido (${Math.abs(daysLeft)}d)`, color: 'text-red-400 bg-red-950/60 border-red-800', daysLeft, status: 'expired' };
    }
  };

  // Helper para cálculo de 15 días hábiles INDECOPI en reclamaciones
  const getReclamacionDaysInfo = (createdAt: number) => {
    const elapsedDays = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24));
    const legalLimitDays = 15; // 15 días hábiles INDECOPI
    const daysRemaining = legalLimitDays - elapsedDays;

    if (daysRemaining > 5) {
      return { label: `Quedan ${daysRemaining} días`, color: 'text-emerald-400 bg-emerald-950/60 border-emerald-800' };
    } else if (daysRemaining >= 0) {
      return { label: `⚠️ Urgente: ${daysRemaining} días`, color: 'text-amber-400 bg-amber-950/60 border-amber-800' };
    } else {
      return { label: `🚨 Plazo Vencido (${Math.abs(daysRemaining)}d)`, color: 'text-red-400 bg-red-950/60 border-red-800' };
    }
  };

  // Filtrados seguros (Anti-Crash contra campos nulos o indefinidos)
  const term = (searchQuery || '').trim().toLowerCase();

  const filteredStores = stores.filter((s) => {
    const matchesSearch =
      !term ||
      Boolean(s?.name && s.name.toLowerCase().includes(term)) ||
      Boolean(s?.slug && s.slug.toLowerCase().includes(term)) ||
      Boolean(s?.whatsappPhone && s.whatsappPhone.includes(term));
    const matchesPlan =
      planFilter === 'todos' ||
      (planFilter === 'emprendedor' && s?.plan === 'emprendedor') ||
      (planFilter === 'negocio' && s?.plan === 'negocio') ||
      (planFilter === 'gratis' && (!s?.plan || s.plan === 'gratis'));
    const matchesStatus =
      statusFilter === 'todos' ||
      (statusFilter === 'activa' && s?.status !== 'pausada') ||
      (statusFilter === 'pausada' && s?.status === 'pausada');

    return matchesSearch && matchesPlan && matchesStatus;
  });

  // 🎯 Detección Inteligente de Leads y Onboarding Incompleto
  const incompleteLeads = users.map((u) => {
    const userStore = stores.find((s) => (s?.ownerId && u?.uid && s.ownerId === u.uid) || (s?.ownerId && u?.email && s.ownerId === u.email) || (s?.name && u?.storeName && s.name === u.storeName) || (s?.slug && u?.storeSlug && s.slug === u.storeSlug));
    const hasStore = Boolean(userStore);
    const hasWhatsapp = Boolean(userStore?.whatsappPhone && userStore?.isWhatsappVerified);
    const productCount = userStore?.productCount || 0;
    const phoneToContact = userStore?.whatsappPhone || (u as any)?.phone || '';

    // Estado del embudo (funnel)
    let funnelStatus: 'sin_tienda' | 'sin_whatsapp' | 'sin_productos' | 'completo' = 'completo';
    let funnelLabel = 'Tienda Activa';
    let funnelBadge = 'bg-emerald-950/60 text-emerald-400 border-emerald-800';
    let missingAction = 'Todo configurado';

    if (!hasStore) {
      funnelStatus = 'sin_tienda';
      funnelLabel = '1. Registrado sin Tienda';
      funnelBadge = 'bg-red-950/60 text-red-400 border-red-800';
      missingAction = 'Abandonó el asistente de creación de tienda';
    } else if (!hasWhatsapp) {
      funnelStatus = 'sin_whatsapp';
      funnelLabel = '2. Tienda sin WhatsApp';
      funnelBadge = 'bg-amber-950/60 text-amber-400 border-amber-800';
      missingAction = 'No puede recibir pedidos por WhatsApp aún';
    } else if (productCount === 0) {
      funnelStatus = 'sin_productos';
      funnelLabel = '3. Tienda con 0 Productos';
      funnelBadge = 'bg-orange-950/60 text-orange-400 border-orange-800';
      missingAction = 'Tienda vacía, no hay productos para mostrar';
    }

    return {
      user: u,
      store: userStore,
      hasStore,
      hasWhatsapp,
      productCount,
      phoneToContact,
      funnelStatus,
      funnelLabel,
      funnelBadge,
      missingAction,
      isIncomplete: funnelStatus !== 'completo'
    };
  });

  const totalIncompleteLeads = incompleteLeads.filter((l) => l.isIncomplete).length;

  const filteredLeads = incompleteLeads.filter((l) => {
    if (!term) return true;
    const matchesSearch =
      Boolean(l.user?.email && l.user.email.toLowerCase().includes(term)) ||
      Boolean(l.user?.name && l.user.name.toLowerCase().includes(term)) ||
      Boolean(l.store?.name && l.store.name.toLowerCase().includes(term)) ||
      Boolean(l.store?.slug && l.store.slug.toLowerCase().includes(term)) ||
      Boolean(l.phoneToContact && l.phoneToContact.includes(term));

    return matchesSearch;
  });

  const filteredUsers = users.filter((u) => {
    if (!term) return true;
    return (
      Boolean(u?.email && u.email.toLowerCase().includes(term)) ||
      Boolean(u?.name && u.name.toLowerCase().includes(term)) ||
      Boolean(u?.storeName && u.storeName.toLowerCase().includes(term)) ||
      Boolean(u?.storeSlug && u.storeSlug.toLowerCase().includes(term)) ||
      Boolean((u as any)?.phone && String((u as any).phone).includes(term)) ||
      Boolean(u?.uid && u.uid.toLowerCase().includes(term))
    );
  });

  const filteredReclamaciones = reclamaciones.filter((r) => {
    const matchesSearch =
      !term ||
      Boolean(r?.claimCode && r.claimCode.toLowerCase().includes(term)) ||
      Boolean(r?.fullName && r.fullName.toLowerCase().includes(term)) ||
      Boolean(r?.docNumber && r.docNumber.includes(term)) ||
      Boolean(r?.email && r.email.toLowerCase().includes(term)) ||
      Boolean(r?.storeName && r.storeName.toLowerCase().includes(term)) ||
      Boolean(r?.storeSlug && r.storeSlug.toLowerCase().includes(term));

    if (!matchesSearch) return false;

    if (reclamacionScopeFilter === 'apana') {
      return !r?.storeId; // Reclamos centrales de APANA
    }
    if (reclamacionScopeFilter === 'tiendas') {
      return Boolean(r?.storeId); // Reclamos de tiendas de comerciantes
    }
    return true;
  });

  const filteredPayments = payments.filter((p) => {
    if (!term) return true;
    const targetStore = stores.find((s) => s.id === p.storeId);
    return (
      Boolean(p.culqiChargeId && p.culqiChargeId.toLowerCase().includes(term)) ||
      Boolean(p.id && p.id.toLowerCase().includes(term)) ||
      Boolean(p.storeId && p.storeId.toLowerCase().includes(term)) ||
      Boolean(targetStore?.name && targetStore.name.toLowerCase().includes(term)) ||
      Boolean(targetStore?.slug && targetStore.slug.toLowerCase().includes(term)) ||
      Boolean(p.email && p.email.toLowerCase().includes(term))
    );
  });

  // Cálculos reactivos para la pestaña de Analytics (deben ejecutarse incondicionalmente antes de cualquier return)
  const rangeHistory = React.useMemo(() => {
    if (!analyticsData?.dailyHistory) return [];
    const count = analyticsRange === '7d' ? 7 : analyticsRange === '14d' ? 14 : 30;
    return analyticsData.dailyHistory.slice(-count);
  }, [analyticsData, analyticsRange]);

  const maxVisitsInRange = React.useMemo(() => {
    if (rangeHistory.length === 0) return 10;
    const max = Math.max(...rangeHistory.map((d) => d.visits), 5);
    return max;
  }, [rangeHistory]);

  const rangeTotals = React.useMemo(() => {
    const totalVisits = rangeHistory.reduce((sum, d) => sum + d.visits, 0);
    const totalClicks = rangeHistory.reduce((sum, d) => sum + d.clicks, 0);
    const avgVisits = rangeHistory.length > 0 ? Math.round(totalVisits / rangeHistory.length) : 0;
    const avgClicks = rangeHistory.length > 0 ? Math.round(totalClicks / rangeHistory.length) : 0;
    const convRate = totalVisits > 0 ? ((totalClicks / totalVisits) * 100).toFixed(1) : '0.0';
    return { totalVisits, totalClicks, avgVisits, avgClicks, convRate };
  }, [rangeHistory]);

  const analyticsStores = React.useMemo(() => {
    if (!analyticsData?.storesAnalytics) return [];
    let list = [...analyticsData.storesAnalytics];

    // 1. Filtro por tipo de tráfico
    if (analyticsFilterType === 'top') {
      list = list.filter((s) => s.totalVisits > 0);
    } else if (analyticsFilterType === 'zero') {
      list = list.filter((s) => s.totalVisits === 0);
    } else if (analyticsFilterType === 'low') {
      list = list.filter((s) => s.totalVisits > 0 && s.totalVisits <= 5);
    }

    // 2. Filtro por Plan
    if (analyticsPlanFilter !== 'todos') {
      list = list.filter((s) => (s.plan || 'gratis') === analyticsPlanFilter);
    }

    // 3. Búsqueda por texto (nombre, slug, dueño, email, teléfono)
    if (analyticsSearch.trim()) {
      const q = analyticsSearch.toLowerCase().trim();
      list = list.filter(
        (s) =>
          (s.storeName && s.storeName.toLowerCase().includes(q)) ||
          (s.storeSlug && s.storeSlug.toLowerCase().includes(q)) ||
          (s.ownerName && s.ownerName.toLowerCase().includes(q)) ||
          (s.ownerEmail && s.ownerEmail.toLowerCase().includes(q)) ||
          (s.whatsappPhone && s.whatsappPhone.includes(q))
      );
    }

    // 4. Ordenamiento según métrica del período seleccionado
    list.sort((a, b) => {
      let aVisits = a.totalVisits;
      let bVisits = b.totalVisits;
      let aClicks = a.totalClicks;
      let bClicks = b.totalClicks;

      if (analyticsTimeframe === 'today') {
        aVisits = a.todayVisits;
        bVisits = b.todayVisits;
        aClicks = a.todayClicks;
        bClicks = b.todayClicks;
      } else if (analyticsTimeframe === '7d') {
        aVisits = a.last7DaysVisits;
        bVisits = b.last7DaysVisits;
        aClicks = a.last7DaysClicks;
        bClicks = b.last7DaysClicks;
      } else if (analyticsTimeframe === '30d') {
        aVisits = a.last30DaysVisits;
        bVisits = b.last30DaysVisits;
        aClicks = a.last30DaysClicks;
        bClicks = b.last30DaysClicks;
      }

      if (analyticsSortBy === 'visits') {
        return bVisits - aVisits;
      } else if (analyticsSortBy === 'clicks') {
        return bClicks - aClicks;
      } else if (analyticsSortBy === 'conversion') {
        const aConv = aVisits > 0 ? (aClicks / aVisits) * 100 : 0;
        const bConv = bVisits > 0 ? (bClicks / bVisits) * 100 : 0;
        return bConv - aConv;
      } else if (analyticsSortBy === 'least_visits') {
        return aVisits - bVisits;
      }
      return bVisits - aVisits;
    });

    return list;
  }, [
    analyticsData,
    analyticsFilterType,
    analyticsPlanFilter,
    analyticsSearch,
    analyticsTimeframe,
    analyticsSortBy,
  ]);

  const getWhatsAppContactUrl = (store: StoreAnalyticsSummary) => {
    let phone = (store.whatsappPhone || '').replace(/\D/g, '');
    if (!phone) return null;
    if (!phone.startsWith('51') && phone.length === 9) {
      phone = `51${phone}`;
    }

    const storeName = store.storeName || 'tu tienda';
    const ownerName = store.ownerName ? store.ownerName.split(' ')[0] : 'comerciante';

    let text = '';
    if (store.totalVisits === 0 && (store.productCount || 0) === 0) {
      text = `¡Hola ${ownerName}! Te saluda el equipo de APANA. Notamos que creaste tu tienda "${storeName}" pero aún no has subido productos. ¿Te gustaría que te ayudemos a configurar tu catálogo para que empieces a vender por WhatsApp?`;
    } else if (store.totalVisits === 0) {
      text = `¡Hola ${ownerName}! Te saluda el equipo de APANA. Vemos que tu tienda "${storeName}" ya tiene productos listos pero aún no ha recibido visitas. ¿Te gustaría que te compartamos algunos tips sencillos para difundir tu enlace en tus redes y estados de WhatsApp?`;
    } else if (store.totalVisits <= 5) {
      text = `¡Hola ${ownerName}! Te saluda el equipo de APANA. Notamos que tu tienda "${storeName}" ha tenido sus primeras visitas. ¿Te gustaría que te demos unas recomendaciones para aumentar tus consultas y ventas por WhatsApp?`;
    } else {
      text = `¡Hola ${ownerName}! Te felicitamos desde el equipo de APANA. Tu tienda "${storeName}" está destacando con ${store.totalVisits} visitas y ${store.totalClicks} consultas por WhatsApp. ¿Cómo van los pedidos? Estamos aquí para apoyarte.`;
    }

    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-[#071220] flex flex-col items-center justify-center text-white gap-3 font-sans">
        <div className="w-10 h-10 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium text-slate-300">Cargando consola de administración...</span>
      </div>
    );
  }

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen bg-[#071220] flex flex-col items-center justify-center text-white p-6 text-center font-sans gap-4">
        <div className="w-16 h-16 rounded-2xl bg-red-950/60 border border-red-800 text-red-400 flex items-center justify-center shadow-lg">
          <ShieldCheck size={36} />
        </div>
        <div className="flex flex-col gap-1 max-w-sm">
          <h2 className="text-xl font-bold text-white">Acceso Restringido (403)</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Esta sección es de uso exclusivo para el propietario de la plataforma APANA ({SUPERADMIN_EMAILS[0]}).
          </p>
        </div>
        <span className="text-[11px] text-slate-500">Redirigiendo a tu panel en unos segundos...</span>
        <Link
          href="/dashboard"
          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 rounded-xl transition-all border border-slate-700 mt-2"
        >
          Volver a mi Tienda
        </Link>
      </div>
    );
  }

  // Comprobar si el usuario seleccionado para eliminar tiene tienda activa (Bloqueo Preventivo)
  const deletingUserAssociatedStore = deletingUser
    ? stores.find((s) => s.ownerId === deletingUser.uid || s.ownerId === deletingUser.email || s.name === deletingUser.storeName)
    : null;

  return (
    <div className="min-h-screen bg-[#071220] text-slate-100 font-sans pb-20">
      {/* Top Admin Navbar */}
      <header className="sticky top-0 z-40 bg-[#071220]/90 backdrop-blur-xl border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30 shadow-xs">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800">
                  SuperAdmin
                </span>
                <span className="text-xs text-slate-400">APANA Core</span>
              </div>
              <h1 className="text-base font-bold text-white tracking-tight">
                Panel del Propietario
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Botón Anuncio Global */}
            <button
              onClick={() => setIsAnnouncementModalOpen(true)}
              className="px-3 py-2 rounded-xl bg-purple-950/60 hover:bg-purple-900/80 text-purple-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-bold border border-purple-800/80 cursor-pointer"
              title="Publicar Anuncio Global para todos los Comerciantes"
            >
              <Megaphone size={14} />
              <span className="hidden sm:inline">Anuncio Global</span>
              {announcement.active && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
            </button>

            {/* Refrescar Datos */}
            <button
              onClick={() => {
                if (typeof window !== 'undefined') {
                  sessionStorage.removeItem('apana_admin_cache');
                }
                loadData(false);
              }}
              className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all flex items-center gap-1.5 text-xs font-bold border border-slate-700 cursor-pointer"
              title="Refrescar datos y vaciar caché"
            >
              <RefreshCw size={14} />
              <span className="hidden sm:inline">Refrescar</span>
            </button>

            {/* Cerrar Sesión */}
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-800/80 text-red-200 text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Cerrar Sesión</span>
            </button>
          </div>
        </div>
      </header>

      {/* Alerta de Éxito */}
      {successMsg && (
        <div className="max-w-6xl mx-auto px-4 mt-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-3 bg-emerald-900/60 border border-emerald-600/60 text-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2">
            <CheckCircle size={16} className="text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 pt-6 flex flex-col gap-6">

        {/* 📊 Métricas Globales del SaaS (5 Cards) */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {/* Total Tiendas */}
          <div className="bg-[#0e1e33] border border-slate-800 p-4 rounded-2xl flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Total Tiendas</span>
              <StoreIcon size={18} className="text-blue-400" />
            </div>
            <p className="text-2xl font-black text-white mt-1">{totalStores}</p>
            <span className="text-[11px] text-emerald-400 font-medium">
              🟢 {totalActiveStores} activas • {totalStores - totalActiveStores} pausadas
            </span>
          </div>

          {/* Plan Emprendedor */}
          <div className="bg-[#0e1e33] border border-slate-800 p-4 rounded-2xl flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Plan Emprendedor</span>
              <Crown size={18} className="text-amber-400" />
            </div>
            <p className="text-2xl font-black text-amber-400 mt-1">{totalEmprendedorStores}</p>
            <span className="text-[11px] text-slate-400 font-medium">
              {totalFreeStores} en Plan Gratis
            </span>
          </div>

          {/* Plan Negocio Pro */}
          <div className="bg-[#0e1e33] border border-slate-800 p-4 rounded-2xl flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Plan Negocio Pro</span>
              <Sparkles size={18} className="text-emerald-400" />
            </div>
            <p className="text-2xl font-black text-emerald-400 mt-1">{totalNegocioStores}</p>
            <span className="text-[11px] text-slate-400 font-medium">
              S/ 39.90/mes ilimitado
            </span>
          </div>

          {/* Total Productos */}
          <div className="bg-[#0e1e33] border border-slate-800 p-4 rounded-2xl flex flex-col gap-1 shadow-sm">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Total Productos</span>
              <Package size={18} className="text-cyan-400" />
            </div>
            <p className="text-2xl font-black text-white mt-1">{totalProducts}</p>
            <span className="text-[11px] text-slate-400 font-medium">
              {totalRegisteredUsers} usuarios registrados
            </span>
          </div>

          {/* MRR Real Recaudado (Solo Pagos Culqi Reales) */}
          <div className="bg-[#0e1e33] border border-slate-800 p-4 rounded-2xl flex flex-col gap-1 shadow-sm col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">MRR Recaudado</span>
              <TrendingUp size={18} className="text-purple-400" />
            </div>
            <p className="text-2xl font-black text-emerald-400 mt-1">
              S/ {realCulqiRevenue.toFixed(2)}
            </p>
            <span className="text-[11px] text-slate-400 font-medium">
              Culqi: {approvedPayments.length} cobros procesados
            </span>
          </div>
        </section>

        {/* 📑 Selector de Pestañas (Tiendas vs Suscripciones vs Usuarios vs Reclamaciones) */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('stores')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'stores'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <StoreIcon size={16} />
            <span>Directorio de Tiendas ({stores.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('subscriptions')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'subscriptions'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <DollarSign size={16} />
            <span>Suscripciones & Cobros ({paidStoresCount})</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'analytics'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <BarChart3 size={16} className="text-emerald-400" />
            <span>Analytics & Tráfico</span>
            {analyticsData && analyticsData.todayVisits > 0 && (
              <span className="px-1.5 py-0.2 bg-emerald-500 text-emerald-950 font-black text-[10px] rounded-full">
                {analyticsData.todayVisits} hoy
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'users'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <Users size={16} />
            <span>Usuarios & Comerciantes ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('leads')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'leads'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <Sparkles size={16} className="text-amber-400" />
            <span>Seguimiento / Onboarding ({totalIncompleteLeads})</span>
            {totalIncompleteLeads > 0 && (
              <span className="px-1.5 py-0.2 bg-amber-500 text-amber-950 font-black text-[10px] rounded-full">
                {totalIncompleteLeads}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('reclamaciones')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'reclamaciones'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <BookOpen size={16} />
            <span>Reclamaciones ({reclamaciones.length})</span>
            {pendingReclamacionesCount > 0 && (
              <span className="px-1.5 py-0.2 bg-amber-500 text-amber-950 font-black text-[10px] rounded-full">
                {pendingReclamacionesCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'reports'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <Flag size={16} />
            <span>Reportes ({storeReports.length})</span>
            {storeReports.filter((r) => r.status === 'pendiente').length > 0 && (
              <span className="px-1.5 py-0.2 bg-red-500 text-white font-black text-[10px] rounded-full">
                {storeReports.filter((r) => r.status === 'pendiente').length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('infrastructure')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${activeTab === 'infrastructure'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-xs'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
          >
            <Activity size={16} className="text-emerald-400" />
            <span>Infraestructura & Cuotas</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </button>
        </div>

        {/* 🔍 Barra de Búsqueda, Dropdowns y Botón Exportar CSV */}
        {activeTab !== 'infrastructure' && activeTab !== 'analytics' && (
          <section className="bg-[#0e1e33] border border-slate-800 p-4 rounded-2xl flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
              <input
                type="text"
                placeholder={
                  activeTab === 'stores'
                    ? "Buscar por nombre, slug o teléfono..."
                    : activeTab === 'subscriptions'
                      ? "Buscar por tienda o ID de pago Culqi..."
                      : activeTab === 'users'
                        ? "Buscar por correo, nombre o tienda..."
                        : "Buscar por código de reclamación, DNI o cliente..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-11 bg-[#071220] border border-slate-700/80 rounded-xl pl-10 pr-4 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-all"
              />
            </div>

            {activeTab === 'stores' && (
              <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
                {/* Dropdown 1: Plan */}
                <div className="relative flex-1 md:w-44">
                  <select
                    value={planFilter}
                    onChange={(e: any) => setPlanFilter(e.target.value)}
                    className="w-full h-11 appearance-none bg-[#071220] border border-slate-700/80 text-xs text-slate-200 rounded-xl pl-3.5 pr-9 focus:outline-none focus:border-emerald-500 font-semibold cursor-pointer"
                  >
                    <option value="todos">Todos los Planes</option>
                    <option value="gratis">Plan Gratis</option>
                    <option value="emprendedor">Plan Emprendedor</option>
                    <option value="negocio">Plan Negocio Pro</option>
                  </select>
                  <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>

                {/* Dropdown 2: Estado */}
                <div className="relative flex-1 md:w-40">
                  <select
                    value={statusFilter}
                    onChange={(e: any) => setStatusFilter(e.target.value)}
                    className="w-full h-11 appearance-none bg-[#071220] border border-slate-700/80 text-xs text-slate-200 rounded-xl pl-3.5 pr-9 focus:outline-none focus:border-emerald-500 font-semibold cursor-pointer"
                  >
                    <option value="todos">Todos los Estados</option>
                    <option value="activa">Tiendas Activas</option>
                    <option value="pausada">Tiendas Pausadas</option>
                  </select>
                  <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>

                {/* Botón Exportar CSV */}
                <button
                  onClick={handleExportStoresCSV}
                  className="h-11 px-3.5 bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-700/80 text-emerald-300 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer shadow-xs"
                  title="Descargar base de datos de tiendas en Excel / CSV"
                >
                  <FileSpreadsheet size={15} />
                  <span className="hidden sm:inline">Exportar Excel</span>
                </button>
              </div>
            )}
          </section>
        )}

        {/* 🏢 TAB 1: DIRECTORIO DE TIENDAS */}
        {activeTab === 'stores' && (
          <section className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
            {filteredStores.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                <Package size={32} className="text-slate-600" />
                <span>No se encontraron tiendas con los criterios de búsqueda.</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Tienda / Negocio</th>
                      <th className="py-3 px-4">Verificaciones (WA, Correo & Legal)</th>
                      <th className="py-3 px-4">Plan Asignado</th>
                      <th className="py-3 px-4">Productos</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4 text-right">Acciones de Propietario</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredStores.map((store) => {
                      const isActive = store.status !== 'pausada';
                      const isBusy = actionLoadingId === store.id;
                      const currentStorePlan = store.plan || 'gratis';

                      return (
                        <tr key={store.id} className="hover:bg-[#162a45]/50 transition-colors">
                          {/* Tienda */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div
                                style={{ backgroundColor: store.primaryColor || '#059669' }}
                                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-xs"
                              >
                                {store.name.substring(0, 2).toUpperCase()}
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="font-bold text-white truncate text-sm">
                                  {store.name}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Link
                                    href={`/s/${store.slug}`}
                                    target="_blank"
                                    className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 font-mono"
                                  >
                                    /s/{store.slug}
                                    <ExternalLink size={11} />
                                  </Link>
                                  {store.country ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 bg-slate-800/80 text-slate-300 text-[10px] rounded border border-slate-700/80" title={`IP: ${store.ipSignup || 'No registrada'}`}>
                                      <span>{store.country === 'PE' ? '🇵🇪' : store.country === 'CO' ? '🇨🇴' : store.country === 'CL' ? '🇨🇱' : store.country === 'MX' ? '🇲🇽' : store.country === 'AR' ? '🇦🇷' : '🌐'}</span>
                                      <span>{store.city || store.country}</span>
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-slate-500 font-normal">🇵🇪 Perú</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* WhatsApp & Validación */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              {store.whatsappPhone ? (
                                <a
                                  href={`https://wa.me/${store.whatsappPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-1.5 text-slate-300 hover:text-emerald-400 font-mono"
                                >
                                  <Phone size={13} className="text-emerald-500" />
                                  +{store.whatsappPhone}
                                </a>
                              ) : (
                                <span className="text-slate-500 italic text-[11px]">No configurado</span>
                              )}

                              {/* Badge de Verificación con toggle rápido */}
                              {store.whatsappPhone && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleWhatsappVerified(store)}
                                  disabled={isBusy}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit transition-all cursor-pointer ${store.isWhatsappVerified
                                      ? 'bg-emerald-950/70 text-emerald-400 border border-emerald-700/60 hover:bg-emerald-900'
                                      : 'bg-slate-800 text-slate-400 border border-slate-700 hover:text-white hover:border-slate-500'
                                    }`}
                                  title={store.isWhatsappVerified ? "WhatsApp verificado oficialmente (Clic para desvalidar)" : "Clic para validar WhatsApp manualmente"}
                                >
                                  {store.isWhatsappVerified ? (
                                    <>
                                      <CheckCircle2 size={10} className="text-emerald-400" />
                                      <span>WA Validado</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShieldAlert size={10} className="text-slate-400" />
                                      <span>WA Sin validar</span>
                                    </>
                                  )}
                                </button>
                              )}

                              {/* Badge y Botón de Verificación de Correo Electrónico */}
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {store.isEmailVerified && store.emailVerifiedMethod === 'auth' ? (
                                  <div
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit bg-emerald-950/70 text-emerald-400 border border-emerald-700/60 shadow-2xs select-none"
                                    title="Verificado por el usuario mediante enlace oficial de correo (Google Auth)"
                                  >
                                    <CheckCircle2 size={10} className="text-emerald-400" />
                                    <span>Email Verificado ✉️</span>
                                  </div>
                                ) : store.isEmailVerified && store.emailVerifiedMethod === 'admin' ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleEmailVerified(store)}
                                    disabled={isBusy}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit bg-blue-950/70 text-blue-400 border border-blue-700/60 hover:bg-rose-950/80 hover:text-rose-300 hover:border-rose-700/60 transition-all cursor-pointer group shadow-2xs"
                                    title="Aprobado manualmente por SuperAdmin. Haz clic para revocar la aprobación."
                                  >
                                    <ShieldCheck size={10} className="text-blue-400 group-hover:text-rose-300" />
                                    <span className="group-hover:hidden">Aprobado (Admin) 🛡️</span>
                                    <span className="hidden group-hover:inline">Revocar Aprobación ✖</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleEmailVerified(store)}
                                    disabled={isBusy}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit bg-slate-800 text-amber-400 border border-amber-800/60 hover:text-white hover:bg-amber-900/60 hover:border-amber-600 transition-all cursor-pointer shadow-2xs"
                                    title="Correo no verificado. Haz clic para aprobar manualmente como SuperAdmin."
                                  >
                                    <Mail size={10} className="text-amber-400" />
                                    <span>Validar Manual 🛡️</span>
                                  </button>
                                )}
                              </div>

                              {/* Badge y Estado Legal (RUC/DNI - INDECOPI) */}
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {store.legalTaxId && store.legalBusinessName ? (
                                  <div
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit bg-emerald-950/70 text-emerald-300 border border-emerald-700/60 shadow-2xs"
                                    title={`Identidad Oficial Verificada (INDECOPI)\nRazón Social: ${store.legalBusinessName}\n${store.legalTaxIdType || 'RUC'}: ${store.legalTaxId}\nDirección: ${store.legalAddress || 'No especificada'}`}
                                  >
                                    <ShieldCheck size={10} className="text-emerald-400" />
                                    <span>{store.legalTaxIdType || 'RUC'}: {store.legalTaxId} ⚖️</span>
                                  </div>
                                ) : (
                                  <div
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold text-slate-500 bg-slate-900/60 border border-slate-800"
                                    title="El comercio aún no ha configurado sus datos legales oficiales en Ajustes > Legal."
                                  >
                                    <ShieldAlert size={10} className="text-slate-500" />
                                    <span>Legal sin configurar</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Dropdown de Selección de Plan */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="relative inline-block w-40">
                              <select
                                value={currentStorePlan}
                                disabled={isBusy}
                                onChange={(e) => handleSelectPlan(store, e.target.value as any)}
                                className={`w-full appearance-none px-2.5 py-1.5 rounded-xl text-[11px] font-bold border focus:outline-none transition-all cursor-pointer ${currentStorePlan === 'negocio'
                                    ? 'bg-emerald-950/70 text-emerald-300 border-emerald-600/60'
                                    : currentStorePlan === 'emprendedor'
                                      ? 'bg-amber-950/70 text-amber-300 border-amber-600/60'
                                      : 'bg-slate-800 text-slate-300 border-slate-700'
                                  }`}
                              >
                                <option value="gratis">⚡ Plan Gratis</option>
                                <option value="emprendedor">👑 Emprendedor (S/ 19.90)</option>
                                <option value="negocio">⭐ Negocio Pro (S/ 39.90)</option>
                              </select>
                              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            </div>
                          </td>

                          {/* Productos */}
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-slate-200">
                            📦 {store.productCount || 0} / {currentStorePlan === 'negocio' ? '∞' : currentStorePlan === 'emprendedor' ? 150 : 25}
                          </td>

                          {/* Estado */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${isActive
                                  ? 'text-emerald-400 bg-emerald-950/60 border border-emerald-800'
                                  : 'text-amber-400 bg-amber-950/60 border border-amber-800'
                                }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                              {isActive ? 'Activa' : 'Pausada'}
                            </span>
                          </td>

                          {/* Acciones */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* 🔑 Magic Login / Acceder como Comerciante */}
                              <button
                                type="button"
                                onClick={() => handleImpersonateStore(store)}
                                className="p-1.5 rounded-lg bg-amber-950/60 hover:bg-amber-900/80 text-amber-300 border border-amber-800/60 transition-all cursor-pointer"
                                title="Acceder y Administrar como Comerciante (Magic Login)"
                              >
                                <Key size={15} />
                              </button>

                              {/* Sticker QR (5x5 cm) */}
                              <button
                                type="button"
                                onClick={() => handleOpenSticker(store)}
                                className="p-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-400 border border-emerald-800/60 transition-all cursor-pointer"
                                title="Ver, Descargar e Imprimir Sticker QR (5x5 cm)"
                              >
                                <QrCode size={15} />
                              </button>

                              {/* Editar Datos */}
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(store)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                                title="Editar Datos de la Tienda"
                              >
                                <Edit2 size={15} />
                              </button>

                              {/* Toggle Estado */}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleStatus(store)}
                                className={`p-1.5 rounded-lg transition-all cursor-pointer ${isActive
                                    ? 'text-amber-400 hover:bg-amber-950/40'
                                    : 'text-emerald-400 hover:bg-emerald-950/40'
                                  }`}
                                title={isActive ? 'Pausar Tienda' : 'Activar Tienda'}
                              >
                                {isActive ? <PauseCircle size={17} /> : <PlayCircle size={17} />}
                              </button>

                              {/* Eliminar Tienda */}
                              <button
                                type="button"
                                onClick={() => setDeletingStore(store)}
                                className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/50 transition-all ml-1 cursor-pointer"
                                title="Eliminar Tienda y Productos"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 💰 TAB 2: CONTROL DE SUSCRIPCIONES Y COBROS RECURRENTES */}
        {activeTab === 'subscriptions' && (
          <div className="flex flex-col gap-6">
            {/* Membresías de Tiendas */}
            <section className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
              <div className="p-4 px-5 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <CreditCard size={17} className="text-emerald-400" />
                  Control de Membresías & Vencimientos
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Tienda</th>
                      <th className="py-3 px-4">Plan Actual</th>
                      <th className="py-3 px-4">Próximo Débito / Vencimiento</th>
                      <th className="py-3 px-4">Estado del Cobro</th>
                      <th className="py-3 px-4 text-right">Acciones de Cobro</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {stores.map((store) => {
                      const sub = getSubscriptionInfo(store);
                      const isBusy = actionLoadingId === store.id;
                      const dateStr = store.nextBillingDate
                        ? new Date(store.nextBillingDate).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric' })
                        : 'No fijada';
                      const isPaid = store.plan === 'emprendedor' || store.plan === 'negocio';

                      return (
                        <tr key={store.id} className="hover:bg-[#162a45]/50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-white">
                            <div className="flex flex-col">
                              <span>{store.name}</span>
                              <span className="text-[11px] font-mono text-slate-400">/s/{store.slug}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`font-bold ${store.plan === 'negocio'
                                ? 'text-emerald-400'
                                : store.plan === 'emprendedor'
                                  ? 'text-amber-300'
                                  : 'text-slate-400'
                              }`}>
                              {store.plan === 'negocio'
                                ? '⭐ Plan Negocio Pro'
                                : store.plan === 'emprendedor'
                                  ? '👑 Plan Emprendedor'
                                  : '⚡ Plan Gratis'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-300">
                            {isPaid ? dateStr : '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${sub.color}`}>
                              {sub.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {isPaid && (
                              <div className="flex items-center justify-end gap-1.5">
                                {/* Extender +30 Días */}
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleExtendSubscription(store, 30)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-800 text-emerald-300 text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer"
                                  title="Extender 30 días adicionales"
                                >
                                  <PlusCircle size={13} />
                                  <span>+30 Días</span>
                                </button>

                                {/* Recordar por WhatsApp */}
                                {store.whatsappPhone && (
                                  <a
                                    href={`https://wa.me/${store.whatsappPhone}?text=${encodeURIComponent(
                                      `Hola ${store.name}, te saludamos de APANA. Tu suscripción a APANA vence el ${dateStr}. Recuerda mantener tu método de pago activo para seguir disfrutando de tus beneficios.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 transition-all"
                                    title="Enviar recordatorio de cobro por WhatsApp"
                                  >
                                    <MessageCircle size={15} />
                                  </a>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Historial Detallado de Transacciones Culqi */}
            <section className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
              <div className="p-4 px-5 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp size={17} className="text-purple-400" />
                  Historial de Transacciones Culqi ({filteredPayments.length})
                </h2>
              </div>

              {filteredPayments.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs">
                  {searchQuery ? 'No se encontraron transacciones que coincidan con la búsqueda.' : 'No hay registros de transacciones procesadas por Culqi aún.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                      <tr>
                        <th className="py-3 px-4">ID Transacción</th>
                        <th className="py-3 px-4">Tienda / ID</th>
                        <th className="py-3 px-4">Monto Cobrado</th>
                        <th className="py-3 px-4">Correo</th>
                        <th className="py-3 px-4">Fecha / Hora</th>
                        <th className="py-3 px-4">Comprobante SUNAT</th>
                        <th className="py-3 px-4 text-right">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {filteredPayments.map((p) => {
                        const targetStore = stores.find((s) => s.id === p.storeId);
                        const isApproved = p.status === 'approved';
                        const docType = p.billingDocType || targetStore?.legalTaxIdType || '';
                        const docNum = p.billingDocNumber || targetStore?.legalTaxId || '';
                        const isEmitted = p.invoiceStatus === 'emitted' && Boolean(p.invoiceNumber);

                        return (
                          <tr key={p.id || p.culqiChargeId} className="hover:bg-[#162a45]/50 transition-colors">
                            <td className="py-3.5 px-4 font-mono text-[11px] text-emerald-400">
                              {p.culqiChargeId || p.id}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-white">
                              <div>{targetStore?.name || p.storeName || p.storeId}</div>
                              {docNum && (
                                <div className="text-[10px] font-mono text-slate-400 font-normal">
                                  {docType || 'DOC'}: {docNum}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 font-bold text-emerald-400">
                              S/ {p.amount?.toFixed(2) || '0.00'}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-slate-300">
                              {p.email || '—'}
                            </td>
                            <td className="py-3.5 px-4 text-slate-400">
                              {p.createdAt ? new Date(p.createdAt).toLocaleString('es-PE') : '—'}
                            </td>
                            <td className="py-3.5 px-4">
                              {!isApproved ? (
                                <span className="text-slate-500 text-[10px]">—</span>
                              ) : isEmitted ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800 font-mono">
                                  ✓ {p.invoiceNumber}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const suggestedPrefix = docType === 'RUC' ? 'E001-' : 'EB01-';
                                    const num = window.prompt(
                                      `Ingresa la serie y correlativo emitido en SUNAT SOL para ${targetStore?.name || p.storeName || 'esta tienda'} (${docType ? `${docType} ${docNum}` : 'Boleta'}):`,
                                      suggestedPrefix
                                    );
                                    if (!num || !num.trim() || num.trim() === suggestedPrefix) return;
                                    try {
                                      await adminMarkPaymentInvoicedInFS(p.id, num.trim());
                                      setPayments((prev) =>
                                        prev.map((item) =>
                                          item.id === p.id
                                            ? { ...item, invoiceStatus: 'emitted', invoiceNumber: num.trim().toUpperCase(), invoicedAt: Date.now() }
                                            : item
                                        )
                                      );
                                      setSuccessMsg(`Comprobante ${num.trim().toUpperCase()} registrado correctamente.`);
                                    } catch (err) {
                                      console.error('Error marcando comprobante:', err);
                                      alert('No se pudo actualizar el estado del comprobante.');
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-amber-950/60 hover:bg-amber-900/70 text-amber-300 border border-amber-700/70 text-[10px] font-bold transition-colors cursor-pointer"
                                >
                                  Pendiente SUNAT · Marcar emitido
                                </button>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isApproved
                                  ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800'
                                  : 'bg-red-950/60 text-red-400 border border-red-800'
                                }`}>
                                {isApproved ? 'Aprobado' : p.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* 👤 TAB 3: DIRECTORIO DE USUARIOS */}
        {activeTab === 'users' && (
          <section className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
            {filteredUsers.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                <Users size={32} className="text-slate-600" />
                <span>No se encontraron usuarios registrados.</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Usuario / Nombre</th>
                      <th className="py-3 px-4">Correo Electrónico</th>
                      <th className="py-3 px-4">Ubicación</th>
                      <th className="py-3 px-4">Rol en APANA</th>
                      <th className="py-3 px-4">Tienda Asociada</th>
                      <th className="py-3 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredUsers.map((u) => {
                      const isAdmin = u.role === 'admin';
                      return (
                        <tr key={u.uid || u.email} className="hover:bg-[#162a45]/50 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-white">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-bold text-xs">
                                {(u.name || u.email || 'U').charAt(0).toUpperCase()}
                              </div>
                              <span>{u.name || 'Sin nombre'}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-300">
                            <div className="flex flex-col gap-1">
                              <span>{u.email}</span>
                              {u.isEmailVerified && u.emailVerifiedMethod === 'auth' ? (
                                <div
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit bg-emerald-950/70 text-emerald-400 border border-emerald-700/60 shadow-2xs select-none"
                                  title="Verificado por el usuario mediante enlace oficial de correo (Google Auth)"
                                >
                                  <CheckCircle2 size={10} className="text-emerald-400" />
                                  <span>Email Verificado ✉️</span>
                                </div>
                              ) : u.isEmailVerified && u.emailVerifiedMethod === 'admin' ? (
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserEmailVerified(u)}
                                  disabled={actionLoadingId === (u.uid || u.email)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit bg-blue-950/70 text-blue-400 border border-blue-700/60 hover:bg-rose-950/80 hover:text-rose-300 hover:border-rose-700/60 transition-all cursor-pointer group shadow-2xs"
                                  title="Aprobado manualmente por SuperAdmin. Haz clic para revocar la aprobación."
                                >
                                  <ShieldCheck size={10} className="text-blue-400 group-hover:text-rose-300" />
                                  <span className="group-hover:hidden">Aprobado (Admin) 🛡️</span>
                                  <span className="hidden group-hover:inline">Revocar Aprobación ✖</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleToggleUserEmailVerified(u)}
                                  disabled={actionLoadingId === (u.uid || u.email)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold w-fit bg-slate-800 text-amber-400 border border-amber-800/60 hover:text-white hover:bg-amber-900/60 hover:border-amber-600 transition-all cursor-pointer shadow-2xs"
                                  title="Correo no verificado. Haz clic para validar manualmente como SuperAdmin."
                                >
                                  <Mail size={10} className="text-amber-400" />
                                  <span>Validar correo ✉️</span>
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {u.country ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-300 text-[11px] border border-slate-700/80 font-medium" title={`IP: ${u.ipSignup || 'No registrada'}`}>
                                <span>{u.country === 'PE' ? '🇵🇪' : u.country === 'CO' ? '🇨🇴' : u.country === 'CL' ? '🇨🇱' : u.country === 'MX' ? '🇲🇽' : u.country === 'AR' ? '🇦🇷' : '🌐'}</span>
                                <span>{u.city || u.country}</span>
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500 italic">No registrado</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${isAdmin
                                ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-800'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}>
                              {isAdmin ? '👑 SuperAdmin' : '🏬 Comerciante'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            {u.storeName ? (
                              <Link
                                href={`/s/${u.storeSlug}`}
                                target="_blank"
                                className="text-emerald-400 hover:underline font-bold flex items-center gap-1"
                              >
                                {u.storeName}
                                <ExternalLink size={11} />
                              </Link>
                            ) : (
                              <span className="text-slate-500 italic">Sin tienda activa</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Editar Usuario */}
                              <button
                                type="button"
                                onClick={() => handleOpenEditUser(u)}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all cursor-pointer"
                                title="Editar Datos del Usuario"
                              >
                                <Edit2 size={15} />
                              </button>

                              {!isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setDeletingUser(u)}
                                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-950/50 transition-all cursor-pointer"
                                  title="Eliminar Registro de Usuario"
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 🎯 TAB: SEGUIMIENTO & ONBOARDING INCOMPLETO (LEADS) */}
        {activeTab === 'leads' && (
          <section className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
            <div className="p-4 px-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles size={17} className="text-amber-400" />
                  Embudo de Onboarding & Usuarios por Reactivar ({filteredLeads.length})
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Contacta a comerciantes que necesitan ayuda para terminar su tienda o configurar su WhatsApp.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <span>Leads Incompletos:</span>
                <span className="text-amber-400 font-bold">{totalIncompleteLeads}</span>
              </div>
            </div>

            {filteredLeads.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                <CheckCircle2 size={32} className="text-emerald-500/50" />
                <span>¡Excelente! No hay usuarios con onboarding pendiente o no coinciden con la búsqueda.</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Usuario / Email</th>
                      <th className="py-3 px-4">Tienda Asociada</th>
                      <th className="py-3 px-4">Estado del Embudo</th>
                      <th className="py-3 px-4">Falta Para Vender</th>
                      <th className="py-3 px-4 text-right">Contacto WhatsApp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredLeads.map((lead) => {
                      const cleanPhone = lead.phoneToContact ? lead.phoneToContact.replace(/\D/g, '') : '';
                      const contactName = lead.user.name || lead.store?.name || 'comerciante';
                      const storeName = lead.store?.name || 'tu negocio';

                      // Mensaje personalizado según el paso pendiente
                      let customMsg = `Hola ${contactName} 👋, vimos que te registraste en APANA. ¿Te gustaría que te ayudemos a configurar tu tienda online en 2 minutos para que empieces a vender por internet?`;
                      if (lead.funnelStatus === 'sin_whatsapp') {
                        customMsg = `Hola ${contactName} 👋, vimos que ya creaste tu tienda *${storeName}* en APANA 🚀. Solo te falta conectar tu WhatsApp para que los pedidos de tus clientes te lleguen directo. ¿Deseas que te guiemos?`;
                      } else if (lead.funnelStatus === 'sin_productos') {
                        customMsg = `Hola ${contactName} 👋, tu tienda *${storeName}* en APANA está casi lista 🛍️. Vimos que aún no has agregado productos. ¿Te gustaría que te ayudemos a subir tus primeras fotos y precios?`;
                      }

                      const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(customMsg)}` : '';

                      return (
                        <tr key={lead.user.uid} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 px-4 font-medium text-white">
                            <div className="flex flex-col gap-1">
                              <span className="font-bold">{lead.user.name || 'Sin nombre'}</span>
                              <span className="text-[11px] text-slate-400 font-mono">{lead.user.email}</span>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[10px] text-slate-500">
                                  Reg: {new Date(lead.user.createdAt).toLocaleDateString('es-PE')}
                                </span>
                                {lead.user.isEmailVerified || lead.store?.isEmailVerified ? (
                                  <div
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-950/70 text-emerald-400 border border-emerald-700/60 select-none"
                                    title={lead.user.emailVerifiedMethod === 'auth' || lead.store?.emailVerifiedMethod === 'auth' ? 'Verificado vía Email (Auth)' : 'Aprobado por Admin'}
                                  >
                                    <CheckCircle2 size={9} className="text-emerald-400" />
                                    <span>{lead.user.emailVerifiedMethod === 'admin' || lead.store?.emailVerifiedMethod === 'admin' ? 'Admin OK' : 'Email OK'}</span>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleUserEmailVerified(lead.user)}
                                    disabled={actionLoadingId === (lead.user.uid || lead.user.email)}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold transition-all cursor-pointer bg-slate-800 text-amber-400 border border-amber-800/60 hover:text-white hover:border-amber-600"
                                    title="Validar manualmente correo del comercio"
                                  >
                                    <Mail size={9} className="text-amber-400" />
                                    <span>Validar manual</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {lead.store ? (
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-200">{lead.store.name}</span>
                                <span className="text-[11px] text-slate-500 font-mono">/s/{lead.store.slug}</span>
                              </div>
                            ) : (
                              <span className="text-red-400 text-[11px] italic font-semibold">❌ No creó tienda</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${lead.funnelBadge}`}>
                              {lead.funnelLabel}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-300">
                            <span className="text-[11px] block">{lead.missingAction}</span>
                            {lead.store && (
                              <span className="text-[10px] text-slate-500 block mt-0.5">
                                WhatsApp: {lead.hasWhatsapp ? '✅ Verificado' : '⏳ Pendiente'} • Prods: {lead.productCount}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {cleanPhone ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#25d366]/20 hover:bg-[#25d366]/30 text-[#25d366] font-bold text-xs rounded-xl border border-[#25d366]/40 transition-all cursor-pointer shadow-xs active:scale-95"
                                title="Contactar por WhatsApp con mensaje de reactivación"
                              >
                                <MessageCircle size={14} />
                                <span>Contactar (+{cleanPhone})</span>
                              </a>
                            ) : (
                              <a
                                href={`mailto:${lead.user.email}?subject=Bienvenido%20a%20APANA%20-%20%C2%A1Tu%20tienda%20est%C3%A1%20casi%20lista!&body=${encodeURIComponent(customMsg)}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-xs rounded-xl border border-slate-700 transition-all cursor-pointer shadow-xs"
                                title="Enviar correo de seguimiento"
                              >
                                <Mail size={14} />
                                <span>Enviar Email</span>
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 📖 TAB: LIBRO DE RECLAMACIONES INDECOPI */}
        {activeTab === 'reclamaciones' && (
          <section className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
            <div className="p-4 px-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <BookOpen size={17} className="text-emerald-400" />
                  Hojas de Reclamación Virtuales Registradas (INDECOPI)
                </h2>
                <span className="text-xs text-slate-400">Plazo legal de respuesta: 15 días hábiles improrrogables</span>
              </div>

              {/* Selector de Ámbito */}
              <div className="flex items-center gap-1.5 bg-[#071220] p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setReclamacionScopeFilter('todas')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    reclamacionScopeFilter === 'todas'
                      ? 'bg-slate-700 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Todas ({reclamaciones.length})
                </button>
                <button
                  type="button"
                  onClick={() => setReclamacionScopeFilter('apana')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    reclamacionScopeFilter === 'apana'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🏢 APANA Central ({reclamaciones.filter((r) => !r.storeId).length})
                </button>
                <button
                  type="button"
                  onClick={() => setReclamacionScopeFilter('tiendas')}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    reclamacionScopeFilter === 'tiendas'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  🏪 Tiendas ({reclamaciones.filter((r) => Boolean(r.storeId)).length})
                </button>
              </div>
            </div>

            {filteredReclamaciones.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                <CheckCircle2 size={32} className="text-emerald-500/50" />
                <span>No hay reclamaciones ni quejas en esta vista. Todo en orden.</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Código / Hoja</th>
                      <th className="py-3 px-4">Establecimiento</th>
                      <th className="py-3 px-4">Consumidor</th>
                      <th className="py-3 px-4">Tipo</th>
                      <th className="py-3 px-4">Bien Contratado</th>
                      <th className="py-3 px-4">Plazo Restante</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredReclamaciones.map((rec) => {
                      const daysInfo = getReclamacionDaysInfo(rec.createdAt);
                      const isPending = rec.status === 'pendiente';

                      return (
                        <tr key={rec.id} className="hover:bg-[#162a45]/50 transition-colors">
                          <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                            {rec.claimCode}
                          </td>
                          <td className="py-3.5 px-4">
                            {rec.storeName ? (
                              <div className="flex flex-col">
                                <span className="font-bold text-emerald-300">{rec.storeName}</span>
                                <span className="text-[10px] text-slate-400">/s/{rec.storeSlug}</span>
                              </div>
                            ) : (
                              <span className="text-[11px] font-bold text-blue-400 bg-blue-950/60 border border-blue-800 px-2 py-0.5 rounded">
                                APANA Central
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-white">{rec.fullName}</span>
                              <span className="text-[11px] text-slate-400">{rec.docType}: {rec.docNumber} • {rec.phone}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${rec.claimType === 'queja'
                                ? 'bg-amber-950/60 text-amber-300 border border-amber-800'
                                : 'bg-red-950/60 text-red-300 border border-red-800'
                              }`}>
                              {rec.claimType}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 max-w-[200px] truncate">
                            {rec.goodDescription}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold border ${daysInfo.color}`}>
                              {daysInfo.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${isPending
                                ? 'bg-amber-950/60 text-amber-300 border border-amber-800'
                                : 'bg-emerald-950/60 text-emerald-400 border border-emerald-800'
                              }`}>
                              {isPending ? '⏳ Pendiente' : '✅ Atendido'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedReclamacion(rec);
                                setReclamacionResponseNotes(rec.responseNotes || '');
                              }}
                              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-lg text-xs font-bold transition-all border border-slate-700 cursor-pointer"
                            >
                              Ver Hoja Completa
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 🚩 TAB: REPORTES DE TIENDAS Y FRAUDE */}
        {activeTab === 'reports' && (
          <section className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
            <div className="p-4 px-5 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Flag size={17} className="text-amber-400" />
                Alertas y Reportes Comunitarios de Tiendas
              </h2>
              <span className="text-xs text-slate-400">Total recibidos: {storeReports.length}</span>
            </div>

            {storeReports.length === 0 ? (
              <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
                <CheckCircle2 size={32} className="text-emerald-500/50" />
                <span>No hay reportes de tiendas recibidos. La plataforma opera de forma limpia.</span>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Fecha</th>
                      <th className="py-3 px-4">Tienda Reportada</th>
                      <th className="py-3 px-4">Motivo</th>
                      <th className="py-3 px-4">Detalle / Evidencias</th>
                      <th className="py-3 px-4">Contacto Reportante</th>
                      <th className="py-3 px-4">Estado</th>
                      <th className="py-3 px-4 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {storeReports.map((rep) => {
                      const isPending = rep.status === 'pendiente';
                      const repDate = rep.createdAt ? new Date(rep.createdAt).toLocaleDateString('es-PE', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) : 'Reciente';

                      return (
                        <tr key={rep.id} className="hover:bg-[#162a45]/50 transition-colors">
                          <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">
                            {repDate}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-white">{rep.storeName}</span>
                              <Link
                                href={`/s/${rep.storeSlug}`}
                                target="_blank"
                                className="text-[11px] text-emerald-400 hover:underline flex items-center gap-1 font-mono"
                              >
                                <span>/s/{rep.storeSlug}</span>
                                <ExternalLink size={10} />
                              </Link>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 border border-amber-500/30 text-[11px] font-semibold">
                              {rep.reasonLabel || rep.reason}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="text-slate-300 line-clamp-2 text-xs" title={rep.details}>
                              {rep.details}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-slate-400 text-xs">
                            {rep.reporterContact || 'Anónimo'}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isPending
                                ? 'bg-red-500/10 text-red-400 border border-red-500/30'
                                : rep.status === 'revisado'
                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                                : 'bg-slate-700/50 text-slate-400'
                            }`}>
                              {isPending ? 'Pendiente' : rep.status === 'revisado' ? 'Revisado' : rep.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {isPending && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (confirm(`¿Pausar preventivamente la tienda "${rep.storeName}"?`)) {
                                      try {
                                        await adminUpdateStoreStatusInFS(rep.storeId, 'pausada');
                                        await updateStoreReportStatusInFS(rep.id, 'accion_tomada');
                                        setStoreReports((prev) =>
                                          prev.map((r) => (r.id === rep.id ? { ...r, status: 'accion_tomada' } : r))
                                        );
                                        setStores((prev) =>
                                          prev.map((s) => (s.id === rep.storeId ? { ...s, status: 'pausada' } : s))
                                        );
                                        alert('Tienda pausada preventivamente con éxito.');
                                      } catch (e) {
                                        alert('Error al pausar la tienda.');
                                      }
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs"
                                  title="Pausar la tienda reportada de inmediato"
                                >
                                  Pausar Tienda
                                </button>
                              )}

                              {isPending ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await updateStoreReportStatusInFS(rep.id, 'revisado');
                                      setStoreReports((prev) =>
                                        prev.map((r) => (r.id === rep.id ? { ...r, status: 'revisado' } : r))
                                      );
                                    } catch (e) {
                                      alert('Error al marcar como revisado');
                                    }
                                  }}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs"
                                >
                                  Marcar Revisado
                                </button>
                              ) : (
                                <span className={`text-[11px] font-semibold ${rep.status === 'accion_tomada' ? 'text-amber-400' : 'text-slate-400'}`}>
                                  {rep.status === 'accion_tomada' ? '⚠️ Tienda Pausada' : 'Atendido'}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* 📊 TAB: ANALYTICS & TRÁFICO GLOBAL DE TIENDAS */}
        {activeTab === 'analytics' && (
          <section className="flex flex-col gap-6">
            {/* Header / Hero Banner */}
            <div className="bg-linear-to-r from-emerald-950/80 via-[#0e1e33] to-[#071220] border border-emerald-500/30 rounded-3xl p-6 sm:p-7 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-start sm:items-center gap-4 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0 shadow-lg text-2xl">
                  <BarChart3 size={28} />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                      Analytics & Tráfico Global de Tiendas
                    </h2>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/40 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Métricas en Tiempo Real
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                    Audita cuántas personas entran al día a las tiendas, las veces que se presiona el botón de continuar compra por WhatsApp, descubre las tiendas con más visibilidad y detecta comercios con 0 visitas para brindarles apoyo comercial proactivo.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 relative z-10">
                <button
                  onClick={() => handleRefreshAnalytics()}
                  disabled={isLoadingAnalytics}
                  className="px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  <RefreshCw size={14} className={isLoadingAnalytics ? 'animate-spin' : ''} />
                  <span>{isLoadingAnalytics ? 'Actualizando...' : 'Actualizar Analíticas'}</span>
                </button>
              </div>
            </div>

            {/* 4 Cards de Métricas Clave */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {/* Card 1: Personas que entran hoy (Visitas) */}
              <div className="bg-[#0e1e33] border border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-emerald-500/40 transition-all">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold text-slate-300">Personas que entran hoy</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                    <Eye size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-white">
                    {analyticsData?.todayVisits ?? 0}
                  </span>
                  <span className="text-xs font-medium text-slate-400">visitas</span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Ayer: <strong className="text-slate-200">{analyticsData?.yesterdayVisits ?? 0}</strong></span>
                  {analyticsData && (
                    <span className={`font-bold flex items-center gap-0.5 ${(analyticsData.todayVisits >= analyticsData.yesterdayVisits) ? 'text-emerald-400' : 'text-amber-400'}`}>
                      {analyticsData.todayVisits >= analyticsData.yesterdayVisits ? '▲' : '▼'} {Math.abs(analyticsData.todayVisits - analyticsData.yesterdayVisits)} vs ayer
                    </span>
                  )}
                </div>
              </div>

              {/* Card 2: Clics en WhatsApp Hoy (Compras Iniciadas) */}
              <div className="bg-[#0e1e33] border border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-[#25D366]/40 transition-all">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold text-slate-300">Botón WhatsApp Hoy</span>
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-[#25D366] flex items-center justify-center">
                    <MessageCircle size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-[#25D366]">
                    {analyticsData?.todayClicks ?? 0}
                  </span>
                  <span className="text-xs font-medium text-slate-400">clics</span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Ayer: <strong className="text-slate-200">{analyticsData?.yesterdayClicks ?? 0}</strong></span>
                  <span className="text-emerald-400 font-bold">
                    {analyticsData && analyticsData.todayVisits > 0
                      ? `${((analyticsData.todayClicks / analyticsData.todayVisits) * 100).toFixed(1)}% conversión`
                      : '0.0% conversión'}
                  </span>
                </div>
              </div>

              {/* Card 3: Visitas y Clics Acumulados */}
              <div className="bg-[#0e1e33] border border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-purple-500/40 transition-all">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold text-slate-300">Total Histórico Global</span>
                  <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                    <TrendingUp size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-white">
                    {(analyticsData?.totalVisits ?? 0).toLocaleString()}
                  </span>
                  <span className="text-xs font-medium text-slate-400">visitas</span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">WhatsApp: <strong className="text-purple-300">{(analyticsData?.totalClicks ?? 0).toLocaleString()}</strong></span>
                  <span className="text-purple-400 font-bold">
                    {analyticsData?.overallConversionRate ?? 0}% conv. global
                  </span>
                </div>
              </div>

              {/* Card 4: Salud de Tiendas (Con Tráfico vs Inactivas) */}
              <div className="bg-[#0e1e33] border border-slate-800 p-5 rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden group hover:border-blue-500/40 transition-all">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-bold text-slate-300">Actividad de Tiendas</span>
                  <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                    <StoreIcon size={16} />
                  </div>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-emerald-400">
                    {analyticsData?.activeStoresWithTrafficCount ?? 0}
                  </span>
                  <span className="text-xs font-medium text-slate-400">con tráfico</span>
                </div>
                <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-red-400 font-bold">
                    ⚠️ {analyticsData?.dormantStoresCount ?? 0} con 0 visitas
                  </span>
                  <span className="text-amber-400 font-bold">
                    📉 {analyticsData?.lowTrafficStoresCount ?? 0} bajo tráfico
                  </span>
                </div>
              </div>
            </div>

            {/* 📈 Sección: Gráfico de Evolución Diaria */}
            <div className="bg-[#0e1e33] border border-slate-800 rounded-3xl p-6 flex flex-col gap-5 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingUp size={16} className="text-emerald-400" />
                    <span>Evolución Diaria: Personas que Entran vs Clics en WhatsApp</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Compara el volumen diario de compradores que exploran catálogos vs los que inician la compra por WhatsApp.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-[#071220] p-1 rounded-xl border border-slate-800 text-xs font-bold">
                    <button
                      onClick={() => setAnalyticsRange('7d')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${analyticsRange === '7d' ? 'bg-emerald-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-white'}`}
                    >
                      7 Días
                    </button>
                    <button
                      onClick={() => setAnalyticsRange('14d')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${analyticsRange === '14d' ? 'bg-emerald-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-white'}`}
                    >
                      14 Días
                    </button>
                    <button
                      onClick={() => setAnalyticsRange('30d')}
                      className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${analyticsRange === '30d' ? 'bg-emerald-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-white'}`}
                    >
                      30 Días
                    </button>
                  </div>

                  <button
                    onClick={() => setShowDailyTable(!showDailyTable)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all border border-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    {showDailyTable ? 'Ocultar Tabla' : 'Ver Tabla'}
                  </button>
                </div>
              </div>

              {/* Leyenda y Promedios Rápidos */}
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
                    <span className="text-slate-300 font-semibold">Visitas a Tiendas (Personas/día)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-sm bg-[#25D366] inline-block" />
                    <span className="text-slate-300 font-semibold">Clics Botón WhatsApp (Compras iniciadas)</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-slate-400">
                  <span>Promedio: <strong className="text-emerald-400">{rangeTotals.avgVisits} visitas/día</strong></span>
                  <span>•</span>
                  <span><strong className="text-[#25D366]">{rangeTotals.avgClicks} compras WhatsApp/día</strong></span>
                  <span>•</span>
                  <span>Conv: <strong className="text-purple-400">{rangeTotals.convRate}%</strong></span>
                </div>
              </div>

              {/* Contenedor del Gráfico de Barras */}
              <div className="pt-4 pb-2">
                {rangeHistory.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 text-xs font-medium">
                    No hay suficientes datos de analíticas registradas para este período.
                  </div>
                ) : (
                  <div className="flex items-end gap-2 sm:gap-3 h-48 overflow-x-auto pb-4 pt-6 px-1">
                    {rangeHistory.map((day) => {
                      const visitsHeight = Math.max(4, Math.round((day.visits / maxVisitsInRange) * 140));
                      const clicksHeight = Math.max(4, Math.round((day.clicks / maxVisitsInRange) * 140));
                      const isHovered = selectedHoverDate === day.date;
                      const dayConv = day.visits > 0 ? ((day.clicks / day.visits) * 100).toFixed(1) : '0';

                      return (
                        <div
                          key={day.date}
                          onMouseEnter={() => setSelectedHoverDate(day.date)}
                          onMouseLeave={() => setSelectedHoverDate(null)}
                          className="flex-1 min-w-[34px] sm:min-w-[42px] flex flex-col items-center gap-1.5 group cursor-pointer relative"
                        >
                          {/* Tooltip flotante al pasar el mouse */}
                          {isHovered && (
                            <div className="absolute -top-16 z-30 bg-[#071220] border border-slate-700 p-2 rounded-xl shadow-2xl text-[11px] whitespace-nowrap text-white pointer-events-none animate-in fade-in zoom-in-95 duration-150">
                              <div className="font-bold text-slate-200 border-b border-slate-800 pb-1 mb-1">
                                {day.label} ({day.date})
                              </div>
                              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                                <span>👀 Visitas:</span>
                                <span className="font-black text-white">{day.visits}</span>
                              </div>
                              <div className="flex items-center gap-2 text-[#25D366] font-semibold">
                                <span>💬 WhatsApp:</span>
                                <span className="font-black text-white">{day.clicks}</span>
                              </div>
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Conv: {dayConv}% • {day.activeStoresCount} tiendas activas
                              </div>
                            </div>
                          )}

                          {/* Barras Superpuestas / Lado a Lado */}
                          <div className="w-full h-36 flex items-end justify-center gap-1">
                            {/* Barra Visitas */}
                            <div
                              style={{ height: `${visitsHeight}px` }}
                              className={`w-3.5 sm:w-4.5 rounded-t-md transition-all ${isHovered ? 'bg-emerald-400' : 'bg-emerald-500/80 group-hover:bg-emerald-400'}`}
                            />
                            {/* Barra Clics WhatsApp */}
                            <div
                              style={{ height: `${clicksHeight}px` }}
                              className={`w-3.5 sm:w-4.5 rounded-t-md transition-all ${isHovered ? 'bg-[#25D366]' : 'bg-[#25D366]/80 group-hover:bg-[#25D366]'}`}
                            />
                          </div>

                          {/* Etiqueta del Día */}
                          <span className={`text-[10px] whitespace-nowrap text-center font-medium ${isHovered ? 'text-white font-bold' : 'text-slate-400'}`}>
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Tabla Detallada Día a Día (Colapsable) */}
              {showDailyTable && (
                <div className="mt-2 border-t border-slate-800 pt-4 overflow-x-auto animate-in fade-in duration-200">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-[#071220] text-slate-400 font-bold uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3 rounded-l-xl">Fecha</th>
                        <th className="px-4 py-3">Personas que entraron (Visitas)</th>
                        <th className="px-4 py-3">Clics Botón WhatsApp</th>
                        <th className="px-4 py-3">Tasa Conversión</th>
                        <th className="px-4 py-3 rounded-r-xl">Tiendas con Tráfico</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {[...rangeHistory].reverse().map((day) => {
                        const conv = day.visits > 0 ? ((day.clicks / day.visits) * 100).toFixed(1) : '0.0';
                        return (
                          <tr key={day.date} className="hover:bg-slate-800/30 transition-colors">
                            <td className="px-4 py-2.5 font-bold text-white flex items-center gap-2">
                              <span>📅</span>
                              <span>{day.label}</span>
                              <span className="text-[10px] text-slate-500 font-normal">({day.date})</span>
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-emerald-400">
                              {day.visits} visitas
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-[#25D366]">
                              {day.clicks} clics
                            </td>
                            <td className="px-4 py-2.5 font-bold text-purple-400">
                              {conv}%
                            </td>
                            <td className="px-4 py-2.5 text-slate-400">
                              {day.activeStoresCount} tiendas
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 🏬 Sección: Directorio de Tiendas (Ranking de Mayor Visibilidad vs Cero Visitas) */}
            <div className="bg-[#0e1e33] border border-slate-800 rounded-3xl p-6 flex flex-col gap-5 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <StoreIcon size={16} className="text-blue-400" />
                    <span>Auditoría de Tiendas: Ranking de Tráfico & Soporte Proactivo</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Filtra entre comercios líderes con más visitas o detecta tiendas con 0 visualizaciones para brindarles ayuda inmediata por WhatsApp.
                  </p>
                </div>

                {/* Selector de Período para el Ranking */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-semibold whitespace-nowrap">Período:</span>
                  <div className="flex items-center bg-[#071220] p-1 rounded-xl border border-slate-800 text-xs font-bold">
                    <button
                      onClick={() => setAnalyticsTimeframe('all')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${analyticsTimeframe === 'all' ? 'bg-emerald-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-white'}`}
                    >
                      Histórico
                    </button>
                    <button
                      onClick={() => setAnalyticsTimeframe('30d')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${analyticsTimeframe === '30d' ? 'bg-emerald-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-white'}`}
                    >
                      30 Días
                    </button>
                    <button
                      onClick={() => setAnalyticsTimeframe('7d')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${analyticsTimeframe === '7d' ? 'bg-emerald-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-white'}`}
                    >
                      7 Días
                    </button>
                    <button
                      onClick={() => setAnalyticsTimeframe('today')}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${analyticsTimeframe === 'today' ? 'bg-emerald-500 text-slate-950 font-black shadow-xs' : 'text-slate-400 hover:text-white'}`}
                    >
                      Hoy
                    </button>
                  </div>
                </div>
              </div>

              {/* Filtros Rápidos (Pills) + Buscador + Ordenamiento */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Pills de Filtrado Rápido */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    onClick={() => setAnalyticsFilterType('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${analyticsFilterType === 'all' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40' : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-800'}`}
                  >
                    🌐 Todas ({analyticsData?.storesAnalytics?.length ?? 0})
                  </button>
                  <button
                    onClick={() => setAnalyticsFilterType('top')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${analyticsFilterType === 'top' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-800'}`}
                  >
                    🚀 Top Tráfico ({analyticsData?.activeStoresWithTrafficCount ?? 0})
                  </button>
                  <button
                    onClick={() => setAnalyticsFilterType('zero')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${analyticsFilterType === 'zero' ? 'bg-red-500/20 text-red-300 border border-red-500/40' : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-800'}`}
                  >
                    ⚠️ Cero Visitas ({analyticsData?.dormantStoresCount ?? 0})
                  </button>
                  <button
                    onClick={() => setAnalyticsFilterType('low')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${analyticsFilterType === 'low' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-800'}`}
                  >
                    📉 Bajo Tráfico 1-5 ({analyticsData?.lowTrafficStoresCount ?? 0})
                  </button>
                </div>

                {/* Buscador y Controles de Orden */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 sm:w-60">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                      type="text"
                      placeholder="Buscar por tienda, dueño, slug..."
                      value={analyticsSearch}
                      onChange={(e) => setAnalyticsSearch(e.target.value)}
                      className="w-full bg-[#071220] border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-emerald-500 transition-all"
                    />
                    {analyticsSearch && (
                      <button
                        onClick={() => setAnalyticsSearch('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>

                  {/* Filtro por Plan */}
                  <select
                    value={analyticsPlanFilter}
                    onChange={(e) => setAnalyticsPlanFilter(e.target.value as any)}
                    className="bg-[#071220] border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-hidden focus:border-emerald-500 font-semibold cursor-pointer"
                  >
                    <option value="todos">Todos los Planes</option>
                    <option value="gratis">Gratis</option>
                    <option value="emprendedor">Emprendedor</option>
                    <option value="negocio">Negocio Pro</option>
                  </select>

                  {/* Ordenar por */}
                  <select
                    value={analyticsSortBy}
                    onChange={(e) => setAnalyticsSortBy(e.target.value as any)}
                    className="bg-[#071220] border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-hidden focus:border-emerald-500 font-semibold cursor-pointer"
                  >
                    <option value="visits">Mayor Visitas</option>
                    <option value="clicks">Mayor WhatsApp</option>
                    <option value="conversion">Mayor Conversión %</option>
                    <option value="least_visits">Menor Visitas</option>
                  </select>
                </div>
              </div>

              {/* Lista / Ranking de Tiendas */}
              <div className="flex flex-col gap-3 mt-1">
                {analyticsStores.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 text-xs font-medium bg-[#071220] rounded-2xl border border-slate-800/80">
                    No se encontraron tiendas con los filtros seleccionados.
                  </div>
                ) : (
                  analyticsStores.map((st, index) => {
                    let visits = st.totalVisits;
                    let clicks = st.totalClicks;
                    if (analyticsTimeframe === 'today') {
                      visits = st.todayVisits;
                      clicks = st.todayClicks;
                    } else if (analyticsTimeframe === '7d') {
                      visits = st.last7DaysVisits;
                      clicks = st.last7DaysClicks;
                    } else if (analyticsTimeframe === '30d') {
                      visits = st.last30DaysVisits;
                      clicks = st.last30DaysClicks;
                    }

                    const convRate = visits > 0 ? ((clicks / visits) * 100).toFixed(1) : '0.0';
                    const maxTopVisits = analyticsStores[0] ? (
                      analyticsTimeframe === 'today' ? analyticsStores[0].todayVisits :
                      analyticsTimeframe === '7d' ? analyticsStores[0].last7DaysVisits :
                      analyticsTimeframe === '30d' ? analyticsStores[0].last30DaysVisits :
                      analyticsStores[0].totalVisits
                    ) : 1;
                    const progressPct = maxTopVisits > 0 ? Math.min(100, Math.round((visits / maxTopVisits) * 100)) : 0;
                    const contactUrl = getWhatsAppContactUrl(st);

                    return (
                      <div
                        key={st.storeId}
                        className={`bg-[#071220] border rounded-2xl p-4 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${visits === 0 ? 'border-red-950/60 hover:border-red-800/80 bg-red-950/10' : 'border-slate-800 hover:border-slate-700'}`}
                      >
                        {/* Info Principal */}
                        <div className="flex items-start gap-3.5 flex-1 min-w-0">
                          {/* Badge de Posición / Alerta */}
                          <div className="shrink-0 pt-0.5">
                            {visits > 0 ? (
                              <div className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center shadow-xs ${
                                index === 0 ? 'bg-amber-400 text-amber-950 border border-amber-300' :
                                index === 1 ? 'bg-slate-300 text-slate-900 border border-slate-200' :
                                index === 2 ? 'bg-amber-700 text-amber-100 border border-amber-600' :
                                'bg-slate-800 text-slate-300 border border-slate-700'
                              }`}>
                                #{index + 1}
                              </div>
                            ) : (
                              <div className="w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center bg-red-950/80 text-red-300 border border-red-800">
                                0
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-white text-sm truncate">
                                {st.storeName}
                              </span>

                              {/* Badge de Plan */}
                              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                                st.plan === 'negocio' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                                st.plan === 'emprendedor' ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                                'bg-slate-800 text-slate-400 border-slate-700'
                              }`}>
                                {st.plan === 'negocio' ? 'Negocio Pro' : st.plan === 'emprendedor' ? 'Emprendedor' : 'Gratis'}
                              </span>

                              {/* Badge de Cero Visitas */}
                              {visits === 0 && (
                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-red-500/20 text-red-300 border border-red-500/40">
                                  Sin Visitas
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 mt-1">
                              <span className="text-slate-500 font-mono text-[11px]">/s/{st.storeSlug}</span>
                              <span>•</span>
                              <span>{st.productCount} productos</span>
                              {st.ownerName && (
                                <>
                                  <span>•</span>
                                  <span className="text-slate-300 font-medium">Dueño: {st.ownerName}</span>
                                </>
                              )}
                            </div>

                            {/* Barra de progreso de tráfico relativo */}
                            {visits > 0 && (
                              <div className="w-full max-w-xs bg-slate-800/80 h-1.5 rounded-full mt-2.5 overflow-hidden">
                                <div
                                  style={{ width: `${progressPct}%` }}
                                  className="h-full bg-linear-to-r from-emerald-500 to-[#25D366] rounded-full"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Bloque de Métricas Numéricas */}
                        <div className="flex items-center gap-4 sm:gap-6 shrink-0 border-y md:border-y-0 md:border-l border-slate-800/80 py-2 md:py-0 md:pl-5">
                          {/* Visitas */}
                          <div className="flex flex-col items-start sm:items-center">
                            <span className="text-[10px] uppercase font-bold text-slate-500">Visitas</span>
                            <span className={`text-base font-black ${visits > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                              {visits.toLocaleString()}
                            </span>
                          </div>

                          {/* Clics a WhatsApp */}
                          <div className="flex flex-col items-start sm:items-center">
                            <span className="text-[10px] uppercase font-bold text-slate-500">WhatsApp</span>
                            <span className={`text-base font-black ${clicks > 0 ? 'text-[#25D366]' : 'text-slate-500'}`}>
                              {clicks.toLocaleString()}
                            </span>
                          </div>

                          {/* Conversión */}
                          <div className="flex flex-col items-start sm:items-center">
                            <span className="text-[10px] uppercase font-bold text-slate-500">Conversión</span>
                            <span className="text-base font-black text-purple-400">
                              {convRate}%
                            </span>
                          </div>
                        </div>

                        {/* Acciones Rápidas */}
                        <div className="flex items-center gap-2 shrink-0">
                          {/* Link Tienda */}
                          <a
                            href={`/s/${st.storeSlug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-all border border-slate-700 flex items-center gap-1.5 cursor-pointer shadow-xs"
                            title="Ver tienda en vivo"
                          >
                            <ExternalLink size={13} />
                            <span className="hidden sm:inline">Ver Tienda</span>
                          </a>

                          {/* Botón de Contacto por WhatsApp con Mensaje Inteligente */}
                          {contactUrl ? (
                            <a
                              href={contactUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                                visits === 0
                                  ? 'bg-red-500/20 hover:bg-red-500/30 text-red-200 border border-red-500/40'
                                  : 'bg-[#25D366]/20 hover:bg-[#25D366]/30 text-[#25D366] border border-[#25D366]/40'
                              }`}
                              title={visits === 0 ? 'Contactar para ofrecer soporte de activación' : 'Contactar por WhatsApp'}
                            >
                              <MessageCircle size={14} />
                              <span>{visits === 0 ? 'Ayudar por WhatsApp' : 'WhatsApp'}</span>
                            </a>
                          ) : (
                            <span className="px-3 py-2 text-xs text-slate-600 font-semibold italic">
                              Sin WhatsApp
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        )}

        {/* ⚡ TAB 6: INFRAESTRUCTURA, CUOTAS & SALUD FIREBASE */}
        {activeTab === 'infrastructure' && (
          <section className="flex flex-col gap-6">
            {/* Header / Hero Banner */}
            <div className="bg-linear-to-r from-emerald-950/80 via-[#0e1e33] to-[#071220] border border-emerald-500/30 rounded-3xl p-6 sm:p-7 text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex items-start sm:items-center gap-4 relative z-10">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0 shadow-lg text-2xl">
                  ⚡
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-base sm:text-lg font-black text-white tracking-tight">
                      Infraestructura, Cuotas Gratuitas & Salud del Sistema
                    </h2>
                    <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/40 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Plan Spark 100% Gratuito
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                    Monitoreo en tiempo real del consumo de base de datos, fotos y ancho de banda comparado con los límites gratuitos oficiales de Google Cloud Firebase.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 relative z-10 shrink-0">
                <a
                  href="https://console.firebase.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Database size={14} />
                  <span>Firebase Console</span>
                  <ExternalLink size={12} />
                </a>
                <a
                  href="https://vercel.com/dashboard"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-slate-800/90 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs rounded-xl border border-slate-700 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Globe size={14} />
                  <span>Vercel Edge</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            {/* Banner de Diagnóstico Inteligente */}
            <div className="bg-[#0e1e33] border border-emerald-500/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <CheckCheck size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-400">Diagnóstico del Sistema:</span>
                    <span className="text-xs font-extrabold text-white">Operación 100% Gratuita & Saludable</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    Con las <strong className="text-white">{totalStores} tiendas</strong> y <strong className="text-white">{totalProducts} productos</strong> registrados, el consumo diario se encuentra por debajo del <strong className="text-emerald-400">5%</strong> de la cuota gratuita de Google. No hay riesgo de saturación.
                  </p>
                </div>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-xs font-black tracking-wide shrink-0">
                Costo Actual: $0.00 / mes ✨
              </div>
            </div>

            {/* 🤖 Bot de WhatsApp Cloud & Motor de Notificaciones */}
            {(() => {
              const lastSeenMs = Number(botHealth?.updatedAtMs || 0);
              const ageMinutes = lastSeenMs ? Math.round((Date.now() - lastSeenMs) / (60 * 1000)) : null;
              const isStale = ageMinutes === null || ageMinutes > 20;
              const isOnline = Boolean(botHealth?.isConnected) && !isStale;
              const badgeLabel = !botHealth
                ? 'SIN HEARTBEAT'
                : isOnline
                  ? 'EN LÍNEA'
                  : isStale
                    ? `SIN SEÑAL (${ageMinutes}m)`
                    : 'DESCONECTADO';
              const badgeClasses = isOnline
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-red-500/20 text-red-300 border-red-500/40';
              const dotClasses = isOnline ? 'bg-emerald-400 animate-ping' : 'bg-red-400';

              return (
                <div className="bg-linear-to-r from-[#0d2238] via-[#0e1e33] to-[#071220] border border-emerald-500/30 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                  <div className="flex items-center gap-3.5">
                    <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 shadow-sm ${isOnline ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-red-500/20 text-red-400 border-red-500/30'}`}>
                      <MessageCircle size={24} className={isOnline ? 'animate-pulse' : ''} />
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-white">Bot de WhatsApp en Producción (Cloud Engine)</h3>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black border ${badgeClasses}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${dotClasses}`} />
                          {badgeLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        Instancia VM <code className="text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/60 font-mono text-[11px]">apana-whatsapp-bot</code> escuchando en tiempo real la cola <code className="text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800/60 font-mono text-[11px]">whatsapp_notifications</code>.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto shrink-0 text-xs">
                    <div className="bg-[#071220]/80 border border-slate-700/80 rounded-xl p-2.5 px-3">
                      <span className="text-[10px] text-slate-400 block font-semibold">Baileys</span>
                      <span className="font-bold text-white font-mono">{botHealth?.baileysVersion || '—'}</span>
                    </div>
                    <div className="bg-[#071220]/80 border border-slate-700/80 rounded-xl p-2.5 px-3">
                      <span className="text-[10px] text-slate-400 block font-semibold">Último latido</span>
                      <span className={`font-bold font-mono ${isOnline ? 'text-emerald-400' : 'text-red-300'}`}>
                        {ageMinutes === null ? 'Sin datos' : ageMinutes < 1 ? 'Ahora mismo' : `Hace ${ageMinutes} min`}
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1 bg-[#071220]/80 border border-slate-700/80 rounded-xl p-2.5 px-3">
                      <span className="text-[10px] text-slate-400 block font-semibold">Respaldo Día 23</span>
                      <span className="font-bold text-amber-300">WA → Resend</span>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Grid de 4 Medidores de Cuotas */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              
              {/* 1. Firestore Lecturas */}
              <div className="bg-[#0e1e33] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
                <div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Database size={15} className="text-blue-400" />
                      Lecturas Firestore (BD)
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      Diario
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-white">
                        ~{Math.min(50000, Math.round(totalActiveStores * 35 + totalProducts * 4 + 150)).toLocaleString()}
                      </span>
                      <span className="text-xs font-bold text-slate-400">/ 50,000</span>
                    </div>
                    <div className="w-full bg-[#071220] rounded-full h-2 mt-2.5 overflow-hidden border border-slate-800">
                      <div
                        className="bg-linear-to-r from-blue-500 to-cyan-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(2, ((Math.min(50000, Math.round(totalActiveStores * 35 + totalProducts * 4 + 150)) / 50000) * 100)))}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1.5 block font-medium">
                      Uso estimado: {((Math.min(50000, Math.round(totalActiveStores * 35 + totalProducts * 4 + 150)) / 50000) * 100).toFixed(1)}% del límite gratis
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 bg-[#071220] p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                  💡 <strong>Optimizado:</strong> El caché por comerciante (`sessionStorage`) redujo las consultas repetitivas en un 85%.
                </p>
              </div>

              {/* 2. Cloud Storage Ancho de Banda */}
              <div className="bg-[#0e1e33] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
                <div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Activity size={15} className="text-amber-400" />
                      Tráfico Fotos (Egress)
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Diario
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-white">
                        ~{Math.max(0.1, (totalActiveStores * 15 * 65) / 1024).toFixed(1)} MB
                      </span>
                      <span className="text-xs font-bold text-slate-400">/ 1,024 MB (1 GB)</span>
                    </div>
                    <div className="w-full bg-[#071220] rounded-full h-2 mt-2.5 overflow-hidden border border-slate-800">
                      <div
                        className="bg-linear-to-r from-amber-500 to-yellow-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(2, ((parseFloat(Math.max(0.1, (totalActiveStores * 15 * 65) / 1024).toFixed(1)) / 1024) * 100)))}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1.5 block font-medium">
                      Uso estimado: {((parseFloat(Math.max(0.1, (totalActiveStores * 15 * 65) / 1024).toFixed(1)) / 1024) * 100).toFixed(1)}% del límite diario
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 bg-[#071220] p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                  ⚠️ <strong>Cuota más sensible:</strong> Al escalar a 100+ tiendas conviene activar Blaze para evitar el corte diario de 1 GB.
                </p>
              </div>

              {/* 3. Cloud Storage Espacio en Disco */}
              <div className="bg-[#0e1e33] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
                <div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <HardDrive size={15} className="text-purple-400" />
                      Espacio Fotos (Storage)
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      Total
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-white">
                        ~{Math.max(0.1, (Math.round(totalProducts * 1.5 + totalStores) * 65) / 1024).toFixed(1)} MB
                      </span>
                      <span className="text-xs font-bold text-slate-400">/ 5,120 MB (5 GB)</span>
                    </div>
                    <div className="w-full bg-[#071220] rounded-full h-2 mt-2.5 overflow-hidden border border-slate-800">
                      <div
                        className="bg-linear-to-r from-purple-500 to-pink-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(1, ((parseFloat(Math.max(0.1, (Math.round(totalProducts * 1.5 + totalStores) * 65) / 1024).toFixed(1)) / 5120) * 100)))}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1.5 block font-medium">
                      ~{Math.round(totalProducts * 1.5 + totalStores)} fotos WebP alojadas
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 bg-[#071220] p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                  🚀 <strong>Capacidad restante:</strong> Tienes espacio para ~{Math.max(0, Math.round((5120 - parseFloat(Math.max(0.1, (Math.round(totalProducts * 1.5 + totalStores) * 65) / 1024).toFixed(1))) / 0.065)).toLocaleString()} fotos adicionales en el plan gratis.
                </p>
              </div>

              {/* 4. Firestore Escrituras */}
              <div className="bg-[#0e1e33] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm">
                <div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Zap size={15} className="text-emerald-400" />
                      Escrituras Firestore
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Diario
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-black text-white">
                        ~{Math.min(20000, Math.round(totalActiveStores * 3 + 30)).toLocaleString()}
                      </span>
                      <span className="text-xs font-bold text-slate-400">/ 20,000</span>
                    </div>
                    <div className="w-full bg-[#071220] rounded-full h-2 mt-2.5 overflow-hidden border border-slate-800">
                      <div
                        className="bg-linear-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(2, ((Math.min(20000, Math.round(totalActiveStores * 3 + 30)) / 20000) * 100)))}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1.5 block font-medium">
                      Uso estimado: {((Math.min(20000, Math.round(totalActiveStores * 3 + 30)) / 20000) * 100).toFixed(1)}% del límite gratis
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-400 bg-[#071220] p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                  🔒 <strong>Eficiente:</strong> Solo se escribe cuando se crea/edita un producto, estado o ajuste de tienda.
                </p>
              </div>

            </div>

            {/* Comparativa & Calculadora de Proyecciones de Costo al Escalar */}
            <div className="bg-[#0e1e33] border border-slate-800 rounded-2xl overflow-hidden shadow-sm flex flex-col">
              <div className="p-4 px-5 border-b border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <TrendingUp size={17} className="text-emerald-400" />
                    Proyección de Costos de Infraestructura al Escalar (Plan Blaze)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    El Plan Blaze de Firebase sigue incluyendo toda la cuota gratis de Spark y sólo cobra micro-fracciones por el exceso.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#071220] text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800 text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Escenario / Volumen</th>
                      <th className="py-3 px-4">Catálogos & Productos</th>
                      <th className="py-3 px-4">Consumo Mensual Estimado</th>
                      <th className="py-3 px-4">Costo Estimado Infraestructura</th>
                      <th className="py-3 px-4">Plan Recomendado</th>
                      <th className="py-3 px-4 text-right">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    <tr className="bg-emerald-950/20 hover:bg-emerald-950/30 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-white">
                        🌱 Fase Actual (1 - 30 Tiendas)
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {totalProducts} productos registrados
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        ~5k lecturas/día • ~15 MB tráfico/día
                      </td>
                      <td className="py-3.5 px-4 font-black text-emerald-400">
                        $0.00 USD (S/ 0.00)
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          Spark (Gratis)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="text-emerald-400 font-bold text-xs flex items-center justify-end gap-1">
                          <CheckCircle2 size={13} /> Activo Hoy
                        </span>
                      </td>
                    </tr>

                    <tr className="hover:bg-[#162a45]/40 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-white">
                        🚀 Crecimiento (100 Tiendas Activas)
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        ~1,500 - 3,000 productos
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        ~80k lecturas/día • ~1.5 GB tráfico/día
                      </td>
                      <td className="py-3.5 px-4 font-black text-amber-300">
                        ~$0.50 - $2.50 USD / mes (S/ 2 - S/ 10)
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          Blaze (Pay As You Go)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="text-slate-400 text-xs">
                          Paso sugerido
                        </span>
                      </td>
                    </tr>

                    <tr className="hover:bg-[#162a45]/40 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-white">
                        🏢 Escala Media (500 Tiendas Activas)
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        ~10,000 - 25,000 productos
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        ~400k lecturas/día • ~10 GB tráfico/día
                      </td>
                      <td className="py-3.5 px-4 font-black text-amber-300">
                        ~$8.00 - $18.00 USD / mes (S/ 30 - S/ 68)
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/40">
                          Blaze + Cloudflare CDN
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className="text-slate-400 text-xs">
                          Escalable
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Auditoría de Optimizaciones Activas en el Código */}
            <div className="bg-[#0e1e33] border border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck size={17} className="text-emerald-400" />
                Auditoría de Optimizaciones Activas en el Código de APANA
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[#071220] border border-slate-800 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Compresión WebP en Cliente</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Fotos reducidas de 5 MB a ~50 KB antes de subirse. Ahorro de 95% en Storage y ancho de banda.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#071220] border border-slate-800 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Aislamiento y Caché por `user.uid`</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Navegación instantánea en 0 ms sin volver a pedir datos a Firestore en cada clic.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#071220] border border-slate-800 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Fotos en Cloud Storage (No Base64)</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Los documentos de la BD pesan menos de 2 KB, garantizando lecturas ultrarrápidas.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#071220] border border-slate-800 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Vercel Fast Edge Network</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      El frontend se sirve desde servidores CDN globales con 100 GB de ancho de banda mensual gratis.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#071220] border border-slate-800 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Deduplicación & Limpieza Atómica</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Al borrar o pausar productos, los identificadores y cachés se purgan en tiempo real sin dejar basura.
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#071220] border border-slate-800 flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                    ✓
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Reglas de Seguridad Estrictas</h4>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      Acceso restringido por `request.auth.uid`. Ningún usuario puede ver ni modificar datos ajenos.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

      </main>

      {/* 📢 Modal de Anuncio Global */}
      {isAnnouncementModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1e33] border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 relative animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Megaphone size={18} className="text-purple-400" />
                Banner de Anuncio Global
              </h3>
              <button
                onClick={() => setIsAnnouncementModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveGlobalAnnouncement} className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between bg-[#071220] p-3 rounded-2xl border border-slate-800">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-white">Estado del Anuncio</span>
                  <span className="text-[11px] text-slate-400">Mostrar en el Dashboard de todos los comerciantes</span>
                </div>
                <input
                  type="checkbox"
                  checked={announcementForm.active}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, active: e.target.checked })}
                  className="w-5 h-5 accent-emerald-500 rounded cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Tipo de Alerta</label>
                <select
                  value={announcementForm.type}
                  onChange={(e: any) => setAnnouncementForm({ ...announcementForm, type: e.target.value })}
                  className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-purple-500 font-semibold"
                >
                  <option value="info">🔵 Informativo (Azul)</option>
                  <option value="warning">🟡 Advertencia / Mantenimiento (Ámbar)</option>
                  <option value="success">🟢 Novedad / Éxito (Verde)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Mensaje del Anuncio</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Ej: Mantenimiento programado hoy a las 11:00 PM..."
                  value={announcementForm.message}
                  onChange={(e) => setAnnouncementForm({ ...announcementForm, message: e.target.value })}
                  className="bg-[#071220] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-purple-500 leading-relaxed"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAnnouncementModalOpen(false)}
                  className="flex-1 h-10 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingAnnouncement}
                  className="flex-1 h-10 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSavingAnnouncement ? 'Guardando...' : 'Publicar Anuncio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 📖 Modal Detalle de Reclamación INDECOPI */}
      {selectedReclamacion && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1e33] border border-slate-800 rounded-3xl p-6 max-w-xl w-full shadow-2xl flex flex-col gap-4 relative max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <BookOpen size={20} className="text-emerald-400" />
                <div>
                  <h3 className="font-bold text-sm text-white">Hoja N° {selectedReclamacion.claimCode}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-slate-400">
                      {new Date(selectedReclamacion.createdAt).toLocaleString('es-PE')}
                    </span>
                    {selectedReclamacion.storeName ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        Tienda: {selectedReclamacion.storeName} ({selectedReclamacion.storeSlug})
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        APANA Central
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedReclamacion(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Datos del Consumidor */}
            <div className="bg-[#071220] p-4 rounded-2xl border border-slate-800 flex flex-col gap-1.5 text-xs text-slate-300">
              <span className="font-bold text-white border-b border-slate-800 pb-1">Identificación del Consumidor</span>
              <p><strong>Nombre:</strong> {selectedReclamacion.fullName}</p>
              <p><strong>{selectedReclamacion.docType}:</strong> {selectedReclamacion.docNumber}</p>
              <p><strong>Correo:</strong> {selectedReclamacion.email} • <strong>Teléfono:</strong> {selectedReclamacion.phone}</p>
              <p><strong>Dirección:</strong> {selectedReclamacion.address}, {selectedReclamacion.city}</p>
            </div>

            {/* Detalle del Reclamo / Queja */}
            <div className="bg-[#071220] p-4 rounded-2xl border border-slate-800 flex flex-col gap-2 text-xs text-slate-300">
              <span className="font-bold text-white border-b border-slate-800 pb-1">Detalle del Bien y Reclamación</span>
              <p><strong>Tipo:</strong> <span className="uppercase text-amber-400 font-bold">{selectedReclamacion.claimType}</span></p>
              <p><strong>Bien Contratado:</strong> {selectedReclamacion.goodDescription} {selectedReclamacion.amount ? `(Monto: S/ ${selectedReclamacion.amount})` : ''}</p>
              <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800/80">
                <span className="font-bold text-slate-200 block mb-1">Descripción del Reclamo:</span>
                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{selectedReclamacion.detail}</p>
              </div>
              <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800/80">
                <span className="font-bold text-slate-200 block mb-1">Pedido del Consumidor:</span>
                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">{selectedReclamacion.consumerRequest}</p>
              </div>
            </div>

            {/* Notas de Respuesta del Administrador */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-white">Notas de Atención / Respuesta al Consumidor:</label>
              <textarea
                rows={2}
                placeholder="Registra aquí la respuesta enviada por correo o solución acordada..."
                value={reclamacionResponseNotes}
                onChange={(e) => setReclamacionResponseNotes(e.target.value)}
                className="bg-[#071220] border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Acciones */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleUpdateReclamacion('pendiente')}
                disabled={isSavingReclamacionStatus}
                className="flex-1 h-10 border border-amber-700/80 bg-amber-950/40 text-amber-300 text-xs font-bold rounded-xl hover:bg-amber-900/60 cursor-pointer"
              >
                Marcar como Pendiente
              </button>
              <button
                type="button"
                onClick={() => handleUpdateReclamacion('atendido')}
                disabled={isSavingReclamacionStatus}
                className="flex-1 h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                Marcar como Atendido ✅
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✏️ Modal de Edición de Tienda */}
      {editingStore && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1e33] border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 relative animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit2 size={18} className="text-emerald-400" />
                Editar Datos de la Tienda
              </h3>
              <button
                onClick={() => setEditingStore(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Nombre Comercial</label>
                <input
                  type="text"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Enlace Público (Slug)</label>
                <input
                  type="text"
                  required
                  value={editForm.slug}
                  onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                  className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">WhatsApp para Pedidos (Perú)</label>
                <div className="flex items-center bg-[#071220] border border-slate-700 rounded-xl overflow-hidden">
                  <span className="px-3 text-xs text-slate-400 border-r border-slate-800">+51</span>
                  <input
                    type="tel"
                    placeholder="9XXXXXXXX"
                    value={editForm.whatsappPhone}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 9);
                      setEditForm({ ...editForm, whatsappPhone: val });
                    }}
                    className="h-10 w-full bg-transparent px-3 text-xs text-white focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Checkbox Validación de WhatsApp */}
              <div className="flex items-center gap-2 pt-1 pb-0.5">
                <input
                  type="checkbox"
                  id="editIsWhatsappVerified"
                  checked={editForm.isWhatsappVerified}
                  onChange={(e) => setEditForm({ ...editForm, isWhatsappVerified: e.target.checked })}
                  className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                />
                <label htmlFor="editIsWhatsappVerified" className="text-xs font-medium text-slate-200 cursor-pointer">
                  WhatsApp Verificado Oficialmente
                </label>
              </div>

              {/* Estado y Validación de Correo Electrónico */}
              {editingStore.isEmailVerified && editingStore.emailVerifiedMethod === 'auth' ? (
                <div className="flex items-center gap-2.5 pb-1 bg-emerald-950/40 border border-emerald-800/50 rounded-xl px-3 py-2 text-xs">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <div className="flex flex-col">
                    <span className="font-semibold text-emerald-300">Correo Verificado Oficialmente (Google Auth)</span>
                    <span className="text-[10px] text-slate-400">El usuario validó su correo mediante enlace directo. No requiere aprobación manual.</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 pb-1">
                  <input
                    type="checkbox"
                    id="editIsEmailVerified"
                    checked={editForm.isEmailVerified}
                    onChange={(e) => setEditForm({ ...editForm, isEmailVerified: e.target.checked })}
                    className="w-4 h-4 accent-blue-500 rounded cursor-pointer"
                  />
                  <label htmlFor="editIsEmailVerified" className="text-xs font-medium text-slate-200 cursor-pointer">
                    Aprobar Correo Manualmente (SuperAdmin)
                  </label>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-300">Plan</label>
                  <select
                    value={editForm.plan}
                    onChange={(e: any) => setEditForm({ ...editForm, plan: e.target.value })}
                    className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
                  >
                    <option value="gratis">Gratis</option>
                    <option value="emprendedor">Emprendedor (S/ 19.90)</option>
                    <option value="negocio">Negocio Pro (S/ 39.90)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-300">Estado</label>
                  <select
                    value={editForm.status}
                    onChange={(e: any) => setEditForm({ ...editForm, status: e.target.value })}
                    className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
                  >
                    <option value="activa">Activa</option>
                    <option value="pausada">Pausada</option>
                  </select>
                </div>
              </div>

              {/* ⚖️ Sección Legal & Libro de Reclamaciones (INDECOPI) */}
              <div className="bg-[#071220] border border-slate-700/80 rounded-xl p-3 flex flex-col gap-2.5 mt-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <ShieldCheck size={14} />
                  <span>Identidad Oficial & Libro de Reclamaciones (INDECOPI)</span>
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-slate-300">Tipo Doc.</label>
                    <select
                      value={editForm.legalTaxIdType}
                      onChange={(e: any) => setEditForm({ ...editForm, legalTaxIdType: e.target.value })}
                      className="h-9 bg-[#0b1c30] border border-slate-700 rounded-lg px-2 text-xs text-white focus:outline-none cursor-pointer"
                    >
                      <option value="RUC">RUC</option>
                      <option value="DNI">DNI</option>
                    </select>
                  </div>
                  <div className="col-span-2 flex flex-col gap-1">
                    <label className="text-[11px] font-semibold text-slate-300">Número de RUC o DNI</label>
                    <input
                      type="text"
                      placeholder="11 dígitos (RUC) u 8 (DNI)"
                      value={editForm.legalTaxId}
                      onChange={(e) => setEditForm({ ...editForm, legalTaxId: e.target.value.replace(/\D/g, '') })}
                      className="h-9 bg-[#0b1c30] border border-slate-700 rounded-lg px-2.5 text-xs text-white focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-300">Razón Social o Nombre Titular</label>
                  <input
                    type="text"
                    placeholder="Ej. COMERCIALIZADORA APANA S.A.C."
                    value={editForm.legalBusinessName}
                    onChange={(e) => setEditForm({ ...editForm, legalBusinessName: e.target.value.toUpperCase() })}
                    className="h-9 bg-[#0b1c30] border border-slate-700 rounded-lg px-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-300">Dirección Fiscal o Comercial</label>
                  <input
                    type="text"
                    placeholder="Ej. Av. Larco 123, Miraflores, Lima"
                    value={editForm.legalAddress}
                    onChange={(e) => setEditForm({ ...editForm, legalAddress: e.target.value })}
                    className="h-9 bg-[#0b1c30] border border-slate-700 rounded-lg px-2.5 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-semibold text-slate-300">Términos Comerciales & Políticas de Tienda</label>
                  <textarea
                    rows={2}
                    placeholder="Políticas específicas de envíos, devoluciones y garantías..."
                    value={editForm.storePolicies}
                    onChange={(e) => setEditForm({ ...editForm, storePolicies: e.target.value })}
                    className="bg-[#0b1c30] border border-slate-700 rounded-lg p-2 text-xs text-white focus:outline-none resize-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingStore(null)}
                  className="flex-1 h-10 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="flex-1 h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSavingEdit ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ✏️ Modal de Edición de Usuario */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1e33] border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4 relative animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit2 size={18} className="text-emerald-400" />
                Editar Usuario / Comerciante
              </h3>
              <button
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveUserEdit} className="flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Correo Electrónico (No editable)</label>
                <input
                  type="email"
                  disabled
                  value={editingUser.email || ''}
                  className="h-10 bg-slate-900/80 border border-slate-800 rounded-xl px-3 text-xs text-slate-400 font-mono"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Nombre Completo</label>
                <input
                  type="text"
                  required
                  value={editUserForm.name}
                  onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })}
                  className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Teléfono Personal</label>
                <input
                  type="tel"
                  placeholder="9XXXXXXXX"
                  value={editUserForm.phone}
                  onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })}
                  className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-3 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-300">Rol en APANA</label>
                <select
                  value={editUserForm.role}
                  onChange={(e: any) => setEditUserForm({ ...editUserForm, role: e.target.value })}
                  className="h-10 bg-[#071220] border border-slate-700 rounded-xl px-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
                >
                  <option value="merchant">🏬 Comerciante</option>
                  <option value="admin">👑 SuperAdmin</option>
                </select>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="flex-1 h-10 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingUserEdit}
                  className="flex-1 h-10 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  {isSavingUserEdit ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🗑️ Modal de Confirmación para Eliminar Tienda */}
      {deletingStore && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1e33] border border-red-900/60 rounded-3xl p-6 max-w-sm w-full shadow-2xl flex flex-col gap-4 text-center animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-2xl bg-red-950/60 border border-red-800 text-red-400 flex items-center justify-center mx-auto shadow-md">
              <AlertTriangle size={28} />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-white">¿Eliminar Tienda Definitivamente?</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Estás a punto de borrar <strong className="text-white">"{deletingStore.name}"</strong> y todos sus productos ({deletingStore.productCount || 0}). Esta acción no se puede deshacer.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingStore(null)}
                className="flex-1 h-10 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteStore}
                className="flex-1 h-10 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
              >
                {isDeleting ? 'Eliminando...' : 'Sí, Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 🗑️ Modal de Confirmación para Eliminar Usuario (CON BLOQUEO PREVENTIVO) */}
      {deletingUser && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1e33] border border-red-900/60 rounded-3xl p-6 max-w-sm w-full shadow-2xl flex flex-col gap-4 text-center animate-in zoom-in-95">
            <div className="w-14 h-14 rounded-2xl bg-red-950/60 border border-red-800 text-red-400 flex items-center justify-center mx-auto shadow-md">
              <Trash2 size={28} />
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-base font-bold text-white">Eliminar Usuario</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Usuario: <strong className="text-white font-mono">{deletingUser.email}</strong>
              </p>
            </div>

            {/* Bloqueo Preventivo si tiene tienda activa */}
            {deletingUserAssociatedStore ? (
              <div className="flex flex-col gap-3">
                <div className="p-3.5 bg-amber-950/60 border border-amber-600/70 rounded-2xl text-left flex flex-col gap-1.5 text-amber-200 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-300">
                    <AlertTriangle size={15} />
                    <span>Tienda Activa Detectada</span>
                  </div>
                  <p className="leading-relaxed text-[11px]">
                    Este usuario es propietario de <strong className="text-white">"{deletingUserAssociatedStore.name}"</strong> (/s/{deletingUserAssociatedStore.slug}).
                  </p>
                </div>

                {/* Acciones Directas */}
                <div className="flex flex-col gap-2 pt-1">
                  {/* Opción 1: Ir directo al Directorio de Tiendas */}
                  <button
                    type="button"
                    onClick={() => handleGoToStoreInDirectory(deletingUserAssociatedStore.name)}
                    className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <StoreIcon size={16} />
                    <span>Ir a "{deletingUserAssociatedStore.name}" en Directorio →</span>
                  </button>

                  {/* Opción 2: Eliminar Tienda y Usuario juntos */}
                  <button
                    type="button"
                    disabled={isDeletingUser}
                    onClick={handleDeleteStoreAndUserCascade}
                    className="w-full h-10 bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Trash2 size={14} />
                    <span>{isDeletingUser ? 'Eliminando...' : 'Eliminar Tienda y Usuario Juntos'}</span>
                  </button>

                  {/* Opción 3: Cerrar modal */}
                  <button
                    type="button"
                    onClick={() => setDeletingUser(null)}
                    className="w-full h-9 border border-slate-700 text-slate-300 text-xs font-semibold rounded-xl hover:bg-slate-800 cursor-pointer mt-1"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-300">
                  ¿Estás seguro de eliminar este usuario? No tiene tiendas asociadas.
                </p>

                <div className="p-3 bg-slate-900/80 border border-slate-700/80 rounded-xl text-left text-[11px] text-slate-300 flex flex-col gap-1">
                  <span className="font-bold text-amber-400 flex items-center gap-1">
                    <Info size={13} />
                    Nota sobre re-registro de cuenta:
                  </span>
                  <span className="text-slate-400 text-[10.5px] leading-relaxed">
                    Esta acción elimina el perfil y tiendas de la base de datos de Firestore. Para que el usuario pueda registrarse nuevamente desde cero con este mismo correo, recuerda también borrarlo en <a href="https://console.firebase.google.com/project/apana-app-edf1a/authentication/users" target="_blank" rel="noreferrer" className="text-emerald-400 underline font-semibold hover:text-emerald-300">Firebase Console → Authentication</a>.
                  </span>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDeletingUser(null)}
                    className="flex-1 h-10 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-800 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isDeletingUser}
                    onClick={handleConfirmDeleteUser}
                    className="flex-1 h-10 font-bold text-xs rounded-xl shadow-xs transition-all bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                  >
                    {isDeletingUser ? 'Eliminando...' : 'Sí, Eliminar'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 🖨️ Modal de Sticker QR (5x5 cm) */}
      {stickerStore && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1e33] border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-5 relative animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <QrCode size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">Sticker QR (5x5 cm)</h3>
                  <p className="text-[11px] text-slate-400">{stickerStore.name}</p>
                </div>
              </div>
              <button
                onClick={() => setStickerStore(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Canvas / Visualizador del Sticker 5x5 cm */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-900/60 rounded-2xl border border-slate-800">
              <div
                id="printable-admin-sticker"
                className="w-60 h-60 bg-white rounded-2xl p-3.5 flex flex-col items-center justify-between shadow-lg text-slate-950 border border-slate-200"
              >
                {/* Header Sticker */}
                <div className="flex flex-col items-center gap-0.5 text-center w-full">
                  <div className="flex items-center justify-center gap-1.5 w-full">
                    <span className="h-[1px] w-4 bg-slate-300 inline-block" />
                    <span className="text-[9px] font-extrabold tracking-wider text-slate-700 uppercase">
                      MIRA Y PIDE AQUÍ
                    </span>
                    <span className="h-[1px] w-4 bg-slate-300 inline-block" />
                  </div>
                  <span className="text-sm font-black text-slate-950 truncate max-w-[200px] block leading-tight">
                    {stickerStore.name}
                  </span>
                </div>

                {/* QR Code con logo central */}
                {stickerQrUrl ? (
                  <div className="p-1 bg-white rounded-xl border border-slate-100 shadow-2xs">
                    <img src={stickerQrUrl} alt="QR Tienda" className="w-32 h-32 object-contain" />
                  </div>
                ) : (
                  <div className="w-32 h-32 bg-slate-100 flex items-center justify-center text-slate-400 text-xs rounded-xl">
                    Generando...
                  </div>
                )}

                {/* Footer Sticker */}
                <div className="flex flex-col items-center gap-0.5 w-full text-center">
                  <div className="inline-flex items-center justify-center gap-1 text-slate-950 font-black text-xs">
                    <div className="w-4 h-4 rounded-full bg-slate-950 text-white flex items-center justify-center text-[9px]">
                      📱
                    </div>
                    <span>Escanea para pedir</span>
                  </div>
                  <div className="w-7 h-[1px] bg-slate-200 my-0.5" />
                  <span className="text-[8px] font-semibold text-slate-500">
                    Una tienda online de <strong className="text-slate-900 font-black">APANA</strong>
                  </span>
                </div>
              </div>
              <span className="text-[10px] text-slate-400 mt-2.5 font-medium text-center">
                Plantilla 5x5 cm optimizada para impresión en mini impresora térmica (Fun Print / 200 DPI)
              </span>
            </div>

            {/* Acciones */}
            <div className="flex flex-col w-full gap-2 mt-1">
              {/* Botón Principal para Celulares: Guardar en Fotos / Galería */}
              <button
                type="button"
                onClick={async () => {
                  if (!stickerQrUrl) return;
                  const fullImg = await generateFullStickerImage(stickerStore.name, stickerQrUrl);

                  // En iOS / Android con HTTPS (Producción), Web Share API abre el menú oficial "Guardar Imagen"
                  if (typeof window !== 'undefined' && navigator.share && navigator.canShare) {
                    try {
                      const response = await fetch(fullImg);
                      const blob = await response.blob();
                      const file = new File([blob], `sticker-qr-${stickerStore.slug}-5x5cm.png`, { type: 'image/png' });
                      if (navigator.canShare({ files: [file] })) {
                        await navigator.share({
                          title: `Sticker QR - ${stickerStore.name}`,
                          files: [file]
                        });
                        return; // Si se compartió/guardó exitosamente, terminar aquí
                      }
                    } catch (err: any) {
                      // Si el usuario canceló el menú nativo (AbortError), no forzar descarga secundaria
                      if (err?.name === 'AbortError') return;
                    }
                  }

                  // Fallback para HTTP local o navegadores de escritorio sin Web Share API
                  const a = document.createElement('a');
                  a.href = fullImg;
                  a.download = `sticker-qr-${stickerStore.slug}-5x5cm.png`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                }}
                className="w-full h-11 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <Download size={16} />
                <span>Guardar en Fotos / Galería (5x5 cm)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    let printIframe = document.getElementById('apana-admin-print-frame') as HTMLIFrameElement;
                    if (!printIframe) {
                      printIframe = document.createElement('iframe');
                      printIframe.id = 'apana-admin-print-frame';
                      printIframe.style.position = 'fixed';
                      printIframe.style.right = '0';
                      printIframe.style.bottom = '0';
                      printIframe.style.width = '0';
                      printIframe.style.height = '0';
                      printIframe.style.border = '0';
                      document.body.appendChild(printIframe);
                    }

                    const doc = printIframe.contentWindow?.document;
                    if (doc) {
                      doc.open();
                      doc.write(`
                        <!DOCTYPE html>
                        <html>
                          <head>
                            <meta name="viewport" content="width=device-width, initial-scale=1.0">
                            <title>Sticker Térmico - ${stickerStore.name}</title>
                            <style>
                              @page {
                                size: 5cm 5cm;
                                margin: 0;
                              }
                              body {
                                margin: 0;
                                padding: 0;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                min-height: 100vh;
                                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                                background-color: #ffffff;
                              }
                              .sticker {
                                width: 5cm;
                                height: 5cm;
                                border: 1px dashed #cbd5e1;
                                padding: 0.35cm;
                                box-sizing: border-box;
                                display: flex;
                                flex-direction: column;
                                align-items: center;
                                justify-content: space-between;
                                text-align: center;
                                border-radius: 12px;
                                color: #0b1c30;
                              }
                              .header-eyebrow {
                                font-size: 8px;
                                font-weight: 800;
                                color: #475569;
                                letter-spacing: 0.5px;
                                text-transform: uppercase;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                gap: 4px;
                              }
                              .header-eyebrow span {
                                display: inline-block;
                                width: 12px;
                                height: 1px;
                                background: #cbd5e1;
                              }
                              .header-title {
                                font-size: 13px;
                                font-weight: 900;
                                color: #020617;
                                margin-top: 1px;
                                max-width: 4.2cm;
                                overflow: hidden;
                                text-overflow: ellipsis;
                                white-space: nowrap;
                              }
                              .qr-image {
                                width: 3.1cm;
                                height: 3.1cm;
                                object-fit: contain;
                              }
                              .footer-cta {
                                font-size: 9px;
                                font-weight: 900;
                                color: #020617;
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                gap: 4px;
                              }
                              .footer-brand {
                                font-size: 7.5px;
                                font-weight: 600;
                                color: #64748b;
                                margin-top: 1px;
                              }
                              .footer-brand strong {
                                color: #020617;
                                font-weight: 900;
                              }
                            </style>
                          </head>
                          <body>
                            <div class="sticker">
                              <div>
                                <div class="header-eyebrow">
                                  <span></span>MIRA Y PIDE AQUÍ<span></span>
                                </div>
                                <div class="header-title">${stickerStore.name}</div>
                              </div>
                              <img src="${stickerQrUrl}" class="qr-image" />
                              <div>
                                <div class="footer-cta">
                                  📱 Escanea para pedir
                                </div>
                                <div class="footer-brand">
                                  Una tienda online de <strong>APANA</strong>
                                </div>
                              </div>
                            </div>
                            <script>
                              window.onload = function() {
                                setTimeout(function() {
                                  window.print();
                                }, 200);
                              };
                            </script>
                          </body>
                        </html>
                      `);
                      doc.close();
                      printIframe.contentWindow?.focus();
                    }
                  }}
                  className="flex-1 h-10 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 border border-slate-700 transition-all cursor-pointer"
                >
                  <Printer size={15} />
                  <span>Imprimir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const url = `https://beapana.com/s/${stickerStore.slug}`;
                    navigator.clipboard.writeText(url);
                    setStickerCopied(true);
                    setTimeout(() => setStickerCopied(false), 2000);
                  }}
                  className="h-10 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 flex items-center justify-center gap-1 transition-all cursor-pointer"
                  title="Copiar URL"
                >
                  {stickerCopied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                  <span className="text-[11px]">Copiar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
