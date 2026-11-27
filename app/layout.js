import "./globals.css";
import "leaflet/dist/leaflet.css";
import { StoreProvider } from "@/lib/store";
import Navbar from "@/components/Navbar";

export const metadata = {
  title: "ReCircuit — E-Waste Collection & EPR Platform",
  description: "Connects citizens, collection centers, recyclers and producers with auditable EPR records.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </StoreProvider>
      </body>
    </html>
  );
}
