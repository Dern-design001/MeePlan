import React, { useState, useRef } from 'react';
import { Trash2, Palette, Type as TypeIcon } from 'lucide-react';

export const THEMES = [
  { id: 'wealth', label: 'Wealth', color: '#fef3c7', tapeColor: 'rgba(251, 191, 36, 0.4)', textColor: '#78350f' },
  { id: 'travel', label: 'Travel', color: '#e0f2fe', tapeColor: 'rgba(56, 189, 248, 0.4)', textColor: '#0c4a6e' },
  { id: 'love', label: 'Love', color: '#ffe4e6', tapeColor: 'rgba(251, 113, 133, 0.4)', textColor: '#881337' },
  { id: 'health', label: 'Health', color: '#dcfce7', tapeColor: 'rgba(74, 222, 128, 0.4)', textColor: '#064e3b' },
  { id: 'growth', label: 'Growth', color: '#e0e7ff', tapeColor: 'rgba(129, 140, 248, 0.4)', textColor: '#1e1b4b' },
];

export default function DraggableItem({ item, onMouseDown, onDelete, onUpdate, isDragging, stickerIcons }) {
  const theme = THEMES.find(t => t.id === item.category) || THEMES[0];
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(item.content);
  
  const bgColorInputRef = useRef(null);
  const textColorInputRef = useRef(null);

  const activeColor = item.customColor || theme.color;
  const activeText = item.customTextColor || theme.textColor;
  const activeTape = item.customColor ? `${item.customColor}99` : theme.tapeColor;

  return (
    <div onMouseDown={onMouseDown} className="absolute cursor-grab active:cursor-grabbing group z-10"
      style={{
        left: `${item.x}%`, top: `${item.y}%`, zIndex: item.z,
        transform: `rotate(${item.rotate}deg) scale(${isDragging ? 1.05 : 1})`,
        transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
      }}>
      
      <div className="relative">
        {item.type !== 'sticker' && (
           <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-7 rotate-1 z-20 opacity-80 mix-blend-multiply" style={{ backgroundColor: activeTape }}></div>
        )}

        {item.type === 'polaroid' && (
          <div className="bg-white p-3 pb-12 shadow-2xl w-60 border border-slate-100 flex flex-col items-center">
              <div className="bg-slate-100 aspect-square overflow-hidden mb-4 relative w-full shadow-inner">
                  <img src={item.content} crossOrigin="anonymous" className="w-full h-full object-cover pointer-events-none" alt="Vision" />
              </div>
              <div className="h-4 w-2/3 bg-slate-50 rounded-full opacity-50"></div>
          </div>
        )}

        {item.type === 'tape-note' && (
          <div className="px-8 py-5 shadow-xl min-w-[200px] text-center rounded-sm" style={{ backgroundColor: activeColor, color: activeText }}>
            {isEditing ? (
              <input autoFocus value={editValue} onBlur={() => { onUpdate({content: editValue}); setIsEditing(false); }}
                onChange={e => setEditValue(e.target.value)} className="bg-transparent border-none text-center font-bold w-full outline-none" style={{ color: activeText }} />
            ) : (
              <p onDoubleClick={() => setIsEditing(true)} className="font-bold uppercase tracking-tight select-none">{item.content}</p>
            )}
          </div>
        )}

        {item.type === 'scrap' && (
          <div className="scrap-paper px-10 py-8 shadow-2xl min-w-[240px] max-w-[300px] font-serif-italic"
            style={{ backgroundColor: activeColor, color: activeText }}>
             {isEditing ? (
              <textarea autoFocus value={editValue} onBlur={() => { onUpdate({content: editValue}); setIsEditing(false); }}
                onChange={e => setEditValue(e.target.value)} className="bg-transparent border-none w-full text-lg outline-none" style={{ color: activeText }} rows={3} />
            ) : (
              <p onDoubleClick={() => setIsEditing(true)} className="text-lg select-none">"{item.content}"</p>
            )}
          </div>
        )}

        {item.type === 'sticker' && (
          <div className="p-2">
            {(() => {
              const sticker = stickerIcons.find(s => s.id === item.content) || stickerIcons[0];
              return <sticker.icon className="w-16 h-16" 
                style={{ color: item.customTextColor || sticker.color, filter: `drop-shadow(2px 2px 0 white) drop-shadow(4px 4px 10px rgba(0,0,0,0.15))` }} />
            })()}
          </div>
        )}

        {/* Action Menu (Visible on Hover) */}
        <div className="absolute -right-10 top-0 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2 z-50">
          <button onClick={onDelete} className="w-8 h-8 bg-white text-rose-500 rounded-full shadow-xl flex items-center justify-center hover:bg-rose-500 hover:text-white"><Trash2 size={14} /></button>
          
          <button onClick={() => bgColorInputRef.current?.click()} className="w-8 h-8 bg-white text-slate-400 rounded-full shadow-xl flex items-center justify-center hover:bg-slate-100">
            <Palette size={14} /><input type="color" ref={bgColorInputRef} className="sr-only" onChange={(e) => onUpdate({ customColor: e.target.value })} />
          </button>

          <button onClick={() => textColorInputRef.current?.click()} className="w-8 h-8 bg-white text-slate-400 rounded-full shadow-xl flex items-center justify-center hover:bg-slate-100">
            <TypeIcon size={14} /><input type="color" ref={textColorInputRef} className="sr-only" onChange={(e) => onUpdate({ customTextColor: e.target.value })} />
          </button>
        </div>
      </div>
    </div>
  );
}