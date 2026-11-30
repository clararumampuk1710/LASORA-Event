const fs = require('fs');
const path = require('path');

const files = [
  // Admin
  "src/app/admin/dashboard/page.tsx",
  "src/app/admin/fakultas/page.tsx",
  "src/app/admin/notifikasi/page.tsx",
  "src/app/admin/pengguna/page.tsx",
  "src/app/admin/profil/page.tsx",
  "src/app/admin/statistik/page.tsx",
  "src/app/admin/verifikasi/page.tsx",
  // Mahasiswa
  "src/app/mahasiswa/dashboard/page.tsx",
  "src/app/mahasiswa/detail-seminar/[id]/page.tsx",
  "src/app/mahasiswa/event-saya/page.tsx",
  "src/app/mahasiswa/katalog/page.tsx",
  "src/app/mahasiswa/notifikasi/page.tsx",
  "src/app/mahasiswa/profil/page.tsx",
  "src/app/mahasiswa/sertifikat/page.tsx",
  // Panitia
  "src/app/panitia/absensi-qr/page.tsx",
  "src/app/panitia/data-absensi/page.tsx",
  "src/app/panitia/data-peserta/page.tsx",
  "src/app/panitia/kelola-seminar/page.tsx",
  "src/app/panitia/notifikasi/page.tsx",
  "src/app/panitia/profil/page.tsx",
  "src/app/panitia/sertifikat/page.tsx",
  "src/app/panitia/statistik/page.tsx",
  "src/app/panitia/tambah-seminar/page.tsx"
];

for (const file of files) {
  const fullPath = path.join(__dirname, file);
  if (!fs.existsSync(fullPath)) {
    console.log(`Skipping ${file} (not found)`);
    continue;
  }

  let content = fs.readFileSync(fullPath, 'utf8');

  // 1. Remove `loading` from useAuth
  content = content.replace(/const \{ user, loading, logout \} = useAuth/g, 'const { user, logout } = useAuth');
  content = content.replace(/const \{ user, loading, setUser \} = useAuth/g, 'const { user, setUser } = useAuth');
  content = content.replace(/const \{ user, loading \} = useAuth/g, 'const { user } = useAuth');

  // 2. Remove `dataLoading` state
  content = content.replace(/const \[dataLoading, setDataLoading\] = useState\(true\);\n?/g, '');
  
  // 3. Remove `setDataLoading(false);`
  content = content.replace(/setDataLoading\(false\);\n?/g, '');

  // 4. Remove the loading block. We will use a regex that matches `if (loading...` up to the closing `  }`
  // Since the blocks are fairly uniform, we can match:
  // if (loading...) {
  //   return (
  //     <div ...>
  //       ...
  //     </div>
  //   );
  // }
  
  const loadingBlockRegex = /^[ \t]*if\s*\((loading|loading\s*\|\|\s*dataLoading|dataLoading)\)\s*\{\s*return\s*\([\s\S]*?<\/[a-zA-Z]+>\s*\);\s*\}[ \t]*\n/m;
  
  // Also try to match blocks that might not have a wrapper tag at the very end but end with `);` and `}`
  const blockRegex2 = /^[ \t]*if\s*\((loading|loading\s*\|\|\s*dataLoading|dataLoading)\)\s*\{\s*return\s*\([\s\S]*?\);\s*\}[ \t]*\n/m;

  if (blockRegex2.test(content)) {
    content = content.replace(blockRegex2, '');
    console.log(`Modified ${file}`);
    fs.writeFileSync(fullPath, content);
  } else {
    console.log(`Could not find loading block in ${file}`);
    // Just save anyway because useAuth might have been modified
    fs.writeFileSync(fullPath, content);
  }
}

console.log("Done");
