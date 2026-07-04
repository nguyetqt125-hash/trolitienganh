/// <reference types="vite/client" />
/**
 * Gemini AI Service - AI Tutor cho LMS
 * Hỗ trợ học sinh và Giáo viên
 * Package: @google/genai v2.4.0 (hoặc tương thích với phiên bản hiện tại)
 */
import { GoogleGenAI } from "@google/genai";
import { TutorContext, TutorResponse, Question, Theory, ChatMessage } from "../types";

// API Key từ environment - QUAN TRỌNG: Dùng import.meta.env cho Vite
const ai = new GoogleGenAI({
  apiKey: import.meta.env.VITE_GEMINI_API_KEY || ""
});

// Track hint levels per question
const hintLevels: Map<string, number> = new Map();

/**
 * Lấy hint level hiện tại cho một câu hỏi
 */
export const getHintLevel = (questionId: string): number => {
  return hintLevels.get(questionId) || 0;
};

/**
 * Tăng hint level lên khi học sinh cần thêm gợi ý
 */
export const incrementHintLevel = (questionId: string): number => {
  const current = getHintLevel(questionId);
  const next = current + 1;
  hintLevels.set(questionId, next);
  return next;
};

/**
 * Khôi phục hint level cho một câu hỏi cụ thể
 */
export const resetHintLevel = (questionId: string): void => {
  hintLevels.delete(questionId);
};

/**
 * Xóa toàn bộ gợi ý lưu trữ
 */
export const resetAllHints = (): void => {
  hintLevels.clear();
};

/**
 * Phân tích cú pháp JSON một cách an toàn để tránh crash ứng dụng
 */
export const safeJSONParse = <T>(text: string, fallback: T): T => {
  try {
    // Trích xuất JSON từ markdown block nếu có
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/{[\s\S]*}/);
    const jsonStr = jsonMatch ? jsonMatch[1] || jsonMatch[0] : text;
    return JSON.parse(jsonStr) as T;
  } catch (e) {
    console.error("Lỗi parse JSON:", e);
    return fallback;
  }
};

/**
 * Chuyển đổi tệp tin File sang định dạng Base64 inline để truyền vào API
 */
export const extractImageBase64 = async (file: File): Promise<{ mimeType: string; data: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const match = reader.result.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          resolve({ mimeType: match[1], data: match[2] });
        } else {
          reject(new Error("Định dạng file không hợp lệ"));
        }
      } else {
        reject(new Error("Không thể đọc tệp tin"));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
};

/**
 * Khôi phục và chuẩn hóa tin nhắn chat từ lịch sử lưu trữ
 */
export const restoreMessage = (msg: any): ChatMessage => {
  return {
    role: msg.role === "model" ? "model" : "user",
    content: msg.content || "",
    image: msg.image || undefined,
  };
};

/**
 * Gửi yêu cầu phân tích và hỏi bài tập đến AI Tutor
 */
export const askAITutor = async (
  prompt: string,
  context: TutorContext,
  imageBase64?: string
): Promise<string> => {
  try {
    const parts: any[] = [];

    // Nếu có hình ảnh đính kèm (base64)
    if (imageBase64) {
      const match = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        parts.push({
          inlineData: {
            mimeType: match[1],
            data: match[2],
          },
        });
      }
    }

    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: `Bạn là AI Tutor chuyên nghiệp tích hợp trong hệ thống LMS học ngoại ngữ.
Cấp độ học viên hiện tại: ${context.studentLevel}.
Chủ đề học tập: ${context.currentTopic}.
Mục tiêu kỳ thi: ${context.targetExam || "Không có"}.

Hãy phản hồi học sinh thật tận tình, đưa ra gợi ý theo từng bước (scaffolding learning) chứ không cung cấp ngay đáp án trực tiếp trừ khi được yêu cầu rõ ràng.`,
      },
    });

    return response.text || "Không nhận được phản hồi từ AI Tutor.";
  } catch (error) {
    console.error("Lỗi khi kết nối với AI Tutor:", error);
    throw error;
  }
};

/**
 * Gọi trực tiếp Gemini API từ phía client-side (vô cùng tiện lợi khi deploy lên Vercel)
 */
