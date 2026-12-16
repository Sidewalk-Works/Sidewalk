import { StatusBar } from "expo-status-bar";
import { createMobileClient } from "./src/api/mobileClient";
import { AuthProvider, useAuth } from "./src/features/auth/AuthProvider";
import { SignInScreen } from "./src/features/auth/SignInScreen";
import { CreateReportScreen } from "./src/features/reports/CreateReportScreen";

const client = createMobileClient(process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000");

function Screens() {
  const { status } = useAuth();
  if (status === "loading") return null;
  return status === "signedIn" ? <CreateReportScreen client={client} /> : <SignInScreen />;
}

export default function App() {
  return (
    <AuthProvider client={client}>
      <Screens />
      <StatusBar style="auto" />
    </AuthProvider>
  );
}
