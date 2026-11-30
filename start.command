#!/bin/bash
# Double-click to open the CPEN 211 course in your browser.
cd "$(dirname "$0")"
if curl -s -o /dev/null http://localhost:8211/; then
  open http://localhost:8211/
  exit 0
fi
(sleep 1 && open http://localhost:8211/) &
python3 app/server.py
