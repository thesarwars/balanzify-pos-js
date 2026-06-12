import React, { useState, useEffect } from 'react';
import { locations as locsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, EmptyState } from '../components/UI';
import { useForm, FormField, Input } from '../hooks/useForm';
import toast from 'react-hot-toast';

const BLANK = { name: '', type: 'warehouse', address: '', is_active: true };

const locationValidate = (vals) => {
  const errs = {};
  if (!vals.name) errs.name = 'Location name is required';
  if (!vals.type) errs.type = 'Location type is required';
  return errs;
};

const LOCATION_TYPES = [
  { value: 'warehouse', label: 'Warehouse' },
  { value: 'store', label: 'Retail Store' },
  { value: 'hq', label: 'Headquarters' },
  { value: 'virtual', label: 'Digital / Virtual Stock' }
];

export default function Locations() {
  const { user } = useAuth();
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);

  const { values: form, errors, touched, handleChange, handleBlur, handleSubmit,
          setValues, reset, getFieldError, isSubmitting } = useForm({
    initialValues: BLANK,
    validate: locationValidate,
    onSubmit: async (vals) => {
      try {
        if (editing) {
          // If you have a PUT endpoint set up similarly to products/categories
          await locsAPI.update(editing.id, vals);
          toast.success('Location updated');
        } else {
          await locsAPI.create(vals);
          toast.success('Location created');
        }
        setShowModal(false);
        load();
        if (selected?.id === editing?.id) setSelected(null);
      } catch (err) {
        toast.error('Failed to save location');
      }
    },
  });

  const load = () => {
    locsAPI.list().then(r => setLocations(r.data.locations || []));
  };

  useEffect(() => { load(); }, []);

  const filteredLocations = locations.filter(l =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    (l.address && l.address.toLowerCase().includes(search.toLowerCase())) ||
    l.type.toLowerCase().includes(search.toLowerCase())
  );

  const openEdit = (loc) => {
    setEditing(loc);
    setValues({
      name: loc.name,
      type: loc.type || 'warehouse',
      address: loc.address || '',
      is_active: loc.isActive ?? true
    });
    setShowModal(true);
  };

  const openNew = () => {
    setEditing(null);
    reset(BLANK);
    setShowModal(true);
  };

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* Main List Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <div>
            <h1 style={C.h1}>Locations</h1>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{locations.length} operational zones</div>
          </div>
          {['owner', 'manager'].includes(user?.role) && (
            <button style={C.btnP} onClick={openNew}>+ Add location</button>
          )}
        </div>

        <div style={C.card}>
          <div style={{ padding: '10px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', gap: 8, alignItems: 'center' }}>
            <input
              style={{ ...C.input, width: 240 }}
              placeholder="Search by name, type, address..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <table style={C.tbl}>
            <thead>
              <tr>
                {['Location Name', 'Type', 'Address', 'Status', 'Actions'].map(h => (
                  <th key={h} style={C.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredLocations.map(l => (
                <tr key={l.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}>
                    <div
                      style={{ fontWeight: 600, cursor: 'pointer', color: '#1B3A6B' }}
                      onClick={() => setSelected(l)}
                    >
                      {l.name}
                    </div>
                  </td>
                  <td style={C.td}>
                    <span style={{ textTransform: 'capitalize', fontSize: 12, fontWeight: 500, color: '#4B5563' }}>
                      {l.type}
                    </span>
                  </td>
                  <td style={C.td}>
                    <div style={{ fontSize: 12, color: '#6B7280', maxWidth: 250, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {l.address || <span style={{ color: '#9CA3AF', cubicBezier: 'true' }}>— No address listed —</span>}
                    </div>
                  </td>
                  <td style={C.td}>
                    <Badge color={l.isActive ? 'green' : 'gray'}>
                      {l.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td style={C.td}>
                    {['owner', 'manager'].includes(user?.role) && (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button style={C.btn} onClick={() => openEdit(l)}>Edit</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {!filteredLocations.length && (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      message="No locations found"
                      action={['owner', 'manager'].includes(user?.role) ? '+ Add first location' : undefined}
                      onAction={openNew}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Side Context Panel */}
      {selected && (
        <div style={{ width: 340, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, fontSize: 13, color: '#111827' }}>{selected.name}</span>
            <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: 16, fontSize: 12 }}>
            <div style={{ fontWeight: 700, color: '#374151', marginBottom: 6 }}>Facility Properties</div>

            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #F5F5F5' }}>
              <span style={{ color: '#6B7280' }}>Classification</span>
              <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{selected.type}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: '1px solid #F5F5F5' }}>
              <span style={{ color: '#6B7280' }}>System UUID</span>
              <span style={{ fontFamily: 'monospace', fontSize: 11 }}>{selected.id}</span>
            </div>

            <div style={{ marginTop: 16 }}>
              <div style={{ fontWeight: 700, color: '#374151', marginBottom: 4 }}>Physical Address</div>
              <div style={{ color: '#4B5563', lineHeight: 1.5, background: '#F9FAFB', padding: 10, borderRadius: 6, border: '1px solid #E5E7EB' }}>
                {selected.address || 'No physical address configured for this inventory destination.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Form */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? 'Edit location' : 'New location'}
        onSave={handleSubmit}
        saving={isSubmitting}
        width={480}
      >
        <Grid cols={1}>
          <Field label="Location name *">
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

          <Field label="Location Type *">
            <select style={C.select} name="type" value={form.type} onChange={handleChange}>
              {LOCATION_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </Field>

          <Field label="Physical Address / Description">
            <textarea
              style={{ ...C.input, minHeight: 70, resize: 'vertical' }}
              name="address"
              value={form.address}
              onChange={handleChange}
            />
          </Field>

          {editing && (
            <Field label="">
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, cursor: 'pointer', marginTop: 4 }}>
                <input
                  type="checkbox"
                  name="is_active"
                  checked={form.is_active}
                  onChange={handleChange}
                />
                Operational (Active)
              </label>
            </Field>
          )}
        </Grid>
      </Modal>
    </div>
  );
}