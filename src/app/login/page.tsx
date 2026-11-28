"use client";

import { AppProvider } from "../../components/app-context";
import { AuthScreen } from "../../components/auth-screen";

export default function LoginPage() {
  return (
    <AppProvider>
      <AuthScreen mode="login" />
    </AppProvider>
  );
}
