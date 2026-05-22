/**
 * Messaging utilities for starting conversations and navigating to the messages page
 */

import { api } from "./api";

/**
 * Start a conversation with another user and redirect to messages page
 * @param userId - The ID of the user to start a conversation with
 * @param router - Next.js router instance
 * @returns Promise<boolean> - true if successful, false otherwise
 */
export async function startConversationWith(
  userId: number,
  router: { push: (path: string) => void }
): Promise<boolean> {
  try {
    const conversation = await api.startConversation(userId);
    // Redirect to messages page
    router.push("/dashboard/messages");
    return true;
  } catch (error) {
    console.error("Failed to start conversation:", error);
    return false;
  }
}

/**
 * Start a conversation and return the conversation ID without redirecting
 * @param userId - The ID of the user to start a conversation with
 * @returns Promise<number | null> - Conversation ID if successful, null otherwise
 */
export async function getOrCreateConversation(
  userId: number
): Promise<number | null> {
  try {
    const conversation = await api.startConversation(userId);
    return conversation.id;
  } catch (error) {
    console.error("Failed to create conversation:", error);
    return null;
  }
}
