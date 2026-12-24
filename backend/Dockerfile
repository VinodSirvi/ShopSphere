
FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN mkdir -p /root/.m2 && \
    printf '%s\n' \
    '<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0">' \
    '<mirrors>' \
    '<mirror>' \
    '<id>google-maven-central</id>' \
    '<mirrorOf>*</mirrorOf>' \
    '<url>https://maven-central.storage-download.googleapis.com/maven2/</url>' \
    '</mirror>' \
    '</mirrors>' \
    '</settings>' > /root/.m2/settings.xml

RUN mvn -B clean package -DskipTests

FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]
