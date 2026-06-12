import React, { useState, useEffect } from 'react';
import { pettyCash as pettyCashAPI, locations as locsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, fmt, fmtDateTime, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

export default function PettyCash() {
  const { user } = useAuth();
  const [entries, setEntries] = useState([]);
  const [totals, setTotals] = useState({ total_in: 0, total_out: 0, net: 0 });
  const [locations, setLocations] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ type: 'out', amount: '', reason: '', reference: '', location_id: '' });
  const [saving, setSaving] = useState(false);
  const [from, setFrom] = useState(new Date().toISOString().split('T')[0]);
  const [to, setTo] = useState(new Date().toISOString().split('T')[0]);

  const load = async () => {
    const [res, locs] = await Promise.all([
      pettyCashAPI.list({ from, to }).catch(() => ({ data: { entries: [], total_in: 0, total_out: 0, net: 0 } })),
      locsAPI.list().catch(() => ({ data: { locations: [] } })),
    ]);
    setEntries(res.data.entries || []);
    setTotals({ total_in: res.data.total_in || 0, total_out: res.data.total_out || 0, net: res.data.net || 0 });
    setLocations(locs.data.locations || []);
    if (locs.data.locations?.length) setForm(f => ({ ...f, location_id: locs.data.locations[0].id }));
  };
  useEffect(() => { load(); }, [from, to]);

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const save = async () => {
    if (!form.amount || !form.reason) { toast.error('Amount and reason required'); return; }
    setSaving(true);
    try {
      await pettyCashAPI.create({ ...form, amount: parseFloat(form.amount) });
      toast.success(`Petty cash ${form.type === 'in' ? 'receipt' : 'payment'} recorded`);
      setShowModal(false); setForm(f => ({ ...f, amount: '', reason: '', reference: '' })); load();
    } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
      <div style={C.hdr}>
        <h1 style={C.h1}>Petty Cash</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input style={{ ...C.input, width: 130 }} type="date" value={from} onChange={e => setFrom(e.target.value)} />
          <span style={{ color: '#9CA3AF', fontSize: 12 }}>to</span>
          <input style={{ ...C.input, width: 130 }} type="date" value={to} onChange={e => setTo(e.target.value)} />
          <button style={C.btnP} onClick={() => setShowModal(true)}>+ Record</button>
        </div>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
        <div style={{ ...C.card, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', letterSpacing: .3 }}>Total in</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#2D6A4F', marginTop: 4 }}>{fmt(totals.total_in)}</div>
        </div>
        <div style={{ ...C.card, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', letterSpacing: .3 }}>Total out</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#A32D2D', marginTop: 4 }}>{fmt(totals.total_out)}</div>
        </div>
        <div style={{ ...C.card, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', letterSpacing: .3 }}>Net</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: parseFloat(totals.net) >= 0 ? '#2D6A4F' : '#A32D2D', marginTop: 4 }}>{fmt(totals.net)}</div>
        </div>
      </div>

      {!entries.length && <EmptyState message="No petty cash entries for this period." action="+ Record" onAction={() => setShowModal(true)} />}

      {entries.length > 0 && (
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['Date/Time','Type','Amount','Reason','Reference','Location','Recorded by'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {entries.map(e => (
                <tr key={e.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={{ ...C.td, fontSize: 11, color: '#6B7280' }}>{fmtDateTime(e.created_at)}</td>
                  <td style={C.td}><Badge color={e.type === 'in' ? 'green' : 'red'}>{e.type === 'in' ? 'Receipt' : 'Payment'}</Badge></td>
                  <td style={C.td}><span style={{ fontWeight: 700, color: e.type === 'in' ? '#2D6A4F' : '#A32D2D' }}>{e.type === 'out' ? '−' : '+'}{fmt(e.amount)}</span></td>
                  <td style={C.td}>{e.reason}</td>
                  <td style={{ ...C.td, fontFamily: 'monospace', fontSize: 11, color: '#6B7280' }}>{e.reference || '—'}</td>
                  <td style={C.td}>{e.location_name || '—'}</td>
                  <td style={C.td}>{e.created_by_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Record petty cash" onSave={save} saving={saving} saveLabel="Record">
        <Grid cols={2}>
          <Field label="Type">
            <select style={C.select} value={form.type} onChange={f('type')}>
              <option value="out">Payment (out)</option>
              <option value="in">Receipt (in)</option>
            </select>
          </Field>
          <Field label="Amount ($)"><input style={C.input} type="number" step="0.01" value={form.amount} onChange={f('amount')} placeholder="0.00" autoFocus /></Field>
          <Field label="Reason *" col="1 / -1"><input style={C.input} value={form.reason} onChange={f('reason')} placeholder="e.g. Office supplies, delivery fee..." /></Field>
          <Field label="Reference / receipt #"><input style={C.input} value={form.reference} onChange={f('reference')} placeholder="Optional" /></Field>
          <Field label="Location">
            <select style={C.select} value={form.location_id} onChange={f('location_id')}>
              {locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </Field>
        </Grid>
      </Modal>
    </div>
  );
}
