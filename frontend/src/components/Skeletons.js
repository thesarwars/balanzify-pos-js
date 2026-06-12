import React from 'react';
import { T } from './UI';

const pulse = {
  background: 'linear-gradient(90deg, #F0F2F5 25%, #E5E7EB 50%, #F0F2F5 75%)',
  backgroundSize: '200% 100%',
  animation: 'shimmer 1.4s ease infinite',
  borderRadius: 6,
};

if (typeof document !== 'undefined' && !document.getElementById('shimmer-style')) {
  const s = document.createElement('style');
  s.id = 'shimmer-style';
  s.textContent = `@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }`;
  document.head.appendChild(s);
}

const Box = ({ w = '100%', h = 16, style }) => (
  <div style={{ ...pulse, width: w, height: h, ...style }} />
);

export const DashboardSkeleton = () => (
  <div style={{ padding: '24px 28px', fontFamily: T.font }}>
    <Box w={200} h={28} style={{ marginBottom: 8 }} />
    <Box w={160} h={14} style={{ marginBottom: 28 }} />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }}>
      {[...Array(4)].map((_, i) => (
        <div key={i} style={{ background: '#fff', borderRadius: 12, padding: 20, border: `1px solid ${T.border}` }}>
          <Box w={80}  h={10} style={{ marginBottom: 14 }} />
          <Box w={120} h={28} style={{ marginBottom: 8 }} />
          <Box w={80}  h={10} />
        </div>
      ))}
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
      {[...Array(2)].map((_, i) => (
        <div key={i} style={{ background: '#fff', borderRadius: 12, padding: 20, border: `1px solid ${T.border}`, height: 180 }}>
          <Box w={120} h={10} style={{ marginBottom: 20 }} />
          {[...Array(3)].map((_, j) => <Box key={j} w="100%" h={12} style={{ marginBottom: 14 }} />)}
        </div>
      ))}
    </div>
  </div>
);

export const TableSkeleton = () => (
  <div style={{ padding: '24px 28px' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 24 }}>
      <Box w={160} h={26} />
      <Box w={100} h={34} style={{ borderRadius: 8 }} />
    </div>
    <div style={{ background: '#fff', borderRadius: 12, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
      <div style={{ padding: '10px 18px', background: T.offWhite, borderBottom: `1px solid ${T.border}`, display: 'flex', gap: 40 }}>
        {[140, 100, 80, 60, 80].map((w, i) => <Box key={i} w={w} h={10} />)}
      </div>
      {[...Array(7)].map((_, i) => (
        <div key={i} style={{ padding: '14px 18px', borderBottom: `1px solid ${T.border}`, display: 'flex', gap: 40, alignItems: 'center' }}>
          {[140, 100, 80, 60, 80].map((w, j) => <Box key={j} w={w} h={12} />)}
        </div>
      ))}
    </div>
  </div>
);
