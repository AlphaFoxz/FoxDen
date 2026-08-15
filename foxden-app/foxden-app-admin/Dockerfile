FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /workspace

COPY --from=repo_root settings.gradle.kts build.gradle.kts gradle.properties gradlew gradlew.bat ./
COPY --from=gradle_wrapper . ./gradle
COPY --from=foxden_bom . ./foxden-bom
COPY --from=foxden_common . ./foxden-common
COPY --from=foxden_domain . ./foxden-domain
COPY --from=foxden_app . ./foxden-app

RUN chmod +x ./gradlew \
    && ./gradlew :foxden-app:foxden-app-admin:bootJar --no-daemon

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app

COPY --from=build /workspace/foxden-app/foxden-app-admin/build/libs/foxden-app-admin.jar /app/app.jar

EXPOSE 12003
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
