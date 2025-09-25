const express = require("express");
const multer = require("multer");
const pdf = require("pdf-parse");
const fs = require("fs").promises;
const path = require("path");
const cors = require("cors");

const app = express();
app.use(cors()); 

// configure multer to put uploads into ./uploads
const uploadDir = path.join(__dirname, "uploads");
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
});

app.get("/", (req, res) => res.json({ status: "ok" }));

// extract-text accepts multipart form field 'file'
app.post("/extract-text", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });

  const filePath = req.file.path;
  try {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdf(dataBuffer);

    // data.text contains the full extracted text
    const text = data.text || "";

    // return a slice to avoid extremely large payloads if you want:
        res.json({
      text,
      numpages: data.numpages || null,
      info: data.info || null,
    });
  } catch (err) {
    console.error("PDF parse error:", err);
    res.status(500).json({ error: "Failed to extract text", details: String(err) });
  } finally {
    // cleanup uploaded file
    try {
      await fs.unlink(filePath);
    } catch (e) {
      
    }
  }
});

const PORT = process.env.PORT || 3000;
(async () => {
  try {
    await fs.mkdir(uploadDir, { recursive: true });
    app.listen(PORT, () => console.log(`PDF backend listening on :${PORT}`));
  } catch (err) {
    console.error("Failed to start server", err);
  }
})();
