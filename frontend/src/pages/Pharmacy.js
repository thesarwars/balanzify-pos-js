/**
 * Pharmacy — Balanzify Pharmacy module.
 *
 * The pharmacist's morning screen. Signature element: the Expiry Horizon —
 * a single bar dividing stock value into Expired / 30d / 90d / Safe, the
 * shelf-life of the whole pharmacy read at a glance. Everything else is
 * quiet: big mono numerals, disciplined tables, one clear action per row.
 */
import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { pharmacy } from '../utils/api';
import { T, C, fmt, Badge, Modal, Field, Spinner, EmptyState, SearchBar, Tabs } from '../components/UI';

const HORIZON_COLORS = {
  EXPIRED: T.red, URGENT: T.amber, SOON: '#EAB308', OK: T.green,
};

// ── Signature: Expiry Horizon bar ─────────────────────────────────
const ExpiryHorizon = ({ expired = 0, urgent = 0, soon = 0, safe = 0 }) => {
  const total = expired + urgent + soon + safe || 1;
  const seg = (v, color, label) => v > 0 && (
    <div key={label} title={`${label}: ${fmt(v)}`} style={{
      width: `${(v / total) * 100}%`, background: color, height: '100%',
      transition: 'width .6s cubic-bezier(.4,0,.2,1)', minWidth: v > 0 ? 4 : 0,
    }} />
  );
  return (
    <div>
      <div style={{ display: 'flex', height: 14, borderRadius: T.rFull, overflow: 'hidden', background: T.border }}>
        {seg(expired, HORIZON_COLORS.EXPIRED, 'Expired')}
        {seg(urgent, HORIZON_COLORS.URGENT, 'Expires ≤30d')}
        {seg(soon, HORIZON_COLORS.SOON, 'Expires ≤90d')}
        {seg(safe, HORIZON_COLORS.OK, 'Safe')}
      </div>
      <div style={{ display: 'flex', gap: 18, marginTop: 10, flexWrap: 'wrap' }}>
        {[['Expired', expired, HORIZON_COLORS.EXPIRED], ['≤ 30 days', urgent, HORIZON_COLORS.URGENT],
          ['≤ 90 days', soon, HORIZON_COLORS.SOON], ['Safe', safe, HORIZON_COLORS.OK]].map(([l, v, c]) => (
          <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: T.textSub }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: c, display: 'inline-block' }} />
            {l} <span style={{ fontFamily: T.mono, color: T.text, fontWeight: 600 }}>{fmt(v)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const StatBig = ({ label, value, sub, tone }) => (
  <div style={{ ...C.card, padding: '18px 20px', marginBottom: 0, borderTop: `3px solid ${tone || T.navyLight}` }}>
    <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.6, color: T.textSub }}>{label}</div>
    <div style={{ fontFamily: T.mono, fontSize: 28, fontWeight: 500, color: tone || T.text, margin: '6px 0 2px' }}>{value}</div>
    {sub && <div style={{ fontSize: 12, color: T.textMuted }}>{sub}</div>}
  </div>
);

export default function Pharmacy() {
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState(null);
  const [expiry, setExpiry] = useState(null);
  const [drugs, setDrugs] = useState([]);
  const [movers, setMovers] = useState(null);
  const [q, setQ] = useState('');
  const [editDrug, setEditDrug] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([pharmacy.dashboard(), pharmacy.expiry({ days: 90 })])
      .then(([d, e]) => { setDash(d.data); setExpiry(e.data); })
      .catch(() => toast.error('Could not load pharmacy data'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (tab === 'drugs') {
      pharmacy.drugs({ q }).then(r => setDrugs(r.data.drugs || [])).catch(() => {});
    }
    if (tab === 'movers' && !movers) {
      pharmacy.fastMovers({ days: 30 }).then(r => setMovers(r.data)).catch(() => {});
    }
  }, [tab, q, movers]);

  const pullExpired = (batch) => {
    if (!window.confirm(`Pull ${batch.quantity_remaining} units of ${batch.product} from the shelf and write off?`)) return;
    pharmacy.pullExpired({ batch_id: batch.batch_id })
      .then(r => { toast.success(r.data.message); load(); })
      .catch(e => toast.error(e.response?.data?.detail || 'Write-off failed'));
  };

  const saveDrug = () => {
    setSaving(true);
    const { id, name, total_stock, stockLevels, ...fields } = editDrug;
    pharmacy.updateDrug(id, fields)
      .then(() => { toast.success(`${name} updated`); setEditDrug(null); pharmacy.drugs({ q }).then(r => setDrugs(r.data.drugs || [])); })
      .catch(e => toast.error(e.response?.data?.detail || 'Save failed'))
      .finally(() => setSaving(false));
  };

  if (loading) return <div style={{ ...C.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  const ex = dash?.expiry_exposure || {};
  const horizonValues = {
    expired: ex.expired_value_at_cost || 0,
    urgent: (expiry?.urgent_30d || []).reduce((s, b) => s + b.value_at_cost, 0),
    soon: (expiry?.soon_90d || []).reduce((s, b) => s + b.value_at_cost, 0),
  };
  // Safe segment: visual proportion only when everything is healthy
  horizonValues.safe = Math.max((horizonValues.expired + horizonValues.urgent + horizonValues.soon) * 0.6, 100);

  const BatchTable = ({ rows, action }) => rows?.length ? (
    <div style={C.card}>
      <table style={C.tbl}>
        <thead><tr>
          {['Medicine', 'Batch', 'Qty', 'Expiry', 'Value at cost', 'Suggested action', ''].map(h => <th key={h} style={C.th}>{h}</th>)}
        </tr></thead>
        <tbody>{rows.map(b => (
          <tr key={b.batch_id} style={{ borderBottom: `1px solid ${T.border}` }}>
            <td style={C.td}>
              <div style={{ fontWeight: 600 }}>{b.product}</div>
              <div style={{ fontSize: 11, color: T.textSub }}>{[b.generic, b.strength].filter(Boolean).join(' · ')}</div>
            </td>
            <td style={{ ...C.td, fontFamily: T.mono, fontSize: 12 }}>{b.batch_number || '—'}</td>
            <td style={{ ...C.td, fontFamily: T.mono }}>{b.quantity_remaining}</td>
            <td style={C.td}>
              <Badge color={b.status === 'EXPIRED' ? 'red' : b.status === 'URGENT' ? 'amber' : 'gray'}>
                {b.status === 'EXPIRED' ? `${Math.abs(b.days_left)}d ago` : `${b.days_left}d left`}
              </Badge>
            </td>
            <td style={{ ...C.td, fontFamily: T.mono }}>{fmt(b.value_at_cost)}</td>
            <td style={{ ...C.td, fontSize: 12, color: T.textSub }}>{b.suggestion}</td>
            <td style={C.td}>
              {b.status === 'EXPIRED' && (
                <button onClick={() => pullExpired(b)} style={{
                  padding: '6px 12px', borderRadius: T.r, border: 'none', cursor: 'pointer',
                  background: T.redLight, color: T.redText, fontSize: 12, fontWeight: 600, fontFamily: T.font,
                }}>Pull from shelf</button>
              )}
            </td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  ) : <EmptyState title="Nothing here" sub={action} />;

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <div>
          <h1 style={C.h1}>Pharmacy</h1>
          <div style={{ fontSize: 13, color: T.textSub, marginTop: 2 }}>Shelf-life, dispensing and reorder — at a glance</div>
        </div>
        <Tabs tabs={[
          { key: 'overview', label: 'Overview' }, { key: 'expiry', label: 'Expiry' },
          { key: 'drugs', label: 'Drug catalog' }, { key: 'movers', label: 'Fast movers' },
        ]} active={tab} onChange={setTab} />
      </div>

      {tab === 'overview' && (
        <>
          {/* Signature: the Expiry Horizon */}
          <div style={{ ...C.card, padding: '20px 22px' }}>
            <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.6, color: T.textSub, marginBottom: 14 }}>
              Expiry horizon — stock value by shelf life
            </div>
            <ExpiryHorizon {...horizonValues} />
            {ex.action_needed && (
              <div style={{
                marginTop: 16, padding: '10px 14px', borderRadius: T.r,
                background: T.redLight, color: T.redText, fontSize: 13, fontWeight: 600,
              }}>
                {ex.expired_batches} expired batch{ex.expired_batches === 1 ? '' : 'es'} still on the shelf — {fmt(ex.expired_value_at_cost)} at cost. Pull them today.
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 16 }}>
            <StatBig label="Value at risk" value={fmt(expiry?.total_value_at_risk || 0)} sub="within 90 days" tone={T.amber} />
            <StatBig label="Expired batches" value={ex.expired_batches ?? 0} sub="pull today" tone={ex.expired_batches ? T.red : T.green} />
            <StatBig label="Expiring ≤ 30 days" value={ex.expiring_30_days ?? 0} sub="discount to move" />
            <StatBig label="Sales today" value={fmt(dash?.today?.revenue || 0)} sub={`${dash?.today?.sales || 0} transactions`} tone={T.green} />
          </div>

          {dash?.expired_items?.length > 0 && (
            <>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.6, color: T.textSub, margin: '4px 0 10px' }}>
                Expired — pull from shelf
              </div>
              <BatchTable rows={(expiry?.expired || []).slice(0, 8)} />
            </>
          )}
        </>
      )}

      {tab === 'expiry' && (
        <>
          <BatchTable rows={[...(expiry?.expired || []), ...(expiry?.urgent_30d || []), ...(expiry?.soon_90d || [])]}
            action="No stock expiring within 90 days — shelf is healthy." />
        </>
      )}

      {tab === 'drugs' && (
        <>
          <div style={{ marginBottom: 14, maxWidth: 420 }}>
            <SearchBar value={q} onChange={e => setQ(e.target.value)} placeholder="Search by brand, generic name or barcode…" />
          </div>
          {drugs.length ? (
            <div style={C.card}>
              <table style={C.tbl}>
                <thead><tr>{['Medicine', 'Generic', 'Form', 'Pack', 'Unit selling', 'Price', 'Stock', ''].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
                <tbody>{drugs.map(d => (
                  <tr key={d.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                    <td style={C.td}>
                      <div style={{ fontWeight: 600 }}>{d.name}</div>
                      {d.isPrescriptionDrug && <Badge color="blue">Rx</Badge>}
                    </td>
                    <td style={{ ...C.td, color: T.textSub }}>{[d.genericName, d.strength].filter(Boolean).join(' ') || '—'}</td>
                    <td style={{ ...C.td, textTransform: 'capitalize' }}>{d.formulation || '—'}</td>
                    <td style={{ ...C.td, fontFamily: T.mono }}>{d.packSize ? `${d.packSize} ${d.unitName || 'units'}` : '—'}</td>
                    <td style={C.td}>{d.sellByUnit
                      ? <Badge color="green">{fmt(d.unitPrice)} / {d.unitName || 'unit'}</Badge>
                      : <span style={{ color: T.textMuted, fontSize: 12 }}>Pack only</span>}</td>
                    <td style={{ ...C.td, fontFamily: T.mono }}>{fmt(d.sellingPrice)}</td>
                    <td style={{ ...C.td, fontFamily: T.mono }}>{d.total_stock}</td>
                    <td style={C.td}>
                      <button onClick={() => setEditDrug({ ...d })} style={{
                        padding: '6px 12px', borderRadius: T.r, border: `1px solid ${T.borderMid}`,
                        background: T.white, color: T.textMid, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: T.font,
                      }}>Edit</button>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <EmptyState title="No medicines found" sub="Add products in Inventory, then set their drug details here." />}
        </>
      )}

      {tab === 'movers' && (movers ? (
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['Medicine', 'Sold (30d)', 'Revenue', 'Daily velocity', 'Stock', 'Days left', ''].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>{(movers.fast_movers || []).map(m => (
              <tr key={m.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                <td style={C.td}><div style={{ fontWeight: 600 }}>{m.name}</div><div style={{ fontSize: 11, color: T.textSub }}>{m.generic_name || ''}</div></td>
                <td style={{ ...C.td, fontFamily: T.mono }}>{m.qty_sold}</td>
                <td style={{ ...C.td, fontFamily: T.mono }}>{fmt(m.revenue)}</td>
                <td style={{ ...C.td, fontFamily: T.mono }}>{m.daily_velocity}/day</td>
                <td style={{ ...C.td, fontFamily: T.mono }}>{m.stock_on_hand}</td>
                <td style={{ ...C.td, fontFamily: T.mono }}>{m.days_of_stock_left ?? '—'}</td>
                <td style={C.td}>{m.reorder_urgency && <Badge color="red">{m.reorder_urgency}</Badge>}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <Spinner />)}

      {/* Drug edit modal */}
      {editDrug && (
        <Modal open={!!editDrug} title={`Drug details — ${editDrug.name}`} onClose={() => setEditDrug(null)}
               onSave={saveDrug} saving={saving} saveLabel="Save changes">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Generic name"><input style={C.input} value={editDrug.genericName || ''} onChange={e => setEditDrug({ ...editDrug, genericName: e.target.value })} placeholder="Amoxicillin" /></Field>
            <Field label="Strength"><input style={C.input} value={editDrug.strength || ''} onChange={e => setEditDrug({ ...editDrug, strength: e.target.value })} placeholder="500mg" /></Field>
            <Field label="Formulation">
              <select style={C.input} value={editDrug.formulation || ''} onChange={e => setEditDrug({ ...editDrug, formulation: e.target.value || null })}>
                <option value="">—</option>
                {['tablet','capsule','syrup','suspension','injection','cream','ointment','drops','inhaler','suppository','other'].map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </Field>
            <Field label="Manufacturer"><input style={C.input} value={editDrug.manufacturer || ''} onChange={e => setEditDrug({ ...editDrug, manufacturer: e.target.value })} /></Field>
            <Field label="Pack size (units per pack)"><input type="number" style={C.input} value={editDrug.packSize || ''} onChange={e => setEditDrug({ ...editDrug, packSize: e.target.value ? parseInt(e.target.value) : null })} placeholder="10" /></Field>
            <Field label="Unit name"><input style={C.input} value={editDrug.unitName || ''} onChange={e => setEditDrug({ ...editDrug, unitName: e.target.value })} placeholder="tablet" /></Field>
            <Field label="Price per unit"><input type="number" step="0.01" style={C.input} value={editDrug.unitPrice || ''} onChange={e => setEditDrug({ ...editDrug, unitPrice: e.target.value ? parseFloat(e.target.value) : null })} /></Field>
            <Field label="Sell by single unit">
              <select style={C.input} value={editDrug.sellByUnit ? 'yes' : 'no'} onChange={e => setEditDrug({ ...editDrug, sellByUnit: e.target.value === 'yes' })}>
                <option value="no">No — whole packs only</option>
                <option value="yes">Yes — allow single {editDrug.unitName || 'unit'} sales</option>
              </select>
            </Field>
            <Field label="Prescription drug">
              <select style={C.input} value={editDrug.isPrescriptionDrug ? 'yes' : 'no'} onChange={e => setEditDrug({ ...editDrug, isPrescriptionDrug: e.target.value === 'yes' })}>
                <option value="no">No</option><option value="yes">Yes — mark as Rx</option>
              </select>
            </Field>
          </div>
        </Modal>
      )}
    </div>
  );
}
