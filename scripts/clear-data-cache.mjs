// Runs before every build. Hosts keep .next/cache between builds, and Next.js would then reuse
// database results saved during the previous build, so the new site could start with old data.
import { rmSync } from "node:fs";

rmSync(".next/cache/fetch-cache", { recursive: true, force: true });
