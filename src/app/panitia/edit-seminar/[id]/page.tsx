"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import PanitiaSidebar from "@/components/PanitiaSidebar";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/context/LanguageContext";
import { getKegiatanById, updateKegiatan } from "@/lib/dataStore";

const KATEGORI = [
  "Seminar",
  "Workshop",
  "Webinar",
  "Konferensi",
];

export default function EditSeminarPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  useAuth("panitia");
  const { t } = useLanguage();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [form, setForm] = useState({
    judul: "",
    tema: "",
    deskripsi: "",
    kategori: KATEGORI[0],
    fakultas: "",
    program_studi: "",
    tanggal: "",
    jam: "",
    lokasi: "",
    biaya_pendaftaran: "0",
    kuota: "100",
    image_url: "",
    pengumpulan_makalah: false,
    is_draft: false,
  });

  useEffect(() => {
    let active = true;
    void getKegiatanById(id)
      .then((kegiatan) => {
        if (!active) return;
        if (!kegiatan) {
          setErrorMsg(t('pages.seminarMissing'));
          return;
        }
        setForm({
          judul: kegiatan.judul,
          tema: kegiatan.tema,
          deskripsi: kegiatan.deskripsi,
          kategori: ["Seminar Nasional", "Seminar Internasional"].includes(kegiatan.kategori)
            ? "Seminar"
            : kegiatan.kategori,
          fakultas: kegiatan.fakultas,
          program_studi: kegiatan.program_studi,
          tanggal: kegiatan.tanggal,
          jam: kegiatan.jam,
          lokasi: kegiatan.lokasi,
          biaya_pendaftaran: String(kegiatan.biaya_pendaftaran),
          kuota: String(kegiatan.kuota),
          image_url: kegiatan.image_url,
          pengumpulan_makalah: kegiatan.pengumpulan_makalah,
          is_draft: kegiatan.is_draft,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErrorMsg(error instanceof Error ? error.message : t('pages.panitiaEventLoadFailed'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmit = async (isDraft: boolean, event?: React.FormEvent) => {
    event?.preventDefault();
    if (!form.judul.trim() || !form.tanggal || !form.jam) {
      setErrorMsg(t('pages.panitiaRequiredEventFields'));
      return;
    }

    setSaving(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await updateKegiatan(id, {
        ...form,
        biaya_pendaftaran: Number(form.biaya_pendaftaran),
        kuota: Number(form.kuota),
        is_draft: isDraft,
      });
      setSuccessMsg(isDraft ? t('pages.panitiaDraftUpdated') : t('pages.panitiaChangesSaved'));
      setTimeout(() => router.push("/panitia/kelola-seminar"), 1200);
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : t('pages.panitiaChangesSaveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const setField = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5] font-sans text-[#0A2540]">
      <PanitiaSidebar activeTab="kelola" />
      <main className="ml-0 p-6 md:ml-64 md:p-10">
        <div className="mx-auto max-w-4xl">
          <button
            type="button"
            onClick={() => router.push("/panitia/kelola-seminar")}
            className="mb-6 text-sm font-semibold text-[#062863] hover:underline"
          >
            ← {t('pages.panitiaBackToManageEvents')}
          </button>
          <h1 className="text-2xl font-bold text-[#062863]">{t('pages.panitiaEditEventTitle')}</h1>
          <p className="mb-6 mt-2 text-sm text-gray-500">
            {t('pages.panitiaEditEventDescription')}
          </p>

          {errorMsg && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {successMsg}
            </div>
          )}

          {loading ? (
            <div className="rounded-xl bg-white p-8 text-center text-sm text-gray-500">
              {t('pages.panitiaLoadingEvents')}
            </div>
          ) : (
            <form
              onSubmit={(event) => void handleSubmit(false, event)}
              className="space-y-6 rounded-2xl bg-white p-6 shadow-sm md:p-8"
            >
              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaEventName')} *
                  <input
                    required
                    maxLength={255}
                    value={form.judul}
                    onChange={(event) => setField("judul", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaEventTheme')}
                  <input
                    maxLength={255}
                    value={form.tema}
                    onChange={(event) => setField("tema", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaCategory')} *
                  <select
                    value={form.kategori}
                    onChange={(event) => setField("kategori", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  >
                    {KATEGORI.map((kategori) => (
                      <option key={kategori} value={kategori}>
                        {kategori === 'Seminar' ? t('pages.categorySeminar') : kategori === 'Workshop' ? t('pages.categoryWorkshop') : kategori === 'Webinar' ? t('pages.categoryWebinar') : t('pages.categoryConference')}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaFaculty')} *
                  <input
                    required
                    maxLength={150}
                    value={form.fakultas}
                    onChange={(event) => setField("fakultas", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaStudyProgram')}
                  <input
                    maxLength={150}
                    value={form.program_studi}
                    onChange={(event) => setField("program_studi", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaDate')} *
                  <input
                    required
                    type="date"
                    value={form.tanggal}
                    onChange={(event) => setField("tanggal", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaStartTime')} *
                  <input
                    required
                    type="time"
                    value={form.jam}
                    onChange={(event) => setField("jam", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaLocation')}
                  <input
                    maxLength={255}
                    value={form.lokasi}
                    onChange={(event) => setField("lokasi", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaParticipantQuota')}
                  <input
                    required
                    type="number"
                    min={1}
                    value={form.kuota}
                    onChange={(event) => setField("kuota", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
                <label className="space-y-2 text-sm font-semibold text-[#062863]">
                  {t('pages.panitiaRegistrationFee')}
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.biaya_pendaftaran}
                    onChange={(event) => setField("biaya_pendaftaran", event.target.value)}
                    className="w-full rounded-lg border p-3 text-gray-800"
                  />
                </label>
              </div>

              <label className="block space-y-2 text-sm font-semibold text-[#062863]">
                {t('pages.panitiaEventDescription')}
                <textarea
                  rows={5}
                  value={form.deskripsi}
                  onChange={(event) => setField("deskripsi", event.target.value)}
                  className="w-full rounded-lg border p-3 text-gray-800"
                />
              </label>

              <label className="block space-y-2 text-sm font-semibold text-[#062863]">
                {t('pages.panitiaPosterImageLink')}
                <input
                  type="text"
                  value={form.image_url}
                  onChange={(event) => setField("image_url", event.target.value)}
                  className="w-full rounded-lg border p-3 text-gray-800"
                />
              </label>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.pengumpulan_makalah}
                  onChange={(event) => setField("pengumpulan_makalah", event.target.checked)}
                />
                {t('pages.panitiaOpenPaperSubmission')}
              </label>

              <p className="rounded-lg bg-blue-50 p-3 text-sm text-[#062863]">
                {t('pages.panitiaRundownSpeakerNote')}
              </p>

              <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmit(true)}
                  className="rounded-lg border px-5 py-3 text-sm font-semibold text-[#062863] disabled:opacity-50"
                >
                  {t('pages.panitiaSaveDraft')}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#062863] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? t('common.saving') : t('profile.saveChanges')}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
