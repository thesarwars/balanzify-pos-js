import React, { useState, useEffect } from 'react';
import { settings as settingsAPI, categories as catsAPI, locations as locsAPI, currency as currencyAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, Tabs } from '../components/UI';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user } = useAuth();
  const [tab, setTab] = useState('business');
  const [biz, setBiz] = useState(null);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [rates, setRates] = useState([]);
  const [rateForm, setRateForm] = useState({ from_currency: 'USD', to_currency: 'SOS', rate: '' });
  const [showCatModal, setShowCatModal] = useState(false);
  const [showLocModal, setShowLocModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', description: '', color: '#1B3A6B' });
  const [locForm, setLocForm] = useState({ name: '', type: 'warehouse', address: '' });
  const [editCat, setEditCat] = useState(null);
  const [editLoc, setEditLoc] = useState(null);

  const load = () => {
    settingsAPI.get().then(r => setBiz(r.data));
    catsAPI.list().then(r => setCategories(r.data.categories || []));
    locsAPI.list().then(r => setLocations(r.data.locations || []));
    currencyAPI.rates().then(r => setRates(r.data.rates || [])).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const saveBiz = async () => {
    setSaving(true);
    try { 
      await settingsAPI.update(biz); 
      toast.success('Business settings saved'); 
    }
    catch { toast.error('Failed to save'); }
    finally { setSaving(false); }
  };

  const saveCat = async () => {
    try {
      if (editCat) await catsAPI.update(editCat.id, catForm);
      else await catsAPI.create(catForm);
      toast.success(editCat ? 'Updated' : 'Category created'); 
      setShowCatModal(false); 
      load();
    } catch { toast.error('Failed'); }
  };

  const deleteCat = async (id) => {
    if (!window.confirm('Delete category?')) return;
    try {
      await catsAPI.delete(id); 
      toast.success('Deleted'); 
      load();
    } catch { toast.error('Failed to delete'); }
  };

  const saveLoc = async () => {
    try {
      if (editLoc) await locsAPI.update(editLoc.id, locForm);
      else await locsAPI.create(locForm);
      toast.success(editLoc ? 'Updated' : 'Location created'); 
      setShowLocModal(false); 
      load();
    } catch { toast.error('Failed'); }
  };

  if (!biz) return <div style={{ padding: 32, color: '#6B7280' }}>Loading settings...</div>;

  return (
    <div style={C.page}>
      <div style={C.hdr}><h1 style={C.h1}>Settings</h1></div>
      <Tabs 
        tabs={[
          { key: 'business', label: 'Business profile' }, 
          { key: 'categories', label: 'Categories', count: categories.length }, 
          { key: 'locations', label: 'Locations', count: locations.length }, 
          { key: 'receipt', label: 'Receipt' }, 
          { key: 'currency', label: 'Exchange rates' }
        ]} 
        active={tab} 
        onChange={setTab} 
      />

      {tab === 'business' && (
        <div style={{ ...C.card, padding: 20 }}>
          <Grid cols={2}>
            <Field label="Business name"><input style={C.input} value={biz.name || ''} onChange={e => setBiz(b => ({ ...b, name: e.target.value }))} /></Field>
            <Field label="Email"><input style={C.input} value={biz.email || ''} onChange={e => setBiz(b => ({ ...b, email: e.target.value }))} /></Field>
            <Field label="Phone"><input style={C.input} value={biz.phone || ''} onChange={e => setBiz(b => ({ ...b, phone: e.target.value }))} /></Field>
            <Field label="Tax number"><input style={C.input} value={biz.tax_number || ''} onChange={e => setBiz(b => ({ ...b, tax_number: e.target.value }))} /></Field>
            <Field label="City"><input style={C.input} value={biz.city || ''} onChange={e => setBiz(b => ({ ...b, city: e.target.value }))} /></Field>
            <Field label="Country"><input style={C.input} value={biz.country || ''} onChange={e => setBiz(b => ({ ...b, country: e.target.value }))} /></Field>
            <Field label="Currency"><select style={C.select} value={biz.currency || 'USD'} onChange={e => setBiz(b => ({ ...b, currency: e.target.value }))}>{['USD','EUR','GBP','SOS','ETB','KES','AED','SAR'].map(c => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Address" col="1 / -1"><textarea style={{ ...C.input, minHeight: 55 }} value={biz.address || ''} onChange={e => setBiz(b => ({ ...b, address: e.target.value }))} /></Field>
          </Grid>
          {user?.role === 'owner' && <button style={{ ...C.btnP, marginTop: 8, opacity: saving ? 0.7 : 1 }} onClick={saveBiz} disabled={saving}>{saving ? 'Saving...' : 'Save changes'}</button>}
        </div>
      )}

      {tab === 'receipt' && (
        <div style={{ ...C.card, padding: 20 }}>
          <Grid cols={1}>
            <Field label="Receipt header (shown at top)"><textarea style={{ ...C.input, minHeight: 65 }} value={biz.receipt_header || ''} onChange={e => setBiz(b => ({ ...b, receipt_header: e.target.value }))} placeholder="Business name, address, phone..." /></Field>
            <Field label="Receipt footer (shown at bottom)"><textarea style={{ ...C.input, minHeight: 55 }} value={biz.receipt_footer || ''} onChange={e => setBiz(b => ({ ...b, receipt_footer: e.target.value }))} placeholder="Thank you for your business!" /></Field>
          </Grid>
          {user?.role === 'owner' && <button style={{ ...C.btnP, marginTop: 8, opacity: saving ? 0.7 : 1 }} onClick={saveBiz} disabled={saving}>{saving ? 'Saving...' : 'Save receipt settings'}</button>}
        </div>
      )}

      {tab === 'categories' && (
        <div style={C.card}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'flex-end' }}>
            <button style={C.btnP} onClick={() => { setEditCat(null); setCatForm({ name: '', description: '', color: '#1B3A6B' }); setShowCatModal(true); }}>+ Add category</button>
          </div>
          <table style={C.tbl}>
            <thead><tr>{['Name', 'Color', 'Products', 'Action'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {categories.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}><div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={{ width: 12, height: 12, borderRadius: 3, background: c.color || '#9CA3AF' }} /><span style={{ fontWeight: 600 }}>{c.name}</span></div></td>
                  <td style={C.td}><span style={{ fontFamily: 'monospace', fontSize: 11 }}>{c.color || '—'}</span></td>
                  <td style={C.td}>{c.product_count}</td>
                  <td style={C.td}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button style={C.btn} onClick={() => { setEditCat(c); setCatForm({ name: c.name, description: c.description || '', color: c.color || '#1B3A6B' }); setShowCatModal(true); }}>Edit</button>
                      <button style={{ ...C.btn, color: '#A32D2D', borderColor: '#F09595' }} onClick={() => deleteCat(c.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'locations' && (
        <div style={C.card}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'flex-end' }}>
            <button style={C.btnP} onClick={() => { setEditLoc(null); setLocForm({ name: '', type: 'warehouse', address: '' }); setShowLocModal(true); }}>+ Add location</button>
          </div>
          <table style={C.tbl}>
            <thead><tr>{['Name', 'Type', 'Stock value', 'Action'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {locations.map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}><span style={{ fontWeight: 700 }}>{l.name}</span></td>
                  <td style={C.td}><Badge color={{ warehouse: 'teal', store: 'blue', branch: 'purple' }[l.type] || 'gray'}>{l.type}</Badge></td>
                  <td style={C.td}><span style={{ fontWeight: 700, color: '#1B3A6B' }}>${parseFloat(l.stock_value || 0).toLocaleString()}</span></td>
                  <td style={C.td}><button style={C.btn} onClick={() => { setEditLoc(l); setLocForm({ name: l.name, type: l.type, address: l.address || '' }); setShowLocModal(true); }}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'currency' && (
        <div style={{ maxWidth: 520 }}>
          <div style={{ ...C.card, padding: 20, marginBottom: 16 }}>
            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 14 }}>Set exchange rate</div>
            <Grid cols={3}>
              <Field label="From"><select style={C.select} value={rateForm.from_currency} onChange={e => setRateForm(f => ({ ...f, from_currency: e.target.value }))}>{['USD','SOS','ETB','KES','DJF','SAR','AED'].map(c => <option key={c}>{c}</option>)}</select></Field>
              <Field label="To"><select style={C.select} value={rateForm.to_currency} onChange={e => setRateForm(f => ({ ...f, to_currency: e.target.value }))}>{['USD','SOS','ETB','KES','DJF','SAR','AED'].map(c => <option key={c}>{c}</option>)}</select></Field>
              <Field label="Rate"><input style={C.input} type="number" step="0.000001" value={rateForm.rate} onChange={e => setRateForm(f => ({ ...f, rate: e.target.value }))} placeholder="e.g. 570" /></Field>
            </Grid>
            <button style={C.btnP} onClick={async () => {
              try {
                await currencyAPI.setRate(rateForm);
                toast.success('Rate saved');
                setRateForm(f => ({ ...f, rate: '' }));
                currencyAPI.rates().then(r => setRates(r.data.rates || []));
              } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
            }}>Save rate</button>
          </div>
          {rates.length > 0 && (
            <div style={C.card}>
              <table style={C.tbl}>
                <thead><tr>{['From','To','Rate','Updated'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {rates.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                      <td style={C.td}><span style={{ fontWeight: 700 }}>{r.from_currency}</span></td>
                      <td style={C.td}>{r.to_currency}</td>
                      <td style={C.td}><span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{parseFloat(r.rate).toFixed(4)}</span></td>
                      <td style={C.td}><span style={{ fontSize: 11, color: '#6B7280' }}>{new Date(r.updated_at).toLocaleDateString()}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )} 

      <Modal open={showCatModal} onClose={() => setShowCatModal(false)} title={editCat ? 'Edit category' : 'New category'} onSave={saveCat} saveLabel="Save">
        <Grid cols={1}>
          <Field label="Category name *"><input style={C.input} value={catForm.name} onChange={e => setCatForm(p => ({ ...p, name: e.target.value }))} /></Field>
          <Field label="Color"><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><input type="color" value={catForm.color} onChange={e => setCatForm(p => ({ ...p, color: e.target.value }))} style={{ width: 40, height: 32, cursor: 'pointer', border: '1px solid #E8ECF0', borderRadius: 6, padding: 2 }} /><input style={{ ...C.input, flex: 1 }} value={catForm.color} onChange={e => setCatForm(p => ({ ...p, color: e.target.value }))} /></div></Field>
          <Field label="Description"><input style={C.input} value={catForm.description} onChange={e => setCatForm(p => ({ ...p, description: e.target.value }))} /></Field>
        </Grid>
      </Modal>

      <Modal open={showLocModal} onClose={() => setShowLocModal(false)} title={editLoc ? 'Edit location' : 'New location'} onSave={saveLoc} saveLabel="Save">
        <Grid cols={2}>
          <Field label="Location name *"><input style={C.input} value={locForm.name} onChange={e => setLocForm(p => ({ ...p, name: e.target.value }))} /></Field>
          <Field label="Type"><select style={C.select} value={locForm.type} onChange={e => setLocForm(p => ({ ...p, type: e.target.value }))}>{['warehouse','store','branch'].map(t => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Address" col="1 / -1"><input style={C.input} value={locForm.address} onChange={e => setLocForm(p => ({ ...p, address: e.target.value }))} /></Field>
        </Grid>
      </Modal>
    </div>
  );
}