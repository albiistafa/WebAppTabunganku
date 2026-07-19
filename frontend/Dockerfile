FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Vite bakes these at build time. Default = same-origin /api proxy + simulated payment.
ARG VITE_API_URL=/api
ARG VITE_MIDTRANS_CLIENT_KEY=
ARG VITE_MIDTRANS_SNAP_URL=https://app.sandbox.midtrans.com/snap/snap.js
ENV VITE_API_URL=$VITE_API_URL \
    VITE_MIDTRANS_CLIENT_KEY=$VITE_MIDTRANS_CLIENT_KEY \
    VITE_MIDTRANS_SNAP_URL=$VITE_MIDTRANS_SNAP_URL
RUN npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
