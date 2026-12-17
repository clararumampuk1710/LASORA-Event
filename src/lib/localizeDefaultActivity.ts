import type { Kegiatan } from "@/lib/dataStore";

type Translate = (key: string) => string;

const DEFAULT_ACTIVITY_KEYS: Record<string, { title: string; description: string }> = {
  "evt-001": { title: "seedTitle1", description: "seedDescription1" },
  "evt-002": { title: "seedTitle2", description: "seedDescription2" },
  "evt-003": { title: "seedTitle3", description: "seedDescription3" },
  "evt-004": { title: "seedTitle4", description: "seedDescription4" },
  "evt-005": { title: "seedTitle5", description: "seedDescription5" },
  "evt-006": { title: "seedTitle6", description: "seedDescription6" },
  "evt-007": { title: "seedTitle7", description: "seedDescription7" },
  "evt-008": { title: "seedTitle8", description: "seedDescription8" },
};

const CATEGORY_KEYS: Record<string, string> = {
  Seminar: "categorySeminar",
  Webinar: "categoryWebinar",
  Workshop: "categoryWorkshop",
  "Kuliah Umum": "categoryLecture",
};

export function localizeDefaultActivity<T extends Kegiatan>(activity: T, t: Translate): T {
  const keys = DEFAULT_ACTIVITY_KEYS[activity.id];
  if (!keys) return activity;

  const categoryKey = CATEGORY_KEYS[activity.kategori];
  const title = t(`pages.${keys.title}`);

  return {
    ...activity,
    judul: title,
    tema: activity.tema === activity.judul ? title : activity.tema,
    deskripsi: t(`pages.${keys.description}`),
    kategori: categoryKey ? t(`pages.${categoryKey}`) : activity.kategori,
  };
}
