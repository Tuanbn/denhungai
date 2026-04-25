import { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function SearchSection() {
  const [query, setQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [results, setResults] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsSearching(true);
    setResults('');
    setHasSearched(true);

    try {
      const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
      if (!apiKey) throw new Error("GEMINI_API_KEY is not set.");
      const ai = new GoogleGenAI({ apiKey });

      const responseStream = await ai.models.generateContentStream({
        model: "gemini-3-flash-preview",
        contents: `Tìm kiếm thông tin chính xác về Đền Hùng hoặc Phú Thọ liên quan đến: "${query}". Chỉ trả về thông tin xác thực, có cấu trúc rõ ràng. Sử dụng định dạng Markdown.`,
        config: {
          tools: [{ googleSearch: {} }],
          systemInstruction: "Bạn là một chuyên gia văn hóa, lịch sử về vùng đất Phú Thọ và Di tích lịch sử Đền Hùng. Hãy cung cấp câu trả lời chính xác, ngắn gọn, dễ hiểu và được định dạng rõ ràng bằng Markdown. TỰ ĐỘNG NHẬN DIỆN phản hồi theo chính ngôn ngữ mà người dùng sử dụng (English, Korean, Chinese, Vietnamese, etc.)."
        }
      });

      for await (const chunk of responseStream) {
        if (chunk.text) {
          setResults(prev => prev + chunk.text);
        }
      }
    } catch (error: any) {
      console.error("Search error:", error);
      setResults("Đã xảy ra lỗi khi tìm kiếm: " + error.message);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mt-6 z-10">
      <div className="bg-white/90 backdrop-blur-md rounded-[32px] shadow-[0_4px_40px_rgba(156,42,42,0.08)] border border-[#EFEFE8] overflow-hidden">
        <form onSubmit={handleSearch} className="p-4 sm:p-6 flex gap-3 border-b border-[#EFEFE8] bg-white">
          <div className="relative flex-1">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tra cứu thông tin Đền Hùng, Phú Thọ..."
              className="w-full bg-[#f5f5f0] border border-[#EFEFE8] rounded-2xl py-3 pl-12 pr-4 text-[#3A3A2C] placeholder-[#5A5A40]/50 outline-none focus:border-[#9C2A2A] transition-colors"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9C2A2A]" size={20} />
          </div>
          <button
            type="submit"
            disabled={isSearching || !query.trim()}
            className="bg-[#9C2A2A] hover:bg-[#7A1A1A] text-white rounded-2xl px-6 py-3 font-semibold transition-colors disabled:opacity-50 flex items-center justify-center min-w-[100px]"
          >
            {isSearching ? <Loader2 size={20} className="animate-spin" /> : "Tìm kiếm"}
          </button>
        </form>

        {hasSearched && (
          <div className="p-6 bg-[#fdfdfc] text-left max-h-[400px] overflow-y-auto custom-scrollbar">
             {results ? (
                <div className="prose prose-sm md:prose-base prose-stone max-w-none prose-a:text-[#9C2A2A] prose-headings:text-[#4A1A1A] prose-strong:text-[#4A1A1A]">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {results}
                  </ReactMarkdown>
                </div>
             ) : (
                <div className="flex flex-col items-center justify-center py-8 text-[#5A5A40]/60">
                   <Loader2 size={32} className="animate-spin mb-4 text-[#9C2A2A]" />
                   <p className="italic">Đang tra cứu thông tin...</p>
                </div>
             )}
          </div>
        )}
      </div>
    </div>
  );
}
