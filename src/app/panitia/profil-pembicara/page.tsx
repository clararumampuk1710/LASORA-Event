
"use client";

import { useEffect, useRef, useState } from "react";
import PanitiaSidebar from "@/components/PanitiaSidebar";
import { useLanguage } from "@/context/LanguageContext";
import {
  getAllPembicara,
  createPembicara,
  updatePembicara,
  deletePembicara,
  type Pembicara,
} from "@/lib/dataStore";

export default function ProfilPembicaraPage() {
  const { t } = useLanguage();
  const [pembicara, setPembicara] = useState<Pembicara[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const photoInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    nama: "",
    foto_url: "",
    institusi: "",
    jabatan: "",
    bio: "",
  });

  const loadPembicara = async () => {
    try {
      setPembicara(await getAllPembicara());
    } catch (error) {
      alert(error instanceof Error ? error.message : t('pages.panitiaSpeakerLoadFailed'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void Promise.resolve().then(loadPembicara);
  }, []);

  const resetForm = () => {
    setForm({
      nama: "",
      foto_url: "",
      institusi: "",
      jabatan: "",
      bio: "",
    });
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!form.nama.trim()) {
      alert(t('pages.panitiaSpeakerRequired'));
      return;
    }

    try {
      if (editId) {
        await updatePembicara(editId, form);
        alert(t('pages.panitiaSpeakerUpdated'));
      } else {
        await createPembicara(form);
        alert(t('pages.panitiaSpeakerAdded'));
      }
      await loadPembicara();
      resetForm();
    } catch (error) {
      alert(error instanceof Error ? error.message : t('pages.panitiaSpeakerSaveFailed'));
    }
  };

  const handleEdit = (item: Pembicara) => {
    setForm({
      nama: item.nama,
      foto_url: item.foto_url || "",
      institusi: item.institusi || "",
      jabatan: item.jabatan || "",
      bio: item.bio || "",
    });

    setEditId(item.id);
    setShowForm(true);
  };

  const handlePhotoChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setPhotoError(t('pages.panitiaInvalidPhotoFormat'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError(t('pages.panitiaPhotoTooLarge'));
      return;
    }

    setUploadingPhoto(true);
    setPhotoError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "pembicara");
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const result: { data?: { url?: string }; error?: string } = await response.json();
      const photoUrl = result.data?.url;
      if (!response.ok || !photoUrl) {
        throw new Error(result.error || t('pages.panitiaPhotoUploadFailed'));
      }
      setForm((current) => ({ ...current, foto_url: photoUrl }));
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : t('pages.panitiaPhotoUploadFailed'));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleDelete = async (id: string) => {
    const yakin = confirm(t('pages.panitiaDeleteSpeakerConfirm'));

    if (!yakin) return;

    try {
      await deletePembicara(id);
      await loadPembicara();
      alert(t('pages.panitiaSpeakerDeleted'));
    } catch (error) {
      alert(error instanceof Error ? error.message : t('pages.panitiaSpeakerDeleteFailed'));
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <PanitiaSidebar activeTab="profil-pembicara" />

      <main className="ml-0 p-6 md:ml-64 md:p-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#062863]">
              {t('pages.panitiaSpeakersTitle')}
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              {t('pages.panitiaSpeakersDescription')}
            </p>
          </div>

          <button
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
            className="rounded-lg bg-[#062863] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0A397F]"
          >
            + {t('pages.panitiaAddSpeaker')}
          </button>
        </div>

        {showForm && (
          <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-lg font-bold text-[#062863]">
              {editId ? t('pages.panitiaEditSpeaker') : t('pages.panitiaAddSpeaker')}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t('pages.panitiaSpeakerName')} *
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={form.nama}
                  onChange={(e) =>
                    setForm({ ...form, nama: e.target.value })
                  }
                  className="w-full rounded-lg border p-3"
                  placeholder={t('pages.panitiaSpeakerNamePlaceholder')}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">{t('pages.panitiaSpeakerPhoto')}</label>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(event) => void handlePhotoChange(event)}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-4">
                  {form.foto_url ? (
                    <img src={form.foto_url} alt={t('pages.panitiaSpeakerPhoto')} className="h-20 w-20 rounded-lg object-cover" />
                  ) : null}
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    className="rounded-lg border border-[#062863] px-4 py-2 text-sm font-semibold text-[#062863] disabled:cursor-wait disabled:opacity-60"
                  >
                    {uploadingPhoto ? t('pages.panitiaUploadingPhoto') : form.foto_url ? t('pages.panitiaChangePhoto') : t('pages.panitiaUploadPhoto')}
                  </button>
                </div>
                {photoError && <p role="alert" className="mt-2 text-sm text-red-600">{photoError}</p>}
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t('pages.panitiaSpeakerInstitution')}
                </label>
                <input
                  type="text"
                  maxLength={200}
                  value={form.institusi}
                  onChange={(e) =>
                    setForm({ ...form, institusi: e.target.value })
                  }
                  className="w-full rounded-lg border p-3"
                  placeholder={t('pages.panitiaInstitutionPlaceholder')}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t('pages.panitiaSpeakerPosition')}
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={form.jabatan}
                  onChange={(e) =>
                    setForm({ ...form, jabatan: e.target.value })
                  }
                  className="w-full rounded-lg border p-3"
                  placeholder={t('pages.panitiaSpeakerPositionPlaceholder')}
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  {t('pages.panitiaSpeakerBiography')}
                </label>
                <textarea
                  maxLength={65000}
                  value={form.bio}
                  onChange={(e) =>
                    setForm({ ...form, bio: e.target.value })
                  }
                  className="w-full rounded-lg border p-3"
                  rows={4}
                  placeholder={t('pages.panitiaSpeakerBioPlaceholder')}
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={uploadingPhoto}
                  className="rounded-lg bg-[#062863] px-5 py-3 text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {editId ? t('profile.saveChanges') : t('pages.panitiaSpeakerSave')}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border px-5 py-3 text-gray-600"
                >
                  {t('pages.panitiaCancel')}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-bold text-[#062863]">
            {t('pages.panitiaSpeakerList')} ({pembicara.length})
          </h2>

          {loading ? (
            <div className="py-12 text-center text-gray-500">{t('pages.panitiaLoadingSpeakers')}</div>
          ) : pembicara.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              {t('pages.panitiaNoSpeakers')}
              <p className="mt-1 text-sm">
                {t('pages.panitiaAddSpeakerPrompt')}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pembicara.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-xl border p-4 md:flex-row md:items-start"
                >
                  {item.foto_url ? (
                    <img
                      src={item.foto_url}
                      alt={item.nama}
                      className="h-20 w-20 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                      {t('pages.panitiaNoPhoto')}
                    </div>
                  )}

                  <div className="flex-1">
                    <h3 className="font-bold text-[#062863]">
                      {item.nama}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {item.jabatan || t('pages.panitiaSpeakerPositionEmpty')}
                    </p>
                    <p className="text-sm text-gray-500">
                      {item.institusi || t('pages.panitiaSpeakerInstitutionEmpty')}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      {item.bio || t('pages.panitiaSpeakerBioEmpty')}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(item)}
                      className="rounded-lg border border-blue-200 px-4 py-2 text-sm text-blue-700"
                    >
                      {t('pages.panitiaEdit')}
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600"
                    >
                      {t('pages.panitiaDelete')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
