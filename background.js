const COOLDOWN_MS = 15000; // 15 detik
const STORAGE_KEY = "recentDownloads";
const NOTIFICATION_ICON_URL = chrome.runtime.getURL("icon.png");

// Antrean agar event onCreated yang berdekatan tidak saling menimpa state.
let processingQueue = Promise.resolve();

chrome.downloads.onCreated.addListener((item) => {
  processingQueue = processingQueue
    .then(() => handleDownloadCreated(item))
    .catch((error) => {
      console.error(
        "[GAGAL] Memproses download, downloadId:",
        item.id,
        "status:",
        error?.message || error
      );
    });
});

async function handleDownloadCreated(item) {
  const result = await chrome.storage.session.get(STORAGE_KEY);
  const stored = result[STORAGE_KEY];
  const recentDownloads =
    stored && typeof stored === "object" && !Array.isArray(stored)
      ? { ...stored }
      : {};
  const now = Date.now();

  // 1. Bersihkan entri lama yang sudah lewat cooldown
  for (const [url, timestamp] of Object.entries(recentDownloads)) {
    if (now - timestamp > COOLDOWN_MS) {
      delete recentDownloads[url];
    }
  }

  const key = item.finalUrl || item.url;
  if (!key) {
    await chrome.storage.session.set({ [STORAGE_KEY]: recentDownloads });
    console.warn("[DILEWATI] Download tanpa URL, downloadId:", item.id);
    return;
  }

  // 2. Cek apakah URL sudah baru saja di-download
  const isDuplicate = Object.prototype.hasOwnProperty.call(recentDownloads, key);
  if (!isDuplicate) {
    recentDownloads[key] = now;
  }

  // Simpan juga hasil pembersihan, termasuk saat unduhan terdeteksi duplikat.
  const saveState = chrome.storage.session.set({ [STORAGE_KEY]: recentDownloads });

  if (isDuplicate) {
    await Promise.all([saveState, cancelDuplicate(item.id)]);
  } else {
    await saveState;
  }
}

function cancelDuplicate(downloadId) {
  return new Promise((resolve) => {
    chrome.downloads.cancel(downloadId, () => {
      const cancelError = chrome.runtime.lastError;
      if (cancelError) {
        console.warn(
          "[GAGAL] Membatalkan download duplikat, downloadId:",
          downloadId,
          "status:",
          cancelError.message
        );
        resolve();
        return;
      }

      console.log("[DIBATALKAN] Download duplikat, downloadId:", downloadId);

      chrome.downloads.erase({ id: downloadId }, () => {
        const eraseError = chrome.runtime.lastError;
        if (eraseError) {
          console.warn(
            "[GAGAL] Menghapus riwayat download, downloadId:",
            downloadId,
            "status:",
            eraseError.message
          );
        } else {
          console.log("[DIHAPUS] Riwayat download duplikat, downloadId:", downloadId);
        }
      });

      showDuplicateNotification(downloadId, resolve);
    });
  });
}

function showDuplicateNotification(downloadId, onDone) {
  chrome.notifications.create(
    {
      type: "basic",
      iconUrl: NOTIFICATION_ICON_URL,
      title: "Unduhan Duplikat Dibatalkan",
      message:
        "Unduhan yang sama terdeteksi dalam 15 detik terakhir dan telah dibatalkan.",
      priority: 2,
      requireInteraction: false,
    },
    (notificationId) => {
      const notificationError = chrome.runtime.lastError;
      if (notificationError) {
        console.warn(
          "[GAGAL] Menampilkan notifikasi, downloadId:",
          downloadId,
          "status:",
          notificationError.message
        );
      } else {
        console.log(
          "[NOTIFIKASI] Ditampilkan, downloadId:",
          downloadId,
          "notificationId:",
          notificationId
        );
      }
      onDone();
    }
  );
}
