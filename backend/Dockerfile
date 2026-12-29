FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /build
COPY demo/pom.xml ./pom.xml
RUN mvn -B -ntp dependency:go-offline
COPY demo/src ./src
RUN mvn -B -ntp clean verify

FROM eclipse-temurin:21-jre

WORKDIR /app

RUN groupadd --system hanafuda && useradd --system --gid hanafuda hanafuda
COPY --from=build --chown=hanafuda:hanafuda /build/target/demo-0.0.1-SNAPSHOT.jar app.jar
USER hanafuda

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
