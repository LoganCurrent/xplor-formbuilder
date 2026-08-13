#!/usr/bin/env bash

set -e

environment="${1,,}"

if [ "$environment" != "main" ] && [ "$environment" != "production" ]; then
  echo "Error: Invalid environment provided. Use 'main' or 'production'. Exiting...."
  exit 1
fi

ZIP_FILE="$environment.zip"

echo "Deploying brandbot-frontend for $environment from $ZIP_FILE in $S3_BUCKET_ID"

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

aws s3api get-object --bucket $S3_BUCKET_ID --key $ZIP_FILE $ZIP_FILE

if [ "$environment" == "main" ]; then
  DEPLOY_PATH=/var/www/vhosts/uat-staging.brandbot.cloud
else
  DEPLOY_PATH=/var/www/html
  # Backup prod before copying new files over
  cp -R $DEPLOY_PATH /var/www/html_`date '+%Y%m%d_%H%M%S'`
fi

rm -rf $DEPLOY_PATH/*
unzip -o $ZIP_FILE -d $DEPLOY_PATH
rsync -av $DEPLOY_PATH/dist/ $DEPLOY_PATH
rm -rf $DEPLOY_PATH/dist
rm $ZIP_FILE
