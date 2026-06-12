import React, { useState, useEffect } from 'react';
import { tasks as tasksAPI, users as usersAPI, projects as projAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, statusBadge, fmtDate, fmtDateTime, Tabs, EmptyState } from '../components/UI';
import toast from 'react-hot-toast';

const BLANK = { title: '', description: '', category: 'other', priority: 'medium', assignee_id: '', due_date: '', project_id: '', notes: '' };

export default function Tasks() {
  const { user } = useAuth();
  const [taskList, setTaskList] = useState([]);
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);

  const load = () => {
    tasksAPI.list({ status: statusFilter === 'all' ? undefined : statusFilter, priority: priorityFilter, assignee_id: assigneeFilter }).then(r => setTaskList(r.data.tasks || []));
    usersAPI.list().then(r => setUsers(r.data.users || [])).catch(() => {});
    projAPI.list().then(r => setProjects(r.data.projects || [])).catch(() => {});
  };
  useEffect(() => { load(); }, [statusFilter, priorityFilter, assigneeFilter]);

  const viewTask = (task) => {
    setSelected(task);
    tasksAPI.comments(task.id).then(r => setComments(r.data.comments || []));
  };

  const openEdit = (task) => { setEditing(task); setForm({ ...BLANK, ...task }); setShowModal(true); };
  const openNew = () => { setEditing(null); setForm({ ...BLANK, assignee_id: user.id }); setShowModal(true); };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) await tasksAPI.update(editing.id, form);
      else await tasksAPI.create(form);
      toast.success(editing ? 'Updated' : 'Task created'); setShowModal(false); load();
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (task, newStatus) => {
    await tasksAPI.update(task.id, { ...task, status: newStatus });
    toast.success('Status updated'); load();
    if (selected?.id === task.id) setSelected({ ...task, status: newStatus });
  };

  const submitComment = async () => {
    if (!newComment.trim()) return;
    await tasksAPI.addComment(selected.id, { comment: newComment });
    setNewComment('');
    tasksAPI.comments(selected.id).then(r => setComments(r.data.comments || []));
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const STATUSES = ['not_started', 'in_progress', 'blocked', 'completed', 'cancelled'];
  const counts = {};
  STATUSES.forEach(s => { counts[s] = taskList.filter(t => t.status === s).length; });

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <h1 style={C.h1}>Tasks</h1>
          <button style={C.btnP} onClick={openNew}>+ New task</button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <select style={{ ...C.select, width: 140 }} value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            {['critical','high','medium','low'].map(p => <option key={p}>{p}</option>)}
          </select>
          <select style={{ ...C.select, width: 160 }} value={assigneeFilter} onChange={e => setAssigneeFilter(e.target.value)}>
            <option value="">All assignees</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <Tabs tabs={[{ key: 'all', label: 'All', count: taskList.length }, { key: 'not_started', label: 'Not started', count: counts.not_started }, { key: 'in_progress', label: 'In progress', count: counts.in_progress }, { key: 'blocked', label: 'Blocked', count: counts.blocked }, { key: 'completed', label: 'Done', count: counts.completed }]} active={statusFilter} onChange={setStatusFilter} />
        <div style={C.card}>
          <table style={C.tbl}>
            <thead><tr>{['Task', 'Project', 'Priority', 'Assignee', 'Due', 'Status', 'Actions'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {taskList.map(t => (
                <tr key={t.id} style={{ borderBottom: '1px solid #F0F2F5', cursor: 'pointer' }} onClick={() => viewTask(t)}>
                  <td style={C.td}>
                    <div style={{ fontWeight: 600 }}>{t.title}</div>
                    {t.description && <div style={{ fontSize: 11, color: '#9CA3AF' }}>{t.description.slice(0, 55)}</div>}
                  </td>
                  <td style={C.td}>{t.project_name ? <Badge color="purple">{t.project_name}</Badge> : <span style={{ color: '#9CA3AF', fontSize: 12 }}>—</span>}</td>
                  <td style={C.td}><Badge color={statusBadge(t.priority)}>{t.priority}</Badge></td>
                  <td style={C.td}>{t.assignee_name || <span style={{ color: '#9CA3AF', fontSize: 12 }}>Unassigned</span>}</td>
                  <td style={C.td}><span style={{ fontSize: 12, color: t.due_date && new Date(t.due_date) < new Date() && t.status !== 'completed' ? '#A32D2D' : '#6B7280' }}>{t.due_date ? fmtDate(t.due_date) : '—'}</span></td>
                  <td style={C.td}><Badge color={statusBadge(t.status)}>{t.status.replace('_', ' ')}</Badge></td>
                  <td style={C.td} onClick={e => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {t.status !== 'completed' && <button style={{ ...C.btn, fontSize: 10, color: '#2D6A4F', borderColor: '#6EE7B7' }} onClick={() => updateStatus(t, 'completed')}>Done</button>}
                      <button style={C.btn} onClick={() => openEdit(t)}>Edit</button>
                    </div>
                  </td>
                </tr>
              ))}
              {!taskList.length && <tr><td colSpan={7}><EmptyState message="No tasks found" action="+ Create task" onAction={openNew} /></td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {/* Task detail panel */}
      {selected && (
        <div style={{ width: 360, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1, marginRight: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{selected.title}</div>
              <div style={{ display: 'flex', gap: 4 }}>
                <Badge color={statusBadge(selected.priority)}>{selected.priority}</Badge>
                <Badge color={statusBadge(selected.status)}>{selected.status?.replace('_', ' ')}</Badge>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button style={C.btn} onClick={() => openEdit(selected)}>Edit</button>
              <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
            </div>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 16, fontSize: 12 }}>
            {selected.description && <div style={{ marginBottom: 12, color: '#374151', lineHeight: 1.5 }}>{selected.description}</div>}
            {[['Assignee', selected.assignee_name || 'Unassigned'], ['Project', selected.project_name || '—'], ['Due date', selected.due_date ? fmtDate(selected.due_date) : '—'], ['Category', selected.category]].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #F5F5F5' }}>
                <span style={{ color: '#6B7280' }}>{k}</span><span style={{ fontWeight: 600 }}>{v}</span>
              </div>
            ))}
            {selected.blocked_reason && (
              <div style={{ background: '#FCEBEB', borderRadius: 7, padding: '8px 10px', marginTop: 8, fontSize: 11, color: '#A32D2D' }}>⚠ Blocked: {selected.blocked_reason}</div>
            )}
            <div style={{ fontWeight: 700, margin: '14px 0 8px', fontSize: 13 }}>Comments ({comments.length})</div>
            {comments.map(c => (
              <div key={c.id} style={{ padding: '7px 0', borderBottom: '1px solid #F5F5F5' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                  <span style={{ fontWeight: 600, fontSize: 11 }}>{c.user_name}</span>
                  <span style={{ fontSize: 10, color: '#9CA3AF' }}>{fmtDateTime(c.created_at)}</span>
                </div>
                <div style={{ color: '#374151', lineHeight: 1.4 }}>{c.comment}</div>
              </div>
            ))}
          </div>
          <div style={{ padding: 10, borderTop: '1px solid #E8ECF0', display: 'flex', gap: 7 }}>
            <input style={{ ...C.input, flex: 1 }} placeholder="Add comment..." value={newComment} onChange={e => setNewComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && submitComment()} />
            <button style={C.btnP} onClick={submitComment}>Post</button>
          </div>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit task' : 'New task'} onSave={save} saving={saving} width={520}>
        <Grid cols={2}>
          <Field label="Title *" col="1 / -1"><input style={C.input} value={form.title} onChange={f('title')} /></Field>
          <Field label="Priority"><select style={C.select} value={form.priority} onChange={f('priority')}>{['critical','high','medium','low'].map(p => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Status"><select style={C.select} value={form.status} onChange={f('status')}>{['not_started','in_progress','blocked','completed','cancelled'].map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Assignee"><select style={C.select} value={form.assignee_id} onChange={f('assignee_id')}><option value="">— Select —</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
          <Field label="Due date"><input style={C.input} type="date" value={form.due_date} onChange={f('due_date')} /></Field>
          <Field label="Project"><select style={C.select} value={form.project_id} onChange={f('project_id')}><option value="">— None —</option>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Category"><select style={C.select} value={form.category} onChange={f('category')}>{['other','delivery','maintenance','admin','purchase','quality','hr','finance'].map(c => <option key={c}>{c}</option>)}</select></Field>
          {form.status === 'blocked' && <Field label="Blocked reason" col="1 / -1"><input style={C.input} value={form.blocked_reason || ''} onChange={f('blocked_reason')} /></Field>}
          <Field label="Description" col="1 / -1"><textarea style={{ ...C.input, minHeight: 60 }} value={form.description} onChange={f('description')} /></Field>
        </Grid>
      </Modal>
    </div>
  );
}
