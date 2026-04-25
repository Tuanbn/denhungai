'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, Mic, Square, MapPin, Globe, Loader2, Sparkles, Keyboard, ChevronLeft
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { useLiveAPI } from '@/hooks/use-live-api';
import { useChat } from '@/hooks/use-chat';

const DEFAULT_LOCATION = { 
  name: "Hào khí nghìn năm,\nKết nối hiện đại.", 
  desc: "Tôi là Trợ lý ảo AI, sẵn sàng đồng hành cùng bạn khám phá lịch sử và nghi lễ tại vùng đất Tổ thiêng liêng.", 
  img: "https://upload.wikimedia.org/wikipedia/commons/b/be/C%E1%BB%95ng_%C4%91%E1%BB%81n_H%C3%B9ng_%28Ph%C3%BA_Th%E1%BB%8D%29.jpg",
  isDefault: true
};

const QUICK_SUGGESTIONS = [
  "Đền Giếng ở đâu?",
  "Chỉ đường đến Bảo tàng",
  "Hướng dẫn dâng hương",
  "Giới thiệu các Vua Hùng",
];

export default function Home() {
  const [inputText, setInputText] = useState('');
  const [interactMode, setInteractMode] = useState<'none' | 'voice' | 'text'>('none');
  
  const live = useLiveAPI();
  const chat = useChat();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat.messages, live.latestTranscript]);

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    chat.sendMessage(inputText);
    setInputText('');
  };

  const handleSuggestClick = (q: string) => {
    if (interactMode === 'none') {
      setInteractMode('text');
    }
    chat.sendMessage(q);
  };

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] w-full bg-[#FDFBF7] font-sans antialiased overflow-hidden">
      
      {/* ---------------------------------------------------- */}
      {/* PHẦN 1: KHUNG HIỂN THỊ HÌNH ẢNH TĨNH (LEFT/TOP PANEL) */}
      {/* ---------------------------------------------------- */}
      <div className="relative w-full md:w-1/2 h-[40vh] md:h-full bg-black shrink-0 overflow-hidden shadow-2xl z-10">
        
        <img
          src={DEFAULT_LOCATION.img}
          alt="Hình nền Đền Hùng"
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Lớp phủ tối màu để làm nổi bật văn bản */}
        <div className="absolute inset-0 bg-black/30"></div>

        {/* Cảm hứng họa tiết trống đồng (Pattern Overlay) */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_10%,_rgba(0,0,0,0.8)_100%)]"></div>
        <div className="absolute inset-0 opacity-[0.12] bg-[url('https://upload.wikimedia.org/wikipedia/commons/4/4b/Ngoc_lu_drum.jpg')] bg-cover bg-center mix-blend-overlay"></div>

        {/* Gradient mờ chân ảnh cao hơn để support text */}
        <div className="absolute bottom-0 w-full h-[65%] bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col justify-end p-6 md:p-12">
           <div className="relative z-10 w-full max-w-xl">
              {/* Trang trí Divider / Eyebrow */}
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-[2px] bg-[#C5A059] shadow-[0_0_8px_rgba(197,160,89,0.5)]"></div>
                <div className="flex items-center gap-2 text-[#E8D09E] drop-shadow-md">
                  <Sparkles size={18} className="animate-pulse" />
                  <span className="font-semibold uppercase tracking-[0.2em] text-xs md:text-sm text-shadow-sm">Di tích Quốc gia Đặc biệt</span>
                </div>
              </div>

              {/* Tiêu đề chính trang trọng */}
              <h2 className="font-serif text-4xl md:text-5xl lg:text-6xl text-white font-extrabold leading-tight mb-4 drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)] whitespace-pre-line tracking-tight">
                {DEFAULT_LOCATION.name}
              </h2>

              {/* Căn lề rõ ràng & phông chữ thanh thoát cho line chữ */}
              <p className="text-white/95 font-light text-base md:text-xl leading-relaxed max-w-lg mb-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] border-l-2 border-white/20 pl-4">
                {DEFAULT_LOCATION.desc}
              </p>

              {/* Tiện ích */}
              <div className="grid grid-cols-4 gap-2 sm:gap-4 w-full">
                <button onClick={() => handleSuggestClick("Xem bản đồ Khu Di tích Đền Hùng")} className="group flex flex-col items-center justify-center gap-2 p-3 sm:p-4 bg-white/5 hover:bg-white/15 backdrop-blur-xl rounded-2xl border border-white/20 transition-all text-white text-xs sm:text-sm shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(138,28,28,0.4)]">
                  <span className="text-2xl drop-shadow-sm transform group-hover:scale-110 transition-transform">🗺️</span>
                  <span className="font-medium tracking-wide">Bản đồ</span>
                </button>
                <button onClick={() => handleSuggestClick("Lịch lễ hội Đền Hùng diễn ra khi nào?")} className="group flex flex-col items-center justify-center gap-2 p-3 sm:p-4 bg-white/5 hover:bg-white/15 backdrop-blur-xl rounded-2xl border border-white/20 transition-all text-white text-xs sm:text-sm shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(138,28,28,0.4)]">
                  <span className="text-2xl drop-shadow-sm transform group-hover:scale-110 transition-transform">🏮</span>
                  <span className="font-medium tracking-wide">Lễ hội</span>
                </button>
                <button onClick={() => handleSuggestClick("Kể cho tôi nghe sự tích về vùng đất Đền Hùng")} className="group flex flex-col items-center justify-center gap-2 p-3 sm:p-4 bg-white/5 hover:bg-white/15 backdrop-blur-xl rounded-2xl border border-white/20 transition-all text-white text-xs sm:text-sm shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(138,28,28,0.4)]">
                  <span className="text-2xl drop-shadow-sm transform group-hover:scale-110 transition-transform">📜</span>
                  <span className="font-medium tracking-wide">Sự tích</span>
                </button>
                <button onClick={() => handleSuggestClick("Gợi ý các món ẩm thực đặc sản Phú Thọ")} className="group flex flex-col items-center justify-center gap-2 p-3 sm:p-4 bg-white/5 hover:bg-white/15 backdrop-blur-xl rounded-2xl border border-white/20 transition-all text-white text-xs sm:text-sm shadow-[0_8px_32px_rgba(0,0,0,0.3)] hover:-translate-y-1 hover:shadow-[0_8px_32px_rgba(138,28,28,0.4)]">
                  <span className="text-2xl drop-shadow-sm transform group-hover:scale-110 transition-transform">🥣</span>
                  <span className="font-medium tracking-wide">Ẩm thực</span>
                </button>
              </div>
           </div>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* PHẦN 2: KHUNG TƯƠNG TÁC TRỢ LÝ AI (RIGHT/BOTTOM PANEL) */}
      {/* ---------------------------------------------------- */}
      <div className="relative w-full md:w-1/2 h-[60vh] md:h-full flex flex-col bg-[#FDFBF7] shadow-[-10px_0_30px_rgba(0,0,0,0.03)] z-20">
         
         {/* Họa tiết chìm (Subtle heritage pattern) */}
         <div className="absolute inset-0 pointer-events-none opacity-[0.02] bg-[radial-gradient(circle_at_center,_#8A1C1C_1px,_transparent_1px)] bg-[size:24px_24px]"></div>

         {/* Header */}
         <header className="flex items-center justify-between p-4 border-b border-[#C5A059]/30 bg-white/50 backdrop-blur-md shrink-0 relative z-20">
            <div className="flex items-center gap-2">
               {interactMode !== 'none' && (
                 <button onClick={() => { setInteractMode('none'); live.disconnect(); }} className="p-2 -ml-2 text-[#8A1C1C] hover:bg-[#8A1C1C]/10 rounded-full transition-colors">
                   <ChevronLeft size={24} />
                 </button>
               )}
               <div className="w-10 h-10 rounded-full bg-[#8A1C1C] flex items-center justify-center border border-[#C5A059] shadow-sm shrink-0">
                  <Sparkles size={20} className="text-[#C5A059]" />
               </div>
               <div>
                  <h1 className="font-serif font-bold text-[#8A1C1C] text-lg leading-tight">Trợ lý ảo Đền Hùng</h1>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#2E4A35] font-medium uppercase tracking-wider mt-0.5">
                     <span className={`w-1.5 h-1.5 rounded-full ${live.isConnected ? 'bg-green-500 animate-pulse' : interactMode === 'none' ? 'bg-[#C5A059]' : 'bg-gray-400'}`}></span>
                     {live.isConnected ? "Đang lắng nghe" : interactMode === 'none' ? "Chọn chế độ" : interactMode === 'text' ? "Chế độ Nhắn tin" : "Chế độ Giọng nói"}
                  </div>
               </div>
            </div>
         </header>

         {interactMode === 'none' ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-10 animate-in fade-in duration-500 z-10 relative">
               <div className="w-20 h-20 rounded-full bg-[#8A1C1C]/5 flex items-center justify-center mb-6 border border-[#8A1C1C]/10 shadow-sm">
                 <Sparkles size={36} className="text-[#8A1C1C]" />
               </div>
               <h2 className="font-serif text-3xl font-bold text-[#8A1C1C] mb-3 text-center drop-shadow-sm">Xin chào!</h2>
               <p className="text-[#5A5A40] text-center mb-10 max-w-sm font-medium">Tôi là Trợ lý ảo AI Đền Hùng. Mời bạn chọn hình thức giao tiếp để khám phá.</p>
               
               <div className="flex flex-col w-full max-w-sm gap-4">
                 <button 
                   onClick={() => { setInteractMode('voice'); live.connect(); }}
                   className="flex items-center p-5 rounded-[24px] bg-gradient-to-br from-[#8A1C1C] to-[#5a1212] text-white shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all group border border-[#C5A059]/30"
                 >
                   <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mr-4 group-hover:scale-110 transition-transform">
                     <Mic size={28} />
                   </div>
                   <div className="text-left">
                     <h3 className="font-bold text-lg tracking-wide">Giọng nói</h3>
                     <p className="text-white/80 text-sm mt-0.5">Trò chuyện rảnh tay, tiện lợi</p>
                   </div>
                 </button>

                 <button 
                   onClick={() => setInteractMode('text')}
                   className="flex items-center p-5 rounded-[24px] bg-white border-2 border-[#C5A059]/40 text-[#2C2C24] shadow-sm hover:border-[#8A1C1C] hover:shadow-md hover:-translate-y-1 transition-all group"
                 >
                   <div className="w-14 h-14 bg-[#FDFBF7] rounded-full flex items-center justify-center mr-4 border border-[#C5A059]/20 group-hover:scale-110 transition-transform">
                     <Keyboard size={28} className="text-[#8A1C1C]" />
                   </div>
                   <div className="text-left">
                     <h3 className="font-bold text-lg text-[#8A1C1C] tracking-wide">Nhắn tin</h3>
                     <p className="text-[#5A5A40] text-sm mt-0.5">Nhập câu hỏi hoặc chọn gợi ý</p>
                   </div>
                 </button>
               </div>
            </div>
         ) : (
            <>
               {/* Chat History */}
               <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar flex flex-col gap-6 relative z-10">
                  {/* Chat Bubbles */}
                  {chat.messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} w-full`}>
                      <div 
                        className={`max-w-[85%] p-4 rounded-2xl shadow-sm ${
                          msg.role === 'user' 
                            ? 'bg-[#2E4A35] text-white rounded-br-sm' 
                            : 'bg-white border border-[#C5A059]/20 text-[#2C2C24] rounded-bl-sm'
                        }`}
                      >
                        {msg.role === 'model' && <div className="text-[10px] font-bold text-[#8A1C1C] mb-1.5 uppercase tracking-wider">Trợ lý AI</div>}
                        {msg.role === 'user' ? (
                           <p className="whitespace-pre-wrap font-medium text-sm md:text-base">{msg.content}</p>
                        ) : (
                           <div className="prose prose-sm prose-stone align-middle text-sm md:text-base leading-relaxed break-words">
                             <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                           </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Voice Mode Live Bubble */}
                  {live.isConnected && (
                    <div className="flex justify-start w-full">
                      <div className="max-w-[85%] bg-white border-2 border-[#8A1C1C] text-[#2C2C24] rounded-2xl rounded-bl-sm p-4 shadow-lg overflow-hidden relative">
                         <div className="absolute inset-0 bg-[#8A1C1C]/5 mix-blend-overlay"></div>
                         <div className="text-[10px] font-bold text-[#8A1C1C] mb-1.5 uppercase tracking-wider flex items-center gap-2">
                            <Mic size={12} className="animate-pulse" /> Đang lắng nghe...
                         </div>
                         <p className="font-serif text-lg leading-relaxed italic relative z-10 text-[#4A1A1A]">
                           {live.latestTranscript || "..."}
                         </p>
                         <div className="mt-3 flex items-center gap-1 opacity-60">
                           <div className="w-1 h-3 bg-[#8A1C1C] rounded-full animate-bounce" style={{animationDelay: '0ms'}}></div>
                           <div className="w-1 h-5 bg-[#8A1C1C] rounded-full animate-bounce" style={{animationDelay: '150ms'}}></div>
                           <div className="w-1 h-4 bg-[#8A1C1C] rounded-full animate-bounce" style={{animationDelay: '300ms'}}></div>
                         </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
               </div>

               {/* Input Area (Bottom) layout varies based on interactMode */}
               <div className="shrink-0 bg-white border-t border-[#C5A059]/30 p-4 pb-safe flex flex-col gap-3 relative z-10">
                  
                  {/* Quick Suggestions - Show mainly in Text Mode */}
                  {interactMode === 'text' && (
                     <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2 pt-1 -mt-6 z-10">
                        {QUICK_SUGGESTIONS.map((q, i) => (
                          <button 
                            key={i} onClick={() => handleSuggestClick(q)} 
                            className="whitespace-nowrap px-4 py-2 bg-white text-[#8A1C1C] font-semibold text-xs rounded-full border border-[#C5A059]/40 shadow-sm hover:bg-[#8A1C1C] hover:text-white transition-colors"
                          >
                            {q}
                          </button>
                        ))}
                     </div>
                  )}

                  <div className="flex items-center justify-center gap-3">
                     {interactMode === 'voice' ? (
                        <div className="flex flex-col items-center justify-center w-full py-2">
                           <div className="relative isolate shrink-0 mb-4">
                             {live.isConnected && (
                               <motion.div 
                                 animate={{ scale: [1, 1.4, 1], opacity: [0.3, 0, 0.3] }}
                                 transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                                 className="absolute inset-0 bg-[#8A1C1C] rounded-full -z-10"
                               />
                             )}
                             {live.isConnected && (
                               <motion.div 
                                 animate={{ scale: 1 + live.volume * 2, opacity: 0.2 + live.volume }}
                                 className="absolute inset-0 bg-[#8A1C1C] rounded-full filter blur-[10px] -z-10"
                               />
                             )}
                             <button
                               onClick={live.isConnected || live.isConnecting ? live.disconnect : live.connect}
                               className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-xl active:scale-95 ${
                                 live.isConnected 
                                   ? 'bg-[#8A1C1C] text-white border border-[#C5A059]/50' 
                                   : live.isConnecting 
                                   ? 'bg-[#C5A059] text-white animate-pulse'
                                   : 'bg-gradient-to-br from-[#8A1C1C] to-[#5a1212] text-white hover:shadow-2xl hover:-translate-y-1'
                               }`}
                             >
                               {live.isConnected ? <Square fill="currentColor" size={32} /> : <Mic fill="currentColor" size={36} />}
                             </button>
                           </div>
                           <p 
                              className="text-sm font-medium text-[#8A1C1C] cursor-pointer hover:underline bg-[#8A1C1C]/5 px-4 py-2 rounded-full transition-colors" 
                              onClick={() => {live.disconnect(); setInteractMode('text');}}
                           >
                              Chuyển sang nhắn tin
                           </p>
                        </div>
                     ) : (
                        <form onSubmit={handleSendText} className="flex relative w-full gap-2 items-center">
                          <button 
                            type="button" 
                            onClick={() => { setInteractMode('voice'); live.connect(); }} 
                            className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center bg-[#FDFBF7] border border-[#C5A059]/40 text-[#8A1C1C] hover:bg-[#8A1C1C]/10 transition-colors shadow-sm hover:-translate-y-0.5"
                          >
                            <Mic size={22} />
                          </button>
                          <div className="relative flex-1">
                             <input
                               type="text"
                               value={inputText}
                               onChange={e => setInputText(e.target.value)}
                               disabled={chat.isLoading}
                               placeholder="Hỏi trợ lý nội dung bất kỳ..."
                               className="w-full bg-[#FDFBF7] border border-[#C5A059]/40 rounded-full py-3 md:py-3.5 pl-5 pr-12 text-[#2C2C24] outline-none focus:border-[#8A1C1C] focus:ring-2 focus:ring-[#8A1C1C]/10 transition-all font-medium placeholder:text-[#5A5A40]/50 shadow-inner"
                             />
                             <button 
                               type="submit" 
                               disabled={!inputText.trim() || chat.isLoading}
                               className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 bg-[#2E4A35] hover:bg-[#1f3324] text-white rounded-full disabled:opacity-50 transition-colors"
                             >
                               {chat.isLoading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} className="translate-x-[1px]" />}
                             </button>
                          </div>
                        </form>
                     )}
                  </div>
               </div>
            </>
         )}
      </div>
    </div>
  );
}
