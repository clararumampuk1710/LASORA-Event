/**
 * Client-side file generation and download helpers for UINova FST.
 */

// Helper to download CSV
export function downloadCSV(data: any[], headers: string[], filename: string) {
  let csvContent = '\uFEFF'; // Add BOM for UTF-8 compatibility (Excel friendly)
  csvContent += headers.map(h => `"${h.replace(/"/g, '""')}"`).join(',') + '\n';

  data.forEach(row => {
    const line = headers.map(header => {
      const val = row[header] !== undefined && row[header] !== null ? String(row[header]) : '';
      return `"${val.replace(/"/g, '""')}"`;
    }).join(',');
    csvContent += line + '\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Helper to download a clean visual report PDF using simple document structure
export function downloadPDFReport(title: string, headers: string[], rows: string[][], filename: string) {
  const contentLines = [
    `%PDF-1.4`,
    `1 0 obj`,
    `<< /Type /Catalog /Pages 2 0 R >>`,
    `endobj`,
    `2 0 obj`,
    `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`,
    `endobj`,
    `3 0 obj`,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents 4 0 R >>`,
    `endobj`,
    `4 0 obj`,
    `<< /Length 1500 >>`,
    `stream`,
    `BT`,
    `/F1 18 Tf`,
    `50 780 Td`,
    `(${title.toUpperCase()}) Tj`,
    `/F1 10 Tf`,
    `0 -20 Td`,
    `(Laporan kegiatan akademik UINova FST - Generated: ${new Date().toLocaleDateString('id-ID')}) Tj`,
    `ET`
  ];

  let currentY = 720;
  // Header text drawing
  let headerText = 'BT\n/F1 9 Tf\n';
  headerText += `50 ${currentY} Td\n`;
  headers.forEach((h, idx) => {
    headerText += `(${h.padEnd(20)}) Tj ${idx < headers.length - 1 ? '30 0 Td\n' : ''}`;
  });
  headerText += '\nET';
  contentLines.push(headerText);
  currentY -= 20;

  // Rows drawing
  rows.forEach(row => {
    let rowText = 'BT\n/F2 9 Tf\n';
    rowText += `50 ${currentY} Td\n`;
    row.forEach((val, idx) => {
      const displayVal = val.length > 25 ? `${val.slice(0, 22)}...` : val;
      rowText += `(${displayVal.padEnd(20)}) Tj ${idx < row.length - 1 ? '30 0 Td\n' : ''}`;
    });
    rowText += '\nET';
    contentLines.push(rowText);
    currentY -= 15;
  });

  contentLines.push(
    `endstream`,
    `endobj`,
    `xref`,
    `0 5`,
    `0000000000 65535 f `,
    `0000000010 00000 n `,
    `0000000060 00000 n `,
    `0000000120 00000 n `,
    `0000000250 00000 n `,
    `trailer`,
    `<< /Size 5 /Root 1 0 R >>`,
    `startxref`,
    `1800`,
    `%%EOF`
  );

  const pdfContent = contentLines.join('\n');
  const blob = new Blob([pdfContent], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Helper to download formatted certificate PDF
export function downloadCertificatePDF(studentName: string, nim: string, prodi: string, eventTitle: string, filename: string) {
  const content = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents 4 0 R >>
endobj
4 0 obj
<< /Length 1200 >>
stream
BT
/F1 28 Tf
220 480 Td
(SERTIFIKAT PENGHARGAAN) Tj
/F2 14 Tf
-80 -50 Td
(Diberikan kepada mahasiswa Fakultas Sains dan Teknologi UIN Syarif Hidayatullah Jakarta:) Tj
/F1 20 Tf
120 -50 Td
(${studentName.toUpperCase()}) Tj
/F2 12 Tf
-60 -25 Td
(NIM: ${nim}  -  Program Studi: ${prodi}) Tj
/F2 14 Tf
-100 -40 Td
(Atas keberhasilan menyelesaikan kegiatan akademik sebagai Peserta Terdaftar di event:) Tj
/F1 16 Tf
40 -35 Td
("${eventTitle}") Tj
/F2 11 Tf
-120 -80 Td
(Jakarta, ${new Date().toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' })}) Tj
380 0 Td
(Dekan Fakultas Sains dan Teknologi) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000120 00000 n 
0000000250 00000 n 
trailer
<< /Size 5 /Root 1 0 R >>
startxref
1500
%%EOF`;

  const blob = new Blob([content], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Helper to draw a beautiful QR Code card onto canvas and download as PNG image
export function downloadQRCodeImage(eventTitle: string, qrValue: string, filename: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 450;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Background card design (UINova styled Navy Blue & White)
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 400, 450);

    // Dark blue top banner
    ctx.fillStyle = '#002D72';
    ctx.fillRect(0, 0, 400, 90);

    // Draw header text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('UINova FST QR Presensi', 20, 40);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Portal Absensi Kegiatan Akademik', 20, 60);

    // Draw event title below banner
    ctx.fillStyle = '#062863';
    ctx.font = 'bold 13px sans-serif';
    const lines = wrapText(ctx, eventTitle, 360);
    let startY = 130;
    lines.forEach(line => {
      ctx.fillText(line, 20, startY);
      startY += 18;
    });

    // Draw simulated visual QR Code pattern in center
    const qrSize = 180;
    const qrX = 110;
    const qrY = 190;

    ctx.fillStyle = '#062863';
    // Draw outer boundary finder patterns
    drawFinderPattern(ctx, qrX, qrY, 40);
    drawFinderPattern(ctx, qrX + qrSize - 40, qrY, 40);
    drawFinderPattern(ctx, qrX, qrY + qrSize - 40, 40);

    // Draw random block bits for simulated code appearance
    for (let r = 0; r < 20; r++) {
      for (let c = 0; c < 20; c++) {
        // Skip finder areas
        if ((r < 5 && c < 5) || (r < 5 && c > 14) || (r > 14 && c < 5)) continue;
        if (Math.random() > 0.5) {
          ctx.fillRect(qrX + (c * 9), qrY + (r * 9), 7, 7);
        }
      }
    }

    // Draw Footer URI text info
    ctx.fillStyle = '#A0AEC0';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(qrValue, 200, 410);

    // Perform download
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename.endsWith('.png') ? filename : `${filename}.png`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

// Small utilities for canvas drawing
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = ctx.measureText(currentLine + " " + word).width;
    if (width < maxWidth) {
      currentLine += " " + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
}

function drawFinderPattern(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x + 5, y + 5, size - 10, size - 10);
  ctx.fillStyle = '#062863';
  ctx.fillRect(x + 10, y + 10, size - 20, size - 20);
}
