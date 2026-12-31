/**
 * @file Next.js configuration for this project.
 * @see {@link https://nextjs.org/docs/app/api-reference/config/next-config-js | Next.js documentation}
 */

/**
 * @type {import('next').NextConfig}
 */
const config = {
  // Next.js must not write in AGENTS.md, which belongs to the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
