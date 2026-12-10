# Karaoke Vocal Mixer v2 (Ultra-Low Latency)

Pengolah vokal real-time berbasis **Web Audio API** yang dioptimasi untuk minim jeda (*low-latency*) sebagai pendamping tab **YouTube Karaoke**.

## Perbaikan Anti-Delay di Versi 2
1. **Direct Dry Bypass:** Jalur vokal utama melewati prosesor tanpa *lookahead buffer* kompresor sehingga suara keluar seketika.
2. **Raw Audio Input Default:** *Noise Suppression*, *Echo Cancellation*, dan *Auto-Gain* bawaan browser dimatikan secara default untuk menghindari antrean buffer WebRTC (+40–80 ms).
3. **Sinkronisasi Sample Rate 48kHz & `latencyHint: 0`:** Mengurangi beban *resampling* antara mikrofon dan kartu suara laptop.

## Tips Mengurangi Delay di Windows
- Matikan **Audio Enhancements** di *Settings > System > Sound > Properties* pada perangkat Speaker dan Mikrofon.
- Gunakan koneksi kabel (AUX 3.5mm / RCA) menuju sound system, hindari Bluetooth.
