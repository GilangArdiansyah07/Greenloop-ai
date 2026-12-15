(() => {
  const SCREENS = {
    apk: [
      { id: 'greenloop_ai_beranda_apk', label: 'Beranda' },
      { id: 'greenloop_ai_scan_kamera_apk', label: 'Scan Kamera' },
      { id: 'greenloop_ai_greenscore_apk', label: 'GreenScore' },
      { id: 'greenloop_ai_waste_marketplace_apk', label: 'Marketplace' },
      { id: 'greenloop_ai_ai_waste_to_wealth_apk', label: 'Waste to Wealth' },
      { id: 'greenloop_ai_ai_eco_learning_apk', label: 'Eco Learning' },
      { id: 'greenloop_ai_aktivitas_apk', label: 'Aktivitas' },
      { id: 'greenloop_ai_notifikasi_apk', label: 'Notifikasi' },
      { id: 'greenloop_ai_akun_apk', label: 'Akun' }
    ]
  };

  let currentMode = 'apk';
  let currentScreen = SCREENS.apk[0].id;
  let authMode = 'login';
  let currentUser = null;

  const navList = document.getElementById('screen-nav-list');
  const frame = document.getElementById('stitch-frame');
  const loadingEl = document.getElementById('loading-indicator');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');

  const authStatusArea = document.getElementById('auth-status-area');
  const authModal = document.getElementById('auth-modal');
  const closeAuthBtn = document.getElementById('close-auth-btn');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const nameField = document.getElementById('name-field');
  const authForm = document.getElementById('auth-form');
  const authError = document.getElementById('auth-error');
  const authSubmitBtn = document.getElementById('auth-submit-btn');

  function renderNav() {
    if (!navList) return;
    navList.innerHTML = '';
    SCREENS[currentMode].forEach((screen) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = screen.id === currentScreen;
      btn.textContent = screen.label;
      btn.className = active
        ? 'px-3 py-1.5 rounded-lg text-xs font-semibold bg-light-primary text-white shadow-sm'
        : 'px-3 py-1.5 rounded-lg text-xs font-medium bg-white/80 dark:bg-white/10 text-light-on-surface dark:text-gray-200 hover:bg-white dark:hover:bg-white/20';
      btn.addEventListener('click', () => loadScreen(screen.id));
      navList.appendChild(btn);
    });
  }

  function loadScreen(screenId) {
    currentScreen = screenId;
    loadingEl.classList.remove('hidden');
    frame.src = `/pages/${screenId}.html`;
    if (currentMode === 'apk') {
      frame.classList.add('max-w-[430px]');
    } else {
      frame.classList.remove('max-w-[430px]');
    }
    async function downloadReportCsv() {
    try {
      const [dashRes, actRes] = await Promise.all([fetch('/api/dashboard'), fetch('/api/activities')]);
      const dash = await dashRes.json();
      const act = await actRes.json();
      const rows = [
        ['Metrik', 'Nilai'],
        ['Total Sampah Terdaur Ulang (kg)', dash.totalRecycledKg ?? 0],
        ['Total CO2 Terselamatkan (kg)', dash.totalCo2SavedKg ?? 0],
        ['Pengguna Aktif', dash.activeUsers ?? 0],
        ['Listing Marketplace', dash.marketplaceListings ?? 0],
        ['Smart Bins Online', dash.smartBinsOnline ?? 0],
        [],
        ['Aktivitas', 'Tipe', 'Poin', 'CO2 (kg)', 'Tanggal']
      ];
      (act.items || []).forEach((item) => {
        rows.push([item.title, item.type, item.points, item.co2SavedKg, item.createdAt]);
      });
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `greenloop-laporan-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert('Gagal mengunduh laporan.');
    }
  }

  const orderModal = document.getElementById('order-modal');
  const closeOrderBtn = document.getElementById('close-order-btn');
  const orderForm = document.getElementById('order-form');
  const orderItemInput = document.getElementById('order-item');
  const orderSuccess = document.getElementById('order-success');

  function openOrderModal(itemName) {
    orderItemInput.value = itemName;
    orderSuccess.classList.add('hidden');
    orderModal.classList.remove('hidden');
  }

  closeOrderBtn.addEventListener('click', () => orderModal.classList.add('hidden'));
  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const item = orderItemInput.value;
    const qty = Number(document.getElementById('order-qty').value);
    const address = document.getElementById('order-address').value.trim();
    const payment = document.getElementById('order-payment').value;

    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, qty, address, payment })
      });
    } catch {
      // tetap tampilkan konfirmasi
    }

    const orderId = `ord-${Date.now()}`;
    const totalRp = (qty * 4500).toLocaleString('id-ID');
    const localOrders = JSON.parse(localStorage.getItem('greenloop_local_orders') || '[]');
    localOrders.unshift({
      id: orderId,
      title: `Pesan ${item} (${qty} kg)`,
      totalRp,
      address,
      status: 'Menunggu Pembayaran',
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('greenloop_local_orders', JSON.stringify(localOrders.slice(0, 15)));

    const qrSvg = `<svg width="110" height="110" viewBox="0 0 24 24" class="mx-auto my-2 bg-white p-1.5 rounded-lg border border-green-300" fill="#00450D"><path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm10 0h2v2h-2v-2zm4 0h2v2h-2v-2zm-4 4h2v2h-2v-2zm2-2h2v2h-2v-2zm2 2h2v2h-2v-2z"/></svg>`;

    orderSuccess.innerHTML = `
      <div class="p-3 rounded-xl bg-green-50 border border-green-200 text-green-900 space-y-2 text-center">
        <div class="font-semibold">Scan QRIS untuk Membayar: Rp ${totalRp}</div>
        ${qrSvg}
        <div class="text-[11px]">Status: <b id="qris-status-lbl">Menunggu Pembayaran</b></div>
        <div class="flex items-center justify-center gap-2 pt-1">
          <button type="button" id="pay-now-btn" class="px-3 py-1.5 rounded-lg bg-[#00450D] text-white text-xs font-semibold">Bayar Sekarang</button>
          <button type="button" id="go-history-btn" class="underline font-semibold text-xs">Lihat di Aktivitas</button>
        </div>
      </div>
    `;
    orderSuccess.classList.remove('hidden');
    document.getElementById('pay-now-btn')?.addEventListener('click', (ev) => {
      ev.target.textContent = 'Pembayaran Lunas ✓';
      ev.target.disabled = true;
      ev.target.classList.add('opacity-80');
      const lbl = document.getElementById('qris-status-lbl');
      if (lbl) lbl.textContent = 'Lunas ✓';
      const orders = JSON.parse(localStorage.getItem('greenloop_local_orders') || '[]');
      const targetOrd = orders.find((o) => o.id === orderId);
      if (targetOrd) targetOrd.status = 'Lunas ✓';
      localStorage.setItem('greenloop_local_orders', JSON.stringify(orders));
    });
    document.getElementById('go-history-btn')?.addEventListener('click', () => {
      orderModal.classList.add('hidden');
      setMode('apk');
      loadScreen('greenloop_ai_aktivitas_apk');
    });
  });

  const sellModal = document.getElementById('sell-modal');
  const closeSellBtn = document.getElementById('close-sell-btn');
  const sellForm = document.getElementById('sell-form');
  const sellStatus = document.getElementById('sell-status');

  function openSellModal() {
    sellStatus.classList.add('hidden');
    const preview = document.getElementById('sell-photo-preview');
    const lastPhoto = sessionStorage.getItem('greenloop_last_scan_photo');
    if (preview) {
      if (lastPhoto) {
        preview.src = lastPhoto;
        preview.classList.remove('hidden');
      } else {
        preview.classList.add('hidden');
      }
    }
    sellModal.classList.remove('hidden');
  }

  closeSellBtn.addEventListener('click', () => sellModal.classList.add('hidden'));
  let sellSubmitting = false;
  sellForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sellSubmitting) return;
    sellSubmitting = true;
    const title = document.getElementById('sell-title').value.trim();
    const category = document.getElementById('sell-category').value;
    const weightKg = Number(document.getElementById('sell-weight').value);
    const pricePerKg = Number(document.getElementById('sell-price').value);
    const location = document.getElementById('sell-location').value.trim();

    try {
      const res = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, weightKg, pricePerKg, location })
      });
      const data = await res.json();
      if (!res.ok) {
        sellStatus.textContent = data.error || 'Silakan masuk terlebih dahulu untuk menawarkan material.';
        sellStatus.className = 'text-xs font-medium text-red-600';
      } else {
        sellForm.reset();
        sellModal.classList.add('hidden');
        if (currentUser) {
          const ptsPerKg = { Plastik: 25, Kertas: 15, Logam: 40, Kaca: 12 };
          const earned = Math.round(weightKg * (ptsPerKg[category] || 25));
          currentUser.greenScore = (currentUser.greenScore || 0) + earned;
          localStorage.setItem(`greenloop_score_${currentUser.id}`, String(currentUser.greenScore));
          authStatusArea.innerHTML = `
            <span class="text-xs font-medium hidden sm:inline">${currentUser.name} (${currentUser.greenScore} pts)</span>
            <button id="logout-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-100 text-red-800 hover:bg-red-200">Keluar</button>
          `;
          document.getElementById('logout-btn').addEventListener('click', async () => {
            if (currentUser) localStorage.removeItem(`greenloop_score_${currentUser.id}`);
            await fetch('/api/auth/logout', { method: 'POST' });
            refreshSession();
          });
          syncUserProfileInIframe();
        }
        refreshLiveStats();
        const mktScreen = currentMode === 'apk' ? 'greenloop_ai_waste_marketplace_apk' : 'greenloop_ai_waste_marketplace_web';
        loadScreen(mktScreen);
        return;
      }
      sellStatus.classList.remove('hidden');
    } catch {
      sellStatus.textContent = 'Gagal terhubung ke server.';
      sellStatus.className = 'text-xs font-medium text-red-600';
      sellStatus.classList.remove('hidden');
    } finally {
      sellSubmitting = false;
    }
  });

  const infoModal = document.getElementById('info-modal');
  const infoTitle = document.getElementById('info-modal-title');
  const infoMessage = document.getElementById('info-modal-message');
  const infoInput = document.getElementById('info-modal-input');
  const infoStatus = document.getElementById('info-modal-status');
  const infoConfirmBtn = document.getElementById('info-confirm-btn');
  const infoCancelBtn = document.getElementById('info-cancel-btn');
  const closeInfoBtn = document.getElementById('close-info-btn');
  let infoConfirmHandler = null;

  function showActionModal({ title, message, withInput = false, placeholder = '', confirmText = 'Simpan', onConfirm = null }) {
    infoTitle.textContent = title;
    infoMessage.textContent = message;
    infoStatus.classList.add('hidden');
    infoInput.value = '';
    infoInput.placeholder = placeholder;
    infoInput.classList.toggle('hidden', !withInput);
    infoConfirmBtn.textContent = confirmText;
    infoConfirmBtn.classList.toggle('hidden', !onConfirm);
    infoConfirmHandler = onConfirm;
    infoModal.classList.remove('hidden');
  }

  closeInfoBtn.addEventListener('click', () => infoModal.classList.add('hidden'));
  infoCancelBtn.addEventListener('click', () => infoModal.classList.add('hidden'));
  infoConfirmBtn.addEventListener('click', () => {
    if (infoConfirmHandler) {
      infoConfirmHandler(infoInput.value.trim(), (msg) => {
        infoStatus.textContent = msg;
        infoStatus.classList.remove('hidden');
      });
    }
  });

  const payoutModal = document.getElementById('payout-modal');
  const closePayoutBtn = document.getElementById('close-payout-btn');
  const payoutForm = document.getElementById('payout-form');
  const payoutStatus = document.getElementById('payout-status');

  function openPayoutModal() {
    payoutStatus.classList.add('hidden');
    const saved = localStorage.getItem('greenloop_payout_method');
    if (saved) {
      payoutStatus.textContent = `Metode aktif saat ini: ${saved}`;
      payoutStatus.classList.remove('hidden');
    }
    payoutModal.classList.remove('hidden');
  }

  closePayoutBtn.addEventListener('click', () => payoutModal.classList.add('hidden'));
  payoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const provider = document.getElementById('payout-provider').value;
    const number = document.getElementById('payout-number').value.trim();
    const holder = document.getElementById('payout-holder').value.trim();
    const formatted = `${provider} - ${number} (a.n. ${holder})`;
    localStorage.setItem('greenloop_payout_method', formatted);
    payoutStatus.textContent = `Berhasil disimpan! Metode aktif: ${formatted}`;
    payoutStatus.classList.remove('hidden');
  });

  renderNav();
  }

  frame.addEventListener('load', () => {
    loadingEl.classList.add('hidden');
    syncFrameTheme();
    wireIframeNavigation();
    fixBrokenImages();
    if (currentScreen === 'greenloop_ai_scan_kamera_apk') {
      initCameraScanner();
    }
    if (currentScreen === 'greenloop_ai_aktivitas_apk') {
      renderLiveActivities();
    }
    if (currentScreen === 'greenloop_ai_notifikasi_apk') {
      renderLiveNotifications();
    }
    if (currentScreen === 'greenloop_ai_ai_waste_to_wealth_apk' || currentScreen === 'greenloop_ai_ai_waste_to_wealth_web') {
      initWasteToWealth();
    }
    if (currentScreen === 'greenloop_ai_ai_eco_learning_apk') {
      initEcoLearning();
    }
    if (currentScreen === 'greenloop_ai_waste_marketplace_web' || currentScreen === 'greenloop_ai_waste_marketplace_apk') {
      renderLiveMarketplace();
    }
    syncUserProfileInIframe();
  });

  function fixBrokenImages() {
    try {
      const doc = frame.contentDocument;
      if (!doc) return;
      doc.querySelectorAll('img').forEach((img) => {
        img.addEventListener('error', () => {
          img.style.display = 'none';
        });
        if (img.complete && img.naturalWidth === 0) {
          img.style.display = 'none';
        }
      });
    } catch {
      // Ignore
    }
  }

  async function initCameraScanner() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;

      if (!doc.getElementById('gl-fixed-scan-bar')) {
        const fixedBar = doc.createElement('div');
        fixedBar.id = 'gl-fixed-scan-bar';
        fixedBar.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:50;background:#10140F;padding:10px 20px 14px;display:flex;flex-direction:column;align-items:center;gap:12px;';
        fixedBar.innerHTML = `
          <div style="display:flex;align-items:center;gap:24px;font-size:13px;font-weight:600;">
            <span style="color:#91D78A;border-bottom:2px solid #91D78A;padding-bottom:2px;">Foto</span>
            <button type="button" id="gl-galeri-tab" style="color:#E0E4DB;background:none;border:none;font-weight:600;cursor:pointer;">Galeri</button>
          </div>
          <div style="width:100%;max-width:320px;display:flex;align-items:center;justify-content:space-between;">
            <button type="button" id="gl-galeri-btn" aria-label="Galeri" style="width:44px;height:44px;border-radius:12px;background:#1C201B;border:1px solid rgba(255,255,255,0.1);color:#fff;display:flex;align-items:center;justify-content:center;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></button>
            <button type="button" id="gl-shutter-btn" aria-label="Ambil Foto" style="width:62px;height:62px;border-radius:9999px;background:#91D78A;border:4px solid #E0E4DB;box-shadow:0 4px 12px rgba(0,0,0,0.4);"></button>
            <button type="button" id="gl-flip-btn" aria-label="Balik Kamera" style="width:44px;height:44px;border-radius:12px;background:#1C201B;border:1px solid rgba(255,255,255,0.1);color:#fff;display:flex;align-items:center;justify-content:center;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5l2-2h2l2 2h5a2 2 0 0 1 2 2v4"/><path d="m17 14 3 3-3 3"/><path d="m20 17h-7"/><path d="m15 20-3-3 3-3"/></svg></button>
          </div>
        `;
        doc.body.appendChild(fixedBar);
      }

      const fixedBar = doc.getElementById('gl-fixed-scan-bar');
      let fileInput = doc.getElementById('gl-gallery-input');
      if (!fileInput) {
        fileInput = doc.createElement('input');
        fileInput.id = 'gl-gallery-input';
        fileInput.type = 'file';
        fileInput.accept = 'image/*';
        fileInput.className = 'hidden';
        doc.body.appendChild(fileInput);
      }
      if (fixedBar) {
        fixedBar.querySelector('#gl-galeri-btn').onclick = () => fileInput.click();
        fixedBar.querySelector('#gl-galeri-tab').onclick = () => fileInput.click();
      }

      const showScanResult = (photoDataUrl) => {
        try {
          sessionStorage.setItem('greenloop_last_scan_photo', photoDataUrl);
        } catch {
          // Ignore quota error
        }
        loadScreen('greenloop_ai_ai_waste_to_wealth_apk');
      };

      fileInput.onchange = () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => showScanResult(ev.target.result);
        reader.readAsDataURL(file);
      };

      if (fixedBar) {
        fixedBar.querySelector('#gl-shutter-btn').onclick = () => {
          const vid = doc.querySelector('video');
          if (vid && vid.videoWidth > 0) {
            const canvas = doc.createElement('canvas');
            canvas.width = vid.videoWidth;
            canvas.height = vid.videoHeight;
            canvas.getContext('2d').drawImage(vid, 0, 0, canvas.width, canvas.height);
            showScanResult(canvas.toDataURL('image/jpeg', 0.85));
          } else {
            fileInput.click();
          }
        };
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      const targetImg = doc.querySelector('img');
      if (!targetImg || !targetImg.parentElement) return;

      const container = targetImg.parentElement;
      container.classList.add('relative', 'overflow-hidden');
      container.style.height = '30vh';
      container.style.minHeight = '180px';
      container.style.maxHeight = '30vh';
      if (doc.body) {
        doc.body.classList.add('text-xs');
        doc.body.style.height = '100dvh';
        doc.body.style.maxHeight = '100dvh';
        doc.body.style.overflow = 'hidden';
        doc.body.style.display = 'flex';
        doc.body.style.flexDirection = 'column';
      }
      const mainEl = doc.querySelector('main');
      if (mainEl) {
        mainEl.style.flex = '1';
        mainEl.style.minHeight = '0';
        mainEl.style.overflow = 'hidden';
      }
      const video = doc.createElement('video');
      video.setAttribute('autoplay', '');
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      video.className = 'w-full h-full object-cover absolute inset-0 rounded-xl';
      targetImg.replaceWith(video);

      let currentFacing = 'environment';
      let stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: currentFacing } },
        audio: false
      });
      video.srcObject = stream;

      let flashOn = false;
      const headerBtns = Array.from(doc.querySelectorAll('header button, header a'));
      const flashBtn =
        headerBtns.find((b) => {
          const t = (b.textContent || '').trim().toLowerCase();
          return t.includes('flash') || t.includes('bolt') || t === '⚡';
        }) || (headerBtns.length >= 2 ? headerBtns[headerBtns.length - 1] : null);
      if (flashBtn && flashBtn !== captureBtn) {
        flashBtn.addEventListener('click', async (e) => {
          e.preventDefault();
          flashOn = !flashOn;
          flashBtn.classList.toggle('ring-2', flashOn);
          flashBtn.classList.toggle('ring-yellow-300', flashOn);
          const track = stream.getVideoTracks()[0];
          if (track && track.getCapabilities && track.getCapabilities().torch) {
            try {
              await track.applyConstraints({ advanced: [{ torch: flashOn }] });
            } catch {
              // Ignore if device denies torch
            }
          }
        });
      }

      const badge = Array.from(doc.querySelectorAll('span, div, p')).find(
        (el) => el.children.length === 0 && /terdeteksi/i.test(el.textContent || '')
      );
      if (badge) badge.textContent = 'Siap Memindai...';

      const typeSelect = doc.createElement('select');
      typeSelect.className = 'mt-3 w-full py-2 px-3 rounded-xl border border-[#C0C9BB] bg-white text-[#191D17] text-sm font-medium';
      ['Plastik PET', 'Botol Kaca', 'Kertas / Kardus', 'Logam / Kaleng'].forEach((label) => {
        const opt = doc.createElement('option');
        opt.value = label;
        opt.textContent = `Jenis Sampah: ${label}`;
        typeSelect.appendChild(opt);
      });
      container.parentElement.appendChild(typeSelect);

      const captureBtn = doc.createElement('button');
      captureBtn.type = 'button';
      captureBtn.textContent = 'Ambil Foto & Scan';
      captureBtn.className = 'hidden mt-2 w-full py-2 px-4 rounded-xl bg-[#00450D] text-white text-xs font-semibold shadow';
      container.parentElement.appendChild(captureBtn);

      const handleCapture = async () => {
        const selectedType = typeSelect.value;
        const canvas = doc.createElement('canvas');
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);

        const photo = doc.createElement('img');
        photo.src = canvas.toDataURL('image/jpeg', 0.85);
        photo.className = 'w-full h-full object-cover rounded-xl';
        stream.getTracks().forEach((t) => t.stop());
        video.replaceWith(photo);

        captureBtn.disabled = true;
        captureBtn.textContent = 'Menganalisis foto...';
        if (badge) badge.textContent = 'Menganalisis...';
        try {
          const res = await fetch('/api/scan', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ wasteType: selectedType, weightKg: 1 })
          });
          if (res.ok) {
            const data = await res.json();
            if (badge) badge.textContent = `Terdeteksi: ${selectedType}`;
            captureBtn.textContent = `Terdeteksi: ${selectedType} (+${data.points} GreenScore)`;
            refreshSession();
          } else {
            if (badge) badge.textContent = `Terdeteksi: ${selectedType}`;
            captureBtn.textContent = 'Foto tersimpan! (Masuk untuk simpan GreenScore)';
          }
        } catch {
          if (badge) badge.textContent = 'Foto diambil';
          captureBtn.textContent = 'Foto berhasil diambil!';
        }

        const actionRow = doc.createElement('div');
        actionRow.className = 'mt-2 flex flex-wrap gap-2';
        const rescanBtn = doc.createElement('button');
        rescanBtn.type = 'button';
        rescanBtn.textContent = 'Scan Ulang';
        rescanBtn.className = 'flex-1 py-2 px-3 rounded-xl bg-white/15 text-white text-xs font-semibold border border-white/25';
        rescanBtn.addEventListener('click', () => loadScreen('greenloop_ai_scan_kamera_apk'));

        const sellScanBtn = doc.createElement('button');
        sellScanBtn.type = 'button';
        sellScanBtn.textContent = 'Jual ke Marketplace';
        sellScanBtn.className = 'flex-1 py-2 px-3 rounded-xl bg-[#00450D] text-white text-xs font-semibold';
        sellScanBtn.addEventListener('click', () => {
          document.getElementById('sell-title').value = `${selectedType} (1 kg)`;
          document.getElementById('sell-weight').value = 1;
          openSellModal();
        });

        const scoreBtn = doc.createElement('button');
        scoreBtn.type = 'button';
        scoreBtn.textContent = 'Lihat GreenScore';
        scoreBtn.className = 'flex-1 py-2 px-3 rounded-xl bg-[#91D78A] text-[#003909] text-xs font-semibold';
        scoreBtn.addEventListener('click', () => loadScreen('greenloop_ai_greenscore_apk'));

        actionRow.appendChild(rescanBtn);
        actionRow.appendChild(sellScanBtn);
        actionRow.appendChild(scoreBtn);
        container.parentElement.appendChild(actionRow);
      };

      captureBtn.addEventListener('click', handleCapture);
      const shutterBtn = Array.from(doc.querySelectorAll('button')).find(
        (b) => b !== captureBtn && b.className.includes('rounded-full') && b.offsetHeight >= 48
      );
      if (shutterBtn) {
        shutterBtn.addEventListener('click', handleCapture);
      }
      if (fixedBar) {
        fixedBar.querySelector('#gl-shutter-btn').addEventListener('click', handleCapture);
        fixedBar.querySelector('#gl-galeri-btn').addEventListener('click', () => fileInput.click());
        fixedBar.querySelector('#gl-galeri-tab').addEventListener('click', () => fileInput.click());
        fixedBar.querySelector('#gl-flip-btn').addEventListener('click', async () => {
          currentFacing = currentFacing === 'environment' ? 'user' : 'environment';
          try {
            stream.getTracks().forEach((t) => t.stop());
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: currentFacing } },
              audio: false
            });
            video.srcObject = stream;
          } catch {
            // Kamera depan/belakang tidak tersedia
          }
        });
      }

      fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
          const photo = doc.createElement('img');
          photo.src = ev.target.result;
          photo.className = 'w-full h-full object-cover rounded-xl';
          stream.getTracks().forEach((t) => t.stop());
          video.replaceWith(photo);

          const selectedType = typeSelect.value;
          captureBtn.disabled = true;
          captureBtn.textContent = 'Menganalisis foto galeri...';
          if (badge) badge.textContent = 'Menganalisis...';
          try {
            const res = await fetch('/api/scan', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ wasteType: selectedType, weightKg: 1 })
            });
            if (res.ok) {
              const data = await res.json();
              if (badge) badge.textContent = `Terdeteksi: ${selectedType}`;
              captureBtn.textContent = `Terdeteksi: ${selectedType} (+${data.points} GreenScore)`;
              refreshSession();
            } else {
              if (badge) badge.textContent = `Terdeteksi: ${selectedType}`;
              captureBtn.textContent = 'Foto galeri tersimpan! (Masuk untuk simpan GreenScore)';
            }
          } catch {
            captureBtn.textContent = 'Foto galeri berhasil dimuat!';
          }
        };
        reader.readAsDataURL(file);
      });

      Array.from(doc.querySelectorAll('button, a, span')).forEach((el) => {
        const t = (el.textContent || '').trim().toLowerCase();
        if (t === 'galeri' || t === 'photo_library' || t === 'image') {
          el.style.cursor = 'pointer';
          el.addEventListener('click', (e) => {
            e.preventDefault();
            fileInput.click();
          });
        }
      });
      if (shutterBtn && shutterBtn.previousElementSibling) {
        shutterBtn.previousElementSibling.addEventListener('click', (e) => {
          e.preventDefault();
          fileInput.click();
        });
      }
    } catch {
      // Kamera tidak diizinkan atau tidak tersedia
    }
  }

  function wireIframeNavigation() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      doc.body.addEventListener('click', (e) => {
        const target = e.target.closest('a, button');
        if (!target) return;
        const text = (target.textContent || '').trim().toLowerCase();
        if (text === 'arrow_back' || text === '←' || target.getAttribute('aria-label')?.toLowerCase().includes('back')) {
          e.preventDefault();
          loadScreen('greenloop_ai_beranda_apk');
          return;
        }
        if (text.includes('unduh') || text.includes('download') || text.includes('export')) {
          e.preventDefault();
          downloadReportCsv();
          return;
        }
        if (text.includes('keluar') || text.includes('logout')) {
          e.preventDefault();
          fetch('/api/auth/logout', { method: 'POST' }).then(() => refreshSession());
          return;
        }
        if (text === 'masuk' || text === 'login' || text.includes('masuk / daftar')) {
          e.preventDefault();
          openAuthModal();
          return;
        }
        if (text.includes('tandai') && text.includes('baca')) {
          e.preventDefault();
          fetch('/api/notifications/read', { method: 'POST' });
          return;
        }
        if (text.includes('tawarkan') || text.includes('jual')) {
          e.preventDefault();
          openSellModal();
          return;
        }
        if (text.includes('tukar') && (currentScreen === 'greenloop_ai_greenscore_apk' || currentScreen === 'greenloop_ai_greenscore_web')) {
          e.preventDefault();
          const row = target.parentElement;
          const cardTitle =
            Array.from(row?.querySelectorAll('h2, h3, h4, p, div > div > p, div > div > span') || [])
              .find((el) => !el.className.includes('material') && el.children.length === 0 && (el.textContent || '').trim().length > 3 && !/poin|tersedia|umkm/i.test(el.textContent))
              ?.textContent?.trim() || 'Reward GreenScore';
          const rowText = row?.textContent || '';
          const ptsMatch = rowText.match(/([\d.]+)\s*poin/i);
          const pointsCost = ptsMatch ? Number(ptsMatch[1].replace(/\./g, '')) : 1000;
          const savedPayout = localStorage.getItem('greenloop_payout_method') || '';
          const userPts = currentUser ? currentUser.greenScore : 0;
          showActionModal({
            title: 'Konfirmasi Penukaran Poin',
            message: savedPayout
              ? `Hadiah: ${cardTitle}\nBiaya: ${pointsCost.toLocaleString('id-ID')} Poin\nPoin Anda saat ini: ${userPts.toLocaleString('id-ID')} Poin\nTujuan Pencairan: ${savedPayout}`
              : `Hadiah: ${cardTitle}\nBiaya: ${pointsCost.toLocaleString('id-ID')} Poin\nPoin Anda saat ini: ${userPts.toLocaleString('id-ID')} Poin\nMasukkan tujuan pencairan (E-Wallet / Rekening):`,
            withInput: !savedPayout,
            placeholder: 'Contoh: GoPay - 08123456789',
            confirmText: 'Konfirmasi Penukaran',
            onConfirm: async (val, showStatus) => {
              const finalDest = savedPayout || val;
              if (!finalDest) return showStatus('Harap isi tujuan pencairan terlebih dahulu.');
              if (userPts < pointsCost) {
                return showStatus(`Poin Anda (${userPts.toLocaleString('id-ID')}) belum mencukupi. Butuh ${pointsCost.toLocaleString('id-ID')} Poin.`);
              }
              localStorage.setItem('greenloop_payout_method', finalDest);
              const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  item: `Tukar Poin: ${cardTitle}`,
                  qty: 1,
                  address: finalDest,
                  payment: 'Tukar GreenScore',
                  pointsCost,
                  clientPoints: userPts
                })
              });
              const data = await res.json();
              if (!res.ok) return showStatus(data.error || 'Penukaran gagal.');
              target.textContent = 'Penukaran Berhasil ✓';
              target.disabled = true;
              target.classList.add('opacity-80');
              if (currentUser) {
                currentUser.greenScore = Math.max(0, (currentUser.greenScore || 0) - pointsCost);
                localStorage.setItem(`greenloop_score_${currentUser.id}`, String(currentUser.greenScore));
                syncUserProfileInIframe();
              }
              try {
                const localNotifs = JSON.parse(localStorage.getItem('greenloop_local_notifications') || '[]');
                localNotifs.unshift({
                  title: 'Penarikan Saldo E-Wallet Berhasil',
                  message: `Penarikan ${cardTitle} ke ${finalDest} berhasil diproses.`
                });
                localStorage.setItem('greenloop_local_notifications', JSON.stringify(localNotifs.slice(0, 10)));
              } catch {
                // Ignore
              }
              refreshLiveStats();
              showStatus(`Penukaran "${cardTitle}" berhasil! Poin Anda berkurang ${pointsCost.toLocaleString('id-ID')} Poin.`);
            }
          });
          return;
        }
        if (text.includes('mulai belajar') || text.includes('pelajari') || text.includes('kuis')) {
          e.preventDefault();
          target.textContent = 'Materi Dibuka ✓';
          target.disabled = true;
          target.classList.add('opacity-80');
          return;
        }
        if (text.includes('hitung') || text.includes('konversi') || text.includes('simulasi')) {
          e.preventDefault();
          target.textContent = 'Estimasi Dihitung ✓';
          target.disabled = true;
          target.classList.add('opacity-80');
          return;
        }
        if (text.includes('edit profil') || text.includes('pengaturan')) {
          e.preventDefault();
          openAuthModal();
          return;
        }
        if (text.includes('bank sampah mitra')) {
          e.preventDefault();
          showActionModal({
            title: 'Bank Sampah Mitra Aktif',
            message: 'Bank Sampah Melati Kedaton\nJl. Teuku Umar No. 12\nJam Operasional: 08:00 - 17:00 WIB'
          });
          return;
        }
        if (text.includes('metode pencairan')) {
          e.preventDefault();
          openPayoutModal();
          return;
        }
        if (text.includes('pusat bantuan')) {
          e.preventDefault();
          loadScreen('greenloop_ai_ai_eco_learning_apk');
          return;
        }
        if (text.includes('pesan') || text.includes('beli') || text.includes('order')) {
          e.preventDefault();
          const cardTitle = target.closest('div, article, section')?.querySelector('h2, h3, h4')?.textContent?.trim();
          openOrderModal(cardTitle || 'Material Daur Ulang');
          return;
        }
        const map = {
          'ringkasan': 'greenloop_ai_smart_city_waste_dashboard_web',
          'smart city': 'greenloop_ai_smart_city_waste_dashboard_web',
          'greenscore': currentMode === 'apk' ? 'greenloop_ai_greenscore_apk' : 'greenloop_ai_greenscore_web',
          'waste marketplace': currentMode === 'apk' ? 'greenloop_ai_waste_marketplace_apk' : 'greenloop_ai_waste_marketplace_web',
          'marketplace': currentMode === 'apk' ? 'greenloop_ai_waste_marketplace_apk' : 'greenloop_ai_waste_marketplace_web',
          'ai waste-to-wealth': currentMode === 'apk' ? 'greenloop_ai_ai_waste_to_wealth_apk' : 'greenloop_ai_ai_waste_to_wealth_web',
          'waste to wealth': currentMode === 'apk' ? 'greenloop_ai_ai_waste_to_wealth_apk' : 'greenloop_ai_ai_waste_to_wealth_web',
          'ai eco-learning': 'greenloop_ai_ai_eco_learning_apk',
          'eco learning': 'greenloop_ai_ai_eco_learning_apk',
          'beranda': 'greenloop_ai_beranda_apk',
          'scan': 'greenloop_ai_scan_kamera_apk',
          'pindai': 'greenloop_ai_scan_kamera_apk',
          'aktivitas': 'greenloop_ai_aktivitas_apk',
          'notifikasi': 'greenloop_ai_notifikasi_apk',
          'akun': 'greenloop_ai_akun_apk',
          'detail artikel': 'greenloop_ai_detail_artikel_web',
          'baca selengkapnya': 'greenloop_ai_detail_artikel_web',
          'baca artikel': 'greenloop_ai_detail_artikel_web'
        };
        for (const [key, screenId] of Object.entries(map)) {
          if (text.includes(key)) {
            e.preventDefault();
            if (screenId.endsWith('_apk') && currentMode !== 'apk') currentMode = 'apk';
            loadScreen(screenId);
            return;
          }
        }
      });
    } catch {
      // Ignore cross-origin if any
    }
  }

  function syncFrameTheme() {
    const isDark = document.documentElement.classList.contains('dark');
    try {
      const doc = frame.contentDocument;
      if (doc && doc.documentElement) {
        doc.documentElement.classList.toggle('dark', isDark);
      }
    } catch {
      // Ignore cross-origin if any
    }
  }

  function setMode() {
    currentMode = 'apk';
    loadScreen(SCREENS.apk[0].id);
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      document.documentElement.classList.toggle('dark');
      syncFrameTheme();
    });
  }

  function openAuthModal(required = false) {
    closeAuthBtn.classList.toggle('hidden', required);
    authModal.classList.remove('hidden');
    authError.classList.add('hidden');
  }

  function closeAuthModal() {
    authModal.classList.add('hidden');
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isReg = mode === 'register';
    nameField.classList.toggle('hidden', !isReg);
    authSubmitBtn.textContent = isReg ? 'Daftar Akun' : 'Masuk';
    tabLogin.className = !isReg
      ? 'flex-1 py-2 text-xs font-semibold rounded-lg bg-light-primary text-white'
      : 'flex-1 py-2 text-xs font-semibold rounded-lg bg-light-surface-container text-light-on-surface';
    tabRegister.className = isReg
      ? 'flex-1 py-2 text-xs font-semibold rounded-lg bg-light-primary text-white'
      : 'flex-1 py-2 text-xs font-semibold rounded-lg bg-light-surface-container text-light-on-surface';
  }

  closeAuthBtn.addEventListener('click', closeAuthModal);
  tabLogin.addEventListener('click', () => setAuthMode('login'));
  tabRegister.addEventListener('click', () => setAuthMode('register'));

  async function refreshSession() {
    try {
      const res = await fetch('/api/auth/me');
      const data = await res.json();
      if (data.user) {
        const rawSaved = localStorage.getItem(`greenloop_score_${data.user.id}`);
        if (rawSaved !== null) {
          const savedScore = Number(rawSaved);
          if (Number.isFinite(savedScore) && savedScore >= 0) {
            data.user.greenScore = savedScore;
          }
        }
      }
      currentUser = data.user || null;
      syncUserProfileInIframe();
      if (!authStatusArea) return;
      if (data.user) {
        authStatusArea.innerHTML = `
          <span class="text-xs font-medium hidden sm:inline">${data.user.name} (${data.user.greenScore} pts)</span>
          <button id="logout-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-100 text-red-800 hover:bg-red-200">Keluar</button>
        `;
        document.getElementById('logout-btn').addEventListener('click', async () => {
          await fetch('/api/auth/logout', { method: 'POST' });
          refreshSession();
        });
      } else {
        authStatusArea.innerHTML = `
          <button id="open-auth-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-light-secondary-container text-light-on-secondary-container hover:opacity-90">
            Masuk / Daftar
          </button>
        `;
        document.getElementById('open-auth-btn').addEventListener('click', () => openAuthModal(true));
        openAuthModal(true);
      }
    } catch {
      openAuthModal(true);
    }
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.classList.add('hidden');
    const name = document.getElementById('auth-name').value.trim();
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;

    const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
    const payload = authMode === 'register' ? { name, email, password } : { email, password };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        authError.textContent = data.error || 'Autentikasi gagal';
        authError.classList.remove('hidden');
        return;
      }
      closeAuthModal();
      refreshSession();
    } catch {
      authError.textContent = 'Gagal terhubung ke server';
      authError.classList.remove('hidden');
    }
  });

  async function downloadReportCsv() {
    try {
      const [dashRes, actRes] = await Promise.all([fetch('/api/dashboard'), fetch('/api/activities')]);
      const dash = await dashRes.json();
      const act = await actRes.json();
      const rows = [
        ['Metrik', 'Nilai'],
        ['Total Sampah Terdaur Ulang (kg)', dash.totalRecycledKg ?? 0],
        ['Total CO2 Terselamatkan (kg)', dash.totalCo2SavedKg ?? 0],
        ['Pengguna Aktif', dash.activeUsers ?? 0],
        ['Listing Marketplace', dash.marketplaceListings ?? 0],
        ['Smart Bins Online', dash.smartBinsOnline ?? 0],
        [],
        ['Aktivitas', 'Tipe', 'Poin', 'CO2 (kg)', 'Tanggal']
      ];
      (act.items || []).forEach((item) => {
        rows.push([item.title, item.type, item.points, item.co2SavedKg, item.createdAt]);
      });
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `greenloop-laporan-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      alert('Gagal mengunduh laporan.');
    }
  }

  const orderModal = document.getElementById('order-modal');
  const closeOrderBtn = document.getElementById('close-order-btn');
  const orderForm = document.getElementById('order-form');
  const orderItemInput = document.getElementById('order-item');
  const orderSuccess = document.getElementById('order-success');

  function openOrderModal(itemName) {
    orderItemInput.value = itemName;
    orderSuccess.classList.add('hidden');
    orderModal.classList.remove('hidden');
  }

  closeOrderBtn.addEventListener('click', () => orderModal.classList.add('hidden'));
  orderForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const item = orderItemInput.value;
    const qty = Number(document.getElementById('order-qty').value);
    const address = document.getElementById('order-address').value.trim();
    const payment = document.getElementById('order-payment').value;

    try {
      await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, qty, address, payment })
      });
    } catch {
      // tetap tampilkan konfirmasi
    }

    const orderId = `ord-${Date.now()}`;
    const totalRp = (qty * 4500).toLocaleString('id-ID');
    const localOrders = JSON.parse(localStorage.getItem('greenloop_local_orders') || '[]');
    localOrders.unshift({
      id: orderId,
      title: `Pesan ${item} (${qty} kg)`,
      totalRp,
      address,
      status: 'Menunggu Pembayaran',
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('greenloop_local_orders', JSON.stringify(localOrders.slice(0, 15)));

    const qrSvg = `<svg width="110" height="110" viewBox="0 0 24 24" class="mx-auto my-2 bg-white p-1.5 rounded-lg border border-green-300" fill="#00450D"><path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm10 0h2v2h-2v-2zm4 0h2v2h-2v-2zm-4 4h2v2h-2v-2zm2-2h2v2h-2v-2zm2 2h2v2h-2v-2z"/></svg>`;

    orderSuccess.innerHTML = `
      <div class="p-3 rounded-xl bg-green-50 border border-green-200 text-green-900 space-y-2 text-center">
        <div class="font-semibold">Scan QRIS untuk Membayar: Rp ${totalRp}</div>
        ${qrSvg}
        <div class="text-[11px]">Status: <b id="qris-status-lbl">Menunggu Pembayaran</b></div>
        <div class="flex items-center justify-center gap-2 pt-1">
          <button type="button" id="pay-now-btn" class="px-3 py-1.5 rounded-lg bg-[#00450D] text-white text-xs font-semibold">Bayar Sekarang</button>
          <button type="button" id="go-history-btn" class="underline font-semibold text-xs">Lihat di Aktivitas</button>
        </div>
      </div>
    `;
    orderSuccess.classList.remove('hidden');
    document.getElementById('pay-now-btn')?.addEventListener('click', (ev) => {
      ev.target.textContent = 'Pembayaran Lunas ✓';
      ev.target.disabled = true;
      ev.target.classList.add('opacity-80');
      const lbl = document.getElementById('qris-status-lbl');
      if (lbl) lbl.textContent = 'Lunas ✓';
      const orders = JSON.parse(localStorage.getItem('greenloop_local_orders') || '[]');
      const targetOrd = orders.find((o) => o.id === orderId);
      if (targetOrd) targetOrd.status = 'Lunas ✓';
      localStorage.setItem('greenloop_local_orders', JSON.stringify(orders));
    });
    document.getElementById('go-history-btn')?.addEventListener('click', () => {
      orderModal.classList.add('hidden');
      setMode('apk');
      loadScreen('greenloop_ai_aktivitas_apk');
    });
  });

  function syncUserProfileInIframe() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const displayName = currentUser ? currentUser.name : 'Tamu GreenLoop';
      const firstName = currentUser ? currentUser.name.split(' ')[0] : 'Tamu';
      const displaySub = currentUser ? `${currentUser.email} • GreenLoop Member` : 'Silakan Masuk / Daftar untuk menyimpan progres';

      doc.querySelectorAll('h1, h2, h3, p, span, button').forEach((el) => {
        const txt = el.textContent || '';
        if ((currentScreen === 'greenloop_ai_greenscore_apk' || currentScreen === 'greenloop_ai_greenscore_web') && /tas belanja daur ulang/i.test(txt)) {
          const card = el.closest('div[class*="rounded"][class*="p-"], div[class*="border"]');
          if (card) card.style.display = 'none';
          return;
        }
        if (el.children.length > 0) return;
        if (/yohana rosilawati/i.test(txt)) {
          el.textContent = displayName;
        } else if (/yohana@teknokrat\.ac\.id/i.test(txt)) {
          el.textContent = displaySub;
        } else if (/yohana/i.test(txt)) {
          el.textContent = txt.replace(/yohana/gi, firstName);
        } else if (currentUser && /^2[.,]450(\s*poin)?$/i.test(txt.trim())) {
          el.textContent = /poin/i.test(txt)
            ? `${currentUser.greenScore.toLocaleString('id-ID')} Poin`
            : currentUser.greenScore.toLocaleString('id-ID');
        } else if ((currentScreen === 'greenloop_ai_greenscore_apk' || currentScreen === 'greenloop_ai_greenscore_web') && /tas belanja daur ulang/i.test(txt)) {
          const card = el.closest('div[class*="rounded"][class*="p-"], div[class*="border"]');
          if (card) card.style.display = 'none';
        } else if (!currentUser && /keluar akun/i.test(txt)) {
          el.textContent = 'Masuk / Daftar Akun';
          el.classList.remove('text-red-600', 'bg-red-50');
          el.classList.add('bg-[#00450D]', 'text-white');
        }
      });
    } catch {
      // Ignore
    }
  }

  async function renderLiveMarketplace() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const res = await fetch('/api/marketplace');
      const data = await res.json();
      const items = data.items || [];
      if (!items.length) return;

      const existing = doc.getElementById('live-marketplace-section');
      if (existing) existing.remove();

      const main = doc.querySelector('main') || doc.body;
      const section = doc.createElement('section');
      section.id = 'live-marketplace-section';
      section.className = 'p-4 space-y-3';
      section.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-xs font-bold uppercase tracking-wider text-[#00450D]">Listing Terbaru (Live)</h3>
          <div id="mkt-filter-bar" class="flex flex-wrap gap-1.5">
            ${['Semua', 'Plastik', 'Kertas', 'Logam', 'Kaca'].map((c, i) => `
              <button type="button" data-cat="${c}" class="px-2.5 py-1 rounded-full text-[11px] font-semibold ${i === 0 ? 'bg-[#00450D] text-white' : 'bg-white border border-[#C0C9BB] text-[#191D17]'}">${c}</button>
            `).join('')}
          </div>
        </div>
        <div id="mkt-live-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"></div>
      `;

      const grid = section.querySelector('#mkt-live-grid');
      const lastPhoto = sessionStorage.getItem('greenloop_last_scan_photo');
      const renderCards = (cat) => {
        grid.innerHTML = '';
        const filtered = cat === 'Semua' ? items : items.filter((it) => (it.category || '').toLowerCase() === cat.toLowerCase());
        if (!filtered.length) {
          grid.innerHTML = `<p class="text-xs text-[#41493E] col-span-full py-4 text-center">Belum ada listing untuk kategori ${cat}.</p>`;
          return;
        }
        filtered.slice(0, 6).forEach((item, idx) => {
          const card = doc.createElement('div');
          card.className = 'p-3 rounded-xl bg-white border border-[#C0C9BB] shadow-sm flex flex-col justify-between gap-2';
          const imgHtml = idx === 0 && lastPhoto
            ? `<img src="${lastPhoto}" alt="${item.title}" class="w-full h-28 object-cover rounded-lg mb-1" />`
            : '';
          card.innerHTML = `
            <div>
              ${imgHtml}
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#CAE8C2] text-[#1E361C]">${item.category}</span>
              <h4 class="text-sm font-bold text-[#191D17] mt-1">${item.title}</h4>
              <p class="text-xs text-[#41493E]">${item.weightKg} kg • Rp ${Number(item.pricePerKg).toLocaleString('id-ID')}/kg</p>
              <p class="text-[11px] text-[#717A6D]">${item.location} • ${item.seller}</p>
            </div>
            <button type="button" class="w-full py-1.5 rounded-lg bg-[#00450D] text-white text-xs font-semibold">Pesan</button>
          `;
          grid.appendChild(card);
        });
      };

      renderCards('Semua');
      section.querySelectorAll('#mkt-filter-bar button').forEach((btn) => {
        btn.addEventListener('click', () => {
          section.querySelectorAll('#mkt-filter-bar button').forEach((b) => {
            b.className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white border border-[#C0C9BB] text-[#191D17]';
          });
          btn.className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#00450D] text-white';
          renderCards(btn.dataset.cat);
        });
      });

      main.prepend(section);
    } catch {
      // Ignore
    }
  }

  function initEcoLearning() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;

      doc.querySelectorAll('button, a, div').forEach((el) => {
        const txt = (el.textContent || '').trim().toLowerCase();
        if (txt === 'mulai belajar') {
          el.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            frame.src = '/pages/greenloop_ai_buku_panduan_apk.html#alur-sirkular';
          };
        } else if (txt.includes('mengenal jenis plastik pet') && el.tagName !== 'BODY' && el.children.length <= 3) {
          el.style.cursor = 'pointer';
          el.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            frame.src = '/pages/greenloop_ai_materi_pet_apk.html';
          };
        } else if (txt.includes('kompos organik rumah tangga') && el.tagName !== 'BODY' && el.children.length <= 3) {
          el.style.cursor = 'pointer';
          el.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();
            frame.src = '/pages/greenloop_ai_materi_kompos_apk.html';
          };
        }
      });
    } catch {
      // Ignore
    }
  }

  function initWasteToWealth() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body || doc.getElementById('wtw-interactive-box')) return;

      const headerBtns = Array.from(doc.querySelectorAll('header button, header a'));
      const camBtn = headerBtns.length >= 2 ? headerBtns[headerBtns.length - 1] : null;
      if (camBtn) {
        camBtn.addEventListener('click', (e) => {
          e.preventDefault();
          loadScreen('greenloop_ai_scan_kamera_apk');
        });
      }

      const RATES = {
        'Plastik PET': { price: 4500, pts: 25, co2: 1.5 },
        'Kardus / Kertas': { price: 2800, pts: 15, co2: 1.1 },
        'Kaleng Aluminium': { price: 14000, pts: 40, co2: 2.8 },
        'Botol Kaca': { price: 1800, pts: 12, co2: 0.9 }
      };

      const main = doc.querySelector('main') || doc.body;
      const lastPhoto = sessionStorage.getItem('greenloop_last_scan_photo');
      const box = doc.createElement('section');
      box.id = 'wtw-interactive-box';
      box.className = 'p-4 mx-4 my-3 rounded-2xl bg-white border border-[#C0C9BB] shadow-sm space-y-3';
      box.innerHTML = `
        <h3 class="text-sm font-bold text-[#00450D]">Kalkulator AI Waste-to-Wealth</h3>
        ${lastPhoto ? `<img src="${lastPhoto}" alt="Foto Hasil Scan" class="w-full h-40 object-cover rounded-xl border border-[#C0C9BB]" />` : ''}
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <select id="wtw-type" class="rounded-lg border border-[#C0C9BB] text-sm p-2">
            ${Object.keys(RATES).map((k) => `<option value="${k}">${k}</option>`).join('')}
          </select>
          <input id="wtw-kg" type="number" min="0.5" step="0.5" value="2" class="rounded-lg border border-[#C0C9BB] text-sm p-2" placeholder="Berat (kg)" />
        </div>
        <div id="wtw-result" class="p-3 rounded-xl bg-[#F2F5EC] text-xs text-[#191D17] space-y-1"></div>
        <div class="flex gap-2">
          <button type="button" id="wtw-sell-btn" class="w-full py-2 px-3 rounded-xl bg-[#00450D] text-white text-xs font-semibold">Jual ke Marketplace (+GreenScore)</button>
        </div>
        <p id="wtw-status" class="hidden text-xs font-medium text-[#166534]"></p>
      `;
      main.prepend(box);

      const typeEl = box.querySelector('#wtw-type');
      const kgEl = box.querySelector('#wtw-kg');
      const resEl = box.querySelector('#wtw-result');
      const statusEl = box.querySelector('#wtw-status');

      function updateCalc() {
        const rate = RATES[typeEl.value] || RATES['Plastik PET'];
        const kg = Math.max(0.5, Number(kgEl.value) || 1);
        const totalRp = Math.round(kg * rate.price).toLocaleString('id-ID');
        const pts = Math.round(kg * rate.pts);
        const co2 = (kg * rate.co2).toFixed(1);
        resEl.innerHTML = `
          <div>Estimasi Nilai Ekonomi: <b>Rp ${totalRp}</b></div>
          <div>Potensi Poin: <b>+${pts} GreenScore</b> • CO₂ Terselamatkan: <b>${co2} kg</b></div>
        `;
      }

      typeEl.addEventListener('change', updateCalc);
      kgEl.addEventListener('input', updateCalc);
      updateCalc();

      box.querySelector('#wtw-sell-btn').addEventListener('click', () => {
        document.getElementById('sell-title').value = `${typeEl.value} (${kgEl.value} kg)`;
        document.getElementById('sell-weight').value = kgEl.value;
        openSellModal();
      });
    } catch {
      // Ignore
    }
  }

  async function renderLiveNotifications() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const res = await fetch('/api/notifications');
      const data = await res.json();
      let localNotifs = [];
      try {
        localNotifs = JSON.parse(localStorage.getItem('greenloop_local_notifications') || '[]');
      } catch {
        localNotifs = [];
      }
      const items = [...localNotifs, ...(data.items || [])];
      if (!items.length) return;

      const main = doc.querySelector('main') || doc.body;
      const section = doc.createElement('section');
      section.className = 'px-4 pt-3 pb-2 space-y-2';
      section.innerHTML = `<h3 class="text-xs font-bold uppercase tracking-wider text-[#00450D]">Notifikasi Terbaru (Live)</h3>`;
      items.slice(0, 5).forEach((item) => {
        const card = doc.createElement('div');
        card.className = 'p-3 rounded-xl bg-white border border-[#C0C9BB] shadow-sm';
        card.innerHTML = `
          <p class="text-sm font-semibold text-[#191D17]">${item.title}</p>
          <p class="text-xs text-[#41493E] mt-0.5">${item.message}</p>
        `;
        section.appendChild(card);
      });
      main.prepend(section);
    } catch {
      // Ignore
    }
  }

  async function renderLiveActivities() {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.body) return;
      const res = await fetch('/api/activities');
      const data = await res.json();
      const items = data.items || [];
      if (!items.length) return;

      const main = doc.querySelector('main') || doc.body;
      const section = doc.createElement('section');
      section.className = 'px-4 pt-3 pb-2 space-y-2';
      section.innerHTML = `<h3 class="text-xs font-bold uppercase tracking-wider text-[#00450D]">Riwayat Pesanan &amp; Scan Terbaru</h3>`;

      const localOrders = JSON.parse(localStorage.getItem('greenloop_local_orders') || '[]');
      localOrders.slice(0, 5).forEach((ord) => {
        const isPending = ord.status === 'Menunggu Pembayaran';
        const card = doc.createElement('div');
        card.className = 'p-3 rounded-xl bg-white border border-[#C0C9BB] flex items-center justify-between gap-2 shadow-sm';
        card.innerHTML = `
          <div>
            <p class="text-sm font-semibold text-[#191D17]">${ord.title}</p>
            <p class="text-xs text-[#41493E]">Rp ${ord.totalRp} • <span class="${isPending ? 'text-amber-700 font-semibold' : 'text-[#166534] font-semibold'}">${ord.status}</span></p>
          </div>
          ${isPending ? `<button type="button" class="gl-pay-ord-btn px-2.5 py-1 rounded-lg bg-[#00450D] text-white text-xs font-semibold">Bayar QRIS</button>` : `<span class="text-xs font-bold text-[#166534]">✓</span>`}
        `;
        const payBtn = card.querySelector('.gl-pay-ord-btn');
        if (payBtn) {
          payBtn.addEventListener('click', () => {
            showActionModal({
              title: 'Pembayaran QRIS',
              message: `${ord.title}\nTotal: Rp ${ord.totalRp}\n\nKlik Konfirmasi Pembayaran setelah scan QRIS.`,
              confirmText: 'Bayar Sekarang',
              onConfirm: (_, showStatus) => {
                ord.status = 'Lunas ✓';
                localStorage.setItem('greenloop_local_orders', JSON.stringify(localOrders));
                payBtn.replaceWith(Object.assign(doc.createElement('span'), { className: 'text-xs font-bold text-[#166534]', textContent: 'Lunas ✓' }));
                showStatus('Pembayaran QRIS berhasil! Status pesanan diperbarui menjadi Lunas ✓.');
              }
            });
          });
        }
        section.appendChild(card);
      });
      items.slice(0, 5).forEach((item) => {
        const card = doc.createElement('div');
        card.className = 'p-3 rounded-xl bg-white border border-[#C0C9BB] flex items-center justify-between gap-2 shadow-sm';
        card.innerHTML = `
          <div>
            <p class="text-sm font-semibold text-[#191D17]">${item.title}</p>
            <p class="text-xs text-[#41493E]">${item.type === 'marketplace' ? 'Pesanan &amp; Pembayaran' : 'Scan AI'} • ${new Date(item.createdAt).toLocaleString('id-ID')}</p>
          </div>
          <span class="text-xs font-bold text-[#166534]">+${item.points} pts</span>
        `;
        section.appendChild(card);
      });
      main.prepend(section);
    } catch {
      // Ignore
    }
  }

  async function refreshLiveStats() {
    const bar = document.getElementById('live-sync-bar');
    if (!bar) return;
    try {
      const [dashRes, actRes] = await Promise.all([fetch('/api/dashboard'), fetch('/api/activities')]);
      const dash = await dashRes.json();
      const act = await actRes.json();
      bar.textContent = `Live Sync: ${dash.totalRecycledKg ?? 0} kg Daur Ulang • ${dash.totalCo2SavedKg ?? 0} kg CO₂ • ${(act.items || []).length} Aktivitas`;
    } catch {
      bar.textContent = '';
    }
  }

  const sellModal = document.getElementById('sell-modal');
  const closeSellBtn = document.getElementById('close-sell-btn');
  const sellForm = document.getElementById('sell-form');
  const sellStatus = document.getElementById('sell-status');

  function openSellModal() {
    sellStatus.classList.add('hidden');
    const preview = document.getElementById('sell-photo-preview');
    const lastPhoto = sessionStorage.getItem('greenloop_last_scan_photo');
    if (preview) {
      if (lastPhoto) {
        preview.src = lastPhoto;
        preview.classList.remove('hidden');
      } else {
        preview.classList.add('hidden');
      }
    }
    sellModal.classList.remove('hidden');
  }

  closeSellBtn.addEventListener('click', () => sellModal.classList.add('hidden'));
  let sellSubmitting = false;
  sellForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sellSubmitting) return;
    sellSubmitting = true;
    const title = document.getElementById('sell-title').value.trim();
    const category = document.getElementById('sell-category').value;
    const weightKg = Number(document.getElementById('sell-weight').value);
    const pricePerKg = Number(document.getElementById('sell-price').value);
    const location = document.getElementById('sell-location').value.trim();

    try {
      const res = await fetch('/api/marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, category, weightKg, pricePerKg, location })
      });
      const data = await res.json();
      if (!res.ok) {
        sellStatus.textContent = data.error || 'Silakan masuk terlebih dahulu untuk menawarkan material.';
        sellStatus.className = 'text-xs font-medium text-red-600';
      } else {
        sellForm.reset();
        sellModal.classList.add('hidden');
        if (currentUser) {
          const ptsPerKg = { Plastik: 25, Kertas: 15, Logam: 40, Kaca: 12 };
          const earned = Math.round(weightKg * (ptsPerKg[category] || 25));
          currentUser.greenScore = (currentUser.greenScore || 0) + earned;
          localStorage.setItem(`greenloop_score_${currentUser.id}`, String(currentUser.greenScore));
          authStatusArea.innerHTML = `
            <span class="text-xs font-medium hidden sm:inline">${currentUser.name} (${currentUser.greenScore} pts)</span>
            <button id="logout-btn" type="button" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-100 text-red-800 hover:bg-red-200">Keluar</button>
          `;
          document.getElementById('logout-btn').addEventListener('click', async () => {
            if (currentUser) localStorage.removeItem(`greenloop_score_${currentUser.id}`);
            await fetch('/api/auth/logout', { method: 'POST' });
            refreshSession();
          });
          syncUserProfileInIframe();
        }
        refreshLiveStats();
        const mktScreen = currentMode === 'apk' ? 'greenloop_ai_waste_marketplace_apk' : 'greenloop_ai_waste_marketplace_web';
        loadScreen(mktScreen);
        return;
      }
      sellStatus.classList.remove('hidden');
    } catch {
      sellStatus.textContent = 'Gagal terhubung ke server.';
      sellStatus.className = 'text-xs font-medium text-red-600';
      sellStatus.classList.remove('hidden');
    } finally {
      sellSubmitting = false;
    }
  });

  const infoModal = document.getElementById('info-modal');
  const infoTitle = document.getElementById('info-modal-title');
  const infoMessage = document.getElementById('info-modal-message');
  const infoInput = document.getElementById('info-modal-input');
  const infoStatus = document.getElementById('info-modal-status');
  const infoConfirmBtn = document.getElementById('info-confirm-btn');
  const infoCancelBtn = document.getElementById('info-cancel-btn');
  const closeInfoBtn = document.getElementById('close-info-btn');
  let infoConfirmHandler = null;

  function showActionModal({ title, message, withInput = false, placeholder = '', confirmText = 'Simpan', onConfirm = null }) {
    infoTitle.textContent = title;
    infoMessage.textContent = message;
    infoStatus.classList.add('hidden');
    infoInput.value = '';
    infoInput.placeholder = placeholder;
    infoInput.classList.toggle('hidden', !withInput);
    infoConfirmBtn.textContent = confirmText;
    infoConfirmBtn.classList.toggle('hidden', !onConfirm);
    infoConfirmHandler = onConfirm;
    infoModal.classList.remove('hidden');
  }

  closeInfoBtn.addEventListener('click', () => infoModal.classList.add('hidden'));
  infoCancelBtn.addEventListener('click', () => infoModal.classList.add('hidden'));
  infoConfirmBtn.addEventListener('click', () => {
    if (infoConfirmHandler) {
      infoConfirmHandler(infoInput.value.trim(), (msg) => {
        infoStatus.textContent = msg;
        infoStatus.classList.remove('hidden');
      });
    }
  });

  const payoutModal = document.getElementById('payout-modal');
  const closePayoutBtn = document.getElementById('close-payout-btn');
  const payoutForm = document.getElementById('payout-form');
  const payoutStatus = document.getElementById('payout-status');

  function openPayoutModal() {
    payoutStatus.classList.add('hidden');
    const saved = localStorage.getItem('greenloop_payout_method');
    if (saved) {
      payoutStatus.textContent = `Metode aktif saat ini: ${saved}`;
      payoutStatus.classList.remove('hidden');
    }
    payoutModal.classList.remove('hidden');
  }

  closePayoutBtn.addEventListener('click', () => payoutModal.classList.add('hidden'));
  payoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const provider = document.getElementById('payout-provider').value;
    const number = document.getElementById('payout-number').value.trim();
    const holder = document.getElementById('payout-holder').value.trim();
    const formatted = `${provider} - ${number} (a.n. ${holder})`;
    localStorage.setItem('greenloop_payout_method', formatted);
    payoutStatus.textContent = `Berhasil disimpan! Metode aktif: ${formatted}`;
    payoutStatus.classList.remove('hidden');
  });

  renderNav();
  refreshSession();
  refreshLiveStats();
})();
