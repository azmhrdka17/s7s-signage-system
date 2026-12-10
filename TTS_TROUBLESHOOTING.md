# 🔊 TTS (Text-to-Speech) Troubleshooting Guide

## 🐛 Masalah: Suara Tidak Keluar atau Hilang

### Gejala:
- ✅ Panggilan pertama: Suara keluar
- ❌ Panggilan kedua dst: Suara tidak keluar
- ❌ Atau suara tidak pernah keluar

---

## 🔍 Penyebab Umum

### 1. **Browser Autoplay Policy** (Paling Sering!)

Modern browser (Chrome, Firefox, Edge) **block autoplay** audio/video/speech tanpa user interaction.

**Ciri-ciri:**
- Console error: `"speech synthesis: not allowed"`
- Suara tidak keluar sama sekali
- Atau suara keluar sekali, lalu stop

**Solusi:**
User harus **klik/tap di halaman** minimal 1x sebelum TTS bisa jalan.

```javascript
// Sudah diperbaiki di SignagePlayer.tsx
// Auto-enable audio saat user klik/tap pertama kali
```

### 2. **Chrome speechSynthesis Bug**

Chrome punya bug known: speechSynthesis kadang stuck di state "paused".

**Issue:** https://bugs.chromium.org/p/chromium/issues/detail?id=679437

**Ciri-ciri:**
- `speechSynthesis.speaking = true` tapi tidak ada suara
- `speechSynthesis.paused = true` (stuck)

**Solusi:**
```javascript
// Sudah diperbaiki di tts.ts
// Auto-resume jika detect paused state
setInterval(() => {
  if (speechSynthesis.paused) {
    speechSynthesis.resume();
  }
}, 100);
```

### 3. **Multiple Calls Rapid Fire**

Kalau panggil TTS terlalu cepat berturut-turut, browser bisa block.

**Ciri-ciri:**
- Klik operator 2-3x cepat
- Hanya suara pertama keluar

**Solusi:**
```javascript
// Sudah diperbaiki
speechSynthesis.cancel(); // Cancel dulu
setTimeout(() => {
  speechSynthesis.speak(utterance); // Baru speak
}, 100);
```

### 4. **Network/Interrupted Error**

Kadang browser throw error "interrupted" atau "network".

**Solusi:**
```javascript
// Auto-retry jika error
utterance.onerror = (e) => {
  if (e.error === 'interrupted') {
    setTimeout(() => speak(utterance), 200);
  }
};
```

### 5. **Volume/Mute di Browser/OS**

Check volume system:
- 🔇 Browser tab di-mute?
- 🔇 OS volume = 0?
- 🔇 Headphone unplugged?

---

## ✅ Perbaikan yang Sudah Dilakukan

### 1. Enhanced Error Handling
```typescript
utterance.onerror = (event) => {
  console.error('❌ TTS Error:', event.error);
  
  // Auto-retry
  if (event.error === 'interrupted' || event.error === 'network') {
    setTimeout(() => {
      speechSynthesis.cancel();
      speechSynthesis.speak(utterance);
    }, 200);
  }
};
```

### 2. Chrome Bug Workaround
```typescript
// Check every 100ms dan force resume jika paused
const resumeInterval = setInterval(() => {
  if (speechSynthesis.paused) {
    speechSynthesis.resume();
  }
}, 100);
```

### 3. User Interaction Detection
```typescript
// Enable audio on first click/tap/keypress
document.addEventListener('click', enableAudio, { once: true });
document.addEventListener('touchstart', enableAudio, { once: true });
```

### 4. Logging untuk Debug
```typescript
utterance.onstart = () => console.log('🔊 TTS Started:', text);
utterance.onend = () => console.log('✅ TTS Finished');
utterance.onerror = (e) => console.error('❌ TTS Error:', e.error);
```

---

## 🧪 Cara Testing

### Test 1: Basic TTS
```
1. Buka Player: http://localhost:3002
2. Buka Console (F12)
3. PENTING: Klik di halaman (anywhere) untuk enable audio
4. Panggil antrian dari Operator
5. Cek console log:
   🔊 TTS Started: Nomor antrian A nol nol satu, silakan menuju ke Loket 1
   ✅ TTS Finished
```

### Test 2: Multiple Calls
```
1. Panggil antrian A001 → ✅ Suara keluar
2. Tunggu 2 detik
3. Panggil antrian A002 → ✅ Suara keluar
4. Tunggu 2 detik
5. Panggil antrian A003 → ✅ Suara keluar
```

### Test 3: Rapid Fire
```
1. Panggil A001
2. Langsung panggil A002 (tanpa tunggu)
3. Langsung panggil A003
Result: Semua harus keluar (dengan delay kecil)
```

### Test 4: After Long Idle
```
1. Buka Player
2. Tunggu 5 menit (idle)
3. Panggil antrian
Result: Suara harus keluar
```

---

## 🔧 Manual Testing di Browser Console

