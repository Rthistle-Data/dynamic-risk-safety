# Dynamic Risk Safety — production image for Railway / Docker
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Vite inlines VITE_* at build time — must be present during `npm run build`.
# Railway injects service variables; declare ARG so Docker receives them.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

RUN npm run build

FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
# Railway injects PORT at runtime (SPA + /api/extract)
ENV PORT=3000

# Production deps for API server (express, pdf-parse, etc.)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY server ./server

EXPOSE 3000

# XAI_API_KEY must be set at runtime for AI extraction
CMD ["node", "server/index.mjs"]
