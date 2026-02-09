const { workerData, parentPort } = require('worker_threads');
const fs = require('fs');
const csv = require('csv-parser');
const PDFDocument = require('pdfkit');

const { csvFile, pdfFile } = workerData;

function generatePDF() {
  const doc = new PDFDocument({ margin: 30 });
  const stream = fs.createWriteStream(pdfFile);

  stream.on('error', (err) => {
  parentPort.postMessage({ status: 'error', message: `PDF write failed: ${err.message}` }); 
  doc.end();
  });
  doc.pipe(stream);

  // title
  doc.fontSize(18).text('CSV to PDF Report', { align: 'center' });
  doc.moveDown();

  let headersPrinted = false;

  fs.createReadStream(csvFile)
    .pipe(csv())
    .on('data', (row) => {
      if (!headersPrinted) {
        doc.fontSize(14).fillColor('blue').text(Object.keys(row).join('  |  '));
        doc.moveDown();
        headersPrinted = true;
      }
      doc.fontSize(12).fillColor('black').text(Object.values(row).join(' | '));
    })
    .on('end', () => {
      doc.end();

      stream.on('finish', () => {
        parentPort.postMessage('done');
      });
    });
}

generatePDF();
