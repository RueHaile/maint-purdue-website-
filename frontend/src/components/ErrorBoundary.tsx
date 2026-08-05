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
                <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
                    <div className="bg-white shadow rounded-lg p-8 max-w-md text-center flex flex-col gap-2">
                        <p className="text-gray-900 font-medium">Something went wrong loading this page.</p>
                        <p className="text-sm text-gray-500">{this.state.error.message}</p>
                        <a href="/" className="text-indigo-600 hover:text-indigo-700 mt-2">← Back to Dashboard</a>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
