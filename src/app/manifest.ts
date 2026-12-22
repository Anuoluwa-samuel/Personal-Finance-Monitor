import type { MetadataRoute } from "next";

/** Lets a phone add the site to its home screen and open it like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ispentit",
    short_name: "Ispentit",
    description: "Personal finance tracker",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f5f4ed",
    theme_color: "#173d32",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
