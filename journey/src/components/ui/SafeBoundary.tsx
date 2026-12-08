"use client";

import { Component, type ReactNode } from "react";

/**
 * Keeps one broken piece (a 3D map, a visual) from taking the whole page down.
 * Shows `fallback` instead, and tries again whenever `resetKey` changes
 * (for example a different station or a new date from the date tool).
 */
export default class SafeBoundary extends Component<
  { children: ReactNode; fallback: ReactNode; resetKey?: string | number },
  { failed: boolean; key?: string | number }
> {
  state: { failed: boolean; key?: string | number } = { failed: false, key: this.props.resetKey };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(props: { resetKey?: string | number }, state: { failed: boolean; key?: string | number }) {
    return props.resetKey !== state.key ? { failed: false, key: props.resetKey } : null;
  }

  componentDidCatch(error: unknown) {
    console.error("SafeBoundary caught:", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
