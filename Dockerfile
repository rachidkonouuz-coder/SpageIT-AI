FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV SPAGEIT_PUBLIC=1
COPY --chown=node:node package.json server.cjs ./
COPY --chown=node:node api ./api
COPY --chown=node:node web ./web
COPY --chown=node:node engine ./engine
COPY --chown=node:node tests ./tests
RUN node --test tests/analysis.test.cjs
USER node
EXPOSE 8080
CMD ["node", "server.cjs"]
