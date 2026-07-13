import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 bg-card-bg rounded-xl border border-danger/30 m-6 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-12 h-12 text-danger mb-4" />
          <h2 className="text-lg font-bold text-text-dark mb-2">Something went wrong</h2>
          <p className="text-sm text-text-muted mb-4">An unexpected error occurred in this component.</p>
          <div className="bg-input-solid p-4 rounded text-left text-xs font-mono text-danger w-full overflow-auto max-h-40">
            {this.state.error?.toString()}
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="mt-6 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded font-semibold transition-all cursor-pointer"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
