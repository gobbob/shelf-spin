"use client";

import { useCallback, useEffect, useState } from "react";
import BookPicker from "@/components/BookPicker";
import ModeSwitcher from "@/components/ModeSwitcher";
import StargazeView from "@/components/StargazeView";
import {
  applyModeToDocument,
  loadMode,
  saveMode,
  type AppMode,
} from "@/lib/mode";
import { USER_ID_STORAGE_KEY } from "@/lib/userId";

export default function App() {
  const [mode, setMode] = useState<AppMode>("shelf-spin");
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const initialMode = loadMode();
    setMode(initialMode);
    applyModeToDocument(initialMode);
    setUserId(localStorage.getItem(USER_ID_STORAGE_KEY));
    setReady(true);
  }, []);

  const handleModeChange = useCallback((next: AppMode) => {
    setMode(next);
    saveMode(next);
    applyModeToDocument(next);
  }, []);

  useEffect(() => {
    const onStorage = () => {
      setUserId(localStorage.getItem(USER_ID_STORAGE_KEY));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  if (!ready) return null;

  if (mode === "stargaze") {
    return <StargazeView key={userId} userId={userId} mode={mode} onModeChange={handleModeChange} />;
  }

  return (
    <>
      {userId && (
        <div className="mx-auto w-full max-w-lg px-4 pt-5 sm:px-6">
          <ModeSwitcher mode={mode} onChange={handleModeChange} />
        </div>
      )}
      <BookPicker onUserIdChange={setUserId} />
    </>
  );
}
