import type { Metadata } from "next";
export const metadata:Metadata={title:"Noor El Alam Management System",description:"Bilingual management workspace"};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
