import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

const StoreContext = createContext();

const getErrorDetails = (error) => {
  if (typeof error === 'string') return error;
  return [
    error?.message,
    error?.code && `código: ${error.code}`,
    error?.details && `detalles: ${error.details}`,
    error?.hint && `ayuda: ${error.hint}`,
  ].filter(Boolean).join(' | ') || 'Error desconocido';
};

const normalizeEnvValue = (value) => {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
};

const getLegacySupabaseRole = (key) => {
  try {
    const payload = key.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const bytes = Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)).role || null;
  } catch {
    return null;
  }
};

const SUPABASE_URL = normalizeEnvValue(import.meta.env.VITE_SUPABASE_URL);
const SUPABASE_ANON_KEY = normalizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);
const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
let supabase = null;
let supabaseConfigurationError = '';

if ((SUPABASE_URL || SUPABASE_ANON_KEY) && !hasSupabaseConfig) {
  supabaseConfigurationError = 'Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY; ambas variables son necesarias.';
} else if (hasSupabaseConfig) {
  try {
    const parsedUrl = new URL(SUPABASE_URL);
    if (parsedUrl.protocol !== 'https:' || !parsedUrl.hostname.endsWith('.supabase.co')) {
      throw new Error('VITE_SUPABASE_URL debe usar https:// y el dominio <proyecto>.supabase.co.');
    }

    const isPublishableKey = SUPABASE_ANON_KEY.startsWith('sb_publishable_');
    const isLegacyAnonKey = getLegacySupabaseRole(SUPABASE_ANON_KEY) === 'anon';
    if (!isPublishableKey && !isLegacyAnonKey) {
      throw new Error('VITE_SUPABASE_ANON_KEY debe ser Publishable/anon; nunca uses secret o service_role en el frontend.');
    }

    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    supabaseConfigurationError = `No se pudo inicializar Supabase. Diagnóstico: ${getErrorDetails(error)}`;
    console.error(supabaseConfigurationError, error);
  }
}

const readLocalState = (key, fallback, isValid) => {
  try {
    const saved = window.localStorage.getItem(key);
    if (saved === null) return fallback;
    const value = JSON.parse(saved);
    if (!isValid(value)) throw new TypeError(`El contenido de ${key} no tiene el formato esperado.`);
    return value;
  } catch (error) {
    console.error(`No se pudo leer ${key} de localStorage; se usarán los valores predeterminados.`, error);
    return fallback;
  }
};

// ─── Categorías por defecto ─────────────────────────────────────────────────
const DEFAULT_CATEGORIES = [
  { id: 'todos',    name: 'Todos' },
  { id: 'cremas',   name: 'Cremas' },
  { id: 'perfumes', name: 'Perfumes' },
  { id: 'ropa',     name: 'Ropa' },
  { id: 'relojes',  name: 'Relojes' },
];

// ─── Productos por defecto — price: null = "Consultar precio" ───────────────
const DEFAULT_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'GEORGE 2.0 // DIABLA Puro Caramelo',
    category: 'cremas',
    price: null,
    discount: null,
    tag: 'INSIGNIA',
    badge: 'MÁS VENDIDO',
    description: 'Fórmula original Esmeralda Puro Caramelo con extracto bio-activo. Absorción ultra rápida en menos de 45 seg.',
    image: '/assets/george-22-oficial.jpeg',
    specs: ['120 ml', 'Hidratación Profunda', 'Aroma Puro Caramelo'],
  },
  {
    id: 'prod-2',
    name: 'GEORGE 2.2 // DIABLA',
    category: 'cremas',
    price: null,
    discount: null,
    tag: 'INTENSO',
    badge: 'NUEVA FÓRMULA',
    description: 'Potenciada para máxima exigencia. Efecto crio-térmico de acción rápida sobre la piel.',
    image: '/assets/george_22_diablo.jpg',
    specs: ['120 ml', 'Efecto Térmico Intenso', 'Fórmula Dermo-activa'],
  },
  {
    id: 'prod-3',
    name: 'GEORGE 2.2 // Angel Mugler Edition',
    category: 'cremas',
    price: null,
    discount: null,
    tag: 'EDICIÓN ESPECIAL',
    badge: 'LUJO',
    description: 'Edición con aroma sofisticado Angel Mugler. Hidratación de larga duración y textura sedosa.',
    image: '/assets/george_22_angel_mugler.jpg',
    specs: ['120 ml', 'Aroma Angel Mugler', 'Sedosidad Extrema'],
  },
  {
    id: 'prod-4',
    name: 'GEORGE 2.2 // Mira Pal Norte',
    category: 'cremas',
    price: null,
    discount: null,
    tag: 'DISTINCIÓN',
    badge: 'ELEGANTE',
    description: 'Crema de cuidado avanzado con fragancia que define tu presencia. Piel suave e hidratada todo el día.',
    image: '/assets/george_22_mira_pal_norte.jpg',
    specs: ['120 ml', 'Fragancia Duradera', 'Nutrición Profunda'],
  },
];

