# ---------------------------------------------------------------------
#  MotorLab · Frontend (Angular 22) servido con Nginx
#  Construir:  docker build -t motorlab-frontend .
#
#  Nginx sirve la aplicación y reenvía /api/ al backend (BACKEND_URL),
#  así el navegador solo habla con un dominio y Angular usa '/api/v1'.
# ---------------------------------------------------------------------

# 1) Compilación
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build:prod

# 2) Servidor web
FROM nginx:1.27-alpine
# La imagen oficial sustituye ${VARIABLES} de /etc/nginx/templates al arrancar
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/motorlab/browser /usr/share/nginx/html

# Cloud Run envía PORT; BACKEND_URL es la URL del backend (sin barra final)
# DNS_RESOLVER: 8.8.8.8 en Cloud Run, 127.0.0.11 (DNS interno de Docker) en docker compose
ENV PORT=8080 \
    BACKEND_URL=http://backend:8080 \
    DNS_RESOLVER=8.8.8.8
EXPOSE 8080
