const PDFDocument = require('pdfkit');

const generatePrescriptionPdf = (prescription) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const buffers = [];

    doc.on('data', (chunk) => buffers.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    // ── Header ──
    doc
      .fontSize(20)
      .fillColor('#0F766E')
      .text('MediConnect AI', { align: 'left' })
      .fontSize(10)
      .fillColor('#666')
      .text('Digital Prescription', { align: 'left' })
      .moveDown(1);

    // ── Doctor & Patient info ──
    doc
      .fontSize(11)
      .fillColor('#000')
      .text(`Doctor: Dr. ${prescription.doctor.name}`, { continued: false })
      .text(`Specialization: ${prescription.doctor.specialization}`)
      .text(`License No: ${prescription.doctor.licenseNumber}`)
      .moveDown(0.5)
      .text(`Patient: ${prescription.patient.name}`)
      .text(`Issued: ${new Date(prescription.issuedDate).toLocaleDateString()}`)
      .moveDown(1);

    // ── Medications table ──
    doc.fontSize(13).text('Medications', { underline: true }).moveDown(0.5);

    prescription.medications.forEach((med, idx) => {
      doc
        .fontSize(11)
        .text(`${idx + 1}. ${med.name} — ${med.dosage}`)
        .fontSize(9)
        .fillColor('#555')
        .text(`   Frequency: ${med.frequency} | Duration: ${med.duration}`)
        .text(med.instructions ? `   Instructions: ${med.instructions}` : '')
        .fillColor('#000')
        .moveDown(0.5);
    });

    // ── Footer / integrity note ──
    doc
      .moveDown(2)
      .fontSize(8)
      .fillColor('#999')
      .text(
        `Digitally signed by Dr. ${prescription.doctor.name} on ${new Date(
          prescription.digitalSignature.signedAt
        ).toLocaleString()}. Signature hash: ${prescription.digitalSignature.hash.substring(0, 16)}...`,
        { align: 'center' }
      );

    doc.end();
  });
};

module.exports = { generatePrescriptionPdf };