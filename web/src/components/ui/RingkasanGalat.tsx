import type { Ref } from "react";
import { KotakInfo } from "@/components/ui/KotakInfo";

type RingkasanGalatProps = {
  ref?: Ref<HTMLDivElement>;
  galat: { kolom: string; pesan: string; href: string }[];
  pesanUmum?: string | null;
};

export function RingkasanGalat({ ref, galat, pesanUmum }: RingkasanGalatProps) {
  if (galat.length === 0 && !pesanUmum) return null;
  return (
    <div ref={ref} tabIndex={-1} role="alert">
      <KotakInfo jenis="galat">
        <p className="font-bold text-bahaya">
          {galat.length > 0 ? `Ada ${galat.length} isian yang perlu diperbaiki` : pesanUmum}
        </p>
        {galat.length > 0 && (
          <ul className="flex flex-col gap-1">
            {galat.map(({ kolom, pesan, href }) => (
              <li key={kolom}>
                <a href={href} className="rounded-kontrol text-bahaya underline">
                  {pesan}
                </a>
              </li>
            ))}
          </ul>
        )}
      </KotakInfo>
    </div>
  );
}
