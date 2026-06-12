/**
 * Balanzify Design System
 *
 * Aesthetic direction: Refined professional — warm dark navy sidebar,
 * crisp white content, bold numerical typography, subtle depth.
 * Built for daily use on Android tablets in East African businesses.
 *
 * Typography: DM Sans (body) + DM Mono (numbers/code)
 * Colors: Deep navy, clean white, emerald green, amber warning
 */

import React from 'react';

// ── Design Tokens ─────────────────────────────────────────────────
export const T = {
  // Core colors — "The Ledger": warm paper, deep ink, brass trust accent
  navy:       '#0B1730',
  navyLight:  '#1B3A6B',
  navyMid:    '#13294D',
  white:      '#FFFDF9',
  offWhite:   '#F6F3EE',
  surface:    '#FFFDF9',
  brass:      '#A16207',
  brassSoft:  '#F4EAD6',

  // Accent
  green:      '#059669',
  greenLight: '#D1FAE5',
  greenText:  '#065F46',
  amber:      '#D97706',
  amberLight: '#FEF3C7',
  amberText:  '#92400E',
  red:        '#DC2626',
  redLight:   '#FEE2E2',
  redText:    '#991B1B',
  blue:       '#2563EB',
  blueLight:  '#DBEAFE',
  blueText:   '#1E40AF',

  // Text — warm ink, not cold gray
  text:       '#1A1611',
  textMid:    '#3E3729',
  textSub:    '#7A7264',
  textMuted:  '#A89F8E',

  // Borders — warm paper edges
  border:     '#EAE3D6',
  borderMid:  '#D9CFBC',

  // Shadows — soft, warm-tinted depth
  shadow:     '0 1px 2px rgba(60,45,20,0.06), 0 2px 6px rgba(60,45,20,0.05)',
  shadowMd:   '0 4px 14px rgba(60,45,20,0.09), 0 2px 4px rgba(60,45,20,0.05)',
  shadowLg:   '0 22px 44px rgba(40,30,12,0.13), 0 8px 16px rgba(40,30,12,0.07)',
  shadowModal:'0 28px 70px rgba(30,22,8,0.26)',

  // Radius
  r:          '8px',
  rLg:        '12px',
  rXl:        '16px',
  rFull:      '9999px',

  // Font — Fraunces display serif over DM Sans body: the signature contrast
  font:       '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif:      '"Fraunces", Georgia, "Times New Roman", serif',
  mono:       '"DM Mono", "SF Mono", "Fira Code", monospace',
};

// ── Core Styles ────────────────────────────────────────────────────
export const C = {
  page: {
    flex: 1, overflowY: 'auto', padding: '24px 28px',
    fontFamily: T.font, background: T.offWhite,
  },
  hdr: {
    display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 24,
  },
  h1: {
    fontSize: 26, fontWeight: 600, color: T.text,
    margin: 0, letterSpacing: '-0.4px', fontFamily: T.serif,
  },
  card: {
    background: T.surface, border: `1px solid ${T.border}`,
    borderRadius: 14, overflow: 'hidden',
    marginBottom: 16, boxShadow: T.shadow,
    transition: 'box-shadow .18s ease, transform .18s ease',
  },
  tbl: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: {
    padding: '11px 18px', textAlign: 'left',
    color: '#8A7B5C', fontSize: 10.5, fontWeight: 700,
    borderBottom: `1px solid ${T.border}`,
    background: '#FBF8F1', textTransform: 'uppercase', letterSpacing: 1.1,
  },
  td: {
    padding: '12px 18px', borderBottom: `1px solid ${T.border}`,
    color: T.text, fontSize: 13, fontFamily: T.font,
  },
  input: {
    width: '100%', padding: '9px 13px',
    border: `1.5px solid ${T.border}`, borderRadius: T.r,
    fontSize: 13, fontFamily: T.font, outline: 'none',
    color: T.text, background: T.white, boxSizing: 'border-box',
    transition: 'border-color 0.15s',
  },
  select: {
    width: '100%', padding: '9px 13px',
    border: `1.5px solid ${T.border}`, borderRadius: T.r,
    fontSize: 13, fontFamily: T.font, outline: 'none',
    color: T.text, background: T.white, boxSizing: 'border-box',
  },
  label: {
    fontSize: 11, color: T.textSub, fontWeight: 600,
    textTransform: 'uppercase', letterSpacing: 0.5,
    display: 'block', marginBottom: 5,
  },
  btn: {
    padding: '8px 16px', borderRadius: T.r, fontSize: 13,
    cursor: 'pointer', border: `1.5px solid ${T.border}`,
    background: T.white, color: T.textMid, fontFamily: T.font,
    fontWeight: 500, display: 'inline-flex', alignItems: 'center',
    gap: 6, transition: 'all 0.15s', whiteSpace: 'nowrap',
  },
  btnP: {
    padding: '8px 18px', borderRadius: T.r, fontSize: 13,
    cursor: 'pointer', border: 'none',
    background: T.navyLight, color: '#fff', fontFamily: T.font,
    fontWeight: 600, display: 'inline-flex', alignItems: 'center',
    gap: 6, transition: 'all 0.15s', whiteSpace: 'nowrap',
    boxShadow: '0 1px 3px rgba(27,58,107,0.3)',
  },
  btnD: {
    padding: '8px 16px', borderRadius: T.r, fontSize: 13,
    cursor: 'pointer', border: 'none',
    background: T.red, color: '#fff', fontFamily: T.font, fontWeight: 600,
  },
  btnG: {
    padding: '8px 16px', borderRadius: T.r, fontSize: 13,
    cursor: 'pointer', border: 'none',
    background: T.green, color: '#fff', fontFamily: T.font, fontWeight: 600,
    display: 'inline-flex', alignItems: 'center', gap: 6,
  },
  modal: {
    position: 'fixed', inset: 0,
    background: 'rgba(15,31,61,0.55)', backdropFilter: 'blur(4px)',
    zIndex: 200, display: 'flex', alignItems: 'center',
    justifyContent: 'center', padding: 20,
  },
  modalBox: (w = 520) => ({
    background: T.white, borderRadius: T.rXl, width: w,
    maxWidth: '100%', maxHeight: '92vh', overflowY: 'auto',
    boxShadow: T.shadowModal,
  }),
  modalHdr: {
    padding: '16px 24px', borderBottom: `1px solid ${T.border}`,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    position: 'sticky', top: 0, background: T.white, zIndex: 1,
  },
  modalFtr: {
    padding: '14px 24px', borderTop: `1px solid ${T.border}`,
    display: 'flex', justifyContent: 'flex-end', gap: 8,
    position: 'sticky', bottom: 0, background: T.white,
  },
};

