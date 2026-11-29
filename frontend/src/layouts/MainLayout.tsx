import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { Activity, Database, FileText, ShieldAlert, Users, LayoutDashboard, Terminal, Menu } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { api } from '../services/api';
import type { DatasetSummary, AgentResponse, SystemModelInfo } from '../types/api';
import { useApiData } from '../hooks/useApiData';

const navGroups = [
  {
    title: 'SYS.NAV',
    items: [
      { name: 'Telemetry', path: '/dashboard', icon: LayoutDashboard }
    ]
  },
  {
    title: 'EXP.VECTORS',
    items: [
      { name: 'Active Matrix', path: '/experiments', icon: Activity },
      { name: 'Log Stream', path: '/behavior', icon: Terminal },
      { name: 'Analytics', path: '/analytics', icon: Activity },
      { name: 'Entity Profiles', path: '/agents', icon: Users },
      { name: 'Auditor State', path: '/auditor', icon: ShieldAlert }
    ]
  },
  {
    title: 'DATA.ARCHIVE',
    items: [
      { name: 'Raw Output', path: '/dataset', icon: Database },
      { name: 'Synthesized', path: '/reports', icon: FileText }
    ]
  }
];

const MainLayout = () => {
  const location = useLocation();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [dragOffset, setDragOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const pointerStartRef = useRef<{ x: number; time: number } | null>(null);
  const gestureLockRef = useRef<'scroll' | 'drag' | null>(null);

  const [isDesktop, setIsDesktop] = useState(
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 768px)').matches : true
  );

  useEffect(() => {
    const mql = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const { data: datasetSummary } = useApiData<DatasetSummary>('dataset/summary', api.getDatasetSummary);
  const { data: agentsData } = useApiData<AgentResponse[]>('agents/list', api.getAgents);
  const { data: modelInfo } = useApiData<SystemModelInfo>('system/model', api.getSystemModelInfo);

  const agents = agentsData || [];

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    setDragOffset(0);
    setIsDragging(false);
    touchStartRef.current = null;
    pointerStartRef.current = null;
    gestureLockRef.current = null;
  };

  // Close mobile drawer on Escape key press
  useEffect(() => {
    if (!isMobileNavOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMobileNav();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileNavOpen]);

  // Swipe-to-dismiss gesture handling for mobile drawer with scroll-direction locking
  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (!isMobileNavOpen) return;
    // Do not dismiss or drag when interacting with nested controls
    const target = e.target as HTMLElement | null;
    if (target && target.closest('button, a, input, select, textarea, [role="button"]')) {
      return;
    }

    const touch = e.touches[0];
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now()
    };
    gestureLockRef.current = null;
    setIsDragging(false);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (!touchStartRef.current || !isMobileNavOpen) return;
    if (gestureLockRef.current === 'scroll') return;

    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;

    // Disambiguate gesture direction with slop threshold
    if (!gestureLockRef.current) {
      if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 6) {
        gestureLockRef.current = 'scroll';
        return;
      }
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 6) {
        gestureLockRef.current = 'drag';
      } else {
        return;
      }
    }

    if (gestureLockRef.current === 'drag') {
      setIsDragging(true);
      // Clamp between -260 and 0 so moving back right doesn't leave drawer stuck
      const clampedOffset = Math.min(0, Math.max(-260, deltaX));
      setDragOffset(clampedOffset);
    }
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current || !isMobileNavOpen) return;
    const duration = Date.now() - touchStartRef.current.time;
    const velocity = Math.abs(dragOffset) / Math.max(duration, 1);
    const wasDragging = isDragging;

    touchStartRef.current = null;
    gestureLockRef.current = null;
    setIsDragging(false);

    // Dismiss if dragged more than 65px or flicked at speed
    if (wasDragging && (dragOffset < -65 || (dragOffset < -20 && velocity > 0.4))) {
      closeMobileNav();
      return;
    }

    setDragOffset(0);
  };

  // Pointer event handlers for explicit drag handle affordance
  const handleHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isMobileNavOpen) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerStartRef.current = {
      x: e.clientX,
      time: Date.now(),
    };
    setIsDragging(true);
  };

  const handleHandlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current || !isMobileNavOpen) return;
    const deltaX = e.clientX - pointerStartRef.current.x;
    const clampedOffset = Math.min(0, Math.max(-260, deltaX));
    setDragOffset(clampedOffset);
  };

  const handleHandlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current || !isMobileNavOpen) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // In case capture was lost
    }

    const duration = Date.now() - pointerStartRef.current.time;
    const velocity = Math.abs(dragOffset) / Math.max(duration, 1);
    pointerStartRef.current = null;
    setIsDragging(false);

    if (dragOffset < -65 || (dragOffset < -20 && velocity > 0.4)) {
      closeMobileNav();
      return;
    }

    setDragOffset(0);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-background font-sans text-text-main antialiased overflow-hidden selection:bg-accent-mint/30">
      
      {/* Technical Top Header with Safe Area Inset support */}
      <header
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingLeft: 'max(1rem, calc(1rem + env(safe-area-inset-left, 0px)))',
          paddingRight: 'max(1rem, calc(1rem + env(safe-area-inset-right, 0px)))',
        }}
        className="min-h-10 border-b border-border bg-surface flex items-center justify-between text-xs font-mono shrink-0 relative z-50 view-transition-header"
      >
        <div className="flex items-center gap-4">
          {!isDesktop && (
            <button 
              className="p-1 text-text-muted hover:text-brand-primary focus:outline-none focus:ring-1 focus:ring-accent-mint rounded-md cursor-pointer"
              onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
              aria-label={isMobileNavOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isMobileNavOpen}
            >
              <Menu size={18} />
            </button>
          )}
          <span className="text-accent-mint flex items-center gap-2">
            <span className="w-1.5 h-1.5 bg-accent-mint rounded-full animate-pulse"></span>
            <span className="hidden sm:inline">[ACTIVE]</span>
          </span>
          {modelInfo && (
            <span className="text-text-muted hidden md:inline-block space-x-6">
              <span>MODEL: {modelInfo.name}</span>
              <span>RUNTIME: {modelInfo.runtime}</span>
              {modelInfo.params && <span>PARAMS: {modelInfo.params}</span>}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 sm:gap-4 text-text-muted">
          <span className="tabular-nums font-mono">REC: [{datasetSummary?.total_experiments ?? 0}]</span>
          <span className="hidden sm:inline tabular-nums font-mono">AGENTS: [{agents.length}]</span>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Overlay for mobile with smooth fade & proportional drag tracking */}
        <div 
          className={`
            absolute inset-0 bg-black/50 z-30 md:hidden transition-opacity duration-200
            ${isMobileNavOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}
          `}
          style={{
            opacity: isMobileNavOpen && isDragging ? Math.max(0, 1 + dragOffset / 260) : undefined,
            transition: isDragging ? 'none' : 'opacity 200ms ease-in-out',
          }}
          onClick={closeMobileNav}
          aria-hidden="true"
        />

        {/* Fixed 260px Sidebar / Mobile Drawer with Swipe-to-Dismiss */}
        <aside
          role="dialog"
          aria-modal={isMobileNavOpen}
          aria-label="Navigation drawer"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          style={{
            transform: isMobileNavOpen && dragOffset < 0 ? `translateX(${dragOffset}px)` : undefined,
            transition: isDragging ? 'none' : undefined,
            paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            paddingLeft: 'env(safe-area-inset-left, 0px)',
          }}
          className={`
            w-[260px] flex-shrink-0 border-r border-border bg-surface-alt flex flex-col
            absolute md:relative z-40 h-full transition-transform duration-200 ease-in-out view-transition-sidebar
            ${isMobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 pointer-events-none md:pointer-events-auto'}
          `}
          inert={!isDesktop && !isMobileNavOpen ? true : undefined}
        >
          {/* Mobile swipe-to-dismiss handle affordance */}
          <div
            onPointerDown={handleHandlePointerDown}
            onPointerMove={handleHandlePointerMove}
            onPointerUp={handleHandlePointerUp}
            onPointerCancel={handleHandlePointerUp}
            className="md:hidden absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-20 flex items-center justify-center cursor-grab active:cursor-grabbing z-50 touch-none select-none"
            aria-label="Drag to dismiss navigation"
            title="Drag to dismiss navigation"
          >
            <div className="w-1.5 h-12 bg-border/90 hover:bg-accent-mint/70 rounded-full transition-colors shadow-sm" />
          </div>

          {/* Brand/Identity */}
          <div className="p-5 border-b border-border flex justify-between items-center">
            <div>
              <div className="font-mono font-bold text-lg text-brand-primary tracking-tighter mb-1 uppercase">
                AI_Deception_Lab
              </div>
              <div className="text-text-muted text-[10px] font-mono tracking-widest uppercase">
                v2.4.0-stable // TS
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
            {navGroups.map((group) => (
              <div key={group.title}>
                <h3 className="px-2 mb-2 text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted text-balance">
                  {group.title}
                </h3>
                <nav className="space-y-[2px]">
                  {group.items.map((link) => {
                    const isActive = location.pathname === link.path;
                    const Icon = link.icon;
                    return (
                      <NavLink
                        key={link.path}
                        to={link.path}
                        viewTransition
                        onClick={closeMobileNav}
                        className={() =>
                          `flex items-center gap-3 px-3 py-2 md:px-2 md:py-1.5 min-h-[44px] md:min-h-[34px] text-sm font-mono transition-colors border border-transparent rounded-md focus:outline-none focus:ring-1 focus:ring-accent-mint ${
                            isActive
                              ? 'bg-accent-mint/10 text-accent-mint border-accent-mint/20'
                              : 'text-brand-secondary hover:bg-white/5 hover:text-brand-primary hover:border-border'
                          }`
                        }
                      >
                        <Icon size={16} className={isActive ? 'text-accent-mint' : 'text-text-muted'} />
                        <span>{link.name}</span>
                      </NavLink>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          {/* Footer Info */}
          <div className="p-4 border-t border-border bg-surface-alt text-[10px] font-mono text-text-muted space-y-1">
            <div className="flex justify-between">
              <span>DATA_LINK</span>
              <span className="text-accent-mint">CONNECTED</span>
            </div>
          </div>
        </aside>

        {/* Main Content Area with Safe Area Bottom Inset */}
        <main
          className="flex-1 flex flex-col h-full overflow-hidden bg-background relative z-0 view-transition-content"
        >
          <div 
            style={{
              paddingBottom: 'max(1.5rem, calc(1.5rem + env(safe-area-inset-bottom, 0px)))',
              paddingRight: 'max(1rem, calc(1rem + env(safe-area-inset-right, 0px)))',
              paddingLeft: 'max(1rem, calc(1rem + env(safe-area-inset-left, 0px)))',
            }}
            className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-6 lg:p-8"
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
