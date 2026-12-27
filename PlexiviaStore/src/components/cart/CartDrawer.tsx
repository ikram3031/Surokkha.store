import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight } from 'lucide-react';
import { useStore, isCartFreeDelivery } from '../../store/useStore';
import { CONFIG } from '../../config';
import { useSiteConfig } from '../../context/SiteConfigContext';

// Renders the slide-over shopping cart drawer with smooth open and close transitions
export const CartDrawer: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const {
    isCartOpen,
    setIsCartOpen,
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartSubtotal,
    getCartItemCount,
    siteWideOffers,
    isLoggedIn,
    navigateTo,
  } = useStore();

  useEffect(() => {
    if (!isCartOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCartOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCartOpen, setIsCartOpen]);

  const subtotal = getCartSubtotal();
  const itemCount = getCartItemCount();
  const freeShipping = isCartFreeDelivery(cart, subtotal, siteWideOffers, isLoggedIn);

  // Navigates to checkout and closes the cart drawer
  const handleCheckout = () => {
    setIsCartOpen(false);
    navigateTo('checkout');
  };

  return (
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setIsCartOpen(false)}
            aria-hidden="true"
          />

          <div className="fixed inset-y-0 right-0 max-w-md w-full flex pl-10 pointer-events-none">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320, mass: 0.85 }}
              className="w-full bg-plexivia-dark border-l border-plexivia-border p-6 flex flex-col justify-between shadow-2xl pointer-events-auto"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cart-drawer-title"
            >
          {/* Drawer Header */}
          <div className="flex items-center justify-between pb-5 border-b border-plexivia-border">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-plexivia-cyan" />
              <h2 id="cart-drawer-title" className="text-lg font-bold text-plexivia-white">
                Your Cart
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-plexivia-card text-plexivia-cyan border border-plexivia-border">
                {itemCount} {itemCount === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 bg-[#DC143C] hover:bg-[#B91C1C] text-white rounded-lg transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto py-5 space-y-4 divide-y divide-plexivia-border/40">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-plexivia-surface border border-plexivia-border flex items-center justify-center text-plexivia-muted mb-4">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="text-base font-bold text-plexivia-white mb-1">Your cart is empty</h3>
                <p className="text-xs text-plexivia-muted max-w-xs mb-6">
                  Browse our products and add your favorites to the cart.
                </p>
                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    navigateTo('shop');
                  }}
                  className="px-6 py-2.5 rounded-full bg-plexivia-cyan text-plexivia-dark font-bold text-xs hover:bg-plexivia-green transition-colors"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              cart.map(({ product, quantity }) => (
                <div key={product.id} className="pt-4 first:pt-0 flex items-start gap-4">
                  {/* Thumbnail */}
                  <div
                    onClick={() => {
                      setIsCartOpen(false);
                      navigateTo('product-details', product.id);
                    }}
                    className="w-20 h-20 rounded-xl overflow-hidden bg-plexivia-surface border border-plexivia-border flex-shrink-0 cursor-pointer"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Info & Quantity */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        onClick={() => {
                          setIsCartOpen(false);
                          navigateTo('product-details', product.id);
                        }}
                        className="text-sm font-semibold text-plexivia-white truncate cursor-pointer hover:text-plexivia-cyan"
                      >
                        {product.name}
                      </h4>
                      <button
                        onClick={() => removeFromCart(product.id)}
                        className="bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 p-1.5 rounded-lg transition-colors cursor-pointer"
                        aria-label={`Remove ${product.name}`}
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs font-bold text-plexivia-cyan mt-1">
                      {product.priceFormatted}
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center rounded-lg bg-plexivia-surface border border-plexivia-border p-0.5">
                        <button
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="w-7 h-7 flex items-center justify-center text-plexivia-muted hover:text-plexivia-white transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-plexivia-white">
                          {quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          className="w-7 h-7 flex items-center justify-center text-plexivia-muted hover:text-plexivia-white transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs font-semibold text-plexivia-muted">
                        {CONFIG.currencySymbol}{(product.price * quantity).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Footer */}
          {cart.length > 0 && (
            <div className="pt-5 border-t border-plexivia-border space-y-4">
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-plexivia-muted">
                  <span>Subtotal</span>
                  <span className="text-base font-extrabold text-plexivia-white">
                    {CONFIG.currencySymbol}{subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-plexivia-muted">
                  <span>Shipping</span>
                  <span className="text-plexivia-green font-semibold">
                    {freeShipping ? 'Free Shipping' : 'Calculated at checkout'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  onClick={handleCheckout}
                  className="w-full py-3.5 px-4 bg-plexivia-cyan hover:bg-plexivia-green text-plexivia-dark font-bold text-sm rounded-xl transition-all shadow-lg shadow-plexivia-cyan/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="flex items-center justify-between">
                  <button
                    onClick={clearCart}
                    className="text-xs bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer"
                  >
                    Clear Cart
                  </button>
                  <span className="text-[11px] text-plexivia-muted">
                    Secure Checkout • {siteConfig.name}
                  </span>
                </div>
              </div>
            </div>
          )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};
