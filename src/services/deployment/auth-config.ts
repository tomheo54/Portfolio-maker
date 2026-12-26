export function getAdminPassword(): string {
  return process.env.STUDIO_ADMIN_PASSWORD || 'makemoney';
}

export function isLocalEnvironment(): boolean {
  if (process.env.NODE_ENV === 'development') return true;
  const isDeployedPlatform = Boolean(
    process.env.VERCEL ||
      process.env.NETLIFY ||
      process.env.CF_PAGES ||
      process.env.CF_PAGES_URL ||
      process.env.CF_ACCOUNT_ID ||
      process.env.WORKERS_CI ||
      process.env.CLOUDFLARE ||
      process.env.PORTFOLIO_PUBLIC_ONLY
  );
  return !isDeployedPlatform;
}
