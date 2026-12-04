import { Component } from 'react';

/** Catches a crash in one tab so the rest of the app, and the saved library, stay usable. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn('[Petal & Page] A screen failed to draw:', error?.message || error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center" role="alert">
        <h2 className="text-[26px] mb-2">Something wilted.</h2>
        <p className="text-[16px] text-ink/75 mb-5">
          This screen hit a problem. Your library is safe in this browser. Reloading usually fixes it.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="font-display font-semibold text-[15px] px-5 py-2 rounded-full bg-ink text-white hover:bg-ink/85"
        >
          Reload
        </button>
      </div>
    );
  }
}
