import React, { useState, useEffect } from 'react';
import { purchaseOrders as poAPI, suppliers as suppAPI, products as productsAPI, locations as locsAPI } from '../utils/api';
import { exports_ } from '../utils/api';
import { C, Modal, Field, Grid, Badge, statusBadge, fmt, fmtDate, Tabs, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

const BLANK = { 
  supplier_id: '', 
  location_id: '', 
  expected_delivery: '', 
  freight_cost: '', 
  customs_duty: '', 
  other_charges: '', 
  payment_terms: 0, 
  notes: '', 
  currency: 'USD', 
  items: [{ product_id: '', ordered_qty: 1, unit_price: '', expiry_date: '', batch_number: '' }] 
};

export default function PurchaseOrders() {
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', payment_method: 'cash', reference: '', notes: '' });
  const [showPayModal, setShowPayModal] = useState(false);
  const [receiveModal, setReceiveModal] = useState(false);
  const [receiveItems, setReceiveItems] = useState([]);

  const load = () => {
    // FIX 1: Map backend 'orders' property instead of 'purchase_orders'
    poAPI.list({ status: statusFilter }).then(r => setOrders(r.data.orders || []));
    suppAPI.list().then(r => setSuppliers(r.data.suppliers || []));
    productsAPI.list({ limit: 500 }).then(r => setProducts(r.data.products || []));
    locsAPI.list().then(r => setLocations(r.data.locations || []));
  };
  
  useEffect(() => { load(); }, [statusFilter]);

  const viewPO = async (po) => {
    const res = await poAPI.get(po.id).catch(() => ({ data: po }));
    setSelected(res.data);
    // FIX 2: Use camelCase properties (orderedQty, receivedQty) matching Prisma schema
    setReceiveItems((res.data.items || []).map(i => ({ 
      ...i, 
      receive_qty: (i.orderedQty || 0) - (i.receivedQty || 0) 
    })));
  };

  const save = async () => {
    setSaving(true);
    try {
      await poAPI.create(form);
      toast.success('Purchase order created');
      setShowCreate(false); setForm(BLANK); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (id, status, receivedItems) => {
    await poAPI.updateStatus(id, { status, received_items: receivedItems });
    toast.success('Status updated');
    setReceiveModal(false);
    viewPO({ id }); load();
  };

  const addPayment = async () => {
    await poAPI.addPayment(selected.id, payForm);
    toast.success('Payment recorded');
    setShowPayModal(false);
    viewPO({ id: selected.id }); load();
  };

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { product_id: '', ordered_qty: 1, unit_price: '' }] }));
  const removeItem = i => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const setItem = (i, k, v) => setForm(f => ({ ...f, items: f.items.map((it, idx) => idx === i ? { ...it, [k]: v } : it) }));
  
  const itemTotal = form.items.reduce((s, i) => s + (parseFloat(i.unit_price) || 0) * (parseInt(i.ordered_qty) || 0), 0);
  const grandTotal = itemTotal + (parseFloat(form.freight_cost) || 0) + (parseFloat(form.customs_duty) || 0) + (parseFloat(form.other_charges) || 0);

  const STATUS_TABS = [{ key: '', label: 'All' }, { key: 'draft', label: 'Draft' }, { key: 'approved', label: 'Approved' }, { key: 'sent', label: 'Sent' }, { key: 'partial', label: 'Partial' }, { key: 'received', label: 'Received' }];

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <h1 style={C.h1}>Purchase Orders</h1>
          <button style={C.btnP} onClick={() => setShowCreate(true)}>+ New PO</button>
        </div>
        <Tabs tabs={STATUS_TABS} active={statusFilter} onChange={setStatusFilter} />
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['PO Number', 'Supplier', 'Total', 'Paid', 'Status', 'Payment', 'Date', 'Action'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {orders.map(po => (
                <tr key={po.id} style={{ borderBottom: '1px solid #F0F2F5', cursor: 'pointer' }} onClick={() => viewPO(po)}>
                  {/* FIX 3: Changed to camelCase fields + safer relational traversal */}
                  <td style={C.td}><span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 12, color: '#1B3A6B' }}>{po.poNumber}</span></td>
                  <td style={C.td}><div style={{ fontWeight: 600 }}>{po.supplier?.name || 'N/A'}</div></td>
                  <td style={C.td}><span style={{ fontWeight: 700 }}>{fmt(po.totalAmount)}</span></td>
                  <td style={C.td}>{fmt(po.amountPaid)}</td>
                  <td style={C.td}><Badge color={statusBadge(po.status)}>{po.status}</Badge></td>
                  <td style={C.td}><Badge color={statusBadge(po.paymentStatus)}>{po.paymentStatus}</Badge></td>
                  <td style={C.td}><span style={{ fontSize: 12, color: '#6B7280' }}>{fmtDate(po.createdAt)}</span></td>
                  <td style={C.td} onClick={e => e.stopPropagation()}>
                    {po.status === 'draft' && <button style={{ ...C.btn, fontSize: 11 }} onClick={() => poAPI.updateStatus(po.id, { status: 'approved' }).then(() => { toast.success('Approved'); load(); })}>Approve</button>}
                  </td>
                </tr>
              ))}
              {!orders.length && <tr><td colSpan={8}><EmptyState message="No purchase orders" action="+ Create first PO" onAction={() => setShowCreate(true)} /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* PO Detail Panel */}
      {selected && (
        <div style={{ width: 380, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              {/* FIX 4: Updated detail panel properties to camelCase */}
              <div style={{ fontWeight: 700, fontSize: 13 }}>{selected.poNumber}</div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>{selected.supplier?.name}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <Badge color={statusBadge(selected.status)}>{selected.status}</Badge>
              <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, fontSize: 13 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
              {[['Total', fmt(selected.totalAmount)], ['Paid', fmt(selected.amountPaid)], ['Balance', fmt(selected.totalAmount - selected.amountPaid)], ['Expected', fmtDate(selected.expectedDelivery)]].map(([l, v]) => (
                <div key={l} style={{ background: '#F4F6F9', borderRadius: 6, padding: '8px 10px' }}>
                  <div style={{ fontSize: 10, color: '#6B7280', textTransform: 'uppercase' }}>{l}</div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Items</div>
            {(selected.items || []).map(item => (
              <div key={item.id} style={{ padding: '8px 0', borderBottom: '1px solid #F0F2F5' }}>
                {/* FIX 5: Traversed deep product relation selected in backend */}
                <div style={{ fontWeight: 600 }}>{item.product?.name || 'Unknown Product'}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6B7280', fontSize: 12, marginTop: 2 }}>
                  <span>Ordered: {item.orderedQty} | Received: {item.receivedQty || 0}</span>
                  <span style={{ fontWeight: 700, color: '#111827' }}>{fmt(item.totalPrice)}</span>
                </div>
              </div>
            ))}
            {(selected.payments || []).length > 0 && (
              <>
                <div style={{ fontWeight: 700, margin: '14px 0 8px' }}>Payments</div>
                {selected.payments.map(p => (
                  <div key={p.id} style={{ padding: '6px 0', borderBottom: '1px solid #F0F2F5', fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontWeight: 600 }}>{fmt(p.amount)}</span><span style={{ color: '#6B7280' }}>{p.paymentMethod}</span></div>
                    {p.reference && <div style={{ color: '#9CA3AF', fontSize: 11 }}>{p.reference}</div>}
                  </div>
                ))}
              </>
            )}
          </div>
          <div style={{ padding: 12, borderTop: '1px solid #E8ECF0', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {selected.status === 'approved' && <button style={C.btnP} onClick={() => { setReceiveModal(true); }}>Receive items</button>}
            {['approved','partial','received'].includes(selected.status) && selected.paymentStatus !== 'paid' && (
              <button style={C.btn} onClick={() => setShowPayModal(true)}>Record payment</button>
            )}
            <a href={exports_.poPDF(selected.id)} download style={{ ...C.btn, textDecoration: 'none', marginLeft: 'auto' }}>
              <i className="ti ti-file-type-pdf" aria-hidden="true"></i> Download PO
            </a>
          </div>
        </div>
      )}

      {/* Create PO modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New purchase order" onSave={save} saving={saving} width={680}>
        <Grid cols={2}>
          <Field label="Supplier *"><select style={C.select} value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))}><option value="">— Select supplier —</option>{suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Receive location"><select style={C.select} value={form.location_id} onChange={e => setForm(f => ({ ...f, location_id: e.target.value }))}><option value="">— Select location —</option>{locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>
          <Field label="Expected delivery"><input style={C.input} type="date" value={form.expected_delivery} onChange={e => setForm(f => ({ ...f, expected_delivery: e.target.value }))} /></Field>
          <Field label="Payment terms (days)"><input style={C.input} type="number" value={form.payment_terms} onChange={e => setForm(f => ({ ...f, payment_terms: e.target.value }))} /></Field>
        </Grid>
        <div style={{ fontWeight: 600, fontSize: 13, margin: '8px 0 10px' }}>Order items</div>
        {form.items.map((item, i) => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 80px 90px 90px auto', gap: 6, marginBottom: 6, alignItems: 'center' }}>
            <select style={C.select} value={item.product_id} onChange={e => setItem(i, 'product_id', e.target.value)}><option value="">— Product —</option>{products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
            <input style={C.input} type="number" min={1} value={item.ordered_qty} onChange={e => setItem(i, 'ordered_qty', e.target.value)} placeholder="Qty" />
            <input style={C.input} type="number" value={item.unit_price} onChange={e => setItem(i, 'unit_price', e.target.value)} placeholder="Unit $" />
            <input style={C.input} type="date" value={item.expiry_date} onChange={e => setItem(i, 'expiry_date', e.target.value)} />
            <button style={{ ...C.btn, color: '#A32D2D', padding: '6px 9px' }} onClick={() => removeItem(i)}>✕</button>
          </div>
        ))}
        <button style={C.btn} onClick={addItem}>+ Add line</button>
        <Grid cols={3} style={{ marginTop: 12 }}>
          <Field label="Freight cost ($)"><input style={C.input} type="number" value={form.freight_cost} onChange={e => setForm(f => ({ ...f, freight_cost: e.target.value }))} /></Field>
          <Field label="Customs duty ($)"><input style={C.input} type="number" value={form.customs_duty} onChange={e => setForm(f => ({ ...f, customs_duty: e.target.value }))} /></Field>
          <Field label="Other charges ($)"><input style={C.input} type="number" value={form.other_charges} onChange={e => setForm(f => ({ ...f, other_charges: e.target.value }))} /></Field>
        </Grid>
        <div style={{ background: '#F4F6F9', borderRadius: 8, padding: '10px 14px', marginTop: 8, fontSize: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span style={{ color: '#6B7280' }}>Items subtotal</span><span style={{ fontWeight: 700 }}>{fmt(itemTotal)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}><span>Grand total</span><span style={{ color: '#1B3A6B' }}>{fmt(grandTotal)}</span></div>
        </div>
        <Field label="Notes"><textarea style={{ ...C.input, minHeight: 50, resize: 'vertical', marginTop: 12 }} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></Field>
      </Modal>

      {/* Receive modal */}
      {/* FIX 6: Cleaned up dynamic references to item values */}
      <Modal open={receiveModal} onClose={() => setReceiveModal(false)} title="Receive items" onSave={() => updateStatus(selected.id, receiveItems.every(i => (parseInt(i.receive_qty) + (i.receivedQty || 0)) >= i.orderedQty) ? 'received' : 'partial', receiveItems.map(i => ({ id: i.id, product_id: i.productId, qty: parseInt(i.receive_qty) || 0, unit_price: i.unitPrice })))} saveLabel="Confirm receipt">
        {receiveItems.map((item, i) => (
          <div key={item.id} style={{ padding: '10px 0', borderBottom: '1px solid #F0F2F5' }}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>{item.product?.name}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12 }}>
              <span style={{ color: '#6B7280' }}>Ordered: {item.orderedQty}</span>
              <span style={{ color: '#6B7280' }}>Already received: {item.receivedQty || 0}</span>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: '#6B7280' }}>Receiving now:</span>
                <input type="number" min={0} max={item.orderedQty - (item.receivedQty || 0)} value={item.receive_qty}
                  onChange={e => setReceiveItems(prev => prev.map((x, idx) => idx === i ? { ...x, receive_qty: e.target.value } : x))}
                  style={{ ...C.input, width: 70 }} />
              </label>
            </div>
          </div>
        ))}
      </Modal>

      {/* Payment modal */}
      <Modal open={showPayModal} onClose={() => setShowPayModal(false)} title="Record payment" onSave={addPayment} saveLabel="Record payment">
        <Grid cols={2}>
          <Field label="Amount ($)"><input style={C.input} type="number" value={payForm.amount} onChange={e => setPayForm(p => ({ ...p, amount: e.target.value }))} /></Field>
          <Field label="Method"><select style={C.select} value={payForm.payment_method} onChange={e => setPayForm(p => ({ ...p, payment_method: e.target.value }))}>{['cash','bank_transfer','cheque','zaad','mobile'].map(m => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Reference" col="1 / -1"><input style={C.input} value={payForm.reference} onChange={e => setPayForm(p => ({ ...p, reference: e.target.value }))} placeholder="Transfer ref, cheque number..." /></Field>
        </Grid>
      </Modal>
    </div>
  );
}