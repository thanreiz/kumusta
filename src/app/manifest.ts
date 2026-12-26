import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kumusta",
    short_name: "Kumusta",
    description: "One tap about your day. One page for your doctor, approved by you. Demo with made-up data.",
    start_url: "/",
    display: "standalone",
    theme_color: "#123f3d",
    background_color: "#f3f8f7",
    icons: [192, 512].map((size) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png" })),
  };
}
