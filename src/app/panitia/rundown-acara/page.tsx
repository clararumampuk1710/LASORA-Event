"use client";

import { useEffect, useState } from "react";
import PanitiaSidebar from "@/components/PanitiaSidebar";
import { useLanguage } from "@/context/LanguageContext";
import {
  getAllKegiatan,
  getAllPembicara,
  getRundownByKegiatan,
  createRundownSesi,
  updateRundownSesi,
  deleteRundownSesi,
  type Kegiatan,
  type Pembicara,
  type RundownSesi,
} from "@/lib/dataStore";

const emptyForm = {
  judul: "",
  tanggal: "",
  waktu_mulai: "",
  waktu_selesai: "",
  urutan: 1,
  pembicara_id: "",
  moderator: "",
};

export default function RundownAcaraPage() {
  const { t } = useLanguage();
  const [kegiatan, setKegiatan] = useState<Kegiatan[]>([]);
  const [pembicara, setPembicara] = useState<Pembicara[]>([]);
  const [rundown, setRundown] = useState<RundownSesi[]>([]);
  const [kegiatanId, setKegiatanId] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    void (async () => {
      try {
        const [daftar, speakers] = await Promise.all([getAllKegiatan(), getAllPembicara()]);
        setKegiatan(daftar);
        setPembicara(speakers);
        if (daftar.length > 0) {
          const rundownList = await Promise.all(
            daftar.map(async (item) => ({
              id: item.id,
              sessions: await getRundownByKegiatan(item.id),
            })),
          );
          const withSessions = rundownList.find((item) => item.sessions.length > 0);
          const selected = withSessions || rundownList[0];
          setKegiatanId(selected.id);
          setRundown(selected.sessions);
        }
      } catch (error) {
        alert(error instanceof Error ? error.message : t('pages.panitiaRundownLoadFailed'));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditId(null);
    setShowForm(false);
  };

  const submitSesi = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!kegiatanId) {
      alert(t('pages.panitiaSelectEventRequired'));
      return;
    }

    const payload = {
      kegiatan_id: kegiatanId,
      judul: form.judul,
      tanggal: form.tanggal,
      waktu_mulai: form.waktu_mulai,
      waktu_selesai: form.waktu_selesai,
      urutan: Number(form.urutan),
      pembicara_id: form.pembicara_id || null,
      moderator: form.moderator,
    };

    setSaving(true);
    try {
      if (editId) await updateRundownSesi(editId, payload);
      else await createRundownSesi(payload);
      setRundown(await getRundownByKegiatan(kegiatanId));
      resetForm();
    } catch (error) {
      alert(error instanceof Error ? error.message : t('pages.panitiaSessionSaveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const editSesi = (sesi: RundownSesi) => {
    setKegiatanId(sesi.kegiatan_id);
    setForm({
      judul: sesi.judul,
      tanggal: sesi.tanggal,
      waktu_mulai: sesi.waktu_mulai,
      waktu_selesai: sesi.waktu_selesai,
      urutan: sesi.urutan,
      pembicara_id: sesi.pembicara_id || "",
      moderator: sesi.moderator,
    });
    setEditId(sesi.id);
    setShowForm(true);
  };

  const hapusSesi = async (id: string) => {
    if (!confirm(t('pages.panitiaDeleteSessionConfirm'))) return;
    try {
      await deleteRundownSesi(id);
      setRundown(await getRundownByKegiatan(kegiatanId));
    } catch (error) {
      alert(error instanceof Error ? error.message : t('pages.panitiaSessionDeleteFailed'));
    }
  };

  const selectedKegiatan = kegiatan.find((item) => item.id === kegiatanId);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PanitiaSidebar activeTab="rundown-acara" />
      <main className="ml-0 p-6 md:ml-64 md:p-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#172554]">{t('pages.panitiaRundownTitle')}</h1>
            <p className="mt-2 text-sm text-gray-500">{t('pages.panitiaRundownDescription')}</p>
          </div>
          <button
            disabled={!kegiatanId}
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="rounded-lg bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
          >
            + {t('pages.panitiaAddSession')}
          </button>
        </div>

        <div className="mb-6 rounded-xl border bg-white p-5">
          <label className="mb-2 block text-sm font-semibold text-[#172554]">{t('pages.panitiaChooseEvent')}</label>
          <select
            value={kegiatanId}
            onChange={(event) => {
              setKegiatanId(event.target.value);
              setRundown([]);
              void getRundownByKegiatan(event.target.value)
                .then(setRundown)
                .catch((error: unknown) => alert(
                  error instanceof Error ? error.message : t('pages.panitiaRundownLoadFailed'),
                ));
            }}
            className="w-full rounded-lg border p-3"
          >
            {kegiatan.map((item) => (
              <option key={item.id} value={item.id}>{item.judul}</option>
            ))}
          </select>
        </div>

        {showForm && (
          <form onSubmit={submitSesi} className="mb-8 rounded-xl bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[#172554]">
              {editId ? t('pages.panitiaEditSession') : t('pages.panitiaAddSession')}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1 text-sm font-medium">
                {t('pages.panitiaSessionTitle')} *
                <input required maxLength={255} value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} className="w-full rounded-lg border p-3" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                {t('pages.panitiaDate')} *
                <input required type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} className="w-full rounded-lg border p-3" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                {t('pages.panitiaStartTime')} *
                <input required type="time" value={form.waktu_mulai} onChange={(e) => setForm({ ...form, waktu_mulai: e.target.value })} className="w-full rounded-lg border p-3" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                {t('pages.panitiaEndTime')} *
                <input required type="time" value={form.waktu_selesai} onChange={(e) => setForm({ ...form, waktu_selesai: e.target.value })} className="w-full rounded-lg border p-3" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                {t('pages.panitiaSessionOrder')}
                <input required type="number" min={1} max={4294967295} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: Number(e.target.value) })} className="w-full rounded-lg border p-3" />
              </label>
              <label className="space-y-1 text-sm font-medium">
                {t('pages.panitiaSpeaker')}
                <select value={form.pembicara_id} onChange={(e) => setForm({ ...form, pembicara_id: e.target.value })} className="w-full rounded-lg border p-3">
                  <option value="">{t('pages.panitiaChooseSpeaker')}</option>
                  {pembicara.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm font-medium md:col-span-2">
                {t('pages.panitiaModerator')}
                <input maxLength={150} value={form.moderator} onChange={(e) => setForm({ ...form, moderator: e.target.value })} className="w-full rounded-lg border p-3" placeholder={t('pages.panitiaModeratorPlaceholder')} />
              </label>
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="rounded-lg bg-[#2563EB] px-5 py-3 text-white disabled:opacity-50">
                {saving ? t('common.saving') : t('pages.panitiaSaveSession')}
              </button>
              <button type="button" onClick={resetForm} className="rounded-lg border px-5 py-3 text-gray-600">{t('pages.panitiaCancel')}</button>
            </div>
          </form>
        )}

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-bold text-[#172554]">
            {t('pages.panitiaSessions')} {selectedKegiatan?.judul ? `- ${selectedKegiatan.judul}` : ""}
          </h2>
          {loading ? (
            <p className="py-10 text-center text-sm text-gray-500">{t('pages.panitiaRundownLoading')}</p>
          ) : !kegiatanId ? (
            <p className="py-10 text-center text-sm text-gray-500">{t('pages.panitiaRundownEmptyEvents')}</p>
          ) : rundown.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500">{t('pages.panitiaNoRundown')}</p>
          ) : (
            <div className="space-y-3">
              {rundown.map((sesi) => {
                const narasumber = pembicara.find((item) => item.id === sesi.pembicara_id);
                return (
                  <div key={sesi.id} className="grid gap-3 rounded-xl border p-4 md:grid-cols-[70px_1fr_auto] md:items-center">
                    <div className="text-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#93C5FD]/40 font-bold text-[#172554]">{sesi.urutan}</span>
                    </div>
                    <div>
                      <h3 className="font-bold text-[#172554]">{sesi.judul}</h3>
                      <p className="text-sm text-gray-600">{sesi.tanggal} • {sesi.waktu_mulai}–{sesi.waktu_selesai}</p>
                      <p className="text-sm text-gray-500">{t('pages.panitiaSpeakerLabel')} {narasumber?.nama || t('pages.panitiaSpeakerNotSelected')} • {t('pages.panitiaModeratorLabel')} {sesi.moderator || "-"}</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => editSesi(sesi)} className="rounded-lg border border-blue-200 px-4 py-2 text-sm text-blue-700">{t('pages.panitiaEdit')}</button>
                      <button onClick={() => hapusSesi(sesi.id)} className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600">{t('pages.panitiaDelete')}</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
