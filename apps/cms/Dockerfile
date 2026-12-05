FROM node:20-bookworm-slim AS build

WORKDIR /app
RUN corepack enable
ENV DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
    JWT_SECRET=build-only-secret

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile

COPY . .
RUN yarn build

FROM node:20-bookworm-slim
ENV NODE_ENV=production

WORKDIR /app
COPY --from=build --chown=node:node /app /app
RUN mkdir -p /app/public/uploads && chown -R node:node /app/public

USER node
EXPOSE 1337
CMD ["./node_modules/.bin/strapi", "start"]
