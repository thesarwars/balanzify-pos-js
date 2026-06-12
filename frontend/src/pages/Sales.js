import React, { useState, useEffect } from 'react';
import { sales as salesAPI, users as usersAPI } from '../utils/api';
import { exports_ } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Badge, statusBadge, fmt, fmtDateTime, Tabs, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

export default function Sales() {
  const { user } = useAuth();
  const [saleList, setSaleList] = useState([]);
  const [selected, setSelected] = useState(null);
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ from: '', to: '', payment_method: '', status: '', cashier_id: '' });
  const [tab, setTab] = useState('all');
  const [showRefund, setShowRefund] = useState(false);
  const [refundItems, setRefundItems] = useState([]);
  const [refundReason, setRefundReason] = useState('');
  const [refundMethod, setRefundMethod] = useState('cash');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    const f = { ...filters };
    if (tab === 'today') { f.from = new Date().toISOString().split('T')[0]; f.to = f.from; }
    salesAPI.list({ ...f, limit: 100 }).then(r => setSaleList(r.data.sales || [])).catch(() => toast.error('Failed to load sales')).finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, [filters, tab]);
  useEffect(() => { usersAPI.list().then(r => setUsers(r.data.users || [])).catch(() => {}); }, []);

  const viewSale = async (sale) => {
    const res = await salesAPI.get(sale.id).catch(() => ({ data: sale }));
    setSelected(res.data);
    setRefundItems((res.data.items || []).map(i => ({ ...i, refund_qty: 0, selected: false })));
  };

  const submitRefund = async () => {
    const items = refundItems.filter(i => i.selected && i.refund_qty > 0);
    if (!items.length) { toast.error('Select items to refund'); return; }
    setSaving(true);
    try {
      await salesAPI.refund(selected.id, { items: items.map(i => ({ sale_item_id: i.id, product_id: i.product_id, quantity: parseInt(i.refund_qty), unit_price: i.unit_price })), reason: refundReason, refund_method: refundMethod });
      toast.success('Refund processed'); setShowRefund(false); load();
      viewSale(selected);
    } catch (err) { toast.error(err.response?.data?.error || 'Refund failed'); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <h1 style={C.h1}>Sales History</h1>
        </div>
        <Tabs tabs={[{ key: 'all', label: 'All' }, { key: 'today', label: 'Today' }]} active={tab} onChange={setTab} />
        <div style={C.card}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input style={{ ...C.input, width: 130 }} type="date" value={filters.from} onChange={e => setFilters(f => ({ ...f, from: e.target.value }))} />
            <input style={{ ...C.input, width: 130 }} type="date" value={filters.to} onChange={e => setFilters(f => ({ ...f, to: e.target.value }))} />
            <select style={{ ...C.select, width: 130 }} value={filters.payment_method} onChange={e => setFilters(f => ({ ...f, payment_method: e.target.value }))}>
              <option value="">All methods</option>
              {['cash','zaad','visa','mastercard','split','credit'].map(m => <option key={m}>{m}</option>)}
            </select>
            <select style={{ ...C.select, width: 130 }} value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
              <option value="">All status</option>
              {['completed','refunded','partially_refunded','cancelled'].map(s => <option key={s}>{s}</option>)}
            </select>
            {['owner','manager'].includes(user?.role) && (
              <select style={{ ...C.select, width: 140 }} value={filters.cashier_id} onChange={e => setFilters(f => ({ ...f, cashier_id: e.target.value }))}>
                <option value="">All cashiers</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            )}
            <button style={C.btn} onClick={() => setFilters({ from: '', to: '', payment_method: '', status: '', cashier_id: '' })}>Clear</button>
          </div>
          <table style={C.tbl}>
            <thead><tr>{['Sale #', 'Customer', 'Cashier', 'Payment', 'Total', 'Status', 'Date'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {saleList.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid #F0F2F5', cursor: 'pointer' }} onClick={() => viewSale(s)}>
                  <td style={C.td}><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#1B3A6B' }}>{s.sale_number}</span></td>
                  <td style={C.td}>{s.customer_name || 'Walk-in'}</td>
                  <td style={C.td}>{s.cashier_name}</td>
                  <td style={C.td}><Badge color={statusBadge(s.payment_method)}>{s.payment_method}</Badge></td>
                  <td style={C.td}><span style={{ fontWeight: 700 }}>{fmt(s.total_amount)}</span></td>
                  <td style={C.td}><Badge color={statusBadge(s.status)}>{s.status}</Badge></td>
                  <td style={C.td}><span style={{ fontSize: 12, color: '#6B7280' }}>{fmtDateTime(s.created_at)}</span></td>
                </tr>
              ))}
              {!saleList.length && <tr><td colSpan={7}><EmptyState message="No sales found" /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div style={{ width: 360, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, fontFamily: 'monospace' }}>{selected.sale_number}</div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>{selected.customer_name || 'Walk-in'} · {selected.cashier_name}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <Badge color={statusBadge(selected.status)}>{selected.status}</Badge>
              <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, fontSize: 13 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              {[['Total', fmt(selected.total_amount)], ['Discount', fmt(selected.discount_amount)], ['Payment', selected.payment_method], ['Date', fmtDateTime(selected.created_at)]].map(([k, v]) => (
                <div key={k} style={{ background: '#F4F6F9', borderRadius: 6, padding: '8px 10px' }}>
                  <div style={{ fontSize: 10, color: '#6B7280', textTransform: 'uppercase' }}>{k}</div>
                  <div style={{ fontWeight: 700, fontSize: 12 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Items</div>
            {(selected.items || []).map(item => (
              <div key={item.id} style={{ padding: '7px 0', borderBottom: '1px solid #F0F2F5' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 12 }}>{item.product_name}</div>
                    <div style={{ fontSize: 11, color: '#6B7280' }}>{item.quantity} × {fmt(item.unit_price)}</div>
                  </div>
                  <span style={{ fontWeight: 700 }}>{fmt(item.total_price)}</span>
                </div>
              </div>
            ))}
          </div>
          {['owner','manager'].includes(user?.role) && selected.status === 'completed' && (
            <div style={{ padding: 12, borderTop: '1px solid #E8ECF0', display: 'flex', gap: 8 }}>
              <button style={C.btn} onClick={() => setShowRefund(true)}>Process refund</button>
              <a href={exports_.invoicePDF(selected.id)} download style={{ ...C.btn, textDecoration: 'none' }}>
                <i className="ti ti-file-type-pdf" aria-hidden="true"></i> Invoice PDF
              </a>
            </div>
          )}
        </div>
      )}

      {/* Refund modal */}
      <Modal open={showRefund} onClose={() => setShowRefund(false)} title="Process refund" onSave={submitRefund} saving={saving} saveLabel="Confirm refund" width={520}>
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 8 }}>Select items to refund:</div>
          {refundItems.map((item, i) => (
            <div key={item.id} style={{ padding: '8px 0', borderBottom: '1px solid #F0F2F5', display: 'flex', gap: 8, alignItems: 'center' }}>
              <input type="checkbox" checked={item.selected} onChange={e => setRefundItems(prev => prev.map((x, idx) => idx === i ? { ...x, selected: e.target.checked } : x))} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12, fontWeight: 600 }}>{item.product_name}</div>
                <div style={{ fontSize: 11, color: '#6B7280' }}>Sold: {item.quantity} × {fmt(item.unit_price)}</div>
              </div>
              <input type="number" min={0} max={item.quantity} value={item.refund_qty} disabled={!item.selected}
                onChange={e => setRefundItems(prev => prev.map((x, idx) => idx === i ? { ...x, refund_qty: e.target.value } : x))}
                style={{ ...C.input, width: 60 }} placeholder="Qty" />
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={C.label}>Refund method</label>
            <select style={C.select} value={refundMethod} onChange={e => setRefundMethod(e.target.value)}>{['cash','zaad','visa','mastercard'].map(m => <option key={m}>{m}</option>)}</select>
          </div>
          <div>
            <label style={C.label}>Reason</label>
            <input style={C.input} value={refundReason} onChange={e => setRefundReason(e.target.value)} placeholder="Defective, wrong item..." />
          </div>
        </div>
      </Modal>
    </div>
  );
}
