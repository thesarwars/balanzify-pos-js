/**
 * Modules — the Balanzify product family.
 *
 * Each module rendered as a product card: name, what it does, dependency
 * chips, and its license state. The market card shows the business's
 * operating profile — currency, payment rails, languages, compliance.
 * Quiet layout; the information is the design.
 */
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { modules } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { T, C, Badge, Spinner } from '../components/UI';

const RAIL_LABELS = {
  zaad: 'ZAAD', evc: 'EVC Plus', edahab: 'eDahab', mpesa: 'M-Pesa',
  telebirr: 'Telebirr', chapa: 'Chapa', cash: 'Cash', card: 'Card', credit: 'Store credit',
};
const LANG_LABELS = { so: 'Somali', en: 'English', ar: 'Arabic', sw: 'Swahili', am: 'Amharic' };

export default function Modules() {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const [loading, setLoading] = useState(true);
  const [catalog, setCatalog] = useState([]);
  const [plan, setPlan] = useState(null);
  const [market, setMarket] = useState(null);

  const load = () => {
    setLoading(true);
    Promise.all([modules.catalog(), modules.market()])
      .then(([c, m]) => { setCatalog(c.data.catalog || []); setPlan(c.data.plan); setMarket(m.data); })
      .catch(() => toast.error('Could not load your plan'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  if (loading) return <div style={{ ...C.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  const fullSuite = plan?.licensed?.[0] === '(full suite)';

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <div>
          <h1 style={C.h1}>Your Balanzify plan</h1>
          <div style={{ fontSize: 13, color: T.textSub, marginTop: 2 }}>
            {fullSuite ? 'Full suite — every module enabled' : `${plan?.effective?.length || 0} modules active`}
          </div>
        </div>
      </div>

      {/* Market profile */}
      {market && (
        <div style={{ ...C.card, padding: '20px 22px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.6, color: T.textSub }}>Operating market</div>
              <div style={{ fontSize: 20, fontWeight: 700, color: T.text, margin: '4px 0' }}>{market.name}</div>
              <div style={{ fontSize: 12, color: T.textSub }}>
                {market.currencies?.join(' · ')} &nbsp;|&nbsp; {(market.languages || []).map(l => LANG_LABELS[l] || l).join(', ')}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', maxWidth: 360, justifyContent: 'flex-end' }}>
              {(market.paymentRails || []).map(r => (
                <Badge key={r} color={r === market.primaryRail ? 'green' : 'gray'}>{RAIL_LABELS[r] || r}</Badge>
              ))}
            </div>
          </div>
          {market.taxCompliance?.mandatory && (
            <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: T.r, background: T.amberLight, color: T.amberText, fontSize: 12.5, fontWeight: 500 }}>
              Compliance: {market.taxCompliance.type.toUpperCase()} e-invoicing is mandatory in this market.
            </div>
          )}
        </div>
      )}

      {/* Module cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
        {catalog.filter(m => m.key !== 'core').map(m => (
          <div key={m.key} style={{
            ...C.card, marginBottom: 0, padding: '18px 20px',
            borderTop: `3px solid ${m.enabled ? T.green : T.border}`,
            opacity: m.enabled ? 1 : 0.75,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>{m.name}</div>
              <Badge color={m.enabled ? 'green' : 'gray'}>{m.enabled ? 'Active' : 'Not in plan'}</Badge>
            </div>
            <div style={{ fontSize: 12.5, color: T.textSub, lineHeight: 1.55, margin: '8px 0 12px', minHeight: 38 }}>
              {m.description}
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {m.standalone && <Badge color="blue">Standalone product</Badge>}
              {(m.requires || []).filter(r => r !== 'core').map(r => (
                <span key={r} style={{ fontSize: 11, color: T.textMuted }}>includes {r}</span>
              ))}
            </div>
            {!m.enabled && isOwner && (
              <div style={{ marginTop: 12, fontSize: 12, color: T.textSub }}>
                Contact your Balanzify representative to add this to your plan.
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
