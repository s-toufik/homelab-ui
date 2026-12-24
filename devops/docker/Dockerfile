FROM --platform=$BUILDPLATFORM node:24-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM ghcr.io/nginx/nginx-unprivileged:1.30.9-alpine

USER root
RUN apk upgrade --no-cache
USER 101

ENV PORTAL_LINKS=[] \
    PORTAL_MAP='{"nodes":[],"edges":[]}'

COPY --from=builder /app/dist/portal/browser /usr/share/nginx/html
COPY --from=builder /app/dist/tasker/browser /usr/share/nginx/html/tasker
COPY --from=builder /app/dist/kitchen/browser /usr/share/nginx/html/kitchen
COPY devops/docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=0755 devops/docker/40-portal-files.sh /docker-entrypoint.d/40-portal-files.sh

EXPOSE 8080
