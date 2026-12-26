# Serves the Sotto landing page and live browser preview (~25-50 MB image).
# Builds the exact same flat layout (demo.html + demo-app/) as Vercel static
# builds so cleanUrls + trailingSlash: false never trigger /demo <-> /demo/ loops.
# NOTE: The native Sotto desktop overlay itself ships via OS installers
# (.exe/.msi/.dmg/.AppImage/.deb) so it can access Win32/macOS display affinity.
FROM node:22-alpine AS build

WORKDIR /app
COPY scripts/build-vercel.mjs ./scripts/build-vercel.mjs
COPY website/ ./website/
COPY src/ ./src/
RUN node scripts/build-vercel.mjs

FROM nginx:alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/public/ /usr/share/nginx/html/

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
