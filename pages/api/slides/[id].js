import path from "path";
import * as fs from "fs";

export default function handler(req, res) {
  const { id } = req.query;
  const filePath = path.resolve("./temp", id + ".pptx");
    console.log(filePath);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "File not found" });
  }

  res.setHeader("Content-Disposition", `attachment; filename=${id}.pptx`);
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.presentationml.presentation");

  const fileStream = fs.createReadStream(filePath);
  fileStream.pipe(res);
}