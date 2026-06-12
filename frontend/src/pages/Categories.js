import React, { useState, useEffect } from 'react';
import { categories as catsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, EmptyState } from '../components/UI';
import { useForm, FormField, Input } from '../hooks/useForm';
import toast from 'react-hot-toast';

const BLANK = { name: '', description: '', color: '#3B82F6' };

const categoryValidate = (vals) => {
  const errs = {};
  if (!vals.name) errs.name = 'Category name is required';
  return errs;
};

// Preset palette matching typical clean dashboard colors
const COLOR_PRESETS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#6B7280', '#111827'];

export default function Categories() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const { values: form, errors, touched, handleChange, handleBlur, handleSubmit,
          setValues, reset, getFieldError, isSubmitting } = useForm({
    initialValues: BLANK,
    validate: categoryValidate,
    onSubmit: async (vals) => {
      try {
        if (editing) { 
          await catsAPI.update(editing.id, vals); 
          toast.success('Category updated'); 
        } else { 
          await catsAPI.create(vals); 
          toast.success('Category created'); 
        }
        setShowModal(false); 
        load();
        if (selected?.id === editing?.id) setSelected(null); // Clear panel details if updating
      } catch (err) {
        toast.error('Something went wrong');
      }
    },
  });

  const load = () => {
    // Matches the schema response format ({ categories: [...] })
    catsAPI.list().then(r => setCategories(r.data.categories || []));
  };

  useEffect(() => { load(); }, []);

  // Filter clientside to reduce DB queries since categories are typically a smaller dataset
  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) || 
    (c.description && c.description.toLowerCase().includes(search.toLowerCase()))
  );

  const openEdit = (cat) => {
    setEditing(cat);
    setValues({ name: cat.name, description: cat.description || '', color: cat.color || '#3B82F6' });
    setShowModal(true);
  };

  const openNew = () => {
    setEditing(null);
    reset(BLANK);
    setShowModal(true);
  };

  const viewCategory = (cat) => {
    setSelected(cat);
  };

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* Main List Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <div>
            <h1 style={C.h1}>Categories</h1>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{categories.length} categories total</div>
          </div>
          {['owner', 'manager'].includes(user?.role) && (
            <button style={C.btnP} onClick={openNew}>+ Add category</button>
          )}
        </div>

        <div style={C.card}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', gap: 8, alignItems: 'center' }}>
            <input 
              style={{ ...C.input, width: 240 }} 
              placeholder="Search category name..." 
              value={search} 
              onChange={e => setSearch(e.target.value)} 
            />
          </div>

          <table style={C.tbl}>
            <thead>
              <tr>
                {['Color', 'Category Name', 'Description', 'Linked Products', 'Actions'].map(h => (
                  <th key={h} style={C.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredCategories.map(c => (
                <tr key={c.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}>
                    <div style={{ width: 14, height: 14, borderRadius: '50%', backgroundColor: c.color || '#9CA3AF' }} />
                  </td>
                  <td style={C.td}>
                    <div 
                      style={{ fontWeight: 600, cursor: 'pointer', color: '#1B3A6B' }} 
                      onClick={() => viewCategory(c)}
                    >
                      {c.name}
                    </div>
                  </td>
                  <td style={C.td}>
                    <div style={{ fontSize: 12, color: '#4B5563', maxWidth: 300, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {c.description || <span style={{ color: '#9CA3AF', italic: 'true' }}>— No description —</span>}
                    </div>
                  </td>
                  <td style={C.td}>
                    <Badge color="gray">{c._count?.products ?? 0} products</Badge>
                  </td>
                  <td style={C.td}>
                    {['owner', 'manager'].includes(user?.role) && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button style={C.btn} onClick={() => openEdit(c)}>Edit</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {!filteredCategories.length && (
                <tr>
                  <td colSpan={5}>
                    <EmptyState 
                      message="No categories found" 
                      action={['owner', 'manager'].includes(user?.role) ? '+ Add first category' : undefined} 
                      onAction={openNew} 
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Context Panel */}
      {selected && (
        <div style={{ width: 340, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: selected.color || '#9CA3AF' }} />
              <span style={{ fontWeight: 700, fontSize: 13, color: '#111827' }}>{selected.name}</span>
            </div>
            <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, fontSize: 12 }}>
            <div style={{ fontWeight: 700, color: '#374151', marginBottom: 6 }}>Meta Details</div>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #F5F5F5' }}>
              <span style={{ color: '#6B7280' }}>Category ID</span>
              <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{selected.id}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #F5F5F5' }}>
              <span style={{ color: '#6B7280' }}>Total Live Products</span>
              <span style={{ fontWeight: 600 }}>{selected._count?.products ?? 0} units</span>
            </div>
            
            <div style={{ marginTop: 16 }}>
              <div style={{ fontWeight: 700, color: '#374151', marginBottom: 4 }}>Description</div>
              <div style={{ color: '#4B5563', lineHeight: 1.5, background: '#F9FAFB', padding: 10, borderRadius: 6, border: '1px solid #E5E7EB' }}>
                {selected.description || 'No long-form text provided for this product segment.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Creation/Edit Modal */}
      <Modal 
        open={showModal} 
        onClose={() => setShowModal(false)} 
        title={editing ? 'Edit category' : 'New category'} 
        onSave={handleSubmit} 
        saving={isSubmitting} 
        width={480}
      >
        <Grid cols={1}>
          <Field label="Category name *">
            <Input 
              name="name" 
              value={form.name} 
              onChange={handleChange} 
              onBlur={handleBlur} 
              error={getFieldError('name')} 
            />
            {getFieldError('name') && (
              <div style={{ fontSize: 11, color: '#A32D2D', marginTop: 3 }}>⚠ {getFieldError('name')}</div>
            )}
          </Field>

          <Field label="Description">
            <textarea 
              style={{ ...C.input, minHeight: 80, resize: 'vertical' }} 
              name="description" 
              value={form.description} 
              onChange={handleChange} 
            />
          </Field>

          <Field label="Theme Color Identifier">
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 4 }}>
              {COLOR_PRESETS.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValues({ ...form, color })}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    backgroundColor: color,
                    border: form.color === color ? '3px solid #111827' : '1px solid #E5E7EB',
                    cursor: 'pointer',
                    transition: 'all 0.1s ease'
                  }}
                />
              ))}
              <input 
                type="color" 
                name="color" 
                value={form.color} 
                onChange={handleChange} 
                style={{ width: 34, height: 30, border: '1px solid #E5E7EB', padding: 0, cursor: 'pointer', borderRadius: 4 }} 
              />
            </div>
          </Field>
        </Grid>
      </Modal>
    </div>
  );
}