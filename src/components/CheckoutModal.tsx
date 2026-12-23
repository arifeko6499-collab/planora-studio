import React, { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Loader2, QrCode, Smartphone, Wallet, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { TranslationDict } from '../i18n/translations';
import {
  formatPrice,
  getCurrencyForLocale,
  PAYMENT_METHODS_BY_CURRENCY,
  paymentService,
  PLAN_PRICES,
  validatePromoCode,
} from '../services/paymentService';
import { Locale, PaymentMethodId, PaymentResult, UserPlan, UserProfile } from '../types/planner';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  planId: Exclude<UserPlan, 'free'>;
  locale: Locale;
  t: TranslationDict;
  user: UserProfile | null;
  onSuccess: (planId: Exclude<UserPlan, 'free'>, result: PaymentResult) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  planId,
  locale,
  t,
  user,
  onSuccess,
}) => {
  const currency = getCurrencyForLocale(locale);
  const methods = PAYMENT_METHODS_BY_CURRENCY[currency];
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>(methods[0]);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoState, setPromoState] = useState<'none' | 'applied' | 'invalid'>('none');
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState<PaymentResult | null>(null);

  useEffect(() => {
    setSelectedMethod(PAYMENT_METHODS_BY_CURRENCY[currency][0]);
  }, [currency]);

  useEffect(() => {
    if (isOpen && user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
    }
  }, [isOpen, user]);

  const basePrice = PLAN_PRICES[planId][currency];
  const discountRate = promoState === 'applied' ? 0.2 : 0;
  const discountAmount = Math.round(basePrice * discountRate);
  const finalAmount = basePrice - discountAmount;

  const planName = planId === 'studio' ? t.pricing.tiers.studio.name : t.pricing.tiers.pro.name;

  const handleApplyPromo = () => {
    const res = validatePromoCode(promoInput);
    setPromoState(res.valid ? 'applied' : 'invalid');
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    try {
      const result = await paymentService.processCheckout({
        planId,
        currency,
        amount: basePrice,
        discountAmount,
        finalAmount,
        promoCode: promoState === 'applied' ? promoInput.toUpperCase() : undefined,
        paymentMethod: selectedMethod,
        customerName: customerName.trim() || 'Planora Customer',
        customerEmail: customerEmail.trim() || 'customer@planora.studio',
        customerPhone: customerPhone.trim() || undefined,
      });
      setReceipt(result);
      onSuccess(planId, result);
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#5B5FEF', '#10B981', '#FACC15'],
      });
    } finally {
      setProcessing(false);
    }
  };

  const closeModal = () => {
    setReceipt(null);
    setPromoState('none');
    setPromoInput('');
    onClose();
  };

  const getMethodIcon = (id: PaymentMethodId) => {
    if (id === 'qris') return <QrCode className="w-4 h-4" />;
    if (id === 'dana' || id === 'ovo' || id === 'shopeepay') return <Smartphone className="w-4 h-4" />;
    if (id === 'card') return <CreditCard className="w-4 h-4" />;
    return <Wallet className="w-4 h-4" />;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={processing ? undefined : closeModal}
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl my-auto rounded-2xl border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#181817] p-6 sm:p-7 shadow-studio relative max-h-[92vh] overflow-y-auto studio-scroll"
          >
            {!processing && (
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-[#F0EFEA] dark:hover:bg-[#222220] flex items-center justify-center text-[#5C5B57] dark:text-[#A1A09A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {receipt ? (
              <div className="py-6 text-center">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#10B981]/15 text-[#10B981] flex items-center justify-center">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                <h2 className="text-2xl font-extrabold text-[#141413] dark:text-[#F4F3EF] mt-5">
                  {t.checkout.successTitle}
                </h2>
                <p className="text-sm text-[#5C5B57] dark:text-[#A1A09A] mt-2 max-w-sm mx-auto">
                  {t.checkout.successDesc}
                </p>
                <div className="mt-5 p-4 rounded-xl bg-[#F8F7F4] dark:bg-[#222220] text-xs space-y-1.5 text-left max-w-xs mx-auto">
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57] dark:text-[#A1A09A]">{t.checkout.transactionId}</span>
                    <span className="font-mono-nums font-semibold text-[#141413] dark:text-[#F4F3EF]">
                      {receipt.transactionId}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57] dark:text-[#A1A09A]">{t.auth.profilePlan}</span>
                    <span className="font-semibold text-[#141413] dark:text-[#F4F3EF]">{planName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5C5B57] dark:text-[#A1A09A]">{t.checkout.total}</span>
                    <span className="font-mono-nums font-bold text-[#10B981]">
                      {formatPrice(finalAmount, currency)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="mt-6 h-11 px-8 rounded-xl bg-[#5B5FEF] hover:bg-[#4B4FD8] text-white text-sm font-bold cursor-pointer"
                >
                  {t.checkout.continueToStudio}
                </button>
              </div>
            ) : (
              <form onSubmit={handlePay}>
                <h2 className="text-2xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
                  {t.checkout.title}
                </h2>
                <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] mt-1">
                  {t.checkout.subtitle}
                </p>
                <div className="mt-2 text-[11px] font-semibold text-[#5B5FEF]">
                  {t.checkout.gatewayBadge}
                </div>

                {/* Customer details */}
                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                      {t.checkout.nameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#0F0F0E] text-sm text-[#141413] dark:text-[#F4F3EF]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                      {t.checkout.emailLabel}
                    </label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#0F0F0E] text-sm text-[#141413] dark:text-[#F4F3EF]"
                    />
                  </div>
                </div>
                {locale === 'id' && (
                  <div className="mt-3">
                    <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                      {t.checkout.phoneLabel}{' '}
                      <span className="font-normal text-[#5C5B57] dark:text-[#A1A09A]">
                        ({t.checkout.phoneOptional})
                      </span>
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#0F0F0E] text-sm text-[#141413] dark:text-[#F4F3EF]"
                    />
                  </div>
                )}

                {/* Payment methods (localized IDR / USD) */}
                <div className="mt-5">
                  <div className="text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-2">
                    {t.checkout.paymentMethodLabel}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {methods.map((mId) => {
                      const active = selectedMethod === mId;
                      return (
                        <button
                          key={mId}
                          type="button"
                          onClick={() => setSelectedMethod(mId)}
                          className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                            active
                              ? 'border-[#5B5FEF] bg-[#5B5FEF]/8 dark:bg-[#5B5FEF]/15'
                              : 'border-[#E3E1D9] dark:border-[#2E2E2B] hover:border-[#5B5FEF]/40'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-[#5B5FEF] text-white'
                                : 'bg-[#F0EFEA] dark:bg-[#222220] text-[#141413] dark:text-[#F4F3EF]'
                            }`}
                          >
                            {getMethodIcon(mId)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#141413] dark:text-[#F4F3EF] truncate">
                              {t.checkout.methods[mId].name}
                            </div>
                            <div className="text-[11px] text-[#5C5B57] dark:text-[#A1A09A] truncate">
                              {t.checkout.methods[mId].sub}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Promo code */}
                <div className="mt-5">
                  <label className="block text-xs font-semibold text-[#141413] dark:text-[#F4F3EF] mb-1">
                    {t.checkout.promoLabel}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => {
                        setPromoInput(e.target.value);
                        if (promoState !== 'none') setPromoState('none');
                      }}
                      placeholder={t.checkout.promoPlaceholder}
                      className="flex-1 h-10 px-3 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] bg-white dark:bg-[#0F0F0E] text-sm uppercase text-[#141413] dark:text-[#F4F3EF]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="h-10 px-4 rounded-lg border border-[#E3E1D9] dark:border-[#2E2E2B] text-xs font-bold text-[#141413] dark:text-[#F4F3EF] hover:bg-[#F0EFEA] dark:hover:bg-[#222220] cursor-pointer"
                    >
                      {t.checkout.promoApply}
                    </button>
                  </div>
                  <p
                    className={`text-[11px] mt-1 ${
                      promoState === 'applied'
                        ? 'text-[#10B981] font-semibold'
                        : promoState === 'invalid'
                        ? 'text-[#FF6B57] font-semibold'
                        : 'text-[#5C5B57] dark:text-[#A1A09A]'
                    }`}
                  >
                    {promoState === 'applied'
                      ? t.checkout.promoApplied
                      : promoState === 'invalid'
                      ? t.checkout.promoInvalid
                      : t.checkout.promoHint}
                  </p>
                </div>

                {/* Totals */}
                <div className="mt-5 pt-4 border-t border-[#E3E1D9] dark:border-[#2E2E2B] space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#5C5B57] dark:text-[#A1A09A]">
                    <span>{planName}</span>
                    <span className="font-mono-nums">{formatPrice(basePrice, currency)}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#10B981]">
                      <span>{t.checkout.discount} (20%)</span>
                      <span className="font-mono-nums">-{formatPrice(discountAmount, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-extrabold text-base text-[#141413] dark:text-[#F4F3EF] pt-1.5">
                    <span>{t.checkout.total}</span>
                    <span className="font-mono-nums">{formatPrice(finalAmount, currency)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={processing}
                  className="mt-5 w-full h-12 rounded-xl btn-tactile-primary text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                >
                  {processing && <Loader2 className="w-4 h-4 animate-spin" />}
                  {processing
                    ? t.checkout.processing
                    : `${t.checkout.payNow} · ${formatPrice(finalAmount, currency)}`}
                </button>
                <p className="text-[11px] text-center text-[#5C5B57] dark:text-[#A1A09A] mt-3">
                  {t.checkout.sandboxNotice}
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
