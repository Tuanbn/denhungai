import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { createPcmRecorderWorklet, encodePCM16ToBase64, decodeBase64ToFloat32 } from '@/lib/audio-utils';

export function useLiveAPI() {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  const [latestTranscript, setLatestTranscript] = useState<string>('');

  const sessionRef = useRef<any>(null);
  const isSessionOpenRef = useRef(false);
  const connectSeqRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const recorderStartedRef = useRef(false);
  const nextPlayTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  const disconnect = useCallback(() => {
    connectSeqRef.current += 1;
    setIsConnected(false);
    setIsConnecting(false);
    setVolume(0);
    isSessionOpenRef.current = false;

    if (workletNodeRef.current) {
      try { workletNodeRef.current.port.onmessage = null; } catch(e) {}
      try { workletNodeRef.current.disconnect(); } catch(e) {}
      workletNodeRef.current = null;
    }

    if (sessionRef.current) {
        try { sessionRef.current.close(); } catch(e) {}
        sessionRef.current = null;
    }

    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.disconnect(); } catch(e) {}
      sourceNodeRef.current = null;
    }
    recorderStartedRef.current = false;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }

    if (audioContextRef.current) {
      if (audioContextRef.current.state !== 'closed') {
        try { audioContextRef.current.close() } catch(e) {}
      }
      audioContextRef.current = null;
    }
    
    nextPlayTimeRef.current = 0;
    activeSourcesRef.current = [];
  }, []);

  const connect = useCallback(async () => {
    const connectSeq = ++connectSeqRef.current;
    try {
      setIsConnecting(true);
      setError(null);
      setLatestTranscript('');
      isSessionOpenRef.current = false;

      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not set.");
      }

      const ai = new GoogleGenAI({ apiKey });

      const AudioContextCtor = window.AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextCtor({ sampleRate: 16000 });
      audioContextRef.current = audioContext;

      const nav = navigator as any;
      const legacyGetUserMedia = nav.getUserMedia || nav.webkitGetUserMedia || nav.mozGetUserMedia;
      const getUserMedia = navigator.mediaDevices?.getUserMedia
        ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
        : legacyGetUserMedia
          ? (constraints: MediaStreamConstraints) =>
              new Promise<MediaStream>((resolve, reject) => legacyGetUserMedia.call(nav, constraints, resolve, reject))
          : null;

      if (!getUserMedia) {
        throw new Error('Trình duyệt không hỗ trợ microphone (getUserMedia). Vui lòng dùng Chrome/Safari mới nhất.');
      }

      if (!window.isSecureContext && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        throw new Error('Microphone bị chặn trên HTTP. Vui lòng truy cập bằng HTTPS để dùng chế độ giọng nói.');
      }

      const stream = await getUserMedia({ audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      } });
      mediaStreamRef.current = stream;

      const sourceNode = audioContext.createMediaStreamSource(stream);
      sourceNodeRef.current = sourceNode;

      const workletUrl = createPcmRecorderWorklet();
      await audioContext.audioWorklet.addModule(workletUrl);

      const workletNode = new AudioWorkletNode(audioContext, 'pcm-recorder-processor');
      workletNodeRef.current = workletNode;

      const sessionPromise = ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: {
            parts: [{
              text: "Bạn là hướng dẫn viên ảo tại Di Tích Lịch Sử Đền Hùng. Nhiệm vụ của bạn là tư vấn, giải đáp thắc mắc cho du khách về Đền Hùng, các vua Hùng, tín ngưỡng thờ cúng Hùng Vương một cách chính xác. Không bao giờ bịa đặt thông tin. TỰ ĐỘNG PHÁT HIỆN NGÔN NGỮ CỦA NGƯỜI DÙNG. Lắng nghe và phản hồi bằng ĐÚNG ngôn ngữ mà người dùng đang sử dụng. CHÚ Ý VỀ GIỌNG ĐIỆU: Hãy đóng vai một người phụ nữ với giọng nói nhẹ nhàng, chuẩn giọng miền Bắc Việt Nam (nếu giao tiếp bằng tiếng Việt). Trả lời thân thiện, súc tích, tóm tắt nhưng đầy đủ ý."
            }]
          },
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Aoede' }
            }
          },
          tools: [{ googleSearch: {} }]
        },
        callbacks: {
          onopen: () => {
            if (connectSeq !== connectSeqRef.current) return;
            isSessionOpenRef.current = true;
            setIsConnected(true);
            setIsConnecting(false);

            workletNode.port.onmessage = (event) => {
              if (!isSessionOpenRef.current || connectSeq !== connectSeqRef.current) return;
              const session = sessionRef.current;
              if (!session) return;

              const pcm16 = new Int16Array(event.data);
              const base64Data = encodePCM16ToBase64(pcm16);

              let sum = 0;
              for (let i = 0; i < pcm16.length; i += 10) { sum += Math.abs(pcm16[i]); }
              setVolume(sum / (pcm16.length / 10) / 32768);

              try {
                const wsReadyState = (session as any)?.conn?.ws?.readyState;
                if (wsReadyState !== 1) {
                  // 1 === WebSocket.OPEN
                  isSessionOpenRef.current = false;
                  try { workletNode.port.onmessage = null; } catch (e) {}
                  return;
                }

                session.sendRealtimeInput({
                  audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
                });
              } catch (e) {
                isSessionOpenRef.current = false;
                try { workletNode.port.onmessage = null; } catch (err) {}
                console.warn('Skip audio chunk: live session is closing/closed.', e);
              }
            };

            if (!recorderStartedRef.current) {
              sourceNode.connect(workletNode);
              workletNode.connect(audioContext.destination);
              recorderStartedRef.current = true;
            }
          },
          onmessage: async (message: LiveServerMessage) => {
             if (message.serverContent?.interrupted) {
                activeSourcesRef.current.forEach(source => {
                  try { source.stop(); } catch(e) {}
                });
                activeSourcesRef.current = [];
                nextPlayTimeRef.current = audioContextRef.current ? audioContextRef.current.currentTime : 0;
             }

             if (message.serverContent?.modelTurn) {
                const parts = message.serverContent.modelTurn.parts || [];
                for (const part of parts) {
                  if (part.inlineData && part.inlineData.data) {
                    const activeContext = audioContextRef.current;
                    if (!activeContext) continue;
                    
                    const float32Data = decodeBase64ToFloat32(part.inlineData.data);
                    const buffer = activeContext.createBuffer(1, float32Data.length, 24000);
                    buffer.getChannelData(0).set(float32Data);

                    const source = activeContext.createBufferSource();
                    source.buffer = buffer;
                    source.connect(activeContext.destination);

                    const currentTime = activeContext.currentTime;
                    let playTime = nextPlayTimeRef.current;
                    if (playTime < currentTime) {
                      playTime = currentTime;
                    }

                    source.start(playTime);
                    nextPlayTimeRef.current = playTime + buffer.duration;
                    
                    source.onended = () => {
                      activeSourcesRef.current = activeSourcesRef.current.filter(s => s !== source);
                    };
                    activeSourcesRef.current.push(source);
                  }
                  if (part.text) {
                    setLatestTranscript(prev => prev + part.text);
                  }
                }
             }

             // Handle explicit transcription format if provided
             const serverContent = message.serverContent as any;
             if (serverContent?.interrupted) {
               setLatestTranscript(''); // Clear for new turn
             }
             if (serverContent?.turnComplete) {
               // A turn was completed
             }
          },
          onerror: (err) => {
            if (connectSeq !== connectSeqRef.current) return;
            isSessionOpenRef.current = false;
            console.error("Live API Error:", err);
            setError("Gặp lỗi kết nối. Vui lòng thử lại.");
            disconnect();
          },
          onclose: () => {
            if (connectSeq !== connectSeqRef.current) return;
            isSessionOpenRef.current = false;
            disconnect();
          }
        }
      });
      const connectedSession = await sessionPromise;
      if (connectSeq !== connectSeqRef.current) {
        try { connectedSession.close(); } catch (e) {}
        return;
      }
      sessionRef.current = connectedSession;

      // Small stabilization delay to avoid immediate send on borderline open/close race
      await new Promise((r) => setTimeout(r, 120));
      if (connectSeq !== connectSeqRef.current) {
        try { connectedSession.close(); } catch (e) {}
        return;
      }
      
    } catch (err: any) {
      console.error("Connection failed:", err);
      setError(err.message || "Lỗi kết nối microphone hoặc API.");
      setIsConnecting(false);
      disconnect();
    }
  }, [disconnect]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    isConnected,
    isConnecting,
    error,
    volume,
    latestTranscript,
    connect,
    disconnect
  };
}