export const askLanguageTutorClientSide = async (
  messages: any[],
  level: string,
  exam: string
): Promise<string> => {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Vui lòng thiết lập biến môi trường VITE_GEMINI_API_KEY trong phần Settings > Environment Variables của Vercel để sử dụng trực tiếp phía Client-side."
    );
  }

  const clientSideAi = new GoogleGenAI({ apiKey });

  // Convert messages to Gemini's content format
  const formattedContents = messages.map((msg, index) => {
    const isLastMessage = index === messages.length - 1;
    const parts: any[] = [];

    if (msg.role === "user") {
      if (msg.image && isLastMessage) {
        const match = msg.image.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          parts.push({
            inlineData: {
              mimeType: match[1],
              data: match[2],
            },
          });
        }
      }
      parts.push({ text: msg.content || "Hãy phân tích hình ảnh này giúp tôi." });
      return { role: "user", parts };
    } else {
      return { role: "model", parts: [{ text: msg.content }] };
    }
  });

  // Construct dynamic instructions based on level and exam targets
  let contextInstruction = "";
  if (level && level !== "all") {
    const levelLabels: Record<string, string> = {
      primary: "Tiểu học (Lớp 1-5). Hãy giải thích thật đơn giản, dễ hiểu, dùng ngôn từ gần gũi và ví dụ thân thuộc với trẻ em.",
      secondary: "Trung học cơ sở (Lớp 6-9). Giải thích rõ ràng các chủ điểm ngữ pháp căn bản, tránh dùng quá nhiều thuật ngữ học thuật phức tạp.",
      highschool: "Trung học phổ thông (Lớp 10-12). Tập trung vào các cấu trúc câu phức, chuẩn bị nền tảng tốt cho ôn thi đại học và học thuật sâu hơn.",
      adult: "Sinh viên và Người đi làm. Chú trọng tính ứng dụng thực tế cao, các cấu trúc giao tiếp chuyên nghiệp trong đời sống và môi trường công sở."
    };
    contextInstruction += `\n- Đối tượng người học: ${levelLabels[level] || level}`;
  }

  if (exam && exam !== "none") {
    const examLabels: Record<string, string> = {
      ielts: "Luyện thi IELTS. Hãy bổ sung định hướng bài làm theo các tiêu chí chấm điểm IELTS (như Lexical Resource, Grammatical Range & Accuracy). Tập trung phân tích từ vựng học thuật nâng cao (Academic vocabulary) kèm theo band điểm ước lượng (ví dụ: Band 6.5, 7.5+).",
      toeic: "Luyện thi TOEIC. Tập trung giải thích theo định dạng đề thi TOEIC (như Part 5, 6, 7), chú trọng từ vựng thương mại, công sở, giao dịch kinh tế và cấu trúc ngữ pháp thường gặp trong đề thi TOEIC thực tế.",
      thptqg: "Thi THPT Quốc gia Việt Nam. Tập trung sâu vào các bẫy ngữ pháp thường gặp trong đề thi tốt nghiệp, từ vựng bám sát chương trình sách giáo khoa THPT của Bộ GD&ĐT Việt Nam và cấu trúc đề thi chính thức.",
      jlpt: "Luyện thi năng lực tiếng Nhật JLPT. Hãy nêu rõ cấp độ chữ Hán (Kanji), ngữ pháp thuộc N5, N4, N3, N2 hay N1 tương ứng.",
      topik: "Luyện thi năng lực tiếng Hàn TOPIK. Hãy nêu rõ cấu trúc ngữ pháp, từ vựng thuộc TOPIK I (sơ cấp) hay TOPIK II (trung/cao cấp).",
      hsk: "Luyện thi tiếng Trung HSK. Hãy bổ sung phiên âm Pinyin, chỉ rõ cấp độ HSK (HSK 1 - HSK 6) của từ vựng và cấu trúc ngữ pháp tương ứng."
    };
    contextInstruction += `\n- Mục tiêu ôn thi: ${examLabels[exam] || exam}`;
  }

  const response = await clientSideAi.models.generateContent({
    model: "gemini-3.5-flash",
    contents: formattedContents,
    config: {
      systemInstruction: `Bạn là một Trợ Lý Học Ngoại Ngữ chuyên nghiệp, thân thiện và tận tâm. Nhiệm vụ của bạn là hỗ trợ người dùng học bất kỳ ngoại ngữ nào (như tiếng Anh, tiếng Nhật, tiếng Hàn, tiếng Trung, tiếng Pháp, v.v.) qua văn bản hoặc hình ảnh bài tập, sách, tài liệu học tập.
${contextInstruction}

Khi xử lý văn bản hoặc hình ảnh:
1. Nhận diện chữ (OCR) chính xác từ hình ảnh (nếu có) và hiển thị phần văn bản gốc.
2. Dịch nghĩa toàn bộ văn bản hoặc bài tập gốc một cách tự nhiên, mượt mà và trôi chảy sang tiếng Việt.
3. Phân tích chi tiết các cấu trúc ngữ pháp (grammar structures) quan trọng xuất hiện, giải thích cách dùng, công thức, và cung cấp ví dụ song ngữ sinh động.
4. Nếu là bài tập (trắc nghiệm, điền từ, sửa lỗi sai, v.v.), hãy chọn đáp án chính xác, giải thích chi tiết tại sao chọn đáp án đó và tại sao các đáp án khác chưa chính xác.
5. Tổng hợp từ vựng mới quan trọng: Liệt kê rõ ràng các từ mới chính, kèm theo phiên âm, từ loại, nghĩa tiếng Việt, và đặt ít nhất 1 câu ví dụ song ngữ (ngoại ngữ - tiếng Việt).

Định dạng câu trả lời sử dụng Markdown rõ ràng và chuyên nghiệp:
- Sử dụng các thẻ tiêu đề lớn như: ### 📸 Nhận Diện Văn Bản, ### 📝 Dịch Nghĩa, ### 💡 Phân Tích Ngữ Pháp, ### 📚 Từ Vựng Mới để phân tách các phần rõ rệt.
- Sử dụng danh sách gạch đầu dòng (-) hoặc số thứ tự để trình bày từng điểm ngữ pháp hoặc từ vựng.
- Bôi đậm các từ vựng mới quan trọng bằng cú pháp **từ_vựng**.
- Trình bày gọn gàng, thoáng đãng, dễ đọc trên cả thiết bị di động và máy tính.`,
      temperature: 0.3,
    },
  });

  return response.text || "Tôi không nhận được phản hồi từ AI. Xin vui lòng thử lại.";
};
