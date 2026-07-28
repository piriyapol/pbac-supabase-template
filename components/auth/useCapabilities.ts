"use client";

import { useEffect, useState } from "react";

type CapabilityState = {
  loading: boolean;
  permissions: Set<string>;
};

let capabilityCache: Set<string> | null = null;
let capabilityRequest: Promise<Set<string>> | null = null;

async function loadCapabilities() {
  if (capabilityCache) return capabilityCache;

  capabilityRequest ??= fetch("/api/auth/capabilities")
    .then((res) => res.ok ? res.json() : { permissions: [] })
    .then((data) => {
      capabilityCache = new Set(data.permissions || []);
      return capabilityCache;
    })
    .catch(() => {
      capabilityCache = new Set();
      return capabilityCache;
    });

  return capabilityRequest;
}

export function useCapabilities() {
  const [state, setState] = useState<CapabilityState>({
    loading: !capabilityCache,
    permissions: capabilityCache || new Set(),
  });

  useEffect(() => {
    let mounted = true;

    loadCapabilities().then((permissions) => {
      if (mounted) {
        setState({ loading: false, permissions });
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const resetCache = () => {
      capabilityCache = null;
      capabilityRequest = null;
      setState({ loading: true, permissions: new Set() });
      loadCapabilities().then((permissions) => {
        setState({ loading: false, permissions });
      });
    };

    window.addEventListener("pbac:capabilities-changed", resetCache);
    return () => window.removeEventListener("pbac:capabilities-changed", resetCache);
  }, []);

  const can = (action: string, resource: string) =>
    state.permissions.has(`${action}|${resource}`) ||
    state.permissions.has(`*|*`);

  const canAny = (requiredPermissions: { action: string; resource: string }[]) =>
    requiredPermissions.some(({ action, resource }) => can(action, resource));

  return {
    loading: state.loading,
    can,
    canAny,
  };
}
