"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Upload,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { Makalah, MakalahStatus } from "@/types/makalah";

interface MahasiswaPaperUploadProps {
  kegiatanId: string;
  isRegistered: boolean;
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusMeta(status: MakalahStatus, isEn: boolean) {
  if (status === "diterima") {
    return {
      label: isEn ? "Accepted" : "Diterima",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
      Icon: CheckCircle,
    };
  }
  if (status === "perlu_revisi") {
    return {
      label: isEn ? "Revision Required" : "Perlu Revisi",
      className: "bg-amber-50 text-amber-700 border-amber-200",
      Icon: AlertTriangle,
    };
  }
  return {
    label: isEn ? "Pending Review" : "Menunggu Pemeriksaan",
    className: "bg-blue-50 text-blue-700 border-blue-200",
    Icon: Clock,
  };
}

export default function MahasiswaPaperUpload({
  kegiatanId,
  isRegistered,
}: MahasiswaPaperUploadProps) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [makalah, setMakalah] = useState<Makalah | null>(null);
  const [judul, setJudul] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    if (!isRegistered || !kegiatanId) {
      setMakalah(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    void (async () => {
      try {
        const res = await fetch(`/api/makalah?kegiatan_id=${encodeURIComponent(kegiatanId)}`, {
          cache: "no-store",
        });
        const json = await res.json().catch(() => null);
        if (!active) return;
        if (!res.ok) {
          throw new Error(json?.error || (isEn ? "Failed to load paper status." : "Gagal memuat status makalah."));
        }
        const existing: Makalah | null = Array.isArray(json?.data) && json.data[0] ? json.data[0] : null;
        setMakalah(existing);
        if (existing) setJudul(existing.judul);
      } catch (error) {
        if (active) {
          setMessage({
            type: "error",
            text: error instanceof Error ? error.message : isEn ? "Failed to load paper." : "Gagal memuat makalah.",
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [kegiatanId, isRegistered, isEn]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setMessage(null);
    const selected = event.target.files?.[0] || null;
    if (!selected) {
      setFile(null);
      return;
    }
    const isPdf =
      selected.name.toLowerCase().endsWith(".pdf") &&
      (!selected.type || selected.type === "application/pdf" || selected.type === "application/x-pdf");

    if (!isPdf) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessage({
        type: "error",
        text: isEn ? "Invalid format. Only PDF (.pdf) files are allowed." : "Format tidak valid. Hanya file PDF (.pdf) yang diperbolehkan.",
      });
      return;
    }
    if (selected.size > MAX_SIZE_BYTES) {
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessage({
        type: "error",
        text: isEn ? "File exceeds 5 MB maximum size." : "Ukuran file melebihi batas maksimal 5 MB.",
      });
      return;
    }
    setFile(selected);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);

    if (!judul.trim()) {
      setMessage({
        type: "error",
        text: isEn ? "Paper title is required." : "Judul makalah wajib diisi.",
      });
      return;
    }
    if (!file) {
      setMessage({
        type: "error",
        text: isEn ? "Please choose a PDF file first." : "Silakan pilih file PDF terlebih dahulu.",
      });
      return;
    }

    const formData = new FormData();
    formData.append("kegiatan_id", kegiatanId);
    formData.append("judul", judul.trim());
    formData.append("file", file);

    setSubmitting(true);
    try {
      const res = await fetch("/api/makalah", {
        method: "POST",
        body: formData,
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || (isEn ? "Paper upload failed." : "Gagal mengunggah makalah."));
      }
      setMakalah(json.data as Makalah);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setMessage({
        type: "success",
        text: makalah
          ? isEn ? "Revised paper uploaded successfully." : "Revisi makalah PDF berhasil diunggah."
          : isEn ? "Paper PDF uploaded successfully." : "Makalah PDF berhasil diunggah.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : isEn ? "Paper upload failed." : "Gagal mengunggah makalah.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const statusMeta = makalah ? getStatusMeta(makalah.status_review, isEn) : null;
  const StatusIcon = statusMeta?.Icon;
  const canUpload = !makalah || makalah.status_review !== "diterima";

  return (
    <section className="rounded-3xl border border-blue-100 bg-[#F8FAFC] p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#062863] text-white">
          <FileText className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-black uppercase tracking-wide text-[#062863]">
            {isEn ? "Upload Paper / Scientific Article (PDF)" : "Upload Makalah / Artikel Ilmiah (PDF)"}
          </h3>
          <p className="mt-1 text-xs text-gray-500">
            {isEn
              ? "This conference accepts paper submissions in PDF format (max 5 MB)."
              : "Kegiatan konferensi ini menerima pengumpulan makalah berformat PDF (maksimal 5 MB)."}
          </p>
        </div>
      </div>

      {!isRegistered ? (
        <div className="rounded-2xl border border-blue-200 bg-white p-4 text-xs font-semibold text-[#062863]">
          {isEn
            ? "Register for this event first to unlock the paper upload form."
            : "Silakan daftar kegiatan ini terlebih dahulu untuk membuka formulir upload makalah."}
        </div>
      ) : loading ? (
        <p className="py-4 text-xs font-semibold text-gray-400">
          {isEn ? "Checking paper submission status..." : "Memuat status pengumpulan makalah..."}
        </p>
      ) : (
        <>
          {makalah && statusMeta && StatusIcon && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                    {isEn ? "Submitted Paper" : "Makalah Terkirim"}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#172554]">{makalah.judul}</p>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${statusMeta.className}`}>
                  <StatusIcon className="h-3.5 w-3.5" />
                  {statusMeta.label}
                </span>
              </div>

              <div className="grid gap-1 text-xs text-gray-600">
                <p>
                  <span className="font-semibold text-gray-500">{isEn ? "File" : "Nama file"}:</span>{" "}
                  {makalah.nama_file} ({formatFileSize(makalah.ukuran_file)})
                </p>
                <p>
                  <span className="font-semibold text-gray-500">{isEn ? "Submitted at" : "Waktu kumpul"}:</span>{" "}
                  {new Date(makalah.submitted_at).toLocaleString(isEn ? "en-US" : "id-ID")}
                </p>
                {makalah.reviewed_at && (
                  <p>
                    <span className="font-semibold text-gray-500">{isEn ? "Reviewed at" : "Waktu diperiksa"}:</span>{" "}
                    {new Date(makalah.reviewed_at).toLocaleString(isEn ? "en-US" : "id-ID")}
                    {makalah.nama_reviewer ? ` • ${makalah.nama_reviewer}` : ""}
                  </p>
                )}
              </div>

              {makalah.catatan_review && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <p className="font-bold">
                    {isEn ? "Reviewer Note:" : "Catatan Panitia:"}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{makalah.catatan_review}</p>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href={`/api/makalah/${makalah.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-[#2563EB] hover:bg-blue-100"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {isEn ? "View PDF" : "Lihat PDF"}
                </a>
                <a
                  href={`/api/makalah/${makalah.id}/file?download=1`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-[#062863] hover:bg-gray-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  {isEn ? "Download PDF" : "Unduh PDF"}
                </a>
              </div>
            </div>
          )}

          {message && (
            <div
              className={`rounded-2xl border p-3.5 text-xs font-semibold flex items-center gap-2 ${
                message.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {message.type === "success" ? (
                <CheckCircle className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {canUpload ? (
            <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#172554]">
                  {isEn ? "Paper Title *" : "Judul Makalah *"}
                </label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  value={judul}
                  onChange={(e) => setJudul(e.target.value)}
                  placeholder={isEn ? "Enter your scientific paper title..." : "Masukkan judul artikel ilmiah Anda..."}
                  className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#172554]">
                  {isEn ? "Paper File (.pdf, max 5 MB) *" : "File Makalah (.pdf, maks. 5 MB) *"}
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={handleFileChange}
                  className="block w-full text-xs text-gray-600 file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-[#2563EB] file:px-4 file:py-2 file:text-xs file:font-bold file:text-white hover:file:bg-blue-700"
                />
                {file && (
                  <p className="mt-1.5 text-[11px] font-medium text-emerald-700">
                    {isEn ? "Selected:" : "Dipilih:"} {file.name} ({formatFileSize(file.size)})
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                {submitting
                  ? isEn ? "Uploading..." : "Mengunggah..."
                  : makalah
                  ? isEn ? "Re-upload / Revise Paper" : "Unggah Ulang / Revisi Makalah"
                  : isEn ? "Upload Paper" : "Upload Makalah"}
              </button>
            </form>
          ) : (
            <p className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
              {isEn
                ? "Your paper has been accepted. Re-uploading is locked."
                : "Makalah Anda sudah diterima oleh panitia sehingga tidak perlu diunggah ulang."}
            </p>
          )}
        </>
      )}
    </section>
  );
}