import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import RelatedGuides from '../components/RelatedGuides';
import { GST_RATES } from '../utils/gstCalculator';
import { formatCurrencyIN, formatGstRatePercent } from '../utils/invoiceRule46';
import {
  DEFAULT_CALC_RATE,
  GST_CALC_MODES,
  SUPPLY_TYPES,
  calculateGstBreakdown,
  buildGstSummaryText,
  getStoredCalculatorRate,
  saveStoredCalculatorRate,
  buildInvoicePrefillUrl,
  saveInvoicePrefillSession
} from '../utils/gstCalculatorTool';
import {
  Calculator,
  Copy,
  Check,
  Share2,
  ArrowRight,
  Clock,
  ChevronDown,
  X,
  FilePlus,
  Info
} from 'lucide-react';

export const GST_CALCULATOR_TITLE = 'GST Calculator Online — Add or Remove GST (Free)';
export const GST_CALCULATOR_DESCRIPTION =
  'Free online GST calculator. Add or remove GST at 5%, 18%, 40% with CGST, SGST, IGST breakup. GST jodein ya hatayein — turant result, free bill bhi banayein.';

export const GST_CALCULATOR_FAQS = [
  {
    question: 'GST calculator se inclusive amount (reverse GST) kaise nikaalein?',
    answer:
      '"GST Hatayein (Inclusive / Reverse)" mode chunein, total MRP ya bill amount daalein aur GST % select karein. Calculator turant formula (Amount × 100 / (100 + Rate)) se asli Taxable Value aur uske andar shamil GST amount alag-alag dikha deta hai.'
  },
  {
    question: '18% GST calculate karne ka sahi formula kya hai?',
    answer:
      'Agar amount mein GST jodna hai (Exclusive), toh GST = Amount × 18 / 100 aur Kul Bill = Amount + GST. Agar 18% GST pehle se joda hua hai (Inclusive), toh Taxable Value = Amount × 100 / 118 aur GST = Amount − Taxable Value.'
  },
  {
    question: 'CGST + SGST aur IGST kab lagta hai?',
    answer:
      'Jab bechne wali dukaan aur customer dono ek hi state mein hon (Intra-State), toh kul GST aadha-aadha CGST aur SGST mein bat jata hai (jaise 18% par 9% CGST + 9% SGST). Jab supply do alag states ke beech ho (Inter-State), toh poora tax IGST ke roop mein lagta hai.'
  },
  {
    question: 'Kya calculator se seedha GST bill banaya ja sakta hai?',
    answer:
      'Haan. Result ke neeche "Is Amount Ka GST Bill Banao" button dabane par GSTBillo ka free bill maker khul jata hai, jisme calculated taxable rate aur selected GST % pehle se bhara milta hai — aap bina signup ke 20 second mein PDF bill download kar sakte hain.'
  },
  {
    question: 'India mein kaun-kaun se GST rate slabs lagu hote hain?',
    answer:
      'Mukhya GST slabs 0%, 5%, 18% aur 40% hain. Iske alawa sone-chandi aur jewellery par 3% aur rough diamonds par 0.25% special rate lagta hai. Apne product ya service ka sahi rate CBIC / GST portal par zaroor check karein.'
  }
];

export const GST_CALCULATOR_SCHEMA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebApplication',
      name: 'GSTBillo Free GST Calculator',
      url: 'https://gstbillo.com/gst-calculator',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Web, Android, iOS, Windows, macOS',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR'
      }
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: 'https://gstbillo.com/'
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'GST Calculator',
          item: 'https://gstbillo.com/gst-calculator'
        }
      ]
    },
    {
      '@type': 'FAQPage',
      mainEntity: GST_CALCULATOR_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer
        }
      }))
    }
  ]
};

