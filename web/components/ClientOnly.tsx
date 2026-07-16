"use client";

import dynamic from "next/dynamic";

// Dynamic import with ssr:false must live inside a "use client" module.
export const AppShellClient = dynamic(
  () => import("./AppShell").then((m) => m.AppShell),
  { ssr: false, loading: () => null },
);
