# The manual package: files only, nothing to run. The WorqNET app's Dockerfile copies them in with
#   COPY --from=worqnet/worqnet-docs:<version> /manual ./manual
# Build context: the finished dist/ folder.
FROM scratch
ARG VERSION=0.0.0-dev
ARG GIT_SHA=unknown
LABEL org.opencontainers.image.title="WorqNET user manual" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${GIT_SHA}"
COPY . /manual
