import { NextResponse } from "next/server";
import { AuthError, registerUser } from "@/lib/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Data pendaftaran tidak valid." }, { status: 400 });
  }

  const values = body as Record<string, unknown>;
  const role = values.role;
  const isPanitia = role === "panitia";

  if (
    typeof values.email !== "string" ||
    typeof values.password !== "string" ||
    typeof values.nama !== "string" ||
    typeof values.nim !== "string" ||
    typeof values.noTelepon !== "string" ||
    typeof values.fakultas !== "string" ||
    typeof values.programStudi !== "string" ||
    (role !== "mahasiswa" && role !== "panitia")
  ) {
    return NextResponse.json({ error: "Lengkapi data pendaftaran dengan benar." }, { status: 400 });
  }

  try {
    await registerUser({
      email: values.email,
      password: values.password,
      nama: values.nama,
      nim: isPanitia ? undefined : values.nim,
      nip: isPanitia ? values.nim : undefined,
      noTelepon: values.noTelepon,
      fakultas: values.fakultas,
      programStudi: isPanitia ? undefined : values.programStudi,
      unitOrganisasi: isPanitia ? values.programStudi : undefined,
      role,
      avatarUrl: typeof values.avatarUrl === "string" ? values.avatarUrl : undefined,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ER_DUP_ENTRY"
    ) {
      return NextResponse.json(
        { error: "Email atau nomor identitas tersebut sudah terdaftar." },
        { status: 409 },
      );
    }

    console.error("MySQL registration error:", error);
    return NextResponse.json(
      { error: "Pendaftaran gagal karena terjadi kesalahan server." },
      { status: 500 },
    );
  }
}
