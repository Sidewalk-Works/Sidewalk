import { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import { AnalyticsToggle, loadAnalyticsChoice } from "./src/components/AnalyticsToggle";
import { FlagOverrides } from "./src/config/FlagOverrides";
import { loadRemoteFlags } from "./src/config/flags";
import { UpdateGate } from "./src/features/update/UpdateGate";
import { track } from "./src/utils/analytics";

// Point this at a JSON document holding the flags and `minimumMobileVersion`.
const CONFIG_URL = process.env.EXPO_PUBLIC_CONFIG_URL;
const APP_VERSION: string = require("./app.json").expo.version;

export default function App() {
  useEffect(() => {
    void loadAnalyticsChoice().then(() => track("app_opened"));
    if (CONFIG_URL) void loadRemoteFlags(CONFIG_URL);
  }, []);

  return (
    <UpdateGate url={CONFIG_URL} version={APP_VERSION}>
      <View style={styles.container}>
        <Text style={styles.title}>Sidewalk</Text>
        <Text style={styles.subtitle}>Mobile foundation</Text>
        <AnalyticsToggle />
        <FlagOverrides />
        <StatusBar style="auto" />
      </View>
    </UpdateGate>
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
