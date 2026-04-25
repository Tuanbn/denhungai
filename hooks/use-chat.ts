import { useState, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  isStreaming?: boolean;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatSessionRef = useRef<any>(null);

  const initChat = () => {
    if (!chatSessionRef.current) {
        const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
        if (!apiKey) {
            console.error("GEMINI_API_KEY is missing");
            return false;
        }
        const ai = new GoogleGenAI({ apiKey });
        chatSessionRef.current = ai.chats.create({
            model: 'gemini-3-flash-preview',
            config: {
                systemInstruction: "Bạn là Trợ lý ảo du lịch Đền Hùng. Nhiệm vụ: tư vấn, giải đáp thắc mắc về Đền Hùng, các Vua Hùng, lịch trình, lễ hội. Trả lời thân thiện, lịch sự, ngắn gọn và chính xác. TỰ ĐỘNG NHẬN DIỆN NGÔN NGỮ CỦA NGƯỜI DÙNG: nếu người dùng hỏi bằng tiếng Anh, hãy trả lời bằng tiếng Anh; nếu bằng tiếng Hàn, hãy trả lời bằng tiếng Hàn, v.v. Luôn định dạng câu trả lời bằng Markdown rõ ràng để dễ đọc.",
                tools: [{ googleSearch: {} }]
            }
        });
    }
    return true;
  };

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    if (!initChat()) return;
    
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    const modelMsgId = (Date.now() + 1).toString();
    setMessages(prev => [...prev, { id: modelMsgId, role: 'model', content: '', isStreaming: true }]);

    try {
        const responseStream = await chatSessionRef.current.sendMessageStream({ message: text });
        let fullText = '';
        for await (const chunk of responseStream) {
            if (chunk.text) {
                fullText += chunk.text;
                // Update the last message
                setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, content: fullText } : m));
            }
        }
        setMessages(prev => prev.map(m => m.id === modelMsgId ? { ...m, isStreaming: false } : m));
    } catch (err: any) {
        console.error("Chat error:", err);
        setMessages(prev => [...prev.filter(m => m.id !== modelMsgId), { id: Date.now().toString(), role: 'model', content: "Xin lỗi, tôi đang gặp sự cố kết nối. Vui lòng thử lại sau." }]);
    } finally {
        setIsLoading(false);
    }
  };

  return { messages, sendMessage, isLoading };
}
