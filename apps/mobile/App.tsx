import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import { ErrorBoundary } from "./src/components/ErrorBoundary";
import { initMonitoring } from "./src/utils/monitoring";

initMonitoring();

function Root() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sidewalk</Text>
      <Text style={styles.subtitle}>Mobile foundation</Text>
      <StatusBar style="auto" />
    </View>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center"
  },
  title: {
    fontSize: 24,
    fontWeight: "600"
  },
  subtitle: {
    marginTop: 8,
    color: "#666"
  }
});
