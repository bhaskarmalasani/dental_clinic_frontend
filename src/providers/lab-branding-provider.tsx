"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  applyDocumentBranding,
  brandingFromProfile,
  getDefaultLabBranding,
  LAB_BRANDING_STORAGE_KEY,
  readLabBranding,
  writeLabBranding,
  type LabBranding,
} from "@/lib/labBranding";
import type { LabProfile } from "@/config/lab";

interface LabBrandingContextValue {
  branding: LabBranding;
  labName: string;
  logo: string;
  setBrandingFromProfile: (profile: LabProfile, labId: number) => void;
}

const LabBrandingContext = createContext<LabBrandingContextValue | null>(null);

function readInitialBranding(): LabBranding {
  if (typeof window === "undefined") return getDefaultLabBranding();
  return readLabBranding();
}

export function LabBrandingProvider({ children }: { children: ReactNode }) {
  const [branding, setBranding] = useState<LabBranding>(readInitialBranding);

  // Before paint: restore cache so login/sidebar don't flash the static mark.
  useLayoutEffect(() => {
    const cached = readLabBranding();
    setBranding((prev) =>
      prev.labId === cached.labId && prev.labName === cached.labName && prev.logo === cached.logo
        ? prev
        : cached,
    );
    applyDocumentBranding(cached);
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key && event.key !== LAB_BRANDING_STORAGE_KEY) return;
      const next = readLabBranding();
      setBranding(next);
      applyDocumentBranding(next);
    };
    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<LabBranding>).detail;
      if (detail) {
        setBranding(detail);
        applyDocumentBranding(detail);
      } else {
        const next = readLabBranding();
        setBranding(next);
        applyDocumentBranding(next);
      }
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("lab-branding-changed", onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("lab-branding-changed", onCustom);
    };
  }, []);

  const setBrandingFromProfile = useCallback((profile: LabProfile, labId: number) => {
    const next = brandingFromProfile(profile, labId);
    setBranding((prev) => {
      if (prev.labId === next.labId && prev.labName === next.labName && prev.logo === next.logo) {
        return prev;
      }
      writeLabBranding(next);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      branding,
      labName: branding.labName,
      logo: branding.logo,
      setBrandingFromProfile,
    }),
    [branding, setBrandingFromProfile],
  );

  return <LabBrandingContext.Provider value={value}>{children}</LabBrandingContext.Provider>;
}

export function useLabBranding() {
  const ctx = useContext(LabBrandingContext);
  if (!ctx) throw new Error("useLabBranding must be used within LabBrandingProvider");
  return ctx;
}
