import React from "react";
import type { Metadata } from "next";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Console",
  description:
    "Platform administration for OnceNepal users, vendor approvals, and bookings.",
  alternates: {
    canonical: "/admin",
  },
};

export default function AdminPage() {
  return <AdminDashboardClient />;
}
