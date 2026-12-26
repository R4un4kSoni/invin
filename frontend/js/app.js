    // ---------- Mobile nav ----------
    const menuToggle = document.getElementById('menuToggle');
    const navLinks = document.getElementById('navLinks');

    menuToggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
      menuToggle.textContent = open ? '✕' : '☰';
    });

    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.textContent = '☰';
      });
    });

    // ---------- Inventory demo (localStorage) ----------
    const STORAGE_KEY = 'invin-demo-items';
    const defaultItems = [
      { id: uid(), name: 'Sneakers', qty: 24, color: '#FF8A3D' },
      { id: uid(), name: 'Hoodies', qty: 15, color: '#4D7CFE' },
      { id: uid(), name: 'Stickers', qty: 42, color: '#FF5CA8' },
      { id: uid(), name: 'Water bottles', qty: 18, color: '#7AE7C7' },
      { id: uid(), name: 'Notebooks', qty: 31, color: '#A86BFA' }
    ];

    const palette = ['#FF8A3D', '#4D7CFE', '#FF5CA8', '#C6F806', '#A86BFA', '#7AE7C7', '#FFE66D', '#FF7A7A'];
    let items = loadItems();

    const itemForm = document.getElementById('itemForm');
    const itemName = document.getElementById('itemName');
    const itemQty = document.getElementById('itemQty');
    const inventoryList = document.getElementById('inventoryList');
    const chartCanvas = document.getElementById('stockChart');

    function uid() {
      return 'id-' + Math.random().toString(36).slice(2, 10);
    }

    function loadItems() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultItems.slice();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          return parsed
            .filter(it => it && typeof it.name === 'string')
            .map((it, i) => ({
              id: it.id || uid(),
              name: String(it.name).slice(0, 28),
              qty: Math.max(1, Math.min(999, Number(it.qty) || 1)),
              color: it.color || palette[i % palette.length]
            }));
        }
        return defaultItems.slice();
      } catch (e) {
        return defaultItems.slice();
      }
    }

    function saveItems() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      } catch (e) {
        // localStorage may be unavailable; the demo still works in-memory
      }
    }

    function escapeHTML(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
    }

    function renderList() {
      if (!items.length) {
        inventoryList.innerHTML = '<li class="empty-state">No items yet. Add your first one above! ✨</li>';
        return;
      }

      inventoryList.innerHTML = items.map(item => `
        <li class="inventory-item">
          <div class="left">
            <span class="swatch" style="background:${item.color}"></span>
            <span class="name" title="${escapeHTML(item.name)}">${escapeHTML(item.name)}</span>
          </div>
          <div class="right">
            <span class="qty">${item.qty}</span>
            <button class="del-btn" type="button" aria-label="Remove ${escapeHTML(item.name)}" data-id="${item.id}">✕</button>
          </div>
        </li>
      `).join('');
    }

    function renderChart() {
      const ctx = chartCanvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      const rect = chartCanvas.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(220, Math.floor(rect.height));

      chartCanvas.width = Math.floor(width * dpr);
      chartCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const padding = { top: 20, right: 20, bottom: 42, left: 42 };
      const innerW = width - padding.left - padding.right;
      const innerH = height - padding.top - padding.bottom;

      // Background grid
      ctx.strokeStyle = '#E7E7EF';
      ctx.lineWidth = 1;
      ctx.fillStyle = '#777';
      ctx.font = '12px DM Sans, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      const maxQty = Math.max(10, ...items.map(i => i.qty));
      const niceMax = Math.ceil(maxQty / 5) * 5;
      const ticks = 5;

      for (let i = 0; i <= ticks; i++) {
        const value = Math.round((niceMax / ticks) * i);
        const y = padding.top + innerH - (value / niceMax) * innerH;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();
        ctx.fillText(String(value), padding.left - 8, y);
      }

      if (!items.length) {
        ctx.save();
        ctx.fillStyle = '#888';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '15px DM Sans, sans-serif';
        ctx.fillText('Add items to see your graph 📊', width / 2, height / 2);
        ctx.restore();
        return;
      }

      const gap = Math.max(8, innerW * 0.04);
      const barW = Math.min(72, (innerW - gap * (items.length + 1)) / items.length);
      const totalBarsW = items.length * barW + (items.length - 1) * gap;
      let x = padding.left + (innerW - totalBarsW) / 2;

      items.forEach((item) => {
        const barH = Math.max(2, (item.qty / niceMax) * innerH);
        const y = padding.top + innerH - barH;
        const radius = Math.min(10, barW / 4);

        // Bar
        ctx.beginPath();
        roundedTopRect(ctx, x, y, barW, barH, radius);
        ctx.fillStyle = item.color;
        ctx.fill();
        ctx.strokeStyle = '#1A1A1A';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Value label
        ctx.fillStyle = '#1A1A1A';
        ctx.font = 'bold 12px DM Sans, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(item.qty), x + barW / 2, y - 4);

        // X label
        ctx.fillStyle = '#555';
        ctx.font = '12px DM Sans, sans-serif';
        ctx.textBaseline = 'top';
        const label = item.name.length > 8 ? item.name.slice(0, 7) + '…' : item.name;
        ctx.fillText(label, x + barW / 2, padding.top + innerH + 10);

        x += barW + gap;
      });

      // Axes
      ctx.strokeStyle = '#1A1A1A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padding.left, padding.top);
      ctx.lineTo(padding.left, padding.top + innerH);
      ctx.lineTo(width - padding.right, padding.top + innerH);
      ctx.stroke();
    }

    function roundedTopRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h);
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.lineTo(x + w - radius, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
    }

    function render() {
      renderList();
      renderChart();
    }

    itemForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = itemName.value.trim();
      const qty = Math.max(1, Math.min(999, parseInt(itemQty.value, 10) || 1));
      if (!name) return;

      const existing = items.find(i => i.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        existing.qty = Math.min(999, existing.qty + qty);
      } else {
        items.unshift({
          id: uid(),
          name: name.slice(0, 28),
          qty,
          color: palette[items.length % palette.length]
        });
      }

      saveItems();
      render();
      itemForm.reset();
      itemQty.value = 10;
      itemName.focus();
    });

    inventoryList.addEventListener('click', (e) => {
      const btn = e.target.closest('.del-btn');
      if (!btn) return;
      items = items.filter(item => item.id !== btn.dataset.id);
      saveItems();
      render();
    });

    // Redraw chart on resize
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderChart, 120);
    });

    // ---------- Contact form (mailto) ----------
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');

    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const subject = document.getElementById('subject').value.trim() || 'Hello from the Invin website';
      const message = document.getElementById('message').value.trim();

      const body = `Hi Riko Studio,\n\n${message}\n\n— ${name}\n${email}`;
      const mailto = `mailto:rik.studi0.is@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      formStatus.textContent = 'Opening your email app... if nothing happens, email us at hello@rikostudio.com.';
      formStatus.classList.add('show');
      window.location.href = mailto;
      contactForm.reset();
    });

    // ---------- Footer year ----------
    document.getElementById('year').textContent = new Date().getFullYear();

    // ---------- Initial render ----------
    render();