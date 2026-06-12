import React, { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { auth as authAPI } from '../utils/api';
import toast from 'react-hot-toast';

const wrap = { minHeight:'100vh',background:'linear-gradient(135deg,#0F172A 0%,#1B3A6B 100%)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'-apple-system,sans-serif',padding:20 };
const inp = { width:'100%',padding:'10px 14px',border:'1.5px solid #E8ECF0',borderRadius:8,fontSize:14,fontFamily:'inherit',outline:'none',color:'#1A1A2E',boxSizing:'border-box',marginTop:4 };
const lbl = { fontSize:11,color:'#6B7280',fontWeight:700,textTransform:'uppercase',letterSpacing:.4 };

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const token = params.get('token');

  const submit = async e => {
    e.preventDefault();
    if (password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    if (password !== confirm) { toast.error('Passwords do not match'); return; }
    if (!token) { toast.error('Invalid reset link'); return; }
    setLoading(true);
    try {
      await authAPI.resetPassword({ token, newPassword: password });
      toast.success('Password reset successfully');
      navigate('/login');
    } catch (err) {
      const code = err.response?.data?.code;
      if (code === 'INVALID_RESET_TOKEN') toast.error('This reset link has expired or already been used. Request a new one.');
      else toast.error('Failed to reset password. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div style={wrap}>
      <div style={{ background:'#fff',borderRadius:16,padding:'36px 32px',width:400,maxWidth:'100%',boxShadow:'0 25px 50px rgba(0,0,0,.25)' }}>
        <div style={{ textAlign:'center',marginBottom:24 }}>
          <div style={{ fontSize:26,fontWeight:900,color:'#111827' }}>Balanzify</div>
          <div style={{ color:'#6B7280',fontSize:13,marginTop:3 }}>Set a new password</div>
        </div>
        {!token ? (
          <div style={{ textAlign:'center',color:'#A32D2D' }}>Invalid reset link. <Link to="/forgot-password" style={{ color:'#1B3A6B',fontWeight:700 }}>Request a new one</Link></div>
        ) : (
          <form onSubmit={submit}>
            <div style={{ marginBottom:14 }}><label style={lbl}>New password</label><input style={inp} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 8 characters" required /></div>
            <div style={{ marginBottom:20 }}><label style={lbl}>Confirm password</label><input style={inp} type="password" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Repeat new password" required /></div>
            <button type="submit" disabled={loading} style={{ width:'100%',padding:12,background:loading?'#9CA3AF':'#1B3A6B',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:'inherit' }}>
              {loading ? 'Resetting...' : 'Reset password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
