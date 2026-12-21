import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MerchItem, ArtistProfile } from '../../types';
import { ShoppingBag, X, Plus, Minus, Truck, ShieldCheck, CheckCircle2, Award, ArrowRight } from 'lucide-react';
import { MerchMockup } from './MerchMockup';

export interface CartLineItem {
  cartId: string;
  item: MerchItem;
  quantity: number;
  selectedSize?: string;
  selectedVariant?: string;
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartLineItem[];
  onUpdateQuantity: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onClearCart: () => void;
  artist: ArtistProfile;
  onUpdateArtist: (updated: ArtistProfile) => void;
  addNotification?: (title: string, message: string, type: string) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  artist,
  onUpdateArtist,
  addNotification
}) => {
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'form' | 'success'>('form');
  const [shippingMethod, setShippingMethod] = useState<'standard' | 'express'>('standard');
  const [customerName, setCustomerName] = useState('Alex Rivers');
  const [customerEmail, setCustomerEmail] = useState('alex.superfan@gmail.com');
  const [customerAddress, setCustomerAddress] = useState('742 Evergreen Terrace, Los Angeles, CA 90001');

  const FREE_SHIPPING_THRESHOLD = 75;

  const subtotal = cart.reduce((sum, line) => sum + (line.item.price * line.quantity), 0);
  const hasFreeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const shippingProgressPct = Math.min(100, Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100));

  const shippingCost = subtotal === 0 ? 0 : (hasFreeShipping ? 0 : (shippingMethod === 'express' ? 14 : 7));
  const estimatedTax = subtotal > 0 ? Math.round(subtotal * 0.08 * 100) / 100 : 0;
  const orderTotal = subtotal + shippingCost + estimatedTax;

  const handleCompleteOrder = () => {
    if (cart.length === 0) return;

    // Deduct stock and record sales in artist merch items
    let addedRevenue = 0;
    const updatedMerch = (artist.merch || []).map(existing => {
      const lineItems = cart.filter(c => c.item.id === existing.id);
      if (lineItems.length === 0) return existing;

      const unitsPurchased = lineItems.reduce((acc, l) => acc + l.quantity, 0);
      const unitsApplied = Math.min(existing.stock, unitsPurchased);
      const rev = unitsApplied * existing.price;
      addedRevenue += rev;

      const isUSA = existing.targetRegion === 'USA' || !existing.targetRegion || existing.targetRegion === 'Global';
      const isUK = existing.targetRegion === 'UK';

      return {
        ...existing,
        stock: Math.max(0, existing.stock - unitsApplied),
        unitsSold: (existing.unitsSold || 0) + unitsApplied,
        usaUnitsSold: (existing.usaUnitsSold || 0) + (isUSA ? unitsApplied : 0),
        ukUnitsSold: (existing.ukUnitsSold || 0) + (isUK ? unitsApplied : 0),
        totalRevenue: (existing.totalRevenue || 0) + rev
      };
    });

    // Update Artist stats and balance
    const updatedArtist: ArtistProfile = {
      ...artist,
      merch: updatedMerch,
      stats: {
        ...artist.stats,
        money: (artist.stats.money || 0) + addedRevenue,
        sales: (artist.stats.sales || 0) + cart.reduce((acc, l) => acc + l.quantity, 0)
      }
    };

    onUpdateArtist(updatedArtist);
    setCheckoutStep('success');

    if (addNotification) {
      addNotification(
        'Order Confirmed & Chart Logged! 🛒',
        `Direct purchase of $${orderTotal.toFixed(2)} completed. Billboard & OCC chart units recorded.`,
        'Success'
      );
    }
  };

  const handleFinishAndReset = () => {
    onClearCart();
    setIsCheckingOut(false);
    setCheckoutStep('form');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-4">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="w-screen max-w-[430px] bg-neutral-950 border-l border-white/10 text-white shadow-2xl flex flex-col justify-between"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold tracking-tight">Your Merch Cart</h2>
                    <p className="text-[11px] text-white/50">{cart.reduce((acc, i) => acc + i.quantity, 0)} items selected</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Free Shipping Progress Indicator */}
              <div className="px-4 py-3 bg-neutral-900/60 border-b border-white/5">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <div className="flex items-center gap-1.5 font-medium">
                    <Truck className="w-3.5 h-3.5 text-amber-400" />
                    {hasFreeShipping ? (
                      <span className="text-emerald-400 font-bold">🎉 FREE Domestic Shipping Unlocked!</span>
                    ) : (
                      <span className="text-white/80">
                        Add <span className="text-amber-400 font-bold">${amountToFreeShipping.toFixed(2)}</span> more for Free Shipping
                      </span>
                    )}
                  </div>
                  <span className="text-white/50 text-[10px] font-mono">{shippingProgressPct}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 rounded-full transition-all duration-500"
                    style={{ width: `${shippingProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Cart Items List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 divide-y divide-white/5">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12 text-white/40 space-y-3">
                    <ShoppingBag className="w-10 h-10 opacity-30 stroke-1" />
                    <p className="text-sm font-medium">Your store bag is currently empty</p>
                    <p className="text-xs text-white/30 max-w-xs">Browse collector vinyls, apparel, box sets, and chart singles to fill your collection.</p>
                  </div>
                ) : (
                  cart.map((line) => (
                    <div key={line.cartId} className="pt-3.5 first:pt-0 flex gap-3 items-center">
                      <div className="w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-white/10 bg-neutral-900">
                        <MerchMockup item={line.item} size="sm" className="!w-full !h-full !p-1.5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold truncate text-white">{line.item.name}</h4>
                        <div className="flex items-center gap-2 text-xs text-white/50 mt-0.5">
                          {line.selectedSize && (
                            <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 font-mono text-[10px]">
                              Size: {line.selectedSize}
                            </span>
                          )}
                          <span className="text-amber-400 font-mono font-medium">${line.item.price}</span>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center gap-3 mt-2">
                          <div className="flex items-center border border-white/15 rounded-lg bg-neutral-900/80 p-0.5">
                            <button
                              onClick={() => onUpdateQuantity(line.cartId, -1)}
                              className="p-1 text-white/60 hover:text-white hover:bg-white/10 rounded transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2 text-xs font-mono font-bold text-white min-w-[20px] text-center">
                              {line.quantity}
                            </span>
                            <button
                              onClick={() => onUpdateQuantity(line.cartId, 1)}
                              disabled={line.quantity >= line.item.stock}
                              className="p-1 text-white/60 hover:text-white hover:bg-white/10 rounded transition-colors disabled:opacity-30"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>

                          <button
                            onClick={() => onRemoveItem(line.cartId)}
                            className="text-[11px] text-red-400/80 hover:text-red-300 underline underline-offset-2 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-sm font-bold font-mono text-white">
                          ${(line.item.price * line.quantity).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Order Summary & Checkout Trigger */}
              {cart.length > 0 && (
                <div className="p-4 border-t border-white/10 bg-neutral-900/40 space-y-3">
                  <div className="space-y-1.5 text-xs text-white/70">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span className="font-mono text-white font-medium">${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping (Domestic)</span>
                      <span className="font-mono text-white font-medium">
                        {hasFreeShipping ? (
                          <span className="text-emerald-400 font-bold uppercase text-[10px]">FREE</span>
                        ) : (
                          `$${shippingCost.toFixed(2)}`
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated Tax</span>
                      <span className="font-mono text-white font-medium">${estimatedTax.toFixed(2)}</span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-bold text-white">
                      <span>Total</span>
                      <span className="font-mono text-amber-400 text-base">${orderTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-300">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                    <span>Luminate / SoundScan & OCC verified chart eligibility on all purchases.</span>
                  </div>

                  <button
                    onClick={() => setIsCheckingOut(true)}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black font-black uppercase tracking-wider text-xs shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98]"
                  >
                    <span>Proceed to Instant Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </motion.div>
          </div>

          {/* CHECKOUT MODAL OVERLAY */}
          <AnimatePresence>
            {isCheckingOut && (
              <div className="fixed inset-0 z-60 flex items-center justify-center p-3 bg-black/85 backdrop-blur-md">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="w-full max-w-[400px] bg-neutral-900 border border-white/15 rounded-2xl shadow-2xl p-4 text-white space-y-4 max-h-[90vh] overflow-y-auto"
                >
                  {checkoutStep === 'form' ? (
                    <>
                      <div className="flex justify-between items-start border-b border-white/10 pb-4">
                        <div>
                          <h3 className="text-xl font-bold">Secure Direct-To-Fan Checkout</h3>
                          <p className="text-xs text-white/50 mt-1">Official {artist.name} Storefront • Billboard Verified</p>
                        </div>
                        <button
                          onClick={() => setIsCheckingOut(false)}
                          className="p-1 rounded-full text-white/50 hover:text-white"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="space-y-4 text-xs">
                        <div>
                          <label className="block text-white/70 mb-1 font-medium">Customer Full Name</label>
                          <input
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full bg-neutral-950 border border-white/15 rounded-lg px-3 py-2 text-white text-xs focus:border-amber-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-white/70 mb-1 font-medium">Email Address for Lossless Download & Receipt</label>
                          <input
                            type="email"
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            className="w-full bg-neutral-950 border border-white/15 rounded-lg px-3 py-2 text-white text-xs focus:border-amber-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-white/70 mb-1 font-medium">Shipping Address</label>
                          <input
                            type="text"
                            value={customerAddress}
                            onChange={(e) => setCustomerAddress(e.target.value)}
                            className="w-full bg-neutral-950 border border-white/15 rounded-lg px-3 py-2 text-white text-xs focus:border-amber-400 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-white/70 mb-1.5 font-medium">Shipping Tier</label>
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setShippingMethod('standard')}
                              className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                                shippingMethod === 'standard'
                                  ? 'border-amber-400 bg-amber-500/10 text-white'
                                  : 'border-white/10 bg-neutral-950 text-white/70'
                              }`}
                            >
                              <span className="font-bold">Standard Tracked</span>
                              <span className="text-[11px] text-white/50 mt-1">3-5 Business Days</span>
                              <span className="font-mono font-bold mt-2 text-amber-400">
                                {hasFreeShipping ? 'FREE ($0.00)' : '$7.00'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setShippingMethod('express')}
                              className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                                shippingMethod === 'express'
                                  ? 'border-amber-400 bg-amber-500/10 text-white'
                                  : 'border-white/10 bg-neutral-950 text-white/70'
                              }`}
                            >
                              <span className="font-bold">Express Priority</span>
                              <span className="text-[11px] text-white/50 mt-1">1-2 Business Days</span>
                              <span className="font-mono font-bold mt-2 text-amber-400">$14.00</span>
                            </button>
                          </div>
                        </div>

                        {/* Order Summary in Modal */}
                        <div className="bg-neutral-950 p-4 rounded-xl border border-white/10 space-y-2">
                          <div className="flex justify-between font-medium">
                            <span className="text-white/70">Cart Subtotal ({cart.length} items)</span>
                            <span className="font-mono text-white">${subtotal.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-white/50 text-[11px]">
                            <span>Shipping</span>
                            <span className="font-mono text-white">${shippingCost.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between text-white/50 text-[11px]">
                            <span>Sales Tax</span>
                            <span className="font-mono text-white">${estimatedTax.toFixed(2)}</span>
                          </div>
                          <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-bold text-white">
                            <span>Total Charge</span>
                            <span className="font-mono text-amber-400 text-base">${orderTotal.toFixed(2)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => setIsCheckingOut(false)}
                          className="flex-1 py-3 rounded-xl border border-white/15 hover:bg-white/10 text-white font-bold text-xs uppercase transition-colors"
                        >
                          Back to Cart
                        </button>
                        <button
                          type="button"
                          onClick={handleCompleteOrder}
                          className="flex-1 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider shadow-lg shadow-amber-400/20 transition-colors"
                        >
                          Complete Order (${orderTotal.toFixed(2)})
                        </button>
                      </div>
                    </>
                  ) : (
                    /* SUCCESS STATE */
                    <div className="text-center py-6 space-y-6">
                      <div className="w-16 h-16 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center mx-auto text-emerald-400 animate-bounce">
                        <CheckCircle2 className="w-8 h-8" />
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-2xl font-bold text-white">Order Confirmed!</h3>
                        <p className="text-xs text-white/60 max-w-sm mx-auto">
                          Thank you, <span className="text-white font-bold">{customerName}</span>! Your order has been dispatched to fulfillment.
                        </p>
                      </div>

                      {/* Chart Verification Box */}
                      <div className="bg-neutral-950 p-4 rounded-xl border border-white/10 text-left space-y-2 text-xs">
                        <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider text-[10px]">
                          <Award className="w-4 h-4" />
                          <span>SoundScan & Official Charts Verification</span>
                        </div>
                        <p className="text-white/70">
                          Order Number: <span className="font-mono text-white font-bold">#ORD-{Math.floor(100000 + Math.random() * 900000)}</span>
                        </p>
                        <p className="text-white/70">
                          Units Logged: <span className="font-mono text-emerald-400 font-bold">{cart.reduce((a, b) => a + b.quantity, 0)} Pure Units</span> towards Billboard 200 / Hot 100 tracking.
                        </p>
                        <p className="text-white/50 text-[11px]">
                          Digital download link dispatched to {customerEmail}.
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={handleFinishAndReset}
                        className="w-full py-3.5 rounded-xl bg-white hover:bg-neutral-200 text-black font-black text-xs uppercase tracking-wider transition-colors"
                      >
                        Return to Storefront
                      </button>
                    </div>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>
  );
};
