import React from 'react';

export default function ToolBtn({ icon: Icon, label, onClick, color = 'text-slate-400', active = false, disabled = false }) {
  return (
    <button 
      onClick={!disabled ? onClick : undefined} 
      disabled={disabled}
      className={`flex flex-col items-center gap-1 group transition-all w-full ${active ? 'text-black' : color} ${disabled ? 'opacity-30 cursor-not-allowed scale-95' : 'cursor-pointer'}`}
    >
      {/* Container changed to w-12 h-12 for a perfect square */}
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all ${active ? 'bg-[#f0f0f0] shadow-sm' : 'hover:bg-[#f8f8f8]'}`}>
        {/* Icon bumped to w-6 h-6 (24px) for better visibility */}
        <Icon className="w-5 h-5" />
      </div>
      
      <span className="text-[8px] font-black uppercase tracking-widest leading-none">
        {label}
      </span>
    </button>
  );
}