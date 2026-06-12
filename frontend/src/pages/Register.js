import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const wrap = { minHeight: '100vh', background: 'linear-gradient(135deg, #0F172A 0%, #1B3A6B 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '-apple-system,sans-serif', padding: 20 };
const inp = { width: '100%', padding: '9px 12px', border: '1.5px solid #E8ECF0', borderRadius: 8, fontSize: 13, fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box', marginTop: 3 };
const lbl = { fontSize: 11, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.4 };

export default function Register() {
  const [form, setForm] = useState({ businessName: '', email: '', password: '', phone: '', country: 'Somaliland' });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const submit = async e => {
    e.preventDefault();
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try { await register(form); toast.success('Welcome to Balanzify!'); navigate('/'); }
    catch (err) { toast.error(err.response?.data?.error || 'Registration failed'); }
    finally { setLoading(false); }
  };

  const f = (k, l, t = 'text', p = '') => (
    <div style={{ marginBottom: 12 }}>
      <label style={lbl}>{l}</label>
      <input style={inp} type={t} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} placeholder={p} required={k !== 'phone'} />
    </div>
  );

  return (
    <div style={wrap}>
      <div style={{ background: '#fff', borderRadius: 16, padding: '32px 28px', width: 440, maxWidth: '100%', boxShadow: '0 25px 50px rgba(0,0,0,0.25)' }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#111827', letterSpacing: 1 }}>Balanzify</div>
          <div style={{ color: '#6B7280', fontSize: 13, marginTop: 3 }}>Create your business account</div>
        </div>
        <form onSubmit={submit}>
          {f('businessName', 'Business name', 'text', 'Ahmed Trading Co.')}
          {f('email', 'Email', 'email', 'you@business.com')}
          {f('password', 'Password', 'password', 'Min 6 characters')}
          {f('phone', 'Phone / WhatsApp', 'tel', '+252 63 000 0000')}
          <div style={{ marginBottom: 20 }}>
            <label style={lbl}>Country</label>
            <select style={{ ...inp }} value={form.country} onChange={e => setForm({ ...form, country: e.target.value })}>
              {['Somaliland', 'Somalia', 'Djibouti', 'Ethiopia', 'Kenya', 'United Arab Emirates', 'Saudi Arabia', 'United States', 'United Kingdom'].map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button type="submit" disabled={loading} style={{ width: '100%', padding: 11, background: loading ? '#9CA3AF' : '#1B3A6B', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
        <div style={{ textAlign: 'center', marginTop: 16, fontSize: 13, color: '#6B7280' }}>
          Already registered? <Link to="/login" style={{ color: '#1B3A6B', fontWeight: 700 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
