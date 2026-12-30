# Builds the React frontend and the Spring Boot backend into one deployable image.
# The React build is packaged inside the jar, so a single service serves both the
# site and the API, and there is no CORS configuration to get wrong in production.

# ---- Stage 1: build the React app -------------------------------------------
FROM node:20-alpine AS frontend
WORKDIR /frontend

COPY frontend-react/package*.json ./
RUN npm ci --no-audit --no-fund

COPY frontend-react/ ./
# No VITE_API_URL: the app calls /api on its own origin.
RUN npm run build


# ---- Stage 2: build the Spring Boot jar -------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS backend
WORKDIR /build

# Dependencies first so they cache between builds.
COPY backend-java/pom.xml ./
RUN mvn -q -B dependency:go-offline

COPY backend-java/src ./src
# Drop the compiled site into the jar's static folder.
COPY --from=frontend /frontend/dist/ ./src/main/resources/static/

RUN mvn -q -B clean package -DskipTests


# ---- Stage 3: runtime --------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Run as a non-root user.
RUN addgroup -S shophub && adduser -S shophub -G shophub

COPY --from=backend /build/target/*.jar app.jar
RUN mkdir -p /app/uploads && chown -R shophub:shophub /app

USER shophub
EXPOSE 8080

# Keep the heap inside the container's memory limit on small instances.
ENV JAVA_OPTS="-XX:MaxRAMPercentage=75"

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar /app/app.jar"]