// ── Utility: format currency ──────────────────────────────────────
export const fmt = (n, currency = 'USD') => {
  const num = parseFloat(n || 0);
  return `${currency} ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const fmtDateTime = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

// ── Badge ─────────────────────────────────────────────────────────
const BADGE = {
  green:  { bg: T.greenLight,  color: T.greenText },
  red:    { bg: T.redLight,    color: T.redText },
  amber:  { bg: T.amberLight,  color: T.amberText },
  blue:   { bg: T.blueLight,   color: T.blueText },
  gray:   { bg: '#F3F4F6',     color: T.textSub },
  purple: { bg: '#EDE9FE',     color: '#5B21B6' },
  teal:   { bg: '#CCFBF1',     color: '#0F766E' },
  navy:   { bg: '#DBEAFE',     color: T.navyLight },
};

export const Badge = ({ color = 'gray', children, style }) => {
  const bc = BADGE[color] || BADGE.gray;
  return (
    <span style={{
      display: 'inline-flex', padding: '3px 10px', borderRadius: T.rFull,
      fontSize: 11, fontWeight: 700, letterSpacing: 0.3,
      fontFamily: T.font, whiteSpace: 'nowrap',
      ...bc, ...style,
    }}>{children}</span>
  );
};

// ── Status badge helper ───────────────────────────────────────────
export const statusBadge = (status) => {
  const map = {
    completed: ['green', 'Completed'],
    active:    ['green', 'Active'],
    paid:      ['green', 'Paid'],
    pending:   ['amber', 'Pending'],
    overdue:   ['red',   'Overdue'],
    cancelled: ['gray',  'Cancelled'],
    void:      ['gray',  'Void'],
    failed:    ['red',   'Failed'],
    draft:     ['gray',  'Draft'],
    open:      ['blue',  'Open'],
    settled:   ['green', 'Settled'],
    checked_in:  ['green', 'Checked In'],
    checked_out: ['gray',  'Checked Out'],
    confirmed:   ['blue',  'Confirmed'],
    no_show:     ['red',   'No Show'],
  };
  const [color, label] = map[status] || ['gray', status];
  return <Badge color={color}>{label}</Badge>;
};

// ── Modal ─────────────────────────────────────────────────────────
export const Modal = ({ open, onClose, title, children, onSave, saving, width, saveLabel, hideFooter }) => {
  if (!open) return null;
  return (
    <div style={C.modal} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={C.modalBox(width || 520)}>
        <div style={C.modalHdr}>
          <span style={{ fontSize: 15, fontWeight: 700, color: T.text, fontFamily: T.font }}>{title}</span>
          <button onClick={onClose} style={{ ...C.btn, padding: '4px 10px', fontSize: 14, lineHeight: 1, color: T.textSub }}>✕</button>
        </div>
        <div style={{ padding: '20px 24px' }}>{children}</div>
        {!hideFooter && (
          <div style={C.modalFtr}>
            <button style={C.btn} onClick={onClose}>Cancel</button>
            {onSave && (
              <button style={{ ...C.btnP, opacity: saving ? 0.7 : 1 }} onClick={onSave} disabled={saving}>
                {saving ? 'Saving...' : (saveLabel || 'Save')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ── Field ─────────────────────────────────────────────────────────
export const Field = ({ label, children, col, required }) => (
  <div style={{ marginBottom: 16, gridColumn: col }}>
    <label style={C.label}>{label}{required && <span style={{ color: T.red, marginLeft: 2 }}>*</span>}</label>
    {children}
  </div>
);

// ── Grid ──────────────────────────────────────────────────────────
export const Grid = ({ cols = 2, children, gap = 14 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap }}>{children}</div>
);

// ── Stat Card ─────────────────────────────────────────────────────
export const Stat = ({ label, value, sub, subColor, icon, trend, accent }) => (
  <div style={{
    background: T.white, border: `1px solid ${T.border}`,
    borderRadius: T.rLg, padding: '18px 20px',
    boxShadow: T.shadow, position: 'relative', overflow: 'hidden',
  }}>
    {accent && (
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: accent, borderRadius: `${T.rLg} ${T.rLg} 0 0`,
      }} />
    )}
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
      <div style={{ fontSize: 11, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: 600, fontFamily: T.font }}>{label}</div>
      {icon && <span style={{ fontSize: 18, opacity: 0.7 }}>{icon}</span>}
    </div>
    <div style={{ fontSize: 26, fontWeight: 800, color: T.text, fontFamily: T.mono, letterSpacing: '-0.5px', lineHeight: 1 }}>{value}</div>
    {(sub || trend) && (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
        {trend && (
          <span style={{
            fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: T.rFull,
            background: trend >= 0 ? T.greenLight : T.redLight,
            color: trend >= 0 ? T.greenText : T.redText,
          }}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
        {sub && <span style={{ fontSize: 11, color: subColor || T.textSub }}>{sub}</span>}
      </div>
    )}
  </div>
);

// ── Page Header ───────────────────────────────────────────────────
export const PageHeader = ({ title, subtitle, actions, back }) => (
  <div style={{ ...C.hdr, marginBottom: 24 }}>
    <div>
      {back && <div style={{ fontSize: 11, color: T.textSub, marginBottom: 4 }}>{back}</div>}
      <h1 style={C.h1}>{title}</h1>
      {subtitle && <div style={{ fontSize: 13, color: T.textSub, marginTop: 3, fontFamily: T.font }}>{subtitle}</div>}
    </div>
    {actions && <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{actions}</div>}
  </div>
);

// ── Empty State ───────────────────────────────────────────────────
export const Empty = ({ icon = '📭', title = 'Nothing here yet', sub, action }) => (
  <div style={{ textAlign: 'center', padding: '60px 20px', fontFamily: T.font }}>
    <div style={{ fontSize: 48, marginBottom: 16 }}>{icon}</div>
    <div style={{ fontSize: 16, fontWeight: 700, color: T.text, marginBottom: 6 }}>{title}</div>
    {sub && <div style={{ fontSize: 13, color: T.textSub, maxWidth: 300, margin: '0 auto 20px' }}>{sub}</div>}
    {action}
  </div>
);

// ── Loading Spinner ───────────────────────────────────────────────
export const Spinner = ({ size = 20, color = T.navyLight }) => (
  <div style={{
    width: size, height: size, border: `2px solid ${T.border}`,
    borderTopColor: color, borderRadius: '50%',
    animation: 'spin 0.7s linear infinite',
  }} />
);

// ── Search Input ──────────────────────────────────────────────────
export const SearchInput = ({ value, onChange, placeholder = 'Search...', style }) => (
  <div style={{ position: 'relative', ...style }}>
    <span style={{
      position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)',
      color: T.textMuted, fontSize: 14, pointerEvents: 'none',
    }}>⌕</span>
    <input
      style={{ ...C.input, paddingLeft: 32 }}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  </div>
);

// ── Table ─────────────────────────────────────────────────────────
export const Table = ({ columns, rows, onRowClick, emptyState, loading }) => {
  if (loading) return (
    <div style={{ padding: 40, textAlign: 'center' }}>
      <Spinner size={28} />
    </div>
  );
  if (!rows?.length) return emptyState || <Empty />;
  return (
    <table style={C.tbl}>
      <thead>
        <tr>{columns.map((c, i) => <th key={i} style={{ ...C.th, textAlign: c.right ? 'right' : 'left' }}>{c.label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr
            key={i}
            onClick={() => onRowClick?.(row)}
            style={{ cursor: onRowClick ? 'pointer' : 'default', transition: 'background 0.1s' }}
            onMouseEnter={e => onRowClick && (e.currentTarget.style.background = T.offWhite)}
            onMouseLeave={e => e.currentTarget.style.background = ''}
          >
            {columns.map((c, j) => (
              <td key={j} style={{ ...C.td, textAlign: c.right ? 'right' : 'left', fontFamily: c.mono ? T.mono : T.font }}>
                {c.render ? c.render(row) : row[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
};

// ── Alert ─────────────────────────────────────────────────────────
export const Alert = ({ type = 'info', children, onClose }) => {
  const styles = {
    info:    { bg: T.blueLight,  border: '#93C5FD', color: T.blueText  },
    success: { bg: T.greenLight, border: '#6EE7B7', color: T.greenText },
    warning: { bg: T.amberLight, border: '#FCD34D', color: T.amberText },
    error:   { bg: T.redLight,   border: '#FCA5A5', color: T.redText   },
  };
  const s = styles[type] || styles.info;
  return (
    <div style={{
      background: s.bg, border: `1px solid ${s.border}`, borderRadius: T.r,
      padding: '12px 16px', marginBottom: 16, display: 'flex',
      alignItems: 'center', gap: 10, fontSize: 13, color: s.color, fontFamily: T.font,
    }}>
      <span style={{ flex: 1 }}>{children}</span>
      {onClose && <button onClick={onClose} style={{ background: 'none', border: 'none', color: s.color, cursor: 'pointer', fontSize: 16, padding: 0, lineHeight: 1 }}>✕</button>}
    </div>
  );
};

// ── Divider ───────────────────────────────────────────────────────
export const Divider = ({ label, style }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '16px 0', ...style }}>
    <div style={{ flex: 1, height: 1, background: T.border }} />
    {label && <span style={{ fontSize: 11, color: T.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</span>}
    <div style={{ flex: 1, height: 1, background: T.border }} />
  </div>
);

// Global styles injected once
if (typeof document !== 'undefined' && !document.getElementById('balanzify-styles')) {
  const style = document.createElement('style');
  style.id = 'balanzify-styles';
  style.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=DM+Mono:wght@400;500&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&display=swap');
    * { transition-timing-function: cubic-bezier(.4,0,.2,1); }
    button { transition: transform .15s, box-shadow .15s, background .15s, opacity .15s; }
    button:hover:not(:disabled) { transform: translateY(-1px); }
    button:active:not(:disabled) { transform: translateY(0); }
    input:focus-visible, select:focus-visible, textarea:focus-visible, button:focus-visible {
      outline: 2px solid #A16207; outline-offset: 1px;
    }
    ::selection { background: #F4EAD6; }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    @keyframes slideIn { from { opacity: 0; transform: translateX(-8px); } to { opacity: 1; transform: none; } }
    * { box-sizing: border-box; }
    input:focus, select:focus, textarea:focus {
      border-color: #1B3A6B !important;
      box-shadow: 0 0 0 3px rgba(27,58,107,0.12) !important;
    }
    ::-webkit-scrollbar { width: 5px; height: 5px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #D1D5DB; border-radius: 99px; }
    ::-webkit-scrollbar-thumb:hover { background: #9CA3AF; }
    button:active { transform: scale(0.98); }
    .animate-in { animation: fadeIn 0.2s ease; }
  `;
  document.head.appendChild(style);
}

