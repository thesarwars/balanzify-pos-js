/**
 * Frontend unit tests — React 18 compatible.
 * Uses @testing-library/react renderHook (not the separate react-hooks package).
 */

import { renderHook, act } from '@testing-library/react';
import { useForm, validators } from '../hooks/useForm';

// ── useForm ───────────────────────────────────────────────────────────────────
describe('useForm', () => {
  const makeHook = (overrides = {}) => renderHook(() => useForm({
    initialValues: { name: '', email: '', price: '' },
    validate: (vals) => {
      const errs = {};
      if (!vals.name) errs.name = 'Name is required';
      if (vals.email && !vals.email.includes('@')) errs.email = 'Invalid email';
      return errs;
    },
    onSubmit: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  }));

  test('initializes with correct state', () => {
    const { result } = makeHook();
    expect(result.current.values).toEqual({ name: '', email: '', price: '' });
    expect(result.current.errors).toEqual({});
    expect(result.current.isSubmitting).toBe(false);
  });

  test('handleChange updates value', () => {
    const { result } = makeHook();
    act(() => result.current.handleChange({ target: { name: 'name', value: 'Ahmed', type: 'text', checked: false } }));
    expect(result.current.values.name).toBe('Ahmed');
  });

  test('handleBlur marks field touched and shows error', () => {
    const { result } = makeHook();
    act(() => result.current.handleBlur({ target: { name: 'name' } }));
    expect(result.current.touched.name).toBe(true);
    expect(result.current.getFieldError('name')).toBe('Name is required');
  });

  test('untouched field does not show error', () => {
    const { result } = makeHook();
    expect(result.current.getFieldError('name')).toBeUndefined();
  });

  test('blocks submission when invalid', async () => {
    const onSubmit = jest.fn();
    const { result } = makeHook({ onSubmit });
    await act(async () => result.current.handleSubmit());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(result.current.errors.name).toBeTruthy();
  });

  test('calls onSubmit with valid data', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { result } = makeHook({ onSubmit });
    act(() => result.current.setValue('name', 'Ahmed'));
    await act(async () => result.current.handleSubmit());
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Ahmed' }));
  });

  test('reset clears all state', () => {
    const { result } = makeHook();
    act(() => {
      result.current.handleChange({ target: { name: 'name', value: 'Ahmed', type: 'text' } });
      result.current.handleBlur({ target: { name: 'name' } });
    });
    act(() => result.current.reset());
    expect(result.current.values.name).toBe('');
    expect(result.current.touched).toEqual({});
  });

  test('checkbox sets boolean value', () => {
    const { result } = renderHook(() => useForm({ initialValues: { active: false }, onSubmit: jest.fn() }));
    act(() => result.current.handleChange({ target: { name: 'active', type: 'checkbox', checked: true } }));
    expect(result.current.values.active).toBe(true);
  });
});

// ── Validators ─────────────────────────────────────────────────────────────────
describe('validators', () => {
  test('required rejects empty values', () => {
    expect(validators.required('')).toBeTruthy();
    expect(validators.required(null)).toBeTruthy();
    expect(validators.required(undefined)).toBeTruthy();
  });
  test('required accepts 0', () => { expect(validators.required(0)).toBeUndefined(); });
  test('required accepts valid string', () => { expect(validators.required('Ahmed')).toBeUndefined(); });
  test('email rejects invalid format', () => { expect(validators.email('not-an-email')).toBeTruthy(); });
  test('email accepts valid address', () => { expect(validators.email('a@b.com')).toBeUndefined(); });
  test('email skips empty string', () => { expect(validators.email('')).toBeUndefined(); });
  test('minLength rejects short strings', () => { expect(validators.minLength(6)('abc')).toBeTruthy(); });
  test('minLength accepts long enough strings', () => { expect(validators.minLength(6)('abcdef')).toBeUndefined(); });
  test('min rejects below minimum', () => { expect(validators.min(0)(-1)).toBeTruthy(); });
  test('min accepts zero', () => { expect(validators.min(0)(0)).toBeUndefined(); });
  test('pin rejects letters', () => { expect(validators.pin('abc')).toBeTruthy(); });
  test('pin rejects too short', () => { expect(validators.pin('12')).toBeTruthy(); });
  test('pin accepts 4 digits', () => { expect(validators.pin('1234')).toBeUndefined(); });
  test('compose returns first error', () => {
    const v = validators.compose(validators.required, validators.minLength(6));
    expect(v('')).toBeTruthy();
    expect(v('abc')).toBeTruthy();
    expect(v('abcdef')).toBeUndefined();
  });
});

// ── i18n logic ─────────────────────────────────────────────────────────────────
describe('i18n translation logic', () => {
  const dicts = {
    en: { 'pos.total': 'Total', 'pos.inStock': '{{count}} in stock' },
    so: { 'pos.total': 'Wadarta', 'pos.inStock': '{{count}} ayaa jira' },
  };
  const t = (locale, key, vars = {}) => {
    const dict = dicts[locale] || dicts.en;
    let str = dict[key] || dicts.en[key] || key;
    Object.entries(vars).forEach(([k, v]) => { str = str.replace(new RegExp(`{{${k}}}`, 'g'), String(v)); });
    return str;
  };
  test('English translation', () => { expect(t('en', 'pos.total')).toBe('Total'); });
  test('Somali translation', () => { expect(t('so', 'pos.total')).toBe('Wadarta'); });
  test('variable interpolation', () => { expect(t('en', 'pos.inStock', { count: 42 })).toBe('42 in stock'); });
  test('Somali variable interpolation', () => { expect(t('so', 'pos.inStock', { count: 5 })).toBe('5 ayaa jira'); });
  test('returns key for missing translation', () => { expect(t('en', 'missing.key')).toBe('missing.key'); });
});

// ── VirtualList windowing math ─────────────────────────────────────────────────
describe('VirtualList windowing', () => {
  const calc = ({ total, rowHeight, containerHeight, scrollTop, overscan }) => {
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
    const visible = Math.ceil(containerHeight / rowHeight);
    const end = Math.min(total - 1, start + visible + overscan * 2);
    return { start, end, count: end - start + 1 };
  };
  const base = { total: 1000, rowHeight: 48, containerHeight: 600, overscan: 5 };

  test('renders small subset at top', () => {
    const { count } = calc({ ...base, scrollTop: 0 });
    expect(count).toBeLessThan(50);
    expect(count).toBeGreaterThan(0);
  });
  test('start never goes below 0', () => {
    const { start } = calc({ ...base, scrollTop: 0 });
    expect(start).toBe(0);
  });
  test('end never exceeds total - 1', () => {
    const { end } = calc({ ...base, scrollTop: 999 * 48 });
    expect(end).toBeLessThanOrEqual(999);
  });
  test('renders far fewer rows than total', () => {
    const { count } = calc({ ...base, scrollTop: 0 });
    expect(count).toBeLessThan(base.total / 10);
  });
  test('window shifts correctly when scrolled', () => {
    const { start } = calc({ ...base, scrollTop: 200 * 48 });
    expect(start).toBeLessThanOrEqual(200);
    expect(start).toBeGreaterThan(190);
  });
});
