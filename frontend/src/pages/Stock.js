import React, { useState, useEffect } from 'react';
import { products as productsAPI, stock as stockAPI, locations as locsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, statusBadge, fmt, fmtDateTime, Tabs, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

// ======= STOCK =======
export function Stock() {
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [tab, setTab] = useState('levels');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    productsAPI.list({ limit: 500 }).then(r => setProducts(r.data.products || []));
    locsAPI.list().then(r => setLocations(r.data.locations || []));
  }, []);

  const filtered = products.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.sku?.includes(search));
  const lowStock = products.filter(p => p.min_stock_level > 0 && parseInt(p.total_stock) <= p.min_stock_level);
  const outOfStock = products.filter(p => parseInt(p.total_stock) <= 0);

  return (
    <div style={{ ...C.page }}>
      <div style={C.hdr}><h1 style={C.h1}>Stock Levels</h1></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 16 }}>
        {[['Total products', products.length, 'blue'], ['Low stock', lowStock.length, 'amber'], ['Out of stock', outOfStock.length, 'red']].map(([l, v, c]) => (
          <div key={l} style={{ background: '#fff', border: '1px solid #E8ECF0', borderRadius: 10, padding: '14px 18px' }}>
            <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 4 }}>{l}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: c === 'red' ? '#A32D2D' : c === 'amber' ? '#854F0B' : '#1B3A6B' }}>{v}</div>
          </div>
        ))}
      </div>
      <Tabs tabs={[{ key: 'levels', label: 'All stock' }, { key: 'low', label: 'Low stock', count: lowStock.length }, { key: 'out', label: 'Out of stock', count: outOfStock.length }]} active={tab} onChange={setTab} />
      <div style={C.card}>
        <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0' }}>
          <input style={{ ...C.input, width: 260 }} placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <table style={C.tbl}>
          <thead><tr>{['Product', 'SKU', 'Stock', 'Min level', 'Cost value', 'Status'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
          <tbody>
            {(tab === 'low' ? lowStock : tab === 'out' ? outOfStock : filtered).map(p => {
              const stock = parseInt(p.total_stock) || 0;
              return (
                <tr key={p.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}><span style={{ fontWeight: 600 }}>{p.name}</span></td>
                  <td style={C.td}><span style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.sku || '—'}</span></td>
                  <td style={C.td}><span style={{ fontWeight: 700, fontSize: 14 }}>{stock} {p.unit_of_measure}</span></td>
                  <td style={C.td}>{p.min_stock_level}</td>
                  <td style={C.td}>{fmt(stock * parseFloat(p.cost_price || 0))}</td>
                  <td style={C.td}><Badge color={stock <= 0 ? 'red' : stock <= p.min_stock_level ? 'amber' : 'green'}>{stock <= 0 ? 'Out of stock' : stock <= p.min_stock_level ? 'Low stock' : 'In stock'}</Badge></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Adjustments() {
  const { user } = useAuth();
  const [adjustments, setAdjustments] = useState([]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ product_id: '', location_id: '', type: 'write_off', quantity: '', reason: '' });

  const load = () => {
    stockAPI.adjustments()
      .then(r => setAdjustments(r.data || [])) // Fallback to raw data array matching the updated GET route
      .catch(() => toast.error("Could not fetch adjustments"));
      
    productsAPI.list({ limit: 500 })
      .then(r => setProducts(r.data.products || r.data || []));
      
    locsAPI.list()
      .then(r => setLocations(r.data.locations || r.data || []));
  };
  
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.product_id || !form.location_id || !form.quantity) {
      toast.error('Please fill in all required fields');
      return;
    }
    setSaving(true);
    try {
      await stockAPI.createAdjustment({
        ...form,
        quantity: parseInt(form.quantity, 10)
      });
      toast.success('Adjustment submitted');
      setShowModal(false); 
      setForm({ product_id: '', location_id: '', type: 'write_off', quantity: '', reason: '' });
      load();
    } catch (err) { 
      toast.error(err.response?.data?.error || 'Failed to submit adjustment'); 
    } finally { 
      setSaving(false); 
    }
  };

  const approve = async (id) => {
    try {
      await stockAPI.approveAdjustment(id);
      toast.success('Approved'); 
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to approve');
    }
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const TYPES = ['write_off', 'loss', 'theft', 'damage', 'promo', 'correction', 'expiry', 'found'];

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <h1 style={C.h1}>Stock Adjustments</h1>
        <button style={C.btnP} onClick={() => setShowModal(true)}>+ New adjustment</button>
      </div>
      <div style={C.card}>
        <table style={C.tbl}>
          <thead>
            <tr>
              {['Product', 'Location', 'Type', 'Quantity', 'Value', 'Reason', 'Status', 'Date', user?.role !== 'cashier' ? 'Action' : null]
                .filter(Boolean)
                .map(h => <th key={h} style={C.th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {adjustments.map(a => (
              <tr key={a.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                <td style={C.td}><span style={{ fontWeight: 600 }}>{a.product?.name || a.product_name}</span></td>
                <td style={C.td}>{a.location?.name || a.location_name}</td>
                <td style={C.td}><Badge color={a.type === 'found' ? 'green' : 'amber'}>{a.type}</Badge></td>
                <td style={C.td}>
                  <span style={{ fontWeight: 700, color: a.quantity < 0 ? '#A32D2D' : '#2D6A4F' }}>
                    {a.quantity > 0 ? '+' : ''}{a.quantity}
                  </span>
                </td>
                <td style={C.td}>{fmt(a.total_value || 0)}</td>
                <td style={C.td}><span style={{ fontSize: 12, color: '#6B7280' }}>{a.reason || '—'}</span></td>
                <td style={C.td}><Badge color={statusBadge(a.status || 'pending')}>{a.status || 'pending'}</Badge></td>
                <td style={C.td}><span style={{ fontSize: 11, color: '#9CA3AF' }}>{new Date(a.createdAt || a.created_at).toLocaleDateString()}</span></td>
                {user?.role !== 'cashier' && (
                  <td style={C.td}>
                    {(a.status === 'pending' || !a.status) && (
                      <button style={{ ...C.btn, fontSize: 11, color: '#2D6A4F', borderColor: '#6EE7B7' }} onClick={() => approve(a.id)}>
                        Approve
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
            {!adjustments.length && (
              <tr>
                <td colSpan={9}>
                  <EmptyState message="No adjustments yet" action="+ New adjustment" onAction={() => setShowModal(true)} />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="New stock adjustment" onSave={save} saving={saving}>
        <Grid cols={2}>
          <Field label="Product *">
            <select style={C.select} value={form.product_id} onChange={f('product_id')}>
              <option value="">— Select —</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
          <Field label="Location *">
            <select style={C.select} value={form.location_id} onChange={f('location_id')}>
              <option value="">— Select —</option>
              {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="Type">
            <select style={C.select} value={form.type} onChange={f('type')}>
              {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Quantity (negative = remove)">
            <input style={C.input} type="number" value={form.quantity} onChange={f('quantity')} placeholder="e.g. -5 or 10" />
          </Field>
          <Field label="Reason" col="1 / -1">
            <input style={C.input} value={form.reason} onChange={f('reason')} placeholder="Provide a reason for monitoring" />
          </Field>
        </Grid>
        {user?.role === 'cashier' && (
          <div style={{ marginTop: 10, fontSize: 11, color: '#854F0B', background: '#FAEEDA', padding: '8px 12px', borderRadius: 6 }}>
            Adjustments you create will require manager approval.
          </div>
        )}
      </Modal>
    </div>
  );
}

export function Transfers() {
  const [transfers, setTransfers] = useState([]);
  const [products, setProducts] = useState([]);
  const [locations, setLocations] = useState([]);
  
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null); // tracking editing mode

  const initialFormState = { 
    from_location_id: '', 
    to_location_id: '', 
    notes: '', 
    items: [{ product_id: '', qty: 1 }] 
  };
  const [form, setForm] = useState(initialFormState);

  const load = () => {
    // Handled r.data fallback inline matching standard Express array formats
    stockAPI.transfers().then(r => setTransfers(r.data || [])).catch(() => toast.error("Could not fetch transfers"));
    productsAPI.list({ limit: 500 }).then(r => setProducts(r.data.products || r.data || []));
    locsAPI.list().then(r => setLocations(r.data.locations || r.data || []));
  };
  
  useEffect(() => { load(); }, []);

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { product_id: '', qty: 1 }] }));
  const removeItem = i => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const setItem = (i, k, v) => setForm(f => ({ ...f, items: f.items.map((item, idx) => idx === i ? { ...item, [k]: v } : item) }));

  // Handles BOTH Create and Update actions cleanly
  const save = async () => {
    if (!form.from_location_id || !form.to_location_id) {
      toast.error("Source and destination locations are required");
      return;
    }
    if (form.from_location_id === form.to_location_id) {
      toast.error("Source and destination cannot be the same");
      return;
    }
    
    setSaving(true);
    try {
      const sanitizedItems = form.items.map(it => ({ ...it, qty: parseInt(it.qty, 10) }));
      const payload = { ...form, items: sanitizedItems };

      if (editingId) {
        await stockAPI.updateTransfer(editingId, payload);
        toast.success('Transfer details updated');
      } else {
        await stockAPI.createTransfer(payload);
        toast.success('Transfer created');
      }

      setShowModal(false);
      setEditingId(null);
      setForm(initialFormState);
      load();
    } catch (err) { 
      toast.error(err.response?.data?.error || 'Failed to complete transfer setup'); 
    } finally { 
      setSaving(false); 
    }
  };

  const handleEdit = (t) => {
    setEditingId(t.id);
    // Maps item arrays returned from Prisma schema definitions to react component form parameters
    const mappedItems = t.items?.map(i => ({
      product_id: i.productId,
      qty: i.dispatchedQty || i.requestedQty
    })) || [{ product_id: '', qty: 1 }];

    setForm({
      from_location_id: t.fromLocationId || t.from_location_id,
      to_location_id: t.toLocationId || t.to_location_id,
      notes: t.notes || '',
      items: mappedItems
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this transfer? Inventory levels will revert.")) return;
    try {
      await stockAPI.deleteTransfer(id);
      toast.success('Transfer deleted successfully');
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to delete transfer');
    }
  };

  const receive = async (id) => {
    try {
      await stockAPI.receiveTransfer(id);
      toast.success('Transfer received'); 
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to mark as received');
    }
  };

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <h1 style={C.h1}>Stock Transfers</h1>
        <button style={C.btnP} onClick={() => { setEditingId(null); setForm(initialFormState); setShowModal(true); }}>
          + New transfer
        </button>
      </div>
      <div style={C.card}>
        <table style={C.tbl}>
          <thead>
            <tr>
              {['Transfer #', 'From', 'To', 'Status', 'Created', 'Actions'].map(h => <th key={h} style={C.th}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {transfers.map(t => (
              <tr key={t.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                <td style={C.td}><span style={{ fontFamily: 'monospace', fontWeight: 600, fontSize: 12 }}>{t.transferNumber || t.transfer_number}</span></td>
                <td style={C.td}>{t.fromLocation?.name || t.from_location}</td>
                <td style={C.td}>{t.toLocation?.name || t.to_location}</td>
                <td style={C.td}><Badge color={statusBadge(t.status)}>{t.status}</Badge></td>
                <td style={C.td}><span style={{ fontSize: 12, color: '#6B7280' }}>{new Date(t.createdAt || t.created_at).toLocaleDateString()}</span></td>
                <td style={{ ...C.td, display: 'flex', gap: '6px' }}>
                  {t.status === 'pending' && (
                    <button style={{ ...C.btn, fontSize: 11, borderColor: '#3B82F6', color: '#1D4ED8' }} onClick={() => receive(t.id)}>
                      Mark received
                    </button>
                  )}
                  <button style={{ ...C.btn, fontSize: 11, color: '#4B5563' }} onClick={() => handleEdit(t)}>
                    Edit
                  </button>
                  <button style={{ ...C.btn, fontSize: 11, color: '#DC2626', borderColor: '#FCA5A5' }} onClick={() => handleDelete(t.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!transfers.length && (
              <tr>
                <td colSpan={6}>
                  <EmptyState message="No transfers yet" action="+ New transfer" onAction={() => { setEditingId(null); setForm(initialFormState); setShowModal(true); }} />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => { setShowModal(false); setEditingId(null); }} title={editingId ? "Edit Stock Transfer" : "New stock transfer"} onSave={save} saving={saving} width={540}>
        <Grid cols={2}>
          <Field label="From location">
            <select style={C.select} value={form.from_location_id} onChange={e => setForm(f => ({ ...f, from_location_id: e.target.value }))}>
              <option value="">— Select —</option>
              {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
          <Field label="To location">
            <select style={C.select} value={form.to_location_id} onChange={e => setForm(f => ({ ...f, to_location_id: e.target.value }))}>
              <option value="">— Select —</option>
              {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
        </Grid>
        <div style={{ marginBottom: 10, fontWeight: 600, fontSize: 13 }}>Items</div>
        {form.items.map((item, i) => (
          <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
            <select style={{ ...C.select, flex: 1 }} value={item.product_id} onChange={e => setItem(i, 'product_id', e.target.value)}>
              <option value="">— Product —</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input style={{ ...C.input, width: 70 }} type="number" min={1} value={item.qty} onChange={e => setItem(i, 'qty', e.target.value)} placeholder="Qty" />
            <button style={{ ...C.btn, color: '#A32D2D', padding: '6px 9px' }} onClick={() => removeItem(i)}>✕</button>
          </div>
        ))}
        <button style={{ ...C.btn, marginBottom: 12 }} onClick={addItem}>+ Add item</button>
        <Field label="Notes">
          <input style={C.input} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Optional reference notes..." />
        </Field>
      </Modal>
    </div>
  );
}
export default Stock;
