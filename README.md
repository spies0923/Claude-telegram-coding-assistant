# Claude Telegram Bot (TypeScript)

Remote access to Claude AI via Telegram for coding assistance and conversations.

## Overview

This Telegram bot provides a conversational interface to Claude (Anthropic's AI), allowing you to code and get assistance from anywhere on any device. It features:

- **Remote Coding**: Access Claude from your phone or any Telegram client
- **Per-User Sessions**: Isolated conversations for each user
- **Working Directory Management**: Switch between projects seamlessly
- **Conversation History**: Maintains context across messages
- **Real-Time Streaming**: See Claude's responses as they're generated
- **Docker Ready**: Easy deployment with docker-compose

## Features

✅ **Full Claude API Integration**
- Conversation history management
- Streaming responses with real-time updates
- Persistent sessions across restarts
- Claude 3.5 Sonnet model

✅ **Smart Session Management**
- JSON-based user sessions
- Automatic conversation creation on directory change
- Session persistence

✅ **Telegram Commands**
- `/start` - Welcome and quick start
- `/help` - Command reference
- `/setcwd` - Set working directory
- `/getcwd` - Show current directory
- `/searchcwd` - Find directories
- `/reset` - Clear conversation (preserves directory)

## Prerequisites

- **Docker & Docker Compose** (required)
- **Telegram Bot Token** (from [@BotFather](https://t.me/BotFather))
- **Anthropic API Key** (from [Anthropic Console](https://console.anthropic.com/))

## Quick Start

### 1. Create Telegram Bot

```bash
# In Telegram, message @BotFather
/newbot
# Follow prompts to get your bot token
```

### 2. Get Anthropic API Key

1. Visit [console.anthropic.com](https://console.anthropic.com/)
2. Sign up or log in
3. Navigate to Settings → API Keys
4. Create a new API key
5. Copy the key (it starts with `sk-ant-`)

### 3. Configure Environment

```bash
cd claude-telegram-bot
cp .env.example .env
# Edit .env with your credentials
```

Required variables:
- `TELEGRAM_BOT_TOKEN` - From @BotFather
- `ANTHROPIC_API_KEY` - From Anthropic Console

### 4. Start with Docker

```bash
# Build and start
docker-compose up --build -d

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

## Docker Deployment Details

### Environment Variables

Create `.env` file with:

```env
# Required - Core Bot
TELEGRAM_BOT_TOKEN=your_bot_token
ANTHROPIC_API_KEY=sk-ant-your_api_key
```

### Verify Deployment

```bash
# Check logs
docker-compose logs -f claude-telegram-bot

# Should see:
# ✅ Environment configuration validated
# ✅ Claude Telegram Bot is running!
```

### Volumes

- `./workspace:/workspace` - Your code projects
- `./telegram_sessions:/app/telegram_sessions` - User sessions

## Usage Examples

### Basic Coding

```
You: Create a Python function to calculate fibonacci numbers

Bot: [Creates fibonacci.py with implementation]
```

### Code Review

```
You: Review the code in app.py and suggest improvements

Bot: [Analyzes code and provides suggestions]
```

### Working Directory

```
You: /setcwd /workspace/my-react-app
Bot: ✅ Working directory set to: /workspace/my-react-app

You: Add a login form component
Bot: [Creates component in correct directory]
```

### Debugging

```
You: The authentication is failing. Can you check the login.py file?

Bot: [Analyzes the file and identifies issues]
```

## Architecture

### Session Management

Each user gets isolated sessions stored as JSON files:

```json
{
  "user_id": 12345,
  "cwd": "/workspace/project",
  "conversation": {
    "id": "conv_...",
    "messages": [...],
    "workingDirectory": "/workspace/project"
  },
  "created_at": "2025-10-29T...",
  "last_updated": "2025-10-29T..."
}
```

### Conversation-per-CWD Strategy

When you change working directory with `/setcwd`:
1. Current conversation is cleared
2. New conversation created with new working directory
3. Fresh conversation context
4. Previous conversations preserved but not active

### Event Flow

```
User Message → Telegram
    ↓
Load/Create Session
    ↓
Get/Create Conversation Context
    ↓
Stream Claude Response
    ↓
Process Events (text chunks)
    ↓
Send to Telegram
    ↓
On Message Complete:
  → Add to conversation history
  → Save Session
```

## Project Structure

```
claude-telegram-bot/
├── src/
│   ├── bot/
│   │   ├── commands/          # Telegram commands
│   │   ├── handlers/          # Message handler
│   │   └── utils/             # Utilities (formatting)
│   ├── codex/                 # Claude SDK wrapper
│   ├── session/               # Session management
│   ├── config/                # Environment config
│   └── index.ts               # Entry point
├── telegram_sessions/         # User sessions (gitignored)
├── workspace/                 # Your projects (gitignored)
├── Dockerfile
├── docker-compose.yml
└── README.md
```

## Commands Reference

- `/start` - Start the bot and see welcome message
- `/help` - Show available commands and usage
- `/setcwd <path>` - Set working directory for file operations
- `/getcwd` - Show current working directory
- `/searchcwd <pattern>` - Search for directories matching pattern
- `/reset` - Clear conversation history (keeps working directory)

## Development

### Local Development (without Docker)

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Edit .env with your credentials

# Run in development mode
npm run dev
```

### Build

```bash
# Build TypeScript
npm run build

# Run production build
npm start
```

## Troubleshooting

### Bot not responding
- Check logs: `docker-compose logs -f`
- Verify environment variables in `.env`
- Ensure API key is valid

### "Missing required environment variables" error
- Verify `.env` file exists
- Check that `TELEGRAM_BOT_TOKEN` and `ANTHROPIC_API_KEY` are set
- Make sure there are no quotes around the values

### Connection errors
- Check internet connectivity
- Verify Anthropic API service status
- Check Docker network configuration

## API Rate Limits

Claude API has rate limits based on your plan:
- Free tier: Limited requests per minute
- Paid tier: Higher limits

The bot handles rate limiting gracefully and will inform you if limits are reached.

## Security Notes

- **API Keys**: Never commit `.env` file to version control
- **User Isolation**: Each user's session is isolated
- **File Access**: Bot can only access files in `/workspace` directory
- **Conversation Privacy**: Conversations are stored locally

## License

MIT

## Support

For issues and questions:
- Check the logs: `docker-compose logs -f`
- Review this README
- Check Anthropic API documentation: https://docs.anthropic.com/

## Contributing

Contributions welcome! Please feel free to submit issues or pull requests.
