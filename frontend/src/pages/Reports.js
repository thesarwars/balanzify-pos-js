import React, { useState, useEffect } from 'react';
import { reports as reportsAPI, users as usersAPI } from '../utils/api';
import { exports_ } from '../utils/api';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { C, Tabs, fmt, Badge, Stat } from '../components/UI';

export default function Reports() {
  const [tab, setTab] = useState('sales');
  const [salesData, setSalesData] = useState(null);
  const [invData, setInvData] = useState(null);
  const [users, setUsers] = useState([]);
  const [from, setFrom] = useState(() => new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]);
  const [to, setTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [cashierFilter, setCashierFilter] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { usersAPI.list().then(r => setUsers(r.data.users || [])).catch(() => {}); }, []);

  useEffect(() => {
    if (tab === 'sales') {
      setLoading(true);
      reportsAPI.sales({ from, to, cashier_id: cashierFilter }).then(r => setSalesData(r.data)).finally(() => setLoading(false));
    } else if (tab === 'inventory') {
      setLoading(true);
      reportsAPI.inventory().then(r => setInvData(r.data)).finally(() => setLoading(false));
    }
  }, [tab, from, to, cashierFilter]);

  const totalRevenue = salesData?.by_day?.reduce((s, d) => s + parseFloat(d.total), 0) || 0;
  const totalTxns = salesData?.by_day?.reduce((s, d) => s + parseInt(d.count), 0) || 0;

  const customTip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: '#fff', border: '1px solid #E8ECF0', borderRadius: 8, padding: '8px 12px', fontSize: 12 }}>
        <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
        {payload.map(p => <div key={p.name} style={{ color: p.color }}>{p.name}: {p.name === 'Revenue' || p.name === 'Profit' ? fmt(p.value) : p.value}</div>)}
      </div>
    );
  };

  return (
    <div style={{ ...C.page }}>
      <div style={C.hdr}>
        <h1 style={C.h1}>Reports</h1>
        <div style={{ display: 'flex', gap: 8 }}>
          <a href={exports_.salesCSV({ from, to })} download style={{ ...C.btn, textDecoration: 'none' }}><i className="ti ti-download" aria-hidden="true"></i> Sales CSV</a>
          <a href={exports_.productsCSV()} download style={{ ...C.btn, textDecoration: 'none' }}><i className="ti ti-download" aria-hidden="true"></i> Products CSV</a>
          <a href={exports_.inventoryCSV()} download style={{ ...C.btn, textDecoration: 'none' }}><i className="ti ti-download" aria-hidden="true"></i> Inventory CSV</a>
        </div>
      </div>
      <Tabs tabs={[{ key: 'sales', label: 'Sales' }, { key: 'cashiers', label: 'Cashier performance' }, { key: 'products', label: 'Products' }, { key: 'inventory', label: 'Inventory' }]} active={tab} onChange={setTab} />

      {/* Filters */}
      {(tab === 'sales' || tab === 'cashiers' || tab === 'products') && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
          <input style={{ ...C.input, width: 150 }} type="date" value={from} onChange={e => setFrom(e.target.value)} />
          <input style={{ ...C.input, width: 150 }} type="date" value={to} onChange={e => setTo(e.target.value)} />
          {tab === 'sales' && (
            <select style={{ ...C.select, width: 160 }} value={cashierFilter} onChange={e => setCashierFilter(e.target.value)}>
              <option value="">All cashiers</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          )}
          <button style={C.btn} onClick={() => { setFrom(new Date(Date.now() - 30*86400000).toISOString().split('T')[0]); setTo(new Date().toISOString().split('T')[0]); setCashierFilter(''); }}>Reset</button>
          <button style={C.btn} onClick={() => { setFrom(new Date().toISOString().split('T')[0]); setTo(new Date().toISOString().split('T')[0]); }}>Today</button>
          <button style={C.btn} onClick={() => { setFrom(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]); setTo(new Date().toISOString().split('T')[0]); }}>This month</button>
        </div>
      )}

      {loading && <div style={{ color: '#6B7280', textAlign: 'center', padding: 40 }}>Loading...</div>}

      {tab === 'sales' && salesData && !loading && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 20 }}>
            <Stat label="Total revenue" value={fmt(totalRevenue)} icon="💰" />
            <Stat label="Transactions" value={totalTxns} icon="🧾" />
            <Stat label="Avg sale value" value={totalTxns > 0 ? fmt(totalRevenue / totalTxns) : fmt(0)} icon="📊" />
            {salesData.by_payment?.find(p => p.payment_method === 'zaad') && <Stat label="ZAAD revenue" value={fmt(salesData.by_payment.find(p => p.payment_method === 'zaad')?.total || 0)} icon="📱" />}
          </div>

          <div style={{ ...C.card, padding: 20, marginBottom: 16 }}>
            <div style={{ fontWeight: 700, marginBottom: 14 }}>Daily revenue ({from} to {to})</div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={salesData.by_day?.map(d => ({ date: new Date(d.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), Revenue: parseFloat(d.total) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F2F5" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '$' + v.toLocaleString()} width={55} />
                <Tooltip content={customTip} />
                <Line type="monotone" dataKey="Revenue" stroke="#1B3A6B" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
            <div style={{ ...C.card, padding: 16 }}>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Sales by payment method</div>
              {salesData.by_payment?.map(p => (
                <div key={p.payment_method} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F5F5F5', fontSize: 13 }}>
                  <div><span style={{ textTransform: 'capitalize' }}>{p.payment_method}</span><span style={{ color: '#9CA3AF', fontSize: 11, marginLeft: 6 }}>{p.count} txns</span></div>
                  <span style={{ fontWeight: 700 }}>{fmt(p.total)}</span>
                </div>
              ))}
            </div>
            <div style={{ ...C.card, padding: 16 }}>
              <div style={{ fontWeight: 700, marginBottom: 12 }}>Top products by revenue</div>
              {salesData.top_products?.slice(0, 8).map((p, i) => (
                <div key={p.name} style={{ display: 'flex', gap: 8, padding: '5px 0', borderBottom: '1px solid #F5F5F5', fontSize: 12, alignItems: 'center' }}>
                  <span style={{ color: '#9CA3AF', minWidth: 16 }}>{i + 1}.</span>
                  <span style={{ flex: 1 }}>{p.name}</span>
                  <span style={{ fontWeight: 700 }}>{fmt(p.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {tab === 'cashiers' && salesData && !loading && (
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['Cashier', 'Transactions', 'Revenue', 'Avg sale'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {salesData.by_cashier?.map(c => (
                <tr key={c.cashier} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}><span style={{ fontWeight: 700 }}>{c.cashier}</span></td>
                  <td style={C.td}>{c.transactions}</td>
                  <td style={C.td}><span style={{ fontWeight: 700, color: '#1B3A6B' }}>{fmt(c.revenue)}</span></td>
                  <td style={C.td}>{c.transactions > 0 ? fmt(c.revenue / c.transactions) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'products' && salesData && !loading && (
        <div style={C.card}>
          <div style={{ padding: '12px 16px', fontWeight: 700, borderBottom: '1px solid #E8ECF0' }}>Product profit margins</div>
          <table style={C.tbl}>
            <thead><tr>{['Product', 'Revenue', 'Profit', 'Margin %'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {salesData.profit_by_product?.map(p => (
                <tr key={p.name} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}><span style={{ fontWeight: 600 }}>{p.name}</span></td>
                  <td style={C.td}>{fmt(p.revenue)}</td>
                  <td style={C.td}><span style={{ fontWeight: 700, color: parseFloat(p.profit) >= 0 ? '#2D6A4F' : '#A32D2D' }}>{fmt(p.profit)}</span></td>
                  <td style={C.td}><Badge color={parseFloat(p.margin_pct) > 30 ? 'green' : parseFloat(p.margin_pct) > 10 ? 'amber' : 'red'}>{p.margin_pct}%</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'inventory' && invData && !loading && (
        <>
          <div style={{ ...C.card, padding: 16, marginBottom: 14 }}>
            <div style={{ fontWeight: 700, marginBottom: 12 }}>Stock value by category</div>
            <table style={C.tbl}>
              <thead><tr>{['Category', 'Products', 'Units', 'Cost value', 'Retail value'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>
                {invData.valuation?.map(c => (
                  <tr key={c.category || 'none'} style={{ borderBottom: '1px solid #F0F2F5' }}>
                    <td style={C.td}>{c.category || 'Uncategorized'}</td>
                    <td style={C.td}>{c.products}</td>
                    <td style={C.td}>{c.total_units}</td>
                    <td style={C.td}><span style={{ fontWeight: 700 }}>{fmt(c.cost_value)}</span></td>
                    <td style={C.td}><span style={{ fontWeight: 700, color: '#1B3A6B' }}>{fmt(c.retail_value)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {invData.expiring?.length > 0 && (
            <div style={{ ...C.card, padding: 16 }}>
              <div style={{ fontWeight: 700, marginBottom: 12, color: '#A32D2D' }}>⚠ Expiring within 30 days</div>
              <table style={C.tbl}>
                <thead><tr>{['Product', 'Batch', 'Qty', 'Expiry', 'Days left', 'Location'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {invData.expiring.map((e, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #F0F2F5' }}>
                      <td style={C.td}><span style={{ fontWeight: 600 }}>{e.name}</span></td>
                      <td style={C.td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{e.batch_number}</span></td>
                      <td style={C.td}>{e.quantity}</td>
                      <td style={C.td}>{new Date(e.expiry_date).toLocaleDateString()}</td>
                      <td style={C.td}><Badge color={e.days_remaining <= 7 ? 'red' : 'amber'}>{e.days_remaining} days</Badge></td>
                      <td style={C.td}>{e.location}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
