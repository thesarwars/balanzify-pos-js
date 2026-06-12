import React, { useState, useEffect } from 'react';
import { projects as projAPI, tasks as tasksAPI, users as usersAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { C, Modal, Field, Grid, Badge, statusBadge, fmtDate, Tabs, EmptyState, ProgressBar } from '../components/UI';
import toast from 'react-hot-toast';

const PBLANK = { name: '', description: '', category: '', owner_id: '', start_date: '', target_date: '', budget: 0, notes: '' };

export function Projects() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [selected, setSelected] = useState(null);
  const [milestones, setMilestones] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(PBLANK);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState('milestones');
  const [showMSModal, setShowMSModal] = useState(false);
  const [msForm, setMsForm] = useState({ name: '', description: '', due_date: '', owner_id: '' });
  const [statusFilter, setStatusFilter] = useState('');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', assignee_id: '', due_date: '' });

  const load = () => {
    projAPI.list({ status: statusFilter }).then(r => setProjects(r.data.projects || []));
    usersAPI.list().then(r => setUsers(r.data.users || [])).catch(() => {});
  };
  useEffect(() => { load(); }, [statusFilter]);

  const viewProject = async (proj) => {
    setSelected(proj); setTab('milestones');
    projAPI.milestones(proj.id).then(r => setMilestones(r.data.milestones || []));
    tasksAPI.list({ project_id: proj.id, limit: 50 }).then(r => setTasks(r.data.tasks || []));
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) await projAPI.update(editing.id, form);
      else await projAPI.create(form);
      toast.success(editing ? 'Updated' : 'Project created'); setShowModal(false); load();
    } catch { toast.error('Failed'); }
    finally { setSaving(false); }
  };

  const addMilestone = async () => {
    await projAPI.addMilestone(selected.id, { ...msForm, owner_id: msForm.owner_id || user.id });
    toast.success('Milestone added'); setShowMSModal(false);
    projAPI.milestones(selected.id).then(r => setMilestones(r.data.milestones || []));
  };

  const completeMilestone = async (ms) => {
    await projAPI.updateMilestone(ms.id, { ...ms, status: 'completed' });
    toast.success('Milestone completed');
    projAPI.milestones(selected.id).then(r => setMilestones(r.data.milestones || []));
  };

  const addTask = async () => {
    await tasksAPI.create({ ...taskForm, project_id: selected.id, assignee_id: taskForm.assignee_id || user.id });
    toast.success('Task created'); setShowTaskModal(false);
    tasksAPI.list({ project_id: selected.id }).then(r => setTasks(r.data.tasks || []));
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 20 }}>
        <div style={C.hdr}>
          <h1 style={C.h1}>Projects</h1>
          {['owner','manager'].includes(user?.role) && <button style={C.btnP} onClick={() => { setEditing(null); setForm(PBLANK); setShowModal(true); }}>+ New project</button>}
        </div>
        <Tabs tabs={[{ key: '', label: 'All' }, { key: 'planning', label: 'Planning' }, { key: 'active', label: 'Active' }, { key: 'on_hold', label: 'On hold' }, { key: 'completed', label: 'Completed' }]} active={statusFilter} onChange={setStatusFilter} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {projects.map(proj => {
            const pct = proj.total_tasks > 0 ? Math.round(parseInt(proj.completed_tasks) / parseInt(proj.total_tasks) * 100) : 0;
            return (
              <div key={proj.id} style={{ background: '#fff', border: '1px solid #E8ECF0', borderRadius: 10, padding: 16, cursor: 'pointer' }}
                onClick={() => viewProject(proj)}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.08)'; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#111827', flex: 1 }}>{proj.name}</div>
                  <Badge color={statusBadge(proj.status)}>{proj.status}</Badge>
                </div>
                {proj.description && <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 10 }}>{proj.description.slice(0, 80)}{proj.description.length > 80 ? '...' : ''}</div>}
                <div style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#6B7280', marginBottom: 4 }}><span>Progress</span><span>{pct}%</span></div>
                  <ProgressBar pct={pct} color={pct === 100 ? '#2D6A4F' : '#1B3A6B'} />
                </div>
                <div style={{ display: 'flex', gap: 10, fontSize: 11, color: '#9CA3AF' }}>
                  <span>📋 {proj.total_milestones} milestones</span>
                  <span>✓ {proj.completed_tasks}/{proj.total_tasks} tasks</span>
                  {proj.target_date && <span>📅 {fmtDate(proj.target_date)}</span>}
                </div>
              </div>
            );
          })}
          {!projects.length && <EmptyState message="No projects yet" action="+ Create first project" onAction={() => { setEditing(null); setForm(PBLANK); setShowModal(true); }} />}
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div style={{ width: 380, borderLeft: '1px solid #E8ECF0', background: '#fff', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><div style={{ fontWeight: 700, fontSize: 13 }}>{selected.name}</div><Badge color={statusBadge(selected.status)}>{selected.status}</Badge></div>
            <div style={{ display: 'flex', gap: 6 }}>
              {['owner','manager'].includes(user?.role) && <button style={C.btn} onClick={() => { setEditing(selected); setForm({ ...PBLANK, ...selected }); setShowModal(true); }}>Edit</button>}
              <button style={{ ...C.btn, padding: '3px 8px' }} onClick={() => setSelected(null)}>✕</button>
            </div>
          </div>
          <div style={{ padding: '6px 12px', borderBottom: '1px solid #E8ECF0' }}>
            <Tabs tabs={[{ key: 'milestones', label: 'Milestones', count: milestones.length }, { key: 'tasks', label: 'Tasks', count: tasks.length }]} active={tab} onChange={setTab} />
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
            {tab === 'milestones' && (
              <>
                <button style={{ ...C.btnP, width: '100%', marginBottom: 10, justifyContent: 'center' }} onClick={() => setShowMSModal(true)}>+ Add milestone</button>
                {milestones.map(ms => (
                  <div key={ms.id} style={{ border: '1px solid #E8ECF0', borderRadius: 8, padding: 10, marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{ms.name}</span>
                      <Badge color={statusBadge(ms.status)}>{ms.status}</Badge>
                    </div>
                    <div style={{ fontSize: 11, color: '#6B7280', marginBottom: 6 }}>
                      {ms.completed_tasks}/{ms.total_tasks} tasks {ms.due_date ? `· Due ${fmtDate(ms.due_date)}` : ''}
                    </div>
                    {ms.total_tasks > 0 && <ProgressBar pct={ms.total_tasks > 0 ? parseInt(ms.completed_tasks) / parseInt(ms.total_tasks) * 100 : 0} height={4} />}
                    {ms.status !== 'completed' && (
                      <button style={{ ...C.btn, marginTop: 6, fontSize: 11, color: '#2D6A4F', borderColor: '#6EE7B7' }} onClick={() => completeMilestone(ms)}>Mark complete</button>
                    )}
                  </div>
                ))}
                {!milestones.length && <EmptyState message="No milestones yet" />}
              </>
            )}
            {tab === 'tasks' && (
              <>
                <button style={{ ...C.btnP, width: '100%', marginBottom: 10, justifyContent: 'center' }} onClick={() => { setTaskForm({ title: '', description: '', priority: 'medium', assignee_id: '', due_date: '' }); setShowTaskModal(true); }}>+ Add task</button>
                {tasks.map(t => (
                  <div key={t.id} style={{ border: '1px solid #E8ECF0', borderRadius: 7, padding: '8px 10px', marginBottom: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <span style={{ fontWeight: 600, fontSize: 12 }}>{t.title}</span>
                      <Badge color={statusBadge(t.status)}>{t.status}</Badge>
                    </div>
                    <div style={{ fontSize: 11, color: '#6B7280', marginTop: 3 }}>
                      {t.assignee_name || 'Unassigned'} {t.due_date ? `· ${fmtDate(t.due_date)}` : ''} · <Badge color={statusBadge(t.priority)}>{t.priority}</Badge>
                    </div>
                  </div>
                ))}
                {!tasks.length && <EmptyState message="No tasks in this project" />}
              </>
            )}
          </div>
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editing ? 'Edit project' : 'New project'} onSave={save} saving={saving} width={540}>
        <Grid cols={2}>
          <Field label="Project name *" col="1 / -1"><input style={C.input} value={form.name} onChange={f('name')} /></Field>
          <Field label="Owner"><select style={C.select} value={form.owner_id} onChange={f('owner_id')}><option value="">— Select —</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
          <Field label="Status"><select style={C.select} value={form.status} onChange={f('status')}>{['planning','active','on_hold','completed','cancelled'].map(s => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Start date"><input style={C.input} type="date" value={form.start_date} onChange={f('start_date')} /></Field>
          <Field label="Target date"><input style={C.input} type="date" value={form.target_date} onChange={f('target_date')} /></Field>
          <Field label="Budget ($)"><input style={C.input} type="number" value={form.budget} onChange={f('budget')} /></Field>
          <Field label="Description" col="1 / -1"><textarea style={{ ...C.input, minHeight: 60 }} value={form.description} onChange={f('description')} /></Field>
        </Grid>
      </Modal>

      <Modal open={showMSModal} onClose={() => setShowMSModal(false)} title="Add milestone" onSave={addMilestone} saveLabel="Add">
        <Grid cols={2}>
          <Field label="Milestone name *" col="1 / -1"><input style={C.input} value={msForm.name} onChange={e => setMsForm(p => ({ ...p, name: e.target.value }))} /></Field>
          <Field label="Owner"><select style={C.select} value={msForm.owner_id} onChange={e => setMsForm(p => ({ ...p, owner_id: e.target.value }))}><option value="">— Select —</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
          <Field label="Due date"><input style={C.input} type="date" value={msForm.due_date} onChange={e => setMsForm(p => ({ ...p, due_date: e.target.value }))} /></Field>
          <Field label="Description" col="1 / -1"><textarea style={{ ...C.input, minHeight: 50 }} value={msForm.description} onChange={e => setMsForm(p => ({ ...p, description: e.target.value }))} /></Field>
        </Grid>
      </Modal>

      <Modal open={showTaskModal} onClose={() => setShowTaskModal(false)} title="Add task to project" onSave={addTask} saveLabel="Add task">
        <Grid cols={2}>
          <Field label="Title *" col="1 / -1"><input style={C.input} value={taskForm.title} onChange={e => setTaskForm(p => ({ ...p, title: e.target.value }))} /></Field>
          <Field label="Assignee"><select style={C.select} value={taskForm.assignee_id} onChange={e => setTaskForm(p => ({ ...p, assignee_id: e.target.value }))}><option value="">— Select —</option>{users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
          <Field label="Priority"><select style={C.select} value={taskForm.priority} onChange={e => setTaskForm(p => ({ ...p, priority: e.target.value }))}>{['critical','high','medium','low'].map(p => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Due date" col="1 / -1"><input style={C.input} type="date" value={taskForm.due_date} onChange={e => setTaskForm(p => ({ ...p, due_date: e.target.value }))} /></Field>
        </Grid>
      </Modal>
    </div>
  );
}

export default Projects;
