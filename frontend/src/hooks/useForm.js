import { useState, useCallback, useRef } from 'react';

/**
 * useForm
 *
 * Manages form state with field-level validation, touched tracking,
 * and submission handling. Mirrors the Zod schemas on the backend
 * to catch errors before they hit the network.
 *
 * Usage:
 *   const { values, errors, touched, handleChange, handleSubmit, isSubmitting } = useForm({
 *     initialValues: { name: '', email: '' },
 *     validate: (vals) => {
 *       const errs = {};
 *       if (!vals.name) errs.name = 'Name is required';
 *       if (!vals.email.includes('@')) errs.email = 'Invalid email';
 *       return errs;
 *     },
 *     onSubmit: async (vals) => { await api.create(vals); },
 *   });
 */
export const useForm = ({ initialValues, validate, onSubmit }) => {
  const [values, setValues] = useState(initialValues || {});
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const lastValues = useRef(initialValues);

  const runValidation = useCallback((vals) => {
    if (!validate) return {};
    return validate(vals) || {};
  }, [validate]);

  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const newVal = type === 'checkbox' ? checked : value;
    setValues(prev => {
      const updated = { ...prev, [name]: newVal };
      // Validate on change only for already-touched fields
      if (touched[name]) {
        const errs = runValidation(updated);
        setErrors(prev => ({ ...prev, [name]: errs[name] }));
      }
      return updated;
    });
  }, [touched, runValidation]);

  // For programmatic value setting (dropdowns, date pickers, etc.)
  const setValue = useCallback((name, value) => {
    setValues(prev => {
      const updated = { ...prev, [name]: value };
      if (touched[name]) {
        const errs = runValidation(updated);
        setErrors(prev => ({ ...prev, [name]: errs[name] }));
      }
      return updated;
    });
  }, [touched, runValidation]);

  const setValues_ = useCallback((newValues) => {
    setValues(typeof newValues === 'function' ? newValues : { ...newValues });
  }, []);

  const handleBlur = useCallback((e) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    const errs = runValidation(values);
    setErrors(prev => ({ ...prev, [name]: errs[name] }));
  }, [values, runValidation]);

  const handleSubmit = useCallback(async (e) => {
    if (e?.preventDefault) e.preventDefault();
    // Mark all fields as touched
    const allTouched = Object.keys(values).reduce((acc, k) => ({ ...acc, [k]: true }), {});
    setTouched(allTouched);
    // Run full validation
    const errs = runValidation(values);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);
    try {
      await onSubmit(values);
      setSubmitSuccess(true);
    } catch (err) {
      const message = err.response?.data?.errors
        ? err.response.data.errors.map(e => `${e.field}: ${e.message}`).join(', ')
        : err.response?.data?.title || err.message || 'An error occurred';
      setSubmitError(message);
      // Map server-side field errors back to form
      if (err.response?.data?.errors) {
        const fieldErrors = {};
        err.response.data.errors.forEach(e => { fieldErrors[e.field] = e.message; });
        setErrors(fieldErrors);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [values, runValidation, onSubmit]);

  const reset = useCallback((newInitial) => {
    const vals = newInitial || initialValues || {};
    setValues(vals);
    setErrors({});
    setTouched({});
    setSubmitError(null);
    setSubmitSuccess(false);
    setIsSubmitting(false);
  }, [initialValues]);

  // Get props for an input field
  const getFieldProps = useCallback((name) => ({
    name,
    value: values[name] ?? '',
    onChange: handleChange,
    onBlur: handleBlur,
  }), [values, handleChange, handleBlur]);

  // Error display helper — only show errors for touched fields
  const getFieldError = useCallback((name) => {
    return touched[name] ? errors[name] : undefined;
  }, [touched, errors]);

  const isValid = Object.keys(runValidation(values)).length === 0;

  return {
    values, errors, touched, isSubmitting, submitError, submitSuccess, isValid,
    handleChange, handleBlur, handleSubmit,
    setValue, setValues: setValues_, reset,
    getFieldProps, getFieldError,
  };
};

// ── Built-in validators ───────────────────────────────────────────────────────
export const validators = {
  required: (value) => (!value && value !== 0) ? 'This field is required' : undefined,

  email: (value) => {
    if (!value) return undefined;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? undefined : 'Invalid email address';
  },

  minLength: (min) => (value) =>
    (!value || value.length < min) ? `Must be at least ${min} characters` : undefined,

  maxLength: (max) => (value) =>
    (value && value.length > max) ? `Must be at most ${max} characters` : undefined,

  min: (minimum) => (value) =>
    (value !== '' && parseFloat(value) < minimum) ? `Must be at least ${minimum}` : undefined,

  max: (maximum) => (value) =>
    (value !== '' && parseFloat(value) > maximum) ? `Must be at most ${maximum}` : undefined,

  positive: (value) => (parseFloat(value) <= 0) ? 'Must be greater than 0' : undefined,

  nonNegative: (value) => (parseFloat(value) < 0) ? 'Must be 0 or greater' : undefined,

  phone: (value) => {
    if (!value) return undefined;
    return /^[+\d\s\-()]{7,20}$/.test(value) ? undefined : 'Invalid phone number';
  },

  pin: (value) => {
    if (!value) return undefined;
    return /^\d{4,10}$/.test(value) ? undefined : 'PIN must be 4-10 digits';
  },

  // Compose multiple validators — returns first error
  compose: (...fns) => (value) => {
    for (const fn of fns) {
      const error = fn(value);
      if (error) return error;
    }
    return undefined;
  },
};

// ── FormField component — renders label + input + error ───────────────────────
export const FormField = ({ label, error, children, required, col }) => (
  <div style={{ marginBottom: 14, gridColumn: col }}>
    <label style={{
      fontSize: 11, color: '#6B7280', fontWeight: 600,
      textTransform: 'uppercase', letterSpacing: 0.3, display: 'block', marginBottom: 4,
    }}>
      {label} {required && <span style={{ color: '#A32D2D' }}>*</span>}
    </label>
    {children}
    {error && (
      <div style={{ fontSize: 11, color: '#A32D2D', marginTop: 4, display: 'flex', gap: 4 }}>
        <span>⚠</span> {error}
      </div>
    )}
  </div>
);

// ── InputWithValidation — styled input that shows error state ─────────────────
export const Input = ({ error, style, ...props }) => (
  <input
    style={{
      width: '100%', padding: '8px 12px', boxSizing: 'border-box',
      border: `1.5px solid ${error ? '#F09595' : '#D8DCE3'}`,
      borderRadius: 7, fontSize: 13, fontFamily: 'inherit',
      outline: 'none', color: '#1A1A2E', background: '#fff',
      transition: 'border-color 0.15s',
      ...style,
    }}
    {...props}
  />
);

export default useForm;
