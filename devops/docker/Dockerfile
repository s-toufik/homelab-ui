FROM --platform=$BUILDPLATFORM node:24-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npx ng build

FROM nginxinc/nginx-unprivileged:1.30.6-alpine

COPY --from=builder /app/dist/homelab-ui/browser /usr/share/nginx/html
COPY devops/docker/default.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 8080
