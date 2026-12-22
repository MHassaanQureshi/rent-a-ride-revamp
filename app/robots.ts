import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXTAUTH_URL || "https://rent-a-ride-updated.vercel.app";
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/about", "/listing", "/contact", "/terms", "/privacy"],
      disallow: ["/api/", "/dashboard/", "/profile", "/editvehicle/", "/add-vehicles"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
