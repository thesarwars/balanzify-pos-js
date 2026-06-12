import React, { useState, useEffect, useRef, useCallback } from 'react';
import offlineQueue from '../lib/offlineQueue';
import { pharmacy as pharmacyAPI } from '../utils/api';
import { products as productsAPI, sales as salesAPI, customers as customersAPI, locationsAPI, coupons as couponsAPI, loyalty as loyaltyAPI, variants as variantsAPI, whatsapp as waAPI, payments as paymentsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { Modal, fmt } from '../components/UI';
import { VirtualProductGrid } from '../components/VirtualList';
import toast from 'react-hot-toast';
const P = {
  inp: {
    width: '100%',
    padding: '8px 12px',
    border: '1px solid #E5E7EB',
    borderRadius: '6px',
    fontSize: '12px',
    fontFamily: 'inherit',
    outline: 'none',
    transition: 'border-color 0.15s ease',
    background: '#fff',
    color: '#111827',
  },
  btn: {
    padding: '6px 12px',
    border: '1px solid #E5E7EB',
    borderRadius: '6px',
    background: '#fff',
    color: '#374151',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.15s ease',
  }
};
export default function POS() {
  const { user, business } = useAuth();
  const [prods, setProds] = useState([]);
  const [allCustomers, setAllCustomers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [cart, setCart] = useState([]);
  const [unitChoice, setUnitChoice] = useState(null);   // product awaiting pack/unit decision
  const [showCamera, setShowCamera] = useState(false);  // camera barcode scanner
  const [search, setSearch] = useState('');
  const [payMethod, setPayMethod] = useState('cash');
  const [cashTendered, setCashTendered] = useState('');
  const [cashAmt, setCashAmt] = useState('');
  const [zaadAmt, setZaadAmt] = useState('');
  const [cardAmt, setCardAmt] = useState('');
  const [discType, setDiscType] = useState('pct');
  const [discVal, setDiscVal] = useState('');
  const [tipType, setTipType] = useState('flat');
  const [tipVal, setTipVal] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [loyaltyRule, setLoyaltyRule] = useState(null);
  const [couponData, setCouponData] = useState(null);
  const [loyaltyBalance, setLoyaltyBalance] = useState(0);
  const [loyaltyRedeem, setLoyaltyRedeem] = useState('');
  const [customer, setCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [showCustDrop, setShowCustDrop] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('');
  const [shift, setShift] = useState(null);
  const [heldSales, setHeldSales] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [showHoldsModal, setShowHoldsModal] = useState(false);
  const [showCloseShift, setShowCloseShift] = useState(false);
  const [showVariantModal, setShowVariantModal] = useState(false);
  const [variantProduct, setVariantProduct] = useState(null);
  const [productVariants, setProductVariants] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [openingFloat, setOpeningFloat] = useState('');
  const [actualCash, setActualCash] = useState('');
  const [scanBuf, setScanBuf] = useState('');
  const scanRef = useRef(null);

  const loadData = useCallback(() => {
    productsAPI.list({ limit: 500, is_active: true }).then(r => setProds(r.data.products || []));
    customersAPI.list().then(r => setAllCustomers(r.data.customers || []));
    locationsAPI.list().then(r => { setLocations(r.data.locations || []); if (r.data.locations?.length) setSelectedLocation(r.data.locations[0].id); });
    salesAPI.shifts.current().then(r => setShift(r.data));
    salesAPI.held().then(r => setHeldSales(r.data.held_sales || []));
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    // Load loyalty rule to get correct dollar_per_point rate
    loyaltyAPI.getRules()
      .then(r => setLoyaltyRule(r.data))
      .catch(() => {});
    paymentsAPI.methods()
      .then(r => setPaymentMethods(r.data.methods || []))
      .catch(() => setPaymentMethods([
        { key: 'cash', name: 'Cash', type: 'cash' },
        { key: 'zaad', name: 'Zaad', type: 'mobile_money' },
        { key: 'credit', name: 'Credit', type: 'credit' },
      ]));
  }, []);
  useEffect(() => { if (scanRef.current) scanRef.current.focus(); }, []);

  const filtered = prods.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.sku?.toLowerCase().includes(search.toLowerCase()) || p.barcode?.includes(search));
  const filteredCustomers = allCustomers.filter(c => c.name.toLowerCase().includes(customerSearch.toLowerCase()) || c.phone?.includes(customerSearch));

  const addToCart = useCallback((prod, qty = 1, variant = null, unitMode = false) => {
    const stock = variant ? parseInt(variant.total_stock) || 0 : parseInt(prod.total_stock) || 0;
    const cartKey = variant ? `${prod.id}_${variant.id}` : unitMode ? `${prod.id}_unit` : prod.id;
    setCart(prev => {
      const ex = prev.find(i => i.cartKey === cartKey);
      if (ex) {
        if (ex.qty + qty > stock) { toast.error(`Only ${stock} in stock`); return prev; }
        return prev.map(i => i.cartKey === cartKey ? { ...i, qty: i.qty + qty } : i);
      }
      if (stock <= 0) { toast.error(`${prod.name}${variant ? ` (${Object.values(variant.attributes||{}).join('/')})` : ''} is out of stock`); return prev; }
      const unitPrice = variant ? parseFloat(variant.sellingPrice) : unitMode ? parseFloat(prod.unitPrice) : parseFloat(prod.sellingPrice);
      return [...prev, { ...prod, cartKey, variant_id: variant?.id || null, variant, qty, unit_price: unitPrice, override_price: null, sold_by_unit: unitMode, label: variant ? `${prod.name} — ${Object.values(variant.attributes||{}).join('/')}` : unitMode ? `${prod.name} (per ${prod.unitName || 'unit'})` : prod.name }];
    });
  }, []);

  // Handle product tap — if it has variants, show picker first
  const handleProductSelect = useCallback(async (prod) => {
    const hasVariants = prod.has_variants;
    if (hasVariants) {
      setVariantProduct(prod);
      try {
        const res = await variantsAPI.list(prod.id);
        setProductVariants((res.data.variants || []).filter(v => v.is_active));
      } catch { setProductVariants([]); }
      setShowVariantModal(true);
    } else if (prod.sellByUnit && prod.unitPrice) {
      // Pharmacy / unit-selling: pack-or-unit choice + FIFO expiry warning
      setUnitChoice({ prod, warning: null });
      pharmacyAPI.dispenseCheck({ product_id: prod.id, quantity: 1, unit_type: 'pack' })
        .then(r => setUnitChoice(u => u && u.prod.id === prod.id ? { ...u, warning: r.data.expiry_warning, batch: r.data.fifo_batch } : u))
        .catch(() => {}); // non-pharmacy plans or offline: choice still works without warning
    } else {
      addToCart(prod);
    }
  }, [addToCart]);

  const handleScanKey = e => {
    if (e.key === 'Enter') {
      const val = scanBuf.trim();
      if (!val) return;
      // Try variant barcode first
      const variant = null; // variant lookup via dedicated endpoint
      const prod = prods.find(p => p.barcode === val || p.sku?.toLowerCase() === val.toLowerCase());
      if (prod) { addToCart(prod); toast.success(prod.name + ' added', { duration: 1000 }); }
      else toast.error('Product not found: ' + val);
      setScanBuf(''); if (scanRef.current) scanRef.current.value = '';
    } else if (e.key.length === 1) setScanBuf(prev => prev + e.key);
  };

  const chgQty = (key, d) => setCart(prev => prev.map(i => i.cartKey === key ? { ...i, qty: Math.max(1, i.qty + d) } : i));
  const setQty = (key, q) => { const n = parseInt(q); if (n > 0) setCart(prev => prev.map(i => i.cartKey === key ? { ...i, qty: n } : i)); };
  const setPrice = (key, p) => setCart(prev => prev.map(i => i.cartKey === key ? { ...i, override_price: parseFloat(p) || null } : i));
  const removeItem = key => setCart(prev => prev.filter(i => i.cartKey !== key));
  const clearAll = () => { setCart([]); setCustomer(null); setCustomerSearch(''); setDiscVal(''); setCashTendered(''); setCashAmt(''); setZaadAmt(''); setCardAmt(''); setCouponCode(''); setCouponData(null); setLoyaltyRedeem(''); setTipVal(''); };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const res = await couponsAPI.validate({ code: couponCode, subtotal });
      setCouponData(res.data);
      toast.success(`Coupon applied — ${res.data.coupon.type === 'pct' ? `${res.data.coupon.value}%` : `$${res.data.coupon.value}`} off`);
    } catch (err) {
      setCouponData(null);
      toast.error(err.response?.data?.title || 'Invalid coupon');
    }
  };

  const loadLoyalty = async (customerId) => {
    try {
      const res = await loyaltyAPI.getCustomer(customerId);
      setLoyaltyBalance(res.data.points_balance || 0);
    } catch { setLoyaltyBalance(0); }
  };

  useEffect(() => {
    if (customer?.id) loadLoyalty(customer.id);
    else { setLoyaltyBalance(0); setLoyaltyRedeem(''); }
  }, [customer]);

  const subtotal = cart.reduce((s, i) => s + (i.override_price ?? i.unit_price) * i.qty, 0);
  const discAmt = discType === 'pct' ? subtotal * (parseFloat(discVal) || 0) / 100 : Math.min(subtotal, parseFloat(discVal) || 0);
  const couponAmt = couponData ? parseFloat(couponData.discount) || 0 : 0;
  const dollarPerPoint = loyaltyRule ? parseFloat(loyaltyRule.dollarPerPoint || loyaltyRule.dollar_per_point || 0.01) : 0.01;
  const loyaltyAmt = (() => { const pts = parseInt(loyaltyRedeem) || 0; return Math.min(pts * dollarPerPoint, subtotal - discAmt - couponAmt); })();
  const afterDiscounts = Math.max(0, subtotal - discAmt - couponAmt - loyaltyAmt);
  const tipAmt = tipType === 'pct' ? afterDiscounts * (parseFloat(tipVal) || 0) / 100 : Math.max(0, parseFloat(tipVal) || 0);
  const total = Math.max(0, afterDiscounts + tipAmt);
  const change = payMethod === 'cash' ? Math.max(0, (parseFloat(cashTendered) || 0) - total) : 0;
  const splitTotal = parseFloat(cashAmt || 0) + parseFloat(zaadAmt || 0) + parseFloat(cardAmt || 0);

  const holdSale = async () => {
    if (!cart.length) return;
    const label = `Hold ${new Date().toLocaleTimeString()}`;
    await salesAPI.hold({ label, customer_name: customer?.name, items: cart.map(i => ({ ...i, subtotal: (i.override_price ?? i.unit_price) * i.qty })), subtotal, shift_id: shift?.id });
    toast.success('Sale held');
    salesAPI.held().then(r => setHeldSales(r.data.held_sales || []));
    clearAll();
  };

  const retrieveHeld = async (held) => {
    const items = typeof held.items === 'string' ? JSON.parse(held.items) : held.items;
    setCart(items.map(i => ({ ...i, qty: i.qty || 1 })));
    if (held.customer_name) setCustomerSearch(held.customer_name);
    await salesAPI.deleteHeld(held.id);
    salesAPI.held().then(r => setHeldSales(r.data.held_sales || []));
    setShowHoldsModal(false);
    toast.success('Sale retrieved');
  };

  const buildPayload = (idempotency_key) => ({
    idempotency_key,
    items: cart.map(i => ({ product_id: i.id, variant_id: i.variant_id || null, quantity: i.qty, override_price: i.override_price, sold_by_unit: i.sold_by_unit || false, notes: i.item_note })),
    customer_id: customer?.id, location_id: selectedLocation, payment_method: payMethod,
    discount_type: discType, discount_value: parseFloat(discVal) || 0,
    coupon_id: couponData?.coupon?.id || null,
    coupon_discount: couponData ? parseFloat(couponData.discount) || 0 : 0,
    loyalty_points_redeemed: parseInt(loyaltyRedeem) || 0,
    tip_amount: tipAmt,
    tip_type: tipType,
    cash_tendered: parseFloat(cashTendered) || total,
    cash_amount: payMethod === 'split' ? parseFloat(cashAmt) : (payMethod === 'cash' ? total : 0),
    zaad_amount: payMethod === 'split' ? parseFloat(zaadAmt) : (payMethod === 'zaad' ? total : 0),
    card_amount: payMethod === 'split' ? parseFloat(cardAmt) : (['visa','mastercard'].includes(payMethod) ? total : 0),
    shift_id: shift?.id, type: 'pos',
  });

  const enqueueOffline = async (payload, cartSnapshot, customerName) => {
    await offlineQueue.push({ payload, cartSnapshot, customerName });
    const n = await offlineQueue.count();
    if (n > 0) toast(`${n} sale${n > 1 ? 's' : ''} queued offline`, { icon: '💾', duration: 3000 });
  };

  const flushOfflineQueue = async () => {
    const queue = await offlineQueue.getAll();
    if (!queue.length) return;
    let synced = 0;
    for (const entry of queue) {
      try {
        // Re-initiate to get a fresh idempotency key for sales that never got one
        if (!entry.payload.idempotency_key || entry.payload.idempotency_key === '__pending__') {
          const initRes = await salesAPI.initiate();
          entry.payload.idempotency_key = initRes.data.idempotency_key;
        }
        const res = await salesAPI.create(entry.payload);
        await offlineQueue.remove(entry.id);
        synced++;
        toast.success(`Synced offline sale: ${res.data.sale_number}`);
      } catch (err) {
        const isPermanent = err.response?.status === 409 || err.response?.status === 400;
        if (isPermanent) {
          // Permanent failure (duplicate, validation) — drop it, don't retry forever
          await offlineQueue.remove(entry.id);
          console.error('[offlineQueue] dropping permanent failure:', err.response?.data?.error);
        }
        // Network errors: leave in queue for next sync attempt
      }
    }
    if (synced > 0) {
      productsAPI.list({ limit: 500, is_active: true }).then(r => setProds(r.data.products || []));
    }
  };

  useEffect(() => {
    window.addEventListener('online', flushOfflineQueue);
    if (navigator.onLine) flushOfflineQueue();
    return () => window.removeEventListener('online', flushOfflineQueue);
  }, []);

  const checkout = async () => {
    if (!cart.length) return;
    if (payMethod === 'cash' && (parseFloat(cashTendered) || 0) < total) { toast.error('Cash tendered less than total'); return; }
    if (payMethod === 'split' && Math.abs(splitTotal - total) > 0.01) { toast.error(`Split amounts must equal ${fmt(total)}`); return; }
    setProcessing(true);
    try {
      let idempotency_key;
      try {
        const initRes = await salesAPI.initiate();
        idempotency_key = initRes.data.idempotency_key;
      } catch {
        if (!navigator.onLine) {
          await enqueueOffline(buildPayload('__pending__'), [...cart], customer?.name || 'Walk-in');
          setReceipt({ sale_number: 'QUEUED', items: cart, customerName: customer?.name || 'Walk-in', change, businessName: business?.name, _queued: true, total_amount: total, payment_method: payMethod, discount_amount: discAmt });
          clearAll();
          toast('Offline — sale queued and will sync automatically', { icon: '📶' });
          return;
        }
        throw new Error('Could not initiate transaction. Check your connection.');
      }

      const payload = buildPayload(idempotency_key);

      try {
        const res = await salesAPI.create(payload);
        setReceipt({ ...res.data, items: cart, customerName: customer?.name || 'Walk-in', change, businessName: business?.name });
        clearAll();
        productsAPI.list({ limit: 500, is_active: true }).then(r => setProds(r.data.products || []));
        if (shift) salesAPI.shifts.current().then(r => setShift(r.data));
      } catch (saleErr) {
        if (!saleErr.response) {
          // Network dropped after token issued — queue with the real token for safe retry
          await enqueueOffline(payload, [...cart], customer?.name || 'Walk-in');
          setReceipt({ sale_number: 'QUEUED', items: cart, customerName: customer?.name || 'Walk-in', change, businessName: business?.name, _queued: true, total_amount: total, payment_method: payMethod, discount_amount: discAmt });
          clearAll();
          toast('Network dropped — sale queued and will sync automatically', { icon: '📶' });
        } else {
          toast.error(saleErr.response?.data?.error || 'Checkout failed');
        }
      }
    } catch (err) {
      toast.error(err.message || 'Checkout failed');
    } finally {
      setProcessing(false);
    }
  };

  const openShift = async () => {
    try {
      const res = await salesAPI.shifts.open({ location_id: selectedLocation, opening_float: parseFloat(openingFloat) || 0 });
      setShift(res.data); setShowShiftModal(false); toast.success('Shift opened');
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const closeShift = async () => {
    try {
      await salesAPI.shifts.close(shift.id, { actual_cash: parseFloat(actualCash) || 0 });
      setShift(null); setShowCloseShift(false); toast.success('Shift closed');
    } catch { toast.error('Failed to close shift'); }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'F1') { e.preventDefault(); setPayMethod('cash'); }
      if (e.key === 'F2') { e.preventDefault(); setPayMethod('zaad'); }
      if (e.key === 'F3') { e.preventDefault(); setPayMethod('visa'); }
      if (e.key === 'F4') { e.preventDefault(); setPayMethod('split'); }
      if (e.key === 'F5') { e.preventDefault(); if (cart.length) holdSale(); }
      if (e.key === 'F6') { e.preventDefault(); clearAll(); }
      if (e.key === 'F8') { e.preventDefault(); if (cart.length && !processing) checkout(); }
      if (e.key === 'Escape') { e.preventDefault(); clearAll(); }
      if (e.key === '/' && !e.ctrlKey) { e.preventDefault(); scanRef.current?.focus(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [cart, processing]);
 

  return (
    <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 310px', overflow: 'hidden', fontFamily: '-apple-system,sans-serif' }}>
      {/* LEFT: Products */}
      <div style={{ display: 'flex', flexDirection: 'column', borderRight: '1px solid #E8ECF0', overflow: 'hidden' }}>
        {/* Toolbar */}
        <div style={{ padding: '8px 12px', background: '#fff', borderBottom: '1px solid #E8ECF0', display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={() => setShowCamera(true)} title="Scan with camera" style={{ flex: '0 0 44px', borderRadius: 8, border: '1px solid #93C5FD', background: '#EFF6FF', cursor: 'pointer', fontSize: 18 }}>📷</button>
          <input ref={scanRef} onKeyDown={handleScanKey} style={{ ...P.inp, flex: '0 0 180px', fontFamily: 'monospace', background: '#EFF6FF', borderColor: '#93C5FD' }} placeholder="🔍 Scan barcode..." autoFocus />
          <input style={{ ...P.inp, flex: 1 }} placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} />
          <button style={P.btn} onClick={() => setShowHoldsModal(true)}>Holds {heldSales.length > 0 && <span style={{ background: '#1B3A6B', color: '#fff', borderRadius: 10, padding: '1px 6px', fontSize: 10, marginLeft: 4 }}>{heldSales.length}</span>}</button>
          {shift ? (
            <button style={{ ...P.btn, borderColor: '#93C5FD', color: '#185FA5', fontSize: 11 }} onClick={() => setShowCloseShift(true)}>Close shift</button>
          ) : (
            <button style={{ ...P.btn, borderColor: '#6EE7B7', color: '#2D6A4F', fontSize: 11 }} onClick={() => setShowShiftModal(true)}>Open shift</button>
          )}
        </div>
        {/* Grid — virtualized, handles 500+ products without DOM bloat */}
        <VirtualProductGrid
          products={filtered}
          columns={4}
          cardHeight={110}
          containerHeight={500}
          onSelect={handleProductSelect}
        />
      </div>

      {/* RIGHT: Cart */}
      <div style={{ display: 'flex', flexDirection: 'column', background: '#fff', overflow: 'hidden' }}>
        {/* Cart header */}
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, fontSize: 13 }}>🛒 Current sale</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button style={{ ...P.btn, fontSize: 11 }} onClick={holdSale} disabled={!cart.length}>Hold</button>
            <button style={{ ...P.btn, fontSize: 11, color: '#A32D2D', borderColor: '#F09595' }} onClick={clearAll}>Clear</button>
          </div>
        </div>

        {/* Customer search */}
        <div style={{ padding: '6px 12px', borderBottom: '1px solid #F0F2F5', position: 'relative' }}>
          <input style={P.inp} placeholder="Customer name or phone..." value={customerSearch}
            onChange={e => { setCustomerSearch(e.target.value); setShowCustDrop(true); setCustomer(null); }}
            onFocus={() => setShowCustDrop(true)} onBlur={() => setTimeout(() => setShowCustDrop(false), 200)} />
          {showCustDrop && customerSearch && (
            <div style={{ position: 'absolute', left: 12, right: 12, background: '#fff', border: '1px solid #E8ECF0', borderRadius: 8, boxShadow: '0 4px 16px rgba(0,0,0,0.1)', zIndex: 50, maxHeight: 140, overflowY: 'auto' }}>
              {filteredCustomers.slice(0, 5).map(c => (
                <div key={c.id} onMouseDown={() => { setCustomer(c); setCustomerSearch(c.name); setShowCustDrop(false); }}
                  style={{ padding: '8px 12px', cursor: 'pointer', fontSize: 12, borderBottom: '1px solid #F0F2F5' }}>
                  <div style={{ fontWeight: 600 }}>{c.name}</div>
                  <div style={{ color: '#6B7280', fontSize: 11 }}>{c.phone}</div>
                </div>
              ))}
              {filteredCustomers.length === 0 && <div style={{ padding: '8px 12px', fontSize: 12, color: '#6B7280' }}>No customer found — will save as walk-in</div>}
            </div>
          )}
        </div>

        {/* Cart items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 12px' }}>
          {!cart.length && <div style={{ textAlign: 'center', color: '#9CA3AF', fontSize: 12, padding: '20px 0' }}>Tap a product or scan to begin</div>}
          {cart.map(item => {
            const price = item.override_price ?? item.unit_price;
            return (
              <div key={item.cartKey} style={{ borderBottom: '1px solid #F0F2F5', padding: '8px 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <div style={{ flex: 1, fontSize: 12, fontWeight: 600, color: '#111827', lineHeight: 1.3 }}>{item.label || item.name}</div>
                  <button onClick={() => removeItem(item.cartKey)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#EF4444', fontSize: 14, padding: '0 2px' }}>✕</button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button onClick={() => chgQty(item.cartKey, -1)} style={{ width: 22, height: 22, border: '1px solid #E5E7EB', borderRadius: 4, background: '#F9FAFB', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
                  <input type="number" value={item.qty} onChange={e => setQty(item.cartKey, e.target.value)} style={{ width: 36, textAlign: 'center', padding: '2px 4px', border: '1px solid #E5E7EB', borderRadius: 4, fontSize: 12, fontFamily: 'inherit', outline: 'none' }} />
                  <button onClick={() => chgQty(item.cartKey, 1)} style={{ width: 22, height: 22, border: '1px solid #E5E7EB', borderRadius: 4, background: '#F9FAFB', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
                  <span style={{ fontSize: 11, color: '#9CA3AF' }}>×</span>
                  <input type="number" value={item.override_price ?? item.unit_price} onChange={e => setPrice(item.cartKey, e.target.value)}
                    style={{ width: 60, padding: '2px 6px', border: '1px solid #E5E7EB', borderRadius: 4, fontSize: 12, fontFamily: 'inherit', outline: 'none', color: item.override_price != null ? '#854F0B' : '#111827' }} />
                  <span style={{ fontSize: 12, fontWeight: 700, marginLeft: 'auto', color: '#111827', minWidth: 50, textAlign: 'right' }}>{fmt(price * item.qty)}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Discount */}
        <div style={{ padding: '6px 12px', borderTop: '1px solid #F0F2F5', display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <span style={{ color: '#6B7280', fontSize: 11 }}>Discount:</span>
          <input type="number" min={0} value={discVal} onChange={e => setDiscVal(e.target.value)} style={{ ...P.inp, width: 55 }} />
          <select value={discType} onChange={e => setDiscType(e.target.value)} style={{ ...P.inp, width: 55 }}><option value="pct">%</option><option value="flat">$</option></select>
        </div>

        {/* Totals */}
        <div style={{ padding: '8px 12px', borderTop: '1px solid #E8ECF0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6B7280', marginBottom: 3 }}><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
          {discAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#2D6A4F', marginBottom: 3 }}><span>Discount</span><span>−{fmt(discAmt)}</span></div>}
          {couponAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#2D6A4F', marginBottom: 3 }}><span>Coupon ({couponCode})</span><span>−{fmt(couponAmt)}</span></div>}
          {loyaltyAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#2D6A4F', marginBottom: 3 }}><span>Loyalty redemption</span><span>−{fmt(loyaltyAmt)}</span></div>}
          {tipAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#6B7280', marginBottom: 3 }}><span>Tip</span><span>+{fmt(tipAmt)}</span></div>}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800, color: '#111827', borderTop: '1px solid #E8ECF0', paddingTop: 6, marginBottom: 8 }}><span>Total</span><span>{fmt(total)}</span></div>

          {/* Coupon input */}
          <div style={{ display: 'flex', gap: 5, marginBottom: 5 }}>
            <input style={{ ...P.inp, flex: 1, fontFamily: 'monospace', textTransform: 'uppercase' }} placeholder="Coupon code..." value={couponCode} onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponData(null); }} onKeyDown={e => e.key === 'Enter' && applyCoupon()} />
            <button style={P.btn} onClick={applyCoupon}>Apply</button>
          </div>

          {/* Loyalty redemption */}
          {customer && loyaltyBalance > 0 && (
            <div style={{ display: 'flex', gap: 5, marginBottom: 5, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: '#6B7280', whiteSpace: 'nowrap' }}>Points: {loyaltyBalance}</span>
              <input style={{ ...P.inp, flex: 1 }} type="number" placeholder="Redeem points..." value={loyaltyRedeem} onChange={e => setLoyaltyRedeem(e.target.value)} />
            </div>
          )}

          {/* Tip */}
          <div style={{ display: 'flex', gap: 5, marginBottom: 6 }}>
            <input style={{ ...P.inp, flex: 1 }} type="number" placeholder="Tip..." value={tipVal} onChange={e => setTipVal(e.target.value)} />
            <select style={{ ...P.inp, width: 55, padding: '4px 6px' }} value={tipType} onChange={e => setTipType(e.target.value)}><option value="flat">$</option><option value="pct">%</option></select>
          </div>
        </div>

        {/* Payment methods */}
        <div style={{ padding: '0 12px 6px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
          {(paymentMethods.length
            ? paymentMethods
            : [{ key:'cash',name:'Cash' },{ key:'zaad',name:'Zaad' },{ key:'credit',name:'Credit' }]
          ).map(m => (
            <button key={m.key} onClick={() => setPayMethod(m.key)}
              title={m.description || m.name}
              style={{ padding:'6px', borderRadius:6, fontSize:11, fontWeight:600, cursor:'pointer',
                border:`1.5px solid ${payMethod===m.key ? '#1B3A6B' : '#E5E7EB'}`,
                background: payMethod===m.key ? '#1B3A6B' : '#F9FAFB',
                color: payMethod===m.key ? '#fff' : '#374151',
                fontFamily:'inherit' }}>
              {m.name || m.key}
            </button>
          ))}
        </div>

        {/* Payment input */}
        <div style={{ padding: '0 12px 8px' }}>
          {payMethod === 'cash' && (
            <>
              <input type="number" placeholder={`Cash tendered (${fmt(total)})`} value={cashTendered} onChange={e => setCashTendered(e.target.value)} style={{ ...P.inp, marginBottom: 3 }} />
              {cashTendered && <div style={{ fontSize: 12, fontWeight: 700, color: change >= 0 ? '#2D6A4F' : '#A32D2D' }}>Change: {fmt(change)}</div>}
            </>
          )}
          {payMethod === 'split' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 5 }}>
              <input type="number" placeholder="Cash $" value={cashAmt} onChange={e => setCashAmt(e.target.value)} style={P.inp} />
              <input type="number" placeholder="ZAAD $" value={zaadAmt} onChange={e => setZaadAmt(e.target.value)} style={P.inp} />
              <input type="number" placeholder="Card $" value={cardAmt} onChange={e => setCardAmt(e.target.value)} style={P.inp} />
              <div style={{ gridColumn: '1/-1', fontSize: 11, color: Math.abs(splitTotal - total) < 0.01 ? '#2D6A4F' : '#A32D2D', textAlign: 'center', fontWeight: 600 }}>
                {fmt(splitTotal)} / {fmt(total)} {Math.abs(splitTotal - total) < 0.01 ? '✓' : `(${fmt(total - splitTotal)} remaining)`}
              </div>
            </div>
          )}
          {payMethod === 'credit' && customer && (
            <div style={{ fontSize: 11, color: '#854F0B', background: '#FAEEDA', padding: '6px 10px', borderRadius: 6 }}>Credit sale — outstanding balance will increase by {fmt(total)}</div>
          )}
          {payMethod === 'credit' && !customer && (
            <div style={{ fontSize: 11, color: '#A32D2D', background: '#FCEBEB', padding: '6px 10px', borderRadius: 6 }}>Select a customer to use credit</div>
          )}
        </div>

        {/* Checkout button */}
        <div style={{ padding: '0 12px 12px' }}>
          <button onClick={checkout} disabled={!cart.length || processing || (payMethod === 'credit' && !customer)}
            style={{ width: '100%', padding: 13, background: (!cart.length || processing) ? '#D1D5DB' : '#111827', color: '#fff', border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 800, cursor: (!cart.length || processing) ? 'not-allowed' : 'pointer', fontFamily: 'inherit', letterSpacing: 0.3 }}>
            {processing ? 'Processing...' : `Charge ${fmt(total)}`}
          </button>
        </div>
      </div>

      {/* Receipt modal */}
      {receipt && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 12, width: 340, padding: 24, boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ fontSize: 28, marginBottom: 6 }}>{receipt._queued ? '📶' : '✅'}</div>
              <div style={{ fontWeight: 800, fontSize: 16, color: '#111827' }}>{receipt._queued ? 'Sale queued' : 'Sale complete!'}</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 2 }}>{receipt._queued ? 'Will sync automatically when back online' : receipt.businessName}</div>
            </div>
            <div style={{ background: '#F9FAFB', borderRadius: 8, padding: 14, fontSize: 12, lineHeight: 1.8, marginBottom: 16, fontFamily: 'monospace' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Order:</span><span style={{ fontWeight: 700 }}>{receipt.sale_number}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Customer:</span><span>{receipt.customerName}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Cashier:</span><span>{user?.name}</span></div>
              <div style={{ borderTop: '1px dashed #D1D5DB', margin: '6px 0' }} />
              {receipt.items.map(i => {
                const price = i.override_price ?? i.unit_price;
                return <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{i.name} ×{i.qty}</span><span>{fmt(price * i.qty)}</span></div>;
              })}
              <div style={{ borderTop: '1px dashed #D1D5DB', margin: '6px 0' }} />
              {receipt.discount_amount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2D6A4F' }}><span>Discount</span><span>−{fmt(receipt.discount_amount)}</span></div>}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 13 }}><span>TOTAL</span><span>{fmt(receipt.total_amount)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Payment</span><span style={{ textTransform: 'capitalize' }}>{receipt.payment_method}</span></div>
              {receipt.change > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Change</span><span>{fmt(receipt.change)}</span></div>}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              <button onClick={() => { window.print(); }} style={{ padding: 9, borderRadius: 7, border: '1px solid #E5E7EB', background: '#fff', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' }}>🖨 Print</button>
              <button onClick={() => { const msg = `Receipt from ${receipt.businessName}\nOrder: ${receipt.sale_number}\nTotal: ${fmt(receipt.total_amount)}\nThank you!`; window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`); }}
                style={{ padding: 9, borderRadius: 7, border: 'none', background: '#25D366', color: '#fff', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit' }}>💬 WhatsApp</button>
            </div>
            <button onClick={() => setReceipt(null)} style={{ width: '100%', padding: 9, borderRadius: 7, border: '1px solid #E5E7EB', background: '#fff', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit', fontWeight: 600 }}>New sale</button>
          </div>
        </div>
      )}
{/* sellingPrice */}
      {/* Pack-or-unit choice (pharmacy / unit-selling) with FIFO expiry warning */}
      {unitChoice && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 12, width: 380, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ fontWeight: 700, fontSize: 14 }}>{unitChoice.prod.name}</div>
              <button onClick={() => setUnitChoice(null)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: 20 }}>✕</button>
            </div>
            {unitChoice.warning && (
              <div style={{ margin: '12px 16px 0', padding: '10px 12px', borderRadius: 8, fontSize: 12.5, fontWeight: 600,
                background: unitChoice.warning.level === 'EXPIRED' ? '#FEE2E2' : '#FEF3C7',
                color: unitChoice.warning.level === 'EXPIRED' ? '#991B1B' : '#92400E' }}>
                {unitChoice.warning.message}
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, padding: 16 }}>
              <button
                disabled={unitChoice.warning?.level === 'EXPIRED'}
                onClick={() => { addToCart(unitChoice.prod, 1, null, false); setUnitChoice(null); }}
                style={{ flex: 1, padding: '16px 0', borderRadius: 10, border: '1px solid #D1D5DB', background: unitChoice.warning?.level === 'EXPIRED' ? '#F3F4F6' : '#fff', cursor: unitChoice.warning?.level === 'EXPIRED' ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                <div style={{ fontSize: 12, color: '#6B7280', fontWeight: 600 }}>Whole pack{unitChoice.prod.packSize ? ` (${unitChoice.prod.packSize})` : ''}</div>
                <div style={{ fontFamily: 'monospace', fontSize: 17, fontWeight: 700, marginTop: 4 }}>{fmt(unitChoice.prod.sellingPrice)}</div>
              </button>
              <button
                disabled={unitChoice.warning?.level === 'EXPIRED'}
                onClick={() => { addToCart(unitChoice.prod, 1, null, true); setUnitChoice(null); }}
                style={{ flex: 1, padding: '16px 0', borderRadius: 10, border: '2px solid #059669', background: unitChoice.warning?.level === 'EXPIRED' ? '#F3F4F6' : '#ECFDF5', cursor: unitChoice.warning?.level === 'EXPIRED' ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                <div style={{ fontSize: 12, color: '#065F46', fontWeight: 600 }}>Single {unitChoice.prod.unitName || 'unit'}</div>
                <div style={{ fontFamily: 'monospace', fontSize: 17, fontWeight: 700, marginTop: 4, color: '#065F46' }}>{fmt(unitChoice.prod.unitPrice)}</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Camera barcode scanner (BarcodeDetector — Android Chrome) */}
      {showCamera && <CameraScanner
        onDetect={(code) => {
          setShowCamera(false);
          const prod = prods.find(p => p.barcode === code);
          if (prod) handleProductSelect(prod);
          else productsAPI.byBarcode(code).then(r => r.data && handleProductSelect(r.data)).catch(() => toast.error(`No product with barcode ${code}`));
        }}
        onClose={() => setShowCamera(false)} />}

      {/* Variant picker modal */}
      {showVariantModal && variantProduct && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 12, width: 400, maxHeight: '70vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid #E8ECF0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{variantProduct.name}</div>
                <div style={{ fontSize: 11, color: '#6B7280' }}>Select a variant</div>
              </div>
              <button onClick={() => setShowVariantModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: 20 }}>✕</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
              {productVariants.length === 0 && <div style={{ textAlign: 'center', color: '#9CA3AF', padding: 24 }}>No variants available</div>}
              {productVariants.map(v => {
                const stock = parseInt(v.total_stock) || 0;
                return (
                  <div key={v.id} onClick={() => { if (stock > 0) { addToCart(variantProduct, 1, v); setShowVariantModal(false); } }}
                    style={{ padding: '12px 14px', borderRadius: 8, border: '1px solid #E8ECF0', marginBottom: 8, cursor: stock > 0 ? 'pointer' : 'not-allowed', opacity: stock > 0 ? 1 : 0.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{Object.entries(v.attributes || {}).map(([k, val]) => `${k}: ${val}`).join(' · ')}</div>
                      {v.sku && <div style={{ fontSize: 11, color: '#9CA3AF', fontFamily: 'monospace' }}>{v.sku}</div>}
                      <div style={{ fontSize: 11, color: stock > 0 ? '#6B7280' : '#A32D2D', marginTop: 2 }}>{stock > 0 ? `${stock} in stock` : 'Out of stock'}</div>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 16, color: '#1B3A6B' }}>{fmt(v.sellingPrice)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Keyboard shortcut hints */}
      <div style={{ position: 'fixed', bottom: 6, left: 6, fontSize: 9, color: '#9CA3AF', zIndex: 1 }}>
        F1=Cash F2=ZAAD F3=Visa F4=Split F5=Hold F6=Clear F8=Charge /=Search
      </div>
      <Modal open={showShiftModal} onClose={() => setShowShiftModal(false)} title="Open shift" onSave={openShift} saveLabel="Open shift">
        <div style={{ marginBottom: 12 }}>
          <label style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Opening cash float ($)</label>
          <input type="number" value={openingFloat} onChange={e => setOpeningFloat(e.target.value)} style={{ width: '100%', padding: '8px 12px', border: '1px solid #D8DCE3', borderRadius: 7, fontSize: 13, outline: 'none', fontFamily: 'inherit' }} placeholder="0.00" />
        </div>
        <div style={{ fontSize: 12, color: '#6B7280' }}>This records the starting cash in your drawer.</div>
      </Modal>

      {/* Close shift modal */}
      <Modal open={showCloseShift} onClose={() => setShowCloseShift(false)} title="Close shift" onSave={closeShift} saveLabel="Close shift">
        {shift && (
          <div>
            <div style={{ background: '#F4F6F9', borderRadius: 8, padding: 14, marginBottom: 14, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ color: '#6B7280' }}>Opening float</span><span style={{ fontWeight: 600 }}>{fmt(shift.opening_float)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ color: '#6B7280' }}>Total cash sales</span><span style={{ fontWeight: 600 }}>{fmt(shift.total_cash)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}><span style={{ color: '#6B7280' }}>Total ZAAD</span><span style={{ fontWeight: 600 }}>{fmt(shift.total_zaad)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #E8ECF0', paddingTop: 6 }}><span style={{ fontWeight: 700 }}>Total sales</span><span style={{ fontWeight: 700, color: '#1B3A6B' }}>{fmt(shift.total_sales)}</span></div>
            </div>
            <label style={{ fontSize: 11, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', display: 'block', marginBottom: 4 }}>Actual cash in drawer ($)</label>
            <input type="number" value={actualCash} onChange={e => setActualCash(e.target.value)} style={{ width: '100%', padding: '8px 12px', border: '1px solid #D8DCE3', borderRadius: 7, fontSize: 13, outline: 'none', fontFamily: 'inherit' }} placeholder="0.00" />
          </div>
        )}
      </Modal>

      {/* Held sales modal */}
      <Modal open={showHoldsModal} onClose={() => setShowHoldsModal(false)} title={`Held sales (${heldSales.length})`} hideFooter>
        {heldSales.length === 0 && <div style={{ textAlign: 'center', color: '#6B7280', padding: 24 }}>No held sales</div>}
        {heldSales.map(h => {
          const items = typeof h.items === 'string' ? JSON.parse(h.items) : h.items;
          return (
            <div key={h.id} style={{ border: '1px solid #E8ECF0', borderRadius: 8, padding: 14, marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{h.label}</div>
                  {h.customer_name && <div style={{ fontSize: 11, color: '#6B7280' }}>{h.customer_name}</div>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#1B3A6B' }}>{fmt(h.subtotal)}</div>
                  <div style={{ fontSize: 10, color: '#9CA3AF' }}>{items.length} item{items.length > 1 ? 's' : ''}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => retrieveHeld(h)} style={{ flex: 1, padding: '7px', borderRadius: 6, border: 'none', background: '#1B3A6B', color: '#fff', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Retrieve</button>
                <button onClick={async () => { await salesAPI.deleteHeld(h.id); salesAPI.held().then(r => setHeldSales(r.data.held_sales || [])); }} style={{ padding: '7px 12px', borderRadius: 6, border: '1px solid #F09595', background: '#fff', color: '#A32D2D', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}>Delete</button>
              </div>
            </div>
          );
        })}
      </Modal>
    </div>
  );
}


// ── Camera barcode scanner ──────────────────────────────────────────
// Native BarcodeDetector (Android Chrome — the deployment fleet).
// Falls back gracefully with a clear message where unsupported.
function CameraScanner({ onDetect, onClose }) {
  const videoRef = useRef(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let stream, raf, stopped = false;
    const supported = 'BarcodeDetector' in window;
    if (!supported) { setError('Camera scanning needs Chrome on Android. Use the scan field instead.'); return; }
    const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'code_128', 'upc_a', 'qr_code'] });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .then(s => {
        stream = s;
        if (videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play(); }
        const tick = async () => {
          if (stopped) return;
          try {
            const codes = videoRef.current?.readyState === 4 ? await detector.detect(videoRef.current) : [];
            if (codes.length) { stopped = true; stream.getTracks().forEach(t => t.stop()); return onDetect(codes[0].rawValue); }
          } catch { /* keep scanning */ }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      })
      .catch(() => setError('Camera unavailable. Check permissions, or use the scan field.'));
    return () => { stopped = true; cancelAnimationFrame(raf); stream && stream.getTracks().forEach(t => t.stop()); };
  }, [onDetect]);
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 400, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      {error
        ? <div style={{ color: '#fff', textAlign: 'center', maxWidth: 300, fontSize: 14 }}>{error}</div>
        : <>
            <video ref={videoRef} muted playsInline style={{ width: '100%', maxWidth: 420, borderRadius: 12 }} />
            <div style={{ color: '#fff', fontSize: 13, marginTop: 14, opacity: .8 }}>Point the camera at a barcode</div>
          </>}
      <button onClick={onClose} style={{ marginTop: 18, padding: '10px 28px', borderRadius: 999, border: 'none', background: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Close</button>
    </div>
  );
}
