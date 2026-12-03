import type { Metadata } from "next";
import { Suspense } from "react";
import { HalamanCari } from "./HalamanCari";

export const metadata: Metadata = {
  title: "Cari tempat",
};

export default function Page() {
  return (
    <Suspense>
      <HalamanCari />
    </Suspense>
  );
}
