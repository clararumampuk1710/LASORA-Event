"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  ExternalLink,
  FileText,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import PanitiaSidebar from "@/components/PanitiaSidebar";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import { getAllKegiatan, type Kegiatan } from "@/lib/dataStore";
import type { Makalah, MakalahStatus, MakalahSummary } from "@/types/makalah";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusBadge(status: MakalahStatus, isEn: boolean) {
  if (status === "diterima") {
    return {
      label: isEn ? "Accepted" : "Diterima",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (status === "perlu_revisi") {
    return {
      label: isEn ? "Revision Required" : "Perlu Revisi",
      className: "bg-amber-50 text-amber-700 border-amber-200",
    };
  }
  return {
    label: isEn ? "Pending Review" : "Menunggu Pemeriksaan",
    className: "bg-blue-50 text-blue-700 border-blue-200",
  };
}

export default function PanitiaMakalahPage() {
  const { user } = useAuth("panitia");
  const { language } = useLanguage();
  const isEn = language === "en";

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [list, setList] = useState<Makalah[]>([]);
  const [summary, setSummary] = useState<MakalahSummary>({
    total: 0,
    menunggu_review: 0,
    diterima: 0,
    perlu_revisi: 0,
  });
  const [kegiatanList, setKegiatanList] = useState<Kegiatan[]>([]);
  const [filterKegiatan, setFilterKegiatan] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const [selected, setSelected] = useState<Makalah | null>(null);
  const [reviewStatus, setReviewStatus] = useState<MakalahStatus>("menunggu_review");
  const [reviewNote, setReviewNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsSidebarCollapsed(localStorage.getItem("uinova_panitia_sidebar_collapsed") === "true");
      const handleToggle = () => {
        setIsSidebarCollapsed(localStorage.getItem("uinova_panitia_sidebar_collapsed") === "true");
      };
      window.addEventListener("uinova_panitia_sidebar_toggle", handleToggle);
      return () => window.removeEventListener("uinova_panitia_sidebar_toggle", handleToggle);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const params = new URLSearchParams();
      if (filterKegiatan) params.set("kegiatan_id", filterKegiatan);
      if (filterStatus) params.set("status_review", filterStatus);
      const query = params.toString() ? `?${params.toString()}` : "";

      const [res, events] = await Promise.all([
        fetch(`/api/makalah${query}`, { cache: "no-store" }),
        getAllKegiatan(),
      ]);
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || (isEn ? "Failed to load papers." : "Daftar makalah gagal dimuat."));
      }
      setList(Array.isArray(json?.data) ? json.data : []);
      if (json?.summary) setSummary(json.summary);
      setKegiatanList(events);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : isEn ? "Failed to load papers." : "Daftar makalah gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [filterKegiatan, filterStatus, isEn]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.judul.toLowerCase().includes(q) ||
        item.nama_file.toLowerCase().includes(q) ||
        (item.nama_peserta || "").toLowerCase().includes(q) ||
        (item.nim_peserta || "").toLowerCase().includes(q) ||
        (item.judul_kegiatan || "").toLowerCase().includes(q),
    );
  }, [list, search]);

  const openReview = (item: Makalah) => {
    setSelected(item);
    setReviewStatus(item.status_review);
    setReviewNote(item.catatan_review || "");
    setModalError("");
  };

  const handleSaveReview = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setModalError("");

    if (reviewStatus === "perlu_revisi" && !reviewNote.trim()) {
      setModalError(
        isEn
          ? "Revision note is required when status is Revision Required."
          : "Catatan revisi wajib diisi jika status diubah menjadi Perlu Revisi.",
      );
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/makalah/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status_review: reviewStatus,
          catatan_review: reviewNote.trim(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || (isEn ? "Failed to save review." : "Gagal menyimpan hasil pemeriksaan."));
      }
      setSelected(null);
      await loadData();
    } catch (error) {
      setModalError(error instanceof Error ? error.message : isEn ? "Failed to save review." : "Gagal menyimpan hasil pemeriksaan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans text-[#0A2540]">
      <PanitiaSidebar activeTab="makalah" />

      <div className={`flex w-full flex-col transition-all duration-300 ${isSidebarCollapsed ? "lg:pl-20 pl-0" : "lg:pl-68 pl-0"}`}>
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="ml-12 lg:ml-0">
            <h1 className="text-lg font-black text-[#172554] font-display">
              {isEn ? "Paper Review" : "Pemeriksaan Makalah"}
            </h1>
            <p className="text-[11px] font-medium text-gray-500">
              {isEn ? "Review submitted conference PDFs and provide feedback." : "Periksa naskah PDF konferensi dan berikan status atau catatan revisi."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <div className="hidden sm:block text-right border-l border-gray-100 pl-4">
              <p className="text-xs font-bold text-[#062863]">{user?.nama || "Panitia"}</p>
              <p className="text-[10px] font-semibold text-gray-400 uppercase">{isEn ? "Committee" : "Panitia"}</p>
            </div>
          </div>
        </header>

        <main className="p-4 md:p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-500">{isEn ? "Total Papers" : "Total Makalah"}</p>
                <FileText className="h-4 w-4 text-[#172554]" />
              </div>
              <p className="mt-2 text-2xl font-black text-[#172554]">{summary.total}</p>
            </div>
            <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-blue-600">{isEn ? "Pending Review" : "Menunggu Review"}</p>
                <Clock className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-blue-700">{summary.menunggu_review}</p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-emerald-600">{isEn ? "Accepted" : "Diterima"}</p>
                <CheckCircle className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-emerald-700">{summary.diterima}</p>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-amber-600">{isEn ? "Revision Required" : "Perlu Revisi"}</p>
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-amber-700">{summary.perlu_revisi}</p>
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_200px_auto]">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isEn ? "Search title, presenter, NIM, or filename..." : "Cari judul, pemakalah, NIM, atau nama file..."}
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3 text-xs focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            <select
              value={filterKegiatan}
              onChange={(e) => setFilterKegiatan(e.target.value)}
              className="rounded-xl border border-gray-200 px-3 py-2.5 text-xs focus:border-[#2563EB] focus:outline-none"
            >
              <option value="">{isEn ? "All Events" : "Semua Kegiatan"}</option>
              {kegiatanList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.judul}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-xl border border-gray-200 px-3 py-2.5 text-xs focus:border-[#2563EB] focus:outline-none"
            >
              <option value="">{isEn ? "All Statuses" : "Semua Status"}</option>
              <option value="menunggu_review">{isEn ? "Pending Review" : "Menunggu Pemeriksaan"}</option>
              <option value="diterima">{isEn ? "Accepted" : "Diterima"}</option>
              <option value="perlu_revisi">{isEn ? "Revision Required" : "Perlu Revisi"}</option>
            </select>

            <button
              onClick={() => void loadData()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-bold text-[#062863] hover:bg-gray-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {isEn ? "Refresh" : "Muat Ulang"}
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="bg-[#062863] text-white">
                <tr>
                  <th className="px-4 py-3.5 font-bold">{isEn ? "Presenter" : "Pemakalah"}</th>
                  <th className="px-4 py-3.5 font-bold">{isEn ? "Event" : "Kegiatan"}</th>
                  <th className="px-4 py-3.5 font-bold">{isEn ? "Paper & PDF" : "Makalah & PDF"}</th>
                  <th className="px-4 py-3.5 font-bold">{isEn ? "Status" : "Status"}</th>
                  <th className="px-4 py-3.5 font-bold text-right">{isEn ? "Actions" : "Aksi"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                      {isEn ? "Loading submissions..." : "Memuat daftar makalah..."}
                    </td>
                  </tr>
                ) : filteredList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                      {isEn ? "No paper submissions found." : "Belum ada makalah yang dikirim."}
                    </td>
                  </tr>
                ) : (
                  filteredList.map((item) => {
                    const badge = getStatusBadge(item.status_review, isEn);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-[#172554]">{item.nama_peserta || "-"}</p>
                          <p className="text-[11px] text-gray-500">
                            {item.nim_peserta ? `${item.nim_peserta} • ` : ""}{item.email_peserta || ""}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-gray-800">{item.judul_kegiatan}</p>
                          <p className="text-[11px] text-gray-400">{item.kategori_kegiatan}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-bold text-gray-900">{item.judul}</p>
                          <p className="text-[11px] text-gray-500">
                            {item.nama_file} ({formatFileSize(item.ukuran_file)})
                          </p>
                          <p className="text-[10px] text-gray-400">
                            {new Date(item.submitted_at).toLocaleString(isEn ? "en-US" : "id-ID")}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-bold ${badge.className}`}>
                            {badge.label}
                          </span>
                          {item.catatan_review && (
                            <p className="mt-1 max-w-[200px] truncate text-[10px] text-gray-500" title={item.catatan_review}>
                              {item.catatan_review}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-2">
                            <a
                              href={`/api/makalah/${item.id}/file`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={isEn ? "View PDF" : "Buka PDF"}
                              className="rounded-lg border border-blue-200 bg-blue-50 p-2 text-[#2563EB] hover:bg-blue-100"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            <a
                              href={`/api/makalah/${item.id}/file?download=1`}
                              title={isEn ? "Download PDF" : "Unduh PDF"}
                              className="rounded-lg border border-gray-200 bg-white p-2 text-[#062863] hover:bg-gray-50"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </a>
                            <button
                              onClick={() => openReview(item)}
                              className="rounded-lg bg-[#2563EB] px-3 py-2 text-[11px] font-bold text-white hover:bg-blue-700 cursor-pointer"
                            >
                              {isEn ? "Review" : "Periksa"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleSaveReview} className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-black text-[#172554]">
                  {isEn ? "Review Paper" : "Periksa Makalah"}
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-gray-500">{selected.judul}</p>
                <p className="text-[11px] text-gray-400">
                  {selected.nama_peserta} • {selected.judul_kegiatan}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <a
                href={`/api/makalah/${selected.id}/file`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-[#2563EB]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {isEn ? "Open PDF" : "Buka PDF"}
              </a>
              <a
                href={`/api/makalah/${selected.id}/file?download=1`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2 text-xs font-bold text-[#062863]"
              >
                <Download className="h-3.5 w-3.5" />
                {isEn ? "Download PDF" : "Unduh PDF"}
              </a>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172554]">
                {isEn ? "Review Status" : "Status Pemeriksaan"}
              </label>
              <select
                value={reviewStatus}
                onChange={(e) => setReviewStatus(e.target.value as MakalahStatus)}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs focus:border-[#2563EB] focus:outline-none"
              >
                <option value="menunggu_review">{isEn ? "Pending Review" : "Menunggu Pemeriksaan"}</option>
                <option value="diterima">{isEn ? "Accepted" : "Diterima"}</option>
                <option value="perlu_revisi">{isEn ? "Revision Required" : "Perlu Revisi"}</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#172554]">
                {reviewStatus === "perlu_revisi"
                  ? isEn ? "Revision Note (Required) *" : "Catatan Revisi (Wajib) *"
                  : isEn ? "Review Note (Optional)" : "Catatan Pemeriksaan (Opsional)"}
              </label>
              <textarea
                rows={4}
                maxLength={5000}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder={isEn ? "Write revision notes or feedback for presenter..." : "Tulis catatan revisi atau masukan untuk pemakalah..."}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-xs focus:border-[#2563EB] focus:outline-none"
              />
            </div>

            {modalError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700">
                {modalError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-bold text-gray-600 cursor-pointer"
              >
                {isEn ? "Cancel" : "Batal"}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
              >
                {saving
                  ? isEn ? "Saving..." : "Menyimpan..."
                  : isEn ? "Save Review" : "Simpan Hasil"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}