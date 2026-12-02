import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Menyegarkan token sesi Supabase sebelum halaman dirender, supaya sesi tetap berlaku
// setelah halaman dimuat ulang atau browser dibuka kembali.
export async function proxy(request: NextRequest) {
  let respons = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          respons = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => respons.cookies.set(name, value, options));
        },
      },
    },
  );

  await supabase.auth.getClaims();
  return respons;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|foto/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
