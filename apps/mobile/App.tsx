import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import { IntegrityWarning } from "./src/features/security/IntegrityWarning";

export default function App() {
  return (
    <View style={styles.container}>
      <IntegrityWarning />
      <Text style={styles.title}>Sidewalk</Text>
      <Text style={styles.subtitle}>Mobile foundation</Text>
      <StatusBar style="auto" />
    </View>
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
