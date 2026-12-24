FROM --platform=$BUILDPLATFORM node:24-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx ng build

FROM ghcr.io/nginx/nginx-unprivileged:1.30.9-alpine

USER root
RUN apk upgrade --no-cache
USER 101

ENV PORTAL_LINKS=[]

COPY --from=builder /app/dist/homelab-ui/browser /usr/share/nginx/html
COPY devops/docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=0755 devops/docker/40-portal-files.sh /docker-entrypoint.d/40-portal-files.sh

EXPOSE 8080
