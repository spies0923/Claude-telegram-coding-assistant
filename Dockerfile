# Claude Telegram Bot - Dockerfile

FROM node:20-slim

# Prevent interactive prompts during installation
ENV DEBIAN_FRONTEND=noninteractive

# Install system dependencies
RUN apt-get update && apt-get install -y \
    git \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL dependencies (including devDependencies for building)
RUN npm ci

# Copy TypeScript source
COPY tsconfig.json ./
COPY src ./src

# Build TypeScript
RUN npm run build

# Remove devDependencies after build to reduce image size
RUN npm prune --production

# Create workspace and sessions directories
RUN mkdir -p /workspace /app/telegram_sessions

# Expose no ports (bot connects to Telegram)

# Environment variables will be provided at runtime:
# - TELEGRAM_BOT_TOKEN
# - ANTHROPIC_API_KEY

# Startup: Start the bot
CMD ["npm", "start"]
