import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TokenTap", short_name: "TokenTap", start_url: "/", display: "standalone",
    background_color: "#f5f8fa", theme_color: "#07445c",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
