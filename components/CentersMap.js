"use client";
// Leaflet + OpenStreetMap map. Leaflet touches `window`, so we import it inside useEffect.
import { useEffect, useRef } from "react";

export default function CentersMap({ centers, selectedId, onSelect }) {
  const box = useRef(null);
  const map = useRef(null);
  const markers = useRef({});

  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || map.current) return;
      map.current = L.map(box.current).setView([17.43, 78.44], 11);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 18,
      }).addTo(map.current);
      centers.forEach((c) => {
        // circle markers avoid the broken default-icon issue with bundlers
        const m = L.circleMarker([c.lat, c.lng], { radius: 10, color: "#fff", weight: 2, fillColor: "#059669", fillOpacity: 1 })
          .addTo(map.current)
          .bindPopup(`<b>${c.name}</b><br/>${c.address}<br/>${c.hours}`);
        m.on("click", () => onSelect?.(c.id));
        markers.current[c.id] = m;
      });
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = markers.current[selectedId];
    if (m && map.current) {
      map.current.flyTo(m.getLatLng(), 13);
      m.openPopup();
    }
  }, [selectedId]);

  return <div ref={box} className="h-[480px] w-full rounded-xl border" />;
}
