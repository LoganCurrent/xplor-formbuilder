#!/usr/bin/env bash

set -e  # Exit immediately if any command fails

SAFE_BRANCH="${1,,}"
ZIP_FILE="$SAFE_BRANCH.zip"
S3_BUCKET_ID="bb-frontend-app" # hardcoded to avoid coupling brandbot-api changes

if [ -z "$SAFE_BRANCH" ]; then
  echo "Error: No branch name provided. Exiting...."
  exit 1
fi

echo "Deploying brandbot-frontend for $SAFE_BRANCH from $ZIP_FILE in $S3_BUCKET_ID"
cd /home/ubuntu/brandbot-frontend/

if ! command -v unzip &> /dev/null; then
  echo "unzip could not be found, installing..."
  sudo yum install -y unzip || sudo apt-get install -y unzip
fi

if ! command -v aws &> /dev/null; then
  echo "aws-cli could not be found, installing..."
  curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
  unzip awscliv2.zip
  sudo ./aws/install
  rm -rf awscliv2.zip
fi

# Ensure the deployment directory exists and has correct permissions
DEPLOY_PATH="/home/ubuntu/frontend/$SAFE_BRANCH"
rm -rf "$DEPLOY_PATH"
mkdir -p "$DEPLOY_PATH"
chmod -R a+rwx "$DEPLOY_PATH"

# if the frontend zip file of the branch name does not exist, exit
if ! aws s3api head-object --bucket $S3_BUCKET_ID --key $ZIP_FILE 2>/dev/null; then
  echo "Zip file $ZIP_FILE does not exist in S3 bucket $S3_BUCKET_ID, exiting..."
  exit 1
fi

aws s3api get-object --bucket $S3_BUCKET_ID --key $ZIP_FILE $ZIP_FILE
unzip -o $ZIP_FILE -d $DEPLOY_PATH
rm $ZIP_FILE

echo "✅ Successfully deployed brandbot-frontend to branch $SAFE_BRANCH"
