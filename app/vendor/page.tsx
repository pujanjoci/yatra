import React from "react";
import type { Metadata } from "next";
import { VendorDashboardClient } from "@/components/vendor/VendorDashboardClient";

export const metadata: Metadata = {
  title: "Vendor Portal",
  description:
    "Manage Nepal hotel, bus, helicopter charter, and vehicle rental listings stored locally in browser storage.",
  alternates: {
    canonical: "/vendor",
  },
};

export default function VendorPage() {
  return <VendorDashboardClient />;
}
