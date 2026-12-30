set -e
export PATH=/opt/homebrew/opt/postgresql@16/bin:$PATH
S=/private/tmp/claude-501/-Users-srini-Ecommerce-Project/37542418-1c97-4940-a43f-e102af0bad5f/scratchpad
cd /Users/srini/Ecommerce_Project/backend-java
pkill -f BackendApplication 2>/dev/null || true
sleep 2
psql postgres -q -c "drop database if exists amazonclone;" -c "create database amazonclone owner amazon;"
nohup ./mvnw -q spring-boot:run > $S/backend.log 2>&1 &
for i in $(seq 1 60); do
  curl -s localhost:8080/actuator/health 2>/dev/null | grep -q '"status":"UP"' && break
  sleep 2
done
curl -s localhost:8080/actuator/health
