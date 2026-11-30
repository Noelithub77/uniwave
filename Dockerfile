# Runs the built app on workerd (wrangler dev) at port 3000. Needs no keys: without Cloudflare access the
# Workers AI binding is dropped, and live speech falls back to the browser's own recognition.
FROM node:24-slim
# The Workers runtime (workerd) will not start without the system's CA certificates.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN npm install -g pnpm@12.18.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && node scripts/offline-config.ts
ENV CI=true WRANGLER_SEND_METRICS=false
EXPOSE 3000
CMD ["pnpm", "exec", "wrangler", "dev", "-c", "dist/server/wrangler.json", "--ip", "0.0.0.0", "--port", "3000"]
