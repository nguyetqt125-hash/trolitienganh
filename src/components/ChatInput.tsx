import React, { useState, useRef, useEffect } from "react";
import { Send, Image as ImageIcon, Trash2, Paperclip, Sparkles } from "lucide-react";

interface ChatInputProps {
  onSendMessage: (text: string, image?: string) => void;
  isLoading: boolean;
  level: string;
  exam: string;
}

export default function ChatInput({ onSendMessage, isLoading, level, exam }: ChatInputProps) {
  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Dynamic Suggestions based on chosen exam and level
  const getDynamicSuggestions = () => {
    // 1. Prioritize Exam settings first
    if (exam === "ielts") {
      return [
        {
          id: "ielts-1",
          label: "✍️ Nâng cấp viết IELTS",
          text: "Phân tích câu viết IELTS Writing Task 2: 'Although technology brings convenience, it also isolates people.' Làm thế nào nâng cấp cấu trúc và từ vựng đạt Band 7.5+?",
        },
        {
          id: "ielts-2",
          label: "📚 Paraphrase IELTS",
          text: "Phân tích từ đồng nghĩa (synonyms) & cấu trúc paraphrase học thuật trong IELTS cho các từ: 'important' và 'significant' kèm câu mẫu.",
        },
        {
          id: "ielts-3",
          label: "💡 Ngữ pháp đảo ngữ IELTS",
          text: "Giải thích cấu trúc ngữ pháp nâng cao IELTS: Đảo ngữ (Inversion) với 'Not only ... but also' và cách ứng dụng vào bài viết.",
        }
      ];
    }

    if (exam === "toeic") {
      return [
        {
          id: "toeic-1",
          label: "📝 Giải đề TOEIC Part 5",
          text: "Giải thích chi tiết câu trắc nghiệm TOEIC Part 5: 'The marketing director decided to _______ the launch of the new campaign until next quarter. (A. postpone, B. postponed, C. postponing, D. postponement)'",
        },
        {
          id: "toeic-2",
          label: "💼 Từ vựng TOEIC Công sở",
          text: "Tổng hợp 5 từ vựng thương mại (Business English) hay gặp nhất trong đề thi TOEIC kèm nghĩa tiếng Việt, loại từ và câu ví dụ công sở.",
        },
        {
          id: "toeic-3",
          label: "📧 Dịch email TOEIC",
          text: "Dịch nghĩa & phân tích cấu trúc ngữ pháp bức thư điện tử ngắn thường gặp trong bài thi TOEIC Part 7.",
        }
      ];
    }

    if (exam === "thptqg") {
      return [
        {
          id: "thpt-1",
          label: "🔑 Cấu trúc So/Such ... that",
          text: "Giải thích chi tiết cấu trúc 'So/Such ... that' và 'Too/Enough' thường xuất hiện trong đề thi THPT Quốc Gia kèm bài tập ví dụ.",
        },
        {
          id: "thpt-2",
          label: "💡 Cụm từ nhượng bộ",
          text: "Phân biệt cách dùng 'Although / Even though / Despite / In spite of' trong đề thi trắc nghiệm tiếng Anh THPT Quốc gia.",
        },
        {
          id: "thpt-3",
          label: "❌ Bẫy Sự hòa hợp Chủ - Vị",
          text: "Cho 1 câu hỏi sửa lỗi sai về sự hòa hợp giữa chủ ngữ và động từ thường xuất hiện trong đề thi tốt nghiệp, kèm giải thích bẫy.",
        }
      ];
    }

    if (exam === "jlpt") {
      return [
        {
          id: "jlpt-1",
          label: "🇯🇵 Ngữ pháp JLPT N3",
          text: "Giải thích mẫu ngữ pháp JLPT N3: '～わけではない' (Không hẳn là...) và cho ví dụ song ngữ Nhật - Việt sinh động.",
        },
        {
          id: "jlpt-2",
          label: "✍️ Kanji & Câu ví dụ N4",
          text: "Phân tích nghĩa, cách viết chữ Hán (Kanji) của từ '連絡' (Liên lạc) kèm câu ví dụ tiếng Nhật N4.",
        }
      ];
    }

    if (exam === "topik") {
      return [
        {
          id: "topik-1",
          label: "🇰🇷 Ngữ pháp TOPIK II",
          text: "Giải thích cấu trúc ngữ pháp trung cấp TOPIK II: '-(으)ㄹ 뿐만 아니라' (Không những... mà còn...) kèm ví dụ song ngữ Hàn - Việt.",
        },
        {
          id: "topik-2",
          label: "📚 Từ vựng TOPIK",
          text: "Liệt kê 3 từ vựng chủ đề công sở hay xuất hiện trong kỳ thi TOPIK kèm giải nghĩa và ví dụ.",
        }
      ];
    }

    if (exam === "hsk") {
      return [
        {
          id: "hsk-1",
          label: "🇨🇳 Câu chữ 把 HSK 3",
          text: "Phân tích ngữ pháp câu chữ 把 (把字句) trong tiếng Trung HSK 3 kèm pinyin giải nghĩa và 2 ví dụ song ngữ.",
        },
        {
          id: "hsk-2",
          label: "🔍 Đặt câu HSK 4",
          text: "Giải nghĩa và hướng dẫn đặt câu với từ '影响' (yǐngxiǎng - ảnh hưởng) trong kỳ thi HSK 4.",
        }
      ];
    }

    // 2. If no specific exam, display suggestions based on Level
    if (level === "primary") {
      return [
        {
          id: "pri-1",
          label: "🎒 Dịch câu Tiếng Anh trẻ em",
          text: "Dịch câu tiếng Anh đơn giản và giải thích nghĩa từng từ: 'I like playing soccer with my friends on Sundays.'",
        },
        {
          id: "pri-2",
          label: "🦁 Học từ vựng Động vật",
          text: "Dạy bé 5 từ vựng tiếng Anh về chủ đề Động vật hoang dã (Wild Animals) kèm phiên âm vui nhộn và ví dụ.",
        },
        {
          id: "pri-3",
          label: "❓ Hỏi tuổi tiếng Anh",
          text: "Cấu trúc câu hỏi tuổi: 'How old are you?' và cách trả lời đúng ngữ pháp cho bé tiểu học.",
        }
      ];
    }

    if (level === "secondary") {
      return [
        {
          id: "sec-1",
          label: "🏫 Thì Hiện tại hoàn thành",
          text: "Giải thích thì Hiện tại hoàn thành (Present Perfect) thật dễ hiểu cho học sinh THCS, so sánh với thì Quá khứ đơn.",
        },
        {
          id: "sec-2",
          label: "🌍 Dịch đoạn văn môi trường",
          text: "Dịch nghĩa và tìm từ mới trong câu: 'We should protect our environment because it is our home.'",
        }
      ];
    }

    if (level === "highschool") {
      return [
        {
          id: "high-1",
          label: "🎓 Câu điều kiện loại 3",
          text: "Phân tích cấu trúc Câu điều kiện loại 3 (Conditional Sentence Type 3), cách dùng và cho ví dụ song ngữ.",
        },
        {
          id: "high-2",
          label: "💡 Câu giả định (Subjunctive)",
          text: "Dịch và phân tích cấu trúc phức giả định: 'The doctor recommended that he should take a break.'",
        }
      ];
    }

    if (level === "adult") {
      return [
        {
          id: "adult-1",
          label: "💼 Đàm phán lương tiếng Anh",
          text: "Gợi ý 3 mẫu câu đàm phán lương tiếng Anh lịch thiệp, khéo léo dành cho người đi làm khi phỏng vấn.",
        },
        {
          id: "adult-2",
          label: "📧 Viết Email chào hỏi đối tác",
          text: "Cách viết câu chào mở đầu Email chuyên nghiệp bằng tiếng Anh gửi đối tác nước ngoài để thể hiện sự trang trọng.",
        }
      ];
    }

    // 3. Absolute default suggestions
    return [
      {
        id: "def-1",
        label: "🔍 Phân tích câu ngoại ngữ",
        text: "Tìm từ vựng mới quan trọng trong câu: 'The resilient tree survived the storm.' và phân tích ngữ pháp.",
      },
      {
        id: "def-2",
        label: "💡 Ngữ pháp: used to vs be used to",
        text: "Giải thích ngữ pháp: Phân biệt cấu trúc 'used to' và 'be used to + V-ing'. Cho ví dụ song ngữ.",
      },
      {
        id: "def-3",
        label: "📝 Dịch nghĩa & Tìm từ vựng",
        text: "Dịch đoạn văn này sang tiếng Việt trôi chảy và chỉ ra từ vựng quan trọng: 'Learning a language is not a destination, but a beautiful journey of discovery.'",
      }
    ];
  };

  const suggestions = getDynamicSuggestions();

  // Auto-resize input textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [inputText]);

  const handleSend = () => {
    if (!inputText.trim() && !selectedImage) return;
    if (isLoading) return;

    onSendMessage(inputText, selectedImage || undefined);
    setInputText("");
    setSelectedImage(null);
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      alert("Chỉ chấp nhận file hình ảnh.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setSelectedImage(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          processFile(file);
          e.preventDefault();
          break;
        }
      }
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      {/* Suggestions/Chips to help user quickly learn */}
      {!inputText && !selectedImage && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3 justify-center text-xs">
          {suggestions.map((sug) => (
            <button
              key={sug.id}
              id={`btn-suggest-${sug.id}`}
              onClick={() => setInputText(sug.text)}
              className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-full border border-teal-100 cursor-pointer transition-all active:scale-95 shadow-sm font-sans"
            >
              {sug.label}
            </button>
          ))}
        </div>
      )}

      {/* Main input card */}
      <div
        id="drag-drop-zone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative flex flex-col w-full bg-white rounded-2xl border-2 transition-all shadow-md overflow-hidden ${
          isDragging ? "border-teal-500 bg-teal-50/50 scale-[1.01]" : "border-teal-100 focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-100"
        }`}
      >
        {/* Image Attachment Preview */}
        {selectedImage && (
          <div className="flex items-center gap-3 p-3 bg-teal-50/40 border-b border-teal-50">
            <div className="relative group w-20 h-20 bg-white rounded-lg border border-teal-200 overflow-hidden shadow-sm">
              <img
                src={selectedImage}
                alt="Attachment Preview"
                className="w-full h-full object-cover"
              />
              <button
                id="btn-remove-attachment"
                onClick={() => setSelectedImage(null)}
                className="absolute top-1 right-1 p-1 bg-red-500 hover:bg-red-600 text-white rounded-full shadow transition-all hover:scale-105 cursor-pointer"
                title="Xóa hình ảnh"
              >
                <Trash2 size={12} />
              </button>
            </div>
            <div className="text-xs text-teal-800">
              <p className="font-semibold flex items-center gap-1">
                <Sparkles size={13} className="text-teal-600 animate-pulse" /> Đã dính kèm ảnh bài tập
              </p>
              <p className="text-gray-500 mt-0.5">Sẵn sàng phân tích, giải nghĩa và trích xuất chữ (OCR).</p>
            </div>
          </div>
        )}

        {/* Text Area & Quick actions */}
        <div className="flex items-end p-2.5">
          {/* Attachment trigger */}
          <button
            id="btn-attach-image"
            type="button"
            onClick={triggerFileSelect}
            className="p-2.5 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-xl cursor-pointer transition-all active:scale-95 flex-shrink-0 mr-1"
            title="Đính kèm hoặc upload ảnh"
          >
            <Paperclip size={20} />
          </button>
          <input
            id="file-upload-input"
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />

          {/* Core textarea input */}
          <textarea
            id="chat-textarea"
            ref={textareaRef}
            rows={1}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder="Đặt câu hỏi, dán hình ảnh bài tập (Ctrl+V) hoặc kéo thả file ảnh vào đây..."
            className="flex-grow bg-transparent border-0 outline-none focus:ring-0 text-gray-700 text-sm py-2 px-1.5 resize-none min-h-[38px] max-h-[200px] placeholder-gray-400 font-sans"
            disabled={isLoading}
          />

          {/* Send action */}
          <button
            id="btn-submit-message"
            onClick={handleSend}
            disabled={(!inputText.trim() && !selectedImage) || isLoading}
            className={`p-2.5 rounded-xl ml-2 flex-shrink-0 transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
              (inputText.trim() || selectedImage) && !isLoading
                ? "bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20"
                : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
          >
            <Send size={18} />
          </button>
        </div>

        {/* Dynamic instruction helper */}
        <div className="px-3 pb-1.5 pt-0.5 flex items-center justify-between text-[10px] text-gray-400 border-t border-gray-50 bg-gray-50/50">
          <span>💡 Bạn có thể dán ảnh từ clipboard (Ctrl+V) trực tiếp vào ô nhập liệu.</span>
          <span>Sử dụng Shift+Enter để xuống dòng</span>
        </div>
      </div>
    </div>
  );
}
