import type { Metadata } from "next";
import { ProcessMap } from "@/components/process-map/process-map";

export const metadata: Metadata = {
  title: "Process map — Residence OS",
};

export default function ProcessMapPage() {
  return <ProcessMap />;
}
