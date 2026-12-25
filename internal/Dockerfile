# syntax=docker/dockerfile:1
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app

COPY gradlew build.gradle settings.gradle ./
COPY gradle/ gradle/
COPY src/ src/
RUN --mount=type=cache,id=petsitter-internal-gradle,target=/root/.gradle,sharing=locked \
    ./gradlew --no-daemon bootJar

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/build/libs/internal-0.0.1-SNAPSHOT.jar internal.jar
EXPOSE 8082
ENTRYPOINT ["java", "-jar", "internal.jar"]
