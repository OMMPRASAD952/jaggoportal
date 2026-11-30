import { createFileRoute } from "@tanstack/react-router";
import Admin2Modules from "@/admin2/Admin2Modules";

export const Route = createFileRoute("/admin2/modules")({
  head: () => ({
    meta: [
      { title: "Module Library — Jaago Admin 2" },
      {
        name: "description",
        content: "Reusable teaching and checking modules library for Admin 2 assignments.",
      },
      { property: "og:title", content: "Module Library — Jaago Admin 2" },
      {
        property: "og:description",
        content: "Reusable teaching and checking modules library for Admin 2 assignments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin2Modules,
});
