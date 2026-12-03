/**
 * app.js - Library Management System (Small Library SaaS)
 * Full Responsive Web App with Blue Gradient Theme, Lucide Icons,
 * Mobile-First Native App Experience matching Wireframe Screens 1-7,
 * and Comprehensive Client-Side State Management.
 */

const SYSTEM_TODAY = new Date().toISOString().split('T')[0];

const App = {
  // ------------------------------------------------------------------------
  // State Management
  // ------------------------------------------------------------------------
  state: {
    currentUser: {
      role: 'admin',
      name: 'ผู้ดูแลระบบ (Admin)'
    },
    activeView: 'search', // Default to Search/Home as in Screen 3
    previousView: 'search',
    books: [],
    members: [],
    transactions: [],
    categories: [],
    selectedCategoryFilter: 'ทั้งหมด',
    selectedBookToDelete: null,
    // Borrow form active selection state
    selectedBorrowMemberId: 'M-001',
    selectedBorrowBookId: 1,
    // Return form active selection state
    selectedReturnMemberId: 'M-001',
    selectedReturnTrxIds: ['TRX-103']
  },

  init() {
    this.loadData();
    this.bindEvents();
    this.populateDropdowns();
    this.renderCategoryChips();
    this.updateUserInterface();
    this.switchView('search');
    const fab = document.getElementById('btn-fab-add-book');
    if (fab) {
      fab.style.display = (this.state.activeView === 'books') ? 'flex' : 'none';
    }
    this.refreshIcons();
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  formatThaiDate(dateStr) {
    if (!dateStr) return '-';
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}/${parts[0]}`;
      }
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  },

  loadData() {
    const savedBooks = localStorage.getItem('saas_lib_books');
    const savedTrx = localStorage.getItem('saas_lib_trx');
    const savedRole = localStorage.getItem('saas_lib_role');

    this.state.books = savedBooks ? JSON.parse(savedBooks) : JSON.parse(JSON.stringify(INITIAL_BOOKS));
    this.state.members = JSON.parse(JSON.stringify(INITIAL_MEMBERS));
    this.state.transactions = savedTrx ? JSON.parse(savedTrx) : JSON.parse(JSON.stringify(INITIAL_TRANSACTIONS));
    this.state.categories = [...INITIAL_CATEGORIES];

    if (savedRole === 'public') {
      this.state.currentUser = { role: 'public', name: 'สมาชิกทั่วไป (Public)' };
    } else {
      this.state.currentUser = { role: 'admin', name: 'ผู้ดูแลระบบ (Admin)' };
    }
  },

  saveData() {
    localStorage.setItem('saas_lib_books', JSON.stringify(this.state.books));
    localStorage.setItem('saas_lib_trx', JSON.stringify(this.state.transactions));
    localStorage.setItem('saas_lib_role', this.state.currentUser.role);
    this.updateSidebarCounters();
  },

  resetMockData() {
    if (confirm('คุณต้องการรีเซ็ตข้อมูลจำลองทั้งหมดกลับสู่ค่าเริ่มต้นตาม Wireframe ใช่หรือไม่?')) {
      localStorage.removeItem('saas_lib_books');
      localStorage.removeItem('saas_lib_trx');
      localStorage.removeItem('saas_lib_role');
      this.loadData();
      this.updateUserInterface();
      this.populateDropdowns();
      this.renderCategoryChips();
      this.renderCurrentView();
      this.closeProfileDrawer();
      this.showToast('รีเซ็ตข้อมูลสำเร็จ', 'ข้อมูลระบบถูกคืนค่าเริ่มต้นตาม Wireframe ต้นแบบแล้ว', 'warning');
    }
  },

  // ------------------------------------------------------------------------
  // 1. Navigation & Routing (Strictly NO FR-xx)
  // ------------------------------------------------------------------------
  switchView(viewName) {
    // กำหนดสิทธิ์: บันทึกยืม/คืน และจัดการหนังสือสำหรับ Admin
    const adminViews = ['books', 'borrow', 'return'];
    if (adminViews.includes(viewName) && this.state.currentUser.role !== 'admin') {
      this.showToast('จำกัดสิทธิ์ผู้ดูแลระบบ', 'กรุณาเข้าสู่ระบบในฐานะผู้ดูแลเพื่อเข้าถึงฟังก์ชันนี้', 'danger');
      this.switchView('login');
      return;
    }

    this.state.previousView = this.state.activeView;
    this.state.activeView = viewName;

    // 1. Active Link บน Sidebar
    document.querySelectorAll('.nav-item-link').forEach(link => {
      if (link.getAttribute('data-view') === viewName) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    // 2. Active Tab บน Mobile Bottom Navigation
    document.querySelectorAll('.bottom-nav-tab').forEach(tab => {
      const tabView = tab.getAttribute('data-view');
      if (tabView === viewName || (tabView === 'borrow' && (viewName === 'borrow' || viewName === 'return'))) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    // 3. สลับ View Section
    document.querySelectorAll('.screen-view').forEach(v => v.classList.remove('active'));
    const target = document.getElementById(`view-${viewName}`);
    if (target) target.classList.add('active');

    // 4. ตั้งค่า Data Active View และควบคุม FAB (+)
    document.body.setAttribute('data-active-view', viewName);
    const fab = document.getElementById('btn-fab-add-book');
    if (fab) {
      fab.style.display = (viewName === 'books') ? 'flex' : 'none';
    }

    // 5. ปิด Sidebar & Profile Drawer
    this.closeMobileSidebar();
    this.closeProfileDrawer();

    // 5. ปรับเปลี่ยน Topbar Header ตาม Wireframe
    this.updateTopbarForView(viewName);

    // 6. เลื่อน Scroll กลับบนสุด
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // 7. เรนเดอร์หน้าจอเป้าหมาย
    this.renderCurrentView();
    this.refreshIcons();
  },

  goBack() {
    if (this.state.activeView === 'search') return;
    this.switchView('search');
  },

  updateTopbarForView(viewName) {
    const headingElem = document.getElementById('topbar-main-heading');
    const subElem = document.getElementById('topbar-sub-caption');
    const backBtn = document.getElementById('btn-mobile-back');
    const hamburgerBtn = document.getElementById('btn-toggle-sidebar');
    const brandBadge = document.getElementById('mobile-header-brand');
    const titleGroup = document.getElementById('page-title-group');
    const filterBtn = document.getElementById('btn-topbar-history-filter');

    const viewHeadings = {
      search: { title: 'ห้องสมุดขนาดเล็ก', sub: 'Small Library' },
      books: { title: 'จัดการข้อมูลหนังสือ', sub: 'คลังหนังสือ เพิ่ม แก้ไข ลบ และตรวจสอบสต็อกคงเหลือ' },
      status: { title: 'สถานะหนังสือ', sub: 'สถิติสต็อกพร้อมยืม และอัตราส่วนการยืมในคลัง' },
      borrow: { title: 'บันทึกการยืมหนังสือ', sub: 'ทำรายการยืมสำหรับสมาชิกและตรวจสอบความพร้อม' },
      return: { title: 'บันทึกการคืนหนังสือ', sub: 'บันทึกรับคืนหนังสือและปรับปรุงยอดสต็อกคงเหลือ' },
      history: { title: 'ประวัติการยืม-คืน', sub: 'รายงานและประวัติย้อนหลังทั้งหมด' },
      dashboard: { title: 'ภาพรวมระบบ (Dashboard)', sub: 'สรุปข้อมูล สถิติ และสถานะการทำงานของห้องสมุด' },
      login: { title: 'เข้าสู่ระบบผู้ดูแล', sub: 'ห้องสมุดขนาดเล็ก (Small Library)' }
    };

    if (viewHeadings[viewName]) {
      if (headingElem) headingElem.textContent = viewHeadings[viewName].title;
      if (subElem) subElem.textContent = viewHeadings[viewName].sub;
    }

    const isMobile = window.innerWidth <= 767;

    // Mobile View Specific Topbar Adjustments (Matching Screens 1-7)
    if (viewName === 'search') {
      // Screen 3: Home / Search - Show Hamburger and Brand on mobile
      if (backBtn) backBtn.style.display = 'none';
      if (hamburgerBtn) hamburgerBtn.style.display = isMobile ? 'flex' : 'none';
      if (brandBadge) brandBadge.style.display = isMobile ? 'flex' : 'none';
      if (titleGroup) titleGroup.style.display = isMobile ? 'none' : 'flex';
    } else {
      // Sub-screens: Manage, Status, Borrow, Return, History, Login - Show Back button on mobile
      if (backBtn) backBtn.style.display = isMobile ? 'flex' : 'none';
      if (hamburgerBtn) hamburgerBtn.style.display = 'none';
      if (brandBadge) brandBadge.style.display = 'none';
      if (titleGroup) titleGroup.style.display = 'flex';
    }

    // Filter button only visible on Screen 7 (History)
    if (filterBtn) {
      filterBtn.style.display = (viewName === 'history' && isMobile) ? 'flex' : 'none';
    }
  },

  renderCurrentView() {
    this.updateSidebarCounters();

    switch (this.state.activeView) {
      case 'search':
        this.renderCatalogGrid();
        break;
      case 'books':
        this.renderBooksView();
        break;
      case 'status':
        this.renderStatusView();
        break;
      case 'borrow':
        this.renderBorrowView();
        break;
      case 'return':
        this.renderReturnView();
        break;
      case 'history':
        this.renderHistoryView();
        break;
      case 'dashboard':
        this.renderDashboard();
        break;
      case 'login':
        const form = document.getElementById('form-login-saas');
        if (form) {
          Validator.clearFormErrors(form);
        }
        break;
    }
    this.refreshIcons();
  },

  updateUserInterface() {
    const isAdmin = this.state.currentUser.role === 'admin';
    const roleText = document.getElementById('drawer-toggle-role-text');
    const authText = document.getElementById('drawer-auth-text');
    const sidebarName = document.getElementById('sidebar-user-name');
    const sidebarRole = document.getElementById('sidebar-user-role');
    const sidebarAvatar = document.getElementById('sidebar-user-avatar');
    const topbarAvatar = document.getElementById('topbar-avatar-thumb');
    const topbarRole = document.getElementById('topbar-role-text');
    const drawerName = document.getElementById('drawer-user-name');
    const drawerRole = document.getElementById('drawer-user-role');
    const drawerAvatar = document.getElementById('drawer-avatar-thumb');
    const adminLabel = document.getElementById('nav-admin-section-label');
    const tabAuthLabel = document.getElementById('tab-auth-label');

    if (isAdmin) {
      if (roleText) roleText.textContent = 'สลับเป็นสมาชิกทั่วไป';
      if (authText) authText.textContent = 'ออกจากระบบ';
      if (sidebarName) sidebarName.textContent = 'ผู้ดูแลระบบ (Admin)';
      if (sidebarRole) sidebarRole.textContent = 'สิทธิ์การจัดการเต็มรูปแบบ';
      if (sidebarAvatar) sidebarAvatar.textContent = 'A';
      if (topbarAvatar) topbarAvatar.textContent = 'A';
      if (topbarRole) topbarRole.textContent = 'ผู้ดูแลระบบ';
      if (drawerName) drawerName.textContent = 'ผู้ดูแลระบบ (Admin)';
      if (drawerRole) drawerRole.textContent = 'สิทธิ์การจัดการเต็มรูปแบบ';
      if (drawerAvatar) drawerAvatar.textContent = 'A';
      if (adminLabel) adminLabel.style.display = 'block';
      if (tabAuthLabel) tabAuthLabel.textContent = 'ผู้ดูแล';
    } else {
      if (roleText) roleText.textContent = 'สลับเป็นผู้ดูแล';
      if (authText) authText.textContent = 'เข้าสู่ระบบ';
      if (sidebarName) sidebarName.textContent = 'สมาชิกทั่วไป (Public)';
      if (sidebarRole) sidebarRole.textContent = 'สิทธิ์ค้นหาและดูข้อมูล';
      if (sidebarAvatar) sidebarAvatar.textContent = 'U';
      if (topbarAvatar) topbarAvatar.textContent = 'U';
      if (topbarRole) topbarRole.textContent = 'สมาชิกทั่วไป';
      if (drawerName) drawerName.textContent = 'สมาชิกทั่วไป (Public)';
      if (drawerRole) drawerRole.textContent = 'สิทธิ์ค้นหาและดูข้อมูล';
      if (drawerAvatar) drawerAvatar.textContent = 'U';
      if (adminLabel) adminLabel.style.display = 'none';
      if (tabAuthLabel) tabAuthLabel.textContent = 'เข้าสู่ระบบ';
    }
  },

  updateSidebarCounters() {
    const bookCountElem = document.getElementById('badge-total-books-count');
    const overdueCountElem = document.getElementById('badge-overdue-loans-count');
    const overdueList = this.getOverdueList();

    if (bookCountElem) bookCountElem.textContent = this.state.books.length;
    if (overdueCountElem) overdueCountElem.textContent = overdueList.length;
  },

  getOverdueList() {
    const today = new Date(SYSTEM_TODAY);
    return this.state.transactions.filter(t => t.status === 'borrowed' && new Date(t.dueDate) < today);
  },

  // ------------------------------------------------------------------------
  // 2. View Renderers (Direct Wireframe Matching 1-7)
  // ------------------------------------------------------------------------

  /**
   * SCREEN 3: หน้าแรก / ค้นหาหนังสือ (Wireframe Screen 3)
   */
  renderCatalogGrid() {
    const searchInp = document.getElementById('catalog-search-input');
    const clearBtn = document.getElementById('btn-clear-search');
    const container = document.getElementById('catalog-cards-container');
    const countLabel = document.getElementById('catalog-count-label');

    const keyword = searchInp ? searchInp.value.trim().toLowerCase() : '';
    if (clearBtn) clearBtn.style.display = keyword ? 'block' : 'none';

    const cat = this.state.selectedCategoryFilter;

    const filtered = this.state.books.filter(b => {
      const matchK = !keyword || b.title.toLowerCase().includes(keyword) || b.author.toLowerCase().includes(keyword) || (b.category && b.category.toLowerCase().includes(keyword));
      const matchC = (cat === 'ทั้งหมด') || (b.category === cat);
      return matchK && matchC;
    });

    if (countLabel) countLabel.textContent = `พบ ${filtered.length} เล่ม`;
    if (!container) return;

    if (filtered.length === 0) {
      container.innerHTML = `<div style="text-align: center; padding: 48px 20px; color: var(--color-text-muted); font-size: 14px;">ไม่พบหนังสือที่ตรงกับคำค้นหา "${this.escapeHtml(keyword)}"</div>`;
      return;
    }

    // Exact Wireframe Screen 3 Layout: Book squircle icon + Title + Author + Status Badge
    container.innerHTML = filtered.map(b => {
      const avail = b.totalCopies - b.borrowedCopies;
      const isAvailable = avail > 0;

      const badgeHtml = isAvailable
        ? `<div class="card-status-pill badge-available">
             <i data-lucide="check-circle-2"></i>
             <span>พร้อมยืม (คงเหลือ ${avail}/${b.totalCopies})</span>
           </div>`
        : `<div class="card-status-pill badge-borrowed">
             <i data-lucide="x-circle"></i>
             <span>ถูกยืมหมด (คงเหลือ 0/${b.totalCopies})</span>
           </div>`;

      return `
        <div class="mobile-catalog-card" onclick="App.openBookDetailModal(${b.id})">
          <div class="card-left-squircle">
            <i data-lucide="book-open"></i>
          </div>
          <div class="card-center-meta">
            <h3 class="card-book-title">${this.escapeHtml(b.title)}</h3>
            <p class="card-book-author">ผู้แต่ง: ${this.escapeHtml(b.author)}</p>
            ${badgeHtml}
          </div>
        </div>
      `;
    }).join('');
  },

  renderCategoryChips() {
    const container = document.getElementById('catalog-category-chips');
    if (!container) return;

    container.innerHTML = this.state.categories.map(cat => {
      const isActive = cat === this.state.selectedCategoryFilter;
      return `
        <button type="button" class="category-chip-btn ${isActive ? 'active' : ''}" onclick="App.selectCategoryFilter('${this.escapeHtml(cat)}')">
          ${this.escapeHtml(cat)}
        </button>
      `;
    }).join('');
  },

  selectCategoryFilter(cat) {
    this.state.selectedCategoryFilter = cat;
    this.renderCategoryChips();
    this.renderCatalogGrid();
    this.refreshIcons();
  },

  /**
   * SCREEN 2: จัดการข้อมูลหนังสือ (Wireframe Screen 2)
   */
  renderBooksView() {
    const searchInp = document.getElementById('books-search-input');
    const catSel = document.getElementById('books-category-select');
    const statusSel = document.getElementById('books-status-select');
    const mobileContainer = document.getElementById('books-mobile-cards-container');
    const desktopTbody = document.getElementById('books-table-body');

    const keyword = searchInp ? searchInp.value.trim().toLowerCase() : '';
    const cat = catSel ? catSel.value : 'ทั้งหมด';
    const status = statusSel ? statusSel.value : 'all';

    const filtered = this.state.books.filter(b => {
      const matchK = !keyword || b.title.toLowerCase().includes(keyword) || b.author.toLowerCase().includes(keyword) || (b.code && b.code.toLowerCase().includes(keyword));
      const matchC = (cat === 'ทั้งหมด') || (b.category === cat);
      const avail = b.totalCopies - b.borrowedCopies;
      let matchS = true;
      if (status === 'available') matchS = avail > 0;
      if (status === 'empty') matchS = avail === 0;
      return matchK && matchC && matchS;
    });

    // 1. Mobile Cards (Exact Wireframe Screen 2 Layout)
    if (mobileContainer) {
      if (filtered.length === 0) {
        mobileContainer.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--color-text-muted);">ไม่พบข้อมูลหนังสือ</div>`;
      } else {
        mobileContainer.innerHTML = filtered.map(b => {
          const avail = b.totalCopies - b.borrowedCopies;
          return `
            <div class="mobile-book-manage-card">
              <div class="card-left-squircle">
                <i data-lucide="book-open"></i>
              </div>
              <div class="card-center-meta">
                <h3 class="card-book-title">${this.escapeHtml(b.title)}</h3>
                <p class="card-book-author" style="margin-bottom: 0;">${this.escapeHtml(b.author)} • คงเหลือ ${avail}/${b.totalCopies} เล่ม</p>
              </div>
              <div class="card-right-actions">
                <button type="button" class="btn-action-round btn-edit" onclick="App.openEditModal(${b.id})" title="แก้ไข">
                  <i data-lucide="pencil"></i>
                </button>
                <button type="button" class="btn-action-round btn-delete" onclick="App.openDeleteModal(${b.id})" title="ลบ">
                  <i data-lucide="trash-2"></i>
                </button>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    // 2. Desktop Table
    if (desktopTbody) {
      if (filtered.length === 0) {
        desktopTbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--color-text-muted); padding: 40px;">ไม่พบข้อมูลหนังสือ</td></tr>`;
      } else {
        desktopTbody.innerHTML = filtered.map(b => {
          const avail = b.totalCopies - b.borrowedCopies;
          const statusBadge = avail > 0
            ? `<span class="status-pill-badge status-ready"><span class="badge-pulse-dot"></span>พร้อมยืม</span>`
            : `<span class="status-pill-badge status-empty"><span class="badge-pulse-dot"></span>ถูกยืมหมด</span>`;

          return `
            <tr>
              <td><code>${b.code || 'BK-' + b.id}</code></td>
              <td>
                <div style="font-weight: 700; color: var(--color-deep-navy);">${this.escapeHtml(b.title)}</div>
                <div style="font-size: 11.5px; color: var(--color-text-muted);">ISBN: ${b.isbn} | ที่ตั้ง: ${this.escapeHtml(b.location || '-')}</div>
              </td>
              <td>${this.escapeHtml(b.author)}</td>
              <td><span class="status-pill-badge" style="background: #f1f5f9; color: var(--color-text-secondary);">${this.escapeHtml(b.category)}</span></td>
              <td style="text-align: center;">
                <strong>${b.totalCopies}</strong>
                <span style="color: var(--color-text-light);"> / </span>
                <span style="color: var(--color-danger); font-weight: 600;">${b.borrowedCopies}</span>
                <span style="color: var(--color-text-light);"> / </span>
                <span style="color: var(--color-success); font-weight: 700;">${avail}</span>
              </td>
              <td>${statusBadge}</td>
              <td style="text-align: center;">
                <div style="display: inline-flex; gap: 8px;">
                  <button type="button" class="btn btn-secondary btn-sm" onclick="App.openEditModal(${b.id})" title="แก้ไข">
                    <i data-lucide="pencil" style="width: 14px; height: 14px;"></i> แก้ไข
                  </button>
                  <button type="button" class="btn btn-danger-outline btn-sm" onclick="App.openDeleteModal(${b.id})" title="ลบ">
                    <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i> ลบ
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join('');
      }
    }
  },

  /**
   * SCREEN 4: สถานะหนังสือ (Wireframe Screen 4)
   */
  renderStatusView() {
    const totalCopies = this.state.books.reduce((sum, b) => sum + b.totalCopies, 0);
    const borrowedCopies = this.state.books.reduce((sum, b) => sum + b.borrowedCopies, 0);
    const readyCopies = totalCopies - borrowedCopies;

    // 3 Stat Cards (Wireframe Screen 4: 7 เล่ม, 3 เล่ม, 4 เล่ม)
    const totalElem = document.getElementById('status-total-val');
    const readyElem = document.getElementById('status-ready-val');
    const borrowElem = document.getElementById('status-borrow-val');

    if (totalElem) totalElem.textContent = `${totalCopies} เล่ม`;
    if (readyElem) readyElem.textContent = `${readyCopies} เล่ม`;
    if (borrowElem) borrowElem.textContent = `${borrowedCopies} เล่ม`;

    // Ratio Progress Bar
    const copiesLabel = document.getElementById('status-ratio-copies-text');
    if (copiesLabel) copiesLabel.textContent = `${totalCopies} เล่ม`;

    const readyPercent = totalCopies > 0 ? Math.round((readyCopies / totalCopies) * 100) : 0;
    const borrowPercent = 100 - readyPercent;

    const progReady = document.getElementById('status-progress-ready');
    const progBorrow = document.getElementById('status-progress-borrow');
    if (progReady) progReady.style.width = `${readyPercent}%`;
    if (progBorrow) progBorrow.style.width = `${borrowPercent}%`;

    // Desktop Inventory Breakdown Table
    const breakdownTbody = document.getElementById('status-breakdown-table-body');
    if (breakdownTbody) {
      breakdownTbody.innerHTML = this.state.books.map(b => {
        const avail = b.totalCopies - b.borrowedCopies;
        const statusBadge = avail > 0
          ? `<span class="status-pill-badge status-ready"><span class="badge-pulse-dot"></span>พร้อมยืม (${avail})</span>`
          : `<span class="status-pill-badge status-empty"><span class="badge-pulse-dot"></span>ถูกยืมหมด</span>`;

        return `
          <tr>
            <td><code>${b.code || 'BK-' + b.id}</code></td>
            <td><strong>${this.escapeHtml(b.title)}</strong></td>
            <td>${this.escapeHtml(b.author)}</td>
            <td>${this.escapeHtml(b.category)}</td>
            <td>${this.escapeHtml(b.location || '-')}</td>
            <td style="text-align: center;">${b.totalCopies} / ${b.borrowedCopies} / ${avail}</td>
            <td>${statusBadge}</td>
          </tr>
        `;
      }).join('');
    }
  },

  /**
   * SCREEN 5: บันทึกการยืมหนังสือ (Wireframe Screen 5)
   */
  renderBorrowView() {
    const borrowDateInp = document.getElementById('borrow-date-input');
    const dueDateInp = document.getElementById('borrow-due-date-input');

    if (borrowDateInp && !borrowDateInp.value) {
      borrowDateInp.value = SYSTEM_TODAY;
    }
    if (dueDateInp && !dueDateInp.value) {
      const d = new Date(SYSTEM_TODAY);
      d.setDate(d.getDate() + 7);
      dueDateInp.value = d.toISOString().split('T')[0];
    }

    this.updateBorrowMemberPreview();
    this.updateBorrowBookPreview();
  },

  updateBorrowMemberPreview() {
    const member = this.state.members.find(m => m.id === this.state.selectedBorrowMemberId) || this.state.members[0];
    const nameElem = document.getElementById('borrow-prev-member-name');
    const idElem = document.getElementById('borrow-prev-member-id');
    const selectElem = document.getElementById('borrow-member-select');

    if (member) {
      if (nameElem) nameElem.textContent = member.name;
      if (idElem) idElem.textContent = `รหัสสมาชิก: ${member.id}`;
      if (selectElem) selectElem.value = member.id;
    }
  },

  updateBorrowBookPreview() {
    const book = this.state.books.find(b => b.id === Number(this.state.selectedBorrowBookId)) || this.state.books[0];
    const titleElem = document.getElementById('borrow-prev-book-title');
    const stockElem = document.getElementById('borrow-prev-book-stock');
    const selectElem = document.getElementById('borrow-book-select');
    const submitBtn = document.getElementById('btn-submit-borrow');

    if (book) {
      const avail = book.totalCopies - book.borrowedCopies;
      if (titleElem) titleElem.textContent = book.title;
      if (selectElem) selectElem.value = book.id;

      if (avail > 0) {
        if (stockElem) {
          stockElem.textContent = `คงเหลือพร้อมยืม: ${avail} เล่ม`;
          stockElem.className = 'entity-sub-stock text-green';
        }
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.style.opacity = '1';
        }
      } else {
        if (stockElem) {
          stockElem.textContent = `ถูกยืมหมด (คงเหลือ 0 เล่ม)`;
          stockElem.className = 'entity-sub-stock';
          stockElem.style.color = 'var(--color-danger)';
        }
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.style.opacity = '0.5';
        }
      }
    }
  },

  /**
   * SCREEN 6: บันทึกการคืนหนังสือ (Wireframe Screen 6)
   */
  renderReturnView() {
    const returnDateInp = document.getElementById('return-date-input');
    if (returnDateInp && !returnDateInp.value) {
      returnDateInp.value = SYSTEM_TODAY;
    }

    const member = this.state.members.find(m => m.id === this.state.selectedReturnMemberId) || this.state.members[0];
    const nameElem = document.getElementById('return-prev-member-name');
    const idElem = document.getElementById('return-prev-member-id');

    if (member) {
      if (nameElem) nameElem.textContent = member.name;
      if (idElem) idElem.textContent = `รหัสสมาชิก: ${member.id}`;
    }

    // Active borrowed books list for this member (Wireframe Screen 6)
    const container = document.getElementById('return-borrowed-items-list');
    if (!container) return;

    const activeBorrows = this.state.transactions.filter(t => t.status === 'borrowed' && t.memberId === member.id);

    if (activeBorrows.length === 0) {
      container.innerHTML = `<div style="padding: 16px; color: var(--color-text-muted); font-size: 13px; text-align: center;">สมาชิกท่านนี้ไม่มีรายการค้างส่ง</div>`;
      return;
    }

    container.innerHTML = activeBorrows.map(t => {
      const isChecked = this.state.selectedReturnTrxIds.includes(t.id);
      return `
        <label class="borrowed-select-item-card">
          <input type="checkbox" value="${t.id}" ${isChecked ? 'checked' : ''} onchange="App.toggleReturnTrxSelection('${t.id}', this.checked)">
          <div class="card-left-squircle" style="width: 40px; height: 40px; border-radius: 10px;">
            <i data-lucide="book-open"></i>
          </div>
          <div style="flex: 1;">
            <div style="font-size: 13.5px; font-weight: 700; color: var(--color-deep-navy);">${this.escapeHtml(t.bookTitle)}</div>
            <div style="font-size: 11.5px; color: var(--color-text-muted);">กำหนดคืน: ${this.formatThaiDate(t.dueDate)}</div>
          </div>
        </label>
      `;
    }).join('');

    // Desktop Return Table
    const returnTbody = document.getElementById('return-table-body');
    if (returnTbody) {
      const allActiveBorrows = this.state.transactions.filter(t => t.status === 'borrowed');
      if (allActiveBorrows.length === 0) {
        returnTbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--color-text-muted); padding: 32px;">ไม่มีรายการหนังสือที่ค้างส่ง</td></tr>`;
      } else {
        returnTbody.innerHTML = allActiveBorrows.map(t => {
          const isOverdue = new Date(t.dueDate) < new Date(SYSTEM_TODAY);
          const badge = isOverdue
            ? `<span class="status-pill-badge status-overdue"><span class="badge-pulse-dot"></span>เกินกำหนด</span>`
            : `<span class="status-pill-badge status-borrowed">กำลังยืม</span>`;

          return `
            <tr>
              <td><code>${t.id}</code></td>
              <td><strong>${this.escapeHtml(t.bookTitle)}</strong></td>
              <td>${this.escapeHtml(t.memberName)}</td>
              <td>${this.formatThaiDate(t.borrowDate)}</td>
              <td>${this.formatThaiDate(t.dueDate)}</td>
              <td>${badge}</td>
              <td style="text-align: center;">
                <button type="button" class="btn btn-primary btn-sm" onclick="App.handleQuickReturn('${t.id}')">
                  รับคืนหนังสือ
                </button>
              </td>
            </tr>
          `;
        }).join('');
      }
    }
  },

  toggleReturnTrxSelection(trxId, isChecked) {
    if (isChecked) {
      if (!this.state.selectedReturnTrxIds.includes(trxId)) {
        this.state.selectedReturnTrxIds.push(trxId);
      }
    } else {
      this.state.selectedReturnTrxIds = this.state.selectedReturnTrxIds.filter(id => id !== trxId);
    }
  },

  /**
   * SCREEN 7: ประวัติการยืม-คืน (Wireframe Screen 7)
   */
  renderHistoryView() {
    const searchInp = document.getElementById('history-search-input');
    const statusSel = document.getElementById('history-status-select');
    const mobileContainer = document.getElementById('history-mobile-cards-container');
    const desktopTbody = document.getElementById('history-table-body');
    const countElem = document.getElementById('history-record-count');

    const keyword = searchInp ? searchInp.value.trim().toLowerCase() : '';
    const status = statusSel ? statusSel.value : 'all';

    const filtered = this.state.transactions.filter(t => {
      const matchK = !keyword || t.bookTitle.toLowerCase().includes(keyword) || t.memberName.toLowerCase().includes(keyword) || t.memberId.toLowerCase().includes(keyword);
      let matchS = true;
      if (status === 'returned') matchS = t.status === 'returned';
      if (status === 'borrowed') matchS = t.status === 'borrowed';
      if (status === 'overdue') matchS = t.status === 'borrowed' && new Date(t.dueDate) < new Date(SYSTEM_TODAY);
      return matchK && matchS;
    });

    if (countElem) countElem.textContent = `รวม ${filtered.length} รายการ`;

    // 1. Mobile Cards (Exact Wireframe Screen 7 Layout)
    if (mobileContainer) {
      if (filtered.length === 0) {
        mobileContainer.innerHTML = `<div style="text-align: center; padding: 40px; color: var(--color-text-muted);">ไม่พบประวัติการยืม-คืน</div>`;
      } else {
        mobileContainer.innerHTML = filtered.map(t => {
          const isReturned = t.status === 'returned';
          const badgeHtml = isReturned
            ? `<span class="history-status-badge badge-returned">คืนแล้ว</span>`
            : `<span class="history-status-badge badge-not-returned">ยังไม่คืน</span>`;

          return `
            <div class="mobile-history-card">
              <div class="history-card-left">
                <h3 class="history-book-title">${this.escapeHtml(t.bookTitle)}</h3>
                <p class="history-member-name">${this.escapeHtml(t.memberName)} (${t.memberId})</p>
                <div class="history-date-range">ยืม ${this.formatThaiDate(t.borrowDate)} &rarr; กำหนดคืน ${this.formatThaiDate(t.dueDate)}</div>
              </div>
              <div>
                ${badgeHtml}
              </div>
            </div>
          `;
        }).join('');
      }
    }

    // 2. Desktop Table
    if (desktopTbody) {
      if (filtered.length === 0) {
        desktopTbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--color-text-muted); padding: 40px;">ไม่พบรายการตามเงื่อนไข</td></tr>`;
      } else {
        desktopTbody.innerHTML = filtered.map(t => {
          const isReturned = t.status === 'returned';
          const isOverdue = !isReturned && new Date(t.dueDate) < new Date(SYSTEM_TODAY);

          let badge = '';
          if (isReturned) {
            badge = `<span class="status-pill-badge status-ready"><span class="badge-pulse-dot"></span>คืนแล้ว</span>`;
          } else if (isOverdue) {
            badge = `<span class="status-pill-badge status-overdue"><span class="badge-pulse-dot"></span>เกินกำหนด</span>`;
          } else {
            badge = `<span class="status-pill-badge status-borrowed">กำลังยืม</span>`;
          }

          return `
            <tr>
              <td><code>${t.id}</code></td>
              <td><strong>${this.escapeHtml(t.bookTitle)}</strong></td>
              <td>${this.escapeHtml(t.memberName)} (${t.memberId})</td>
              <td>${this.formatThaiDate(t.borrowDate)}</td>
              <td>${this.formatThaiDate(t.dueDate)}</td>
              <td>${t.returnDate ? this.formatThaiDate(t.returnDate) : '-'}</td>
              <td>${badge}</td>
              <td style="font-size: 12px; color: var(--color-text-muted);">${this.escapeHtml(t.note || '-')}</td>
            </tr>
          `;
        }).join('');
      }
    }
  },

  /**
   * VIEW 8: ภาพรวมระบบ (DASHBOARD)
   */
  renderDashboard() {
    const totalCopies = this.state.books.reduce((sum, b) => sum + b.totalCopies, 0);
    const borrowedCopies = this.state.books.reduce((sum, b) => sum + b.borrowedCopies, 0);
    const readyCopies = totalCopies - borrowedCopies;
    const totalTrx = this.state.transactions.length;

    const totalBooksElem = document.getElementById('dash-kpi-total-books');
    const readyBooksElem = document.getElementById('dash-kpi-ready-books');
    const borrowedBooksElem = document.getElementById('dash-kpi-borrowed-books');
    const totalTrxElem = document.getElementById('dash-kpi-total-trx');

    if (totalBooksElem) totalBooksElem.textContent = `${totalCopies} เล่ม`;
    if (readyBooksElem) readyBooksElem.textContent = `${readyCopies} เล่ม`;
    if (borrowedBooksElem) borrowedBooksElem.textContent = `${borrowedCopies} เล่ม`;
    if (totalTrxElem) totalTrxElem.textContent = `${totalTrx} ครั้ง`;

    // Ratio Progress
    const copiesLabel = document.getElementById('dash-ratio-copies-label');
    const readyNum = document.getElementById('dash-ratio-ready-num');
    const borrowNum = document.getElementById('dash-ratio-borrowed-num');
    const greenBar = document.getElementById('dash-ratio-green-bar');
    const redBar = document.getElementById('dash-ratio-red-bar');

    if (copiesLabel) copiesLabel.textContent = `${totalCopies} เล่ม`;
    if (readyNum) readyNum.textContent = readyCopies;
    if (borrowNum) borrowNum.textContent = borrowedCopies;

    const readyPercent = totalCopies > 0 ? Math.round((readyCopies / totalCopies) * 100) : 0;
    const borrowPercent = 100 - readyPercent;
    if (greenBar) greenBar.style.width = `${readyPercent}%`;
    if (redBar) redBar.style.width = `${borrowPercent}%`;

    this.renderDashboardBarChart();
    this.renderDashboardRecentBorrows();
    this.renderDashboardRecentReturns();
  },

  renderDashboardBarChart() {
    const container = document.getElementById('dashboard-chart-box');
    if (!container) return;

    const categories = this.state.categories.filter(c => c !== 'ทั้งหมด');
    const stats = categories.map(cat => {
      const bList = this.state.books.filter(b => b.category === cat);
      const total = bList.reduce((sum, b) => sum + b.totalCopies, 0);
      const borrowed = bList.reduce((sum, b) => sum + b.borrowedCopies, 0);
      const available = total - borrowed;
      return { category: cat, total, borrowed, available };
    });

    const maxVal = Math.max(...stats.map(s => s.total), 8);

    container.innerHTML = stats.map(s => {
      const availH = Math.max(8, Math.round((s.available / maxVal) * 140));
      const borrowH = Math.max(8, Math.round((s.borrowed / maxVal) * 140));
      const label = s.category.length > 6 ? s.category.slice(0, 6) + '..' : s.category;

      return `
        <div class="chart-bar-group">
          <div class="bars-pillar-container">
            <div class="bar-pillar pillar-available" style="height: ${availH}px;" title="พร้อมยืม: ${s.available} เล่ม"></div>
            <div class="bar-pillar pillar-borrowed" style="height: ${borrowH}px;" title="ถูกยืม: ${s.borrowed} เล่ม"></div>
          </div>
          <span class="bar-axis-label" title="${this.escapeHtml(s.category)}">${this.escapeHtml(label)}</span>
        </div>
      `;
    }).join('');
  },

  renderDashboardRecentBorrows() {
    const tbody = document.getElementById('dash-recent-borrows-tbody');
    if (!tbody) return;

    const activeList = this.state.transactions.filter(t => t.status === 'borrowed').slice(0, 4);
    if (activeList.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--color-text-muted); padding: 24px;">ไม่มีรายการยืมที่ค้างอยู่</td></tr>`;
      return;
    }

    tbody.innerHTML = activeList.map(t => {
      const isOverdue = new Date(t.dueDate) < new Date(SYSTEM_TODAY);
      const badge = isOverdue
        ? `<span class="status-pill-badge status-overdue"><span class="badge-pulse-dot"></span>เกินกำหนด</span>`
        : `<span class="status-pill-badge status-borrowed">กำลังยืม</span>`;

      return `
        <tr>
          <td><strong style="color: var(--color-deep-navy);">${this.escapeHtml(t.bookTitle)}</strong></td>
          <td>${this.escapeHtml(t.memberName)}</td>
          <td>${this.formatThaiDate(t.dueDate)}</td>
          <td>${badge}</td>
        </tr>
      `;
    }).join('');
  },

  renderDashboardRecentReturns() {
    const tbody = document.getElementById('dash-recent-returns-tbody');
    if (!tbody) return;

    const list = this.state.transactions.slice(0, 4);
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: var(--color-text-muted); padding: 24px;">ไม่มีประวัติการยืม-คืน</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(t => {
      const isReturned = t.status === 'returned';
      const isOverdue = !isReturned && new Date(t.dueDate) < new Date(SYSTEM_TODAY);

      let badge = '';
      let action = '-';

      if (isReturned) {
        badge = `<span class="status-pill-badge status-ready"><span class="badge-pulse-dot"></span>คืนแล้ว</span>`;
      } else if (isOverdue) {
        badge = `<span class="status-pill-badge status-overdue"><span class="badge-pulse-dot"></span>เกินกำหนด</span>`;
        if (this.state.currentUser.role === 'admin') {
          action = `<button type="button" class="btn btn-primary btn-sm" onclick="App.handleQuickReturn('${t.id}')">รับคืน</button>`;
        }
      } else {
        badge = `<span class="status-pill-badge status-borrowed">กำลังยืม</span>`;
        if (this.state.currentUser.role === 'admin') {
          action = `<button type="button" class="btn btn-secondary btn-sm" onclick="App.handleQuickReturn('${t.id}')">รับคืน</button>`;
        }
      }

      return `
        <tr>
          <td>${this.escapeHtml(t.bookTitle)}</td>
          <td>${this.escapeHtml(t.memberName)}</td>
          <td>${badge}</td>
          <td>${action}</td>
        </tr>
      `;
    }).join('');
  },

  // ------------------------------------------------------------------------
  // 3. Actions & Form Submissions
  // ------------------------------------------------------------------------
  handleBorrowSubmit(e) {
    e.preventDefault();
    const memberId = this.state.selectedBorrowMemberId;
    const bookId = Number(this.state.selectedBorrowBookId);
    const borrowDate = document.getElementById('borrow-date-input').value;
    const dueDate = document.getElementById('borrow-due-date-input').value;

    const member = this.state.members.find(m => m.id === memberId);
    const book = this.state.books.find(b => b.id === bookId);

    if (!member || !book) {
      this.showToast('ข้อผิดพลาด', 'กรุณาเลือกสมาชิกและหนังสือให้ถูกต้อง', 'danger');
      return;
    }

    const avail = book.totalCopies - book.borrowedCopies;
    if (avail <= 0) {
      this.showToast('สต็อกไม่เพียงพอ', `หนังสือ "${book.title}" ถูกยืมหมดแล้วในขณะนี้`, 'danger');
      return;
    }

    // 1. เพิ่มยอดการยืมของหนังสือ
    book.borrowedCopies += 1;

    // 2. สร้างรายการประวัติยืมใหม่
    const newTrx = {
      id: `TRX-${Date.now().toString().slice(-4)}`,
      bookId: book.id,
      bookTitle: book.title,
      memberId: member.id,
      memberName: member.name,
      borrowDate: borrowDate,
      dueDate: dueDate,
      returnDate: null,
      status: 'borrowed',
      note: 'จำลองการยืมสำเร็จบน Client State'
    };
    this.state.transactions.unshift(newTrx);

    this.saveData();
    this.showToast('บันทึกการยืมสำเร็จ', `บันทึกการยืม "${book.title}" ให้กับ ${member.name} เรียบร้อย`, 'success');
    this.switchView('history');
  },

  handleReturnSubmit(e) {
    e.preventDefault();
    const returnDate = document.getElementById('return-date-input').value || SYSTEM_TODAY;
    const selectedIds = this.state.selectedReturnTrxIds;

    if (selectedIds.length === 0) {
      this.showToast('แจ้งเตือน', 'กรุณาเลือกหนังสือที่ต้องการส่งคืนอย่างน้อย 1 รายการ', 'warning');
      return;
    }

    let returnedCount = 0;
    selectedIds.forEach(trxId => {
      const trx = this.state.transactions.find(t => t.id === trxId);
      if (trx && trx.status === 'borrowed') {
        trx.status = 'returned';
        trx.returnDate = returnDate;
        trx.note = 'คืนเรียบร้อย (Client State)';

        const book = this.state.books.find(b => b.id === trx.bookId);
        if (book && book.borrowedCopies > 0) {
          book.borrowedCopies -= 1;
        }
        returnedCount++;
      }
    });

    this.state.selectedReturnTrxIds = [];
    this.saveData();
    this.showToast('บันทึกการคืนสำเร็จ', `บันทึกรับคืนหนังสือจำนวน ${returnedCount} เล่มเรียบร้อย`, 'success');
    this.switchView('history');
  },

  handleQuickReturn(trxId) {
    const trx = this.state.transactions.find(t => t.id === trxId);
    if (!trx) return;

    if (confirm(`ยืนยันการรับคืนหนังสือ "${trx.bookTitle}" จาก ${trx.memberName}?`)) {
      trx.status = 'returned';
      trx.returnDate = SYSTEM_TODAY;
      trx.note = 'รับคืนด่วนผ่านแดชบอร์ด';

      const book = this.state.books.find(b => b.id === trx.bookId);
      if (book && book.borrowedCopies > 0) {
        book.borrowedCopies -= 1;
      }

      this.saveData();
      this.renderCurrentView();
      this.showToast('รับคืนสำเร็จ', `รับคืน "${trx.bookTitle}" สำเร็จแล้ว`, 'success');
    }
  },

  handleLogin(e) {
    e.preventDefault();
    const userInp = document.getElementById('login-username');
    const passInp = document.getElementById('login-password');

    const username = userInp ? userInp.value.trim() : '';
    const password = passInp ? passInp.value.trim() : '';

    if (username === 'admin' && password === 'admin123') {
      this.state.currentUser = { role: 'admin', name: 'ผู้ดูแลระบบ (Admin)' };
      this.saveData();
      this.updateUserInterface();
      this.showToast('เข้าสู่ระบบสำเร็จ', 'ยินดีต้อนรับ ผู้ดูแลระบบเข้าสู่ส่วนงานจัดการห้องสมุด', 'success');
      this.switchView('search');
    } else {
      this.showToast('เข้าสู่ระบบไม่สำเร็จ', 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง (ทดสอบ: admin / admin123)', 'danger');
    }
  },

  handleLogout() {
    this.state.currentUser = { role: 'public', name: 'สมาชิกทั่วไป (Public)' };
    this.saveData();
    this.updateUserInterface();
    this.closeProfileDrawer();
    this.showToast('ออกจากระบบแล้ว', 'เปลี่ยนสถานะเป็นสมาชิกทั่วไป (Public) เรียบร้อย', 'warning');
    this.switchView('search');
  },

  handleToggleRole() {
    if (this.state.currentUser.role === 'admin') {
      this.handleLogout();
    } else {
      this.state.currentUser = { role: 'admin', name: 'ผู้ดูแลระบบ (Admin)' };
      this.saveData();
      this.updateUserInterface();
      this.closeProfileDrawer();
      this.showToast('สลับบทบาทสำเร็จ', 'เข้าสู่โหมดผู้ดูแลระบบ (Admin) เรียบร้อย', 'success');
      this.renderCurrentView();
    }
  },

  // ------------------------------------------------------------------------
  // 4. Modals (Add/Edit Book, Book Detail, Delete Confirmation)
  // ------------------------------------------------------------------------
  openAddModal() {
    const titleElem = document.getElementById('modal-crud-title');
    const form = document.getElementById('form-crud-book-saas');
    const idInp = document.getElementById('crud-book-id');

    if (titleElem) titleElem.textContent = 'เพิ่มหนังสือใหม่';
    if (form) form.reset();
    if (idInp) idInp.value = '';

    document.getElementById('modal-book-crud').classList.add('active');
    this.refreshIcons();
  },

  openEditModal(bookId) {
    const book = this.state.books.find(b => b.id === bookId);
    if (!book) return;

    document.getElementById('modal-crud-title').textContent = 'แก้ไขข้อมูลหนังสือ';
    document.getElementById('crud-book-id').value = book.id;
    document.getElementById('crud-title').value = book.title;
    document.getElementById('crud-author').value = book.author;
    document.getElementById('crud-category').value = book.category;
    document.getElementById('crud-total').value = book.totalCopies;
    document.getElementById('crud-location').value = book.location || '';

    document.getElementById('modal-book-crud').classList.add('active');
    this.refreshIcons();
  },

  handleSaveBookCrud(e) {
    e.preventDefault();
    const idVal = document.getElementById('crud-book-id').value;
    const title = document.getElementById('crud-title').value.trim();
    const author = document.getElementById('crud-author').value.trim();
    const category = document.getElementById('crud-category').value;
    const total = parseInt(document.getElementById('crud-total').value, 10);
    const location = document.getElementById('crud-location').value.trim();

    if (!title || !author || isNaN(total) || total < 1) {
      this.showToast('ข้อผิดพลาด', 'กรุณากรอกข้อมูลที่จำเป็นให้ครบถ้วน', 'danger');
      return;
    }

    if (idVal) {
      // แก้ไขหนังสือเดิม
      const book = this.state.books.find(b => b.id === Number(idVal));
      if (book) {
        if (total < book.borrowedCopies) {
          this.showToast('จำนวนไม่ถูกต้อง', `จำนวนทั้งหมดต้องไม่น้อยกว่าเล่มที่กำลังถูกยืม (${book.borrowedCopies} เล่ม)`, 'danger');
          return;
        }
        book.title = title;
        book.author = author;
        book.category = category;
        book.totalCopies = total;
        book.location = location;
        this.showToast('บันทึกสำเร็จ', `แก้ไขข้อมูล "${title}" เรียบร้อย`, 'success');
      }
    } else {
      // เพิ่มหนังสือใหม่
      const newId = this.state.books.length > 0 ? Math.max(...this.state.books.map(b => b.id)) + 1 : 1;
      const newBook = {
        id: newId,
        code: `BK-00${newId}`,
        isbn: `978-616-1234-0${newId}-0`,
        title: title,
        author: author,
        category: category,
        totalCopies: total,
        borrowedCopies: 0,
        location: location || 'ชั้น 1 ตู้รวม',
        description: 'หนังสือใหม่ที่เพิ่มเข้าระบบ'
      };
      this.state.books.push(newBook);
      this.showToast('เพิ่มสำเร็จ', `เพิ่มหนังสือ "${title}" เข้าระบบเรียบร้อย`, 'success');
    }

    this.saveData();
    this.closeModal('modal-book-crud');
    this.renderCurrentView();
  },

  openDeleteModal(bookId) {
    const book = this.state.books.find(b => b.id === bookId);
    if (!book) return;

    this.state.selectedBookToDelete = book;
    const msgElem = document.getElementById('delete-prompt-msg');
    const errElem = document.getElementById('delete-error-msg');
    const confirmBtn = document.getElementById('btn-confirm-delete');

    if (book.borrowedCopies > 0) {
      msgElem.innerHTML = `หนังสือ <strong>"${this.escapeHtml(book.title)}"</strong> กำลังถูกยืมอยู่ <strong>${book.borrowedCopies} เล่ม</strong>`;
      errElem.textContent = 'ไม่สามารถลบหนังสือเล่มนี้ได้ เนื่องจากยังมีผู้ยืมค้างส่งอยู่';
      errElem.style.display = 'block';
      confirmBtn.disabled = true;
      confirmBtn.style.opacity = '0.5';
    } else {
      msgElem.innerHTML = `คุณแน่ใจหรือไม่ว่าต้องการลบหนังสือ <strong>"${this.escapeHtml(book.title)}"</strong> ออกจากระบบ?`;
      errElem.style.display = 'none';
      confirmBtn.disabled = false;
      confirmBtn.style.opacity = '1';
    }

    document.getElementById('modal-delete-confirm').classList.add('active');
  },

  confirmDeleteBook() {
    if (!this.state.selectedBookToDelete) return;
    const book = this.state.selectedBookToDelete;

    if (book.borrowedCopies > 0) return;

    this.state.books = this.state.books.filter(b => b.id !== book.id);
    this.state.selectedBookToDelete = null;

    this.saveData();
    this.closeModal('modal-delete-confirm');
    this.renderCurrentView();
    this.showToast('ลบหนังสือสำเร็จ', `ลบหนังสือ "${book.title}" เรียบร้อย`, 'warning');
  },

  openBookDetailModal(bookId) {
    const book = this.state.books.find(b => b.id === bookId);
    if (!book) return;

    const avail = book.totalCopies - book.borrowedCopies;
    const isAvail = avail > 0;
    const container = document.getElementById('modal-detail-content');

    const badge = isAvail
      ? `<span class="status-pill-badge status-ready"><span class="badge-pulse-dot"></span>พร้อมให้ยืม (${avail} เล่ม)</span>`
      : `<span class="status-pill-badge status-empty"><span class="badge-pulse-dot"></span>ถูกยืมหมด</span>`;

    container.innerHTML = `
      <div style="display: flex; gap: 16px; margin-bottom: 16px; align-items: center;">
        <div class="card-left-squircle" style="width: 56px; height: 56px; border-radius: 16px;">
          <i data-lucide="book-open" style="width: 26px; height: 26px;"></i>
        </div>
        <div>
          <h3 style="font-size: 16px; font-weight: 700; color: var(--color-deep-navy);">${this.escapeHtml(book.title)}</h3>
          <div style="font-size: 13px; color: var(--color-text-muted);">ผู้แต่ง: ${this.escapeHtml(book.author)}</div>
        </div>
      </div>

      <div style="background: var(--color-bg); padding: 14px; border-radius: var(--radius-md); font-size: 13px; line-height: 1.6; margin-bottom: 16px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span style="color: var(--color-text-muted);">หมวดหมู่:</span>
          <strong>${this.escapeHtml(book.category)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span style="color: var(--color-text-muted);">รหัสหนังสือ:</span>
          <code>${book.code || 'BK-' + book.id}</code>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span style="color: var(--color-text-muted);">ISBN:</span>
          <span>${book.isbn}</span>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 6px;">
          <span style="color: var(--color-text-muted);">ตำแหน่งจัดเก็บ:</span>
          <span>${this.escapeHtml(book.location || '-')}</span>
        </div>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="color: var(--color-text-muted);">สถานะความพร้อม:</span>
          <span>${badge}</span>
        </div>
      </div>

      <div style="font-size: 12.5px; color: var(--color-text-secondary); line-height: 1.6;">
        <strong style="color: var(--color-deep-navy); display: block; margin-bottom: 4px;">เรื่องย่อ / คำอธิบาย:</strong>
        ${this.escapeHtml(book.description || 'ไม่มีข้อมูลคำอธิบาย')}
      </div>
    `;

    // Action button to borrow
    const borrowBtn = document.getElementById('btn-detail-borrow-action');
    if (borrowBtn) {
      if (this.state.currentUser.role === 'admin') {
        borrowBtn.style.display = 'inline-flex';
        borrowBtn.onclick = () => {
          this.closeModal('modal-book-detail');
          this.state.selectedBorrowBookId = book.id;
          this.switchView('borrow');
        };
      } else {
        borrowBtn.style.display = 'none';
      }
    }

    document.getElementById('modal-book-detail').classList.add('active');
    this.refreshIcons();
  },

  closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('active');
  },

  // ------------------------------------------------------------------------
  // 5. Drawer & Shell Navigation Triggers
  // ------------------------------------------------------------------------
  toggleMobileSidebar() {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('drawer-backdrop');
    const isOpen = sidebar.classList.contains('active');

    if (isOpen) {
      this.closeMobileSidebar();
    } else {
      sidebar.classList.add('active');
      backdrop.classList.add('active');
    }
  },

  closeMobileSidebar() {
    const sidebar = document.getElementById('app-sidebar');
    const backdrop = document.getElementById('drawer-backdrop');
    if (sidebar) sidebar.classList.remove('active');
    if (backdrop && !document.getElementById('profile-drawer').classList.contains('active')) {
      backdrop.classList.remove('active');
    }
  },

  toggleProfileDrawer() {
    const drawer = document.getElementById('profile-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    const isOpen = drawer.classList.contains('active');

    if (isOpen) {
      this.closeProfileDrawer();
    } else {
      drawer.classList.add('active');
      backdrop.classList.add('active');
    }
  },

  closeProfileDrawer() {
    const drawer = document.getElementById('profile-drawer');
    const backdrop = document.getElementById('drawer-backdrop');
    if (drawer) drawer.classList.remove('active');
    if (backdrop && !document.getElementById('app-sidebar').classList.contains('active')) {
      backdrop.classList.remove('active');
    }
  },

  // ------------------------------------------------------------------------
  // 6. Toasts & Popovers
  // ------------------------------------------------------------------------
  showToast(title, message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast-alert toast-${type}`;

    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle-2';
    if (type === 'danger') iconName = 'alert-triangle';
    if (type === 'warning') iconName = 'alert-circle';

    toast.innerHTML = `
      <i data-lucide="${iconName}" style="color: currentColor; margin-top: 2px;"></i>
      <div style="flex: 1;">
        <div class="toast-title">${this.escapeHtml(title)}</div>
        <div class="toast-message">${this.escapeHtml(message)}</div>
      </div>
    `;

    container.appendChild(toast);
    this.refreshIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(20px)';
      toast.style.transition = 'all 0.2s';
      setTimeout(() => toast.remove(), 200);
    }, 3800);
  },

  populateDropdowns() {
    const catSelects = ['books-category-select', 'crud-category'];
    catSelects.forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = this.state.categories.map(c => `<option value="${this.escapeHtml(c)}">${this.escapeHtml(c)}</option>`).join('');
    });

    // Populate borrow member select
    const memSel = document.getElementById('borrow-member-select');
    if (memSel) {
      memSel.innerHTML = this.state.members.map(m => `<option value="${m.id}">${this.escapeHtml(m.name)} (${m.id})</option>`).join('');
    }

    // Populate borrow book select
    const bSel = document.getElementById('borrow-book-select');
    if (bSel) {
      bSel.innerHTML = this.state.books.map(b => `<option value="${b.id}">${this.escapeHtml(b.title)}</option>`).join('');
    }
  },

  // ------------------------------------------------------------------------
  // 7. Event Listeners
  // ------------------------------------------------------------------------
  bindEvents() {
    // 1. Sidebar Nav Click Routing
    document.querySelectorAll('.nav-item-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const v = link.getAttribute('data-view');
        if (v) this.switchView(v);
      });
    });

    // 2. Mobile Bottom Nav Click Routing
    document.querySelectorAll('.bottom-nav-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        const v = tab.getAttribute('data-view');
        if (v) {
          if (v === 'login' && this.state.currentUser.role === 'admin') {
            this.toggleProfileDrawer();
          } else {
            this.switchView(v);
          }
        }
      });
    });

    // 3. Mobile Back Button
    const backBtn = document.getElementById('btn-mobile-back');
    if (backBtn) {
      backBtn.addEventListener('click', () => this.goBack());
    }

    // 4. Mobile Hamburger Button
    const hamburgerBtn = document.getElementById('btn-toggle-sidebar');
    if (hamburgerBtn) {
      hamburgerBtn.addEventListener('click', () => this.toggleMobileSidebar());
    }

    const closeSidebarBtn = document.getElementById('btn-close-sidebar');
    if (closeSidebarBtn) {
      closeSidebarBtn.addEventListener('click', () => this.closeMobileSidebar());
    }

    // 5. Drawer Backdrop Click
    const backdrop = document.getElementById('drawer-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', () => {
        this.closeMobileSidebar();
        this.closeProfileDrawer();
      });
    }

    // 6. Profile Drawer Triggers
    const profileBtn = document.getElementById('btn-open-profile-drawer');
    if (profileBtn) {
      profileBtn.addEventListener('click', () => this.toggleProfileDrawer());
    }

    const closeProfileBtn = document.getElementById('btn-close-profile-drawer');
    if (closeProfileBtn) {
      closeProfileBtn.addEventListener('click', () => this.closeProfileDrawer());
    }

    const roleToggleBtn = document.getElementById('drawer-btn-toggle-role');
    if (roleToggleBtn) {
      roleToggleBtn.addEventListener('click', () => this.handleToggleRole());
    }

    const resetMockBtn = document.getElementById('drawer-btn-reset-mock');
    if (resetMockBtn) {
      resetMockBtn.addEventListener('click', () => this.resetMockData());
    }

    const authDrawerBtn = document.getElementById('drawer-btn-auth');
    if (authDrawerBtn) {
      authDrawerBtn.addEventListener('click', () => {
        if (this.state.currentUser.role === 'admin') {
          this.handleLogout();
        } else {
          this.closeProfileDrawer();
          this.switchView('login');
        }
      });
    }

    // 7. Notification Popover Modal
    const notifBtn = document.getElementById('btn-open-notifications');
    if (notifBtn) {
      notifBtn.addEventListener('click', () => {
        document.getElementById('modal-notifications').classList.add('active');
        this.refreshIcons();
      });
    }

    const closeNotifBtn = document.getElementById('btn-close-notif-modal');
    if (closeNotifBtn) {
      closeNotifBtn.addEventListener('click', () => this.closeModal('modal-notifications'));
    }

    // 8. History Filter Button in Topbar (Mobile)
    const historyFilterBtn = document.getElementById('btn-topbar-history-filter');
    if (historyFilterBtn) {
      historyFilterBtn.addEventListener('click', () => {
        const bar = document.getElementById('history-filter-bar');
        if (bar) {
          bar.style.display = bar.style.display === 'none' ? 'flex' : 'none';
        }
      });
    }

    // 9. Floating Search Bar Events
    const catSearchInp = document.getElementById('catalog-search-input');
    if (catSearchInp) {
      catSearchInp.addEventListener('input', () => this.renderCatalogGrid());
    }

    const clearSearchBtn = document.getElementById('btn-clear-search');
    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        catSearchInp.value = '';
        this.renderCatalogGrid();
        catSearchInp.focus();
      });
    }

    // 10. Books Toolbar Events
    const booksSearchInp = document.getElementById('books-search-input');
    if (booksSearchInp) {
      booksSearchInp.addEventListener('input', () => this.renderBooksView());
    }
    const booksCatSel = document.getElementById('books-category-select');
    if (booksCatSel) {
      booksCatSel.addEventListener('change', () => this.renderBooksView());
    }
    const booksStatusSel = document.getElementById('books-status-select');
    if (booksStatusSel) {
      booksStatusSel.addEventListener('change', () => this.renderBooksView());
    }

    // 11. Add Book Triggers (Desktop Toolbar & Mobile FAB +)
    const addBookBtn = document.getElementById('btn-open-add-book');
    if (addBookBtn) {
      addBookBtn.addEventListener('click', () => this.openAddModal());
    }
    const fabAddBtn = document.getElementById('btn-fab-add-book');
    if (fabAddBtn) {
      fabAddBtn.addEventListener('click', () => this.openAddModal());
    }

    // 12. Modal Close Buttons
    const closeCrudModalBtn = document.getElementById('btn-close-crud-modal');
    if (closeCrudModalBtn) closeCrudModalBtn.addEventListener('click', () => this.closeModal('modal-book-crud'));

    const cancelCrudBtn = document.getElementById('btn-cancel-crud');
    if (cancelCrudBtn) cancelCrudBtn.addEventListener('click', () => this.closeModal('modal-book-crud'));

    const closeDetailModalBtn = document.getElementById('btn-close-detail-modal');
    if (closeDetailModalBtn) closeDetailModalBtn.addEventListener('click', () => this.closeModal('modal-book-detail'));

    const closeDetailBtn = document.getElementById('btn-close-detail-btn');
    if (closeDetailBtn) closeDetailBtn.addEventListener('click', () => this.closeModal('modal-book-detail'));

    const closeDeleteModalBtn = document.getElementById('btn-close-delete-modal');
    if (closeDeleteModalBtn) closeDeleteModalBtn.addEventListener('click', () => this.closeModal('modal-delete-confirm'));

    const cancelDeleteBtn = document.getElementById('btn-cancel-delete');
    if (cancelDeleteBtn) cancelDeleteBtn.addEventListener('click', () => this.closeModal('modal-delete-confirm'));

    const confirmDeleteBtn = document.getElementById('btn-confirm-delete');
    if (confirmDeleteBtn) confirmDeleteBtn.addEventListener('click', () => this.confirmDeleteBook());

    // 13. CRUD Book Form Submit
    const crudForm = document.getElementById('form-crud-book-saas');
    if (crudForm) {
      crudForm.addEventListener('submit', (e) => this.handleSaveBookCrud(e));
    }

    // 14. Borrow Screen Search & Autocomplete
    const borrowMemberSearch = document.getElementById('borrow-member-search-input');
    if (borrowMemberSearch) {
      borrowMemberSearch.addEventListener('input', (e) => {
        const val = e.target.value.trim().toLowerCase();
        const found = this.state.members.find(m => m.name.toLowerCase().includes(val) || m.id.toLowerCase().includes(val));
        if (found) {
          this.state.selectedBorrowMemberId = found.id;
          this.updateBorrowMemberPreview();
        }
      });
    }

    const borrowBookSearch = document.getElementById('borrow-book-search-input');
    if (borrowBookSearch) {
      borrowBookSearch.addEventListener('input', (e) => {
        const val = e.target.value.trim().toLowerCase();
        const found = this.state.books.find(b => b.title.toLowerCase().includes(val) || (b.code && b.code.toLowerCase().includes(val)));
        if (found) {
          this.state.selectedBorrowBookId = found.id;
          this.updateBorrowBookPreview();
        }
      });
    }

    const clearBorrowMemberBtn = document.getElementById('btn-clear-borrow-member');
    if (clearBorrowMemberBtn) {
      clearBorrowMemberBtn.addEventListener('click', () => {
        const nextIdx = (this.state.members.findIndex(m => m.id === this.state.selectedBorrowMemberId) + 1) % this.state.members.length;
        this.state.selectedBorrowMemberId = this.state.members[nextIdx].id;
        this.updateBorrowMemberPreview();
      });
    }

    const clearBorrowBookBtn = document.getElementById('btn-clear-borrow-book');
    if (clearBorrowBookBtn) {
      clearBorrowBookBtn.addEventListener('click', () => {
        const nextIdx = (this.state.books.findIndex(b => b.id === Number(this.state.selectedBorrowBookId)) + 1) % this.state.books.length;
        this.state.selectedBorrowBookId = this.state.books[nextIdx].id;
        this.updateBorrowBookPreview();
      });
    }

    const borrowForm = document.getElementById('form-saas-borrow');
    if (borrowForm) {
      borrowForm.addEventListener('submit', (e) => this.handleBorrowSubmit(e));
    }

    // 15. Return Screen Search & Submit
    const returnMemberSearch = document.getElementById('return-member-search-input');
    if (returnMemberSearch) {
      returnMemberSearch.addEventListener('input', (e) => {
        const val = e.target.value.trim().toLowerCase();
        const found = this.state.members.find(m => m.name.toLowerCase().includes(val) || m.id.toLowerCase().includes(val));
        if (found) {
          this.state.selectedReturnMemberId = found.id;
          this.renderReturnView();
        }
      });
    }

    const returnForm = document.getElementById('form-saas-return');
    if (returnForm) {
      returnForm.addEventListener('submit', (e) => this.handleReturnSubmit(e));
    }

    // 16. History Search & Filter Events
    const histSearchInp = document.getElementById('history-search-input');
    if (histSearchInp) {
      histSearchInp.addEventListener('input', () => this.renderHistoryView());
    }
    const histStatusSel = document.getElementById('history-status-select');
    if (histStatusSel) {
      histStatusSel.addEventListener('change', () => this.renderHistoryView());
    }

    // 17. Login Form Submit
    const loginForm = document.getElementById('form-login-saas');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => this.handleLogin(e));
    }

    // 18. Toggle Password Visibility
    const eyeBtn = document.getElementById('btn-toggle-eye');
    if (eyeBtn) {
      eyeBtn.addEventListener('click', () => {
        const passInp = document.getElementById('login-password');
        if (passInp) {
          if (passInp.type === 'password') {
            passInp.type = 'text';
            eyeBtn.innerHTML = '<i data-lucide="eye-off"></i>';
          } else {
            passInp.type = 'password';
            eyeBtn.innerHTML = '<i data-lucide="eye"></i>';
          }
          this.refreshIcons();
        }
      });
    }

    // 19. Forgot Password Link
    const forgotLink = document.getElementById('link-forgot-password');
    if (forgotLink) {
      forgotLink.addEventListener('click', (e) => {
        e.preventDefault();
        this.showToast('ข้อมูลผู้ดูแลระบบ', 'รหัสผ่านทดสอบเริ่มต้นคือ "admin123" (โหมดจำลอง Client State)', 'info');
      });
    }

    // 20. Window Resize Listener for Responsive Layout Adaptation
    window.addEventListener('resize', () => {
      this.updateTopbarForView(this.state.activeView);
    });
  }
};

// Initialize Application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
