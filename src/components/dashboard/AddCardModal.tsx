import React, { useEffect, useState } from 'react';

export interface CardItem {
  id: string;
  cardholderName: string;
  network: 'Visa' | 'Mastercard' | 'Amex' | 'Discover';
  lastFour: string;
  expMonth: string;
  expYear: string;
  nickname: string;
  isDefault: boolean;
  bgGradient: string;
}

/**
 * Demo cards only. This portal runs on sample data and never collects a full
 * card number or security code (CVC) — only the brand, last four digits and
 * expiry shown below are kept.
 */
const DEMO_CARD_OPTIONS = [
  {
    id: 'visa',
    network: 'Visa',
    lastFour: '4242',
    gradient: 'from-blue-800 via-indigo-900 to-slate-900',
  },
  {
    id: 'mastercard',
    network: 'Mastercard',
    lastFour: '8812',
    gradient: 'from-orange-700 via-rose-800 to-amber-900',
  },
  {
    id: 'amex',
    network: 'Amex',
    lastFour: '1008',
    gradient: 'from-slate-700 to-neutral-900',
  },
] as const;

type DemoCardId = (typeof DEMO_CARD_OPTIONS)[number]['id'];

interface AddCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddCard: (card: CardItem) => void;
}

export const AddCardModal: React.FC<AddCardModalProps> = ({
  isOpen,
  onClose,
  onAddCard,
}) => {
  const [demoCardId, setDemoCardId] = useState<DemoCardId>('visa');
  const [expDate, setExpDate] = useState('');
  const [name, setName] = useState('');
  const [billingZip, setBillingZip] = useState('');
  const [nickname, setNickname] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [error, setError] = useState('');

  // Start from a clean form every time the dialog is opened
  useEffect(() => {
    if (!isOpen) return;
    setDemoCardId('visa');
    setExpDate('');
    setName('');
    setBillingZip('');
    setNickname('');
    setIsDefault(false);
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let raw = e.target.value.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      raw = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    }
    setExpDate(raw);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!expDate.includes('/') || expDate.length < 5) {
      setError('Please enter a valid expiration date (MM/YY)');
      return;
    }
    const [expMonthRaw, expYearRaw] = expDate.split('/');
    const monthNumber = Number(expMonthRaw);
    if (monthNumber < 1 || monthNumber > 12) {
      setError('Expiry month must be between 01 and 12');
      return;
    }
    const expiry = new Date(2000 + Number(expYearRaw), monthNumber, 0, 23, 59, 59);
    if (expiry.getTime() < Date.now()) {
      setError('This card has expired — please use a valid expiry');
      return;
    }
    if (!name.trim()) {
      setError('Please enter the cardholder name');
      return;
    }

    const preset =
      DEMO_CARD_OPTIONS.find((option) => option.id === demoCardId) ?? DEMO_CARD_OPTIONS[0];

    const newCard: CardItem = {
      id: `card-${Date.now()}`,
      cardholderName: name.trim(),
      network: preset.network,
      lastFour: preset.lastFour,
      expMonth: expMonthRaw,
      expYear: expYearRaw,
      nickname: nickname.trim() || `${preset.network} •••• ${preset.lastFour}`,
      isDefault,
      bgGradient: preset.gradient,
    };

    onAddCard(newCard);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative border border-black/10 flex flex-col text-left max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-full transition-colors cursor-pointer"
          aria-label="Close"
        >
          <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
            <use href="#close" />
          </svg>
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
            <span className="material-icons text-xl">credit_card</span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-neutral-900">Add a payment method (demo)</h3>
            <p className="text-xs text-neutral-500">
              Pick a demo card below. No card number or security code is collected.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <fieldset>
            <legend className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
              Demo card
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_CARD_OPTIONS.map((option) => (
                <label
                  key={option.id}
                  className={`cursor-pointer rounded-xl border p-3 text-center transition-colors focus-within:ring-2 focus-within:ring-blue-500 ${
                    demoCardId === option.id
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-neutral-300 hover:border-neutral-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="demo-card"
                    value={option.id}
                    checked={demoCardId === option.id}
                    onChange={() => setDemoCardId(option.id)}
                    className="sr-only"
                  />
                  <span className="block text-xs font-bold text-neutral-900">{option.network}</span>
                  <span className="block text-[11px] font-mono text-neutral-500">
                    •••• {option.lastFour}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
              Expiration (MM/YY)
            </label>
            <input
              type="text"
              value={expDate}
              onChange={handleExpChange}
              placeholder="MM/YY"
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
              Cardholder name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name as on card"
              className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                Billing postal code
              </label>
              <input
                type="text"
                value={billingZip}
                onChange={(e) => setBillingZip(e.target.value)}
                placeholder="ZIP / Postal code"
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-700 uppercase tracking-wider mb-1.5">
                Nickname (optional)
              </label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="e.g. Travel card"
                className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-neutral-300 cursor-pointer"
              />
              <span className="text-sm text-neutral-700 font-medium">
                Make this the default payment method for embassy fees and consular applications
              </span>
            </label>
          </div>

          <p className="text-[11px] text-neutral-500 leading-relaxed">
            Demo mode: only the card brand, last four digits and expiry are kept on this device.
            Never enter a real card number or CVC anywhere in this portal.
          </p>

          <div className="pt-4 flex items-center justify-end gap-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 text-sm font-medium text-white bg-[#1a73e8] hover:bg-[#1557b0] rounded-full transition-colors shadow-sm active:scale-[0.98] cursor-pointer"
            >
              Save card
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
