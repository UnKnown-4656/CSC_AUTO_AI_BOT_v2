import React from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#020617] text-white">
          <div className="glass-panel max-w-lg w-full p-10 text-center space-y-6 border-red-500/30">
            <div className="flex justify-center">
                <div className="p-4 bg-red-500/10 rounded-full text-red-500">
                    <AlertTriangle size={48} />
                </div>
            </div>
            <div className="space-y-2">
                <h2 className="text-2xl font-bold">System Exception Detected</h2>
                <p className="text-slate-400 text-sm">
                    The frontend encountered an unexpected error. This has been logged for the architect.
                </p>
            </div>
            
            <div className="bg-black/40 p-4 rounded-xl text-left overflow-auto max-h-32 font-mono text-[10px] text-red-400 border border-red-500/10">
                {this.state.error?.toString()}
            </div>

            <button 
              onClick={() => window.location.reload()}
              className="btn-primary w-full py-4"
            >
              <RefreshCcw size={18} />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
