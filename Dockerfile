FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY app.js server.js ./
ARG APP_VERSION=1.1.0
ENV APP_VERSION=$APP_VERSION NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node", "server.js"]
