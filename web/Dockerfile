# Image web Aksesin untuk hosting di VM (lihat deploy/README.md).
FROM node:24-slim AS bangun
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Variabel NEXT_PUBLIC_* ditanam ke kode klien saat build.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=bangun /app/package.json ./
COPY --from=bangun /app/node_modules ./node_modules
COPY --from=bangun /app/.next ./.next
COPY --from=bangun /app/public ./public
COPY --from=bangun /app/next.config.ts ./
USER node
EXPOSE 3000
CMD ["npx", "next", "start"]
