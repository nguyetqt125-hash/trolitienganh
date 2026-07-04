import React, { useEffect, useRef } from "react";
import { Sparkles, GraduationCap, User, AlertCircle } from "lucide-react";
import Markdown from "react-markdown";
import { Message } from "../types";

interface ChatMessagesProps {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

export default function ChatMessages({ messages, isLoading, error }: ChatMessagesProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to the bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, error]);

  const formatTime = (date: Date) => {
    try {
      const d = new Date(date);
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <div className="flex-grow overflow-y-auto px-4 py-6 space-y-6 scrollbar-thin">
      {messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto py-12">
          <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center text-teal-600 mb-4 animate-bounce">
            <GraduationCap size={32} />
          </div>
          <h2 className="text-xl font-bold text-gray-800 font-sans">
            Chào mừng bạn đến với Trợ Lý Học Ngoại Ngữ!
          </h2>
          <p className="text-gray-500 text-sm mt-2 leading-relaxed">
            Tôi có thể hỗ trợ bạn học tiếng Anh, tiếng Nhật, tiếng Hàn, tiếng Trung... 
            Hãy nhập câu hỏi, chụp/upload hoặc dán ảnh bài tập, trang sách hay đoạn văn bản cần giải nghĩa nhé!
          </p>
          <div className="grid grid-cols-2 gap-3 mt-8 w-full">
            <div className="p-3 bg-teal-50/50 rounded-xl border border-teal-100 text-left text-xs text-teal-900">
              <span className="font-semibold block mb-1">📸 Nhận diện ảnh (OCR)</span>
              Tự động trích xuất chữ viết trong ảnh bài tập, sách giáo khoa.
            </div>
            <div className="p-3 bg-teal-50/50 rounded-xl border border-teal-100 text-left text-xs text-teal-900">
              <span className="font-semibold block mb-1">💡 Phân tích ngữ pháp</span>
              Giải thích tường tận cấu trúc câu, từ loại và cách dùng.
            </div>
            <div className="p-3 bg-teal-50/50 rounded-xl border border-teal-100 text-left text-xs text-teal-900">
              <span className="font-semibold block mb-1">📝 Dịch nghĩa tự nhiên</span>
              Dịch sát nghĩa, diễn đạt mượt mà sang tiếng Việt.
            </div>
            <div className="p-3 bg-teal-50/50 rounded-xl border border-teal-100 text-left text-xs text-teal-900">
              <span className="font-semibold block mb-1">📚 Từ vựng sinh động</span>
              Tổng hợp từ mới kèm phiên âm, dịch nghĩa và câu ví dụ.
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {messages.map((message) => {
            const isUser = message.role === "user";

            return (
              <div
                key={message.id}
                className={`flex gap-3 max-w-4xl ${isUser ? "flex-row-reverse ml-auto" : "mr-auto"}`}
              >
                {/* Avatar Icon */}
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm ${
                    isUser ? "bg-teal-600 text-white" : "bg-teal-50 text-teal-700 border border-teal-100"
                  }`}
                >
                  {isUser ? <User size={16} /> : <GraduationCap size={18} />}
                </div>

                {/* Message Box */}
                <div className={`flex flex-col space-y-1 max-w-[85%] md:max-w-[78%]`}>
                  {/* Name or Role header */}
                  <div
                    className={`text-[11px] text-gray-400 font-medium px-1 flex items-center gap-1.5 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    <span>{isUser ? "Bạn" : "Trợ Lý Học Ngoại Ngữ AI"}</span>
                    <span>•</span>
                    <span>{formatTime(message.timestamp)}</span>
                  </div>

                  {/* Message Content Container */}
                  <div
                    className={`rounded-2xl px-4 py-3 shadow-sm border ${
                      isUser
                        ? "bg-teal-600 text-white border-teal-600 rounded-tr-none"
                        : "bg-white text-gray-800 border-gray-100 rounded-tl-none"
                    }`}
                  >
                    {/* User upload image display */}
                    {isUser && message.image && (
                      <div className="mb-2.5 rounded-lg overflow-hidden border border-teal-500/50 shadow-sm max-w-xs">
                        <img
                          src={message.image}
                          alt="Uploaded material"
                          className="w-full h-auto object-cover max-h-52 hover:scale-[1.02] transition-all duration-300 cursor-zoom-in"
                          onClick={() => {
                            // Simple full-screen image preview if clicked
                            const w = window.open();
                            if (w) {
                              w.document.write(`<img src="${message.image}" style="max-width:100%; max-height:100vh; display:block; margin:auto;"/>`);
                            }
                          }}
                        />
                      </div>
                    )}

                    {/* Message Text / Markdown */}
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
                    ) : (
                      <div className="markdown-body text-sm space-y-1">
                        <Markdown
                          components={{
                            h1: ({ node, ...props }) => (
                              <h1 className="text-lg font-bold text-teal-900 mt-4 mb-2 border-b pb-1 border-teal-100 font-sans" {...props} />
                            ),
                            h2: ({ node, ...props }) => (
                              <h2 className="text-base font-bold text-teal-900 mt-3 mb-2 font-sans" {...props} />
                            ),
                            h3: ({ node, ...props }) => (
                              <h3 className="text-sm font-bold text-teal-800 mt-3 mb-1 flex items-center gap-1.5 border-l-3 border-teal-600 pl-2 font-sans" {...props} />
                            ),
                            p: ({ node, ...props }) => (
                              <p className="text-gray-700 leading-relaxed my-1.5 font-sans" {...props} />
                            ),
                            strong: ({ node, ...props }) => (
                              <strong className="font-bold text-teal-700 bg-teal-50/60 px-1 py-0.5 rounded border border-teal-100/50" {...props} />
                            ),
                            ul: ({ node, ...props }) => (
                              <ul className="list-disc pl-5 my-2 text-gray-700 space-y-1.5 font-sans" {...props} />
                            ),
                            ol: ({ node, ...props }) => (
                              <ol className="list-decimal pl-5 my-2 text-gray-700 space-y-1.5 font-sans" {...props} />
                            ),
                            li: ({ node, ...props }) => (
                              <li className="my-0.5" {...props} />
                            ),
                            code: ({ node, ...props }) => (
                              <code className="font-mono text-xs bg-gray-50 text-teal-950 px-1.5 py-0.5 rounded border border-gray-200" {...props} />
                            ),
                            table: ({ node, ...props }) => (
                              <div className="overflow-x-auto my-3 rounded-lg border border-gray-100 shadow-sm">
                                <table className="min-w-full divide-y divide-gray-200" {...props} />
                              </div>
                            ),
                            thead: ({ node, ...props }) => <thead className="bg-teal-50/50" {...props} />,
                            tbody: ({ node, ...props }) => <tbody className="bg-white divide-y divide-gray-100" {...props} />,
                            tr: ({ node, ...props }) => <tr className="hover:bg-teal-50/10 transition-colors" {...props} />,
                            th: ({ node, ...props }) => (
                              <th className="px-3 py-2 text-left text-xs font-semibold text-teal-900 uppercase tracking-wider" {...props} />
                            ),
                            td: ({ node, ...props }) => (
                              <td className="px-3 py-2 text-sm text-gray-600 font-sans" {...props} />
                            ),
                            blockquote: ({ node, ...props }) => (
                              <blockquote className="border-l-4 border-teal-200 bg-teal-50/30 p-3 rounded-r-lg my-2 text-gray-600 italic font-sans" {...props} />
                            )
                          }}
                        >
                          {message.content}
                        </Markdown>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* AI Loading status skeleton */}
      {isLoading && (
        <div className="flex gap-3 max-w-4xl mr-auto animate-pulse">
          <div className="w-9 h-9 rounded-full bg-teal-50 flex items-center justify-center flex-shrink-0 text-teal-400 border border-teal-100">
            <Sparkles size={16} className="animate-spin text-teal-500" />
          </div>
          <div className="flex flex-col space-y-1.5 w-full max-w-[70%]">
            <div className="text-[11px] text-gray-400 font-medium px-1">
              Trợ lý đang phân tích & giải nghĩa...
            </div>
            <div className="bg-white rounded-2xl rounded-tl-none border border-gray-100 p-4 space-y-2.5 shadow-sm">
              <div className="h-4 bg-teal-50/50 rounded w-1/3"></div>
              <div className="space-y-1.5">
                <div className="h-3 bg-gray-100 rounded w-full"></div>
                <div className="h-3 bg-gray-100 rounded w-5/6"></div>
                <div className="h-3 bg-gray-100 rounded w-4/5"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error Display */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-2.5 shadow-sm max-w-xl mx-auto">
          <AlertCircle size={18} className="flex-shrink-0 mt-0.5 text-red-500" />
          <div>
            <span className="font-semibold block">Đã xảy ra lỗi</span>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Dummy scroll anchor */}
      <div ref={bottomRef} />
    </div>
  );
}
