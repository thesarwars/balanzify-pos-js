import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { reports as reportsAPI, sales as salesAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Stat, fmt, fmtDateTime, Badge, statusBadge, Alert, T, C } from '../components/UI';

export default function Dashboard() {
  const { user, business } = useAuth();
  const [data,    setData]    = useState(null);
  const [recent,  setRecent]  = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([reportsAPI.dashboard(), salesAPI.list({ limit: 8 })])
      .then(([d, s]) => { setData(d.data); setRecent(s.data.sales || []); })
      .catch(console.error).finally(() => setLoading(false));
  }, []);

  const hour     = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const today    = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  if (loading) return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{
          width: 40, height: 40, border: `3px solid ${T.border}`,
          borderTopColor: T.navyLight, borderRadius: '50%',
          animation: 'spin 0.8s linear infinite', margin: '0 auto 12px',
        }} />
        <div style={{ color: T.textSub, fontSize: 13, fontFamily: T.font }}>Loading dashboard...</div>
      </div>
    </div>
  );

  const paymentMethods = [
    { label: 'Cash',   value: data?.cash_today  || 0, color: T.green,     icon: '◎' },
    { label: 'Zaad',   value: data?.zaad_today  || 0, color: T.navyLight, icon: '◈' },
    { label: 'Card',   value: data?.card_today  || 0, color: '#7C3AED',   icon: '◇' },
  ];

  return (
    <div style={{ ...C.page, animation: 'fadeIn 0.2s ease' }}>

      {/* Header */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{
          fontSize: 24, fontWeight: 800, color: T.text,
          margin: '0 0 4px', letterSpacing: '-0.4px', fontFamily: T.font,
        }}>
          {greeting}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <div style={{ color: T.textSub, fontSize: 13, fontFamily: T.font }}>
          {today} · {business?.name}
        </div>
      </div>

      {/* Alerts */}
      {data?.low_stock_count > 0 && (
        <Alert type="warning">
          ⚠ {data.low_stock_count} products running low —{' '}
          <Link to="/stock" style={{ color: T.amberText, fontWeight: 700 }}>Review stock →</Link>
        </Alert>
      )}
      {data?.expiring_soon > 0 && (
        <Alert type="error">
          🕐 {data.expiring_soon} batches expiring in 14 days —{' '}
          <Link to="/stock" style={{ color: T.redText, fontWeight: 700 }}>Review →</Link>
        </Alert>
      )}

      {/* Key metrics */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 14, marginBottom: 20,
      }}>
        <Stat
          label="Today's Revenue"
          value={fmt(data?.sales_today)}
          sub={`${data?.transactions_today || 0} transactions`}
          icon="💰"
          accent={T.green}
        />
        <Stat
          label="This Month"
          value={fmt(data?.sales_month)}
          sub="Total revenue"
          icon="📈"
          accent={T.navyLight}
        />
        <Stat
          label="Stock Value"
          value={fmt(data?.stock_value)}
          sub={`${data?.total_products || 0} products`}
          icon="📦"
          accent="#7C3AED"
        />
        <Stat
          label="Open Tasks"
          value={data?.open_tasks || 0}
          sub={`${data?.active_projects || 0} projects`}
          icon="✓"
          accent={T.amber}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>

        {/* Payment methods */}
        <div style={{ ...C.card, padding: 0 }}>
          <div style={{
            padding: '14px 20px', borderBottom: `1px solid ${T.border}`,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: T.textMid, textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: T.font }}>
              Today by payment
            </span>
          </div>
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {paymentMethods.map(({ label, value, color, icon }) => {
              const total = paymentMethods.reduce((s, m) => s + m.value, 0);
              const pct   = total > 0 ? Math.round((value / total) * 100) : 0;
              return (
                <div key={label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 12, color: T.textSub, fontFamily: T.font, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color, fontSize: 10 }}>●</span> {label}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: T.text, fontFamily: '"DM Mono", monospace' }}>
                      {fmt(value)}
                    </span>
                  </div>
                  <div style={{ height: 5, background: T.offWhite, borderRadius: 99 }}>
                    <div style={{
                      height: '100%', width: `${pct}%`, background: color,
                      borderRadius: 99, transition: 'width 0.6s ease',
                      minWidth: pct > 0 ? 4 : 0,
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top products */}
        <div style={{ ...C.card, padding: 0 }}>
          <div style={{ padding: '14px 20px', borderBottom: `1px solid ${T.border}` }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: T.textMid, textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: T.font }}>
              Top products this month
            </span>
          </div>
          <div style={{ padding: '8px 0' }}>
            {(data?.top_products || []).slice(0, 5).map((p, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '8px 20px',
              }}>
                <span style={{
                  width: 22, height: 22, borderRadius: 6,
                  background: T.offWhite, display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, fontWeight: 800, color: T.textSub,
                  flexShrink: 0, fontFamily: T.font,
                }}>{i + 1}</span>
                <span style={{ flex: 1, fontSize: 13, color: T.text, fontFamily: T.font, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.name}
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: T.navyLight, fontFamily: '"DM Mono", monospace', whiteSpace: 'nowrap' }}>
                  {fmt(p.revenue)}
                </span>
              </div>
            ))}
            {!data?.top_products?.length && (
              <div style={{ padding: '20px', textAlign: 'center', color: T.textMuted, fontSize: 13 }}>
                No sales data yet
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent sales */}
      <div style={C.card}>
        <div style={{
          padding: '14px 20px', borderBottom: `1px solid ${T.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: T.textMid, textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: T.font }}>
            Recent Sales
          </span>
          <Link to="/sales" style={{ fontSize: 12, color: T.navyLight, fontWeight: 600, textDecoration: 'none', fontFamily: T.font }}>
            View all →
          </Link>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              {['Order', 'Customer', 'Cashier', 'Payment', 'Amount', 'Time', 'Status'].map(h => (
                <th key={h} style={{
                  padding: '10px 18px', textAlign: 'left',
                  color: T.textSub, fontSize: 11, fontWeight: 600,
                  borderBottom: `1px solid ${T.border}`,
                  background: T.offWhite, textTransform: 'uppercase', letterSpacing: 0.5,
                  fontFamily: T.font,
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {recent.map((s, i) => (
              <tr key={i} style={{ transition: 'background 0.1s' }}
                onMouseEnter={e => e.currentTarget.style.background = T.offWhite}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                <td style={{ padding: '11px 18px', borderBottom: `1px solid ${T.border}`, fontFamily: '"DM Mono", monospace', fontSize: 12, color: T.navyLight, fontWeight: 600 }}>
                  {s.sale_number}
                </td>
                <td style={{ padding: '11px 18px', borderBottom: `1px solid ${T.border}`, fontSize: 13, color: T.text, fontFamily: T.font }}>
                  {s.customer?.name || <span style={{ color: T.textMuted }}>Walk-in</span>}
                </td>
                <td style={{ padding: '11px 18px', borderBottom: `1px solid ${T.border}`, fontSize: 12, color: T.textSub, fontFamily: T.font }}>
                  {s.cashier?.name || '—'}
                </td>
                <td style={{ padding: '11px 18px', borderBottom: `1px solid ${T.border}` }}>
                  <span style={{
                    fontSize: 11, fontWeight: 700, padding: '3px 9px',
                    borderRadius: 99, textTransform: 'uppercase',
                    background: s.payment_method === 'zaad' ? T.blueLight : s.payment_method === 'cash' ? T.greenLight : T.offWhite,
                    color: s.payment_method === 'zaad' ? T.blueText : s.payment_method === 'cash' ? T.greenText : T.textSub,
                    fontFamily: T.font,
                  }}>{s.payment_method}</span>
                </td>
                <td style={{ padding: '11px 18px', borderBottom: `1px solid ${T.border}`, fontFamily: '"DM Mono", monospace', fontSize: 13, fontWeight: 700, color: T.text }}>
                  {fmt(s.total_amount)}
                </td>
                <td style={{ padding: '11px 18px', borderBottom: `1px solid ${T.border}`, fontSize: 12, color: T.textSub, fontFamily: T.font }}>
                  {fmtDateTime(s.created_at)}
                </td>
                <td style={{ padding: '11px 18px', borderBottom: `1px solid ${T.border}` }}>
                  {statusBadge(s.status)}
                </td>
              </tr>
            ))}
            {!recent.length && (
              <tr>
                <td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: T.textMuted, fontSize: 13, fontFamily: T.font }}>
                  No sales yet today
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Quick actions */}
      <div style={{ display: 'flex', gap: 10, marginTop: 4, flexWrap: 'wrap' }}>
        {[
          { to: '/pos',      label: '⊡ New Sale',         bg: T.navy },
          { to: '/products', label: '◫ Add Product',       bg: T.navyLight },
          { to: '/customers',label: '◉ Add Customer',      bg: '#0F766E' },
          { to: '/insights', label: '◈ Ask AI',            bg: '#7C3AED' },
        ].map(({ to, label, bg }) => (
          <Link
            key={to}
            to={to}
            style={{
              background: bg, color: '#fff', padding: '9px 18px',
              borderRadius: T.r, fontSize: 13, fontWeight: 600,
              textDecoration: 'none', fontFamily: T.font,
              boxShadow: T.shadow, transition: 'opacity 0.15s',
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}
          >{label}</Link>
        ))}
      </div>

    </div>
  );
}
