import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth as authAPI } from '../utils/api';
import toast from 'react-hot-toast';

const wrap = { minHeight:'100vh',background:'linear-gradient(135deg,#0F172A 0%,#1B3A6B 100%)',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:'-apple-system,sans-serif',padding:20 };
const box = { background:'#fff',borderRadius:16,padding:'36px 32px',width:400,maxWidth:'100%',boxShadow:'0 25px 50px rgba(0,0,0,.25)' };
const inp = { width:'100%',padding:'10px 14px',border:'1.5px solid #E8ECF0',borderRadius:8,fontSize:14,fontFamily:'inherit',outline:'none',color:'#1A1A2E',boxSizing:'border-box',marginTop:4 };
const lbl = { fontSize:11,color:'#6B7280',fontWeight:700,textTransform:'uppercase',letterSpacing:.4 };

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.forgotPassword({ email });
      setSent(true);
    } catch { toast.error('Something went wrong. Please try again.'); }
    finally { setLoading(false); }
  };

  return (
    <div style={wrap}>
      <div style={box}>
        <div style={{ textAlign:'center',marginBottom:24 }}>
          <div style={{ fontSize:26,fontWeight:900,color:'#111827',letterSpacing:1 }}>Balanzify</div>
          <div style={{ color:'#6B7280',fontSize:13,marginTop:3 }}>Reset your password</div>
        </div>
        {sent ? (
          <div style={{ textAlign:'center' }}>
            <div style={{ fontSize:40,marginBottom:12 }}>📧</div>
            <div style={{ fontWeight:700,fontSize:15,color:'#111827',marginBottom:8 }}>Check your email</div>
            <div style={{ fontSize:13,color:'#6B7280',marginBottom:20,lineHeight:1.6 }}>
              If {email} is registered, you will receive a password reset link within a few minutes.
            </div>
            <Link to="/login" style={{ color:'#1B3A6B',fontWeight:700,textDecoration:'none' }}>Return to sign in</Link>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div style={{ marginBottom:20 }}>
              <label style={lbl}>Email address</label>
              <input style={inp} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@business.com" required />
            </div>
            <button type="submit" disabled={loading} style={{ width:'100%',padding:12,background:loading?'#9CA3AF':'#1B3A6B',color:'#fff',border:'none',borderRadius:8,fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:'inherit',marginBottom:16 }}>
              {loading ? 'Sending...' : 'Send reset link'}
            </button>
            <div style={{ textAlign:'center',fontSize:13,color:'#6B7280' }}>
              <Link to="/login" style={{ color:'#1B3A6B',fontWeight:700 }}>Back to sign in</Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
