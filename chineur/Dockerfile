FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY serveur ./serveur
COPY public ./public
USER node
ENV PORT=8080
EXPOSE 8080
CMD ["node", "serveur/index.js"]