// ── Backward compatibility aliases ────────────────────────────────
// Pages use these older names - keep working
export const EmptyState = Empty;
export const SearchBar  = SearchInput;
export const Tabs       = ({ tabs, active, onChange, style }) => (
  <div style={{ display: 'flex', gap: 2, background: T.offWhite, borderRadius: T.r, padding: 3, ...style }}>
    {tabs.map(tab => (
      <button
        key={tab.key || tab}
        onClick={() => onChange(tab.key || tab)}
        style={{
          padding: '6px 14px', borderRadius: 6, border: 'none',
          background: (active === (tab.key || tab)) ? T.white : 'transparent',
          color: (active === (tab.key || tab)) ? T.text : T.textSub,
          fontSize: 13, fontWeight: (active === (tab.key || tab)) ? 600 : 400,
          cursor: 'pointer', fontFamily: T.font,
          boxShadow: (active === (tab.key || tab)) ? T.shadow : 'none',
          transition: 'all 0.15s', whiteSpace: 'nowrap',
        }}
      >{tab.label || tab}</button>
    ))}
  </div>
);
export const ProgressBar = ({ value = 0, max = 100, color, style }) => (
  <div style={{ height: 6, background: T.offWhite, borderRadius: 99, overflow: 'hidden', ...style }}>
    <div style={{
      height: '100%',
      width: `${Math.min(100, Math.round((value / max) * 100))}%`,
      background: color || T.navyLight, borderRadius: 99,
      transition: 'width 0.4s ease',
    }} />
  </div>
);
