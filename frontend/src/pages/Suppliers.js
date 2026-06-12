import React, { useState, useEffect } from 'react';
import { suppliers as suppAPI, products as productsAPI } from '../utils/api';
import { C, Modal, Field, Grid, Badge, statusBadge, fmtDate, fmtDateTime, fmt, Tabs, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

const BLANK = { name: '', contact_person: '', phone: '', whatsapp: '', email: '', country: 'Somaliland', city: '', address: '', payment_terms: 0, credit_limit: 0, rating: 0, notes: '' };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [products, setProducts] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('info');
  const [commForm, setCommForm] = useState({ type: 'call', subject: '', notes: '' });
  const [showCommModal, setShowCommModal] = useState(false);
  const [prodForm, setProdForm] = useState({ product_id: '', unit_price: '', min_order_qty: 1, is_preferred: false });
  const [showProdModal, setShowProdModal] = useState(false);

  const load = () => {
    suppAPI.list().then(r => setSuppliers(r.data.suppliers || []));
    productsAPI.list({ limit: 500 }).then(r => setProducts(r.data.products || []));
  };
  useEffect(() => { load(); }, []);

  const viewSupplier = async (sup) => {
    const res = await suppAPI.get(sup.id).catch(() => ({ data: sup }));
    setSelected(res.data); setTab('info');
  };

  const openEdit = (sup) => { setEditing(sup); setForm({ ...BLANK, ...sup }); setShowModal(true); };
  const openNew = () => { setEditing(null); setForm(BLANK); setShowModal(true); };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) await suppAPI.update(editing.id, form);
      else await suppAPI.create(form);
      toast.success(editing ? 'Updated' : 'Supplier created');
      setShowModal(false); load();
      if (selected?.id === editing?.id) viewSupplier({ id: editing.id });
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  const addComm = async () => {
    await suppAPI.addComm(selected.id, commForm);
    toast.success('Communication logged'); setShowCommModal(false);
    viewSupplier(selected);
  };

  const addProd = async () => {
    await suppAPI.addProduct(selected.id, prodForm);
    toast.success('Product linked'); setShowProdModal(false);
    viewSupplier(selected);
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <h1 style={C.h1}>Suppliers</h1>
          <button style={C.btnP} onClick={openNew}>+ Add supplier</button>
        </div>
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['Name', 'Contact', 'Country', 'Balance', 'Rating', 'Status', 'Action'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {suppliers.map(s => (
                <tr key={s.id} style={{ borderBottom: '1px solid #F0F2F5', cursor: 'pointer' }} onClick={() => viewSupplier(s)}>
                  <td style={C.td}><div style={{ fontWeight: 700, color: '#1B3A6B' }}>{s.name}</div><div style={{ fontSize: 11, color: '#9CA3AF' }}>{s.total_orders} orders</div></td>
                  <td style={C.td}><div style={{ fontSize: 12 }}>{s.contact_person || '—'}</div><div style={{ fontSize: 11, color: '#6B7280' }}>{s.phone}</div></td>
                  <td style={C.td}>{s.city ? `${s.city}, ` : ''}{s.country}</td>
                  <td style={C.td}><span style={{ fontWeight: 700, color: s.outstanding_balance > 0 ? '#854F0B' : '#2D6A4F' }}>{fmt(s.outstanding_balance)}</span></td>
                  <td style={C.td}>{s.rating > 0 ? '⭐'.repeat(s.rating) : '—'}</td>
                  <td style={C.td}><Badge color={s.is_blacklisted ? 'red' : 'green'}>{s.is_blacklisted ? 'Blacklisted' : 'Active'}</Badge></td>
                  <td style={C.td} onClick={e => e.stopPropagation()}><button style={C.btn} onClick={() => openEdit(s)}>Edit</button></td>
                </tr>
              ))}
              {!suppliers.length && <tr><td colSpan={7}><EmptyState message="No suppliers yet" action="+ Add supplier" onAction={openNew} /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div style={{ width: 380, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{selected.name}</div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>{selected.city}, {selected.country}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button style={C.btn} onClick={() => openEdit(selected)}>Edit</button>
              <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
            </div>
          </div>
          <div style={{ padding: '6px 12px', borderBottom: '1px solid #E8ECF0' }}>
            <Tabs tabs={[{ key: 'info', label: 'Info' }, { key: 'products', label: 'Products', count: (selected.products || []).length }, { key: 'comms', label: 'Comms', count: (selected.communications || []).length }, { key: 'orders', label: 'Orders', count: (selected.recent_orders || []).length }]} active={tab} onChange={setTab} />
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '8px 16px 16px' }}>
            {tab === 'info' && (
              <div style={{ fontSize: 12 }}>
                {[['Phone', selected.phone], ['WhatsApp', selected.whatsapp], ['Email', selected.email], ['Contact person', selected.contact_person], ['Address', selected.address], ['Payment terms', selected.payment_terms ? `${selected.payment_terms} days` : 'COD'], ['Credit limit', fmt(selected.credit_limit)], ['Outstanding', fmt(selected.outstanding_balance)], ['Currency', selected.currency], ['Notes', selected.notes]].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} style={{ padding: '7px 0', borderBottom: '1px solid #F5F5F5', display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#6B7280' }}>{k}</span><span style={{ fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
                {selected.is_blacklisted && (
                  <div style={{ background: '#FCEBEB', borderRadius: 8, padding: '10px 12px', marginTop: 10 }}>
                    <div style={{ fontWeight: 700, color: '#A32D2D', marginBottom: 4 }}>Blacklisted</div>
                    <div style={{ fontSize: 12, color: '#A32D2D' }}>{selected.blacklist_reason}</div>
                  </div>
                )}
              </div>
            )}
            {tab === 'products' && (
              <>
                <button style={{ ...C.btnP, marginBottom: 10 }} onClick={() => setShowProdModal(true)}>+ Link product</button>
                {(selected.products || []).map(p => (
                  <div key={p.id} style={{ padding: '8px 0', borderBottom: '1px solid #F0F2F5', fontSize: 12 }}>
                    <div style={{ fontWeight: 600 }}>{p.product_name}</div>
                    <div style={{ color: '#6B7280' }}>Price: {fmt(p.unit_price)} · MOQ: {p.min_order_qty}</div>
                    {p.is_preferred && <Badge color="blue">Preferred</Badge>}
                  </div>
                ))}
                {!(selected.products || []).length && <EmptyState message="No products linked" />}
              </>
            )}
            {tab === 'comms' && (
              <>
                <button style={{ ...C.btnP, marginBottom: 10 }} onClick={() => setShowCommModal(true)}>+ Log communication</button>
                {(selected.communications || []).map(c => (
                  <div key={c.id} style={{ padding: '8px 0', borderBottom: '1px solid #F0F2F5', fontSize: 12 }}>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 3 }}><Badge color="blue">{c.type}</Badge><span style={{ fontWeight: 600 }}>{c.subject}</span></div>
                    {c.notes && <div style={{ color: '#6B7280' }}>{c.notes}</div>}
                    <div style={{ color: '#9CA3AF', fontSize: 11, marginTop: 2 }}>{fmtDateTime(c.created_at)} · {c.created_by_name}</div>
                  </div>
                ))}
                {!(selected.communications || []).length && <EmptyState message="No communications logged" />}
              </>
            )}
            {tab === 'orders' && (
              (selected.recent_orders || []).map(po => (
                <div key={po.id} style={{ padding: '8px 0', borderBottom: '1px solid #F0F2F5', fontSize: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#1B3A6B' }}>{po.po_number}</span><Badge color={statusBadge(po.status)}>{po.status}</Badge></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6B7280', marginTop: 3 }}><span>{fmtDate(po.created_at)}</span><span style={{ fontWeight: 700, color: '#111827' }}>{fmt(po.total_amount)}</span></div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit supplier' : 'New supplier'} onSave={save} saving={saving} width={580}>
        <Grid cols={2}>
          <Field label="Supplier name *" col="1 / -1"><input style={C.input} value={form.name} onChange={f('name')} /></Field>
          <Field label="Contact person"><input style={C.input} value={form.contact_person} onChange={f('contact_person')} /></Field>
          <Field label="Phone"><input style={C.input} value={form.phone} onChange={f('phone')} /></Field>
          <Field label="WhatsApp"><input style={C.input} value={form.whatsapp} onChange={f('whatsapp')} /></Field>
          <Field label="Email"><input style={C.input} type="email" value={form.email} onChange={f('email')} /></Field>
          <Field label="Country"><input style={C.input} value={form.country} onChange={f('country')} /></Field>
          <Field label="City"><input style={C.input} value={form.city} onChange={f('city')} /></Field>
          <Field label="Payment terms (days)"><input style={C.input} type="number" value={form.payment_terms} onChange={f('payment_terms')} /></Field>
          <Field label="Credit limit ($)"><input style={C.input} type="number" value={form.credit_limit} onChange={f('credit_limit')} /></Field>
          <Field label="Rating (0–5)"><input style={C.input} type="number" min={0} max={5} value={form.rating} onChange={f('rating')} /></Field>
          {editing && <><Field label="Blacklisted?"><select style={C.select} value={form.is_blacklisted} onChange={e => setForm(p => ({ ...p, is_blacklisted: e.target.value === 'true' }))}><option value="false">No</option><option value="true">Yes</option></select></Field><Field label="Blacklist reason"><input style={C.input} value={form.blacklist_reason || ''} onChange={f('blacklist_reason')} /></Field></>}
          <Field label="Notes" col="1 / -1"><textarea style={{ ...C.input, minHeight: 55 }} value={form.notes} onChange={f('notes')} /></Field>
        </Grid>
      </Modal>

      <Modal open={showCommModal} onClose={() => setShowCommModal(false)} title="Log communication" onSave={addComm} saveLabel="Log">
        <Grid cols={2}>
          <Field label="Type"><select style={C.select} value={commForm.type} onChange={e => setCommForm(p => ({ ...p, type: e.target.value }))}>{['call','email','whatsapp','meeting','other'].map(t => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Subject"><input style={C.input} value={commForm.subject} onChange={e => setCommForm(p => ({ ...p, subject: e.target.value }))} /></Field>
          <Field label="Notes" col="1 / -1"><textarea style={{ ...C.input, minHeight: 70 }} value={commForm.notes} onChange={e => setCommForm(p => ({ ...p, notes: e.target.value }))} /></Field>
        </Grid>
      </Modal>

      <Modal open={showProdModal} onClose={() => setShowProdModal(false)} title="Link product" onSave={addProd} saveLabel="Link">
        <Grid cols={2}>
          <Field label="Product" col="1 / -1"><select style={C.select} value={prodForm.product_id} onChange={e => setProdForm(p => ({ ...p, product_id: e.target.value }))}><option value="">— Select —</option>{products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Unit price ($)"><input style={C.input} type="number" value={prodForm.unit_price} onChange={e => setProdForm(p => ({ ...p, unit_price: e.target.value }))} /></Field>
          <Field label="Min order qty"><input style={C.input} type="number" value={prodForm.min_order_qty} onChange={e => setProdForm(p => ({ ...p, min_order_qty: e.target.value }))} /></Field>
          <Field label="Preferred supplier?"><select style={C.select} value={prodForm.is_preferred} onChange={e => setProdForm(p => ({ ...p, is_preferred: e.target.value === 'true' }))}><option value="false">No</option><option value="true">Yes</option></select></Field>
        </Grid>
      </Modal>
    </div>
  );
}
