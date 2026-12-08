import type { NextConfig } from "next";
const config: NextConfig = {
  outputFileTracingIncludes: { "/api/paso/[paso]": ["./prompts/**/*"] },
};
export default config;
