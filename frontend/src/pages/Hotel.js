/**
 * Hotel — Balanzify Hotel module. The front desk in one screen.
 * Signature: the Room Grid — every room a colored tile by status, the
 * property's heartbeat read at a glance. Tabs: Rooms / Reservations / Housekeeping.
 */
import React, { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { hotel } from '../utils/api';
import { T, C, fmt, Badge, Modal, Spinner, EmptyState, Tabs } from '../components/UI';

const STATUS = {
  available:  { c: T.green,  bg: T.greenLight, label: 'Available' },
  occupied:   { c: T.blue,   bg: T.blueLight,  label: 'Occupied' },
  dirty:      { c: T.amber,  bg: T.amberLight, label: 'Dirty' },
  maintenance:{ c: T.red,    bg: T.redLight,   label: 'Maintenance' },
  reserved:   { c: '#7C3AED', bg: '#EDE9FE',   label: 'Reserved' },
};

export default function Hotel() {
  const [tab, setTab] = useState('rooms');
  const [loading, setLoading] = useState(true);
  const [rooms, setRooms] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [housekeeping, setHousekeeping] = useState([]);
  const [folio, setFolio] = useState(null);   // open folio drawer
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([hotel.rooms(), hotel.reservations()])
      .then(([r, rv]) => { setRooms(r.data.rooms || r.data || []); setReservations(rv.data.reservations || rv.data || []); })
      .catch(() => toast.error('Could not load hotel data'))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (tab === 'housekeeping') hotel.housekeeping().then(r => setHousekeeping(r.data.tasks || r.data || [])).catch(() => {});
  }, [tab]);

  const act = (fn, ok) => { setBusy(true); fn.then(() => { toast.success(ok); load(); setFolio(null); }).catch(e => toast.error(e.response?.data?.detail || e.response?.data?.title || 'Action failed')).finally(() => setBusy(false)); };

  const resFor = (roomId) => reservations.find(r => r.roomId === roomId && ['confirmed', 'checked_in'].includes(r.status));
  const openFolio = (res) => res?.folio?.id ? hotel.getFolio(res.folio.id).then(r => setFolio({ ...r.data, _res: res })).catch(() => toast.error('No folio yet')) : toast('No folio open for this reservation');

  if (loading) return <div style={{ ...C.page, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Spinner /></div>;

  const today = new Date().toDateString();
  const arrivals = reservations.filter(r => r.status === 'confirmed' && new Date(r.checkInDate).toDateString() === today);
  const departures = reservations.filter(r => r.status === 'checked_in' && new Date(r.checkOutDate).toDateString() === today);

  return (
    <div style={C.page}>
      <div style={C.hdr}>
        <div>
          <h1 style={C.h1}>Hotel</h1>
          <div style={{ fontSize: 13, color: T.textSub, marginTop: 2 }}>
            <span style={{ fontFamily: T.mono, fontWeight: 600, color: T.text }}>{arrivals.length}</span> arrivals · <span style={{ fontFamily: T.mono, fontWeight: 600, color: T.text }}>{departures.length}</span> departures today
          </div>
        </div>
        <Tabs tabs={[{ key: 'rooms', label: 'Rooms' }, { key: 'reservations', label: 'Reservations' }, { key: 'housekeeping', label: 'Housekeeping' }]} active={tab} onChange={setTab} />
      </div>

      {tab === 'rooms' && (
        <>
          <div style={{ display: 'flex', gap: 14, marginBottom: 14, flexWrap: 'wrap' }}>
            {Object.entries(STATUS).map(([k, s]) => (
              <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: T.textSub }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: s.c }} />{s.label}
                <span style={{ fontFamily: T.mono, fontWeight: 600, color: T.text }}>{rooms.filter(r => r.status === k).length}</span>
              </span>
            ))}
          </div>
          {rooms.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: 10 }}>
              {rooms.map(room => {
                const s = STATUS[room.status] || STATUS.available;
                const res = resFor(room.id);
                return (
                  <div key={room.id} onClick={() => res && openFolio(res)} style={{
                    background: T.white, border: `1px solid ${T.border}`, borderTop: `3px solid ${s.c}`,
                    borderRadius: T.rLg, padding: '14px 14px 12px', cursor: res ? 'pointer' : 'default',
                    boxShadow: T.shadow, transition: 'box-shadow .15s',
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <span style={{ fontFamily: T.mono, fontSize: 19, fontWeight: 600, color: T.text }}>{room.number}</span>
                      <span style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .5, color: s.c }}>{s.label}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: T.textSub, marginTop: 4 }}>{room.roomType?.name || '—'}</div>
                    {res && <div style={{ fontSize: 11.5, color: T.textMid, marginTop: 6, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{res.guest?.name || 'Guest'}</div>}
                  </div>
                );
              })}
            </div>
          ) : <EmptyState icon="🛏" title="No rooms yet" sub="Create room types and rooms to see your property grid here." />}
        </>
      )}

      {tab === 'reservations' && (
        reservations.length ? (
          <div style={C.card}>
            <table style={C.tbl}>
              <thead><tr>{['Guest', 'Room', 'Check-in', 'Check-out', 'Status', 'Actions'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>{reservations.map(r => (
                <tr key={r.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={C.td}><div style={{ fontWeight: 600 }}>{r.guest?.name || '—'}</div><div style={{ fontSize: 11, color: T.textSub, fontFamily: T.mono }}>{r.reservationNumber}</div></td>
                  <td style={{ ...C.td, fontFamily: T.mono }}>{r.room?.number || '—'}</td>
                  <td style={C.td}>{new Date(r.checkInDate).toLocaleDateString()}</td>
                  <td style={C.td}>{new Date(r.checkOutDate).toLocaleDateString()}</td>
                  <td style={C.td}><Badge color={r.status === 'checked_in' ? 'green' : r.status === 'confirmed' ? 'blue' : 'gray'}>{(r.status || '').replace('_', ' ')}</Badge></td>
                  <td style={C.td}>
                    {r.status === 'confirmed' && <button disabled={busy} onClick={() => act(hotel.checkIn(r.id), `${r.guest?.name || 'Guest'} checked in`)} style={btn(T.green)}>Check in</button>}
                    {r.status === 'checked_in' && <>
                      <button disabled={busy} onClick={() => openFolio(r)} style={btn(T.navyLight)}>Folio</button>{' '}
                      <button disabled={busy} onClick={() => act(hotel.checkOut(r.id), 'Checked out')} style={btn(T.amber)}>Check out</button>
                    </>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <EmptyState icon="🗓" title="No active reservations" sub="New bookings will appear here." />
      )}

      {tab === 'housekeeping' && (
        housekeeping.length ? (
          <div style={C.card}>
            <table style={C.tbl}>
              <thead><tr>{['Room', 'Task', 'Status', ''].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
              <tbody>{housekeeping.map(t => (
                <tr key={t.id} style={{ borderBottom: `1px solid ${T.border}` }}>
                  <td style={{ ...C.td, fontFamily: T.mono, fontWeight: 600 }}>{t.room?.number || '—'}</td>
                  <td style={C.td}>{t.taskType || t.type || 'Clean'}</td>
                  <td style={C.td}><Badge color={['done','inspected'].includes(t.status) ? 'green' : 'amber'}>{t.status}</Badge></td>
                  <td style={C.td}>{!['done','inspected'].includes(t.status) && <button disabled={busy} onClick={() => act(hotel.updateHousekeeping(t.id, { status: 'done' }), 'Room marked clean')} style={btn(T.green)}>Mark done</button>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <EmptyState icon="✨" title="All clean" sub="No open housekeeping tasks." />
      )}

      {/* Folio drawer */}
      {folio && (
        <Modal open title={`Folio — ${folio._res?.guest?.name || ''} · Room ${folio._res?.room?.number || ''}`} onClose={() => setFolio(null)} hideFooter>
          <table style={C.tbl}>
            <thead><tr>{['Item', 'Amount'].map(h => <th key={h} style={C.th}>{h}</th>)}</tr></thead>
            <tbody>
              {(folio.charges || []).map(ch => (
                <tr key={ch.id}><td style={C.td}>{ch.description}</td><td style={{ ...C.td, fontFamily: T.mono }}>{fmt(ch.amount)}</td></tr>
              ))}
              {(folio.payments || []).map(p => (
                <tr key={p.id}><td style={{ ...C.td, color: T.greenText }}>Payment — {p.method}</td><td style={{ ...C.td, fontFamily: T.mono, color: T.greenText }}>−{fmt(p.amount)}</td></tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 4px 2px', fontWeight: 700, fontSize: 15 }}>
            <span>Balance</span>
            <span style={{ fontFamily: T.mono }}>{fmt(folio.balance ?? folio.total ?? 0)}</span>
          </div>
        </Modal>
      )}
    </div>
  );
}

const btn = (bg) => ({ padding: '6px 12px', borderRadius: T.r, border: 'none', cursor: 'pointer', background: bg, color: T.white, fontSize: 12, fontWeight: 600, fontFamily: T.font });
