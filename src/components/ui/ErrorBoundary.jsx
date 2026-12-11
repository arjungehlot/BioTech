import React from 'react';
export default class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(e, i) { console.error(e, i); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="p-8 max-w-xl mx-auto mt-16 card">
        <h2 className="text-base font-semibold text-red-700 mb-2">Something went wrong on this page</h2>
        <pre className="text-xs bg-slate-50 p-3 rounded-lg overflow-auto mb-4">{String(this.state.error?.message || this.state.error)}</pre>
        <div className="flex gap-2">
          <button className="btn-primary" onClick={() => this.setState({ error: null })}>Try again</button>
          <button className="btn-outline" onClick={() => { window.location.hash = '#/'; window.location.reload(); }}>Go to dashboard</button>
        </div>
      </div>
    );
  }
}
