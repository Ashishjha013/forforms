import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["./src/server.ts"],
  platform: "node",
  format: ["cjs"],
  outExtension: () => ({ js: ".cjs" }),
  outDir: "./dist/vercel",
  clean: true,
  // The function runs outside the pnpm workspace's node_modules layout.
  noExternal: [/.*/],
});
