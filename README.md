# Karaoke Vocal Mixer (Web App Pendamping YouTube Karaoke)

Aplikasi web pengolah vokal *real-time* berbasis **Web Audio API** yang dirancang untuk dibuka berdampingan dengan tab **YouTube Karaoke**. Suara dari mikrofon laptop maupun mikrofon eksternal diolah dengan efek gema ruangan (*Reverb*), *Echo*, dan *EQ*, lalu digabungkan ke output audio utama laptop untuk disambungkan ke *sound system*.

## Fitur Utama
- **Pemilih Mikrofon (Laptop & Eksternal):** Mendukung mikrofon internal laptop maupun mic USB / jack eksternal.
- **Volume Utama Mic (0% – 250%) + Limiter:** Menyeimbangkan keras suara vokal dengan musik YouTube tanpa pecah (*clipping*).
- **Gema Ruangan (*Reverb*) Akustik:** Pilihan suasana **Studio Kamar**, **Aula Konser**, **Di dalam Gereja** (gema megah & panjang), dan **Di Lembah** (pantulan luas).
- **Efek *Echo* Penyanyi:** Pengaturan volume echo, jeda pantulan (*delay* ms), dan panjang ulangan (*feedback*).
- **Preset Instan & EQ Vokal:** Preset sekali klik (*Karaoke Pop*, *Gema Gereja*, *Gema Lembah*, *Panggung Konser*, *Suara Asli*) serta pengaturan *Bass* & *Treble*.
- **Tombol Mute Cepat (Pintasan `M`):** Mematikan suara mic seketika saat jeda lagu untuk mencegah dengung (*feedback*) pada speaker besar.

## Cara Menjalankan di Lokal
1. Ekstrak seluruh file dari ZIP ini ke dalam satu folder.
2. Buka folder tersebut di **VS Code** lalu klik **Go Live** (*Live Server*), atau jalankan perintah berikut di terminal:
   ```bash
   npx serve .
   ```
3. Buka alamat `http://localhost:...` yang muncul di browser.

## Cara Upload ke GitHub & Deploy ke Vercel
1. Buat repositori baru di **GitHub**, lalu upload seluruh file (`index.html`, `style.css`, `app.js`, `README.md`) ke branch utama.
2. Masuk ke **Vercel**, pilih **Add New Project**, pilih repositori GitHub tersebut, lalu klik **Deploy**.
