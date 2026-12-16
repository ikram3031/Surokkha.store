import React from 'react';

const ForbiddenView = () => {
  return (
    <main className="min-h-screen flex items-center justify-center bg-[#0b0a0e] px-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#151218] p-8 text-center shadow-2xl">
        <span className="inline-block rounded-full border border-rose-500/40 bg-rose-500/15 px-3.5 py-1 text-xs font-extrabold tracking-widest text-rose-300">
          403 FORBIDDEN
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">
          অ্যাক্সেস অনুমোদিত নয়
        </h1>
        <p className="mt-2 text-sm text-slate-300 leading-relaxed">
          এই পেইজটি বর্তমানে বন্ধ রাখা হয়েছে। আমাদের অফার দেখতে হোম পেইজে যান।
        </p>
        <a
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-rose-700"
        >
          হোম পেইজে যান
        </a>
      </div>
    </main>
  );
};

export default ForbiddenView;
