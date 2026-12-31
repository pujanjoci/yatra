import React from "react";
import type { Metadata } from "next";
import { ProfileClient } from "@/components/auth/ProfileClient";

export const metadata: Metadata = {
  title: "Profile",
  description: "View and manage your OnceNepal account details.",
  alternates: {
    canonical: "/profile",
  },
};

export default function ProfilePage() {
  return <ProfileClient />;
}
