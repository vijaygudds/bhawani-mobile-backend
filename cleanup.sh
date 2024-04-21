#!/bin/bash

# Set branches names
MAIN_BRANCH="master"
DEVELOP_BRANCH="develop"

# Make sure we are in the git repository
if [ ! -d .git ]; then
    echo "Error: Current directory is not a git repository."
    exit 1
fi

# Storing the remote URL before removing the .git directory
REMOTE_URL=$(git config --get remote.origin.url)
if [ -z "$REMOTE_URL" ]; then
    echo "Remote URL could not be found. Please ensure you have a remote set up."
    exit 1
fi

# Fetch the latest changes in the repo (optional, since we are deleting history anyway)
git fetch origin

# Checkout the develop branch (if not already on it, might fail if history is bad)
git checkout $DEVELOP_BRANCH || echo "Warning: Failed to checkout $DEVELOP_BRANCH - will proceed with current branch."

# Deleting and recreating the history
# Remove the git database and reinitialize it
rm -rf .git
git init
git add .
git commit -m "Initial commit"

# Re-adding the remote repository
git remote add origin $REMOTE_URL

# Initialize git-flow, this automatically creates the master and develop branches locally
git flow init -d

# Force push to overwrite history on the remote for both main and develop branches
git push origin $MAIN_BRANCH --force
git push origin $DEVELOP_BRANCH --force
git push --all --force  # Make sure all refs are pushed

echo "Repository history has been reset and git-flow reinitialized."
