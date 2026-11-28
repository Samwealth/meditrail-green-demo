"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AppState, ProofResult, VerifyResult } from "../lib/types";

interface ActionResult {
  message?: string;
  error?: string;
  [key: string]: unknown;
}

interface AppContextValue {
  state: AppState | null;
  loading: boolean;
  toast: string | null;
  modal: string | null;
  verificationResult: VerifyResult | null;
  proofResult: ProofResult | null;
  selectedRecordId: string | null;
  modalContext: unknown;
  showToast: (message: string) => void;
  closeToast: () => void;
  refresh: () => Promise<void>;
  dispatch: (action: string, payload?: Record<string, unknown>) => Promise<ActionResult>;
  openModal: (name: string, recordId?: string | null, context?: unknown) => void;
  closeModal: () => void;
  setVerificationResult: (result: VerifyResult | null) => void;
  setProofResult: (result: ProofResult | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [modal, setModal] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerifyResult | null>(null);
  const [proofResult, setProofResult] = useState<ProofResult | null>(null);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [modalContext, setModalContext] = useState<unknown>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/bootstrap", { headers: { "x-meditrail-client": "1" } });
      const data = (await response.json()) as { state?: AppState | null; error?: string };
      if (!response.ok) throw new Error(data.error ?? "Unable to load demo state");
      setState(data.state ?? null);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "Unable to load demo state");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const dispatch = useCallback(
    async (action: string, payload: Record<string, unknown> = {}): Promise<ActionResult> => {
      try {
        const response = await fetch("/api/state", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-meditrail-client": "1" },
          body: JSON.stringify({ action, payload }),
        });
        const data = (await response.json()) as ActionResult & { state?: AppState };
        if (response.status === 401) setState(null);
        if (!response.ok) throw new Error(String(data.error ?? "Action failed"));
        if (data.state) setState(data.state);
        if (data.message) setToast(String(data.message));
        return data;
      } catch (error) {
        const message = error instanceof Error ? error.message : "Action failed";
        setToast(message);
        return { error: message };
      }
    },
    [],
  );

  const openModal = useCallback((name: string, recordId: string | null = null, context: unknown = null) => {
    setSelectedRecordId(recordId);
    setModalContext(context);
    setModal(name);
  }, []);

  const closeModal = useCallback(() => setModal(null), []);
  const showToast = useCallback((message: string) => setToast(message), []);
  const closeToast = useCallback(() => setToast(null), []);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      loading,
      toast,
      modal,
      verificationResult,
      proofResult,
      selectedRecordId,
      modalContext,
      showToast,
      closeToast,
      refresh,
      dispatch,
      openModal,
      closeModal,
      setVerificationResult,
      setProofResult,
    }),
    [
      state,
      loading,
      toast,
      modal,
      verificationResult,
      proofResult,
      selectedRecordId,
      modalContext,
      showToast,
      closeToast,
      refresh,
      dispatch,
      openModal,
      closeModal,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}
