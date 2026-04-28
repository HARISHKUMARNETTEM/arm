import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
    errorInfo?: ErrorInfo;
}

class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Error caught by boundary:', error, errorInfo);
        this.setState({ errorInfo });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    padding: '2rem',
                    textAlign: 'center',
                    maxWidth: '600px',
                    margin: '4rem auto'
                }}>
                    <h1 style={{ color: '#dc2626', marginBottom: '1rem' }}>
                        Oops! Something went wrong
                    </h1>
                    <p style={{ color: '#64748b', marginBottom: '2rem' }}>
                        {this.state.error?.message || 'An unexpected error occurred'}
                    </p>
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            padding: '0.75rem 1.5rem',
                            background: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.5rem',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            fontWeight: 600
                        }}
                    >
                        Reload Page
                    </button>
                    {import.meta.env.DEV && this.state.errorInfo && (
                        <details style={{
                            marginTop: '2rem',
                            textAlign: 'left',
                            background: '#f1f5f9',
                            padding: '1rem',
                            borderRadius: '0.5rem'
                        }}>
                            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                                Error Details (Development Only)
                            </summary>
                            <pre style={{
                                marginTop: '1rem',
                                fontSize: '0.875rem',
                                overflow: 'auto'
                            }}>
                                {this.state.errorInfo.componentStack}
                            </pre>
                        </details>
                    )}
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
