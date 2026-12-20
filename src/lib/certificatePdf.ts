import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

const TEMPLATE_FILENAME_PATTERN = /^[A-Za-z0-9_-]+\.(?:pdf|png|jpe?g|webp|gif)$/i;
const MAX_TEMPLATE_BYTES = 10 * 1024 * 1024;

export class CertificateTemplateError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 422,
  ) {
    super(message);
    this.name = "CertificateTemplateError";
  }
}

export interface CertificatePdfData {
  participantName: string;
  activityTitle: string;
  activityDate: string;
  certificateNumber: string;
}

async function loadTemplate(templateUrl: string) {
  const prefix = "/uploads/sertifikat/";
  if (!templateUrl.startsWith(prefix)) {
    throw new CertificateTemplateError("Template sertifikat harus berasal dari unggahan panitia.");
  }

  const filename = templateUrl.slice(prefix.length);
  if (!TEMPLATE_FILENAME_PATTERN.test(filename)) {
    throw new CertificateTemplateError("Path template sertifikat tidak valid.");
  }

  const templatePath = path.join(process.cwd(), "public", "uploads", "sertifikat", filename);
  let bytes: Buffer;
  try {
    bytes = await readFile(templatePath);
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      throw new CertificateTemplateError(
        "File template sertifikat tidak ditemukan di server.",
        404,
      );
    }
    throw error;
  }

  if (bytes.length === 0 || bytes.length > MAX_TEMPLATE_BYTES) {
    throw new CertificateTemplateError("Ukuran file template sertifikat tidak valid.");
  }

  const extension = path.extname(filename).toLowerCase();
  if (extension === ".pdf") {
    try {
      const source = await PDFDocument.load(bytes);
      if (source.getPageCount() === 0) {
        throw new CertificateTemplateError("Template PDF tidak memiliki halaman.");
      }
    } catch (error) {
      if (error instanceof CertificateTemplateError) throw error;
      throw new CertificateTemplateError("File template PDF tidak dapat dibaca.");
    }
    return { bytes, extension };
  }

  try {
    const metadata = await sharp(bytes, { animated: false }).metadata();
    if (!metadata.width || !metadata.height) {
      throw new CertificateTemplateError("Ukuran gambar template tidak valid.");
    }
  } catch (error) {
    if (error instanceof CertificateTemplateError) throw error;
    throw new CertificateTemplateError("File gambar template tidak dapat dibaca.");
  }

  return { bytes, extension };
}

export async function validateCertificateTemplate(templateUrl: string): Promise<void> {
  await loadTemplate(templateUrl);
}

function normalizePdfText(value: string): string {
  return value
    .normalize("NFC")
    .replace(/\u00a0/g, " ")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, "-")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .trim();
}

function drawCenteredText(
  page: PDFPage,
  text: string,
  font: PDFFont,
  fontSize: number,
  y: number,
): void {
  const width = font.widthOfTextAtSize(text, fontSize);
  page.drawText(text, {
    x: (page.getWidth() - width) / 2,
    y,
    size: fontSize,
    font,
    color: rgb(0.08, 0.16, 0.3),
  });
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = normalizePdfText(text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export async function generateCertificatePdf(
  templateUrl: string,
  data: CertificatePdfData,
): Promise<Buffer> {
  const { bytes, extension } = await loadTemplate(templateUrl);
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Sertifikat ${data.activityTitle}`);
  pdf.setAuthor("UINova");

  let page: PDFPage;
  if (extension === ".pdf") {
    const template = await PDFDocument.load(bytes);
    const [templatePage] = await pdf.copyPages(template, [0]);
    page = pdf.addPage(templatePage);
  } else {
    const metadata = await sharp(bytes, { animated: false }).metadata();
    const imageBytes = await sharp(bytes, { animated: false }).png().toBuffer();
    const image = await pdf.embedPng(imageBytes);
    const sourceWidth = metadata.width ?? image.width;
    const sourceHeight = metadata.height ?? image.height;
    const scale = Math.min(842 / sourceWidth, 595 / sourceHeight);
    const width = sourceWidth * scale;
    const height = sourceHeight * scale;
    page = pdf.addPage([width, height]);
    page.drawImage(image, { x: 0, y: 0, width, height });
  }

  const width = page.getWidth();
  const height = page.getHeight();
  const panelX = width * 0.14;
  const panelY = height * 0.24;
  const panelWidth = width * 0.72;
  const panelHeight = height * 0.26;

  page.drawRectangle({
    x: panelX,
    y: panelY,
    width: panelWidth,
    height: panelHeight,
    color: rgb(1, 1, 1),
  });

  const regular = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const name = normalizePdfText(data.participantName);
  const nameFontSize = Math.max(
    10,
    Math.min(24, (panelWidth * 0.88) / bold.widthOfTextAtSize(name, 1)),
  );

  drawCenteredText(page, "Diberikan kepada", regular, 11, panelY + panelHeight * 0.82);
  drawCenteredText(page, name, bold, nameFontSize, panelY + panelHeight * 0.68);
  drawCenteredText(page, "Atas partisipasinya dalam kegiatan:", regular, 11, panelY + panelHeight * 0.51);

  const activityTitle = normalizePdfText(data.activityTitle);
  let activityFontSize = 12;
  let activityLines = wrapText(activityTitle, bold, activityFontSize, panelWidth * 0.9);
  while (activityLines.length > 3 && activityFontSize > 8) {
    activityFontSize -= 1;
    activityLines = wrapText(activityTitle, bold, activityFontSize, panelWidth * 0.9);
  }
  activityLines.slice(0, 3).forEach((line, index) => {
    drawCenteredText(
      page,
      line,
      bold,
      activityFontSize,
      panelY + panelHeight * 0.39 - index * activityFontSize * 1.1,
    );
  });

  const parsedDate = new Date(`${data.activityDate}T00:00:00`);
  const formattedDate = Number.isNaN(parsedDate.getTime())
    ? data.activityDate
    : new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(parsedDate);
  drawCenteredText(
    page,
    `Tanggal kegiatan: ${normalizePdfText(formattedDate)}`,
    regular,
    9,
    panelY + panelHeight * 0.17,
  );
  drawCenteredText(
    page,
    `Nomor sertifikat: ${normalizePdfText(data.certificateNumber)}`,
    regular,
    8,
    panelY + 5,
  );

  const output = Buffer.from(await pdf.save({ useObjectStreams: false }));
  if (output.length < 1000 || output.subarray(0, 5).toString("ascii") !== "%PDF-") {
    throw new Error("PDF sertifikat gagal dibuat dengan benar.");
  }

  const verified = await PDFDocument.load(output);
  if (verified.getPageCount() !== 1) {
    throw new Error("PDF sertifikat yang dihasilkan tidak valid.");
  }

  return output;
}
