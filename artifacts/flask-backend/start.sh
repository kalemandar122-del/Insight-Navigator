#!/bin/bash
set -e
export FLASK_PORT=${FLASK_PORT:-5001}
python artifacts/flask-backend/app.py
