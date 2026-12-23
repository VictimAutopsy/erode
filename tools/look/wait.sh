#!/bin/bash
# wait.sh PORT [seconds] : until the game there is ready, or says what broke
cd "$(dirname "$0")"; for i in $(seq 1 ${2:-50}); do grep -q "ready\|BROKEN\|rror" out/srv$1.log && break; sleep 1; done; head -c 900 out/srv$1.log; echo "($SECONDS s)"
