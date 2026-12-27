import { Component } from "react";

export class SectionErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || "Section failed to load" };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div className="panel p-5 text-sm text-[#991B1B] bg-[#FEF2F2] border-[#FECACA] space-y-2">
          <p className="font-semibold">{this.props.title || "Panel unavailable"}</p>
          <p className="text-xs text-[#7F1D1D]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="control-radius px-3 py-1.5 text-xs font-semibold bg-white border border-[#FECACA] text-[#991B1B] cursor-pointer"
          >
            Retry section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
