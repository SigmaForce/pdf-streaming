const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();

app.use(
  cors({
    origin: "*",
    exposedHeaders: ["Accept-Ranges", "Content-Length", "Content-Range"],
  }),
);

const UPLOAD_DIR = path.join(__dirname, "uploads");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, UPLOAD_DIR);
  },

  filename: function (req, file, cb) {
    const fileExtension = path.extname(file.originalname);

    const fileName = `${Date.now()}-${Math.round(
      Math.random() * 1e9,
    )}${fileExtension}`;

    cb(null, fileName);
  },
});

const upload = multer({
  storage,

  fileFilter: function (req, file, cb) {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Apenas arquivos PDF são permitidos"));
    }

    cb(null, true);
  },

  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
});

app.post("/upload", upload.single("file"), function (req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: "Nenhum arquivo foi enviado",
    });
  }

  return res.status(201).json({
    message: "Arquivo enviado com sucesso",
    file: {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
      url: `/pdf/${req.file.filename}`,
    },
  });
});

app.get("/pdf/:filename", function (req, res) {
  const filename = req.params.filename;

  const safeFilename = path.basename(filename);
  const filePath = path.join(UPLOAD_DIR, safeFilename);

  if (!fs.existsSync(filePath)) {
    return res.status(404).json({
      message: "PDF não encontrado",
    });
  }

  const fileStat = fs.statSync(filePath);
  const fileSize = fileStat.size;
  const range = req.headers.range;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Accept-Ranges", "bytes");

  if (!range) {
    res.setHeader("Content-Length", fileSize);

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    fileStream.on("error", function () {
      res.destroy();
    });

    return;
  }

  const parts = range.replace(/bytes=/, "").split("-");

  const start = Number(parts[0]);
  const end = parts[1] ? Number(parts[1]) : fileSize - 1;

  if (
    Number.isNaN(start) ||
    Number.isNaN(end) ||
    start >= fileSize ||
    end >= fileSize ||
    start > end
  ) {
    res.setHeader("Content-Range", `bytes */${fileSize}`);

    return res.status(416).json({
      message: "Range inválido",
    });
  }

  const chunkSize = end - start + 1;

  res.status(206);
  res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
  res.setHeader("Content-Length", chunkSize);

  const fileStream = fs.createReadStream(filePath, {
    start,
    end,
  });

  fileStream.pipe(res);

  fileStream.on("error", function () {
    res.destroy();
  });
});

app.use(function (error, req, res, next) {
  return res.status(400).json({
    message: error.message || "Erro ao processar arquivo",
  });
});

app.listen(3333, () => {
  console.log("Server running on port 3333");
});
