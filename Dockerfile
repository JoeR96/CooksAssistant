FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Built into the browser code, so it can't be set at run time. A publishable key is public by design.
ARG CLERK_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$CLERK_PUBLISHABLE_KEY \
    NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in \
    NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up \
    NEXT_TELEMETRY_DISABLED=1
# The build only needs a database address to be present. It never connects.
RUN test -n "$CLERK_PUBLISHABLE_KEY" && DATABASE_URL=postgresql://build npm run build

FROM node:24-alpine
WORKDIR /app
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/drizzle ./drizzle
RUN mkdir -p /data/uploads && chown -R node:node /data
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 \
    UPLOAD_DIR=/data/uploads MIGRATE_ON_START=true \
    NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
# Last, so a new commit doesn't invalidate the layers above. /api/health reports it.
ARG COMMIT
ENV COMMIT=$COMMIT
LABEL org.opencontainers.image.source=https://github.com/JoeR96/CooksAssistant
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s CMD ["wget", "-qO-", "http://127.0.0.1:3000/api/health"]
CMD ["node", "server.js"]
