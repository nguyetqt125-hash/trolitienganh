import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Increase payload limits to support base64 images
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Initialize Gemini API client safely
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = new GoogleGenAI({
    apiKey: apiKey || "",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // Chat/Analysis Endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, level, exam } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Danh sách tin nhắn không hợp lệ." });
      }

      if (!apiKey) {
        return res.status(500).json({
          error: "GEMINI_API_KEY chưa được cấu hình. Vui lòng thêm khóa trong Settings > Secrets.",
        });
      }

      // Convert messages to Gemini's content format
      // Strip base64 image data from older messages to save bandwidth and tokens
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

      const response = await ai.models.generateContent({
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

      const replyText = response.text || "Tôi không nhận được phản hồi từ AI. Xin vui lòng thử lại.";
      res.json({ text: replyText });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Lỗi hệ thống khi gọi Gemini API." });
    }
  });

  // Dev Server Middleware vs Production Static File Serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

startServer();
