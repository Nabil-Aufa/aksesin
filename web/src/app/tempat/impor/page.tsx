import type { Metadata } from "next";
import { Suspense } from "react";
import { HalamanImpor } from "./HalamanImpor";

export const metadata: Metadata = {
  title: "Mengambil data tempat",
};

export default function Page() {
  return (
    <Suspense>
      <HalamanImpor />
    </Suspense>
  );
}
