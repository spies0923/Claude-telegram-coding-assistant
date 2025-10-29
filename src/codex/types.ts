/**
 * Claude SDK types and interfaces
 */

/**
 * Claude streaming event types
 * Based on: https://docs.anthropic.com/en/api/messages-streaming
 */
export type ClaudeEventType =
  | 'message_start'
  | 'content_block_start'
  | 'content_block_delta'
  | 'content_block_stop'
  | 'message_delta'
  | 'message_stop'
  | 'error';

/**
 * Base event structure
 */
export interface ClaudeEvent {
  type: ClaudeEventType;
  [key: string]: any;
}

/**
 * Message start event
 */
export interface MessageStartEvent extends ClaudeEvent {
  type: 'message_start';
  message: {
    id: string;
    type: 'message';
    role: 'assistant';
    content: [];
    model: string;
    stop_reason: null;
    usage: {
      input_tokens: number;
      output_tokens: number;
    };
  };
}

/**
 * Content block start event
 */
export interface ContentBlockStartEvent extends ClaudeEvent {
  type: 'content_block_start';
  index: number;
  content_block: {
    type: 'text';
    text: string;
  };
}

/**
 * Content block delta event (streaming text chunks)
 */
export interface ContentBlockDeltaEvent extends ClaudeEvent {
  type: 'content_block_delta';
  index: number;
  delta: {
    type: 'text_delta';
    text: string;
  };
}

/**
 * Content block stop event
 */
export interface ContentBlockStopEvent extends ClaudeEvent {
  type: 'content_block_stop';
  index: number;
}

/**
 * Message delta event
 */
export interface MessageDeltaEvent extends ClaudeEvent {
  type: 'message_delta';
  delta: {
    stop_reason: 'end_turn' | 'max_tokens' | 'stop_sequence';
    stop_sequence?: string;
  };
  usage: {
    output_tokens: number;
  };
}

/**
 * Message stop event
 */
export interface MessageStopEvent extends ClaudeEvent {
  type: 'message_stop';
}

/**
 * Error event
 */
export interface ErrorEvent extends ClaudeEvent {
  type: 'error';
  error: {
    type: string;
    message: string;
  };
}

/**
 * Conversation configuration
 */
export interface ConversationOptions {
  workingDirectory: string;
}
