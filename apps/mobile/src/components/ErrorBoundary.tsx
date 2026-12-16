import React, { Component, ErrorInfo, ReactNode } from "react";
import { Linking, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { captureError } from "../utils/monitoring";

const SUPPORT_URL = "https://github.com/Sidewalk-Works/Sidewalk/issues";

interface Props { children: ReactNode }
interface State { hasError: boolean; attempt: number }

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, attempt: 0 };

  public static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  // React calls this once per caught error, so each is reported once.
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    captureError(error, errorInfo.componentStack ?? undefined);
  }

  private retry = () => this.setState(({ attempt }) => ({ hasError: false, attempt: attempt + 1 }));

  public render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text accessibilityRole="header">Something went wrong.</Text>
          <TouchableOpacity testID="error-retry" accessibilityRole="button" style={styles.action} onPress={this.retry}>
            <Text>Try again</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="link" style={styles.action} onPress={() => void Linking.openURL(SUPPORT_URL)}>
            <Text>Contact support</Text>
          </TouchableOpacity>
        </View>
      );
    }
    // A new key remounts the children from scratch after a retry.
    return <React.Fragment key={this.state.attempt}>{this.props.children}</React.Fragment>;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  action: { marginTop: 16, padding: 12 },
});
