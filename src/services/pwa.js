/**
 * PWA & Service Worker manager for English-Khmer Dictionary
 * Handles offline caching, installation prompt (Android / Desktop),
 * and iOS "Add to Home Screen" instructions.
 */
(function () {
  'use strict';

  let deferredPrompt = null;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!refreshing) {
        refreshing = true;
        window.location.reload();
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js')
        .then((reg) => {
          console.log('[PWA] Service Worker registered with scope:', reg.scope);

          // Force check for updates immediately
          reg.update().catch(() => {});

          // Check for updates when tab or app becomes visible
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
              reg.update().catch(() => {});
            }
          });

          // Check for SW updates
          reg.onupdatefound = () => {
            const installing = reg.installing;
            installing.onstatechange = () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('[PWA] New version available, activating...');
                if (installing) {
                  installing.postMessage({ type: 'SKIP_WAITING' });
                }
                showUpdateNotification();
              }
            };
          };
        })
        .catch((err) => {
          console.warn('[PWA] Service Worker registration failed:', err);
        });
    });
  }

  function showUpdateNotification() {
    let banner = document.getElementById('pwa-update-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'pwa-update-banner';
      banner.className = 'pwa-update-banner';
      banner.innerHTML = `
        <span class="pwa-update-text">🎉 មានកំណែថ្មី <strong>v2.5.0</strong> (បន្ថែម 1,000 កិរិយាសព្ទ & 472 ពាក្យន័យដូច/ផ្ទុយ)!</span>
        <button type="button" class="btn-update-now" onclick="window.KD.forceUpdate()">ចុច Update ភ្លាមៗ</button>
      `;
      document.body.prepend(banner);
    }
  }

  // Force update helper: clears all caches and reloads
  window.KD = window.KD || {};
  window.KD.forceUpdate = async function () {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((r) => r.unregister()));
      }
    } catch (e) {
      console.warn('Error clearing caches:', e);
    }
    window.location.href = window.location.origin + window.location.pathname + '?reload=' + Date.now();
  };

  // DOM elements
  document.addEventListener('DOMContentLoaded', () => {
    const installBtn = document.getElementById('install-btn');
    const offlineBadge = document.getElementById('offline-badge');
    const forceUpdateBtn = document.getElementById('force-update-btn');
    const iosModal = document.getElementById('ios-install-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');

    if (forceUpdateBtn) {
      forceUpdateBtn.addEventListener('click', () => {
        forceUpdateBtn.textContent = '⏳';
        window.KD.forceUpdate();
      });
    }

    // Update online / offline badge
    function updateOnlineStatus() {
      if (!offlineBadge) return;
      if (navigator.onLine) {
        offlineBadge.textContent = '⚡ Offline Ready';
        offlineBadge.className = 'badge-status online';
        offlineBadge.title = 'ទិន្នន័យត្រូវបានរក្សាទុកក្នុងទូរសព្ទ - អាចប្រើបានគ្រប់ពេលទោះគ្មានអ៊ីនធឺណិត';
      } else {
        offlineBadge.textContent = '📴 Offline Mode';
        offlineBadge.className = 'badge-status offline';
        offlineBadge.title = 'កំពុងប្រើប្រាស់ក្នុងទម្រង់ Offline ដោយគ្មានអ៊ីនធឺណិត';
      }
    }

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    updateOnlineStatus();

    // If already running as standalone app, hide install button
    if (isStandalone) {
      if (installBtn) installBtn.hidden = true;
      return;
    }

    // Android & Chromium desktop: beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) {
        installBtn.hidden = false;
        installBtn.classList.add('pulse');
      }
    });

    // App installed event
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      if (installBtn) installBtn.hidden = true;
      console.log('[PWA] App successfully installed on device!');
    });

    // If on iOS and not standalone, show install button so user can see instructions
    if (isIOS && !isStandalone && installBtn) {
      installBtn.hidden = false;
    }

    // Install Button Click Handler
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (deferredPrompt) {
          // Native Android / Desktop prompt
          deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          console.log('[PWA] User response to install:', outcome);
          deferredPrompt = null;
          installBtn.hidden = true;
        } else if (isIOS && iosModal) {
          // Show iOS Add to Home Screen Instructions
          iosModal.hidden = false;
        } else {
          // Fallback guidance
          alert('ដើម្បីដំឡើងកម្មវិធីលើទូរសព្ទ៖\n- នៅលើ Android (Chrome): ចុចសញ្ញាចុចបី (⋮) រួចជ្រើសរើស "Install app" ឬ "Add to Home screen"\n- នៅលើ iOS (Safari): ចុចប៊ូតុង Share (📤) រួចជ្រើសរើស "Add to Home Screen"');
        }
      });
    }

    // Close iOS Modal
    if (closeModalBtn && iosModal) {
      closeModalBtn.addEventListener('click', () => {
        iosModal.hidden = true;
      });
      iosModal.addEventListener('click', (e) => {
        if (e.target === iosModal) iosModal.hidden = true;
      });
    }
  });
})();
