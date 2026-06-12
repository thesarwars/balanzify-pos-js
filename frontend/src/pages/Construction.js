/**
 * Construction — Balanzify Construction module. The job's health in one screen.
 * Signature: the Budget Bar — budgeted vs actual per category, the job's
 * money read at a glance, red the moment a line goes over.
 * Pick a project, then tabs: Costing / Labor / Site diary / Milestones.
 */
import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { construction, projects as projectsApi } from '../utils/api';
import { T, C, fmt, Badge, Modal, Field, Spinner, EmptyState, Tabs } from '../components/UI';

const CAT_LABEL = { materials: 'Materials', labor: 'Labor', subcontract: 'Subcontract', equipment: 'Equipment', other: 'Other' };
const MS_NEXT = { pending: 'in_progress', in_progress: 'complete', complete: 'billed', billed: 'paid' };
const MS_ACTION = { pending: 'Start', in_progress: 'Mark complete', complete: 'Bill client', billed: 'Mark paid' };

export default function Construction() {
  const [tab, setTab] = useState('costing');
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [costing, setCosting] = useState(null);
  const [labor, setLabor] = useState(null);
  const [logs, setLogs] = useState(null);
  const [milestones, setMilestones] = useState(null);
  const [add, setAdd] = useState(null);      // { type: 'budget'|'labor'|'log'|'milestone', form: {} }
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    projectsApi.list()
      .then(r => { const ps = r.data.projects || r.data || []; setProjects(ps); if (ps[0]) setProjectId(ps[0].id); })
      .catch(() => toast.error('Could not load projects'));
  }, []);

  const refresh = useCallback(() => {
    if (!projectId) return;
    construction.costing(projectId).then(r => setCosting(r.data)).catch(() => setCosting(null));
    construction.labor(projectId).then(r => setLabor(r.data)).catch(() => {});
    construction.siteLogs(projectId).then(r => setLogs(r.data.logs || [])).catch(() => {});
    construction.milestones(projectId).then(r => setMilestones(r.data.milestones || [])).catch(() => {});
  }, [projectId]);
  useEffect(refresh, [refresh]);

  const save = () => {
    if (!add) return;
    setBusy(true);
    const f = add.form;
    const call = add.type === 'budget' ? construction.addBudgetLine(projectId, { category: f.category || 'materials', description: f.description, budgeted: parseFloat(f.budgeted || 0) })
      : add.type === 'labor' ? construction.addLabor(projectId, { work_date: f.date || new Date().toISOString().slice(0, 10), workers: parseInt(f.workers || 1), daily_rate: parseFloat(f.rate || 0), notes: f.notes })
      : add.type === 'log' ? construction.addSiteLog(projectId, { log_date: f.date || new Date().toISOString().slice(0, 10), notes: f.notes || '' })
      : construction.addMilestone(projectId, { name: f.name, amount: parseFloat(f.amount || 0), retention_pct: parseFloat(f.retention || 0) });
    call.then(() => { toast.success('Saved'); setAdd(null); refresh(); })
      .catch(e => toast.error(e.response?.data?.detail || 'Save failed'))
      .finally(() => setBusy(false));
  };

  if (!projects.length) return <div style={C.page}><EmptyState icon="🏗" title="No projects yet" sub="Create a project in Projects first, then manage its construction here." /></div>;

  const sel = { ...C.input, maxWidth: 280 };
  const F = (label, key, type = 'text', ph = '') => (
    <Field label={label}><input type={type} style={C.input} placeholder={ph} value={add?.form?.[key] || ''} onChange={e => setAdd(a => ({ ...a, form: { ...a.form, [key]: e.target.value } }))} /></Field>
  );

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <div>
          <h1 style={C.h1}>Construction</h1>
          <select style={{ ...sel, marginTop: 8 }} value={projectId} onChange={e => setProjectId(e.target.value)}>
            {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <Tabs tabs={[{ key: 'costing', label: 'Costing' }, { key: 'labor', label: 'Labor' }, { key: 'diary', label: 'Site diary' }, { key: 'milestones', label: 'Milestones' }]} active={tab} onChange={setTab} />
      </div>

      {tab === 'costing' && (costing ? (
        <>
          {/* Signature: the Budget Bar */}
          <div style={{ ...C.card, padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: .6, color: T.textSub }}>Budget vs actual</div>
              <div style={{ fontFamily: T.mono, fontSize: 13, fontWeight: 700, color: costing.totals.over_budget ? T.red : T.green }}>
                {fmt(costing.totals.actual)} / {fmt(costing.totals.budgeted)}
              </div>
            </div>
            {(costing.lines || []).map(l => {
              const pct = Math.min((l.actual / (parseFloat(l.budgeted) || 1)) * 100, 100);
              const over = l.actual > parseFloat(l.budgeted);
              return (
                <div key={l.id} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600 }}>{CAT_LABEL[l.category] || l.category}{l.description ? ` — ${l.description}` : ''}</span>
                    <span style={{ fontFamily: T.mono, color: over ? T.red : T.textMid }}>{fmt(l.actual)} / {fmt(l.budgeted)}</span>
                  </div>
                  <div style={{ height: 9, borderRadius: T.rFull, background: T.border, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: over ? T.red : pct > 85 ? T.amber : T.green, transition: 'width .5s' }} />
                  </div>
                </div>
              );
            })}
            {!costing.lines?.length && <div style={{ fontSize: 13, color: T.textSub }}>No budget lines yet — add the job's budget by category to start cost control.</div>}
          </div>
          <button onClick={() => setAdd({ type: 'budget', form: {} })} style={btn(T.navy)}>+ Budget line</button>
        </>
      ) : <Spinner />)}

      {tab === 'labor' && (labor ? (
        <>
          <div style={{ ...C.card, padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: T.textSub }}>Total labor cost</span>
            <span style={{ fontFamily: T.mono, fontSize: 20, fontWeight: 700 }}>{fmt(labor.total)}</span>
          </div>
          {(labor.entries || []).length ? (
            <div style={C.card}><table style={C.tbl}>
              <thead><tr>{['Date', 'Workers', 'Daily rate', 'Total', 'Notes'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>{labor.entries.map(e => (
                <tr key={e.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={C.td}>{new Date(e.workDate).toLocaleDateString()}</td>
                  <td style={{ ...C.td, fontFamily: T.mono }}>{e.workers}</td>
                  <td style={{ ...C.td, fontFamily: T.mono }}>{fmt(e.dailyRate)}</td>
                  <td style={{ ...C.td, fontFamily: T.mono, fontWeight: 700 }}>{fmt(e.total)}</td>
                  <td style={{ ...C.td, fontSize: 12, color: T.textSub }}>{e.notes || ''}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <EmptyState icon="👷" title="No labor logged" sub="Record each day's workers and rate — it rolls into job costing automatically." />}
          <button onClick={() => setAdd({ type: 'labor', form: {} })} style={btn(T.navy)}>+ Log day's labor</button>
        </>
      ) : <Spinner />)}

      {tab === 'diary' && (logs ? (
        <>
          {logs.length ? logs.map(l => (
            <div key={l.id} style={{ ...C.card, padding: '14px 18px' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: T.textSub, textTransform: 'uppercase', letterSpacing: .5 }}>{new Date(l.logDate).toLocaleDateString()}</div>
              <div style={{ fontSize: 13.5, marginTop: 6, lineHeight: 1.6 }}>{l.notes}</div>
              {l.photoUrls?.length > 0 && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  {l.photoUrls.map((u, i) => <img key={i} src={u} alt="site" style={{ width: 90, height: 90, objectFit: 'cover', borderRadius: T.r }} />)}
                </div>
              )}
            </div>
          )) : <EmptyState icon="📓" title="No site entries" sub="A daily note and photos — the remote owner's window into the build." />}
          <button onClick={() => setAdd({ type: 'log', form: {} })} style={btn(T.navy)}>+ Today's entry</button>
        </>
      ) : <Spinner />)}

      {tab === 'milestones' && (milestones ? (
        <>
          {milestones.length ? (
            <div style={C.card}><table style={C.tbl}>
              <thead><tr>{['Stage', 'Amount', 'Retention held', 'Billable now', 'Status', ''].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>{milestones.map(m => (
                <tr key={m.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={{ ...C.td, fontWeight: 600 }}>{m.name}</td>
                  <td style={{ ...C.td, fontFamily: T.mono }}>{fmt(m.amount)}</td>
                  <td style={{ ...C.td, fontFamily: T.mono, color: T.textSub }}>{fmt(m.retention_held)}</td>
                  <td style={{ ...C.td, fontFamily: T.mono, fontWeight: 700 }}>{m.billable_now != null ? fmt(m.billable_now) : '—'}</td>
                  <td style={C.td}><Badge color={m.status === 'paid' ? 'green' : m.status === 'billed' ? 'blue' : m.status === 'complete' ? 'amber' : 'gray'}>{m.status.replace('_', ' ')}</Badge></td>
                  <td style={C.td}>{MS_NEXT[m.status] && (
                    <button disabled={busy} onClick={() => { setBusy(true); construction.setMilestoneStatus(m.id, { status: MS_NEXT[m.status] }).then(() => { toast.success(MS_ACTION[m.status]); refresh(); }).catch(() => toast.error('Failed')).finally(() => setBusy(false)); }} style={btn(T.navyLight)}>{MS_ACTION[m.status]}</button>
                  )}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <EmptyState icon="🧱" title="No milestones" sub="Define the contract stages — foundation, walls, roof — and bill the client as each completes." />}
          <button onClick={() => setAdd({ type: 'milestone', form: {} })} style={btn(T.navy)}>+ Milestone</button>
        </>
      ) : <Spinner />)}

      {/* Add modal */}
      {add && (
        <Modal open title={{ budget: 'Add budget line', labor: "Log day's labor", log: 'Site diary entry', milestone: 'Add milestone' }[add.type]}
               onClose={() => setAdd(null)} onSave={save} saving={busy} saveLabel="Save">
          {add.type === 'budget' && <>
            <Field label="Category">
              <select style={C.input} value={add.form.category || 'materials'} onChange={e => setAdd(a => ({ ...a, form: { ...a.form, category: e.target.value } }))}>
                {Object.entries(CAT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            {F('Description', 'description', 'text', 'Cement & blocks')}
            {F('Budgeted amount', 'budgeted', 'number')}
          </>}
          {add.type === 'labor' && <>{F('Date', 'date', 'date')}{F('Workers', 'workers', 'number', '6')}{F('Daily rate', 'rate', 'number', '10')}{F('Notes', 'notes')}</>}
          {add.type === 'log' && <>{F('Date', 'date', 'date')}
            <Field label="What happened on site today">
              <textarea style={{ ...C.input, minHeight: 90 }} value={add.form.notes || ''} onChange={e => setAdd(a => ({ ...a, form: { ...a.form, notes: e.target.value } }))} placeholder="Foundation poured on the east wing; cement delivery arrived…" />
            </Field>
          </>}
          {add.type === 'milestone' && <>{F('Stage name', 'name', 'text', 'Foundation complete')}{F('Amount billed at this stage', 'amount', 'number')}{F('Retention %', 'retention', 'number', '5')}</>}
        </Modal>
      )}
    </div>
  );
}

const btn = (bg) => ({ padding: '9px 16px', borderRadius: T.r, border: 'none', cursor: 'pointer', background: bg, color: T.white, fontSize: 13, fontWeight: 600, fontFamily: T.font, marginTop: 4 });
