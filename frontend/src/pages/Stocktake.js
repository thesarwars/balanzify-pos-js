import React, { useState, useEffect, useRef } from 'react';
import { stocktake as stocktakeAPI, locations as locsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, statusBadge, fmtDate, Tabs, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

export default function Stocktake() {
  const { user } = useAuth();
  const [stocktakes, setStocktakes] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [form, setForm] = useState({ location_id: '', name: '', type: 'full' });
  const barcodeRef = useRef(null);

  const load = () => {
    stocktakeAPI.list().then(r => setStocktakes(r.data.stocktakes || []));
    locsAPI.list().then(r => setLocations(r.data.locations || []));
  };
  useEffect(() => { load(); }, []);

  const openStocktake = async (st) => {
    setSelected(st);
    setSearch('');
    const res = await stocktakeAPI.get(st.id).catch(() => ({ data: { items: [] } }));
    setItems(res.data.items || []);
    // Focus barcode input after render
    setTimeout(() => barcodeRef.current?.focus(), 100);
  };

  const create = async () => {
    if (!form.location_id) { toast.error('Select a location'); return; }
    setCreating(true);
    try {
      const res = await stocktakeAPI.create(form);
      toast.success(`Stocktake created — ${res.data.total_items} products to count`);
      setShowCreate(false); load();
      openStocktake(res.data);
    } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
    finally { setCreating(false); }
  };

  const updateCount = async (item, qty) => {
    try {
      await stocktakeAPI.updateItem(selected.id, item.id, { counted_qty: parseInt(qty) });
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, counted_qty: parseInt(qty), variance: parseInt(qty) - i.system_qty } : i));
    } catch { toast.error('Failed to save count'); }
  };

  const handleBarcodeScan = (e) => {
    if (e.key !== 'Enter') return;
    const val = e.target.value.trim();
    if (!val) return;
    const item = items.find(i => i.barcode === val || i.sku?.toLowerCase() === val.toLowerCase());
    if (item) {
      toast.success(`Found: ${item.product_name}`, { duration: 1500 });
      // Focus the count input for this item
      document.getElementById(`count-${item.id}`)?.focus();
      document.getElementById(`count-${item.id}`)?.select();
    } else {
      toast.error('Product not in this stocktake');
    }
    e.target.value = '';
  };

  const approve = async () => {
    if (!window.confirm(`Apply all counted quantities to stock levels? This cannot be undone.`)) return;
    setApproving(true);
    try {
      const res = await stocktakeAPI.approve(selected.id);
      toast.success(`Stocktake approved — ${res.data.items_updated} stock levels updated`);
      setSelected(null); load();
    } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
    finally { setApproving(false); }
  };

  const filtered = items.filter(i => !search || i.product_name?.toLowerCase().includes(search.toLowerCase()) || i.sku?.toLowerCase().includes(search.toLowerCase()) || i.barcode?.includes(search));
  const counted = items.filter(i => i.counted_qty !== null).length;
  const variances = items.filter(i => i.counted_qty !== null && i.variance !== 0).length;
  const pct = items.length > 0 ? Math.round(counted / items.length * 100) : 0;

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* List */}
      <div style={{ flex: selected ? 0 : 1, width: selected ? 0 : '100%', display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: selected ? 0 : 20, transition: 'all .2s' }}>
        {!selected && <>
          <div style={C.hdr}>
            <div>
              <h1 style={C.h1}>Stocktake</h1>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>Physical inventory counts</div>
            </div>
            {['owner','manager'].includes(user?.role) && <button style={C.btnP} onClick={() => setShowCreate(true)}>+ New stocktake</button>}
          </div>
          <div style={C.card}>
            <table style={C.tbl}>
              <thead><tr>{['Name','Location','Type','Progress','Status','Date','Action'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>
                {stocktakes.map(st => {
                  const p = st.total_items > 0 ? Math.round(st.counted_items / st.total_items * 100) : 0;
                  return (
                    <tr key={st.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                      <td style={C.td}><span style={{ fontWeight: 600 }}>{st.name}</span></td>
                      <td style={C.td}>{st.location_name}</td>
                      <td style={C.td}><Badge color="blue">{st.type}</Badge></td>
                      <td style={{ ...C.td, width: 160 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                          <div style={{ flex: 1, height: 5, background: '#E8ECF0', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: p + '%', background: '#1B3A6B', borderRadius: 3 }} />
                          </div>
                          <span style={{ color: '#6B7280', minWidth: 40 }}>{st.counted_items}/{st.total_items}</span>
                        </div>
                      </td>
                      <td style={C.td}><Badge color={statusBadge(st.status)}>{st.status}</Badge></td>
                      <td style={C.td}><span style={{ fontSize: 11, color: '#6B7280' }}>{fmtDate(st.created_at)}</span></td>
                      <td style={C.td}>
                        {st.status === 'in_progress' && <button style={C.btnP} onClick={() => openStocktake(st)}>Count</button>}
                        {st.status === 'approved' && <button style={C.btn} onClick={() => openStocktake(st)}>View</button>}
                      </td>
                    </tr>
                  );
                })}
                {!stocktakes.length && <tr><td colSpan={7}><EmptyState message="No stocktakes yet" action="+ New stocktake" onAction={() => setShowCreate(true)} /></td></tr>}
              </tbody>
            </table>
          </div>
        </>}
      </div>

      {/* Count interface */}
      {selected && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 20 }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                <button style={C.btn} onClick={() => setSelected(null)}>← Back</button>
                <h1 style={C.h1}>{selected.name}</h1>
                <Badge color={statusBadge(selected.status)}>{selected.status}</Badge>
              </div>
              <div style={{ fontSize: 12, color: '#6B7280' }}>
                {selected.location_name} · {counted}/{items.length} counted ({pct}%) · {variances} variances
              </div>
            </div>
            {selected.status === 'in_progress' && ['owner','manager'].includes(user?.role) && (
              <button style={{ ...C.btnP, opacity: approving ? 0.7 : 1 }} onClick={approve} disabled={approving}>
                {approving ? 'Applying...' : 'Approve & apply'}
              </button>
            )}
          </div>

          {/* Progress bar */}
          <div style={{ height: 6, background: '#E8ECF0', borderRadius: 3, overflow: 'hidden', marginBottom: 16 }}>
            <div style={{ height: '100%', width: pct + '%', background: pct === 100 ? '#2D6A4F' : '#1B3A6B', borderRadius: 3, transition: 'width .3s' }} />
          </div>

          {/* Toolbar */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input ref={barcodeRef} onKeyDown={handleBarcodeScan} style={{ ...C.input, width: 200, background: '#EFF6FF', borderColor: '#93C5FD', fontFamily: 'monospace' }} placeholder="🔍 Scan barcode..." />
            <input style={{ ...C.input, flex: 1 }} placeholder="Search product name or SKU..." value={search} onChange={e => setSearch(e.target.value)} />
            <button style={C.btn} onClick={() => setSearch('')}>Clear</button>
          </div>

          {/* Items table */}
          <div style={{ flex: 1, overflowY: 'auto', ...C.card, margin: 0 }}>
            <table style={C.tbl}>
              <thead><tr>
                {['Product','SKU','System qty','Counted qty','Variance','Status'].map(h => <th key={h} style={C.th}>{h}</th>)}
              </tr></thead>
              <tbody>
                {filtered.map(item => {
                  const hasCount = item.counted_qty !== null;
                  const variance = hasCount ? item.counted_qty - item.system_qty : null;
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #F0F2F5', background: hasCount && variance !== 0 ? '#FAEEDA22' : undefined }}>
                      <td style={C.td}><span style={{ fontWeight: 600 }}>{item.product_name}</span></td>
                      <td style={C.td}><span style={{ fontFamily: 'monospace', fontSize: 11 }}>{item.sku || '—'}</span></td>
                      <td style={C.td}><span style={{ color: '#6B7280' }}>{item.system_qty} {item.unit_of_measure}</span></td>
                      <td style={C.td}>
                        {selected.status === 'in_progress' ? (
                          <input
                            id={`count-${item.id}`}
                            type="number" min={0}
                            defaultValue={item.counted_qty ?? ''}
                            placeholder="Enter count"
                            style={{ ...C.input, width: 100 }}
                            onBlur={e => { if (e.target.value !== '') updateCount(item, e.target.value); }}
                            onKeyDown={e => { if (e.key === 'Enter') { updateCount(item, e.target.value); e.target.blur(); } }}
                          />
                        ) : (
                          <span style={{ fontWeight: 600 }}>{item.counted_qty ?? '—'}</span>
                        )}
                      </td>
                      <td style={C.td}>
                        {variance !== null ? (
                          <span style={{ fontWeight: 600, color: variance === 0 ? '#2D6A4F' : variance > 0 ? '#185FA5' : '#A32D2D' }}>
                            {variance > 0 ? '+' : ''}{variance}
                          </span>
                        ) : <span style={{ color: '#9CA3AF' }}>—</span>}
                      </td>
                      <td style={C.td}>
                        {!hasCount ? <Badge color="gray">Not counted</Badge>
                          : variance === 0 ? <Badge color="green">Match</Badge>
                          : variance > 0 ? <Badge color="blue">Over by {variance}</Badge>
                          : <Badge color="amber">Short by {Math.abs(variance)}</Badge>}
                      </td>
                    </tr>
                  );
                })}
                {!filtered.length && <tr><td colSpan={6}><EmptyState message="No items found" /></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create modal */}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New stocktake" onSave={create} saving={creating} saveLabel="Create">
        <Grid cols={2}>
          <Field label="Name (optional)"><input style={C.input} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="December count" /></Field>
          <Field label="Type"><select style={C.select} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}><option value="full">Full count</option><option value="partial">Partial count</option><option value="cycle">Cycle count</option></select></Field>
          <Field label="Location *" col="1 / -1"><select style={C.select} value={form.location_id} onChange={e => setForm(f => ({ ...f, location_id: e.target.value }))}><option value="">— Select location —</option>{locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>
        </Grid>
        <div style={{ fontSize: 12, color: '#6B7280', marginTop: 8 }}>
          A full count will pre-populate all active products at this location. You can filter after creation.
        </div>
      </Modal>
    </div>
  );
}
