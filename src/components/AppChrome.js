"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";
import Footer from "./Footer";
import BackToTop from "./BackToTop";

export default function AppChrome({ children }) {
  const pathname = usePathname();
  const standalone = pathname === "/register" || pathname === "/admin" || pathname === "/item";

  return (
    <>
      {!standalone && <Header />}
      <div className="page-fade">{children}</div>
      {!standalone && <Footer />}
      {!standalone && <BackToTop />}
    </>
  );
}
