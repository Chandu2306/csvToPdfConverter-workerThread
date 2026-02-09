const express = require('express');
const multer = require('multer');
const { Worker } = require('worker_threads');
const path = require('path');
const fs = require('fs');
require("dotenv/config");


const app = express();
const upload = multer({ dest: './uploads/' });
app.use(express.static('views')); 

app.post('/convert', upload.single('csvFile'), (req, res) => {
  const csvPath = req.file.path;
  const pdfPath = path.join(__dirname, 'uploads', `output_${Date.now()}.pdf`);

  const worker = new Worker(path.resolve(__dirname, 'worker.js'), {
    workerData: { csvFile: csvPath, pdfFile: pdfPath }
  });

  worker.on('message', (msg) => {
    if (msg === 'done') {
      res.download(pdfPath, 'converted.pdf', (err) => {
        if (err) res.status(500).send('Error sending file');
        fs.unlinkSync(csvPath);
        fs.unlinkSync(pdfPath);
      });
    }
  });

  worker.on('error', (err) => res.status(500).send(err.message));
  worker.on('exit', (code) => {
    if (code !== 0) res.status(500).send(`Worker stopped with code ${code}`);
  });
});
const port = process.env.PORT || 5555;
app.listen(port, () => {
  console.log(`server running on port ${port}`);
});

