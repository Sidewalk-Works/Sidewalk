import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { Onboarding } from "./src/features/onboarding/Onboarding";
import { hasSeenOnboarding, markOnboardingSeen } from "./src/features/onboarding/onboardingStore";
import { Screen } from "./src/ui/Screen";

// Required inside `__DEV__` so production bundles drop the module entirely.
const DebugMenu: React.ComponentType<{ onClose: () => void }> | null = __DEV__
  ? require("./src/features/debug/DebugMenu").default
  : null;

export default function App() {
  const [view, setView] = useState<"loading" | "onboarding" | "home" | "debug">("loading");

  useEffect(() => {
    void hasSeenOnboarding().then((seen) => setView(seen ? "home" : "onboarding"));
  }, []);

  if (view === "loading") return null;
  if (view === "onboarding") {
    return (
      <Onboarding
        onDone={() => {
          setView("home");
          void markOnboardingSeen();
        }}
      />
    );
  }
  if (view === "debug" && DebugMenu) return <DebugMenu onClose={() => setView("home")} />;

  return (
    <Screen>
      <Text style={styles.title} onLongPress={DebugMenu ? () => setView("debug") : undefined}>
        Sidewalk
      </Text>
      <Text style={styles.subtitle}>Mobile foundation</Text>
      {/* There is no settings screen yet, so the introduction is replayed from here. */}
      <TouchableOpacity accessibilityRole="button" style={styles.link} onPress={() => setView("onboarding")}>
        <Text>Show introduction</Text>
      </TouchableOpacity>
      <StatusBar style="auto" />
    </Screen>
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
  title: { fontSize: 24, fontWeight: "600", textAlign: "center" },
  subtitle: { marginTop: 8, color: "#666", textAlign: "center" },
  link: { marginTop: 24, alignItems: "center", padding: 12 },
});
