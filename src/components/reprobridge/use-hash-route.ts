"use client";

import { useCallback, useEffect, useState } from "react";

// Hash-based SPA routing (mirrors the Forge Custom UI navigation model).
// `path` starts at "/overview" on BOTH server and client so SSR markup
// matches; the real hash (deep links) is adopted in an effect after mount.
export function useHashRoute(): { path: string; navigate: (to: string) => void } {
  const [path, setPath] = useState<string>("/overview");

  useEffect(() => {
    const apply = () => setPath(normalize(window.location.hash));
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  const navigate = useCallback((to: string) => {
    window.location.hash = to;
    setPath(normalize(to));
    // Scroll main content to top on navigation
    document.getElementById("rb-main")?.scrollTo({ top: 0 });
  }, []);

  return { path, navigate };
}

function normalize(hash: string): string {
  const p = hash.replace(/^#/, "");
  return p.startsWith("/") ? p : p.length > 0 ? `/${p}` : "/overview";
}

export function routeSegment(path: string, index: number): string | undefined {
  const parts = path.split("/").filter(Boolean);
  return parts[index];
}

// Every view receives the SPA navigate function.
export interface ViewProps {
  navigate: (to: string) => void;
}
