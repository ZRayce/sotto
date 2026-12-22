# Serves the Sotto landing page and live browser preview (~25-50 MB image).
# NOTE: The native Sotto desktop overlay itself ships via OS installers
# (.exe/.msi/.dmg/.AppImage/.deb) so it can access Win32/macOS display affinity.
FROM nginx:alpine

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY website/ /usr/share/nginx/html/
COPY src/ /usr/share/nginx/html/demo/

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
