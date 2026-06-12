import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { products as productsAPI, categories as catsAPI, locations as locsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, statusBadge, fmt, fmtDateTime, SearchBar, Tabs, EmptyState } from '../components/UI';
import { useForm, validators, FormField, Input } from '../hooks/useForm';
import { VirtualList } from '../components/VirtualList';
import { TableSkeleton } from '../components/Skeletons';
import toast from 'react-hot-toast';

const BLANK = { name: '', sku: '', barcode: '', description: '', category_id: '', unit_of_measure: 'unit', cost_price: '', selling_price: '', wholesale_price: '', min_stock_level: 0, max_stock_level: 0, reorder_point: 0, track_expiry: false, allow_price_override: true, is_active: true, notes: '', opening_stock: '', location_id: '' };

const productValidate = (vals) => {
  const errs = {};
  if (!vals.name) errs.name = 'Product name is required';
  if (vals.selling_price !== '' && parseFloat(vals.selling_price) < 0) errs.selling_price = 'Price cannot be negative';
  if (vals.cost_price !== '' && parseFloat(vals.cost_price) < 0) errs.cost_price = 'Cost cannot be negative';
  return errs;
};

export default function Products() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [movements, setMovements] = useState([]);
  const [movLoading, setMovLoading] = useState(false);
  const [detailTab, setDetailTab] = useState('info');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const { values: form, errors, touched, handleChange, handleBlur, handleSubmit,
          setValue, setValues, reset, getFieldError, isSubmitting } = useForm({
    initialValues: BLANK,
    validate: productValidate,
    onSubmit: async (vals) => {
      if (editing) { await productsAPI.update(editing.id, vals); toast.success('Product updated'); }
      else { await productsAPI.create({ ...vals, location_id: vals.location_id || locations[0]?.id }); toast.success('Product created'); }
      setShowModal(false); load();
    },
  });

  const load = () => {
    productsAPI.list({ search, category_id: catFilter, low_stock: lowStockOnly ? 'true' : undefined }).then(r => setProducts(r.data.products || []));
    catsAPI.list().then(r => setCategories(r.data.categories || []));
    locsAPI.list().then(r => { setLocations(r.data.locations || []); });
  };
  useEffect(() => { load(); }, [search, catFilter, lowStockOnly]);

  const openEdit = (prod) => {
    setEditing(prod);
    setValues({ ...BLANK, ...prod, opening_stock: '' });
    setShowModal(true);
  };

  const openNew = () => {
    setEditing(null);
    reset({ ...BLANK, location_id: locations[0]?.id || '' });
    setShowModal(true);
  };

  const archive = async (id) => {
    if (!window.confirm('Archive this product?')) return;
    await productsAPI.delete(id); toast.success('Archived'); load();
  };

  const viewProduct = async (prod) => {
    setSelected(prod); setDetailTab('info'); setMovements([]);
    const full = await productsAPI.get(prod.id).catch(() => ({ data: prod }));
    setSelected(full.data);
  };

  const loadMovements = async () => {
    if (movements.length) return;
    setMovLoading(true);
    const res = await productsAPI.movements(selected.id).catch(() => ({ data: { movements: [] } }));
    setMovements(res.data.movements || []);
    setMovLoading(false);
  };

  useEffect(() => { if (selected && detailTab === 'movements') loadMovements(); }, [detailTab]);

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* List */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <div>
            <h1 style={C.h1}>Products</h1>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{products.length} products</div>
          </div>
          {['owner','manager'].includes(user?.role) && <button style={C.btnP} onClick={openNew}>+ Add product</button>}
        </div>
        <div style={C.card}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input style={{ ...C.input, width: 200 }} placeholder="Search name, SKU, barcode..." value={search} onChange={e => setSearch(e.target.value)} />
            <select style={{ ...C.select, width: 160 }} value={catFilter} onChange={e => setCatFilter(e.target.value)}>
              <option value="">All categories</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <label style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 12, cursor: 'pointer', color: '#6B7280' }}>
              <input type="checkbox" checked={lowStockOnly} onChange={e => setLowStockOnly(e.target.checked)} />Low stock only
            </label>
          </div>
          <table style={C.tbl}>
            <thead><tr>
              {['Name', 'SKU / Barcode', 'Category', 'Price', 'Cost', 'Stock', 'Actions'].map(h => <th key={h} style={C.th}>{h}</th>)}
            </tr></thead>
            <tbody>
              {products.map(p => {
                const stock = parseInt(p.total_stock) || 0;
                const isLow = p.min_stock_level > 0 && stock <= p.min_stock_level;
                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                    <td style={C.td}><div style={{ fontWeight: 600, cursor: 'pointer', color: '#1B3A6B' }} onClick={() => viewProduct(p)}>{p.name}</div>{p.description && <div style={{ fontSize: 11, color: '#9CA3AF', marginTop: 2 }}>{p.description.slice(0, 50)}</div>}</td>
                    <td style={C.td}><div style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.sku || '—'}</div>{p.barcode && <div style={{ fontFamily: 'monospace', fontSize: 11, color: '#9CA3AF' }}>{p.barcode}</div>}</td>
                    <td style={C.td}><Badge color="gray">{p.category_name || 'Uncategorized'}</Badge></td>
                    <td style={C.td}><div style={{ fontWeight: 700 }}>{fmt(p.selling_price)}</div>{p.wholesale_price > 0 && <div style={{ fontSize: 10, color: '#6B7280' }}>WS: {fmt(p.wholesale_price)}</div>}</td>
                    <td style={C.td}>{fmt(p.cost_price)}</td>
                    <td style={C.td}><Badge color={stock <= 0 ? 'red' : isLow ? 'amber' : 'green'}>{stock} {p.unit_of_measure}</Badge></td>
                    <td style={C.td}>
                      {['owner','manager'].includes(user?.role) && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button style={C.btn} onClick={() => openEdit(p)}>Edit</button>
                          <button style={{ ...C.btn, fontSize: 10, color: '#185FA5', borderColor: '#93C5FD' }} onClick={() => navigate(`/products/${p.id}/variants`)}>Variants</button>
                          <button style={{ ...C.btn, color: '#A32D2D', borderColor: '#F09595' }} onClick={() => archive(p.id)}>Archive</button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!products.length && <tr><td colSpan={7}><EmptyState message="No products found" action={['owner','manager'].includes(user?.role) ? '+ Add first product' : undefined} onAction={openNew} /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div style={{ width: 340, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13, color: '#111827' }}>{selected.name}</span>
            <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
          </div>
          <Tabs tabs={[{ key: 'info', label: 'Info' }, { key: 'stock', label: 'Stock' }, { key: 'movements', label: 'History' }]} active={detailTab} onChange={setDetailTab} />
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px 16px' }}>
            {detailTab === 'info' && (
              <div style={{ fontSize: 12 }}>
                {[['SKU', selected.sku], ['Barcode', selected.barcode], ['Category', selected.category_name], ['Unit', selected.unit_of_measure], ['Selling price', fmt(selected.selling_price)], ['Cost price', fmt(selected.cost_price)], ['Wholesale price', fmt(selected.wholesale_price)], ['Reorder point', selected.reorder_point], ['Min stock', selected.min_stock_level], ['Track expiry', selected.track_expiry ? 'Yes' : 'No']].map(([k, v]) => v != null && v !== '' && v !== '0' ? (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #F5F5F5' }}>
                    <span style={{ color: '#6B7280' }}>{k}</span>
                    <span style={{ fontWeight: 600 }}>{v || '—'}</span>
                  </div>
                ) : null)}
              </div>
            )}
            {detailTab === 'stock' && (
              <div>
                {(selected.stock_by_location || []).map(s => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F5F5F5', fontSize: 12 }}>
                    <span style={{ color: '#6B7280' }}>{s.location_name}</span>
                    <Badge color={s.quantity <= 0 ? 'red' : 'green'}>{s.quantity} units</Badge>
                  </div>
                ))}
                {(selected.batches || []).length > 0 && (
                  <>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', margin: '10px 0 6px' }}>Batches</div>
                    {selected.batches.map(b => (
                      <div key={b.id} style={{ padding: '8px 0', borderBottom: '1px solid #F5F5F5', fontSize: 12 }}>
                        <div style={{ fontWeight: 600 }}>{b.batch_number}</div>
                        <div style={{ color: '#6B7280' }}>Qty: {b.quantity} · Expires: {b.expiry_date ? new Date(b.expiry_date).toLocaleDateString() : '—'}</div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
            {detailTab === 'movements' && (
              <div>
                {movLoading && <div style={{ textAlign: 'center', color: '#6B7280', padding: 20 }}>Loading...</div>}
                {!movLoading && movements.map(m => (
                  <div key={m.id} style={{ padding: '8px 0', borderBottom: '1px solid #F5F5F5', fontSize: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Badge color={m.type.includes('out') || m.type === 'sale' || m.type === 'waste' ? 'red' : 'green'}>{m.type}</Badge>
                      <span style={{ fontWeight: 700, color: m.quantity < 0 ? '#A32D2D' : '#2D6A4F' }}>{m.quantity > 0 ? '+' : ''}{m.quantity}</span>
                    </div>
                    <div style={{ color: '#6B7280', marginTop: 3 }}>{m.location_name} · {fmtDateTime(m.created_at)}</div>
                    {m.notes && <div style={{ color: '#9CA3AF', fontSize: 11 }}>{m.notes}</div>}
                    <div style={{ color: '#9CA3AF', fontSize: 11 }}>Balance after: {m.balance_after}</div>
                  </div>
                ))}
                {!movLoading && !movements.length && <EmptyState message="No movement history" />}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit product' : 'New product'} onSave={handleSubmit} saving={isSubmitting} width={620}>
        <Grid cols={2}>
          <Field label="Product name *">
            <Input name="name" value={form.name} onChange={handleChange} onBlur={handleBlur} error={getFieldError('name')} />
            {getFieldError('name') && <div style={{ fontSize: 11, color: '#A32D2D', marginTop: 3 }}>⚠ {getFieldError('name')}</div>}
          </Field>
          <Field label="Category"><select style={C.select} name="category_id" value={form.category_id} onChange={handleChange}><option value="">— None —</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
          <Field label="SKU"><Input name="sku" value={form.sku} onChange={handleChange} /></Field>
          <Field label="Barcode"><Input name="barcode" value={form.barcode} onChange={handleChange} /></Field>
          <Field label="Selling price ($)">
            <Input name="selling_price" type="number" value={form.selling_price} onChange={handleChange} onBlur={handleBlur} error={getFieldError('selling_price')} />
            {getFieldError('selling_price') && <div style={{ fontSize: 11, color: '#A32D2D', marginTop: 3 }}>⚠ {getFieldError('selling_price')}</div>}
          </Field>
          <Field label="Cost price ($)">
            <Input name="cost_price" type="number" value={form.cost_price} onChange={handleChange} onBlur={handleBlur} error={getFieldError('cost_price')} />
            {getFieldError('cost_price') && <div style={{ fontSize: 11, color: '#A32D2D', marginTop: 3 }}>⚠ {getFieldError('cost_price')}</div>}
          </Field>
          <Field label="Wholesale price ($)"><Input name="wholesale_price" type="number" value={form.wholesale_price} onChange={handleChange} /></Field>
          <Field label="Unit of measure"><select style={C.select} name="unit_of_measure" value={form.unit_of_measure} onChange={handleChange}>{['unit','kg','g','liter','ml','box','dozen','pair','set','meter'].map(u => <option key={u}>{u}</option>)}</select></Field>
          <Field label="Min stock level"><Input name="min_stock_level" type="number" value={form.min_stock_level} onChange={handleChange} /></Field>
          <Field label="Reorder point"><Input name="reorder_point" type="number" value={form.reorder_point} onChange={handleChange} /></Field>
          {!editing && <Field label="Opening stock (qty)"><Input name="opening_stock" type="number" value={form.opening_stock} onChange={handleChange} placeholder="0" /></Field>}
          {!editing && <Field label="Opening stock location"><select style={C.select} name="location_id" value={form.location_id} onChange={handleChange}>{locations.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}</select></Field>}
          <Field label="Notes" col="1 / -1"><textarea style={{ ...C.input, minHeight: 60, resize: 'vertical' }} name="notes" value={form.notes} onChange={handleChange} /></Field>
          <Field label="" col="1 / -1">
            <div style={{ display: 'flex', gap: 16 }}>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}><input type="checkbox" name="track_expiry" checked={form.track_expiry} onChange={handleChange} />Track expiry dates</label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}><input type="checkbox" name="allow_price_override" checked={form.allow_price_override} onChange={handleChange} />Allow POS price override</label>
              {editing && <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}><input type="checkbox" name="is_active" checked={form.is_active} onChange={handleChange} />Active</label>}
            </div>
          </Field>
        </Grid>
      </Modal>
    </div>
  );
}
