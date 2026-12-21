import { createClient } from "@/utils/supabase/middleware";

export async function middleware(request) {
  const { supabase, response } = createClient(request);

  if (supabase) {
    // Refresh expired auth cookies before the request completes.
    await supabase.auth.getUser();
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
