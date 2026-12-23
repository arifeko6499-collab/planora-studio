import { CheckoutOrder, Currency, Locale, PaymentMethodId, PaymentResult, UserPlan } from '../types/planner';

/**
 * Modular payment gateway adapter for Planora Studio.
 *
 * Indonesia (IDR / ID mode):
 *   Swap simulatePayment() with your backend endpoint creating a transaction via:
 *   - Midtrans Snap (QRIS, DANA, OVO, ShopeePay, BCA/Mandiri VA)
 *   - Xendit Invoices / Payment Requests
 *   - Mayar Checkout Links
 *
 * International (USD / EN mode):
 *   Swap simulatePayment() with your backend endpoint creating a session via:
 *   - Stripe Checkout (Card, Apple Pay, Google Pay)
 *   - Lemon Squeezy Overlay Checkout
 *   - Paddle Billing
 */

export const PLAN_PRICES: Record<Exclude<UserPlan, 'free'>, Record<Currency, number>> = {
  pro: {
    USD: 19,
    IDR: 149000,
  },
  studio: {
    USD: 49,
    IDR: 349000,
  },
};

export const PAYMENT_METHODS_BY_CURRENCY: Record<Currency, PaymentMethodId[]> = {
  IDR: ['qris', 'dana', 'ovo', 'shopeepay', 'va_bca', 'va_mandiri'],
  USD: ['card', 'wallet', 'paypal'],
};

export function formatPrice(amount: number, currency: Currency): string {
  if (currency === 'IDR') {
    return `Rp${Math.round(amount).toLocaleString('id-ID')}`;
  }
  return `$${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

export function validatePromoCode(code: string): { valid: boolean; discountRate: number } {
  const normalized = code.trim().toUpperCase();
  if (normalized === 'PLANORA20' || normalized === 'HEMAT20') {
    return { valid: true, discountRate: 0.2 };
  }
  return { valid: false, discountRate: 0 };
}

export function getCurrencyForLocale(locale: Locale): Currency {
  return locale === 'id' ? 'IDR' : 'USD';
}

export const paymentService = {
  async processCheckout(order: CheckoutOrder): Promise<PaymentResult> {
    // Simulate gateway handshake latency
    await new Promise((resolve) => setTimeout(resolve, 1300));

    const isIndonesia = order.currency === 'IDR';
    const gateway: PaymentResult['gateway'] = isIndonesia
      ? order.paymentMethod === 'qris'
        ? 'midtrans'
        : order.paymentMethod.startsWith('va_')
        ? 'xendit'
        : 'mayar'
      : order.paymentMethod === 'paypal'
      ? 'paddle'
      : order.paymentMethod === 'wallet'
      ? 'lemon_squeezy'
      : 'stripe';

    const prefix = isIndonesia ? 'PNR-ID' : 'PNR-GL';
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();

    return {
      success: true,
      transactionId: `${prefix}-${suffix}`,
      gateway,
      status: 'paid',
      paidAt: new Date().toISOString(),
      planId: order.planId,
      message: isIndonesia
        ? 'Pembayaran simulasi berhasil dikonfirmasi.'
        : 'Simulated payment confirmed successfully.',
    };
  },
};
