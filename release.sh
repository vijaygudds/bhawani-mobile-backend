#!/bin/bash

# Stop the script if any command fails
set -e

# Check if there are unstaged changes in the current branch
if [[ $(git status -s) ]]; then
    echo "Error: You have unstaged changes. Please commit or stash them."
    exit 1
fi

# Make sure we are in the develop branch
current_branch=$(git rev-parse --abbrev-ref HEAD)
if [ "$current_branch" != "develop" ]; then
    echo "Error: You are not on the 'develop' branch."
    exit 1
fi


# Checkout to the master branch
echo "Checking out to the master branch..."
git checkout master

# Merge develop into master
echo "Merging 'develop' into 'master'..."
git merge develop

# Force push to the GitHub repository
echo "Pushing to GitHub..."
git push origin master

git checkout develop

echo "Release complete."
