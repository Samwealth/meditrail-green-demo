"use client";

import { AppProvider } from "../../components/app-context";
import { AuthScreen } from "../../components/auth-screen";

export default function RegisterPage() {
  return (
    <AppProvider>
      <AuthScreen mode="register" />
    </AppProvider>
  );
}
