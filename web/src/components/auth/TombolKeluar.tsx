"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { LogOut } from "lucide-react";
import { Tombol } from "@/components/ui/Tombol";
import { createClient } from "@/lib/supabase/client";

type TombolKeluarProps = Omit<ComponentProps<typeof Tombol>, "onClick" | "memuat" | "children">;

export function TombolKeluar(props: TombolKeluarProps) {
  const router = useRouter();
  const [memuat, setMemuat] = useState(false);

  async function keluar() {
    setMemuat(true);
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <Tombol varian="sekunder" memuat={memuat} onClick={keluar} {...props}>
      <LogOut aria-hidden="true" className="size-5" />
      Keluar
    </Tombol>
  );
}
