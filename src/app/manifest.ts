import type { MetadataRoute } from "next";
import { ROOM_COLOR } from "@/lib/theme";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vitrine",
    short_name: "Vitrine",
    description: "Personal wardrobe and resale profit tracker.",
    id: "/closet",
    start_url: "/closet",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: ROOM_COLOR.dark,
    theme_color: ROOM_COLOR.dark,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
