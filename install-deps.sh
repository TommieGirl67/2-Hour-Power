#!/bin/bash

echo "Installing dependencies for path aliases..."

# Remove old files
rm -rf node_modules package-lock.json

# Install dependencies
npm install

echo "Dependencies installed successfully!"
echo "Now you can run: eas build --platform android --profile preview"
