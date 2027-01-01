import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import { scalarStarlight } from "@scalar/starlight";

export default defineConfig({
  site: "https://fork.bulsu.tools",
  integrations: [
    starlight({
      title: "Campus Tools",
      logo: { src: "./src/assets/logo.svg", alt: "Campus Tools logo" },
      description:
        "Fork guides and org bootstrap for campus tools — room-tba, website, and friends.",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/bulsutools" }],
      components: { PageFrame: "./src/components/PageFrame.astro" },
      customCss: ["./src/styles/custom.css"],
      plugins: [
        scalarStarlight({
          pathname: "/api/docs",
          label: "API Reference",
          title: "API Reference",
          configuration: { url: "/openapi.json" },
        }),
      ],
      sidebar: [
        { label: "Stand up a campus org", slug: "guides/new-campus-org" },
        { label: "Instances", slug: "instances" },
        {
          label: "Projects",
          items: [
            { label: "Overview", slug: "projects" },
            { label: "Fork Room TBA", slug: "projects/room-tba" },
            { label: "Fork Homepage", slug: "projects/website" },
            { label: "Fork GradeSim", slug: "projects/gradesim" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "Keeping forks in sync", slug: "keep-in-sync" },
            { label: "MCP server", slug: "guides/mcp" },
          ],
        },
      ],
    }),
  ],
});
