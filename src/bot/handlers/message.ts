/**
 * Main Message Handler
 *
 * Core message processing with Claude integration and streaming
 */

import { Context } from 'telegraf';
import { getOrCreateSession, saveUserSession } from '../../session/manager.js';
import {
  getOrCreateConversation,
  runStreaming,
  addMessage,
} from '../../codex/client.js';
import {
  isContentDelta,
  isMessageStop,
  isError,
  extractTextDelta,
  formatError,
  StreamAccumulator,
} from '../../codex/events.js';
import { sendLongMessage } from '../utils/message-splitter.js';

/**
 * Handle incoming text messages from users
 *
 * Main workflow:
 * 1. Load or create user session
 * 2. Get or create conversation context
 * 3. Stream Claude response
 * 4. Send messages to Telegram in real-time
 * 5. Save updated session with conversation history
 */
export async function handleMessage(ctx: Context): Promise<void> {
  const userId = ctx.from?.id;
  if (!userId) {
    await ctx.reply('❌ Unable to identify user');
    return;
  }

  const messageText = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
  if (!messageText || messageText.trim() === '') {
    return;
  }

  try {
    // 1. Load or create session
    const session = getOrCreateSession(userId);
    const cwd = session.cwd;

    console.log(`Processing message from user ${userId} in ${cwd}`);

    // 2. Get or create conversation context
    let conversation;
    try {
      conversation = getOrCreateConversation(session.conversation, cwd);
      console.log(`Conversation ID: ${conversation.id}`);
    } catch (error) {
      console.error('Error getting conversation:', error);
      await ctx.reply(formatError(error));
      return;
    }

    // 3. Send typing indicator
    await ctx.sendChatAction('typing');

    // 4. Stream Claude response
    console.log(`Running streaming prompt for conversation ${conversation.id}`);

    let stream;
    try {
      stream = await runStreaming(conversation, messageText);
    } catch (error) {
      console.error('Error running streaming:', error);
      await ctx.reply(formatError(error));
      return;
    }

    // 5. Process streaming events
    const accumulator = new StreamAccumulator();
    let lastTypingUpdate = Date.now();
    const typingInterval = 5000; // Send typing indicator every 5 seconds
    let lastMessageUpdate = Date.now();
    const messageUpdateInterval = 2000; // Update message every 2 seconds

    try {
      for await (const event of stream) {
        // Update typing indicator periodically
        const now = Date.now();
        if (now - lastTypingUpdate > typingInterval) {
          await ctx.sendChatAction('typing');
          lastTypingUpdate = now;
        }

        // Handle error events
        if (isError(event)) {
          console.error('Stream error event:', event);
          await ctx.reply(formatError(event));
          break;
        }

        // Handle content delta events (streaming text chunks)
        if (isContentDelta(event)) {
          const textChunk = extractTextDelta(event);
          accumulator.addChunk(textChunk);

          // Send incremental updates to avoid Telegram rate limits
          // Only update if enough time has passed and we have enough new text
          if (
            now - lastMessageUpdate > messageUpdateInterval &&
            accumulator.hasEnoughNewText(100)
          ) {
            const newText = accumulator.getNewText();
            if (newText) {
              // For now, we'll send complete text at the end
              // Incremental updates can be added later if needed
            }
            lastMessageUpdate = now;
          }
        }

        // Handle message stop event
        if (isMessageStop(event)) {
          console.log('Message completed');

          // Get the complete response text
          const responseText = accumulator.getText();

          if (responseText && responseText.trim()) {
            // Add assistant response to conversation history
            addMessage(conversation, 'assistant', responseText);

            // Send complete response to user
            await sendLongMessage(ctx, responseText);
          } else {
            await ctx.reply('❌ No response received from Claude');
          }

          // Save updated session with conversation context
          session.conversation = conversation;
          session.last_updated = new Date().toISOString();
          saveUserSession(userId, session);

          console.log(`Session saved for user ${userId} with conversation ${conversation.id}`);

          // Break out of event loop - message is complete
          break;
        }
      }
    } catch (error) {
      console.error('Error processing events:', error);
      await ctx.reply(
        formatError(error) +
          '\n\nThe conversation may have been interrupted. You can try again or use /reset to start fresh.'
      );
    } finally {
      // Ensure stream is properly closed
      if (stream && typeof stream.abort === 'function') {
        stream.abort();
      }
    }
  } catch (error) {
    console.error('Error in message handler:', error);
    await ctx.reply(
      formatError(error) +
        '\n\nSomething went wrong. Please try again or use /reset if the issue persists.'
    );
  }
}
