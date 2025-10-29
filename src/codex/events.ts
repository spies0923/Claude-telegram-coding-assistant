/**
 * Event Processor for Claude Streaming
 *
 * Processes Claude streaming events and formats them for Telegram display
 */

import type {
  ClaudeEvent,
  ContentBlockDeltaEvent,
  MessageStopEvent,
  ErrorEvent,
} from './types.js';

/**
 * Check if event is a content block delta (streaming text)
 *
 * @param event - Claude event
 * @returns True if event contains text delta
 */
export function isContentDelta(event: ClaudeEvent): event is ContentBlockDeltaEvent {
  return event.type === 'content_block_delta';
}

/**
 * Check if event indicates message completion
 *
 * @param event - Claude event
 * @returns True if message is completed
 */
export function isMessageStop(event: ClaudeEvent): event is MessageStopEvent {
  return event.type === 'message_stop';
}

/**
 * Check if event is an error
 *
 * @param event - Claude event
 * @returns True if event is an error
 */
export function isError(event: ClaudeEvent): event is ErrorEvent {
  return event.type === 'error';
}

/**
 * Extract text from content delta event
 *
 * @param event - Content block delta event
 * @returns Text content
 */
export function extractTextDelta(event: ContentBlockDeltaEvent): string {
  return event.delta?.text || '';
}

/**
 * Format error message for Telegram
 *
 * @param error - Error object or event
 * @returns User-friendly error message
 */
export function formatError(error: any): string {
  if (error?.error?.message) {
    return `❌ Error: ${error.error.message}`;
  }
  if (error?.message) {
    return `❌ Error: ${error.message}`;
  }
  return `❌ An unexpected error occurred: ${String(error)}`;
}

/**
 * Stream accumulator for collecting text chunks
 */
export class StreamAccumulator {
  private chunks: string[] = [];
  private lastSentLength = 0;

  /**
   * Add a text chunk to the accumulator
   */
  addChunk(text: string): void {
    this.chunks.push(text);
  }

  /**
   * Get the complete accumulated text
   */
  getText(): string {
    return this.chunks.join('');
  }

  /**
   * Get new text since last call to getNewText()
   * Useful for incremental updates
   */
  getNewText(): string | null {
    const fullText = this.getText();
    if (fullText.length <= this.lastSentLength) {
      return null;
    }

    const newText = fullText.substring(this.lastSentLength);
    this.lastSentLength = fullText.length;
    return newText;
  }

  /**
   * Check if there's enough new text to warrant an update
   *
   * @param minChars - Minimum characters for an update
   */
  hasEnoughNewText(minChars: number = 100): boolean {
    const fullText = this.getText();
    return fullText.length - this.lastSentLength >= minChars;
  }

  /**
   * Reset the accumulator
   */
  reset(): void {
    this.chunks = [];
    this.lastSentLength = 0;
  }
}
