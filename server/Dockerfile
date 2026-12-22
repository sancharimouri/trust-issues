# Build from the project folder: docker build -f server/Dockerfile .
FROM node:24-slim
WORKDIR /app
COPY package.json ./
COPY server/*.ts ./server/
COPY src/data/places.ts src/data/talks.ts ./src/data/
ENV NODE_ENV=production
USER node
CMD ["node", "server/index.ts"]
