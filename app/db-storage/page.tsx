import React from "react";
import type { Metadata } from "next";
import { DbStorageClient } from "@/components/db/DbStorageClient";

export const metadata: Metadata = {
  title: "Local DB Storage",
  description: "Inspect, edit, add, and export OnceNepal localStorage database tables.",
  alternates: {
    canonical: "/db-storage",
  },
};

export default function DbStoragePage() {
  return <DbStorageClient />;
}
