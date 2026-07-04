import { useState, useEffect } from "react";
import { GraduationCap, Trash2, HelpCircle, Sparkles, BookOpen, MessageSquare } from "lucide-react";
import ChatMessages from "./components/ChatMessages";
import ChatInput from "./components/ChatInput";
import { Message } from "./types";
import { askLanguageTutorClientSide } from "./services/gemini";

export default function App() {
  // Load initial messages from localStorage with state lazy-initializer
  const [messages, setMessages] = useState<Message[]>(() => {
    const saved = localStorage.getItem("lang_chatbot_messages");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp),
        }));
      } catch {
        return [];
      }
    }
    return [];
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  // States for Class level and target Exam
  const [level, setLevel] = useState<string>(() => {
    return localStorage.getItem("lang_chatbot_level") || "all";
  });
  const [exam, setExam] = useState<string>(() => {
    return localStorage.getItem("lang_chatbot_exam") || "none";
  });

  // Sync messages state to localStorage
  useEffect(() => {
    localStorage.setItem("lang_chatbot_messages", JSON.stringify(messages));
  }, [messages]);

  const handleSendMessage = async (text: string, image?: string) => {
    // 1. Create a safe UUID using web-standard crypto
    const userMsgId = typeof crypto?.randomUUID === "function" 
      ? crypto.randomUUID() 
      : Math.random().toString(36).substring(2, 15);

    const newUserMessage: Message = {
      id: userMsgId,
      role: "user",
      content: text,
      image: image,
      timestamp: new Date(),
    };

    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setIsLoading(true);
    setError(null);

    let replyText = "";
    let isFetchedSuccessfully = false;

    try {
      // Thử gọi API endpoint cục bộ (/api/chat)
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
            image: m.image,
          })),
          level,
          exam,
        }),
      });

      const contentType = response.headers.get("content-type");
      if (response.ok && contentType && contentType.includes("application/json")) {
        const data = await response.json();
        replyText = data.text;
        isFetchedSuccessfully = true;
      } else {
        // Nếu API trả về lỗi hoặc không phải JSON (VD: 404 HTML trên Vercel SPA)
        console.warn("API cục bộ không khả dụng hoặc trả về lỗi. Tiến hành fallback gọi trực tiếp Client-side...");
      }
    } catch (fetchErr) {
      console.warn("Không kết nối được tới server-side endpoint. Tiến hành fallback gọi trực tiếp Client-side...", fetchErr);
    }

    // Nếu không kết nối được qua API Proxy cục bộ, tự động gọi qua client-side SDK
    if (!isFetchedSuccessfully) {
      try {
        const clientSideResponse = await askLanguageTutorClientSide(
          updatedMessages.map((m) => ({
            role: m.role,
            content: m.content,
            image: m.image,
          })),
          level,
          exam
        );
        replyText = clientSideResponse;
      } catch (clientSideErr: any) {
        console.error("Lỗi khi chạy ở chế độ Client-side:", clientSideErr);
        setError(
          clientSideErr.message || "Cả API cục bộ lẫn cuộc gọi Client-side trực tiếp đều thất bại. Hãy chắc chắn bạn đã cấu hình VITE_GEMINI_API_KEY."
        );
        setIsLoading(false);
        return;
      }
    }

    try {
      const aiMsgId = typeof crypto?.randomUUID === "function" 
        ? crypto.randomUUID() 
        : Math.random().toString(36).substring(2, 15);

      const newAiMessage: Message = {
        id: aiMsgId,
        role: "model",
        content: replyText,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, newAiMessage]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Không thể lưu hoặc cập nhật hội thoại mới.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm("Bạn có chắc chắn muốn xóa toàn bộ lịch sử trò chuyện không?")) {
      setMessages([]);
      setError(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3fbfb] flex flex-col font-sans antialiased text-gray-800">
      {/* Header section with responsive layout and action buttons */}
      <header className="bg-white border-b border-teal-100 shadow-sm sticky top-0 z-50 transition-all">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-teal-600/20">
              <GraduationCap size={22} className="stroke-[2]" />
            </div>
            <div>
              <h1 className="text-base md:text-lg font-bold text-teal-950 font-sans tracking-tight flex items-center gap-1.5">
                Trợ Lý Học Ngoại Ngữ AI <Sparkles size={14} className="text-teal-500 fill-teal-500 animate-pulse" />
              </h1>
              <p className="text-[10px] md:text-xs text-gray-500 font-sans">Dịch thuật, phân tích ngữ pháp, học từ vựng mới & OCR qua ảnh</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 md:gap-2">
            <button
              id="btn-help-toggle"
              onClick={() => setShowHelp(!showHelp)}
              className={`p-2 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-semibold ${
                showHelp ? "bg-teal-100 text-teal-800" : "bg-teal-50 hover:bg-teal-100 text-teal-700"
              }`}
              title="Hướng dẫn sử dụng"
            >
              <HelpCircle size={16} />
              <span className="hidden sm:inline">Hướng dẫn</span>
            </button>

            {messages.length > 0 && (
              <button
                id="btn-clear-history"
                onClick={handleClearHistory}
                className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                title="Xóa cuộc hội thoại"
              >
                <Trash2 size={16} />
                <span className="hidden sm:inline">Xóa lịch sử</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main chat layout */}
      <main className="flex-grow max-w-5xl w-full mx-auto px-4 py-4 flex flex-col justify-between overflow-hidden relative">
        {/* Help Panel banner */}
        {showHelp && (
          <div id="help-panel-banner" className="bg-white border-2 border-teal-100 rounded-2xl p-4 md:p-5 mb-4 shadow-sm relative transition-all duration-300">
            <button
              id="btn-close-help"
              onClick={() => setShowHelp(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 font-bold text-sm cursor-pointer w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100"
            >
              ✕
            </button>
            <h3 className="text-teal-900 font-bold text-sm md:text-base flex items-center gap-2 mb-3">
              <BookOpen size={18} className="text-teal-600" /> Hướng dẫn sử dụng hiệu quả:
            </h3>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-gray-600 leading-relaxed list-none pl-0">
              <li className="flex items-start gap-2 p-2 bg-teal-50/30 rounded-lg">
                <span className="text-teal-600 font-bold text-sm">1.</span>
                <div>
                  <strong className="text-teal-900 block mb-0.5">Đặt câu hỏi thông thường:</strong>
                  Nhập câu văn cần phân tích, từ vựng cần giải thích, hay bất kỳ chủ đề ngữ pháp nào.
                </div>
              </li>
              <li className="flex items-start gap-2 p-2 bg-teal-50/30 rounded-lg">
                <span className="text-teal-600 font-bold text-sm">2.</span>
                <div>
                  <strong className="text-teal-900 block mb-0.5">Gửi ảnh hoặc dán ảnh:</strong>
                  Nhấp vào biểu tượng kẹp giấy 📎 để tải ảnh bài tập lên, hoặc dán ảnh trực tiếp từ clipboard (Ctrl+V) vào ô nhập chữ.
                </div>
              </li>
              <li className="flex items-start gap-2 p-2 bg-teal-50/30 rounded-lg">
                <span className="text-teal-600 font-bold text-sm">3.</span>
                <div>
                  <strong className="text-teal-900 block mb-0.5">Đọc phân tích thông minh:</strong>
                  AI sẽ nhận diện chữ bằng OCR, dịch tự nhiên, phân tích chi tiết ngữ pháp cốt lõi và tổng hợp từ vựng hữu ích.
                </div>
              </li>
              <li className="flex items-start gap-2 p-2 bg-teal-50/30 rounded-lg">
                <span className="text-teal-600 font-bold text-sm">4.</span>
                <div>
                  <strong className="text-teal-900 block mb-0.5">Xóa lịch sử khi cần:</strong>
                  Dùng nút "Xóa lịch sử" ở góc trên bên phải để bắt đầu lại cuộc trò chuyện từ vựng hoàn toàn mới.
                </div>
              </li>
            </ul>
          </div>
        )}

        {/* Learning Path Settings Panel */}
        <div id="learning-path-panel" className="bg-white border border-teal-100 rounded-2xl p-4 mb-4 shadow-sm flex flex-col md:flex-row gap-4 items-start md:items-center justify-between transition-all">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-50 rounded-xl text-teal-700">
              <Sparkles size={18} className="fill-teal-500/10 animate-pulse" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-teal-950 uppercase tracking-wider font-sans">Cấu hình lộ trình học tập</h4>
              <p className="text-[11px] text-gray-500 font-sans">Tối ưu hóa độ khó, từ vựng và bài tập theo mục tiêu của bạn</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 w-full md:w-auto">
            <div className="flex flex-col gap-1 flex-1 min-w-[140px] md:flex-initial">
              <label className="text-[9px] font-bold text-gray-400 uppercase tracking-wider">Khối lớp / Cấp độ</label>
              <select
                id="select-level"
                value={level}
                onChange={(e) => {
                  setLevel(e.target.value);
                  localStorage.setItem("lang_chatbot_level", e.target.value);
                }}
                className="bg-teal-50/40 border border-teal-100/80 text-teal-950 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-100 font-medium cursor-pointer transition-colors"
              >
                <option value="all">🌐 Tự động / Mọi cấp độ</option>
                <option value="primary">🎒 Tiểu học (Lớp 1-5)</option>
                <option value="secondary">🏫 THCS (Lớp 6-9)</option>
                <option value="highschool">🎓 THPT (Lớp 10-12)</option>
                <option value="adult">💼 Sinh viên & Người đi làm</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 flex-1 min-w-[140px] md:flex-initial">
              <label className="text-[9px] font-bold text-gray-400 tracking-wider uppercase">Kỳ thi mục tiêu</label>
              <select
                id="select-exam"
                value={exam}
                onChange={(e) => {
                  setExam(e.target.value);
                  localStorage.setItem("lang_chatbot_exam", e.target.value);
                }}
                className="bg-teal-50/40 border border-teal-100/80 text-teal-950 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-100 font-medium cursor-pointer transition-colors"
              >
                <option value="none">💬 Tổng quát / Giao tiếp</option>
                <option value="ielts">🇬🇧 Luyện thi IELTS</option>
                <option value="toeic">🇺🇸 Luyện thi TOEIC</option>
                <option value="thptqg">🇻🇳 Thi THPT Quốc Gia</option>
                <option value="jlpt">🇯🇵 Luyện thi JLPT (Nhật)</option>
                <option value="topik">🇰🇷 Luyện thi TOPIK (Hàn)</option>
                <option value="hsk">🇨🇳 Luyện thi HSK (Trung)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Conversation Box */}
        <div id="conversation-container" className="flex-grow flex flex-col bg-white rounded-2xl border border-teal-100 shadow-sm overflow-hidden min-h-[400px]">
          {/* Active stats bar */}
          <div className="bg-teal-50/30 border-b border-teal-50 px-4 py-2.5 flex items-center justify-between text-xs text-teal-800">
            <div className="flex items-center gap-2">
              <MessageSquare size={14} className="text-teal-600" />
              <span>Hội thoại học tập</span>
            </div>
            <div className="text-gray-500 font-mono text-[10px]">
              {messages.length} tin nhắn
            </div>
          </div>

          <ChatMessages messages={messages} isLoading={isLoading} error={error} />
          
          <div className="p-4 border-t border-teal-50 bg-slate-50/40">
            <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} level={level} exam={exam} />
          </div>
        </div>
      </main>

      {/* Clean footer */}
      <footer className="py-4 text-center text-xs text-gray-400 font-sans border-t border-teal-50 bg-white">
        <p>© 2026 Trợ Lý Học Ngoại Ngữ AI. Thiết kế và phát triển dựa trên nền tảng Gemini 3.5 Flash.</p>
      </footer>
    </div>
  );
}
