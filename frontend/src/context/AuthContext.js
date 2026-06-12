import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { auth as authAPI, tokenStorage } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  const setSession = useCallback((userData) => {
    setUser({
      id: userData.id,
      name: userData.name,
      email: userData.email,
      role: userData.role,
      mfa_enabled: userData.mfa_enabled,
    });
    setBusiness({
      id: userData.business_id,
      name: userData.business_name,
      currency: userData.currency,
      country: userData.country,
    });
  }, []);

  // On mount: if tokens exist, validate with /me
  useEffect(() => {
    const access = tokenStorage.getAccess();
    const refresh = tokenStorage.getRefresh();

    if (!access && !refresh) {
      setLoading(false);
      return;
    }

    authAPI.me()
      .then(res => setSession(res.data))
      .catch(() => {
        // /me failed — tokens invalid or expired beyond refresh
        tokenStorage.clear();
      })
      .finally(() => setLoading(false));
  }, [setSession]);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    // MFA required — return the pending token to the caller
    if (res.data.mfa_required) return res.data;
    tokenStorage.set(res.data.access_token, res.data.refresh_token);
    setSession(res.data.user);
    setBusiness(res.data.business);
    return res.data;
  };

  const completeMfaLogin = async (mfaCode, mfaToken) => {
    const res = await authAPI.mfaVerify(mfaCode, mfaToken);
    tokenStorage.set(res.data.access_token, res.data.refresh_token);
    // Fetch full user profile after MFA
    const me = await authAPI.me();
    setSession(me.data);
    return res.data;
  };

  const pinLogin = async (pin, business_id) => {
    const res = await authAPI.pinLogin({ pin, business_id });
    tokenStorage.set(res.data.access_token, res.data.refresh_token);
    setSession(res.data.user);
    return res.data;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    tokenStorage.set(res.data.access_token, res.data.refresh_token);
    setSession(res.data.user);
    setBusiness(res.data.business);
    return res.data;
  };

  const logout = async () => {
    try {
      await authAPI.logout(); // revoke all sessions server-side
    } catch {
      // Proceed with local logout even if server call fails
    } finally {
      tokenStorage.clear();
      setUser(null);
      setBusiness(null);
    }
  };

  const refreshUser = async () => {
    const res = await authAPI.me();
    setSession(res.data);
  };

  return (
    <AuthContext.Provider value={{
      user, business, loading,
      login, completeMfaLogin, pinLogin, register, logout, refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
