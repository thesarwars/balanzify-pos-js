import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { T } from '../components/UI';

export default function Login() {
  const [form,    setForm]    = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [show,    setShow]    = useState(false);
  const { login, user, loading: authLoading } = useAuth();
  const navigate  = useNavigate();

  useEffect(() => { window.__hideSplash?.(); }, []);

  useEffect(() => {
    if (!authLoading && user) navigate('/', { replace: true });
  }, [authLoading, user, navigate]);

  const submit = async e => {
    e.preventDefault();
    setLoading(true);
    try { await login(form.email, form.password); navigate('/'); }
    catch (err) { toast.error(err.response?.data?.error || 'Login failed'); }
    finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight: '100vh', fontFamily: T.font,
      background: T.navy,
      display: 'flex', overflow: 'hidden',
    }}>
      {/* Left panel — branding */}
      <div style={{
        flex: 1, display: 'none', // hidden on mobile
        flexDirection: 'column', justifyContent: 'center',
        padding: '60px 64px', position: 'relative',
        '@media (min-width: 768px)': { display: 'flex' },
      }}
        className="login-left"
      >
        <style>{`
          @media (min-width: 768px) { .login-left { display: flex !important; } }
          @media (max-width: 767px) { .login-right { border-radius: 0 !important; margin: 0 !important; } }
        `}</style>

        {/* Decorative background circles */}
        <div style={{
          position: 'absolute', top: -80, right: -80,
          width: 320, height: 320, borderRadius: '50%',
          background: 'rgba(255,255,255,0.03)',
        }} />
        <div style={{
          position: 'absolute', bottom: 40, left: -60,
          width: 200, height: 200, borderRadius: '50%',
          background: 'rgba(255,255,255,0.03)',
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 12,
            marginBottom: 48,
          }}>
            <div style={{
              width: 44, height: 44, background: 'rgba(255,255,255,0.12)',
              borderRadius: 12, display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 22, fontWeight: 900, color: '#fff',
            }}>B</div>
            <span style={{ color: '#fff', fontSize: 20, fontWeight: 800 }}>Balanzify</span>
          </div>

          <h1 style={{
            color: '#fff', fontSize: 36, fontWeight: 800,
            lineHeight: 1.15, letterSpacing: '-0.5px', marginBottom: 16,
          }}>
            Business management<br />
            built for Africa.
          </h1>

          <p style={{
            color: 'rgba(255,255,255,0.5)', fontSize: 15,
            lineHeight: 1.65, maxWidth: 340,
          }}>
            POS, inventory, hotel, restaurant, credit — one platform.
            Zaad, M-Pesa, EVC Plus, and cash all supported natively.
          </p>

          <div style={{ marginTop: 48, display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[
              ['◎', 'Zaad & EVC Plus payments built in'],
              ['◫', 'Works offline, syncs automatically'],
              ['◉', 'AI insights in Somali, Arabic & English'],
            ].map(([icon, text], i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{
                  color: 'rgba(255,255,255,0.3)', fontSize: 16, minWidth: 20,
                }}>{icon}</span>
                <span style={{ color: 'rgba(255,255,255,0.55)', fontSize: 13 }}>{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel — form */}
      <div style={{
        width: '100%', maxWidth: 440, display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        padding: 24,
      }}>
        <div
          className="login-right"
          style={{
            background: '#fff', borderRadius: T.rXl,
            padding: '40px 36px', width: '100%',
            boxShadow: '0 32px 64px rgba(0,0,0,0.3)',
          }}
        >
          {/* Mobile logo */}
          <div style={{ textAlign: 'center', marginBottom: 32 }}>
            <div style={{
              width: 52, height: 52, background: T.navy,
              borderRadius: 14, display: 'inline-flex',
              alignItems: 'center', justifyContent: 'center',
              fontSize: 26, fontWeight: 900, color: '#fff', marginBottom: 14,
            }}>B</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: T.text, letterSpacing: '-0.3px' }}>
              Welcome back
            </div>
            <div style={{ color: T.textSub, fontSize: 13, marginTop: 4 }}>
              Sign in to your business account
            </div>
          </div>

          <form onSubmit={submit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{
                fontSize: 12, color: T.textSub, fontWeight: 600,
                display: 'block', marginBottom: 6, letterSpacing: 0.3,
              }}>Email address</label>
              <input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="you@business.com"
                required
                style={{
                  width: '100%', padding: '11px 14px',
                  border: `1.5px solid ${T.border}`, borderRadius: T.r,
                  fontSize: 14, fontFamily: T.font, outline: 'none',
                  color: T.text, background: '#fff', boxSizing: 'border-box',
                  transition: 'border-color 0.15s',
                }}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{
                fontSize: 12, color: T.textSub, fontWeight: 600,
                display: 'block', marginBottom: 6, letterSpacing: 0.3,
              }}>Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={show ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  style={{
                    width: '100%', padding: '11px 44px 11px 14px',
                    border: `1.5px solid ${T.border}`, borderRadius: T.r,
                    fontSize: 14, fontFamily: T.font, outline: 'none',
                    color: T.text, background: '#fff', boxSizing: 'border-box',
                    transition: 'border-color 0.15s',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  style={{
                    position: 'absolute', right: 12, top: '50%',
                    transform: 'translateY(-50%)', background: 'none',
                    border: 'none', color: T.textMuted, cursor: 'pointer',
                    fontSize: 13, padding: 4,
                  }}
                >{show ? '◯' : '●'}</button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '13px',
                background: loading ? T.textMuted : T.navy,
                color: '#fff', border: 'none', borderRadius: T.r,
                fontSize: 14, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
                fontFamily: T.font, transition: 'background 0.15s',
                boxShadow: loading ? 'none' : '0 2px 8px rgba(15,31,61,0.3)',
              }}
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div style={{
            textAlign: 'center', marginTop: 24,
            fontSize: 13, color: T.textSub, fontFamily: T.font,
          }}>
            <Link to="/forgot-password" style={{ color: T.textSub, textDecoration: 'none' }}>
              Forgot password?
            </Link>
            <span style={{ margin: '0 8px', color: T.border }}>·</span>
            <span>No account? </span>
            <Link to="/register" style={{
              color: T.navyLight, fontWeight: 700, textDecoration: 'none',
            }}>Register your business</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
