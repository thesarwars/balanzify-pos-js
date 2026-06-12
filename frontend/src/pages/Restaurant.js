/**
 * Restaurant — Balanzify Restaurant module. Service in one screen.
 * Signature: the Table Grid — the floor read at a glance. Tabs: Tables / Kitchen.
 * Tap a table to open its order: add items, send to kitchen, take payment.
 */
import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { restaurant, products as productsApi } from '../utils/api';
import { T, C, fmt, Badge, Modal, Spinner, EmptyState, Tabs, SearchBar } from '../components/UI';

const TSTAT = {
  available: { c: T.green, label: 'Free' },
  occupied:  { c: T.blue,  label: 'Occupied' },
  reserved:  { c: '#7C3AED', label: 'Reserved' },
  cleaning:  { c: T.amber, label: 'Cleaning' },
};

export default function Restaurant() {
  const [tab, setTab] = useState('tables');
  const [loading, setLoading] = useState(true);
  const [tables, setTables] = useState([]);
  const [orders, setOrders] = useState([]);
  const [kitchen, setKitchen] = useState([]);
  const [open, setOpen] = useState(null);     // open order modal
  const [menu, setMenu] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([restaurant.tables(), restaurant.orders()])
      .then(([t, o]) => { setTables(t.data.tables || t.data || []); setOrders(o.data.orders || o.data || []); })
      .catch(() => toast.error('Could not load floor data'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); const iv = setInterval(load, 30000); return () => clearInterval(iv); }, [load]);
  useEffect(() => {
    if (tab === 'kitchen') {
      const pull = () => restaurant.kitchen().then(r => setKitchen(r.data.tickets || r.data || [])).catch(() => {});
      pull(); const iv = setInterval(pull, 10000); return () => clearInterval(iv);
    }
  }, [tab]);
  useEffect(() => {
    if (open) productsApi.list({ q }).then(r => setMenu(r.data.products || r.data || [])).catch(() => {});
  }, [open, q]);

  const act = (fn, ok) => { setBusy(true); return fn.then(r => { ok && toast.success(ok); load(); return r; }).catch(e => toast.error(e.response?.data?.detail || e.response?.data?.title || 'Action failed')).finally(() => setBusy(false)); };

  const orderFor = (tableId) => orders.find(o => o.tableId === tableId && !['paid', 'cancelled'].includes(o.status));
  const openTable = (table) => {
    const existing = orderFor(table.id);
    if (existing) return restaurant.getOrder(existing.id).then(r => setOpen(r.data));
    act(restaurant.createOrder({ tableId: table.id, type: 'dine_in' }), `Order opened — ${table.name || 'Table ' + table.number}`)
      .then(r => r && setOpen(r.data));
  };
  const refreshOpen = () => open && restaurant.getOrder(open.id).then(r => setOpen(r.data));
  const addItem = (p) => act(restaurant.addItem(open.id, { productId: p.id, quantity: 1 })).then(refreshOpen);

  if (loading) return <div style={{ ...C.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <div>
          <h1 style={C.h1}>Restaurant</h1>
          <div style={{ fontSize: 13, color: T.textSub, marginTop: 2 }}>
            <span style={{ fontFamily: T.mono, fontWeight: 600, color: T.text }}>{orders.length}</span> open orders · <span style={{ fontFamily: T.mono, fontWeight: 600, color: T.text }}>{tables.filter(t => t.status === 'occupied').length}</span>/{tables.length} tables occupied
          </div>
        </div>
        <Tabs tabs={[{ key: 'tables', label: 'Tables' }, { key: 'kitchen', label: 'Kitchen' }]} active={tab} onChange={setTab} />
      </div>

      {tab === 'tables' && (
        tables.length ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(128px, 1fr))', gap: 10 }}>
            {tables.map(t => {
              const s = TSTAT[t.status] || TSTAT.available;
              const o = orderFor(t.id);
              return (
                <div key={t.id} onClick={() => openTable(t)} style={{
                  background: T.white, border: `1px solid ${T.border}`, borderTop: `3px solid ${s.c}`,
                  borderRadius: T.rLg, padding: '16px 14px', cursor: 'pointer', boxShadow: T.shadow, textAlign: 'center',
                }}>
                  <div style={{ fontSize: 17, fontWeight: 700, color: T.text }}>{t.name || `Table ${t.number}`}</div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5, color: s.c, marginTop: 4 }}>{s.label}</div>
                  {o && <div style={{ fontFamily: T.mono, fontSize: 13, color: T.textMid, marginTop: 8 }}>{fmt(o.totalAmount || o.total || 0)}</div>}
                </div>
              );
            })}
          </div>
        ) : <EmptyState icon="🍽" title="No tables yet" sub="Create your floor plan to start taking orders." />
      )}

      {tab === 'kitchen' && (
        kitchen.length ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
            {kitchen.map(k => (
              <div key={k.id} style={{ ...C.card, marginBottom: 0, padding: 16, borderTop: `3px solid ${k.status === 'ready' ? T.green : T.amber}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ fontWeight: 700 }}>{k.order?.table?.number ? `Table ${k.order.table.number}` : (k.order?.orderNumber || 'Order')}</span>
                  <Badge color={k.status === 'ready' ? 'green' : 'amber'}>{k.station || `Course ${k.course || 1}`}</Badge>
                </div>
                {(Array.isArray(k.items) ? k.items : []).map((it, i) => (
                  <div key={i} style={{ fontSize: 13, padding: '4px 0', borderBottom: `1px solid ${T.border}` }}>
                    <span style={{ fontFamily: T.mono, fontWeight: 600 }}>{it.quantity}×</span> {it.name}
                    {it.notes && <div style={{ fontSize: 11, color: T.amberText }}>{it.notes}</div>}
                  </div>
                ))}
                {k.status !== 'ready' && (
                  <button disabled={busy} onClick={() => act(restaurant.updateTicket(k.id, { status: 'ready' }), 'Ticket bumped')} style={{ ...btn(T.green), width: '100%', marginTop: 12, padding: '9px 0' }}>Ready — bump</button>
                )}
              </div>
            ))}
          </div>
        ) : <EmptyState icon="👨‍🍳" title="Kitchen is clear" sub="Sent orders will appear here by station." />
      )}

      {/* Order modal */}
      {open && (
        <Modal open title={`${open.table?.name || (open.table?.number ? `Table ${open.table.number}` : 'Order')} · ${open.orderNumber || ''}`} onClose={() => { setOpen(null); load(); }} hideFooter width={680}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: .6, color: T.textSub, marginBottom: 8 }}>Add items</div>
              <SearchBar value={q} onChange={e => setQ(e.target.value)} placeholder="Search menu…" />
              <div style={{ maxHeight: 260, overflowY: 'auto', marginTop: 8 }}>
                {menu.slice(0, 30).map(p => (
                  <div key={p.id} onClick={() => addItem(p)} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 10px', borderRadius: T.r, cursor: 'pointer', fontSize: 13, border: `1px solid ${T.border}`, marginBottom: 6 }}>
                    <span style={{ fontWeight: 600 }}>{p.name}</span>
                    <span style={{ fontFamily: T.mono }}>{fmt(p.sellingPrice)}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: .6, color: T.textSub, marginBottom: 8 }}>This order</div>
              {(open.items || []).map(it => (
                <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: `1px solid ${T.border}` }}>
                  <span><span style={{ fontFamily: T.mono, fontWeight: 600 }}>{it.quantity}×</span> {it.product?.name || it.name}</span>
                  <span style={{ fontFamily: T.mono }}>{fmt(it.lineTotal ?? (it.quantity * (it.unitPrice || 0)))}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15, padding: '12px 0 4px' }}>
                <span>Total</span><span style={{ fontFamily: T.mono }}>{fmt(open.totalAmount || open.total || 0)}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button disabled={busy || !(open.items || []).length} onClick={() => act(restaurant.sendToKitchen(open.id), 'Sent to kitchen').then(refreshOpen)} style={{ ...btn(T.navyLight), flex: 1, padding: '10px 0' }}>Send to kitchen</button>
                <button disabled={busy || !(open.items || []).length} onClick={() => act(restaurant.checkout(open.id, { payment_method: 'cash' }), 'Order paid').then(() => setOpen(null))} style={{ ...btn(T.green), flex: 1, padding: '10px 0' }}>Take payment</button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

const btn = (bg) => ({ padding: '6px 12px', borderRadius: T.r, border: 'none', cursor: 'pointer', background: bg, color: T.white, fontSize: 12.5, fontWeight: 600, fontFamily: T.font });
