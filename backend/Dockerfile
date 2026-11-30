FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src ./src
ENV NODE_ENV=production PORT=8080
EXPOSE 8080
# Variables requeridas en producción: JWT_SECRET y CORS_ORIGIN (URL del frontend)
CMD ["node", "src/server.js"]
