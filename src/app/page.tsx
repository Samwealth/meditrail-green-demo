"use client";

import { AppProvider } from "../components/app-context";
import { AppShell } from "../components/app-shell";

export default function Home() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
