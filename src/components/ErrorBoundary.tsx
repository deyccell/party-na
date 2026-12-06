/**
 * src/components/ErrorBoundary.tsx
 *
 * Catches React render/lifecycle errors and shows an on-screen fallback
 * instead of letting the error propagate and take down the native app (which
 * on iOS in Expo Go looks like an instant crash to the home screen).
 *
 * Note: error boundaries catch render-time errors, not async/event-handler
 * errors — those are guarded separately with try/catch.
 */

import React, { Component, ReactNode } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error(
      '[ErrorBoundary] caught render error:',
      error,
      info.componentStack
    );
  }

  private handleRetry = () => {
    this.setState({ error: null });
  };

  private handleBack = () => {
    this.setState({ error: null });
    try {
      router.replace('/');
    } catch {
      // Navigation unavailable — ignore.
    }
  };

  render() {
    const { error } = this.state;

    if (error) {
      return (
        <View style={styles.root}>
          <Text style={styles.title}>OOPS!</Text>
          <Text style={styles.subtitle}>Something went wrong.</Text>
          <View style={styles.detailCard}>
            <Text style={styles.detail} numberOfLines={8}>
              {error.message || 'Unknown render error'}
            </Text>
          </View>
          <View style={styles.row}>
            <TouchableOpacity style={styles.btn} onPress={this.handleRetry}>
              <Text style={styles.btnText}>TRY AGAIN</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.btnAlt]}
              onPress={this.handleBack}
            >
              <Text style={styles.btnText}>BACK TO MENU</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const INK = '#111111';

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFF3D6',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 44,
    fontWeight: '900',
    color: INK,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#4B4230',
    marginTop: 4,
    marginBottom: 16,
  },
  detailCard: {
    maxWidth: 560,
    backgroundColor: '#FFFFFF',
    borderWidth: 3,
    borderColor: INK,
    borderRadius: 12,
    padding: 12,
    marginBottom: 20,
  },
  detail: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7A2E2E',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  btn: {
    backgroundColor: '#FFD93D',
    borderWidth: 3,
    borderColor: INK,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  btnAlt: {
    backgroundColor: '#FFFFFF',
  },
  btnText: {
    fontSize: 14,
    fontWeight: '900',
    color: INK,
    letterSpacing: 1,
  },
});
