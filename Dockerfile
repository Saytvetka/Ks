# Образ для Render (Docker, тариф Free). Порт Render передаёт в переменной PORT.
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY server ./server
COPY public ./public
COPY prompts ./prompts
COPY niches.json cities.json ./
ENV PORT=10000
EXPOSE 10000
CMD ["node", "server/index.js"]
