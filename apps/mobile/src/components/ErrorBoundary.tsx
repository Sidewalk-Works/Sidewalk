import React, { Component, ErrorInfo, ReactNode } from "react";
import { Text, View } from "react-native";
import { reportError } from "../utils/log";

interface Props { children: ReactNode }
interface State { hasError: boolean }

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };
  public static getDerivedStateFromError(_: Error): State { return { hasError: true }; }
  public componentDidCatch(error: Error, errorInfo: ErrorInfo) { reportError(error, errorInfo); }
  public render() {
    if (this.state.hasError) return <View><Text>An error occurred.</Text></View>;
    return this.props.children;
  }
}
