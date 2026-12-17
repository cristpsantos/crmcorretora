FROM node:24-alpine

# tzdata garante que o fuso horário (datas de vigência/renovação) seja respeitado
RUN apk add --no-cache tzdata

ENV NODE_ENV=production \
    PORT=3000 \
    TZ=America/Sao_Paulo

WORKDIR /app

# Instala apenas as dependências de produção (usa o package-lock.json)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copia o código da aplicação
COPY --chown=node:node . .

# Pastas de dados e anexos (montadas como volumes no docker-compose)
RUN mkdir -p /app/data /app/uploads && chown -R node:node /app/data /app/uploads

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/dashboard').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
