'use client';

import React, { useCallback, useMemo, useState, useEffect, useRef, startTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { NotificationBell } from '@/components/ui/NotificationBell';
import { UsageBar } from '@/components/ui/UsageBar';
import { useUIStore } from '@/lib/stores';
import { useCriticalRoutePrefetch } from '@/hooks/use-route-prefetch';
import { shouldPrefetchImmediately, shouldPrefetchOnHover } from '@/lib/navigation/route-optimizer';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: HomeIcon, shortcut: '1' },
  { name: 'Studio', href: '/studio', icon: StudioIcon, shortcut: '2' },
  { name: 'Create', href: '/create', icon: SparklesIcon, shortcut: '3' },
  { name: 'Vault', href: '/vault', icon: FolderIcon, shortcut: '4' },
  { name: 'Explore', href: '/explore', icon: GlobeIcon, shortcut: '5' },
];

const secondaryNav = [
  { name: 'Settings', href: '/settings', icon: CogIcon, shortcut: 'S' },
];

// Memoized navigation item component for better performance
const NavItem = React.memo(({ 
  item, 
  isActive, 
  isNavigating, 
  isSidebarCollapsed, 
  onNavigate,
  onPrefetch,
  isSecondary = false
}: {
  item: typeof navigation[0] | typeof secondaryNav[0];
  isActive: boolean;
  isNavigating: boolean;
  isSidebarCollapsed: boolean;
  onNavigate: (href: string) => void;
  onPrefetch: (href: string) => void;
  isSecondary?: boolean;
}) => {
  const handleClick = useCallback((e: React.MouseEvent<HTMLAnchorElement>) => {
    if (isActive) {
      e.preventDefault();
      return;
    }
    
    // Use startTransition for non-blocking navigation
    // This allows React to keep the UI responsive during navigation
    startTransition(() => {
      onNavigate(item.href);
    });
  }, [isActive, item.href, onNavigate]);
  
  const handleMouseEnter = useCallback(() => {
    // Aggressive prefetching on hover
    onPrefetch(item.href);
    
    // Also prefetch related routes if this is a critical route
    if (shouldPrefetchImmediately(item.href)) {
      // Prefetch common next routes
      const relatedRoutes = navigation
        .map(nav => nav.href)
        .filter(href => href !== item.href);
      relatedRoutes.forEach(route => {
        // Small delay to avoid overwhelming the browser
        setTimeout(() => onPrefetch(route), 100);
      });
    }
  }, [item.href, onPrefetch]);
  
  const activeStyles = isSecondary
    ? 'bg-white/5 text-white'
    : 'bg-accent/10 text-accent shadow-sm shadow-accent/5';
  
  const inactiveStyles = isSecondary
    ? 'text-slate-500 hover:bg-white/5 hover:text-slate-300'
    : 'text-slate-400 hover:bg-white/5 hover:text-white';
  
  return (
    <motion.div
      initial={false}
      animate={{
        scale: isNavigating ? 0.95 : 1,
      }}
      transition={{ duration: 0.15 }}
    >
      <Link
        href={item.href}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onFocus={handleMouseEnter}
        prefetch={shouldPrefetchImmediately(item.href) ? true : shouldPrefetchOnHover(item.href) ? undefined : true}
        className={`
          group relative flex items-center gap-3 px-3 py-2.5 rounded-xl
          transition-all duration-200 ease-out
          ${isActive ? activeStyles : inactiveStyles}
          ${isNavigating ? 'opacity-60' : 'opacity-100'}
          ${isSidebarCollapsed ? 'justify-center' : ''}
          focus:outline-none focus:ring-2 focus:ring-accent/50 focus:ring-offset-2 focus:ring-offset-surface-50
        `}
        aria-current={isActive ? 'page' : undefined}
        tabIndex={0}
      >
        {isActive && !isSecondary && (
          <motion.div
            layoutId="activeNavBg"
            className="absolute inset-0 rounded-xl bg-accent/10"
            initial={false}
            transition={{
              type: 'spring',
              stiffness: 500,
              damping: 30,
            }}
          />
        )}
        
        <div className="relative z-10 flex-shrink-0">
          {isNavigating ? (
            <motion.div
              initial={{ rotate: 0 }}
              animate={{ rotate: 360 }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: 'linear',
              }}
            >
              <item.icon className="w-5 h-5" />
            </motion.div>
          ) : (
            <item.icon className="w-5 h-5 transition-transform group-hover:scale-110" />
          )}
        </div>
        
        {!isSidebarCollapsed && (
          <>
            <span className={`relative z-10 transition-all group-hover:translate-x-0.5 ${isSecondary ? 'text-sm' : 'font-medium'}`}>
              {item.name}
            </span>
            {'shortcut' in item && item.shortcut && (
              <span className="relative z-10 ml-auto text-xs text-slate-500 group-hover:text-slate-400 px-1.5 py-0.5 rounded bg-white/5 border border-white/10">
                {item.shortcut}
              </span>
            )}
            {isActive && !isSecondary && (
              <motion.div
                layoutId="activeNavDot"
                className="relative z-10 ml-auto w-1.5 h-1.5 rounded-full bg-accent"
                initial={false}
                transition={{
                  type: 'spring',
                  stiffness: 500,
                  damping: 30,
                }}
              />
            )}
          </>
        )}
        
        {!isActive && (
          <motion.div
            className="absolute inset-0 rounded-xl bg-white/5"
            initial={{ opacity: 0 }}
            whileHover={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </Link>
    </motion.div>
  );
});

NavItem.displayName = 'NavItem';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, subscription, isLoading, isProfileLoading, error, clearError } = useAuth();
  const { isSidebarCollapsed, setSidebarCollapsed } = useUIStore();
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const navigationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const prefetchedRoutesRef = useRef<Set<string>>(new Set());

  // Prefetch critical routes immediately
  const criticalRoutes = useMemo(() => 
    navigation.map(item => item.href).filter(shouldPrefetchImmediately),
    []
  );
  useCriticalRoutePrefetch(criticalRoutes);

  // Reset navigating state when pathname changes
  useEffect(() => {
    setNavigatingTo(null);
    if (navigationTimeoutRef.current) {
      clearTimeout(navigationTimeoutRef.current);
    }
    
    // Prefetch adjacent routes for instant navigation
    const currentIndex = navigation.findIndex(item => 
      pathname === item.href || pathname.startsWith(item.href + '/')
    );
    
    if (currentIndex !== -1) {
      // Prefetch previous and next routes
      const prevRoute = navigation[currentIndex - 1];
      const nextRoute = navigation[currentIndex + 1];
      
      if (prevRoute && !prefetchedRoutesRef.current.has(prevRoute.href)) {
        router.prefetch(prevRoute.href);
        prefetchedRoutesRef.current.add(prevRoute.href);
      }
      
      if (nextRoute && !prefetchedRoutesRef.current.has(nextRoute.href)) {
        router.prefetch(nextRoute.href);
        prefetchedRoutesRef.current.add(nextRoute.href);
      }
    }
  }, [pathname, router]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (navigationTimeoutRef.current) {
        clearTimeout(navigationTimeoutRef.current);
      }
    };
  }, []);

  // Keyboard navigation support with prefetching
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle if not typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Number keys 1-5 for main navigation (only if not in input/textarea)
      const numberKey = parseInt(e.key);
      if (numberKey >= 1 && numberKey <= navigation.length && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        const item = navigation[numberKey - 1];
        if (item) {
          // Prefetch before navigation for instant feel
          if (!prefetchedRoutesRef.current.has(item.href)) {
            router.prefetch(item.href);
            prefetchedRoutesRef.current.add(item.href);
          }
          
          if (pathname !== item.href) {
            setNavigatingTo(item.href);
            // Use startTransition for non-blocking navigation
            router.push(item.href);
          }
        }
      }

      // 'S' key for Settings (only if not in input/textarea)
      if ((e.key === 's' || e.key === 'S') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const settingsItem = secondaryNav[0];
        if (settingsItem) {
          if (!prefetchedRoutesRef.current.has(settingsItem.href)) {
            router.prefetch(settingsItem.href);
            prefetchedRoutesRef.current.add(settingsItem.href);
          }
          
          if (pathname !== settingsItem.href) {
            setNavigatingTo(settingsItem.href);
            router.push(settingsItem.href);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router, pathname]);

  // Only show loading screen during initial session check
  // Once we know if user exists, render content even if profile is still loading
  if (isLoading && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center animate-pulse">
            <span className="text-2xl">🐝</span>
          </div>
          <p className="text-slate-400 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  // Show error banner if there's an auth error
  const showError = error && user; // Only show errors if user is logged in (not blocking)

  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <aside 
        className={`
          fixed inset-y-0 left-0 z-40
          flex flex-col bg-surface-50 border-r border-white/[0.06]
          transition-all duration-300 ease-out
          ${isSidebarCollapsed ? 'w-20' : 'w-64'}
        `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-white/[0.06]">
          <Link 
            href="/dashboard" 
            className="flex items-center gap-3 group transition-transform hover:scale-105 active:scale-95"
            prefetch={true}
            onMouseEnter={() => router.prefetch('/dashboard')}
          >
            <motion.div 
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-magenta flex items-center justify-center shadow-lg shadow-accent/20 flex-shrink-0"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="text-xl">🐝</span>
            </motion.div>
            {!isSidebarCollapsed && (
              <motion.span 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="font-display font-bold text-lg text-white whitespace-nowrap transition-colors group-hover:text-accent"
              >
                Dream<span className="gradient-text">BeesArt</span>
              </motion.span>
            )}
          </Link>
        </div>

        {/* Navigation */}
        <nav 
          className="flex-1 p-3 space-y-1 overflow-y-auto custom-scrollbar"
          role="navigation"
          aria-label="Main navigation"
        >
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            const isNavigating = navigatingTo === item.href;
            
            return (
              <NavItem
                key={item.href}
                item={item}
                isActive={isActive}
                isNavigating={isNavigating}
                isSidebarCollapsed={isSidebarCollapsed}
                onNavigate={(href) => {
                  setNavigatingTo(href);
                  if (navigationTimeoutRef.current) {
                    clearTimeout(navigationTimeoutRef.current);
                  }
                  navigationTimeoutRef.current = setTimeout(() => {
                    setNavigatingTo(null);
                  }, 3000);
                }}
                onPrefetch={(href) => router.prefetch(href)}
              />
            );
          })}

          <div className="pt-4 pb-2">
            <div className={`h-px bg-white/[0.06] ${isSidebarCollapsed ? 'mx-2' : 'mx-3'}`} />
          </div>

          {secondaryNav.map((item) => {
            const isActive = pathname === item.href;
            const isNavigating = navigatingTo === item.href;
            
            return (
              <NavItem
                key={item.href}
                item={item}
                isActive={isActive}
                isNavigating={isNavigating}
                isSidebarCollapsed={isSidebarCollapsed}
                isSecondary={true}
                onNavigate={(href) => {
                  setNavigatingTo(href);
                  if (navigationTimeoutRef.current) {
                    clearTimeout(navigationTimeoutRef.current);
                  }
                  navigationTimeoutRef.current = setTimeout(() => {
                    setNavigatingTo(null);
                  }, 3000);
                }}
                onPrefetch={(href) => router.prefetch(href)}
              />
            );
          })}
        </nav>

        {/* Usage & Profile */}
        <div className="p-3 border-t border-white/[0.06] space-y-3">
          {/* Usage bar (only shown when expanded) */}
          {!isSidebarCollapsed && subscription && (
            <UsageBar
              used={0}
              limit={subscription.tier === 'free' ? 20 : subscription.tier === 'pro' ? 200 : -1}
              label="Generations"
              variant="compact"
            />
          )}

          {/* Profile */}
          <div className={`flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 cursor-pointer transition-colors ${isSidebarCollapsed ? 'justify-center' : ''}`}>
            <UserAvatar
              src={profile?.avatar_url}
              username={profile?.username || user?.email?.split('@')[0] || 'User'}
              displayName={profile?.display_name || user?.email?.split('@')[0] || 'User'}
              size="sm"
              isPro={subscription?.tier !== 'free'}
            />
            {!isSidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {profile?.display_name || profile?.username || user?.email?.split('@')[0] || 'User'}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  @{profile?.username || user?.email?.split('@')[0] || 'user'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setSidebarCollapsed(!isSidebarCollapsed)}
          className="absolute -right-3 top-20 w-6 h-6 bg-surface-100 border border-white/10 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-surface-200 transition-colors"
        >
          <svg 
            className={`w-3 h-3 transition-transform ${isSidebarCollapsed ? 'rotate-180' : ''}`} 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </aside>

      {/* Main content */}
      <div className={`flex-1 flex flex-col transition-all duration-300 ${isSidebarCollapsed ? 'ml-20' : 'ml-64'}`}>
        {/* Navigation Progress Indicator */}
        <AnimatePresence>
          {navigatingTo && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 3 }}
              exit={{ opacity: 0, height: 0 }}
              className="fixed top-0 left-0 right-0 z-50 bg-accent/20"
              style={{ willChange: 'height, opacity' }}
            >
              <motion.div
                className="h-full bg-gradient-to-r from-accent via-magenta to-accent"
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{
                  duration: 0.3,
                  ease: 'easeOut',
                }}
                style={{ willChange: 'width' }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Banner */}
        {showError && (
          <div className="bg-red-500/10 border-b border-red-500/20 px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-sm text-red-400">
                {error.message || 'An authentication error occurred'}
              </p>
            </div>
            <button
              onClick={clearError}
              className="text-red-400 hover:text-red-300 transition-colors"
              aria-label="Dismiss error"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Profile Loading Indicator */}
        {isProfileLoading && user && !profile && (
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-2">
            <div className="flex items-center gap-2 text-sm text-amber-400">
              <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Loading profile...</span>
            </div>
          </div>
        )}

        {/* Top bar */}
        <header className="h-16 border-b border-white/[0.06] bg-surface/80 backdrop-blur-xl sticky top-0 z-30">
          <div className="h-full max-w-7xl mx-auto px-6 flex items-center justify-between">
            {/* Breadcrumb / Page title area */}
            <div className="flex items-center gap-3">
              {pathname === '/studio' && (
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-magenta flex items-center justify-center shadow-lg shadow-accent/20">
                    <span className="text-sm">🍌</span>
                  </div>
                  <span className="text-sm font-medium text-slate-400">Studio</span>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-4">
              <NotificationBell />
              
              {subscription?.tier === 'free' && (
                <Link
                  href="/pricing"
                  className="hidden sm:flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-full text-amber-400 text-sm font-medium hover:from-amber-500/30 hover:to-orange-500/30 transition-all"
                >
                  <span>⚡</span>
                  Upgrade to Pro
                </Link>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1">
          {children}
        </main>
      </div>

      {/* Feedback Button */}
      <button
        onClick={() => {
          // Replace with your actual feedback form URL
          const feedbackUrl = process.env.NEXT_PUBLIC_FEEDBACK_FORM_URL || 'https://forms.gle/YOUR_FORM_ID';
          window.open(feedbackUrl, '_blank', 'noopener,noreferrer');
        }}
        className="fixed bottom-4 right-4 z-50 bg-accent hover:bg-accent/90 text-surface px-4 py-2.5 rounded-full shadow-lg shadow-accent/20 font-medium text-sm transition-all hover:scale-105 flex items-center gap-2"
        aria-label="Provide feedback"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
          />
        </svg>
        Feedback
      </button>
    </div>
  );
}

// Icons
function HomeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  );
}

function SparklesIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  );
}

function FolderIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
    </svg>
  );
}

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
    </svg>
  );
}

function StudioIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.693L5 14.5m14.8.8l1.393 1.571a9.065 9.065 0 01-.693 6.23L19.8 15.3zm-14.8.8a2.25 2.25 0 00-2.25 2.25v5.714a2.25 2.25 0 002.25 2.25h14.5a2.25 2.25 0 002.25-2.25V18.35a2.25 2.25 0 00-2.25-2.25H5z" />
    </svg>
  );
}

function CogIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

