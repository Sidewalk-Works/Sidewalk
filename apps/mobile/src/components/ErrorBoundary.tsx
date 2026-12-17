import React, { Component, ErrorInfo, ReactNode } from "react";
import { Text, View } from "react-native";
import { announceForScreenReader } from "../utils/a11y";

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };
  public static getDerivedStateFromError(): State { return { hasError: true }; }
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    announceForScreenReader("An error occurred while showing this screen.");
    console.error(error, errorInfo);
  }
  public render() {
    if (this.state.hasError) return <View><Text accessibilityRole="alert">An error occurred while showing this screen.</Text></View>;
    return this.props.children;
  }
}
