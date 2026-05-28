"use client";

import React from 'react';

type QuantumErrorBoundaryProps = {
  children?: React.ReactNode;
  fallback?: React.ReactNode | (() => React.ReactNode);
  onError?: (error: unknown, info: React.ErrorInfo) => void;
};

type QuantumErrorBoundaryState = {
  hasError: boolean;
};

export class QuantumErrorBoundary extends React.Component<QuantumErrorBoundaryProps, QuantumErrorBoundaryState> {
  constructor(props: QuantumErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): QuantumErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    if (typeof console !== 'undefined' && console.error) {
      console.error('QuantumErrorBoundary caught an error:', error, info);
    }

    if (typeof this.props.onError === 'function') {
      this.props.onError(error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      return typeof this.props.fallback === 'function' ? this.props.fallback() : this.props.fallback ?? null;
    }

    return this.props.children;
  }
}