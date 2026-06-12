import React, { useState, useEffect } from 'react';
import { loyalty as loyaltyAPI, customers as customersAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Field, Grid, Badge, fmt, fmtDate } from '../components/UI';
import toast from 'react-hot-toast';

export default function Loyalty() {
  const { user } = useAuth();
  const [rules, setRules] = useState(null);
  const [ruleForm, setRuleForm] = useState({ points_per_dollar: 1, dollar_per_point: 0.01, min_redeem_points: 100, is_active: true });
  const [savingRules, setSavingRules] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [selected, setSelected] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [adjustForm, setAdjustForm] = useState({ customer_id: '', type: 'earn', points: '', notes: '' });
  const [adjusting, setAdjusting] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loyaltyAPI.getRules().then(r => {
      if (r.data) { setRules(r.data); setRuleForm({ points_per_dollar: r.data.points_per_dollar, dollar_per_point: r.data.dollar_per_point, min_redeem_points: r.data.min_redeem_points, is_active: r.data.is_active }); }
    }).catch(() => {});
    customersAPI.list().then(r => setCustomers(r.data.customers || []));
  }, []);

  const saveRules = async () => {
    setSavingRules(true);
    try {
      const res = await loyaltyAPI.setRules(ruleForm);
      setRules(res.data); toast.success('Loyalty rules saved');
    } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
    finally { setSavingRules(false); }
  };

  const viewCustomer = async (c) => {
    setSelected(c);
    const res = await loyaltyAPI.getCustomer(c.id).catch(() => ({ data: { points_balance: 0, ledger: [] } }));
    setLedger(res.data.ledger || []);
    setAdjustForm(f => ({ ...f, customer_id: c.id }));
  };

  const adjust = async () => {
    if (!adjustForm.points || !adjustForm.customer_id) { toast.error('Customer and points required'); return; }
    setAdjusting(true);
    try {
      await loyaltyAPI.adjust(adjustForm);
      toast.success('Points adjusted');
      viewCustomer(selected);
      customersAPI.list().then(r => setCustomers(r.data.customers || []));
    } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
    finally { setAdjusting(false); }
  };

  const filtered = customers.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search));
  const rf = k => e => setRuleForm(f => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : parseFloat(e.target.value) || e.target.value }));

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
      <h1 style={{ ...C.h1, marginBottom: 20 }}>Loyalty Programme</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
        {/* Rules */}
        <div>
          <div style={C.card}>
            <div style={{ padding: 16, borderBottom: '1px solid #E8ECF0', fontWeight: 700, fontSize: 13 }}>Points rules</div>
            <div style={{ padding: 16 }}>
              <Grid cols={1}>
                <Field label="Points earned per $1 spent"><input style={C.input} type="number" step="0.1" value={ruleForm.points_per_dollar} onChange={rf('points_per_dollar')} /></Field>
                <Field label="$ value per point redeemed"><input style={C.input} type="number" step="0.001" value={ruleForm.dollar_per_point} onChange={rf('dollar_per_point')} /></Field>
                <Field label="Min points to redeem"><input style={C.input} type="number" value={ruleForm.min_redeem_points} onChange={rf('min_redeem_points')} /></Field>
              </Grid>
              <div style={{ background: '#F4F6F9', borderRadius: 8, padding: 10, marginTop: 10, fontSize: 12, color: '#6B7280' }}>
                <div>$100 purchase → <strong>{(100 * ruleForm.points_per_dollar).toFixed(0)} points</strong></div>
                <div>100 points redeemed → <strong>${(100 * ruleForm.dollar_per_point).toFixed(2)} discount</strong></div>
              </div>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, cursor: 'pointer', margin: '12px 0' }}>
                <input type="checkbox" checked={ruleForm.is_active} onChange={rf('is_active')} /> Programme active
              </label>
              <button style={{ ...C.btnP, width: '100%', opacity: savingRules ? 0.7 : 1 }} onClick={saveRules} disabled={savingRules}>
                {savingRules ? 'Saving...' : 'Save rules'}
              </button>
            </div>
          </div>

          {/* Manual adjustment */}
          {['owner','manager'].includes(user?.role) && (
            <div style={{ ...C.card, marginTop: 16 }}>
              <div style={{ padding: 16, borderBottom: '1px solid #E8ECF0', fontWeight: 700, fontSize: 13 }}>Manual adjustment</div>
              <div style={{ padding: 16 }}>
                <Field label="Customer"><select style={C.select} value={adjustForm.customer_id} onChange={e => { setAdjustForm(f => ({ ...f, customer_id: e.target.value })); const c = customers.find(c => c.id === e.target.value); if (c) viewCustomer(c); }}>
                  <option value="">— Select customer —</option>
                  {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select></Field>
                <Field label="Type"><select style={C.select} value={adjustForm.type} onChange={e => setAdjustForm(f => ({ ...f, type: e.target.value }))}><option value="earn">Add points</option><option value="redeem">Redeem points</option><option value="adjust">Adjust (±)</option></select></Field>
                <Field label="Points"><input style={C.input} type="number" value={adjustForm.points} onChange={e => setAdjustForm(f => ({ ...f, points: e.target.value }))} placeholder="e.g. 50" /></Field>
                <Field label="Notes"><input style={C.input} value={adjustForm.notes} onChange={e => setAdjustForm(f => ({ ...f, notes: e.target.value }))} placeholder="Reason for adjustment" /></Field>
                <button style={{ ...C.btnP, width: '100%', marginTop: 8, opacity: adjusting ? 0.7 : 1 }} onClick={adjust} disabled={adjusting}>
                  {adjusting ? 'Saving...' : 'Apply adjustment'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Customer list + ledger */}
        <div>
          <input style={{ ...C.input, marginBottom: 12 }} placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} />
          <div style={C.card}>
            <table style={C.tbl}>
              <thead><tr>{['Customer','Phone','Points balance','Total purchases','Actions'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id} style={{ borderBottom: '1px solid #F0F2F5', background: selected?.id === c.id ? '#EFF6FF' : undefined }}>
                    <td style={C.td}><span style={{ fontWeight: 600 }}>{c.name}</span></td>
                    <td style={C.td}>{c.phone || '—'}</td>
                    <td style={C.td}><span style={{ fontWeight: 700, color: (c.loyalty_points || 0) > 0 ? '#185FA5' : '#9CA3AF' }}>{c.loyalty_points || 0} pts</span></td>
                    <td style={C.td}>{fmt(c.total_purchases || 0)}</td>
                    <td style={C.td}><button style={C.btn} onClick={() => viewCustomer(c)}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selected && ledger.length > 0 && (
            <div style={{ ...C.card, marginTop: 16 }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', fontWeight: 700, fontSize: 13 }}>
                {selected.name} — Points history
              </div>
              <table style={C.tbl}>
                <thead><tr>{['Date','Type','Points','Balance after','Sale','Notes'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {ledger.map(l => (
                    <tr key={l.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                      <td style={{ ...C.td, fontSize: 11, color: '#6B7280' }}>{fmtDate(l.created_at)}</td>
                      <td style={C.td}><Badge color={l.type === 'earn' ? 'green' : l.type === 'redeem' ? 'amber' : 'blue'}>{l.type}</Badge></td>
                      <td style={C.td}><span style={{ fontWeight: 700, color: l.points > 0 ? '#2D6A4F' : '#A32D2D' }}>{l.points > 0 ? '+' : ''}{l.points}</span></td>
                      <td style={C.td}><span style={{ fontWeight: 600 }}>{l.balance_after}</span></td>
                      <td style={{ ...C.td, fontFamily: 'monospace', fontSize: 11, color: '#185FA5' }}>{l.sale_number || '—'}</td>
                      <td style={{ ...C.td, fontSize: 11, color: '#6B7280' }}>{l.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
