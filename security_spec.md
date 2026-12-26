# Security Specification — SIM-Kesiswaan SMAMUHI

## 1. Data Invariants
1. Hanya pengguna Google terverifikasi (`email_verified == true`) yang terdaftar sebagai staf aktif (`admin`, `guru_piket`, `wali_kelas`, `guru_bk`) yang dapat membaca atau menulis data kesiswaan.
2. Akun admin utama yang di-bootstrap adalah `smamuhi163@gmail.com` dengan verifikasi email wajib (`email_verified == true`).
3. Pengguna baru yang belum diaktifkan hanya dapat membuat profilnya sendiri dengan `role: 'pending'` dan tidak dapat menaikkan peran sendiri.
4. Data kontak pribadi wali murid (`parentPhone`, `parentAddress`) dipisahkan di `/students/{studentId}/private/guardian` dan tidak pernah disimpan di dokumen publik `/students/{studentId}`.
5. Setiap kejadian (`/incidents/{incidentId}`) dan log absensi (`/attendanceLogs/{logId}`) wajib mengacu pada `studentId` yang benar-benar ada di `/students/{studentId}`, serta menyertakan `reporterUid == request.auth.uid`.
6. Field `createdAt` dan `reporterUid` / `createdBy` bersifat imutabel setelah pembuatan.
7. Seluruh `timestamp` (`createdAt`, `updatedAt`) wajib menggunakan `request.time`.
8. Tidak ada field bayangan (*shadow fields*) yang lolos berkat `hasAll` dan `hasOnly`.

## 2. "Dirty Dozen" Attack Payloads (Wajib PERMISSION_DENIED)
1. **Unverified Admin Spoof**: `{ email: "smamuhi163@gmail.com", email_verified: false }` membaca `/students`.
2. **Self-Role Escalation**: User biasa membuat `/users/{uid}` dengan `{ role: "admin" }`.
3. **Self-Role Modification**: Staf `guru_piket` mengubah `role` sendiri menjadi `"admin"` lewat `update`.
4. **Shadow Field Injection**: Membuat `/students/stu1` dengan field ekstra `{ isVerified: true }`.
5. **ID Poisoning**: Membuat `/students/a*b$c!...` (karakter ilegal / panjang > 128).
6. **Negative Points Poisoning**: Membuat `/incidents/inc1` dengan `{ points: -50 }`.
7. **Orphan Incident**: Membuat `/incidents/inc2` dengan `studentId: "tidak_ada"`.
8. **Impersonation Reporter**: Membuat `/incidents/inc3` dengan `reporterUid: "uid_orang_lain"`.
9. **Pending User PII Leak**: User dengan `role: "pending"` membaca `/students/stu1/private/guardian`.
10. **Non-Admin Settings Tamper**: `guru_piket` mengubah `sp1Threshold` di `/schoolSettings/main`.
11. **Terminal State Bypass**: `guru_piket` mengubah `/followUps/fu1` yang sudah berstatus `"selesai"`.
12. **Client Timestamp Forgery**: Membuat `/incidents/inc4` dengan `createdAt` tahun 2020 bukan `request.time`.
