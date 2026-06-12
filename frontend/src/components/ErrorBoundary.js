import React from 'react';

// ── Route-level error boundary ────────────────────────────────────────────────
// Catches any unhandled error thrown by a page component.
// Shows a recovery UI instead of crashing the entire app.
export class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    // Report to your error tracking service here
    // e.g. Sentry.captureException(error, { extra: errorInfo });
    console.error('[ErrorBoundary]', error, errorInfo);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div style={{
        flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 40, fontFamily: '-apple-system, sans-serif', background: '#F4F6F9',
      }}>
        <div style={{
          background: '#fff', border: '1px solid #E8ECF0', borderRadius: 12,
          padding: '36px 40px', maxWidth: 520, width: '100%', textAlign: 'center',
        }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>⚠️</div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 8 }}>
            Something went wrong
          </h2>
          <p style={{ color: '#6B7280', fontSize: 13, marginBottom: 24, lineHeight: 1.6 }}>
            This page encountered an unexpected error. Your data is safe — this is a display issue only.
          </p>
          {process.env.NODE_ENV !== 'production' && this.state.error && (
            <pre style={{
              background: '#F4F6F9', borderRadius: 8, padding: 12, fontSize: 11,
              textAlign: 'left', overflowX: 'auto', marginBottom: 20, color: '#A32D2D',
            }}>
              {this.state.error.toString()}
              {this.state.errorInfo?.componentStack}
            </pre>
          )}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              onClick={() => this.setState({ hasError: false, error: null, errorInfo: null })}
              style={{
                padding: '9px 18px', borderRadius: 8, border: '1px solid #D8DCE3',
                background: '#fff', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit',
              }}>
              Try again
            </button>
            <button
              onClick={() => window.location.href = '/'}
              style={{
                padding: '9px 18px', borderRadius: 8, border: 'none',
                background: '#1B3A6B', color: '#fff', cursor: 'pointer',
                fontSize: 13, fontWeight: 600, fontFamily: 'inherit',
              }}>
              Go to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }
}

// ── Widget-level error boundary ───────────────────────────────────────────────
// Wraps individual cards/widgets. On error shows a small inline fallback
// instead of crashing the entire page.
export class WidgetErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error(`[WidgetErrorBoundary: ${this.props.name}]`, error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div style={{
        background: '#FAFBFC', border: '1px solid #E8ECF0', borderRadius: 8,
        padding: '20px 16px', textAlign: 'center', color: '#9CA3AF', fontSize: 12,
      }}>
        <div style={{ marginBottom: 6 }}>⚠</div>
        <div>{this.props.name || 'This section'} could not be loaded</div>
        <button
          onClick={() => this.setState({ hasError: false })}
          style={{
            marginTop: 8, padding: '4px 10px', border: '1px solid #D8DCE3',
            borderRadius: 5, background: '#fff', cursor: 'pointer',
            fontSize: 11, color: '#6B7280', fontFamily: 'inherit',
          }}>
          Retry
        </button>
      </div>
    );
  }
}

// ── withErrorBoundary HOC ─────────────────────────────────────────────────────
// Wraps any component in a RouteErrorBoundary without changing the component.
export const withErrorBoundary = (Component, name) => {
  const Wrapped = (props) => (
    <RouteErrorBoundary>
      <Component {...props} />
    </RouteErrorBoundary>
  );
  Wrapped.displayName = `WithErrorBoundary(${name || Component.displayName || Component.name})`;
  return Wrapped;
};
