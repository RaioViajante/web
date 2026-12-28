# The API as one image. Cloud Run runs it twice: as the service, and with the
# migrate profile as the job that migrates the database before each deploy.
# Measurements and the choices behind this file are in README.md.

FROM eclipse-temurin:26.0.2.1_1-jdk-noble@sha256:9c0e8eddecccc0d5679b317b0c90fa7103ad25cae33df1c00280675eb681c7f8 AS build
WORKDIR /src
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q dependency:go-offline
COPY src src
# The tests ran before this, in `./mvnw verify`; they need Docker.
RUN --mount=type=cache,target=/root/.m2 ./mvnw -B -q package -DskipTests
RUN java -Djarmode=tools -jar target/listen-api.jar extract --layers --destination /layers

# A runtime with only the modules the API uses. A missing one shows at startup,
# or in the training run below.
RUN "$JAVA_HOME/bin/jlink" --output /opt/jre \
  --add-modules java.base,java.compiler,java.desktop,java.instrument,java.logging,java.management,java.naming,java.net.http,java.prefs,java.rmi,java.scripting,java.security.jgss,java.security.sasl,java.sql,java.transaction.xa,java.xml,jdk.management,jdk.naming.dns,jdk.net,jdk.unsupported \
  --no-header-files --no-man-pages --strip-debug --compress zip-0 --generate-cds-archive

# The AOT cache: one start is recorded here, and every later one reuses the
# classes it loaded. It is valid only for this runtime, this collector and these
# jars at these paths, so it is made from the final layout. The start stops
# before serving, and opens no connection (StartupTest).
WORKDIR /app
RUN cp -a /layers/dependencies/. /layers/spring-boot-loader/. /layers/snapshot-dependencies/. /layers/application/. . \
  && /opt/jre/bin/java -XX:+UseSerialGC -XX:AOTCacheOutput=listen-api.aot \
    -Dspring.context.exit=onRefresh -jar listen-api.jar

# glibc, certificates and time zones: no shell, no package manager.
FROM gcr.io/distroless/base-nossl-debian13:nonroot@sha256:a6d287ece9070d33e24682f426e24c95f3ee30ca5a5ffc0826d6be87aba0441b
WORKDIR /app
COPY --from=build /opt/jre /opt/jre
COPY --from=build /layers/dependencies/ ./
COPY --from=build /layers/spring-boot-loader/ ./
COPY --from=build /layers/snapshot-dependencies/ ./
COPY --from=build /layers/application/ ./
COPY --from=build /app/listen-api.aot ./
ARG LISTEN_RELEASE=""
ENV LISTEN_RELEASE=$LISTEN_RELEASE
USER 65532:65532
EXPOSE 8080
# No HEALTHCHECK: Cloud Run probes /api/health.
ENTRYPOINT ["/opt/jre/bin/java", "-XX:+UseSerialGC", "-XX:MaxRAMPercentage=60", "-XX:AOTCache=listen-api.aot", "-XX:+ExitOnOutOfMemoryError", "-jar", "listen-api.jar"]
