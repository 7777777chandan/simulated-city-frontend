import { Component } from "react";

export class SectionErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      this.props.fallback ?? (
        <section className="panel">
          <p className="empty">{this.props.title}. Reload the page to try again.</p>
        </section>
      )
    );
  }
}
