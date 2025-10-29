/**
 * Claude SDK Client Wrapper
 *
 * Provides abstraction layer for Claude SDK with conversation management
 * Handles message creation, streaming, and conversation history
 */

import Anthropic from '@anthropic-ai/sdk';
import type { MessageParam } from '@anthropic-ai/sdk/resources/messages.js';

// Singleton Anthropic client instance
let anthropicInstance: Anthropic | null = null;

/**
 * Get or create Anthropic SDK instance
 */
export function getClient(): Anthropic {
  if (!anthropicInstance) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error('ANTHROPIC_API_KEY environment variable is required');
    }
    anthropicInstance = new Anthropic({
      apiKey,
    });
  }
  return anthropicInstance;
}

/**
 * Conversation context that replaces Codex threads
 * Claude API is stateless, so we maintain conversation history
 */
export interface ConversationContext {
  id: string; // Unique conversation ID (generated)
  messages: MessageParam[];
  workingDirectory: string;
}

/**
 * Create a new conversation context
 *
 * @param workingDirectory - Path to working directory
 * @returns Conversation context object
 */
export function createConversation(workingDirectory: string): ConversationContext {
  return {
    id: generateConversationId(),
    messages: [],
    workingDirectory,
  };
}

/**
 * Add a message to conversation history
 *
 * @param conversation - Conversation context
 * @param role - Message role ('user' or 'assistant')
 * @param content - Message content
 */
export function addMessage(
  conversation: ConversationContext,
  role: 'user' | 'assistant',
  content: string
): void {
  conversation.messages.push({
    role,
    content,
  });
}

/**
 * Run a prompt with streaming response
 *
 * @param conversation - Conversation context
 * @param prompt - User prompt to execute
 * @returns Async stream of events
 */
export async function runStreaming(
  conversation: ConversationContext,
  prompt: string
): Promise<any> {
  const client = getClient();

  // Add user message to history
  addMessage(conversation, 'user', prompt);

  // Build system prompt with working directory context
  const systemPrompt = buildSystemPrompt(conversation.workingDirectory);

  // Create streaming message
  const stream = await client.messages.stream({
    model: 'claude-3-5-sonnet-20241022', // Latest Claude 3.5 Sonnet
    max_tokens: 8192,
    system: systemPrompt,
    messages: conversation.messages,
  });

  return stream;
}

/**
 * Build system prompt with context about working directory
 *
 * @param workingDirectory - Working directory path
 * @returns System prompt string
 */
function buildSystemPrompt(workingDirectory: string): string {
  return `You are a helpful AI coding assistant with access to the filesystem.

Working Directory: ${workingDirectory}

You can help users with:
- Writing and modifying code
- Debugging issues
- Explaining code
- Running commands and scripts
- Managing files and directories

When writing code or making changes:
1. Be precise and careful
2. Explain what you're doing
3. Consider edge cases and error handling
4. Follow best practices for the relevant language/framework

All file paths should be relative to the working directory: ${workingDirectory}`;
}

/**
 * Generate a unique conversation ID
 */
function generateConversationId(): string {
  return `conv_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Get or create conversation for a user
 * This replaces the getOrCreateThread function from Codex
 *
 * @param conversation - Existing conversation (optional)
 * @param workingDirectory - Working directory for new conversations
 * @returns Conversation context
 */
export function getOrCreateConversation(
  conversation: ConversationContext | undefined,
  workingDirectory: string
): ConversationContext {
  if (conversation && conversation.workingDirectory === workingDirectory) {
    return conversation;
  }

  // Create new conversation if none exists or working directory changed
  return createConversation(workingDirectory);
}
