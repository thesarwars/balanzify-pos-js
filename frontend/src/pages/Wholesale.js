/**
 * Wholesale — Balanzify Wholesale module. The distributor's day in one screen.
 * Signature: the fulfillment board — orders move pending → picked → out → delivered.
 * Tabs: Orders / Outstanding (the collection sheet, ranked by what each shop owes).
 */
import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { wholesale } from '../utils/api';
import { T, C, fmt, Badge, Modal, Spinner, EmptyState, Tabs } from '../components/UI';

const STAGES = [
  { key: 'pending', label: 'Pending', c: T.textSub },
  { key: 'picked', label: 'Picked', c: T.blue },
  { key: 'out_for_delivery', label: 'Out for delivery', c: T.amber },
  { key: 'delivered', label: 'Delivered', c: T.green },
];

export default function Wholesale() {
  const [tab, setTab] = useState('orders');
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [outstanding, setOutstanding] = useState(null);
  const [pick, setPick] = useState(null);     // open pick-list modal
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    wholesale.orders()
      .then(r => setOrders(r.data.orders || []))
      .catch(() => toast.error('Could not load orders'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (tab === 'outstanding') wholesale.outstanding().then(r => setOutstanding(r.data.outstanding || [])).catch(() => {});
  }, [tab]);

  const act = (fn, ok) => { setBusy(true); fn.then(() => { toast.success(ok); load(); setPick(null); }).catch(e => toast.error(e.response?.data?.detail || e.response?.data?.title || 'Action failed')).finally(() => setBusy(false)); };

  const openPick = (o) => wholesale.pickList(o.id).then(r => setPick({ order: o, ...r.data })).catch(() => toast.error('Could not load pick list'));
  const markPicked = () => {
    const ids = pick.lines.filter(l => !l.picked).map(l => l.item_id);
    act(wholesale.pick(pick.order.id, { item_ids: ids }), 'Order picked');
  };
  const dispatch = (o) => {
    const driver = window.prompt('Driver name for this delivery:');
    if (driver) act(wholesale.dispatch(o.id, { driver_name: driver }), `Dispatched with ${driver}`);
  };
  const collect = (o) => {
    const owed = (parseFloat(o.total) - parseFloat(o.amountPaid)).toFixed(2);
    const amt = window.prompt(`Amount collected (outstanding ${owed}):`, owed);
    if (amt && parseFloat(amt) > 0) act(wholesale.payment(o.id, { amount: parseFloat(amt) }), 'Payment recorded');
  };

  if (loading) return <div style={{ ...C.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <div>
          <h1 style={C.h1}>Wholesale</h1>
          <div style={{ fontSize: 13, color: T.textSub, marginTop: 2 }}>
            {STAGES.map(s => (
              <span key={s.key} style={{ marginRight: 14 }}>
                <span style={{ fontFamily: T.mono, fontWeight: 600, color: s.c }}>{orders.filter(o => o.status === s.key).length}</span> {s.label.toLowerCase()}
              </span>
            ))}
          </div>
        </div>
        <Tabs tabs={[{ key: 'orders', label: 'Orders' }, { key: 'outstanding', label: 'Outstanding' }]} active={tab} onChange={setTab} />
      </div>

      {tab === 'orders' && (
        orders.length ? (
          <div style={C.card}>
            <table style={C.tbl}>
              <thead><tr>{['Order', 'Shop', 'Items', 'Total', 'Paid', 'Stage', 'Next step'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>{orders.map(o => {
                const stage = STAGES.find(s => s.key === o.status) || STAGES[0];
                return (
                  <tr key={o.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                    <td style={{ ...C.td, fontFamily: T.mono, fontSize: 12 }}>{o.orderNumber}</td>
                    <td style={C.td}><div style={{ fontWeight: 600 }}>{o.customer?.name || '—'}</div><div style={{ fontSize: 11, color: T.textSub }}>{o.customer?.phone || ''}</div></td>
                    <td style={{ ...C.td, fontSize: 12, color: T.textSub }}>{(o.items || []).length} lines</td>
                    <td style={{ ...C.td, fontFamily: T.mono }}>{fmt(o.total)}</td>
                    <td style={C.td}><Badge color={o.paymentStatus === 'paid' ? 'green' : o.paymentStatus === 'partial' ? 'amber' : 'red'}>{o.paymentStatus}</Badge></td>
                    <td style={C.td}><span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .4, color: stage.c }}>{stage.label}</span>{o.driverName && <div style={{ fontSize: 11, color: T.textSub }}>{o.driverName}</div>}</td>
                    <td style={C.td}>
                      {o.status === 'pending' && <button disabled={busy} onClick={() => openPick(o)} style={btn(T.navyLight)}>Pick list</button>}
                      {o.status === 'picked' && <button disabled={busy} onClick={() => dispatch(o)} style={btn(T.amber)}>Dispatch</button>}
                      {o.status === 'out_for_delivery' && <button disabled={busy} onClick={() => act(wholesale.deliver(o.id), 'Delivered')} style={btn(T.green)}>Delivered</button>}
                      {o.status === 'delivered' && o.paymentStatus !== 'paid' && <button disabled={busy} onClick={() => collect(o)} style={btn(T.green)}>Collect</button>}
                    </td>
                  </tr>
                );
              })}</tbody>
            </table>
          </div>
        ) : <EmptyState icon="🚚" title="No orders yet" sub="B2B orders from your shop customers will appear here as a fulfillment board." />
      )}

      {tab === 'outstanding' && (
        outstanding === null ? <Spinner /> : outstanding.length ? (
          <div style={C.card}>
            <table style={C.tbl}>
              <thead><tr>{['Shop', 'Phone', 'Open orders', 'Outstanding'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>{outstanding.map((c, i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={{ ...C.td, fontWeight: 600 }}>{c.customer}</td>
                  <td style={{ ...C.td, fontFamily: T.mono, fontSize: 12 }}>{c.phone || '—'}</td>
                  <td style={{ ...C.td, fontFamily: T.mono }}>{c.orders}</td>
                  <td style={{ ...C.td, fontFamily: T.mono, fontWeight: 700, color: T.redText }}>{fmt(c.outstanding)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <EmptyState icon="✓" title="Nothing outstanding" sub="Every delivered order is fully paid." />
      )}

      {/* Pick list modal */}
      {pick && (
        <Modal open title={`Pick list — ${pick.order_number} · ${pick.customer || ''}`} onClose={() => setPick(null)} hideFooter>
          <table style={C.tbl}>
            <thead><tr>{['Product', 'SKU', 'Qty', ''].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>{(pick.lines || []).map(l => (
              <tr key={l.item_id} style={{ borderBottom: `1px solid ${T.border}` }}>
                <td style={{ ...C.td, fontWeight: 600 }}>{l.product}</td>
                <td style={{ ...C.td, fontFamily: T.mono, fontSize: 12 }}>{l.sku || l.barcode || '—'}</td>
                <td style={{ ...C.td, fontFamily: T.mono, fontWeight: 700 }}>{l.quantity}</td>
                <td style={C.td}>{l.picked && <Badge color="green">Picked</Badge>}</td>
              </tr>
            ))}</tbody>
          </table>
          <button disabled={busy} onClick={markPicked} style={{ ...btn(T.green), width: '100%', marginTop: 14, padding: '12px 0', fontSize: 14 }}>
            Mark all picked — ready for dispatch
          </button>
        </Modal>
      )}
    </div>
  );
}

const btn = (bg) => ({ padding: '6px 12px', borderRadius: T.r, border: 'none', cursor: 'pointer', background: bg, color: T.white, fontSize: 12, fontWeight: 600, fontFamily: T.font });
