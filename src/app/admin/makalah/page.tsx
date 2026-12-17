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
} from "lucide-react";
import AdminSidebar from "@/components/AdminSidebar";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import { getAllKegiatan, type Kegiatan } from "@/lib/dataStore";
import type { Makalah, MakalahStatus, MakalahSummary } from "@/types/makalah";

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

export default function AdminMonitoringMakalahPage() {
  const { user } = useAuth("admin");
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

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsSidebarCollapsed(localStorage.getItem("uinova_admin_sidebar_collapsed") === "true");
      const handleToggle = () => {
        setIsSidebarCollapsed(localStorage.getItem("uinova_admin_sidebar_collapsed") === "true");
      };
      window.addEventListener("uinova_admin_sidebar_toggle", handleToggle);
      return () => window.removeEventListener("uinova_admin_sidebar_toggle", handleToggle);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [res, events] = await Promise.all([
        fetch("/api/makalah", { cache: "no-store" }),
        getAllKegiatan(),
      ]);
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(json?.error || (isEn ? "Failed to load paper monitoring data." : "Data monitoring makalah gagal dimuat."));
      }
      setList(Array.isArray(json?.data) ? json.data : []);
      if (json?.summary) setSummary(json.summary);
      setKegiatanList(events);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : isEn ? "Failed to load data." : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const recapByEvent = useMemo(() => {
    const conferenceEvents = kegiatanList.filter(
      (k) => k.pengumpulan_makalah || k.kategori.toLowerCase().includes("konferensi"),
    );
    return conferenceEvents.map((event) => {
      const papers = list.filter((m) => m.kegiatan_id === event.id);
      return {
        id: event.id,
        judul: event.judul,
        kategori: event.kategori,
        bukaMakalah: event.pengumpulan_makalah,
        total: papers.length,
        menunggu: papers.filter((p) => p.status_review === "menunggu_review").length,
        diterima: papers.filter((p) => p.status_review === "diterima").length,
        revisi: papers.filter((p) => p.status_review === "perlu_revisi").length,
      };
    });
  }, [kegiatanList, list]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((item) => {
      if (filterKegiatan && item.kegiatan_id !== filterKegiatan) return false;
      if (filterStatus && item.status_review !== filterStatus) return false;
      if (!q) return true;
      return (
        item.judul.toLowerCase().includes(q) ||
        (item.nama_peserta || "").toLowerCase().includes(q) ||
        (item.judul_kegiatan || "").toLowerCase().includes(q)
      );
    });
  }, [list, filterKegiatan, filterStatus, search]);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] font-sans text-[#0A2540]">
      <AdminSidebar activeTab="makalah" />

      <div className={`flex w-full flex-col transition-all duration-300 ${isSidebarCollapsed ? "lg:pl-20 pl-0" : "lg:pl-68 pl-0"}`}>
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white px-4 md:px-10 shadow-sm">
          <div className="ml-12 lg:ml-0">
            <h1 className="text-lg font-black text-[#172554] font-display">
              {isEn ? "Paper Monitoring" : "Monitoring Makalah Konferensi"}
            </h1>
            <p className="text-[11px] font-medium text-gray-500">
              {isEn ? "Overview of submitted papers across all conferences." : "Pantauan jumlah dan status makalah pada seluruh kegiatan konferensi."}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <div className="hidden sm:block text-right border-l border-gray-100 pl-4">
              <p className="text-xs font-bold text-[#062863]">{user?.nama || "Admin"}</p>
              <p className="text-[10px] font-semibold text-gray-400 uppercase">Admin</p>
            </div>
          </div>
        </header>

        <main className="p-4 md:p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-500">{isEn ? "Total Submissions" : "Total Makalah Masuk"}</p>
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

          {errorMsg && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <h2 className="text-sm font-black text-[#172554]">
                {isEn ? "Summary per Conference Event" : "Rekapitulasi per Kegiatan Konferensi"}
              </h2>
              <button
                onClick={() => void loadData()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-[11px] font-bold text-[#062863] hover:bg-gray-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {isEn ? "Refresh" : "Muat Ulang"}
              </button>
            </div>
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-slate-50 text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-bold">{isEn ? "Event" : "Kegiatan"}</th>
                  <th className="px-4 py-3 font-bold">{isEn ? "Paper Intake" : "Status Penerimaan"}</th>
                  <th className="px-4 py-3 font-bold text-center">{isEn ? "Total" : "Total"}</th>
                  <th className="px-4 py-3 font-bold text-center">{isEn ? "Pending" : "Menunggu"}</th>
                  <th className="px-4 py-3 font-bold text-center">{isEn ? "Accepted" : "Diterima"}</th>
                  <th className="px-4 py-3 font-bold text-center">{isEn ? "Revision" : "Revisi"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recapByEvent.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-gray-400">
                      {isEn ? "No conference events found." : "Belum ada kegiatan konferensi yang menerima makalah."}
                    </td>
                  </tr>
                ) : (
                  recapByEvent.map((ev) => (
                    <tr key={ev.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#172554]">{ev.judul}</p>
                        <p className="text-[11px] text-gray-400">{ev.kategori}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            ev.bukaMakalah ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {ev.bukaMakalah ? (isEn ? "Open" : "Dibuka") : (isEn ? "Closed" : "Tidak Aktif")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-black text-[#172554]">{ev.total}</td>
                      <td className="px-4 py-3.5 text-center font-bold text-blue-700">{ev.menunggu}</td>
                      <td className="px-4 py-3.5 text-center font-bold text-emerald-700">{ev.diterima}</td>
                      <td className="px-4 py-3.5 text-center font-bold text-amber-700">{ev.revisi}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:grid-cols-[1fr_220px_200px]">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isEn ? "Search title, presenter, or event..." : "Cari judul, pemakalah, atau kegiatan..."}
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
            </div>

            <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-sm">
              <table className="w-full min-w-[740px] text-left text-xs">
                <thead className="bg-[#062863] text-white">
                  <tr>
                    <th className="px-4 py-3.5 font-bold">{isEn ? "Event" : "Kegiatan"}</th>
                    <th className="px-4 py-3.5 font-bold">{isEn ? "Presenter" : "Pemakalah"}</th>
                    <th className="px-4 py-3.5 font-bold">{isEn ? "Paper Title" : "Judul Makalah"}</th>
                    <th className="px-4 py-3.5 font-bold">{isEn ? "Status & Reviewer" : "Status & Reviewer"}</th>
                    <th className="px-4 py-3.5 font-bold text-right">{isEn ? "Document" : "Dokumen"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                        {isEn ? "Loading papers..." : "Memuat daftar makalah..."}
                      </td>
                    </tr>
                  ) : filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-gray-400">
                        {isEn ? "No papers match the filter." : "Tidak ada data makalah."}
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((item) => {
                      const badge = getStatusBadge(item.status_review, isEn);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-semibold text-gray-800">{item.judul_kegiatan}</td>
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#172554]">{item.nama_peserta || "-"}</p>
                            <p className="text-[11px] text-gray-400">{item.email_peserta || ""}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-gray-900">{item.judul}</p>
                            <p className="text-[10px] text-gray-400">{item.nama_file}</p>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-block rounded-full border px-2.5 py-1 text-[11px] font-bold ${badge.className}`}>
                              {badge.label}
                            </span>
                            {item.nama_reviewer && (
                              <p className="mt-1 text-[10px] text-gray-500">
                                {isEn ? "By" : "Oleh"}: {item.nama_reviewer}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <a
                                href={`/api/makalah/${item.id}/file`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-[#2563EB] hover:bg-blue-100"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                {isEn ? "View" : "Lihat"}
                              </a>
                              <a
                                href={`/api/makalah/${item.id}/file?download=1`}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[11px] font-bold text-[#062863] hover:bg-gray-50"
                              >
                                <Download className="h-3.5 w-3.5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}