// ─── Configuración por defecto — incluye datos de About y Contacto ──────────
const DEFAULT_STORE_CONFIG = {
  pageBackgroundType: 'image',
  pageBackgroundUrl: '',
  heroManifesto: 'Buscando siempre dejar mi huella en el mundo, quiero empezar con un producto que es mío; algo que haga que tanto hombres como mujeres se sientan identificados, que se sientan seguros de ser ellos mismos y seguros de que aquí hay más que entregar para mi gente.',
  heroVideoUrl: '/assets/prductoentregado.mp4',
  heroVideoLabel: 'Producto Entregado — GEORGE 2.2 en manos de nuestra gente',
  heroTagline: 'Deja tu presencia, así no estés. GEORGE 2.0 — Puro Caramelo.',
  heroBrandTitle: 'GEORGE VARIEDADES',
  featuresTitle: 'Lo Que Hace Excepcional a GEORGE 2.0',
  featuresSubtitle: 'Descubre la fórmula de cuidado personal diseñada para quienes definen su estilo.',
  formulaName: 'Extracto Bio-Esmeralda & Puro Caramelo',
  thermalAction: 'Hidratación Profunda de Absorción Rápida',
  resistance: 'Fragancia & Suavidad de Larga Duración',
  netContent: '120 ml / 4.06 fl. oz. (Envase Ergonómico)',
  editionCode: '#GV-ESM-2.0',
  logoTexture: 'carbon',
  brandLogoUrl: '',
  ctaBannerTitle: 'Define tu estilo, marca tu esencia. Descubre la colección GEORGE 2.0.',
  // Sobre Nosotros
  aboutHistory: 'Buscando siempre dejar mi huella en el mundo, decidí empezar con un producto propio: algo que haga que tanto hombres como mujeres se sientan identificados, seguros de ser ellos mismos y convencidos de que aquí siempre hay más por entregar para nuestra gente. Así nació nuestra línea insignia GEORGE 2.2 — Esmeralda Puro Caramelo, el punto de partida de un universo de cuidado personal, perfumes, ropa y relojes con carácter propio.',
  aboutMission: 'Ofrecer productos de uso personal —cremas de alto cuidado, fragancias memorables, prendas y relojes— creados con calidad auténtica para resaltar la identidad, confianza y presencia única de cada persona.',
  aboutVision: 'Consolidar a GEORGE VARIEDADES como una marca referente de estilo y esencia propia, conectando con nuestra gente a través de lanzamientos exclusivos que hablen por sí solos.',
  aboutPillar1: 'Esencia Propia',
  aboutPillar1Desc: 'Fórmulas y diseños pensados para dejar huella incluso cuando ya no estás.',
  aboutPillar2: 'Identidad Sin Límites',
  aboutPillar2Desc: 'Colecciones creadas para hombres y mujeres auténticos y seguros de sí mismos.',
  aboutPillar3: 'Calidad Genuina',
  aboutPillar3Desc: 'Presentaciones cuidadas al detalle, como nuestra crema insignia de 120 ml.',
  // Contacto
  contactEmail: 'contacto@georgevariedades.com',
  contactPhone: '+593 99 000 0000',
  contactLocation: 'Ecuador — Envíos Seguros a Todo el País',
  contactHours: 'Lunes a Sábado: 9:00 AM – 7:00 PM',
  contactMessage: '¿Tienes dudas sobre nuestras cremas de 120 ml, próximos lanzamientos de perfumes, ropa y relojes, o deseas hacer un pedido personalizado? Escríbenos directamente.',
  contactIG: '@georgevariedades',
  contactFB: 'fb.com/georgevariedades',
  contactWA: '+593 99 000 0000',
};

