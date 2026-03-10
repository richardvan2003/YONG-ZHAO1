
import { DiscordMessage, ImageFile } from "../types";

const DISCORD_API_BASE = "https://discord.com/api/v10";

/**
 * Fetch latest messages from a channel
 */
export const fetchLatestMessages = async (
  channelId: string, 
  token: string, 
  limit: number = 5
): Promise<DiscordMessage[]> => {
  try {
    const response = await fetch(`${DISCORD_API_BASE}/channels/${channelId}/messages?limit=${limit}`, {
      headers: {
        'Authorization': `Bot ${token}`,
      }
    });

    if (!response.ok) {
      if (response.status === 401) throw new Error("Invalid Bot Token");
      if (response.status === 403) throw new Error("Bot lacks permissions (View Channel)");
      if (response.status === 404) throw new Error("Channel ID not found");
      throw new Error(`Discord API Error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Discord Fetch Error:", error);
    throw error;
  }
};

/**
 * Send a text reply to a specific message with chunking
 */
export const replyToMessage = async (
  channelId: string,
  token: string,
  messageId: string,
  content: string
): Promise<void> => {
  const chunks = splitIntoChunks(content, 1950);

  for (const chunk of chunks) {
    try {
      const response = await fetch(`${DISCORD_API_BASE}/channels/${channelId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bot ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: chunk,
          message_reference: {
            message_id: messageId
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to send reply chunk: ${response.status}`);
      }
      
      // Delay to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error("Discord Reply Chunk Error:", error);
      throw error;
    }
  }
};

/**
 * Send content to a Discord Webhook with automatic chunking
 */
export const pushToWebhook = async (webhookUrl: string, content: string): Promise<void> => {
  if (!webhookUrl) throw new Error("Webhook URL is required.");
  
  // Split content into safe chunks (Discord max is 2000, using 1900 for safety)
  const chunks = splitIntoChunks(content, 1900);

  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i];
    const isMultiPart = chunks.length > 1;
    const formattedChunk = isMultiPart ? `**[Part ${i + 1}/${chunks.length}]**\n${chunk}` : chunk;

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content: formattedChunk,
          username: "GEX Sniper Terminal",
          avatar_url: "https://raw.githubusercontent.com/lucide-react/lucide/main/icons/crosshair.svg"
        })
      });

      if (!response.ok) {
        throw new Error(`Webhook transmission failed: ${response.status}`);
      }
      
      // Crucial delay to ensure message ordering and avoid rate limits
      await new Promise(resolve => setTimeout(resolve, 600));
    } catch (error) {
      console.error("Discord Webhook Error:", error);
      throw error;
    }
  }
};

/**
 * Helper to split string into chunks by nearest newline to maintain markdown integrity
 */
function splitIntoChunks(str: string, size: number): string[] {
  const chunks: string[] = [];
  let currentPos = 0;

  while (currentPos < str.length) {
    let chunkEnd = currentPos + size;
    
    if (chunkEnd < str.length) {
      // Look for a good break point like a code block boundary or a newline
      // Try to find a code block end first as they are critical
      let breakPoint = str.lastIndexOf('```', chunkEnd);
      
      // If code block is too far back or not found, just use newline
      if (breakPoint <= currentPos) {
        breakPoint = str.lastIndexOf('\n', chunkEnd);
      }
      
      // If still no good break point, just hard slice
      if (breakPoint <= currentPos) {
        breakPoint = chunkEnd;
      } else {
        // Include the breakpoint character itself
        if (str[breakPoint] === '\n') {
          // No special handling needed
        } else if (str.substring(breakPoint, breakPoint + 3) === '```') {
          breakPoint += 3; // Keep the backticks in the current chunk
        }
      }
      chunkEnd = breakPoint;
    } else {
      chunkEnd = str.length;
    }

    const chunkContent = str.substring(currentPos, chunkEnd).trim();
    if (chunkContent) {
      chunks.push(chunkContent);
    }
    currentPos = chunkEnd;
  }

  return chunks;
}

/**
 * Helper to download an image from a URL (Discord CDN) and convert to Base64
 */
export const downloadDiscordImage = async (url: string, filename: string): Promise<ImageFile> => {
  const response = await fetch(url);
  const blob = await response.blob();
  
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve({
        name: filename,
        previewUrl: result, 
        base64: base64,
        mimeType: blob.type
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};