export default function GstCalculator() {
  const navigate = useNavigate();

  const [amountInput, setAmountInput] = useState('1000');
  const [mode, setMode] = useState(GST_CALC_MODES.EXCLUSIVE);
  const [rate, setRate] = useState(DEFAULT_CALC_RATE);
  const [isCustomRate, setIsCustomRate] = useState(false);
  const [customRateInput, setCustomRateInput] = useState('');
  const [supplyType, setSupplyType] = useState(SUPPLY_TYPES.INTRA);
  const [copied, setCopied] = useState(false);

  // Restore last used GST rate after hydration
  useEffect(() => {
    const savedRate = getStoredCalculatorRate();
    setRate(savedRate);
    if (!GST_RATES.includes(savedRate)) {
      setIsCustomRate(true);
      setCustomRateInput(String(savedRate));
    }
  }, []);

  const handleSelectSlab = (slab) => {
    setIsCustomRate(false);
    setRate(slab);
    saveStoredCalculatorRate(slab);
  };

  const handleEnableCustomRate = () => {
    setIsCustomRate(true);
    setCustomRateInput(String(rate));
  };

  const handleCustomRateChange = (val) => {
    setCustomRateInput(val);
    if (val === '') {
      setRate(0);
      saveStoredCalculatorRate(0);
      return;
    }
    const parsed = parseFloat(val);
    if (Number.isFinite(parsed)) {
      const clamped = Math.max(0, Math.min(100, parsed));
      setRate(clamped);
      saveStoredCalculatorRate(clamped);
    }
  };

  const result = useMemo(
    () => calculateGstBreakdown({ amount: amountInput, rate, mode, supplyType }),
    [amountInput, rate, mode, supplyType]
  );

  const summaryText = useMemo(() => buildGstSummaryText(result), [result]);

  const handleCopyResult = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = summaryText;
      ta.setAttribute('readonly', '');
      ta.style.position = 'absolute';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

  const handleCreateBillFromCalc = () => {
    if (result.taxableValue <= 0) return;
    const prefillData = {
      rate: result.taxableValue,
      gstRate: result.rate,
      supplyType: result.supplyType
    };
    saveInvoicePrefillSession(prefillData);
    navigate(buildInvoicePrefillUrl({
      taxableValue: result.taxableValue,
      gstRate: result.rate,
      supplyType: result.supplyType
    }));
  };

  const slabGuide = [
    { rate: '0%', items: 'Zaroori khane ki cheezein (taaze fal, sabzi, doodh, khula anaaj) aur kuch basic services.' },
    { rate: '5%', items: 'Packed rozmarra ke items, chai-coffee, kuch dawaiyan, budget footwear aur transport services.' },
    { rate: '18%', items: 'Standard GST slab — zyada tar electronics, hardware, kapde, FMCG, salon aur B2B services.' },
    { rate: '40%', items: 'Luxury aur demerit goods (aerated/caffeinated drinks, pan masala, kuch premium category items).' },
    { rate: '3% / 0.25%', items: 'Special rates: sone, chandi aur jewellery par 3%; rough diamonds aur stones par 0.25%.' }
  ];

  return (
    <div className="bg-[#fafafa] text-slate-900 min-h-screen font-sans antialiased">
      <SEO
        title={GST_CALCULATOR_TITLE}
        description={GST_CALCULATOR_DESCRIPTION}
        canonicalUrl="https://gstbillo.com/gst-calculator"
        schemaData={GST_CALCULATOR_SCHEMA}
        exactTitle={true}
      />

      {/* Breadcrumb Navigation */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3">
          <nav className="flex text-xs text-slate-500 space-x-2" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <span>/</span>
            <span className="text-slate-800 font-medium">GST Calculator</span>
          </nav>
        </div>
      </div>

      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-8 md:py-12">
        {/* Header */}
        <header className="mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium">
              <Clock className="w-3.5 h-3.5" />
              <span>Free Online Tool • No Signup Required</span>
            </span>
            <span className="text-xs font-medium text-slate-600">
              Last updated: 11 December 2026
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight mb-3">
            GST Calculator — Calculate GST Online
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
            Kisi bhi amount mein GST jodein (Exclusive) ya kul bill mein se shamil GST hatayein (Inclusive / Reverse GST). Turant CGST + SGST ya IGST breakup dekhein aur ek click mein us amount ka bill banayein.
          </p>
        </header>

        {/* Interactive Calculator Tool */}
        <section
          aria-label="Interactive GST Calculator"
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-12 items-start"
        >
          {/* Left: Calculator Inputs */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
            {/* Mode Toggle */}
            <div>
              <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                1. Calculation Mode Chunein
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode(GST_CALC_MODES.EXCLUSIVE)}
                  className={`py-3 px-3.5 rounded-lg border text-xs sm:text-sm font-bold text-left transition-all min-h-[48px] ${
                    mode === GST_CALC_MODES.EXCLUSIVE
                      ? 'border-blue-700 bg-blue-50 text-blue-900 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold">GST Jodein (Exclusive)</div>
                  <div className="text-[11px] font-normal text-slate-600">Base amount + GST tax jodein</div>
                </button>
                <button
                  type="button"
                  onClick={() => setMode(GST_CALC_MODES.INCLUSIVE)}
                  className={`py-3 px-3.5 rounded-lg border text-xs sm:text-sm font-bold text-left transition-all min-h-[48px] ${
                    mode === GST_CALC_MODES.INCLUSIVE
                      ? 'border-blue-700 bg-blue-50 text-blue-900 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold">GST Hatayein (Inclusive / Reverse)</div>
                  <div className="text-[11px] font-normal text-slate-600">Kul amount se taxable aur GST alag karein</div>
                </button>
              </div>
            </div>

            {/* Amount Input */}
            <div>
              <label htmlFor="gst-calc-amount" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                2. Amount (₹)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 font-bold text-base">
                  ₹
                </span>
                <input
                  id="gst-calc-amount"
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="e.g. 1000"
                  className="w-full pl-9 pr-10 py-3 rounded-lg border border-slate-300 text-lg font-mono font-bold text-slate-950 focus:border-blue-700 focus:ring-2 focus:ring-blue-100 outline-none bg-white min-h-[50px]"
                />
                {amountInput && (
                  <button
                    type="button"
                    onClick={() => setAmountInput('')}
                    aria-label="Clear amount"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {mode === GST_CALC_MODES.EXCLUSIVE
                  ? 'Bina GST wali kimat daalein — GST upar se joda jayega.'
                  : 'GST sahit MRP ya kul amount daalein — Taxable aur GST alag dikhega.'}
              </p>
            </div>

            {/* GST Rate Slabs + Custom % */}
            <div>
              <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                3. GST Rate (%)
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {GST_RATES.map((slab) => {
                  const selected = !isCustomRate && rate === slab;
                  return (
                    <button
                      key={slab}
                      type="button"
                      onClick={() => handleSelectSlab(slab)}
                      className={`py-2.5 px-2 rounded-lg border text-sm font-bold font-mono transition-all min-h-[44px] ${
                        selected
                          ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {formatGstRatePercent(slab)}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleEnableCustomRate}
                  className={`col-span-3 sm:col-span-2 py-2.5 px-3 rounded-lg border text-xs sm:text-sm font-bold transition-all min-h-[44px] ${
                    isCustomRate
                      ? 'border-blue-700 bg-blue-50 text-blue-900 ring-2 ring-blue-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Custom %
                </button>
              </div>

              {isCustomRate && (
                <div className="mt-2.5 flex items-center gap-2">
                  <label htmlFor="gst-calc-custom-rate" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                    Custom GST Rate (%):
                  </label>
                  <input
                    id="gst-calc-custom-rate"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="100"
                    step="any"
                    value={customRateInput}
                    onChange={(e) => handleCustomRateChange(e.target.value)}
                    placeholder="e.g. 12.5"
                    className="w-32 px-3 py-2 rounded-lg border border-blue-400 font-mono font-bold text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-100 min-h-[44px]"
                  />
                </div>
              )}
            </div>

            {/* Supply Type Toggle */}
            <div>
              <span className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                4. Supply Type (State)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSupplyType(SUPPLY_TYPES.INTRA)}
                  className={`py-2.5 px-3 rounded-lg border text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                    supplyType === SUPPLY_TYPES.INTRA
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Same State (CGST + SGST)
                </button>
                <button
                  type="button"
                  onClick={() => setSupplyType(SUPPLY_TYPES.INTER)}
                  className={`py-2.5 px-3 rounded-lg border text-xs sm:text-sm font-semibold transition-all min-h-[44px] ${
                    supplyType === SUPPLY_TYPES.INTER
                      ? 'border-indigo-700 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-100'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Different State (IGST)
                </button>
              </div>
            </div>
          </div>

          {/* Right: Live Results Card */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-700" />
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  GST Calculation Result
                </h2>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 border border-blue-200">
                {formatGstRatePercent(result.rate)} GST
              </span>
            </div>

            {/* Hero Final Amount */}
            <div className="rounded-xl bg-gradient-to-br from-blue-50 via-indigo-50/50 to-white border border-blue-200/80 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-blue-800 mb-1">
                Final Amount (Total Bill)
              </div>
              <div className="text-3xl font-extrabold text-slate-950 font-mono tabular-nums break-all">
                ₹{formatCurrencyIN(result.finalAmount)}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {mode === GST_CALC_MODES.INCLUSIVE
                  ? `Taxable Value: ₹${formatCurrencyIN(result.taxableValue)} + GST: ₹${formatCurrencyIN(result.totalGst)}`
                  : `₹${formatCurrencyIN(result.taxableValue)} + ${formatGstRatePercent(result.rate)} GST (₹${formatCurrencyIN(result.totalGst)})`}
              </div>
            </div>

            {/* Detailed Breakup */}
            <div className="space-y-2.5 text-sm border-b border-slate-100 pb-4">
              <div className="flex justify-between items-baseline gap-2">
                <span className="text-slate-600 font-medium">Taxable Value</span>
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  ₹{formatCurrencyIN(result.taxableValue)}
                </span>
              </div>

              {result.supplyType === SUPPLY_TYPES.INTRA ? (
                <>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-slate-600">
                      CGST ({formatGstRatePercent(result.rate / 2)})
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      ₹{formatCurrencyIN(result.cgst)}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline gap-2">
                    <span className="text-slate-600">
                      SGST ({formatGstRatePercent(result.rate / 2)})
                    </span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums">
                      ₹{formatCurrencyIN(result.sgst)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-baseline gap-2">
                  <span className="text-slate-600">
                    IGST ({formatGstRatePercent(result.rate)})
                  </span>
                  <span className="font-mono font-semibold text-slate-800 tabular-nums">
                    ₹{formatCurrencyIN(result.igst)}
                  </span>
                </div>
              )}

              <div className="flex justify-between items-baseline gap-2 pt-2 border-t border-slate-100">
                <span className="font-bold text-slate-800">Total GST</span>
                <span className="font-mono font-bold text-blue-700 tabular-nums">
                  ₹{formatCurrencyIN(result.totalGst)}
                </span>
              </div>

              <div className="flex justify-between items-baseline gap-2">
                <span className="font-bold text-slate-950">Final Amount</span>
                <span className="font-mono font-extrabold text-slate-950 tabular-nums">
                  ₹{formatCurrencyIN(result.finalAmount)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleCreateBillFromCalc}
                disabled={result.taxableValue <= 0}
                className="w-full py-3 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-xs transition-colors flex items-center justify-center gap-2 min-h-[48px]"
              >
                <FilePlus className="w-4 h-4 shrink-0" />
                <span>Is Amount Ka GST Bill Banao</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="py-2.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-emerald-700">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>Copy result</span>
                    </>
                  )}
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 min-h-[44px]"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>WhatsApp pe share karein</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: GST Kaise Calculate Karein (Formula) */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            GST Kaise Calculate Karein (Formula)
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-5 leading-relaxed">
            GST nikaalne ke do tarike hain — pehle jab aap base price mein GST jodte hain (Exclusive GST), aur doosra jab total price mein se andar shamil GST nikaalte hain (Inclusive ya Reverse GST).
          </p>

          <div className="grid md:grid-cols-2 gap-4 mb-6 text-xs sm:text-sm">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-bold text-slate-900 text-base">1. GST Jodne Ka Formula (Exclusive)</h3>
              <p className="font-mono text-xs bg-white p-2.5 rounded border border-slate-200 text-slate-800">
                GST Amount = Amount × (GST Rate ÷ 100)<br />
                Final Amount = Amount + GST Amount
              </p>
              <p className="text-slate-600 leading-relaxed">
                <strong>Worked Example:</strong> Agar ₹1,000 ke item par 18% GST jodna hai, toh GST = 1,000 × 18 ÷ 100 = <strong>₹180</strong>. Kul bill = ₹1,000 + ₹180 = <strong>₹1,180</strong>. Same state mein CGST ₹90 aur SGST ₹90 hoga.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-bold text-slate-900 text-base">2. GST Hatane Ka Formula (Inclusive / Reverse)</h3>
              <p className="font-mono text-xs bg-white p-2.5 rounded border border-slate-200 text-slate-800">
                Taxable Value = Amount × 100 ÷ (100 + GST Rate)<br />
                GST Amount = Amount − Taxable Value
              </p>
              <p className="text-slate-600 leading-relaxed">
                <strong>Worked Example:</strong> Agar total ₹1,180 mein 18% GST pehle se joda hai, toh Taxable Value = 1,180 × 100 ÷ 118 = <strong>₹1,000</strong>. GST Amount = ₹1,180 − ₹1,000 = <strong>₹180</strong>.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm border border-slate-200">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="py-2.5 px-3 border-b border-slate-200 font-bold">Mode</th>
                  <th className="py-2.5 px-3 border-b border-slate-200 font-bold">Input Amount</th>
                  <th className="py-2.5 px-3 border-b border-slate-200 font-bold">GST Rate</th>
                  <th className="py-2.5 px-3 border-b border-slate-200 font-bold">Taxable Value</th>
                  <th className="py-2.5 px-3 border-b border-slate-200 font-bold">Total GST</th>
                  <th className="py-2.5 px-3 border-b border-slate-200 font-bold">Final Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Exclusive (GST Jodein)</td>
                  <td className="py-2.5 px-3 font-mono">₹1,000.00</td>
                  <td className="py-2.5 px-3 font-mono">18%</td>
                  <td className="py-2.5 px-3 font-mono">₹1,000.00</td>
                  <td className="py-2.5 px-3 font-mono">₹180.00</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-blue-700">₹1,180.00</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-3 font-semibold text-slate-900">Inclusive (GST Hatayein)</td>
                  <td className="py-2.5 px-3 font-mono">₹1,180.00</td>
                  <td className="py-2.5 px-3 font-mono">18%</td>
                  <td className="py-2.5 px-3 font-mono font-bold text-blue-700">₹1,000.00</td>
                  <td className="py-2.5 px-3 font-mono">₹180.00</td>
                  <td className="py-2.5 px-3 font-mono">₹1,180.00</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Section 2: Inclusive vs Exclusive GST Kya Hai */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Inclusive vs Exclusive GST Kya Hai
          </h2>
          <div className="space-y-3 text-sm sm:text-base text-slate-700 leading-relaxed">
            <p>
              <strong>Exclusive GST</strong> aam taur par B2B aur wholesale billing mein use hota hai — aap buyer ko item ka base rate batate hain (jaise ₹1,000) aur bill par alag se GST jodkar kul payment lete hain (₹1,180).
            </p>
            <p>
              <strong>Inclusive GST</strong> retail dukaanon aur MRP wale products mein kaam aata hai — grahak se fixed final price li jati hai (jaise ₹1,180 MRP), lekin pakka GST invoice ya hisab-kitab banate waqt usme se taxable value (₹1,000) aur GST (₹180) alag dikhana padta hai.
            </p>
          </div>
        </section>

        {/* Section 3: CGST, SGST aur IGST Ka Breakup */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            CGST, SGST aur IGST Ka Breakup
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-4 leading-relaxed">
            GST bill par tax kaise batta hai, yeh seller aur customer ke state (Place of Supply) par nirbhar karta hai:
          </p>
          <div className="grid md:grid-cols-2 gap-4 text-xs sm:text-sm mb-4">
            <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-base">Intra-State (Same State) = CGST + SGST</h3>
              <p className="text-slate-700 leading-relaxed">
                Agar aap aur customer ek hi state mein hain (jaise Maharashtra se Maharashtra), toh total GST 50%-50% split hota hai — aadha <strong>CGST</strong> (Central GST) aur aadha <strong>SGST</strong> (State GST). Misal ke liye 18% par 9% CGST aur 9% SGST lagta hai.
              </p>
            </div>
            <div className="p-4 rounded-lg bg-indigo-50/60 border border-indigo-200 space-y-1.5">
              <h3 className="font-bold text-slate-900 text-base">Inter-State (Different State) = IGST</h3>
              <p className="text-slate-700 leading-relaxed">
                Agar maal ya service doosre state mein ja rahi hai (jaise Maharashtra se Gujarat), toh CGST/SGST ki jagah poora 100% tax ek saath <strong>IGST</strong> (Integrated GST) ke roop mein lagta hai — yaani poora 18% IGST.
              </p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            Poora bill banane ka step-by-step tarika seekhne ke liye hamari{' '}
            <Link to="/gst-bill-kaise-banaye" className="text-blue-700 font-semibold hover:underline">
              GST bill kaise banaye guide
            </Link>{' '}
            aur{' '}
            <Link to="/gst-invoice-format" className="text-blue-700 font-semibold hover:underline">
              Rule 46 invoice format checklist
            </Link>{' '}
            dekhein.
          </p>
        </section>

        {/* Section 4: Current GST Rate Slabs */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-3">
            Current GST Rate Slabs
          </h2>
          <p className="text-sm sm:text-base text-slate-700 mb-4 leading-relaxed">
            India mein mukhya GST slabs <strong>0%, 5%, 18% aur 40%</strong> hain, aur kuch khas items par <strong>3%</strong> (gold/silver) aur <strong>0.25%</strong> (rough diamonds) special rates lagte hain:
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
            {slabGuide.map((slab) => (
              <div key={slab.rate} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-base font-extrabold text-blue-700 font-mono mb-1">{slab.rate}</div>
                <p className="text-xs text-slate-700 leading-relaxed">{slab.items}</p>
              </div>
            ))}
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 font-medium flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>Apne item ka sahi rate CBIC/GST portal par zaroor check karein.</span>
          </div>
        </section>

        {/* Section 5: Bill Banane Ke Liye CTA */}
        <section className="bg-blue-700 text-white rounded-xl p-6 sm:p-8 mb-8 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold mb-2">
            Bill Banane Ke Liye
          </h2>
          <p className="text-sm sm:text-base text-blue-100 mb-5 max-w-2xl leading-relaxed">
            Tax calculate karne ke baad agar aapko pakka Rule 46 GST Tax Invoice ya Non-GST Cash Memo PDF banana hai, toh GSTBillo par bina signup ke 20 second mein bill banayein — UPI QR code aur WhatsApp share ke saath.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/invoices/new"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-blue-50 text-blue-800 font-bold px-5 py-3 rounded-lg text-sm transition-colors shadow-xs"
            >
              <span>Free GST Bill Banao</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/handwritten-gst-bill-format"
              className="inline-flex items-center justify-center gap-2 bg-blue-800 hover:bg-blue-900 text-white font-semibold px-5 py-3 rounded-lg text-sm border border-blue-500 transition-colors"
            >
              <span>Printable Blank PDF Formats</span>
            </Link>
          </div>
        </section>

        {/* Section 6: FAQ */}
        <section id="faq" className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-10 shadow-xs">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-5">
            FAQ — GST Calculator Se Jude Aam Sawal
          </h2>
          <div className="space-y-4">
            {GST_CALCULATOR_FAQS.map((faq, idx) => (
              <details
                key={idx}
                open={idx === 0}
                className="group border border-slate-200 rounded-lg bg-slate-50 open:bg-white transition-colors"
              >
                <summary className="flex items-center justify-between gap-3 p-4 cursor-pointer font-semibold text-sm sm:text-base text-slate-900 list-none">
                  <span>{faq.question}</span>
                  <ChevronDown className="w-4 h-4 text-slate-500 shrink-0 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="px-4 pb-4 text-xs sm:text-sm text-slate-700 leading-relaxed border-t border-slate-100 pt-3">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>
        </section>

        <RelatedGuides currentPath="/gst-calculator" />
      </article>
    </div>
  );
}
