import React from "react";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** When this value changes, a crashed boundary resets and renders children again. */
  resetKey?: string;
  /** Full-viewport fallback for the app root; compact fallback inside a page area. */
  fullScreen?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches render errors so a single broken page shows a clear message with a
 * reload button instead of unmounting the whole app into a blank screen.
 */
export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Page crashed:", error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main
        role="alert"
        className={`grid ${
          this.props.fullScreen === false ? "min-h-[60vh]" : "min-h-dvh"
        } place-items-center bg-white dark:bg-neutral-950 text-gray-900 dark:text-neutral-100 p-6`}
      >
        <section className="max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-semibold">Legal Advisories</h1>
          <p className="text-sm text-gray-500 dark:text-neutral-400">
            Something went wrong while opening this page. Your saved work is
            not affected. Reload the page to try again.
          </p>
          <div className="flex items-center justify-center gap-6">
            <button
              className="px-4 py-2 text-sm font-medium text-white dark:text-black bg-black dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-200 rounded-lg transition-colors"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
            <a className="text-sm underline" href="/">
              Go to home
            </a>
          </div>
        </section>
      </main>
    );
  }
}
