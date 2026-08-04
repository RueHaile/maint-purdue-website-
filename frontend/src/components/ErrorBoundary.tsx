import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
    children: ReactNode;
}

interface ErrorBoundaryState {
    error: Error | null;
}

// A render error anywhere below this unmounts everything up to the nearest
// boundary — without one, a single broken page takes the whole app (nav
// included) down to a blank screen. This keeps that failure contained.
class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { error: null };

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error('Unhandled error in app tree:', error, info.componentStack);
    }

    render() {
        if (this.state.error) {
            return (
                <div className="error-msg" style={{ margin: '40px auto', maxWidth: '480px', textAlign: 'center' }}>
                    <p>Something went wrong loading this page.</p>
                    <p style={{ opacity: 0.7, fontSize: '0.85em' }}>{this.state.error.message}</p>
                    <a href="/">← Back to Dashboard</a>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
