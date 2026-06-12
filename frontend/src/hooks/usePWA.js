/**
 * usePWA — PWA utilities for React components
 *
 * Provides:
 *   - isInstalled: whether app is running as installed PWA
 *   - isOnline: current network status (reactive)
 *   - updateAvailable: new service worker version ready
 *   - installPrompt(): trigger the install prompt
 *   - applyUpdate(): reload to apply new version
 *   - syncPending: offline queue has items waiting to sync
 */

import { useState, useEffect, useCallback } from 'react';

export function usePWA() {
  const [isInstalled,     setIsInstalled]     = useState(false);
  const [isOnline,        setIsOnline]         = useState(navigator.onLine);
  const [updateAvailable, setUpdateAvailable]  = useState(false);
  const [syncPending,     setSyncPending]      = useState(false);
  const [canInstall,      setCanInstall]       = useState(false);

  useEffect(() => {
    // Check if running as installed PWA
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || window.navigator.standalone === true;
    setIsInstalled(standalone);

    // Network status
    const onOnline  = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online',  onOnline);
    window.addEventListener('offline', onOffline);

    // Service worker update available
    const onUpdate = () => setUpdateAvailable(true);
    window.addEventListener('sw-update-available', onUpdate);

    // Offline queue sync triggered
    const onSync = () => {
      setSyncPending(false);
    };
    window.addEventListener('balanzify-sync', onSync);

    // Can install (beforeinstallprompt was fired)
    const checkInstall = () => setCanInstall(!!window.deferredInstallPrompt);
    window.addEventListener('beforeinstallprompt', checkInstall);

    return () => {
      window.removeEventListener('online',  onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('sw-update-available', onUpdate);
      window.removeEventListener('balanzify-sync', onSync);
      window.removeEventListener('beforeinstallprompt', checkInstall);
    };
  }, []);

  // Check offline queue for pending items
  useEffect(() => {
    const checkQueue = async () => {
      try {
        const { openDB } = await import('idb').catch(() => null) || {};
        if (!openDB) return;
        const db = await openDB('balanzify-offline', 1);
        if (!db.objectStoreNames.contains('queue')) return;
        const count = await db.count('queue');
        setSyncPending(count > 0);
      } catch { /* IndexedDB may not be available */ }
    };

    checkQueue();
    const interval = setInterval(checkQueue, 10000);
    return () => clearInterval(interval);
  }, [isOnline]);

  const installPrompt = useCallback(async () => {
    const prompt = window.deferredInstallPrompt;
    if (!prompt) return false;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    window.deferredInstallPrompt = null;
    setCanInstall(false);
    return outcome === 'accepted';
  }, []);

  const applyUpdate = useCallback(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready.then(reg => {
        reg.waiting?.postMessage({ type: 'SKIP_WAITING' });
      });
    }
    window.location.reload();
  }, []);

  return {
    isInstalled,
    isOnline,
    updateAvailable,
    syncPending,
    canInstall,
    installPrompt,
    applyUpdate,
  };
}
