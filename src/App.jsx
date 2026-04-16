import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { collection, onSnapshot, doc, addDoc, updateDoc, deleteDoc, query, orderBy, writeBatch } from 'firebase/firestore';
import { toPng } from 'html-to-image';
import { 
  Image as ImageIcon, Type, Heart, RotateCcw, Sparkles, StickyNote, Smile, Star, Coffee, Sun, 
  Zap, Moon, Target, Camera, Leaf, Cloud, Rocket, Flame, Music, Crown, Umbrella,
  Loader2, LogOut, Download, Pipette, FolderHeart, Plus, X, Trash2, Mail, Lock, Brush, Minus
} from 'lucide-react';

import { auth, db, appId } from './firebase';
import ToolBtn from './components/ToolBtn';
import DraggableItem, { THEMES } from './components/DraggableItem';

const STICKER_ICONS = [
  { id: 'sparkles', icon: Sparkles, color: '#fbbf24' },
  { id: 'heart', icon: Heart, color: '#fb7185' },
  { id: 'star', icon: Star, color: '#facc15' },
  { id: 'rocket', icon: Rocket, color: '#ef4444' },
  { id: 'camera', icon: Camera, color: '#64748b' },
  { id: 'leaf', icon: Leaf, color: '#10b981' },
  { id: 'coffee', icon: Coffee, color: '#92400e' },
  { id: 'moon', icon: Moon, color: '#818cf8' },
  { id: 'sun', icon: Sun, color: '#fb923c' },
  { id: 'cloud', icon: Cloud, color: '#38bdf8' },
  { id: 'flame', icon: Flame, color: '#f97316' },
  { id: 'crown', icon: Crown, color: '#f59e0b' },
  { id: 'music', icon: Music, color: '#ec4899' },
  { id: 'zap', icon: Zap, color: '#eab308' },
  { id: 'target', icon: Target, color: '#f43f5e' },
  { id: 'umbrella', icon: Umbrella, color: '#0ea5e9' },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeSetId, setActiveSetId] = useState(null);
  const [activeSetName, setActiveSetName] = useState('Mee Plan');
  const [sets, setSets] = useState([]);
  const [items, setItems] = useState([]);
  const [draggedId, setDraggedId] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [maxZ, setMaxZ] = useState(20);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  const [showDrawer, setShowDrawer] = useState(false);
  const [boardBg, setBoardBg] = useState('#efede8');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [authError, setAuthError] = useState('');
  
  // FIGMA STYLE ZOOM/PAN
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isSpacePressed, setIsSpacePressed] = useState(false);

  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const bgInputRef = useRef(null);

  useEffect(() => {
    const down = (e) => { if (e.code === 'Space') setIsSpacePressed(true); };
    const up = (e) => { if (e.code === 'Space') setIsSpacePressed(false); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return () => {
      unsubscribe();
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const zoomSpeed = 0.001;
      const delta = -e.deltaY * zoomSpeed;
      setZoom(z => Math.min(Math.max(z + delta, 0.1), 5));
    } else {
      setPan(p => ({ x: p.x - e.deltaX, y: p.y - e.deltaY }));
    }
  };

  useEffect(() => {
    if (!user) return;
    
    // Attempt to load from 'sets' first
    const setsRef = collection(db, 'plans');
    console.log("Listening to sets at: plans");
    
    const unsubSets = onSnapshot(setsRef, (snapshot) => {
      const setsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
                                    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      console.log("Sets loaded:", setsData.length);
      setSets(setsData);
      
      if (setsData.length === 0) {
        console.log("No sets found, creating default...");
        addDoc(setsRef, { name: "Mee Plan", createdAt: Date.now() }).catch(err => {
            console.error("Failed to create default set in 'sets':", err);
        });
      } else if (!activeSetId) {
        console.log("Setting active set to:", setsData[0].id);
        setActiveSetId(setsData[0].id);
        setActiveSetName(setsData[0].name);
      }
    }, (error) => {
      console.error("Sets listener error:", error.code, error.message);
      // Fallback: try different paths if permission denied
      if (error.code === 'permission-denied') {
        console.log("Retrying with flatter path...");
      }
    });

    return () => unsubSets();
  }, [user]);

  useEffect(() => {
    if (!user || !activeSetId) return;
    const itemsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'sets', activeSetId, 'items');
    console.log("Listening to items for set:", activeSetId);
    return onSnapshot(itemsRef, (snapshot) => {
      const itemsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      console.log("Items loaded:", itemsData.length);
      setItems(itemsData);
      const highZ = itemsData.reduce((max, item) => Math.max(max, item.z || 0), 20);
      setMaxZ(highZ);
    }, (error) => {
      console.error("Items listener error:", error);
    });
  }, [user, activeSetId]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!email || !password) {
      setAuthError("Please enter both email and password.");
      return;
    }
    
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      setAuthError(err.message);
    }
  };

  // LOCAL STORAGE FALLBACKS
  useEffect(() => {
    if (sets.length === 0 && !authLoading) {
      const localSets = JSON.parse(localStorage.getItem('mee_plans_sets') || '[]');
      if (localSets.length > 0) {
        setSets(localSets);
        if (!activeSetId) {
          setActiveSetId(localSets[0].id);
          setActiveSetName(localSets[0].name);
        }
      } else {
        // Create initial default set in local state if everything fails
        const defaultSet = { id: 'local-default', name: 'Mee Plan', createdAt: Date.now() };
        setSets([defaultSet]);
        setActiveSetId(defaultSet.id);
        setActiveSetName(defaultSet.name);
      }
    }
  }, [sets, authLoading]);

  useEffect(() => {
    if (activeSetId && activeSetId.startsWith('local-')) {
        const localItems = JSON.parse(localStorage.getItem(`mee_plans_items_${activeSetId}`) || '[]');
        setItems(localItems);
    }
  }, [activeSetId]);

  const addItem = async (type, content = null) => {
    const targetSetId = activeSetId || 'local-default';
    
    try {
      let defaultContent = content;
      if (!content) {
          if (type === 'polaroid') defaultContent = 'https://images.unsplash.com/photo-1493612276216-ee3925520721?w=500';
          else if (type === 'scrap') defaultContent = 'Dreams don\'t work unless you do.';
          else defaultContent = 'Plan your next move...';
      }

      const newItem = {
        type,
        content: defaultContent,
        category: THEMES[Math.floor(Math.random() * THEMES.length)].id,
        x: 20 + Math.random() * 40, 
        y: 20 + Math.random() * 40, 
        rotate: (Math.random() - 0.5) * 20, 
        z: maxZ + 1
      };

      if (targetSetId.startsWith('local-') || !user) {
        const updatedItems = [...items, { ...newItem, id: Date.now().toString() }];
        setItems(updatedItems);
        localStorage.setItem(`mee_plans_items_${targetSetId}`, JSON.stringify(updatedItems));
      } else {
        const itemsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'sets', targetSetId, 'items');
        console.log("Adding item to Firestore:", type);
        await addDoc(itemsRef, newItem);
      }
    } catch (error) {
      console.error("Error adding item:", error);
      // Fallback to local
      const updatedItems = [...items, { ...newItem, id: Date.now().toString() }];
      setItems(updatedItems);
    }
    setShowStickerPicker(false);
  };

  const createNewPlan = async () => {
    const name = prompt("Name your plan:");
    if (!name) return;

    if (!user) {
        const newSet = { id: `local-${Date.now()}`, name, createdAt: Date.now() };
        const updatedSets = [newSet, ...sets];
        setSets(updatedSets);
        localStorage.setItem('mee_plans_sets', JSON.stringify(updatedSets));
        setActiveSetId(newSet.id);
        setActiveSetName(name);
        return;
    }

    const setsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'sets');
    const docRef = await addDoc(setsRef, { name, createdAt: Date.now() });
    setActiveSetId(docRef.id);
    setActiveSetName(name);
    setShowDrawer(false);
  };

  const switchPlan = (id, name) => {
    setActiveSetId(id);
    setActiveSetName(name);
    setShowDrawer(false);
  };

  const deletePlan = async (e, id, name) => {
    e.stopPropagation();
    if (window.confirm(`Delete "${name}"? This cannot be undone.`)) {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'sets', id));
      if (activeSetId === id) {
        setActiveSetId(null);
      }
    }
  };

  const scatterBoard = async () => {
    const scatteredItems = items.map(item => ({
      ...item,
      x: 5 + Math.random() * 80,
      y: 5 + Math.random() * 80,
      rotate: (Math.random() - 0.5) * 40 
    }));
    
    setItems(scatteredItems);
    
    if (activeSetId && !activeSetId.startsWith('local-') && user) {
        try {
            const batch = writeBatch(db);
            scatteredItems.forEach((item) => {
              const itemRef = doc(db, 'artifacts', appId, 'users', user.uid, 'sets', activeSetId, 'items', item.id);
              batch.update(itemRef, { x: item.x, y: item.y, rotate: item.rotate });
            });
            await batch.commit();
        } catch (error) {
            console.error("Shuffle sync failed:", error);
        }
    } else if (activeSetId) {
        localStorage.setItem(`mee_plans_items_${activeSetId}`, JSON.stringify(scatteredItems));
    }
  };

  const downloadBoard = async () => {
    if (!canvasRef.current || isExporting) return;
    
    setIsExporting(true);
    try {
      const dataUrl = await toPng(canvasRef.current, { 
        backgroundColor: boardBg,
        cacheBust: true,
        pixelRatio: 2,
        style: { 
            backgroundImage: 'radial-gradient(#d1d1d1 1px, transparent 1px)', 
            backgroundSize: '40px 40px',
            transform: 'scale(1)',
            transformOrigin: 'top left'
        }
      });
      const link = document.createElement('a');
      link.download = `mee-plan-${activeSetName}-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (error) {
      console.error('Export failed:', error);
      alert("Export failed. This usually happens due to cross-origin font rules. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleMouseMove = (e) => {
    if (isSpacePressed) {
      if (e.buttons === 1) {
        setPan(p => ({ x: p.x + e.movementX, y: p.y + e.movementY }));
      }
      return;
    }

    if (!draggedId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    
    // Adjusted for Zoom and Pan
    const x = ((e.clientX - rect.left - pan.x - offset.x * zoom) / (rect.width * zoom)) * 100;
    const y = ((e.clientY - rect.top - pan.y - offset.y * zoom) / (rect.height * zoom)) * 100;
    
    setItems(prev => prev.map(i => i.id === draggedId ? { ...i, x, y } : i));
  };

  const handleMouseUp = async () => {
    if (!draggedId) return;
    const item = items.find(i => i.id === draggedId);
    const mid = draggedId;
    setDraggedId(null);
    
    if (!item || !activeSetId) return;

    try {
      if (activeSetId.startsWith('local-') || !user) {
        localStorage.setItem(`mee_plans_items_${activeSetId}`, JSON.stringify(items));
      } else {
        const itemRef = doc(db, 'artifacts', appId, 'users', user.uid, 'sets', activeSetId, 'items', mid);
        await updateDoc(itemRef, { x: item.x, y: item.y });
      }
    } catch (error) {
      console.error("Error saving position:", error);
    }
  };

  if (authLoading) return <div className="h-screen w-screen flex items-center justify-center bg-[#efede8]"><Loader2 className="animate-spin" /></div>;

  if (!user) {
    return (
      <div className="fixed inset-0 z-[1000] bg-[#efede8] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-[32px] shadow-2xl overflow-hidden border border-black/5">
          <div className="p-10">
            <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center text-white mb-8 shadow-xl rotate-3">
              <Brush className="w-8 h-8" />
            </div>
            <h1 className="text-4xl font-black italic tracking-tighter mb-2 font-serif-italic">Mee! Plans.</h1>
            <p className="text-slate-500 mb-8 font-serif-italic italic text-lg">Securely visualize and plan your future.</p>
            
            <form onSubmit={handleAuth} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="email" placeholder="Email Address" required
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-black outline-none transition-all"
                  value={email} onChange={e => setEmail(e.target.value)}
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input 
                  type="password" placeholder="Password" required
                  className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-black outline-none transition-all"
                  value={password} onChange={e => setPassword(e.target.value)}
                />
              </div>
              {authError && (
                <div className="bg-rose-50 text-rose-500 p-4 rounded-xl text-sm font-medium flex items-center gap-2">
                  <X className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}
              <button type="submit"
                className="w-full bg-black text-white py-4 rounded-2xl font-black tracking-widest text-xs uppercase shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2">
                {isSignUp ? 'CREATE ACCOUNT' : 'SIGN IN'}
              </button>
            </form>

            <div className="mt-8 text-center">
              <button onClick={() => setIsSignUp(!isSignUp)} className="text-slate-400 hover:text-black transition-colors text-sm font-bold uppercase tracking-wider">
                {isSignUp ? 'ALREADY HAVE AN ACCOUNT? SIGN IN' : 'NEW HERE? CREATE AN ACCOUNT'}
              </button>
            </div>
          </div>
          <div className="bg-slate-50 p-6 text-center text-[10px] text-slate-400 font-black tracking-widest uppercase border-t border-slate-100">
            PRIVATE & SECURE PLANNING STORAGE
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex relative" 
         style={{ backgroundColor: boardBg }}
         onMouseMove={handleMouseMove} onMouseUp={handleMouseUp}>
      
      {/* SIDEBAR */}
      <aside className="w-20 h-full bg-white border-r border-black/5 flex flex-col items-center py-6 z-[60] shadow-sm">
        <div className="w-10 h-10 rounded-xl bg-black flex items-center justify-center text-white shadow-lg mb-8 shrink-0">
          <Brush className="w-5 h-5" />
        </div>

        <nav className="flex flex-col items-center gap-[10px] w-full px-2">
          <ToolBtn icon={ImageIcon} label="Photo" onClick={() => fileInputRef.current.click()} />
          <ToolBtn icon={StickyNote} label="Note" onClick={() => addItem('tape-note')} />
          <ToolBtn icon={Type} label="Quote" onClick={() => addItem('scrap')} />
          
          <div className="relative w-full flex flex-col items-center">
            <ToolBtn icon={Smile} label="Sticker" onClick={() => setShowStickerPicker(!showStickerPicker)} active={showStickerPicker} />
            {showStickerPicker && (
              <div className="absolute left-16 top-0 bg-white shadow-2xl rounded-[24px] p-4 grid grid-cols-4 gap-2 w-64 border border-slate-100 z-[100]">
                {STICKER_ICONS.map(s => (
                  <button key={s.id} onClick={() => addItem('sticker', s.id)} className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-white hover:scale-110 hover:shadow-md transition-all">
                    <s.icon className="w-5 h-5" style={{ color: s.color }} />
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <ToolBtn icon={RotateCcw} label="Shuffle" onClick={scatterBoard} />
          <ToolBtn icon={Pipette} label="Color" onClick={() => bgInputRef.current.click()} />
          <ToolBtn icon={FolderHeart} label="Plans" onClick={() => setShowDrawer(true)} color="text-indigo-400" />
        </nav>

        <div className="mt-auto flex flex-col items-center gap-[10px] w-full px-2 pb-2">
          <ToolBtn icon={isExporting ? Loader2 : Download} label={isExporting ? "Saving..." : "Export"} onClick={downloadBoard} disabled={isExporting} />
          <ToolBtn icon={LogOut} label="Exit" onClick={() => signOut(auth)} color="text-rose-300" />
        </div>
      </aside>

      <main ref={canvasRef} 
            className="flex-grow relative overflow-hidden bg-[#efede8] cursor-crosshair"
            onWheel={handleWheel}
            style={{ cursor: isSpacePressed ? 'grab' : 'auto' }}
      >
        <div 
          className="absolute inset-0 transition-transform duration-75 ease-out"
          style={{ 
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0'
          }}
        >
          {/* BACKGROUND TITLE */}
          <div className="absolute top-12 left-12 pointer-events-none opacity-[0.05] w-full">
            <h1 className="text-[12rem] font-black text-black italic tracking-tighter leading-none select-none uppercase break-words font-serif-italic">
              {activeSetName}
            </h1>
          </div>

          <div className="absolute inset-0 canvas-grid" style={{ backgroundSize: `${40 * zoom}px ${40 * zoom}px` }}>
            {items.map(item => (
              <DraggableItem 
                key={item.id} item={item} stickerIcons={STICKER_ICONS}
                onMouseDown={(e) => {
                  if (isSpacePressed) return;
                  setDraggedId(item.id);
                  const rect = e.currentTarget.getBoundingClientRect();
                  setOffset({ 
                    x: (e.clientX - rect.left) / zoom, 
                    y: (e.clientY - rect.top) / zoom 
                  });
                  
                  if (activeSetId && !activeSetId.startsWith('local-')) {
                    updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'sets', activeSetId, 'items', item.id), { z: maxZ + 1 });
                  }
                }}
                onDelete={() => {
                    const updated = items.filter(i => i.id !== item.id);
                    setItems(updated);
                    if (activeSetId.startsWith('local-')) localStorage.setItem(`mee_plans_items_${activeSetId}`, JSON.stringify(updated));
                    else deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'sets', activeSetId, 'items', item.id));
                }}
                onUpdate={(upd) => {
                    const updated = items.map(i => i.id === item.id ? { ...i, ...upd } : i);
                    setItems(updated);
                    if (activeSetId.startsWith('local-')) localStorage.setItem(`mee_plans_items_${activeSetId}`, JSON.stringify(updated));
                    else updateDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'sets', activeSetId, 'items', item.id), upd);
                }}
                isDragging={draggedId === item.id}
                zoom={zoom}
              />
            ))}
          </div>
        </div>

        <div className="absolute bottom-6 right-6 flex items-center gap-2 bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full shadow-2xl border border-black/5 z-[100] transition-all hover:bg-white text-black">
            <button onClick={() => setZoom(z => Math.max(z - 0.1, 0.1))} className="p-1 hover:bg-slate-100 rounded-lg transition-colors border border-transparent active:scale-90"><Minus className="w-3 h-3" /></button>
            <span className="text-[10px] font-black w-10 text-center font-mono select-none">{(zoom * 100).toFixed(0)}%</span>
            <button onClick={() => setZoom(z => Math.min(z + 0.1, 5))} className="p-1 hover:bg-slate-100 rounded-lg transition-colors border border-transparent active:scale-90"><Plus className="w-3 h-3" /></button>
            <div className="w-px h-3 bg-slate-200 mx-1" />
            <button onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }} className="p-1 hover:bg-slate-100 rounded-lg transition-colors active:scale-90"><RotateCcw className="w-3 h-3 text-slate-400" /></button>
        </div>
      </main>

      {/* PLANS DRAWER */}
      {showDrawer && (
        <div className="fixed inset-0 z-[100] flex">
          <div className="w-80 bg-white shadow-2xl h-full p-8 flex flex-col animate-in slide-in-from-left duration-300">
            <div className="flex justify-between items-center mb-10">
              <h2 className="text-3xl font-black italic tracking-tight text-black font-serif-italic">Mee! Plans</h2>
              <button onClick={() => setShowDrawer(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors"><X/></button>
            </div>
            
            <button onClick={createNewPlan} className="w-full flex items-center justify-center gap-3 p-5 mb-8 border-2 border-dashed border-slate-200 rounded-[24px] hover:border-black hover:bg-slate-50 transition-all font-black text-xs tracking-widest shrink-0">
              <Plus className="w-4 h-4" /> NEW PLAN
            </button>

            <div className="flex-grow overflow-y-auto space-y-4 pr-2 custom-scrollbar">
              {sets.map(set => (
                <div 
                  key={set.id}
                  onClick={() => switchPlan(set.id, set.name)}
                  className={`group p-5 rounded-[20px] flex justify-between items-center cursor-pointer transition-all border-2 ${activeSetId === set.id ? 'bg-black text-white border-black' : 'bg-white border-slate-100 hover:border-slate-300'}`}
                >
                  <span className="font-bold text-lg truncate pr-2">{set.name}</span>
                  <button 
                    onClick={(e) => deletePlan(e, set.id, set.name)}
                    className={`p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity ${activeSetId === set.id ? 'hover:bg-white/20 text-white' : 'hover:bg-rose-50 text-rose-500'}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div onClick={() => setShowDrawer(false)} className="flex-grow bg-black/40 backdrop-blur-sm"></div>
        </div>
      )}

      <input type="color" ref={bgInputRef} className="sr-only" value={boardBg} onChange={(e) => setBoardBg(e.target.value)} />
      <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => {
        const file = e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (ev) => addItem('polaroid', ev.target.result);
          reader.readAsDataURL(file);
        }
      }} />
    </div>
  );
}