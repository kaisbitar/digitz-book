#!/bin/bash
set -euo pipefail

# Set variables
REMOTE_USER="kbitar"
REMOTE_HOST="139.59.133.159"
REMOTE_PORT="2222"
REMOTE_PATH="/var/www/q-project/front-end"
BUILD_FILE="build.tar"
# No password stands here: ssh and sudo ask for it. With keys only sudo asks.

# Function to handle errors
handle_error() {
    echo "Error: $1"
    exit 1
}

# Ensure we're building with production environment
echo "Building project with production environment..."
NODE_ENV=production npm run build || handle_error "Failed to build the project"

# Create tar file
tar cvzf $BUILD_FILE dist || handle_error "Failed to create tar file"

# Copy file to remote server
echo "Attempting to copy file to remote server..."
scp -P $REMOTE_PORT -o ConnectTimeout=30 $BUILD_FILE $REMOTE_USER@$REMOTE_HOST:$REMOTE_PATH || handle_error "Failed to copy file to remote server"

# Execute commands on remote server
echo "Attempting to execute commands on remote server..."
# -t: sudo needs a terminal to ask for its password.
ssh -t -p $REMOTE_PORT -o ConnectTimeout=30 $REMOTE_USER@$REMOTE_HOST "
    set -e
    cd $REMOTE_PATH
    tar -zxf $BUILD_FILE
    test -f dist/index.html || { echo 'Extracted build is missing dist/index.html'; exit 1; }
    sudo rm -rf app-prev
    sudo mv app app-prev
    sudo mv dist app
    rm $BUILD_FILE
" || handle_error "Failed to execute commands on remote server"

# Clean up local files
rm -rf dist
rm $BUILD_FILE

echo "Deployment completed successfully!"
