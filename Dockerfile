# syntax=docker/dockerfile:1

FROM debian:bookworm-slim AS builder

ARG BLOOD_VERSION=0.0.28
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        clang \
        curl \
        git \
        libc6-dev \
        tar \
    && rm -rf /var/lib/apt/lists/*

ENV PATH="/root/.blood/bin:${PATH}"

RUN curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version "${BLOOD_VERSION}"

WORKDIR /src
COPY package.blood package.lock *.blood ./

RUN mkdir -p /build && blood build --release --opt z --lto full -o /build/bloodboard

FROM debian:bookworm-slim AS runtime

RUN useradd --system --uid 10001 --no-create-home --shell /usr/sbin/nologin bloodboard

COPY --from=builder /build/bloodboard /usr/local/bin/bloodboard

ENV PORT=8080 \
    BLOODBOARD_HOST=0.0.0.0 \
    BLOODBOARD_SEED_DEMO=1

EXPOSE 8080
USER bloodboard

ENTRYPOINT ["/usr/local/bin/bloodboard"]
