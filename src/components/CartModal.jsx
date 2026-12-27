import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, MapPin, Mail, Minus, Phone, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

const emptyCustomer = {
  firstName: '',
  lastName: '',
  email: '',
  address: '',
  phone: '',
};

const getItemPrice = (item) => {
  if (item.price === null || item.price === undefined || item.price === '') return null;
  const price = Number(item.price);
  return Number.isFinite(price) && price >= 0 ? price : null;
};

const formatCurrency = (amount) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
}).format(amount);

export const CartModal = ({ isOpen, onClose }) => {
  const { cart, removeFromCart, clearCart, updateCartQuantity } = useStore();
  const [customer, setCustomer] = useState(emptyCustomer);

  useEffect(() => {
    if (isOpen) setCustomer(emptyCustomer);
  }, [isOpen]);

  const handleClose = () => {
    setCustomer(emptyCustomer);
    onClose();
  };

  const handleClearCart = () => {
    clearCart();
    setCustomer(emptyCustomer);
  };

  const subtotal = cart.reduce((total, item) => (
    total + (getItemPrice(item) || 0) * (item.quantity || 1)
  ), 0);
  const hasUnpricedItems = cart.some((item) => getItemPrice(item) === null);
  const itemCount = cart.reduce((total, item) => total + (item.quantity || 1), 0);

  const updateCustomer = (field, value) => {
    setCustomer((current) => ({ ...current, [field]: value }));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-3 backdrop-blur-xl sm:p-6">
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ duration: 0.2 }}
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#107C41]/60 bg-[#0A0D0C] text-white shadow-[0_25px_70px_rgba(0,0,0,0.9)]"
          >
            <header className="flex items-center justify-between border-b border-white/10 bg-[#062618]/80 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-3">
                <ShoppingBag className="h-5 w-5 text-[#00FF88]" />
                <div>
                  <h2 id="cart-title" className="font-grotesk text-base font-bold tracking-wide sm:text-lg">
                    TU CARRITO DE COMPRA
                  </h2>
                  <p className="mt-0.5 text-[10px] font-mono text-slate-400">
                    {itemCount} {itemCount === 1 ? 'PRODUCTO' : 'PRODUCTOS'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 sm:gap-2">
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearCart}
                    aria-label="Vaciar carrito"
                    title="Vaciar carrito"
                    className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs text-slate-300 transition-colors hover:bg-white/10 hover:text-red-300 sm:px-3"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Vaciar carrito</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Cerrar carrito"
                  className="rounded-full p-2 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </header>

            {cart.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
                <ShoppingBag className="mb-4 h-10 w-10 text-slate-500" />
                <h3 className="text-lg font-bold">Tu carrito está vacío</h3>
                <p className="mt-2 max-w-sm text-sm text-slate-400">
                  Explora el catálogo y pulsa “Agregar al carrito” en los productos que quieras comprar.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-6 rounded-full bg-[#107C41] px-6 py-3 text-xs font-bold uppercase tracking-wider transition-colors hover:bg-[#00A859]"
                >
                  Seguir comprando
                </button>
              </div>
            ) : (
              <div className="overflow-y-auto">
                <div className="space-y-3 p-4 sm:p-6">
                  {cart.map((item) => {
                    const price = getItemPrice(item);
                    const quantity = item.quantity || 1;

                    return (
                      <article key={item.id} className="flex gap-3 rounded-xl border border-white/10 bg-[#121715] p-3 sm:gap-4 sm:p-4">
                        {item.image && (
                          <img
                            src={item.image}
                            alt=""
                            className="h-20 w-16 shrink-0 rounded-lg bg-black/30 object-contain sm:h-24 sm:w-20"
                          />
                        )}
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="min-w-0">
                            <h3 className="line-clamp-2 text-sm font-bold">{item.name}</h3>
                            <p className="mt-1 text-xs text-slate-400">
                              {price === null ? 'Precio por confirmar' : `${formatCurrency(price)} por unidad`}
                            </p>
                          </div>
                          <div className="flex items-center justify-between gap-3 sm:justify-end">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                aria-label={`Quitar una unidad de ${item.name}`}
                                onClick={() => updateCartQuantity(item.id, quantity - 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:bg-white/10"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-7 text-center font-mono text-sm font-bold">{quantity}</span>
                              <button
                                type="button"
                                aria-label={`Agregar una unidad de ${item.name}`}
                                onClick={() => updateCartQuantity(item.id, quantity + 1)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition-colors hover:bg-white/10"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <div className="min-w-24 text-right">
                              <p className="text-sm font-bold text-[#00FF88]">
                                {price === null ? 'Por confirmar' : formatCurrency(price * quantity)}
                              </p>
                              <button
                                type="button"
                                onClick={() => removeFromCart(item.id)}
                                className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-400 transition-colors hover:text-red-400"
                              >
                                <Trash2 className="h-3 w-3" /> Quitar
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <form onSubmit={(event) => event.preventDefault()} className="space-y-5 px-4 pb-5 sm:px-6 sm:pb-6">
                  <div>
                    <h3 className="mb-1 text-xs font-bold tracking-[0.18em] text-slate-300">
                      DATOS DEL COMPRADOR
                    </h3>
                    <p className="text-[11px] text-slate-500">Nombre, apellido y teléfono son obligatorios.</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs text-slate-400">
                      Nombre <span className="text-[#00FF88]">*</span>
                      <input
                        required
                        autoComplete="given-name"
                        value={customer.firstName}
                        onChange={(event) => updateCustomer('firstName', event.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#121715] px-3.5 py-3 text-sm text-white outline-none transition-colors placeholder:text-slate-600 focus:border-[#00FF88]"
                        placeholder="Tu nombre"
                      />
                    </label>
                    <label className="block text-xs text-slate-400">
                      Apellido <span className="text-[#00FF88]">*</span>
                      <input
                        required
                        autoComplete="family-name"
                        value={customer.lastName}
                        onChange={(event) => updateCustomer('lastName', event.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#121715] px-3.5 py-3 text-sm text-white outline-none transition-colors placeholder:text-slate-600 focus:border-[#00FF88]"
                        placeholder="Tu apellido"
                      />
                    </label>
                    <label className="block text-xs text-slate-400">
                      Teléfono <span className="text-[#00FF88]">*</span>
                      <span className="relative mt-1.5 block">
                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          required
                          type="tel"
                          autoComplete="tel"
                          value={customer.phone}
                          onChange={(event) => updateCustomer('phone', event.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-[#121715] py-3 pl-10 pr-3.5 text-sm text-white outline-none transition-colors placeholder:text-slate-600 focus:border-[#00FF88]"
                          placeholder="Tu número de contacto"
                        />
                      </span>
                    </label>
                    <label className="block text-xs text-slate-400">
                      Correo electrónico <span className="text-slate-500">(opcional)</span>
                      <span className="relative mt-1.5 block">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          type="email"
                          autoComplete="email"
                          value={customer.email}
                          onChange={(event) => updateCustomer('email', event.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-[#121715] py-3 pl-10 pr-3.5 text-sm text-white outline-none transition-colors placeholder:text-slate-600 focus:border-[#00FF88]"
                          placeholder="correo@ejemplo.com"
                        />
                      </span>
                    </label>
                    <label className="block text-xs text-slate-400 sm:col-span-2">
                      Dirección <span className="text-slate-500">(opcional)</span>
                      <span className="relative mt-1.5 block">
                        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                        <input
                          autoComplete="street-address"
                          value={customer.address}
                          onChange={(event) => updateCustomer('address', event.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-[#121715] py-3 pl-10 pr-3.5 text-sm text-white outline-none transition-colors placeholder:text-slate-600 focus:border-[#00FF88]"
                          placeholder="Ciudad y dirección de entrega"
                        />
                      </span>
                    </label>
                  </div>

                  <div className="rounded-xl border border-[#107C41]/40 bg-[#062618]/60 p-4">
                    <div className="flex items-center gap-3">
                      <Truck className="h-5 w-5 shrink-0 text-[#00FF88]" />
                      <div className="flex-1">
                        <p className="text-xs font-bold text-white">Resumen del pedido</p>
                        {hasUnpricedItems && (
                          <p className="mt-1 text-[11px] text-amber-300">
                            Hay productos sin precio definido; el total final debe confirmarlo el vendedor.
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-mono text-slate-400">TOTAL</span>
                        <span className="text-lg font-black text-[#00FF88]">
                          {hasUnpricedItems ? 'Por confirmar' : formatCurrency(subtotal)}
                        </span>
                      </div>
                    </div>
                    {hasUnpricedItems && subtotal > 0 && (
                      <p className="mt-3 text-right text-[11px] text-slate-400">
                        Subtotal de productos con precio: {formatCurrency(subtotal)}
                      </p>
                    )}
                  </div>

                  <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 text-xs text-amber-200">
                    <div className="flex gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <p>
                        El envío de notificaciones aún no está configurado. El correo del vendedor y el backend seguro
                        se agregarán cuando confirmes el destinatario; todavía no se ha enviado ningún pedido.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled
                    title="Pendiente de configurar el correo del vendedor"
                    className="w-full cursor-not-allowed rounded-full bg-gradient-to-r from-[#107C41] to-[#00A859] px-5 py-4 text-xs font-bold uppercase tracking-wider text-white opacity-60"
                  >
                    Notificar compra al vendedor
                  </button>
                </form>
              </div>
            )}
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
};
