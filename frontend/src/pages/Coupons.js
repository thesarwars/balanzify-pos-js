import React, { useState, useEffect } from 'react';
import { coupons as couponsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, fmtDate, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

const BLANK = { code: '', description: '', type: 'pct', value: '', min_purchase: '', max_uses: '', per_customer_limit: 1, valid_from: '', valid_until: '', is_active: true };

export default function Coupons() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const [testCode, setTestCode] = useState('');
  const [testResult, setTestResult] = useState(null);

  const load = () => couponsAPI.list().then(r => setList(r.data.coupons || []));
  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setForm(BLANK); setShowModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ code: c.code, description: c.description || '', type: c.type, value: c.value, min_purchase: c.min_purchase || '', max_uses: c.max_uses || '', per_customer_limit: c.per_customer_limit, valid_from: c.valid_from || '', valid_until: c.valid_until || '', is_active: c.is_active }); setShowModal(true); };
  const f = k => e => setForm(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const save = async () => {
    if (!form.code) { toast.error('Coupon code required'); return; }
    if (!form.value) { toast.error('Discount value required'); return; }
    setSaving(true);
    try {
      const payload = { ...form, value: parseFloat(form.value), min_purchase: parseFloat(form.min_purchase) || 0, max_uses: form.max_uses ? parseInt(form.max_uses) : null, per_customer_limit: parseInt(form.per_customer_limit) || 1, valid_from: form.valid_from || null, valid_until: form.valid_until || null };
      if (editing) await couponsAPI.update(editing.id, payload);
      else await couponsAPI.create(payload);
      toast.success(editing ? 'Coupon updated' : 'Coupon created');
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
    finally { setSaving(false); }
  };

  const testCoupon = async () => {
    if (!testCode.trim()) return;
    try {
      const res = await couponsAPI.validate({ code: testCode, subtotal: 100 });
      setTestResult({ success: true, ...res.data });
    } catch (err) {
      setTestResult({ success: false, message: err.response?.data?.title || 'Invalid coupon' });
    }
  };

  const typeLabel = { pct: '%', flat: '$', free_item: 'Free item' };
  const today = new Date().toISOString().split('T')[0];

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
      <div style={C.hdr}>
        <div>
          <h1 style={C.h1}>Coupons & Promo codes</h1>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{list.filter(c => c.is_active).length} active coupons</div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input style={{ ...C.input, width: 160 }} placeholder="Test a code..." value={testCode} onChange={e => { setTestCode(e.target.value); setTestResult(null); }} onKeyDown={e => e.key === 'Enter' && testCoupon()} />
          <button style={C.btn} onClick={testCoupon}>Test</button>
          {['owner','manager'].includes(user?.role) && <button style={C.btnP} onClick={openNew}>+ New coupon</button>}
        </div>
      </div>

      {testResult && (
        <div style={{ marginBottom: 14, padding: '10px 16px', borderRadius: 8, background: testResult.success ? '#EAF3DE' : '#FCEBEB', color: testResult.success ? '#2D6A4F' : '#A32D2D', fontSize: 13 }}>
          {testResult.success ? `✓ Valid — ${testResult.coupon.type === 'pct' ? `${testResult.coupon.value}% off` : `$${testResult.coupon.value} off`} · Discount on $100 order: $${testResult.discount}` : `✗ ${testResult.message}`}
        </div>
      )}

      {!list.length && <EmptyState message="No coupons yet. Create your first promo code." action="+ New coupon" onAction={openNew} />}

      {list.length > 0 && (
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['Code','Type','Value','Min purchase','Usage','Valid until','Status','Actions'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {list.map(c => {
                const expired = c.valid_until && c.valid_until < today;
                const exhausted = c.max_uses && c.uses_count >= c.max_uses;
                return (
                  <tr key={c.id} style={{ borderBottom: '1px solid #F0F2F5', opacity: c.is_active && !expired && !exhausted ? 1 : 0.6 }}>
                    <td style={C.td}><span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#185FA5', fontSize: 13 }}>{c.code}</span></td>
                    <td style={C.td}><Badge color="blue">{c.type}</Badge></td>
                    <td style={C.td}><span style={{ fontWeight: 600 }}>{c.type === 'pct' ? `${c.value}%` : `$${c.value}`}</span></td>
                    <td style={C.td}>{parseFloat(c.min_purchase) > 0 ? `$${c.min_purchase}` : '—'}</td>
                    <td style={C.td}>
                      <span style={{ color: exhausted ? '#A32D2D' : '#6B7280', fontSize: 12 }}>
                        {c.uses_count}{c.max_uses ? `/${c.max_uses}` : ''} used
                      </span>
                    </td>
                    <td style={C.td}><span style={{ fontSize: 11, color: expired ? '#A32D2D' : '#6B7280' }}>{c.valid_until ? fmtDate(c.valid_until) : 'No expiry'}</span></td>
                    <td style={C.td}>
                      {expired ? <Badge color="red">Expired</Badge> : exhausted ? <Badge color="amber">Exhausted</Badge> : c.is_active ? <Badge color="green">Active</Badge> : <Badge color="gray">Disabled</Badge>}
                    </td>
                    <td style={C.td}><button style={C.btn} onClick={() => openEdit(c)}>Edit</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit coupon' : 'New coupon'} onSave={save} saving={saving} width={520}>
        <Grid cols={2}>
          <Field label="Coupon code *"><input style={{ ...C.input, fontFamily: 'monospace', fontWeight: 700, textTransform: 'uppercase' }} value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value.toUpperCase() }))} placeholder="SAVE20" disabled={!!editing} /></Field>
          <Field label="Type"><select style={C.select} value={form.type} onChange={f('type')}><option value="pct">Percentage (%)</option><option value="flat">Fixed amount ($)</option></select></Field>
          <Field label={form.type === 'pct' ? 'Discount (%)' : 'Discount ($)'}><input style={C.input} type="number" value={form.value} onChange={f('value')} placeholder={form.type === 'pct' ? '20' : '5.00'} /></Field>
          <Field label="Min purchase ($)"><input style={C.input} type="number" value={form.min_purchase} onChange={f('min_purchase')} placeholder="0" /></Field>
          <Field label="Max uses (blank = unlimited)"><input style={C.input} type="number" value={form.max_uses} onChange={f('max_uses')} /></Field>
          <Field label="Per customer limit"><input style={C.input} type="number" value={form.per_customer_limit} onChange={f('per_customer_limit')} /></Field>
          <Field label="Valid from"><input style={C.input} type="date" value={form.valid_from} onChange={f('valid_from')} /></Field>
          <Field label="Valid until"><input style={C.input} type="date" value={form.valid_until} onChange={f('valid_until')} /></Field>
          <Field label="Description" col="1 / -1"><input style={C.input} value={form.description} onChange={f('description')} placeholder="e.g. Summer sale 20% off" /></Field>
        </Grid>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, cursor: 'pointer', marginTop: 8 }}>
          <input type="checkbox" checked={form.is_active} onChange={f('is_active')} /> Active
        </label>
      </Modal>
    </div>
  );
}
