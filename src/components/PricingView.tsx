import React, { useState } from 'react';
import { Check, ChevronDown, CreditCard, QrCode, Smartphone, Wallet } from 'lucide-react';
import { motion } from 'framer-motion';
import { TranslationDict } from '../i18n/translations';
import { Locale, UserPlan } from '../types/planner';

interface PricingViewProps {
  t: TranslationDict;
  locale: Locale;
  currentPlan: UserPlan;
  onSelectPlan: (plan: UserPlan) => void;
}

export const PricingView: React.FC<PricingViewProps> = ({
  t,
  locale,
  currentPlan,
  onSelectPlan,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const tiers: {
    id: UserPlan;
    data: {
      name: string;
      audience: string;
      price: string;
      cadence: string;
      cta: string;
      features: string[];
      popularLabel?: string;
    };
    highlight?: boolean;
  }[] = [
    { id: 'free', data: t.pricing.tiers.free },
    { id: 'pro', data: t.pricing.tiers.pro, highlight: true },
    { id: 'studio', data: t.pricing.tiers.studio },
  ];

  const paymentSummary =
    locale === 'id'
      ? [
          { icon: <QrCode className="w-4 h-4" />, label: 'QRIS' },
          { icon: <Smartphone className="w-4 h-4" />, label: 'DANA / OVO / ShopeePay' },
          { icon: <Wallet className="w-4 h-4" />, label: 'VA BCA & Mandiri' },
        ]
      : [
          { icon: <CreditCard className="w-4 h-4" />, label: 'Visa / Mastercard / Amex' },
          { icon: <Smartphone className="w-4 h-4" />, label: 'Apple Pay & Google Pay' },
          { icon: <Wallet className="w-4 h-4" />, label: 'PayPal' },
        ];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 pt-12 pb-24">
      <div className="text-center max-w-2xl mx-auto">
        <div className="text-xs font-semibold text-[#5B5FEF]">{t.pricing.kicker}</div>
        <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-[#141413] dark:text-[#F4F3EF]">
          {t.pricing.title}
        </h1>
        <p className="mt-4 text-base text-[#5C5B57] dark:text-[#A1A09A]">
          {t.pricing.subtitle}
        </p>
        <p className="mt-2 text-xs font-semibold text-[#10B981]">
          {t.pricing.paymentRegionNote}
        </p>
      </div>

      {/* Tier Cards */}
      <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
        {tiers.map(({ id, data, highlight }) => {
          const isCurrent = currentPlan === id;
          return (
            <div
              key={id}
              className={`bento-card rounded-3xl p-7 flex flex-col justify-between ${
                highlight
                  ? 'bg-[#FFFFFF] dark:bg-[#1A1A22] ring-1 ring-[#5B5FEF]/30'
                  : 'bg-white dark:bg-[#181816]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#141413] dark:text-[#F4F3EF]">
                    {data.name}
                  </h2>
                  {data.popularLabel && (
                    <span className="text-xs font-bold text-[#5B5FEF]">{data.popularLabel}</span>
                  )}
                  {isCurrent && !data.popularLabel && (
                    <span className="text-xs font-bold text-[#10B981]">{t.pricing.currentPlan}</span>
                  )}
                </div>
                <p className="text-xs text-[#5C5B57] dark:text-[#A1A09A] mt-1">{data.audience}</p>

                <div className="mt-6 flex items-baseline gap-2">
                  <span className="text-4xl font-extrabold font-mono-nums tracking-tight text-[#141413] dark:text-[#F4F3EF]">
                    {data.price}
                  </span>
                  <span className="text-xs text-[#5C5B57] dark:text-[#A1A09A]">{data.cadence}</span>
                </div>

                <ul className="mt-6 space-y-3 pt-6 border-t border-[#E3E1D9] dark:border-[#2E2E2B] text-sm text-[#141413] dark:text-[#F4F3EF]">
                  {data.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent && id !== 'free'}
                onClick={() => onSelectPlan(id)}
                className={`mt-8 w-full h-11 rounded-xl text-sm font-bold cursor-pointer disabled:opacity-60 ${
                  highlight ? 'btn-tactile-primary' : 'btn-tactile-ink'
                }`}
              >
                {isCurrent ? t.pricing.currentPlan : data.cta}
              </button>
            </div>
          );
        })}
      </div>

      {/* Accepted Payment Channels */}
      <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-[#5C5B57] dark:text-[#A1A09A]">
        {paymentSummary.map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            {item.icon}
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {/* FAQs */}
      <div className="mt-20 max-w-2xl mx-auto">
        <h2 className="text-2xl font-extrabold text-[#141413] dark:text-[#F4F3EF] text-center">
          {t.pricing.faqTitle}
        </h2>
        <div className="mt-6 divide-y divide-[#E3E1D9] dark:divide-[#2E2E2B] border-y border-[#E3E1D9] dark:border-[#2E2E2B]">
          {t.pricing.faqs.map((faq, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left font-bold text-sm text-[#141413] dark:text-[#F4F3EF] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <p className="pb-4 text-sm text-[#5C5B57] dark:text-[#A1A09A] leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
