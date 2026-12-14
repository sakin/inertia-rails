# syntax=docker/dockerfile:1
# Production image for Coolify (Dockerfile build pack). One container, Puma on port 3000,
# TLS is terminated by the proxy in front (Traefik). Versions match .ruby-version and .mise.toml.
ARG RUBY_VERSION=4.0.10
ARG NODE_VERSION=24.22.2

FROM node:${NODE_VERSION}-slim AS node

# ---- build stage: gems, npm packages, Vite production bundle ----
FROM docker.io/library/ruby:${RUBY_VERSION}-slim AS build

ENV RAILS_ENV=production \
    BUNDLE_DEPLOYMENT=1 \
    BUNDLE_WITHOUT="development:test" \
    BUNDLE_PATH=/usr/local/bundle

RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y build-essential git pkg-config libyaml-dev libsqlite3-dev libvips && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Node for the Vite build (build stage only, not in the final image)
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && \
    ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

WORKDIR /rails

COPY Gemfile Gemfile.lock .ruby-version ./
RUN bundle install && \
    rm -rf ~/.bundle "${BUNDLE_PATH}"/ruby/*/cache "${BUNDLE_PATH}"/ruby/*/bundler/gems/*/.git && \
    bundle exec bootsnap precompile --gemfile

# devDependencies are needed: vite and its plugins are build tools
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN bundle exec bootsnap precompile app/ lib/

# Runs vite_rails' hook (vite build) and writes public/vite. No real secrets needed.
RUN SECRET_KEY_BASE_DUMMY=1 bin/rails assets:precompile && \
    test -f public/vite/.vite/manifest.json && \
    rm -rf node_modules tmp/cache

# ---- final stage ----
FROM docker.io/library/ruby:${RUBY_VERSION}-slim

ENV RAILS_ENV=production \
    BUNDLE_DEPLOYMENT=1 \
    BUNDLE_WITHOUT="development:test" \
    BUNDLE_PATH=/usr/local/bundle \
    RAILS_LOG_TO_STDOUT=1 \
    RAILS_SERVE_STATIC_FILES=1

# libvips for image uploads (Active Storage variants), sqlite3 runtime library, curl for the
# health check (Coolify runs its check as a curl/wget command inside the container)
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y curl libvips libsqlite3-0 && \
    rm -rf /var/lib/apt/lists /var/cache/apt/archives

RUN groupadd --system --gid 1000 rails && \
    useradd rails --uid 1000 --gid 1000 --create-home --shell /bin/bash

COPY --from=build --chown=rails:rails /usr/local/bundle /usr/local/bundle
COPY --from=build --chown=rails:rails /rails /rails

WORKDIR /rails
# storage/ holds the SQLite database and uploads. Create it owned by rails so a Docker
# named volume mounted here is initialised writable on first use.
RUN mkdir -p storage log tmp/pids tmp/cache && \
    chown -R rails:rails storage log tmp
USER 1000:1000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://127.0.0.1:3000/up || exit 1

ENTRYPOINT ["/rails/bin/docker-entrypoint"]
EXPOSE 3000
CMD ["bin/rails", "server", "-b", "0.0.0.0", "-p", "3000"]
