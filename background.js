const COOLDOWN_MS = 15000; // 15 detik
const recentDownloads = new Map(); // Menyimpan pasangan { url -> timestamp }

chrome.downloads.onCreated.addListener((item) => {
  const now = Date.now();
  const key = item.finalUrl || item.url;

  // 1. Bersihkan entri lama yang sudah lewat cooldown
  for (const [url, timestamp] of recentDownloads.entries()) {
    if (now - timestamp > COOLDOWN_MS) {
      recentDownloads.delete(url);
    }
  }

  // 2. Cek apakah URL sudah baru saja di-download
  if (recentDownloads.has(key)) {
    chrome.downloads.cancel(item.id, () => {
      chrome.downloads.erase({ id: item.id });
    });
    console.log("[DIBATALKAN] Duplikat terdeteksi:", key);
    return;
  }

  // 3. Jika aman, simpan ke Map
  recentDownloads.set(key, now);
});