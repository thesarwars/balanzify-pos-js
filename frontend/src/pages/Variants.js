import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { products as productsAPI, variants as variantsAPI, locations as locsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, fmt, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

const BLANK = { sku: '', barcode: '', attributes: {}, cost_price: '', selling_price: '', wholesale_price: '', is_active: true, sort_order: 0 };

export default function Variants() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [variantList, setVariantList] = useState([]);
  const [locations, setLocations] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [attrKey, setAttrKey] = useState('');
  const [attrVal, setAttrVal] = useState('');
  const [saving, setSaving] = useState(false);
  const [openingStock, setOpeningStock] = useState('');
  const [openingLocation, setOpeningLocation] = useState('');

  const load = async () => {
    const [prod, vars, locs] = await Promise.all([
      productsAPI.get(productId).catch(() => ({ data: null })),
      variantsAPI.list(productId).catch(() => ({ data: { variants: [] } })),
      locsAPI.list().catch(() => ({ data: { locations: [] } })),
    ]);
    setProduct(prod.data);
    setVariantList(vars.data.variants || []);
    setLocations(locs.data.locations || []);
    if (locs.data.locations?.length) setOpeningLocation(locs.data.locations[0].id);
  };
  useEffect(() => { load(); }, [productId]);

  const openNew = () => {
    setEditing(null);
    setForm({ ...BLANK, selling_price: product?.selling_price || '', cost_price: product?.cost_price || '' });
    setOpeningStock('');
    setShowModal(true);
  };

  const openEdit = (v) => {
    setEditing(v);
    setForm({ sku: v.sku || '', barcode: v.barcode || '', attributes: v.attributes || {}, cost_price: v.cost_price, selling_price: v.selling_price, wholesale_price: v.wholesale_price, is_active: v.is_active, sort_order: v.sort_order });
    setShowModal(true);
  };

  const addAttr = () => {
    if (!attrKey.trim() || !attrVal.trim()) return;
    setForm(f => ({ ...f, attributes: { ...f.attributes, [attrKey.trim()]: attrVal.trim() } }));
    setAttrKey(''); setAttrVal('');
  };

  const removeAttr = (key) => setForm(f => { const a = { ...f.attributes }; delete a[key]; return { ...f, attributes: a }; });

  const save = async () => {
    if (Object.keys(form.attributes).length === 0) { toast.error('Add at least one attribute (e.g. Size: L)'); return; }
    setSaving(true);
    try {
      const payload = { ...form, cost_price: parseFloat(form.cost_price) || 0, selling_price: parseFloat(form.selling_price) || 0, wholesale_price: parseFloat(form.wholesale_price) || 0 };
      if (!editing) { payload.opening_stock = parseInt(openingStock) || 0; payload.location_id = openingLocation || null; }
      if (editing) await variantsAPI.update(productId, editing.id, payload);
      else await variantsAPI.create(productId, payload);
      toast.success(editing ? 'Variant updated' : 'Variant created');
      setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.title || 'Failed'); }
    finally { setSaving(false); }
  };

  const archive = async (v) => {
    if (!window.confirm(`Archive variant ${Object.values(v.attributes || {}).join('/')}?`)) return;
    await variantsAPI.delete(productId, v.id); toast.success('Archived'); load();
  };

  if (!product) return <div style={{ padding: 32, color: '#6B7280' }}>Loading...</div>;

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
      <div style={C.hdr}>
        <div>
          <button style={{ ...C.btn, marginBottom: 8 }} onClick={() => navigate('/products')}>← Products</button>
          <h1 style={C.h1}>{product.name} — Variants</h1>
          <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>
            {variantList.length} variant{variantList.length !== 1 ? 's' : ''} · Base price: {fmt(product.selling_price)}
          </div>
        </div>
        {['owner','manager'].includes(user?.role) && (
          <button style={C.btnP} onClick={openNew}>+ Add variant</button>
        )}
      </div>

      {!variantList.length && (
        <EmptyState message="No variants yet. Add size, colour, or weight options." action="+ Add variant" onAction={openNew} />
      )}

      {variantList.length > 0 && (
        <div style={C.card}>
          <table style={C.tbl}>
            <thead>
              <tr>
                {['Attributes','SKU','Barcode','Selling price','Cost','Stock','Status','Actions'].map(h => <th key={h} style={C.th}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {variantList.map(v => (
                <tr key={v.id} style={{ borderBottom: '1px solid #F0F2F5', opacity: v.is_active ? 1 : 0.5 }}>
                  <td style={C.td}>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {Object.entries(v.attributes || {}).map(([k, val]) => (
                        <span key={k} style={{ background: '#E6F1FB', color: '#185FA5', borderRadius: 4, padding: '2px 7px', fontSize: 11, fontWeight: 600 }}>
                          {k}: {val}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td style={C.td}><span style={{ fontFamily: 'monospace', fontSize: 11 }}>{v.sku || '—'}</span></td>
                  <td style={C.td}><span style={{ fontFamily: 'monospace', fontSize: 11 }}>{v.barcode || '—'}</span></td>
                  <td style={C.td}><span style={{ fontWeight: 600 }}>{fmt(v.selling_price)}</span></td>
                  <td style={C.td}>{fmt(v.cost_price)}</td>
                  <td style={C.td}>
                    <span style={{ fontWeight: 600, color: parseInt(v.total_stock) > 0 ? '#2D6A4F' : '#A32D2D' }}>
                      {v.total_stock || 0}
                    </span>
                  </td>
                  <td style={C.td}><Badge color={v.is_active ? 'green' : 'gray'}>{v.is_active ? 'Active' : 'Archived'}</Badge></td>
                  <td style={C.td}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button style={C.btn} onClick={() => openEdit(v)}>Edit</button>
                      {v.is_active && <button style={{ ...C.btn, color: '#A32D2D', borderColor: '#F09595', fontSize: 11 }} onClick={() => archive(v)}>Archive</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit variant' : 'New variant'} onSave={save} saving={saving} width={560}>
        {/* Attributes */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: .3, marginBottom: 8 }}>
            Variant attributes *
          </div>
          {Object.entries(form.attributes).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span style={{ background: '#E6F1FB', color: '#185FA5', borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 600 }}>{k}: {v}</span>
              <button onClick={() => removeAttr(k)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#EF4444', fontSize: 16 }}>✕</button>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <input style={{ ...C.input, flex: 1 }} placeholder="Attribute (e.g. Size)" value={attrKey} onChange={e => setAttrKey(e.target.value)} onKeyDown={e => e.key === 'Enter' && addAttr()} />
            <input style={{ ...C.input, flex: 1 }} placeholder="Value (e.g. Large)" value={attrVal} onChange={e => setAttrVal(e.target.value)} onKeyDown={e => e.key === 'Enter' && addAttr()} />
            <button style={C.btnP} onClick={addAttr}>Add</button>
          </div>
          <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 4 }}>Common: Size, Colour, Weight, Pack size</div>
        </div>

        <Grid cols={2}>
          <Field label="SKU"><input style={C.input} value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} /></Field>
          <Field label="Barcode"><input style={C.input} value={form.barcode} onChange={e => setForm(f => ({ ...f, barcode: e.target.value }))} /></Field>
          <Field label="Selling price ($)"><input style={C.input} type="number" value={form.selling_price} onChange={e => setForm(f => ({ ...f, selling_price: e.target.value }))} /></Field>
          <Field label="Cost price ($)"><input style={C.input} type="number" value={form.cost_price} onChange={e => setForm(f => ({ ...f, cost_price: e.target.value }))} /></Field>
          <Field label="Wholesale price ($)"><input style={C.input} type="number" value={form.wholesale_price} onChange={e => setForm(f => ({ ...f, wholesale_price: e.target.value }))} /></Field>
          <Field label="Sort order"><input style={C.input} type="number" value={form.sort_order} onChange={e => setForm(f => ({ ...f, sort_order: parseInt(e.target.value) || 0 }))} /></Field>
          {!editing && (
            <>
              <Field label="Opening stock"><input style={C.input} type="number" value={openingStock} onChange={e => setOpeningStock(e.target.value)} placeholder="0" /></Field>
              <Field label="Location"><select style={C.select} value={openingLocation} onChange={e => setOpeningLocation(e.target.value)}>{locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>
            </>
          )}
        </Grid>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, cursor: 'pointer', marginTop: 4 }}>
          <input type="checkbox" checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} /> Active
        </label>
      </Modal>
    </div>
  );
}
