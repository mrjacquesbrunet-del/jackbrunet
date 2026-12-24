import type { Metadata } from "next";
import { RhemaAudioAdmin } from "@/components/admin/RhemaAudioAdmin";

export const metadata: Metadata = {
  title: "RHEMA Audio · Administration",
  robots: { index: false, follow: false },
};

export default function RhemaAudioAdminPage() {
  return <RhemaAudioAdmin />;
}
