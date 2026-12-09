import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen bg-[#FAF8F5] items-center justify-center flex-col text-center p-6">
      <div className="text-9xl font-black text-[#062863]/10 tracking-widest font-display">404</div>
      <h1 className="text-2xl font-bold text-[#062863] mt-4 font-display">Halaman Tidak Ditemukan</h1>
      <p className="text-gray-400 text-sm mt-2 max-w-md leading-relaxed">
        Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan ke alamat lain.
      </p>
      <Link
        href="/"
        className="mt-8 bg-[#062863] text-white px-6 py-3 rounded-full text-xs font-bold tracking-wider hover:bg-[#1B2D5B] transition-all shadow-md shadow-[#062863]/10"
      >
        KEMBALI KE BERANDA
      </Link>
    </div>
  );
}
