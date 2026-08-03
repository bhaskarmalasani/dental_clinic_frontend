import { API_BASE_URL } from "@/config/api";
import { getConfiguredLabLocation, getLabName, type LabProfile } from "@/config/lab";
import { hasLabLogo } from "@/lib/utils";
import { mediaUrl } from "@/lib/media";

export const LAB_BRANDING_STORAGE_KEY = "dental-lab-branding";

export type LabBranding = {
  labId: number;
  labName: string;
  logo: string;
  /** Absolute image URL for early paint / bootstrap script. */
  logoSrc: string;
};

function resolveLogoSrc(logo: string): string {
  return hasLabLogo(logo) ? mediaUrl(logo) : "";
}

export function getDefaultLabBranding(labId?: number | null): LabBranding {
  const id = labId === 1 || labId === 2 ? labId : getConfiguredLabLocation();
  return {
    labId: id,
    labName: getLabName(id),
    logo: "",
    logoSrc: "",
  };
}

export function brandingFromProfile(profile: LabProfile, labId: number): LabBranding {
  const logo = hasLabLogo(profile.logo) ? profile.logo : "";
  return {
    labId,
    labName: profile.labName.trim() || getLabName(labId === 1 || labId === 2 ? labId : null),
    logo,
    logoSrc: resolveLogoSrc(logo),
  };
}

export function readLabBranding(): LabBranding {
  if (typeof window === "undefined") return getDefaultLabBranding();
  try {
    const raw = localStorage.getItem(LAB_BRANDING_STORAGE_KEY);
    if (!raw) return getDefaultLabBranding();
    const parsed = JSON.parse(raw) as Partial<LabBranding>;
    const labId = parsed.labId === 1 || parsed.labId === 2 ? parsed.labId : getConfiguredLabLocation();
    const logo = hasLabLogo(parsed.logo) ? String(parsed.logo) : "";
    const logoSrc =
      (typeof parsed.logoSrc === "string" && parsed.logoSrc ? parsed.logoSrc : "") || resolveLogoSrc(logo);
    return {
      labId,
      labName: (parsed.labName ?? "").trim() || getLabName(labId),
      logo,
      logoSrc,
    };
  } catch {
    return getDefaultLabBranding();
  }
}

export function writeLabBranding(branding: LabBranding): void {
  if (typeof window === "undefined") return;
  const logo = hasLabLogo(branding.logo) ? branding.logo : "";
  const next: LabBranding = {
    labId: branding.labId === 1 || branding.labId === 2 ? branding.labId : getConfiguredLabLocation(),
    labName: branding.labName.trim() || getLabName(branding.labId),
    logo,
    logoSrc: resolveLogoSrc(logo),
  };
  localStorage.setItem(LAB_BRANDING_STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("lab-branding-changed", { detail: next }));
  applyDocumentBranding(next);
}

/** Keep favicon in sync with the saved lab logo when possible. */
export function applyDocumentBranding(branding: LabBranding): void {
  if (typeof document === "undefined") return;
  const href = branding.logoSrc || (hasLabLogo(branding.logo) ? mediaUrl(branding.logo) : "/images/logo.png");
  const selectors = ['link[rel="icon"]', 'link[rel="apple-touch-icon"]'];
  for (const selector of selectors) {
    const link = document.querySelector<HTMLLinkElement>(selector);
    if (link) link.href = href;
  }
  if (branding.labName) {
    document.title = branding.labName;
  }
  if (branding.logoSrc) {
    document.querySelectorAll<HTMLImageElement>("[data-lab-logo]").forEach((img) => {
      if (img.getAttribute("src") !== branding.logoSrc) img.src = branding.logoSrc;
    });
  }
}

/**
 * Runs before React paint so cached logos don't flash the static default.
 * Keep in sync with LAB_BRANDING_STORAGE_KEY.
 */
export const LAB_BRANDING_BOOTSTRAP_SCRIPT = `(function(){try{var k=${JSON.stringify(LAB_BRANDING_STORAGE_KEY)};var api=${JSON.stringify(API_BASE_URL)};var raw=localStorage.getItem(k);if(!raw)return;var b=JSON.parse(raw);var src=(b&&b.logoSrc)||"";if(!src&&b&&b.logo){src=/^https?:\\/\\//.test(b.logo)||String(b.logo).indexOf("data:")===0?b.logo:(api+(String(b.logo).charAt(0)==="/"?b.logo:"/"+b.logo));}if(!src)return;function apply(img){if(img&&img.getAttribute&&img.getAttribute("data-lab-logo")!=null){img.setAttribute("src",src);img.setAttribute("data-lab-logo-ready","1");}}document.querySelectorAll("[data-lab-logo]").forEach(apply);new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(!n||n.nodeType!==1)return;if(n.matches&&n.matches("[data-lab-logo]"))apply(n);if(n.querySelectorAll)n.querySelectorAll("[data-lab-logo]").forEach(apply);});});}).observe(document.documentElement,{childList:true,subtree:true});}catch(e){}})();`;
