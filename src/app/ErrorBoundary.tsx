import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '@/shared/ui';

interface State {
  error: Error | null;
}

/** Catches render errors of a subtree so one broken widget does not blank the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="state state--error" role="alert">
        <h4>Что-то пошло не так</h4>
        <p className="mono">{this.state.error.message}</p>
        <Button variant="secondary" onClick={() => this.setState({ error: null })}>
          Попробовать снова
        </Button>
      </div>
    );
  }
}