Buka Player → F12 → Console → Paste:

```javascript
// Test 1: Basic speak
const utterance = new SpeechSynthesisUtterance('Nomor antrian A nol nol satu');
utterance.lang = 'id-ID';
speechSynthesis.speak(utterance);

// Test 2: Check state
console.log('Speaking:', speechSynthesis.speaking);
console.log('Paused:', speechSynthesis.paused);
console.log('Pending:', speechSynthesis.pending);

// Test 3: Force resume
speechSynthesis.resume();

// Test 4: Cancel all
speechSynthesis.cancel();
```

---

## 🎯 Best Practices

### Untuk Admin/Operator:

1. **Selalu klik halaman Player minimal 1x** sebelum pakai
   - Bisa klik anywhere di halaman
   - Atau tekan spacebar
   - Ini enable audio permission

2. **Jangan rapid-fire panggil antrian**
   - Tunggu 1-2 detik antar panggilan
   - Biar TTS selesai dulu

3. **Check volume browser**
   - Right-click tab → Unmute
   - Volume slider di browser

4. **Refresh kalau stuck**
   - F5 atau Ctrl+R
   - Lalu klik halaman lagi

### Untuk Developer:

1. **Always use setTimeout** sebelum speak
   ```typescript
   setTimeout(() => speechSynthesis.speak(utterance), 100);
   ```

2. **Always cancel first**
   ```typescript
   speechSynthesis.cancel();
   ```

3. **Add error handlers**
   ```typescript
   utterance.onerror = handleError;
   ```

4. **Test di multiple browser**
   - Chrome (most issues)
   - Firefox (usually OK)
   - Edge (same as Chrome)
   - Safari (different API)

---

## 🌐 Browser Compatibility

| Browser | TTS Support | Known Issues |
|---------|-------------|--------------|
| Chrome 90+ | ✅ Full | Pause bug, autoplay block |
| Firefox 90+ | ✅ Full | Autoplay block |
| Edge 90+ | ✅ Full | Same as Chrome |
| Safari 14+ | ✅ Full | Different voices |
| Mobile Chrome | ⚠️ Limited | Autoplay very strict |
| Mobile Safari | ⚠️ Limited | Must user-initiated |

---

## 🚨 Emergency Fix (Jika Masih Tidak Berfungsi)

### Fix 1: Force Enable Audio

Tambahkan button "Enable Audio" di player:

```tsx
<button onClick={() => {
  speechSynthesis.cancel();
  const test = new SpeechSynthesisUtterance('Audio enabled');
  test.lang = 'id-ID';
  speechSynthesis.speak(test);
}}>
  🔊 Enable Audio
</button>
```

### Fix 2: Use Audio File Fallback

Kalau TTS tetap tidak berfungsi, gunakan audio file:

```typescript
// Buat audio file: a001.mp3, a002.mp3, etc
const audio = new Audio(`/sounds/${queueNumber}.mp3`);
audio.play();
```

### Fix 3: Reload Page

```typescript
// Auto-reload setiap 1 jam untuk clear stuck state
setTimeout(() => location.reload(), 3600000);
```

---

## 📊 Monitoring & Logging

Check console untuk debug:

```
Normal flow:
✅ User interacted - Audio enabled
🔊 TTS Started: Nomor antrian A nol nol satu...
✅ TTS Finished

Error flow:
❌ TTS Error: interrupted
🔄 Retrying TTS in 200ms...
🔊 TTS Started: Nomor antrian A nol nol satu...
✅ TTS Finished

Stuck flow:
⚠️ TTS was paused, force resuming...
✅ TTS Finished
```

---

## ✅ Checklist Troubleshooting

Jika suara tidak keluar:

- [ ] User sudah klik/tap di halaman minimal 1x?
- [ ] Console ada error? (F12)
- [ ] Volume browser/OS tidak mute?
- [ ] Test di browser lain (Firefox)?
- [ ] Refresh page (F5) lalu klik lagi?
- [ ] Coba manual test di console (lihat section di atas)
- [ ] Backend WebSocket connected? (cek console)
- [ ] Panggil antrian dari Operator berhasil? (cek highlight box)

---

## 📞 Support

**Docs terkait:**
- REALTIME_UPDATE.md - WebSocket troubleshooting
- CARA_MENJALANKAN.md - General usage

**Jika tetap tidak berfungsi:**
1. Screenshot console error
2. Test di incognito mode
3. Test di browser lain
4. Check browser version (update ke latest)

---

## 💡 Fun Fact

Chrome punya bug TTS ini **sejak 2017** dan masih belum fix sampai sekarang! 😅

Issue tracker: https://bugs.chromium.org/p/chromium/issues/detail?id=679437

Makanya kita perlu workaround dengan `resume()` interval.

---

**Status:** ✅ Fixed with enhanced error handling & retry mechanism

Sekarang TTS seharusnya lebih reliable! 🔊✨
