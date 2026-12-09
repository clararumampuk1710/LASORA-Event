'use client';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useParams } from 'next/navigation';

export default function DetailVerifikasiPage() {
  const params = useParams();
  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 bg-[#EEF2FF] rounded-2xl flex items-center justify-center mx-auto">
          <span className="text-2xl">📋</span>
        </div>
        <h1 className="text-2xl font-bold text-[#062863] font-display">Detail Verifikasi #{params.id}</h1>
        <p className="text-gray-400 text-sm">Halaman ini sedang dalam pengembangan.</p>
        <Link href="/admin/verifikasi" className="inline-flex items-center gap-2 text-[#062863] text-sm font-bold hover:underline">
          <ArrowLeft className="w-4 h-4" /> Kembali ke Verifikasi
        </Link>
      </div>
    </div>
  );
}
