import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto mt-20 max-w-sm p-6 text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <button className="btn mt-4" onClick={() => window.location.assign('/')}>Reload Voyago</button>
      </div>
    );
  }
}
