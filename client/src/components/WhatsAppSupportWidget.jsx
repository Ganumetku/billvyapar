import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';

export default function WhatsAppSupportWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const supportPhone = '918433877355'; // Owner / Support WhatsApp number

  const handleOpenWhatsApp = (customMsg = '') => {
    const defaultMsg = 'Namaste! 🙏 I am using GSTBillo (GST Bill Maker) app and I need help regarding: ';
    const text = encodeURIComponent(customMsg || defaultMsg);
    window.open(`https://wa.me/${supportPhone}?text=${text}`, '_blank');
  };

  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 flex flex-col items-end font-sans">
      {/* Quick Action Popup when clicked */}
      {isOpen && (
        <div className="mb-3 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 space-y-3 animate-fadeIn text-slate-900 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold">
                GB
              </div>
              <div>
                <div className="font-extrabold text-slate-900 text-xs">GSTBillo Support</div>
                <div className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Online • Typically replies in 5 mins
                </div>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-slate-600 text-[11px] leading-relaxed">
            Namaste! Koi sawal ya technical query hai? Seedha WhatsApp par hamare team se baat karein.
          </p>

          <div className="space-y-1.5">
            <button
              onClick={() => handleOpenWhatsApp('Hello! I want help in generating my first GST Invoice.')}
              className="w-full text-left p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium transition-colors"
            >
              👉 Invoice kaise banayein?
            </button>
            <button
              onClick={() => handleOpenWhatsApp('Hello! I want to upgrade to GSTBillo Pro (₹49/mo).')}
              className="w-full text-left p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium transition-colors"
            >
              💎 Pro Subscription Lena Hai
            </button>
            <button
              onClick={() => handleOpenWhatsApp('Hello! I have a question regarding my account.')}
              className="w-full text-left p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium transition-colors"
            >
              💬 Baat Karni Hai
            </button>
          </div>

          <button
            onClick={() => handleOpenWhatsApp()}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Open WhatsApp Chat</span>
          </button>
        </div>
      )}

      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-center gap-2 p-2.5 sm:px-3.5 sm:py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-lg shadow-emerald-200/80 active:scale-95 transition-all w-11 h-11 sm:w-auto sm:h-auto"
        title="Chat on WhatsApp"
        aria-label="Chat on WhatsApp"
      >
        <MessageCircle className="w-5 h-5 fill-white stroke-none shrink-0" />
        <span className="hidden sm:inline">WhatsApp Support</span>
      </button>
    </div>
  );
}
