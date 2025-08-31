#!/bin/bash

# FlowQ Production Secrets Generator
# This script generates secure secrets for production deployment

set -e

echo "🔐 FlowQ Production Secrets Generator"
echo "=====================================\n"

# Generate JWT Secret (64 characters)
echo "Generating JWT Secret..."
JWT_SECRET=$(openssl rand -hex 32)
echo "JWT_SECRET=${JWT_SECRET}"

echo ""

# Generate Database Password (32 characters)
echo "Generating Database Password..."
DB_PASSWORD=$(openssl rand -base64 24 | tr -d "=+/" | cut -c1-32)
echo "POSTGRES_PASSWORD=${DB_PASSWORD}"

echo ""

# Generate API Key for external services
echo "Generating API Key..."
API_KEY=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-32)
echo "API_KEY=${API_KEY}"

echo ""

# Generate Session Secret
echo "Generating Session Secret..."
SESSION_SECRET=$(openssl rand -base64 48 | tr -d "=+/" | cut -c1-48)
echo "SESSION_SECRET=${SESSION_SECRET}"

echo ""
echo "🎯 Copy these values to your .env.production file"
echo "⚠️  Store these secrets securely - they cannot be recovered!"
echo ""

# Optional: Create a secrets file
read -p "Save secrets to file? (y/N): " save_to_file
if [[ $save_to_file =~ ^[Yy]$ ]]; then
    SECRETS_FILE="secrets-$(date +%Y%m%d-%H%M%S).txt"
    {
        echo "# FlowQ Production Secrets - Generated $(date)"
        echo "# Store this file securely and delete after copying to production"
        echo ""
        echo "JWT_SECRET=${JWT_SECRET}"
        echo "POSTGRES_PASSWORD=${DB_PASSWORD}"
        echo "API_KEY=${API_KEY}"
        echo "SESSION_SECRET=${SESSION_SECRET}"
    } > "$SECRETS_FILE"
    
    echo "✅ Secrets saved to: $SECRETS_FILE"
    echo "🔒 Remember to delete this file after copying to production!"
fi

echo ""
echo "🚀 Next steps:"
echo "1. Copy these secrets to your production .env file"
echo "2. Set up SSL certificates"
echo "3. Configure your domain DNS"
echo "4. Run database migrations in production"
echo "5. Deploy with: docker-compose -f docker-compose.prod.yml up -d"