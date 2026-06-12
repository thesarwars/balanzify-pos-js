import React, { useState, useEffect } from 'react';
import { customers as custAPI, sales as salesAPI } from '../utils/api';
import { C, Modal, Field, Grid, fmt, fmtDateTime, Badge, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

const BLANK = { name: '', phone: '', whatsapp: '', email: '', address: '', credit_limit: 0, notes: '' };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const load = () => custAPI.list().then(r => setCustomers(r.data.customers || []));
  useEffect(() => { load(); }, []);

  const viewCustomer = async (c) => {
    setSelected(c);
    salesAPI.list({ customer_id: c.id, limit: 30 }).then(r => setHistory(r.data.sales || []));
  };

  const openEdit = (c) => { setEditing(c); setForm({ ...BLANK, ...c }); setShowModal(true); };
  const openNew = () => { setEditing(null); setForm(BLANK); setShowModal(true); };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) await custAPI.update(editing.id, form);
      else await custAPI.create(form);
      toast.success(editing ? 'Updated' : 'Customer created'); setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  const filtered = customers.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search));
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <h1 style={C.h1}>Customers</h1>
          <button style={C.btnP} onClick={openNew}>+ Add customer</button>
        </div>
        <div style={C.card}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0' }}>
            <input style={{ ...C.input, width: 260 }} placeholder="Search name or phone..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <table style={C.tbl}>
            <thead><tr>{['Name', 'Phone', 'Total purchases', 'Outstanding', 'Action'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {filtered.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid #F0F2F5', cursor: 'pointer' }} onClick={() => viewCustomer(c)}>
                  <td style={C.td}><span style={{ fontWeight: 700, color: '#1B3A6B' }}>{c.name}</span></td>
                  <td style={C.td}><span style={{ fontSize: 12 }}>{c.phone || '—'}</span></td>
                  <td style={C.td}><span style={{ fontWeight: 700 }}>{fmt(c.total_purchases)}</span></td>
                  <td style={C.td}><span style={{ fontWeight: 700, color: c.outstanding_balance > 0 ? '#A32D2D' : '#2D6A4F' }}>{fmt(c.outstanding_balance)}</span></td>
                  <td style={C.td} onClick={e => e.stopPropagation()}><button style={C.btn} onClick={() => openEdit(c)}>Edit</button></td>
                </tr>
              ))}
              {!filtered.length && <tr><td colSpan={5}><EmptyState message="No customers yet" action="+ Add customer" onAction={openNew} /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selected && (
        <div style={{ width: 340, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{selected.name}</div>
              <div style={{ fontSize: 11, color: '#6B7280' }}>{selected.phone}</div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button style={C.btn} onClick={() => openEdit(selected)}>Edit</button>
              <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, fontSize: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
              {[['Total purchases', fmt(selected.total_purchases)], ['Outstanding', fmt(selected.outstanding_balance)], ['Credit limit', fmt(selected.credit_limit)]].map(([k, v]) => (
                <div key={k} style={{ background: '#F4F6F9', borderRadius: 6, padding: '8px 10px' }}>
                  <div style={{ fontSize: 10, color: '#6B7280', textTransform: 'uppercase' }}>{k}</div>
                  <div style={{ fontWeight: 700 }}>{v}</div>
                </div>
              ))}
            </div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Purchase history</div>
            {history.map(s => (
              <div key={s.id} style={{ padding: '7px 0', borderBottom: '1px solid #F0F2F5' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#1B3A6B', fontWeight: 600 }}>{s.sale_number}</span>
                  <span style={{ fontWeight: 700 }}>{fmt(s.total_amount)}</span>
                </div>
                <div style={{ color: '#6B7280', fontSize: 11, marginTop: 2 }}>{fmtDateTime(s.created_at)} · {s.payment_method}</div>
              </div>
            ))}
            {!history.length && <div style={{ color: '#9CA3AF', textAlign: 'center', padding: 20 }}>No purchases yet</div>}
          </div>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit customer' : 'New customer'} onSave={save} saving={saving} width={480}>
        <Grid cols={2}>
          <Field label="Name *" col="1 / -1"><input style={C.input} value={form.name} onChange={f('name')} /></Field>
          <Field label="Phone"><input style={C.input} value={form.phone} onChange={f('phone')} /></Field>
          <Field label="WhatsApp"><input style={C.input} value={form.whatsapp} onChange={f('whatsapp')} /></Field>
          <Field label="Email"><input style={C.input} type="email" value={form.email} onChange={f('email')} /></Field>
          <Field label="Credit limit ($)"><input style={C.input} type="number" value={form.credit_limit} onChange={f('credit_limit')} /></Field>
          <Field label="Address" col="1 / -1"><input style={C.input} value={form.address} onChange={f('address')} /></Field>
          <Field label="Notes" col="1 / -1"><textarea style={{ ...C.input, minHeight: 55 }} value={form.notes} onChange={f('notes')} /></Field>
        </Grid>
      </Modal>
    </div>
  );
}