export const StoreProvider = ({ children }) => {
  const [isAdminAuth, setIsAdminAuth] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(
    supabase ? 'checking' : supabaseConfigurationError ? 'error' : 'local'
  );
  const [hasLoadedCloudData, setHasLoadedCloudData] = useState(false);
  const [publishStatus, setPublishStatus] = useState('');
  const [publishError, setPublishError] = useState(supabaseConfigurationError);
  const [realtimeStatus, setRealtimeStatus] = useState(supabase ? 'connecting' : supabaseConfigurationError ? 'error' : 'disabled');
  const [realtimeError, setRealtimeError] = useState('');
  const [isCloudConfigured] = useState(hasSupabaseConfig);
  const saveQueue = useRef(Promise.resolve());
  const cloudReadSequence = useRef(0);

  const loginAdmin = async (email, password) => {
    if (!supabase) {
      throw new Error(supabaseConfigurationError || 'Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY para iniciar sesión como administrador.');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPassword = password.trim();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password: normalizedPassword,
    });
    if (error) {
      if (error.code === 'email_not_confirmed') {
        throw new Error('La cuenta existe, pero el correo no está confirmado. Confírmalo en Supabase Auth o activa Auto Confirm.');
      }
      if (error.code === 'invalid_credentials' || /invalid login credentials/i.test(error.message || '')) {
        throw new Error('Credenciales incorrectas. Revisa el correo (incluido el dominio .com) y la contraseña exacta; se quitan sólo espacios al inicio/final.');
      }
      const isConnectionError = error.name === 'AuthRetryableFetchError'
        || error.name === 'TypeError'
        || error.status === 0
        || error.status >= 500;
      throw new Error(`${isConnectionError ? 'Error de conexión con Supabase' : 'Supabase rechazó el inicio de sesión'}. Diagnóstico: ${getErrorDetails(error)}`);
    }
    if (data.user?.app_metadata?.role !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('La cuenta inició sesión, pero no tiene el rol de administrador asignado en Supabase.');
    }
    setIsAdminAuth(true);
    return true;
  };

  const uploadMedia = async (file, folder) => {
    if (!supabase) {
      throw new Error(supabaseConfigurationError || 'Configura Supabase para subir archivos.');
    }
    if (!isAdminAuth) throw new Error('Debes iniciar sesión como administrador para subir archivos.');
    if (!['backgrounds', 'products', 'logos'].includes(folder)) {
      throw new Error('La carpeta de destino no es válida.');
    }
    if (!file || typeof file.size !== 'number') {
      throw new Error('Selecciona un archivo válido.');
    }
    if (file.size > 50 * 1024 * 1024) {
      throw new Error('El archivo supera el límite de 50 MB.');
    }

    const extensionByMimeType = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'image/avif': 'avif',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
    };
    const mimeTypeByExtension = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif',
      avif: 'image/avif',
      mp4: 'video/mp4',
      webm: 'video/webm',
    };
    const reportedMimeType = file.type?.toLowerCase();
    const fileExtension = file.name?.split('.').pop()?.toLowerCase();
    const mimeType = extensionByMimeType[reportedMimeType]
      ? reportedMimeType
      : mimeTypeByExtension[fileExtension];
    const extension = extensionByMimeType[mimeType];
    if (!extension) {
      throw new Error('Formato no compatible. Usa JPG, PNG, WebP, GIF, AVIF, MP4 o WebM.');
    }
    if (folder === 'logos' && !mimeType.startsWith('image/')) {
      throw new Error('El logo debe ser un archivo de imagen.');
    }

    const { data: userData, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (userData.user?.app_metadata?.role !== 'admin') {
      throw new Error('La sesión no tiene permisos de administrador para subir archivos.');
    }

    const path = `${folder}/${crypto.randomUUID()}.${extension}`;
    const { data, error } = await supabase.storage
      .from('site-media')
      .upload(path, file, {
        cacheControl: '3600',
        contentType: mimeType,
        upsert: false,
      });
    if (error) throw error;

    const { data: publicData } = supabase.storage.from('site-media').getPublicUrl(data.path);
    if (!publicData?.publicUrl) throw new Error('Supabase no devolvió la URL pública del archivo.');
    return publicData.publicUrl;
  };

  const logoutAdmin = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setPublishError(`No se pudo cerrar sesión: ${getErrorDetails(error)}`);
        return;
      }
    }
    setIsAdminAuth(false);
    setIsAdminOpen(false);
    showToast('Sesión cerrada — Modo Espectador activo');
  };

  // ─── Datos del store ─────────────────────────────────────────────────────
  const [categories, setCategories] = useState(() => readLocalState('gv_categories', DEFAULT_CATEGORIES, Array.isArray));
  const [products, setProducts] = useState(() => readLocalState('gv_products', DEFAULT_PRODUCTS, Array.isArray));
  const [config, setConfig] = useState(() => ({
    ...DEFAULT_STORE_CONFIG,
    ...readLocalState('gv_config', {}, (value) => value && typeof value === 'object' && !Array.isArray(value)),
  }));
  const [cart, setCart] = useState(() => readLocalState('gv_cart', [], Array.isArray));
  const currentSnapshot = useRef({ categories, products, config });

  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const applyPublishedState = (published) => {
    if (!published) return;
    const snapshot = { ...currentSnapshot.current };
    if (Array.isArray(published.categories)) {
      snapshot.categories = published.categories;
      setCategories(published.categories);
    }
    if (Array.isArray(published.products)) {
      snapshot.products = published.products;
      setProducts(published.products);
    }
    if (published.config && typeof published.config === 'object') {
      const incoming = published.config;
      const normalized = { ...DEFAULT_STORE_CONFIG, ...incoming };
      if (!incoming.heroVideoUrl || incoming.heroVideoUrl.includes('entregando-cremas.mp4')) {
        normalized.heroVideoUrl = '/assets/prductoentregado.mp4';
      }
      snapshot.config = normalized;
      setConfig(normalized);
    }
    currentSnapshot.current = snapshot;
  };

  const refreshCloudState = async () => {
    const readSequence = ++cloudReadSequence.current;
    if (!supabase) {
      setCloudStatus(supabaseConfigurationError ? 'error' : 'local');
      setHasLoadedCloudData(false);
      if (supabaseConfigurationError) setPublishError(supabaseConfigurationError);
      return;
    }

    setCloudStatus('checking');
    setPublishError('');
    try {
      const { data, error } = await supabase
        .from('site_state')
        .select('categories, products, config')
        .eq('id', 'main')
        .maybeSingle();
      if (error) throw error;
      if (readSequence !== cloudReadSequence.current) return;
      if (data) {
        applyPublishedState(data);
        setCloudStatus('loaded');
      } else {
        setCloudStatus('empty');
      }
      setHasLoadedCloudData(true);
    } catch (error) {
      if (readSequence !== cloudReadSequence.current) return;
      setCloudStatus('error');
      setHasLoadedCloudData(false);
      setPublishError(`No se pudieron leer los datos de Supabase. Diagnóstico: ${getErrorDetails(error)}`);
    }
  };

  useEffect(() => {
    if (!supabase) return undefined;

    let active = true;
    refreshCloudState();
    const channel = supabase
      .channel('site_state_live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_state', filter: 'id=eq.main' }, (payload) => {
        if (payload.eventType === 'DELETE') {
          cloudReadSequence.current += 1;
          const defaults = {
            categories: DEFAULT_CATEGORIES,
            products: DEFAULT_PRODUCTS,
            config: DEFAULT_STORE_CONFIG,
          };
          currentSnapshot.current = defaults;
          setCategories(defaults.categories);
          setProducts(defaults.products);
          setConfig(defaults.config);
          setCloudStatus('empty');
          setHasLoadedCloudData(true);
        } else if (payload.new?.id === 'main') {
          cloudReadSequence.current += 1;
          applyPublishedState(payload.new);
          setCloudStatus('loaded');
          setHasLoadedCloudData(true);
        }
      })
      .subscribe((status, error) => {
        if (!active) return;
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('subscribed');
          setRealtimeError('');
          refreshCloudState();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          const details = getErrorDetails(error);
          setRealtimeStatus('error');
          setRealtimeError(`Realtime no está conectado. Diagnóstico: ${details}`);
          console.error('Falló la suscripción Realtime site_state_live:', error || status);
        }
      });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsAdminAuth(session?.user?.app_metadata?.role === 'admin');
    });
    return () => {
      active = false;
      supabase.removeChannel(channel);
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Respaldo local seguro para todos los cambios.
  useEffect(() => {
    try {
      localStorage.setItem('gv_categories', JSON.stringify(categories));
      localStorage.setItem('gv_products', JSON.stringify(products));
      localStorage.setItem('gv_config', JSON.stringify(config));
      localStorage.setItem('gv_cart', JSON.stringify(cart));
    } catch (error) {
      setPublishError(`No se pudo guardar el respaldo local: ${error?.message || 'Almacenamiento insuficiente'}`);
    }
  }, [categories, products, config, cart]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const publishChanges = async (nextState, successMessage = 'Cambios guardados correctamente.') => {
    const save = async () => {
      setPublishError('');

      try {
        const changes = typeof nextState === 'function'
          ? nextState(currentSnapshot.current)
          : nextState || {};
        if (!changes) return false;
        const snapshot = { ...currentSnapshot.current, ...changes };

        if (!supabase) {
          localStorage.setItem('gv_categories', JSON.stringify(snapshot.categories));
          localStorage.setItem('gv_products', JSON.stringify(snapshot.products));
          localStorage.setItem('gv_config', JSON.stringify(snapshot.config));
          currentSnapshot.current = snapshot;
          setCategories(snapshot.categories);
          setProducts(snapshot.products);
          setConfig(snapshot.config);
          setCloudStatus('local');
          setPublishStatus('Modo local: guardado sólo en este dispositivo.');
          showToast('Modo local: cambios guardados sólo en este dispositivo.');
          return true;
        }

        if (!isAdminAuth) throw new Error('Debes iniciar sesión con una cuenta administradora de Supabase.');
        if (!hasLoadedCloudData || !['loaded', 'empty'].includes(cloudStatus)) {
          throw new Error('No se guardó: primero debe cargarse correctamente el estado actual de Supabase.');
        }

        setPublishStatus('Guardando en Supabase…');
        const { data: userData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (userData.user?.app_metadata?.role !== 'admin') {
          throw new Error('La sesión no tiene el rol administrador requerido.');
        }

        const payload = { id: 'main', ...snapshot, updated_at: new Date().toISOString() };
        const { data, error } = await supabase
          .from('site_state')
          .upsert(payload, { onConflict: 'id' })
          .select('categories, products, config')
          .single();
        if (error) throw error;
        if (!data) throw new Error('Supabase no confirmó el registro guardado.');
        if (changes.config) {
          const unconfirmedKeys = Object.entries(changes.config)
            .filter(([key, value]) => JSON.stringify(data.config?.[key]) !== JSON.stringify(value))
            .map(([key]) => key);
          if (unconfirmedKeys.length) {
            throw new Error(`Supabase no confirmó estos valores: ${unconfirmedKeys.join(', ')}.`);
          }
        }

        applyPublishedState(data);
        setCloudStatus('loaded');
        setHasLoadedCloudData(true);
        setPublishStatus('Cambios guardados correctamente en Supabase.');
        showToast(successMessage);
        return true;
      } catch (error) {
        const details = getErrorDetails(error);
        setPublishStatus('');
        setCloudStatus(supabase ? 'error' : 'local');
        setPublishError(`${supabase ? 'Error de conexión, permisos o guardado en Supabase' : 'Error al guardar localmente'}. Diagnóstico: ${details}`);
        return false;
      }
    };

    saveQueue.current = saveQueue.current.then(save, save);
    return saveQueue.current;
  };

  // ─── Categorías ──────────────────────────────────────────────────────────
  const addCategory = async (name) => {
    if (!name.trim()) return false;
    const id = name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
    return publishChanges((current) => {
      if (current.categories.some((category) => category.id === id)) {
        showToast('Esa categoría ya existe');
        return null;
      }
      return { categories: [...current.categories, { id, name }] };
    }, `Categoría "${name}" guardada.`);
  };

  const deleteCategory = async (id) => {
    if (id === 'todos' || id === 'cremas') { showToast('No puedes eliminar las categorías esenciales'); return false; }
    return publishChanges((current) => ({
      categories: current.categories.filter((category) => category.id !== id),
    }), 'Categoría eliminada.');
  };

  // ─── Productos ───────────────────────────────────────────────────────────
  const addProduct = async (prodData) => {
    const newProd = {
      ...prodData,
      id: `prod-${Date.now()}`,
      price: prodData.price !== '' && prodData.price !== null ? parseFloat(prodData.price) : null,
      discount: prodData.discount !== '' && prodData.discount !== null ? parseFloat(prodData.discount) : null,
      specs: prodData.specs || ['Alta Calidad'],
    };
    return publishChanges((current) => ({
      products: [newProd, ...current.products],
    }), `Producto "${newProd.name}" guardado.`);
  };

  const updateProduct = async (id, updatedData) => {
    return publishChanges((current) => ({
      products: current.products.map((product) => (product.id === id ? { ...product, ...updatedData } : product)),
    }), 'Producto actualizado.');
  };

  const deleteProduct = async (id) => {
    return publishChanges((current) => ({
      products: current.products.filter((product) => product.id !== id),
    }), 'Producto eliminado.');
  };

  // ─── Carrito ─────────────────────────────────────────────────────────────
  const addToCart = (product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    showToast(`"${product.name}" añadido al carrito`);
  };

  const removeFromCart = (id) => { setCart(cart.filter((item) => item.id !== id)); };

  const clearCart = () => { setCart([]); };

  const updateCartQuantity = (id, qty) => {
    if (qty <= 0) { removeFromCart(id); return; }
    setCart(cart.map((item) => (item.id === id ? { ...item, quantity: qty } : item)));
  };

  // ─── Configuración general ───────────────────────────────────────────────
  const updateConfig = async (newConfig) => {
    return publishChanges((current) => ({ config: { ...current.config, ...newConfig } }));
  };

  const exportJSON = () => {
    const data = { categories, products, config };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `george_variedades_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    showToast('Respaldo JSON descargado');
  };

  const resetToDefaults = async () => publishChanges(() => ({
    categories: DEFAULT_CATEGORIES,
    products: DEFAULT_PRODUCTS,
    config: DEFAULT_STORE_CONFIG,
  }), 'Valores predeterminados guardados.');

  const totalCartCount = cart.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const totalCartPrice = cart.reduce((acc, item) => acc + (item.price || 0) * (item.quantity || 1), 0);

  return (
    <StoreContext.Provider value={{
      categories, products, config, cart,
      totalCartCount, totalCartPrice,
      isAdminOpen, setIsAdminOpen,
      isAdminAuth, loginAdmin, logoutAdmin,
      uploadMedia,
      toastMessage, showToast,
      addCategory, deleteCategory,
      addProduct, updateProduct, deleteProduct,
      addToCart, removeFromCart, clearCart, updateCartQuantity,
      updateConfig, exportJSON, resetToDefaults, publishChanges,
      cloudStatus, realtimeStatus, realtimeError, refreshCloudState,
      publishStatus, publishError, setPublishError, isCloudConfigured,
    }}>
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => useContext(StoreContext);
