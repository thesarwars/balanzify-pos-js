/**
 * PWAStatus — Unobtrusive status indicators for PWA state
 *
 * Shows:
 *   - Offline banner when no internet
 *   - "Update available" toast with reload button
 *   - Sync indicator when offline queue has pending items
 */

import React from 'react';
import { usePWA } from '../hooks/usePWA';

export default function PWAStatus() {
  const { isOnline, updateAvailable, syncPending, applyUpdate } = usePWA();

  return (
    <>
      {/* Offline banner */}
      {!isOnline && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, zIndex: 9000,
          background: '#92400E', color: '#fff',
          padding: '8px 16px',
          display: 'flex', alignItems: 'center', gap: 10,
          fontSize: 13, fontWeight: 600,
        }}>
          <span>📵</span>
          <span style={{ flex: 1 }}>
            Offline — sales are being saved and will sync when reconnected
          </span>
          {syncPending && (
            <span style={{
              background: 'rgba(255,255,255,0.2)',
              borderRadius: 20, padding: '2px 10px', fontSize: 11,
            }}>
              Syncing...
            </span>
          )}
        </div>
      )}

      {/* Update available */}
      {updateAvailable && (
        <div style={{
          position: 'fixed', bottom: 20, left: '50%',
          transform: 'translateX(-50%)',
          background: '#1B3A6B', color: '#fff',
          borderRadius: 12, padding: '12px 20px',
          display: 'flex', alignItems: 'center', gap: 12,
          boxShadow: '0 8px 32px rgba(0,0,0,0.25)',
          zIndex: 9000, fontSize: 13, whiteSpace: 'nowrap',
        }}>
          <span>🔄</span>
          <span>New version available</span>
          <button
            onClick={applyUpdate}
            style={{
              background: '#fff', color: '#1B3A6B',
              border: 'none', borderRadius: 8,
              padding: '6px 14px', fontWeight: 700,
              fontSize: 12, cursor: 'pointer',
            }}
          >
            Update now
          </button>
        </div>
      )}

      {/* Sync pending indicator (subtle) */}
      {isOnline && syncPending && (
        <div style={{
          position: 'fixed', bottom: 20, right: 20,
          background: '#2D6A4F', color: '#fff',
          borderRadius: 20, padding: '6px 14px',
          fontSize: 12, fontWeight: 600,
          display: 'flex', alignItems: 'center', gap: 6,
          zIndex: 8999,
        }}>
          <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>↻</span>
          Syncing...
        </div>
      )}
    </>
  );
}
