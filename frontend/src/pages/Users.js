import React, { useState, useEffect } from 'react';
import { users as usersAPI } from '../utils/api';
import { C, Modal, Field, Grid, Badge, statusBadge, fmtDateTime, Tabs, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

export default function Users() {
  const [userList, setUserList] = useState([]);
  const [activity, setActivity] = useState([]);
  const [tab, setTab] = useState('users');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'cashier', pin: '', is_active: true });
  const [saving, setSaving] = useState(false);

  const load = () => {
    usersAPI.list().then(r => setUserList(r.data.users || [])).catch(() => {});
    usersAPI.activity().then(r => setActivity(r.data.activity || [])).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const openEdit = (u) => { setEditing(u); setForm({ name: u.name, email: u.email, password: '', role: u.role, pin: u.pin || '', is_active: u.is_active }); setShowModal(true); };
  const openNew = () => { setEditing(null); setForm({ name: '', email: '', password: '', role: 'cashier', pin: '', is_active: true }); setShowModal(true); };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) await usersAPI.update(editing.id, form);
      else await usersAPI.create(form);
      toast.success(editing ? 'User updated' : 'User created'); setShowModal(false); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
    finally { setSaving(false); }
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const ROLE_COLORS = { owner: 'purple', manager: 'blue', cashier: 'teal', warehouse: 'amber' };

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <h1 style={C.h1}>Users</h1>
        <button style={C.btnP} onClick={openNew}>+ Add user</button>
      </div>
      <Tabs tabs={[{ key: 'users', label: 'Users', count: userList.length }, { key: 'activity', label: 'Activity log' }]} active={tab} onChange={setTab} />

      {tab === 'users' && (
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['Name', 'Email', 'Role', 'PIN', 'Last login', 'Status', 'Action'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {userList.map(u => (
                <tr key={u.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}><span style={{ fontWeight: 700 }}>{u.name}</span></td>
                  <td style={C.td}><span style={{ fontSize: 12, color: '#6B7280' }}>{u.email}</span></td>
                  <td style={C.td}><Badge color={ROLE_COLORS[u.role] || 'gray'}>{u.role}</Badge></td>
                  <td style={C.td}><Badge color={u.has_pin ? 'green' : 'gray'}>{u.has_pin ? 'Set' : 'Not set'}</Badge></td>
                  <td style={C.td}><span style={{ fontSize: 11, color: '#9CA3AF' }}>{u.last_login ? fmtDateTime(u.last_login) : 'Never'}</span></td>
                  <td style={C.td}><Badge color={u.is_active ? 'green' : 'gray'}>{u.is_active ? 'Active' : 'Disabled'}</Badge></td>
                  <td style={C.td}><button style={C.btn} onClick={() => openEdit(u)}>Edit</button></td>
                </tr>
              ))}
              {!userList.length && <tr><td colSpan={7}><EmptyState message="No users yet" /></td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'activity' && (
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['User', 'Action', 'Type', 'Date'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {activity.map(a => (
                <tr key={a.id} style={{ borderBottom: '1px solid #F0F2F5' }}>
                  <td style={C.td}><span style={{ fontWeight: 600 }}>{a.user_name || '—'}</span></td>
                  <td style={C.td}>{a.action}</td>
                  <td style={C.td}>{a.entity_type ? <Badge color="gray">{a.entity_type}</Badge> : '—'}</td>
                  <td style={C.td}><span style={{ fontSize: 11, color: '#9CA3AF' }}>{fmtDateTime(a.created_at)}</span></td>
                </tr>
              ))}
              {!activity.length && <tr><td colSpan={4}><EmptyState message="No activity logged yet" /></td></tr>}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit user' : 'New user'} onSave={save} saving={saving} width={480}>
        <Grid cols={2}>
          <Field label="Full name *" col="1 / -1"><input style={C.input} value={form.name} onChange={f('name')} /></Field>
          <Field label="Email *"><input style={C.input} type="email" value={form.email} onChange={f('email')} disabled={!!editing} /></Field>
          <Field label={editing ? 'New password (leave blank to keep)' : 'Password *'}><input style={C.input} type="password" value={form.password} onChange={f('password')} /></Field>
          <Field label="Role"><select style={C.select} value={form.role} onChange={f('role')}>{['cashier','warehouse','manager','owner'].map(r => <option key={r}>{r}</option>)}</select></Field>
          <Field label="PIN (for POS login)"><input style={C.input} type="text" value={form.pin} onChange={f('pin')} maxLength={10} placeholder="4-digit PIN" /></Field>
          {editing && <Field label="Active"><label style={{ display: 'flex', gap: 7, alignItems: 'center', fontSize: 13, cursor: 'pointer' }}><input type="checkbox" checked={form.is_active} onChange={f('is_active')} />Account active</label></Field>}
        </Grid>
        <div style={{ marginTop: 10, fontSize: 11, color: '#6B7280', background: '#F4F6F9', padding: '8px 12px', borderRadius: 6 }}>
          <strong>Role guide:</strong> Cashier = POS only. Warehouse = stock only. Manager = everything except user admin. Owner = full access.
        </div>
      </Modal>
    </div>
  );
}
