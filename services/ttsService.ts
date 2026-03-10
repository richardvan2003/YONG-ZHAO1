
import { GoogleGenAI, Modality } from "@google/genai";

/**
 * Base64 解碼器 - 穩定版
 */
function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * 將原始 PCM 數據解碼為 AudioBuffer
 */
async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1
): Promise<AudioBuffer> {
  const bufferToUse = data.byteLength % 2 !== 0 ? data.slice(0, data.byteLength - 1) : data;
  const dataInt16 = new Int16Array(bufferToUse.buffer, bufferToUse.byteOffset, bufferToUse.byteLength / 2);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

/**
 * 使用 Gemini TTS 生成並播放語音
 * 設定：Puck 專業男聲，冷靜權威語氣，適中偏慢語速
 */
export const speakReport = async (
  text: string,
  onStart?: () => void,
  onEnd?: () => void
): Promise<() => void> => {
  // 1. 文本預處理：極致精簡播報文本
  const cleanText = text
    .replace(/[#*`~_]/g, '')
    .replace(/\[Part \d+\/\d+\]/g, '')
    .replace(/\[.*?\]/g, '')
    .replace(/\(http.*?\)/g, '')
    .replace(/●/g, '，')
    .replace(/[:：]/g, '。')
    .replace(/\s+/g, ' ')
    .trim();

  // 2. 初始化音訊上下文
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    // 3. 注入做市商專業人格
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ 
        parts: [{ 
          text: `作為 AOHC 首席執行官，以冷靜果敢、無中英對照的語速播報核心實戰結論：\n\n${cleanText.substring(0, 1200)}` 
        }] 
      }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
    if (!base64Audio) {
      if (onEnd) onEnd();
      return () => {};
    }

    const audioBytes = decodeBase64(base64Audio);
    const audioBuffer = await decodeAudioData(audioBytes, audioContext);
    
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    
    if (onStart) onStart();
    source.start(0);
    
    source.onended = () => {
      if (onEnd) onEnd();
      audioContext.close();
    };

    return () => {
      try {
        source.stop();
        audioContext.close();
      } catch (e) {}
    };

  } catch (error) {
    console.error("TTS 播報中斷:", error);
    if (onEnd) onEnd();
    throw error;
  }
};
