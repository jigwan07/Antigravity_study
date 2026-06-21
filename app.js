// 고대밥상 (가칭) 프론트엔드 비즈니스 로직 및 Mock DB 제어기

(function () {
  // --- 1. 초기 데이터 로드 및 Mock DB 초기화 ---
  const RESTAURANTS = window.RESTAURANTS_DATA || [];

  // LocalStorage 데이터 헬퍼
  const db = {
    getUsers: () => JSON.parse(localStorage.getItem('kuba_users')) || [],
    setUsers: (users) => localStorage.setItem('kuba_users', JSON.stringify(users)),
    
    getReservations: () => JSON.parse(localStorage.getItem('kuba_reservations')) || [],
    setReservations: (res) => localStorage.setItem('kuba_reservations', JSON.stringify(res)),
    
    getSession: () => JSON.parse(localStorage.getItem('kuba_session')) || null,
    setSession: (session) => localStorage.setItem('kuba_session', JSON.stringify(session)),
    clearSession: () => localStorage.removeItem('kuba_session')
  };

  // 초기 상태 관리
  let currentFilterZone = '전체';
  let currentSortType = 'seats'; // 'seats' (잔여석 많은 순), 'distance' (거리 가까운 순)
  let updateIntervalId = null;

  // --- 2. 라우터 정의 ---
  const routes = {
    'login': renderLogin,
    'signup': renderSignup,
    'home': renderHome,
    'restaurant': renderRestaurant
  };

  function router() {
    const hash = window.location.hash || '#/login';
    
    // 세션 검사 (로그인/회원가입 제외하고는 로그인 세션 필수)
    const session = db.getSession();
    if (!session && hash !== '#/login' && hash !== '#/signup') {
      window.location.hash = '#/login';
      showToast('로그인이 필요한 서비스입니다.', 'warning');
      return;
    }

    if (session && (hash === '#/login' || hash === '#/signup')) {
      window.location.hash = '#/home';
      return;
    }

    // 경로 파싱 (예: #/restaurant/restaurant-1)
    const pathParts = hash.split('/');
    const page = pathParts[1] || 'login';
    const param = pathParts[2] || null;

    const renderFunc = routes[page];
    if (renderFunc) {
      renderFunc(param);
      // Lucide 아이콘 리렌더링
      if (window.lucide) {
        window.lucide.createIcons();
      }
    } else {
      // 404 대체
      window.location.hash = '#/home';
    }
  }

  // --- 3. 실시간 크론잡 & 잔여석 계산 로직 ---

  // 식당별 예약중 건수 계산
  function getActiveReservationCount(restaurantId) {
    const reservations = db.getReservations();
    return reservations.filter(res => res.restaurantId === restaurantId && res.status === '예약중').length;
  }

  // 식당별 실시간 잔여 좌석수 계산
  function getRemainingSeats(restaurant) {
    const activeResCount = getActiveReservationCount(restaurant.id);
    return Math.max(0, restaurant.totalSeats - activeResCount);
  }

  // 15분 만료 감시 크론잡 (실제 시간 1초마다 동작)
  function startBackgroundCron() {
    if (updateIntervalId) clearInterval(updateIntervalId);
    
    updateIntervalId = setInterval(() => {
      const reservations = db.getReservations();
      const now = Date.now();
      let changed = false;

      const updatedReservations = reservations.map(res => {
        if (res.status === '예약중') {
          const elapsedMs = now - new Date(res.reservedAt).getTime();
          const elapsedMinutes = elapsedMs / (1000 * 60);

          if (elapsedMinutes >= 15) {
            res.status = '자동취소';
            changed = true;
            showToast(`${getRestaurantName(res.restaurantId)} 예약이 15분 경과로 자동 취소되었습니다.`, 'error');
          }
        }
        return res;
      });

      if (changed) {
        db.setReservations(updatedReservations);
        router(); // 화면 전체 새로고침
      } else {
        // 타이머 수동 동기화
        updateWidgets();
      }
    }, 1000);
  }

  function getRestaurantName(id) {
    const r = RESTAURANTS.find(res => res.id === id);
    return r ? r.name : '식당';
  }

  // --- 4. 렌더링 헬퍼 및 이벤트 바인딩 ---
  const appContainer = document.getElementById('app');

  // 상단 바 시간 실시간 동기화
  function updateStatusBarTime() {
    const timeEl = document.getElementById('status-bar-time');
    if (timeEl) {
      const now = new Date();
      let hours = now.getHours();
      let minutes = now.getMinutes();
      hours = hours < 10 ? '0' + hours : hours;
      minutes = minutes < 10 ? '0' + minutes : minutes;
      timeEl.textContent = `${hours}:${minutes}`;
    }
  }
  setInterval(updateStatusBarTime, 1000);
  updateStatusBarTime();

  // 토스트 발생기
  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `flex items-center space-x-2 px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold text-white animate-fade-in-up transition-all duration-300 transform max-w-xs`;
    
    if (type === 'success') {
      toast.className += ' bg-emerald-950/90 border-emerald-500/30 text-emerald-300';
    } else if (type === 'error') {
      toast.className += ' bg-rose-950/90 border-rose-500/30 text-rose-300';
    } else if (type === 'warning') {
      toast.className += ' bg-amber-950/90 border-amber-500/30 text-amber-300';
    } else {
      toast.className += ' bg-slate-900/90 border-slate-700/50 text-slate-300';
    }

    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    if (type === 'error') iconName = 'alert-triangle';
    if (type === 'warning') iconName = 'alert-circle';

    toast.innerHTML = `<i data-lucide="${iconName}" class="w-4 h-4 shrink-0"></i><span>${message}</span>`;
    container.appendChild(toast);
    
    if (window.lucide) window.lucide.createIcons();

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px) scale(0.95)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // 예약 관리 위젯 및 버튼 상태 업데이트
  function updateWidgets() {
    const session = db.getSession();
    if (!session) return;

    const activeRes = db.getReservations().find(r => r.studentId === session.studentId && r.status === '예약중');
    const headerBtn = document.getElementById('btn-header-reservation');
    
    // 1. 헤더 [내 예약] 버튼 뱃지 동기화
    if (headerBtn) {
      if (activeRes) {
        headerBtn.innerHTML = `
          <span class="relative flex h-2 w-2 mr-1">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-crimson-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-crimson-500"></span>
          </span>
          내 예약 정보
        `;
        headerBtn.classList.remove('bg-slate-850', 'text-slate-400');
        headerBtn.classList.add('bg-crimson-800/20', 'border', 'border-crimson-800/40', 'text-crimson-300');
      } else {
        headerBtn.innerHTML = `
          <i data-lucide="calendar" class="w-3.5 h-3.5 mr-1"></i>
          예약 내역 없음
        `;
        headerBtn.classList.remove('bg-crimson-800/20', 'border', 'border-crimson-800/40', 'text-crimson-300');
        headerBtn.classList.add('bg-slate-850', 'text-slate-400');
      }
      if (window.lucide) window.lucide.createIcons();
    }

    // 2. 모달 내 타이머 값 업데이트
    const modalTimerVal = document.getElementById('modal-timer-value');
    const modalProgress = document.getElementById('modal-timer-progress');
    
    if (activeRes && modalTimerVal) {
      const elapsedMs = Date.now() - new Date(activeRes.reservedAt).getTime();
      const remainingMs = Math.max(0, (15 * 60 * 1000) - elapsedMs);
      
      const minutes = Math.floor(remainingMs / (1000 * 60));
      const seconds = Math.floor((remainingMs % (1000 * 60)) / 1000);

      modalTimerVal.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
      
      if (modalProgress) {
        const percentage = (remainingMs / (15 * 60 * 1000)) * 100;
        modalProgress.style.width = `${percentage}%`;
      }
    }
  }

  // 내 예약 현황 모달 열기
  window.openMyReservationModal = function () {
    const session = db.getSession();
    if (!session) return;

    const activeRes = db.getReservations().find(r => r.studentId === session.studentId && r.status === '예약중');
    const modal = document.getElementById('my-reservation-info-modal');
    if (!modal) return;

    const contentBox = document.getElementById('my-reservation-modal-content');
    if (!contentBox) return;

    if (!activeRes) {
      contentBox.innerHTML = `
        <div class="text-center py-6 flex flex-col items-center justify-center space-y-3">
          <div class="w-12 h-12 bg-slate-900 rounded-full flex items-center justify-center text-slate-500">
            <i data-lucide="calendar-x" class="w-6 h-6"></i>
          </div>
          <p class="text-xs text-slate-400">현재 활성화된 예약 내역이 없습니다.</p>
        </div>
      `;
    } else {
      const targetRest = RESTAURANTS.find(res => res.id === activeRes.restaurantId);
      contentBox.innerHTML = `
        <div class="space-y-4">
          <div class="flex items-center space-x-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
            <img src="${targetRest ? targetRest.imageUrl : ''}" class="w-12 h-12 rounded-lg object-cover" />
            <div>
              <h4 class="text-xs font-bold text-white">${targetRest ? targetRest.name : '식당'}</h4>
              <span class="text-[10px] text-slate-400">${targetRest ? targetRest.zone : ''} · ${targetRest ? targetRest.distance : ''}m 거리</span>
            </div>
          </div>
          
          <div class="space-y-1.5">
            <div class="flex justify-between items-center text-xs">
              <span class="text-slate-400">남은 입장 시간</span>
              <span id="modal-timer-value" class="font-mono font-bold text-crimson-400">15:00</span>
            </div>
            <div class="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
              <div id="modal-timer-progress" class="bg-crimson-800 h-1.5 rounded-full transition-all duration-1000" style="width: 100%;"></div>
            </div>
          </div>
          
          <div class="text-[10px] text-slate-400 leading-relaxed bg-slate-950/40 p-2.5 rounded-lg border border-slate-900">
            🔔 15분 이내에 미방문 시 예약이 자동 취소되며, 좌석은 다른 유저를 위해 복구됩니다. <strong>매장 방문 시 예약이 자동으로 확정되며 타이머는 사라집니다.</strong>
          </div>

          <button onclick="accelerateActiveReservation()" class="w-full py-2.5 bg-crimson-800/20 hover:bg-crimson-800/30 border border-crimson-800/40 text-crimson-300 text-xs rounded-xl font-bold transition-all flex items-center justify-center gap-1.5">
            <i data-lucide="x-circle" class="w-3.5 h-3.5 text-crimson-450"></i> 예약 취소
          </button>
        </div>
      `;
    }

    modal.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
    updateWidgets(); // 즉시 위젯 내용 채우기
  };

  // 내 예약 모달 닫기
  window.closeMyReservationModal = function () {
    const modal = document.getElementById('my-reservation-info-modal');
    if (modal) modal.classList.add('hidden');
  };

  // 시간 가속 트리거 (즉시 15분 경과시키기 -> 실사용 관점에서는 '예약 취소'로 매핑)
  window.accelerateActiveReservation = function () {
    const session = db.getSession();
    if (!session) return;

    const reservations = db.getReservations();
    const activeResIndex = reservations.findIndex(r => r.studentId === session.studentId && r.status === '예약중');

    if (activeResIndex !== -1) {
      // 예약 시점을 15분 10초(910초) 전으로 세팅
      const targetTime = Date.now() - (15 * 60 * 1000 + 10000);
      reservations[activeResIndex].reservedAt = new Date(targetTime).toISOString();
      db.setReservations(reservations);
      showToast('예약이 성공적으로 취소되었습니다.', 'info');
      closeMyReservationModal();
      router(); // 화면 갱신
    }
  };

  // --- 5. 공통 레이아웃 래퍼 ---
  function getAppWrapperHTML(contentHtml, showHeader = true, activeTitle = '') {
    return `
      <!-- 헤더 영역 -->
      ${showHeader ? `
        <header class="flex items-center justify-between px-5 py-4 border-b border-slate-800/60 bg-slate-920/80 sticky top-0 z-30 backdrop-blur-md">
          <div class="flex items-center space-x-2">
            <span class="w-2.5 h-2.5 bg-crimson-800 rounded-full"></span>
            <span class="text-sm font-bold text-white tracking-wide">${activeTitle || '고대밥상'}</span>
          </div>
          
          <div class="flex items-center space-x-2">
            <!-- 내 예약 바로가기 버튼 -->
            <button id="btn-header-reservation" onclick="openMyReservationModal()" class="text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-slate-850 text-slate-400 hover:text-white transition-all flex items-center">
              <i data-lucide="calendar" class="w-3.5 h-3.5 mr-1"></i>
              내 예약
            </button>
            <button id="btn-logout" class="text-xs text-slate-400 hover:text-rose-400 transition-colors p-1 flex items-center gap-1 font-semibold">
              <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </header>
      ` : ''}

      <!-- 콘텐츠 핵심 바디 -->
      <div class="flex-1 px-5 py-4 overflow-y-auto">
        ${contentHtml}
      </div>

      <!-- 내 예약 현황 상시 조회 모달 (글로벌 프레임 내 포함) -->
      <div id="my-reservation-info-modal" class="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-sm hidden">
        <div class="w-full max-w-xs glass-panel border border-slate-700/40 rounded-3xl p-5 shadow-2xl animate-fade-in-up">
          <div class="flex justify-between items-center mb-4">
            <h3 class="text-sm font-bold text-white flex items-center gap-1.5">
              <i data-lucide="calendar-check" class="w-4 h-4 text-crimson-400"></i> 내 실시간 예약 현황
            </h3>
            <button onclick="closeMyReservationModal()" class="text-slate-400 hover:text-white transition-colors">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          
          <!-- 예약 상세 데이터 공간 -->
          <div id="my-reservation-modal-content"></div>
        </div>
      </div>
    `;
  }

  // --- 6. 개별 화면 렌더링 엔진 ---

  // 1) 로그인 화면 렌더링
  function renderLogin() {
    appContainer.innerHTML = `
      <div class="flex flex-1 flex-col justify-center px-6 py-12 animate-fade-in-up">
        <!-- 로고 브랜딩 -->
        <div class="flex flex-col items-center mb-10 text-center">
          <div class="w-16 h-16 bg-crimson-800/10 border border-crimson-800/20 rounded-3xl flex items-center justify-center mb-4 shadow-inner">
            <i data-lucide="utensils" class="w-8 h-8 text-crimson-800"></i>
          </div>
          <h2 class="text-2xl font-bold tracking-tight text-white">고대밥상</h2>
          <p class="text-xs text-slate-400 mt-2 font-light">고려대학교 캠퍼스 실시간 맛집 좌석 예약망</p>
        </div>

        <!-- 로그인 폼 카드 -->
        <div class="glass-panel p-6 rounded-3xl border border-slate-700/20">
          <form id="form-login" class="space-y-4">
            <div>
              <label for="login-student-id" class="block text-xs font-semibold text-slate-300 mb-1.5">학번 입력</label>
              <input type="number" id="login-student-id" placeholder="10자리 학번 입력 (예: 2021123456)" 
                class="w-full bg-slate-950/60 border border-slate-800 focus:border-crimson-800 focus:ring-1 focus:ring-crimson-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all" required>
            </div>
            
            <div>
              <label for="login-password" class="block text-xs font-semibold text-slate-300 mb-1.5">비밀번호</label>
              <input type="password" id="login-password" placeholder="비밀번호 입력" 
                class="w-full bg-slate-950/60 border border-slate-800 focus:border-crimson-800 focus:ring-1 focus:ring-crimson-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all" required>
            </div>

            <!-- 로그인 실패 경고 메시지 영역 -->
            <div id="login-error-msg" class="text-xs text-rose-500 font-semibold hidden"></div>

            <button type="submit" class="w-full py-3 bg-crimson-gradient hover:bg-crimson-gradient-hover text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-crimson-900/30 mt-2">
              로그인
            </button>
          </form>

          <div class="flex justify-center items-center mt-6 text-xs text-slate-400">
            <span>처음이신가요?</span>
            <a href="#/signup" class="text-crimson-400 font-bold ml-1.5 hover:underline transition-all">회원가입 완료하기</a>
          </div>
        </div>
      </div>
    `;

    document.getElementById('form-login').addEventListener('submit', function (e) {
      e.preventDefault();
      const studentIdInput = document.getElementById('login-student-id').value.trim();
      const passwordInput = document.getElementById('login-password').value.trim();
      const errorMsgEl = document.getElementById('login-error-msg');

      errorMsgEl.classList.add('hidden');
      errorMsgEl.textContent = '';

      // 유효성 체크
      if (studentIdInput.length !== 10) {
        errorMsgEl.textContent = '학번은 반드시 10자리여야 합니다.';
        errorMsgEl.classList.remove('hidden');
        return;
      }

      const users = db.getUsers();
      const user = users.find(u => u.studentId === studentIdInput);

      if (!user || user.password !== passwordInput) {
        errorMsgEl.textContent = '학번 또는 비밀번호가 올바르지 않습니다.';
        errorMsgEl.classList.remove('hidden');
        return;
      }

      // 로그인 세션 생성
      db.setSession({ studentId: studentIdInput, loggedInAt: Date.now() });
      showToast('성공적으로 로그인되었습니다.', 'success');

      setTimeout(() => {
        window.location.hash = '#/home';
      }, 500);
    });
  }

  // 2) 회원가입 화면 렌더링
  function renderSignup() {
    appContainer.innerHTML = `
      <div class="flex flex-1 flex-col justify-center px-6 py-8 animate-fade-in-up">
        <!-- 헤더 백버튼 -->
        <div class="mb-6">
          <a href="#/login" class="inline-flex items-center space-x-1.5 text-xs text-slate-400 hover:text-white transition-all font-semibold">
            <i data-lucide="chevron-left" class="w-4 h-4"></i>
            <span>로그인 화면으로</span>
          </a>
        </div>

        <div class="mb-6">
          <h2 class="text-2xl font-bold text-white">회원가입</h2>
          <p class="text-xs text-slate-400 mt-1">고대밥상 통합 계정을 생성합니다.</p>
        </div>

        <div class="glass-panel p-6 rounded-3xl border border-slate-700/20">
          <form id="form-signup" class="space-y-4">
            <div>
              <label for="signup-student-id" class="block text-xs font-semibold text-slate-300 mb-1.5">학번</label>
              <input type="number" id="signup-student-id" placeholder="10자리 학번 입력 (예: 2021123456)" 
                class="w-full bg-slate-950/60 border border-slate-800 focus:border-crimson-800 focus:ring-1 focus:ring-crimson-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all" required>
            </div>
            
            <div>
              <label for="signup-password" class="block text-xs font-semibold text-slate-300 mb-1.5">비밀번호</label>
              <input type="password" id="signup-password" placeholder="영문+숫자 혼용 8자리 이상" 
                class="w-full bg-slate-950/60 border border-slate-800 focus:border-crimson-800 focus:ring-1 focus:ring-crimson-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all" required>
              <p class="text-[10px] text-slate-500 mt-1">※ 보안을 위해 영문자와 숫자를 최소 1글자 이상 섞어주세요.</p>
            </div>

            <div>
              <label for="signup-password-confirm" class="block text-xs font-semibold text-slate-300 mb-1.5">비밀번호 확인</label>
              <input type="password" id="signup-password-confirm" placeholder="비밀번호 확인 입력" 
                class="w-full bg-slate-950/60 border border-slate-800 focus:border-crimson-800 focus:ring-1 focus:ring-crimson-800 rounded-xl px-4 py-3 text-sm text-white placeholder-slate-600 focus:outline-none transition-all" required>
            </div>

            <!-- 에러 메시지 영역 -->
            <div id="signup-error-msg" class="text-xs text-rose-500 font-semibold hidden"></div>

            <button type="submit" class="w-full py-3 bg-crimson-gradient hover:bg-crimson-gradient-hover text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-crimson-900/30 mt-4">
              회원가입 완료
            </button>
          </form>
        </div>
      </div>
    `;

    document.getElementById('form-signup').addEventListener('submit', function (e) {
      e.preventDefault();
      const studentIdInput = document.getElementById('signup-student-id').value.trim();
      const passwordInput = document.getElementById('signup-password').value.trim();
      const passwordConfirmInput = document.getElementById('signup-password-confirm').value.trim();
      const errorMsgEl = document.getElementById('signup-error-msg');

      errorMsgEl.classList.add('hidden');
      errorMsgEl.textContent = '';

      // 유효성 검사 1차: 학번 10자리 검증
      if (studentIdInput.length !== 10) {
        errorMsgEl.textContent = '학번은 반드시 10자리여야 합니다.';
        errorMsgEl.classList.remove('hidden');
        return;
      }

      // 유효성 검사 2차: 비밀번호 영문+숫자 조합 및 8자리 이상 체크
      const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d!@#$%^&*()_+]{8,}$/;
      if (!passwordRegex.test(passwordInput)) {
        errorMsgEl.textContent = '비밀번호는 영문자와 숫자를 조합하여 최소 8자리 이상으로 입력해야 합니다.';
        errorMsgEl.classList.remove('hidden');
        return;
      }

      // 비밀번호 매칭 확인
      if (passwordInput !== passwordConfirmInput) {
        errorMsgEl.textContent = '비밀번호와 비밀번호 확인이 일치하지 않습니다.';
        errorMsgEl.classList.remove('hidden');
        return;
      }

      const users = db.getUsers();
      const exists = users.some(u => u.studentId === studentIdInput);

      if (exists) {
        errorMsgEl.textContent = '이미 가입된 학번입니다.';
        errorMsgEl.classList.remove('hidden');
        showToast('가입 실패: 이미 가입된 학번입니다.', 'error');
        return;
      }

      // 회원정보 저장
      users.push({
        studentId: studentIdInput,
        password: passwordInput,
        createdAt: new Date().toISOString()
      });
      db.setUsers(users);

      showToast('회원가입이 완료되었습니다!', 'success');
      
      setTimeout(() => {
        alert('회원가입이 성공적으로 완료되었습니다. 로그인 화면으로 이동합니다.');
        window.location.hash = '#/login';
      }, 600);
    });
  }

  // 3) 메인 홈 화면 렌더링
  function renderHome() {
    const zones = ['전체', '참살이길', '정문', '후문/법대', '제기동'];
    
    let filteredList = RESTAURANTS.map(r => {
      const remainingSeats = getRemainingSeats(r);
      return {
        ...r,
        remainingSeats: remainingSeats,
        isSoldOut: remainingSeats === 0
      };
    });

    if (currentFilterZone !== '전체') {
      filteredList = filteredList.filter(r => r.zone === currentFilterZone);
    }

    if (currentSortType === 'seats') {
      filteredList.sort((a, b) => b.remainingSeats - a.remainingSeats);
    } else if (currentSortType === 'distance') {
      filteredList.sort((a, b) => a.distance - b.distance);
    }

    const zoneFiltersHTML = zones.map(z => `
      <button onclick="setHomeFilterZone('${z}')" class="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${currentFilterZone === z ? 'bg-crimson-850 border border-crimson-700 text-white' : 'bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200'}">
        ${z}
      </button>
    `).join('');

    const cardsHTML = filteredList.map(r => {
      const isSoldOut = r.isSoldOut;
      return `
        <div onclick="navigateToDetail('${r.id}')" class="glass-panel hover:border-slate-700/50 rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 group flex flex-col ${isSoldOut ? 'opacity-70' : ''}">
          <div class="relative h-32 w-full overflow-hidden bg-slate-900">
            <img src="${r.imageUrl}" alt="${r.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent"></div>
            
            <span class="absolute top-3 left-3 bg-slate-900/80 border border-slate-700/40 text-slate-300 text-[10px] font-bold px-2 py-0.5 rounded-md">
              ${r.zone}
            </span>

            <div class="absolute bottom-3 left-4 right-4 flex justify-between items-end">
              <span class="text-xs text-slate-300 flex items-center font-semibold">
                <i data-lucide="navigation-2" class="w-3.5 h-3.5 text-crimson-400 mr-1 fill-crimson-450"></i>
                ${r.distance}m
              </span>
            </div>
          </div>

          <div class="p-4 flex-1 flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between mb-1">
                <h3 class="text-sm font-bold text-white group-hover:text-crimson-400 transition-colors">${r.name}</h3>
                
                ${isSoldOut 
                  ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-500/30 text-rose-400">🔴 만석</span>`
                  : `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/30 text-emerald-400">자리가 여유롭습니다</span>`
                }
              </div>
              <p class="text-slate-400 text-xs line-clamp-1 mb-3 font-light">${r.description}</p>
            </div>

            <div class="flex items-center justify-between border-t border-slate-800/60 pt-3">
              <span class="text-[11px] text-slate-400">대표 메뉴: <span class="font-bold text-slate-300">${r.menuInfo[0].name}</span></span>
              
              <div class="text-right">
                <span class="text-[10px] text-slate-500 block leading-none mb-1">잔여 좌석</span>
                <span class="text-xs font-bold ${isSoldOut ? 'text-rose-500' : 'text-crimson-400'} font-mono">${r.remainingSeats}</span>
                <span class="text-xs font-semibold text-slate-500 font-mono"> / ${r.totalSeats}석</span>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const contentHTML = `
      <div class="flex flex-col space-y-4 animate-fade-in-up">
        <div>
          <span class="text-xs font-bold text-slate-400 block mb-2">캠퍼스 구역 선택</span>
          <div class="flex space-x-2 overflow-x-auto pb-1.5 scrollbar-thin select-none">
            ${zoneFiltersHTML}
          </div>
        </div>

        <div class="flex items-center justify-between border-b border-slate-800/80 pb-2">
          <span class="text-xs font-bold text-slate-300">식당 목록</span>
          <div class="flex space-x-1 p-0.5 bg-slate-900 border border-slate-800 rounded-lg">
            <button onclick="setHomeSortType('seats')" class="px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${currentSortType === 'seats' ? 'bg-crimson-850 text-white' : 'text-slate-400 hover:text-slate-200'}">
              잔여 좌석 많은 순
            </button>
            <button onclick="setHomeSortType('distance')" class="px-2.5 py-1 text-[10px] font-bold rounded-md transition-all ${currentSortType === 'distance' ? 'bg-crimson-850 text-white' : 'text-slate-400 hover:text-slate-200'}">
              거리 가까운 순
            </button>
          </div>
        </div>

        ${filteredList.length > 0 
          ? `<div class="grid grid-cols-1 gap-4 pb-20">${cardsHTML}</div>`
          : `<div class="py-16 text-center text-slate-500 flex flex-col items-center justify-center space-y-2">
              <i data-lucide="store" class="w-8 h-8 opacity-40"></i>
              <p class="text-xs">해당 조건에 만족하는 식당이 존재하지 않습니다.</p>
             </div>`
        }
      </div>
    `;

    appContainer.innerHTML = getAppWrapperHTML(contentHTML, true, '맛집 탐색');
    
    document.getElementById('btn-logout').addEventListener('click', function () {
      db.clearSession();
      showToast('로그아웃되었습니다.', 'info');
      window.location.hash = '#/login';
    });

    updateWidgets(); // 헤더 예약 버튼 동기화
  }

  // 홈 필터 설정 글로벌화
  window.setHomeFilterZone = function(zone) {
    currentFilterZone = zone;
    router();
  };

  window.setHomeSortType = function(sortType) {
    currentSortType = sortType;
    router();
  };

  window.navigateToDetail = function(restaurantId) {
    window.location.hash = `#/restaurant/${restaurantId}`;
  };

  // 4) 식당 상세 및 예약 화면 렌더링
  function renderRestaurant(restaurantId) {
    const restaurant = RESTAURANTS.find(r => r.id === restaurantId);
    if (!restaurant) {
      window.location.hash = '#/home';
      return;
    }

    const remainingSeats = getRemainingSeats(restaurant);
    const isSoldOut = remainingSeats === 0;

    const menusHTML = restaurant.menuInfo.map(m => `
      <div class="flex justify-between items-center py-2.5 border-b border-slate-800/50">
        <span class="text-xs font-semibold text-slate-300">${m.name}</span>
        <span class="text-xs font-mono font-bold text-white">${m.price.toLocaleString()}원</span>
      </div>
    `).join('');

    const contentHTML = `
      <div class="flex flex-col space-y-5 pb-24 animate-fade-in-up">
        <div>
          <a href="#/home" class="inline-flex items-center space-x-1 text-xs text-slate-400 hover:text-white transition-all font-semibold">
            <i data-lucide="arrow-left" class="w-4 h-4"></i>
            <span>맛집 목록으로</span>
          </a>
        </div>

        <div class="relative h-44 w-full rounded-2xl overflow-hidden bg-slate-900 shadow-xl border border-slate-800/30">
          <img src="${restaurant.imageUrl}" alt="${restaurant.name}" class="w-full h-full object-cover">
          <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent"></div>
          <div class="absolute bottom-4 left-4 right-4 flex justify-between items-end">
            <div>
              <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-crimson-850/80 border border-crimson-700/30 text-crimson-200 mb-1.5 inline-block">
                ${restaurant.zone}
              </span>
              <h2 class="text-lg font-bold text-white leading-none">${restaurant.name}</h2>
            </div>
            <span class="text-xs text-slate-300 font-semibold font-mono flex items-center bg-slate-950/70 px-2.5 py-1 rounded-lg">
              <i data-lucide="map-pin" class="w-3.5 h-3.5 text-crimson-400 mr-1"></i>
              ${restaurant.distance}m 거리
            </span>
          </div>
        </div>

        <div class="glass-panel p-4 rounded-2xl border border-slate-700/20">
          <h3 class="text-xs font-bold text-slate-400 mb-2">식당 소개</h3>
          <p class="text-xs text-slate-300 font-light leading-relaxed mb-4">${restaurant.description}</p>
          
          <div class="border-t border-slate-800/80 pt-3">
            <div class="flex items-center justify-between mb-1.5">
              <span class="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <i data-lucide="users" class="w-4 h-4 text-slate-400"></i> 실시간 좌석 현황
              </span>
              <span class="text-xs font-bold ${isSoldOut ? 'text-rose-500' : 'text-emerald-400'} font-mono">
                ${isSoldOut ? '만석' : `${remainingSeats} / ${restaurant.totalSeats} 테이블 가능`}
              </span>
            </div>
            
            <div class="w-full bg-slate-900 rounded-full h-2.5 overflow-hidden">
              <div class="h-2.5 rounded-full ${isSoldOut ? 'bg-rose-500' : 'bg-crimson-800'} transition-all duration-500" 
                style="width: ${(remainingSeats / restaurant.totalSeats) * 100}%"></div>
            </div>
          </div>
        </div>

        <!-- 지도 위젯 (빨간 점 위치 마커 및 KU Campus 문구 수정 완료) -->
        <div class="glass-panel p-4 rounded-2xl border border-slate-700/20">
          <h3 class="text-xs font-bold text-slate-400 mb-3 flex items-center gap-1">
            <i data-lucide="map" class="w-4 h-4"></i> 주변 지도 (안암동 일대)
          </h3>
          <div class="relative h-40 w-full rounded-xl overflow-hidden border border-slate-800/80 flex items-center justify-center select-none shadow-inner">
            <!-- 기본 베이지 톤 지도 배경 느낌 연출 -->
            <div class="absolute inset-0 bg-[#f4f3f0]"></div>
            
            <!-- 격자망 데코 -->
            <div class="absolute inset-0 opacity-15" style="background-image: linear-gradient(#b8b7b4 1px, transparent 1px), linear-gradient(90deg, #b8b7b4 1px, transparent 1px); background-size: 30px 30px;"></div>

            <!-- 미니멀한 붉은 광원 점 + KU Campus 텍스트 (피드백 반영) -->
            <div class="absolute top-3 right-6 flex flex-col items-center select-none bg-slate-950/70 border border-slate-800/40 rounded-xl px-2.5 py-1.5 shadow-md z-10">
              <!-- 빨간색으로 빛나는 점 (펄스) -->
              <span class="relative flex h-2 w-2 mb-1">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
              </span>
              <!-- 연한 흰색 글씨로 작게 KU Campus 표시 -->
              <span class="text-[8px] font-bold text-slate-300 font-mono tracking-wider leading-none">KU Campus</span>
            </div>

            <!-- 안암로 도로망 연출 -->
            <div class="absolute h-4.5 bg-white border-y border-slate-300 w-full top-[50%] left-0 transform -rotate-1 shadow-sm flex items-center px-6">
              <div class="w-full h-0.5 border-t border-dashed border-amber-400"></div>
            </div>
            
            <!-- 참살이길 도로망 연출 -->
            <div class="absolute w-4.5 bg-white border-x border-slate-300 h-full left-[28%] top-0 transform rotate-2 shadow-sm flex justify-center py-8">
              <div class="w-0.5 h-full border-l border-dashed border-amber-400"></div>
            </div>

            <!-- 안암역 지하철 아이콘 -->
            <div class="absolute bottom-[35%] left-[23%] flex items-center space-x-1 bg-[#ffb300] text-slate-950 text-[8px] font-bold px-1.5 py-0.5 rounded-full shadow-md z-10">
              <span class="w-2.5 h-2.5 bg-white text-[#ffb300] rounded-full flex items-center justify-center text-[7px]">6</span>
              <span>안암역</span>
            </div>

            <!-- 참살이길 텍스트 안내 레이블 -->
            <div class="absolute bottom-2 left-[33%] text-[7px] text-[#8d8c89] font-bold tracking-widest bg-[#f4f3f0]/80 px-1 rounded-sm select-none">
              참살이길 (Chamsari-gil)
            </div>

            <!-- 식당 위치 핀 (피드백 반영: 텍스트 네모 박스를 제외한 순수 위치 핀만 깜빡이게 복구) -->
            <div class="absolute flex flex-col items-center animate-bounce z-20" style="left: ${restaurant.mapCoords.x}%; top: ${restaurant.mapCoords.y}%">
              <i data-lucide="map-pin" class="w-6 h-6 text-crimson-800 fill-crimson-200 shadow-md"></i>
            </div>
          </div>
        </div>

        <div class="glass-panel p-4 rounded-2xl border border-slate-700/20">
          <h3 class="text-xs font-bold text-slate-400 mb-2">메뉴판 및 가격 정보</h3>
          <div class="flex flex-col">${menusHTML}</div>
        </div>

        <div class="fixed bottom-0 left-1/2 -translate-x-1/2 w-[412px] max-w-full p-4 border-t border-slate-800 bg-slate-950/90 backdrop-blur-md z-30">
          ${isSoldOut
            ? `<button disabled class="w-full py-3.5 bg-slate-800 text-slate-500 text-sm font-bold rounded-xl cursor-not-allowed text-center">
                🔴 좌석 매진 (예약 불가)
               </button>`
            : `<button id="btn-request-reservation" class="w-full py-3.5 bg-crimson-gradient hover:bg-crimson-gradient-hover text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-crimson-900/30">
                예약하고 출발하기
               </button>`
          }
        </div>
      </div>

      <!-- 예약 확인 팝업 모달 -->
      <div id="reservation-modal" class="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-sm hidden">
        <div class="w-full max-w-xs glass-panel border border-slate-700/40 rounded-3xl p-5 shadow-2xl animate-fade-in-up">
          <div class="w-12 h-12 rounded-2xl bg-amber-950/60 border border-amber-500/20 flex items-center justify-center mb-4">
            <i data-lucide="help-circle" class="w-6 h-6 text-amber-400"></i>
          </div>
          <h3 class="text-sm font-bold text-white mb-2">예약을 진행하시겠습니까?</h3>
          <p class="text-xs text-slate-400 leading-relaxed mb-5">
            예약 완료 후 <span class="text-amber-400 font-bold">15분 내 미방문 시</span> 예약이 자동으로 취소됩니다.
          </p>
          <div class="flex gap-2">
            <button id="btn-modal-cancel" class="flex-1 py-2.5 bg-slate-850 hover:bg-slate-850/80 text-slate-300 text-xs font-bold rounded-xl transition-all">
              취소
            </button>
            <button id="btn-modal-confirm" class="flex-1 py-2.5 bg-crimson-gradient hover:bg-crimson-gradient-hover text-white text-xs font-bold rounded-xl transition-all">
              확인
            </button>
          </div>
        </div>
      </div>
    `;

    appContainer.innerHTML = getAppWrapperHTML(contentHTML, true, restaurant.name);

    const reqBtn = document.getElementById('btn-request-reservation');
    const modal = document.getElementById('reservation-modal');
    const cancelBtn = document.getElementById('btn-modal-cancel');
    const confirmBtn = document.getElementById('btn-modal-confirm');

    if (reqBtn && modal && cancelBtn && confirmBtn) {
      reqBtn.addEventListener('click', () => {
        const session = db.getSession();
        const activeRes = db.getReservations().find(r => r.studentId === session.studentId && r.status === '예약중');
        
        if (activeRes) {
          showToast('이미 예약중인 식당이 존재합니다. 취소 후 재시도하세요.', 'warning');
          return;
        }

        modal.classList.remove('hidden');
        if (window.lucide) window.lucide.createIcons();
      });

      cancelBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
      });

      confirmBtn.addEventListener('click', () => {
        modal.classList.add('hidden');
        processReservation(restaurant.id);
      });
    }

    function processReservation(id) {
      const session = db.getSession();
      if (!session) return;

      const rest = RESTAURANTS.find(r => r.id === id);
      if (!rest) return;

      const curRemaining = getRemainingSeats(rest);
      if (curRemaining <= 0) {
        alert('직전에 만석이 되었습니다. 홈으로 돌아가 다른 식당을 찾아보세요.');
        window.location.hash = '#/home';
        return;
      }

      const reservations = db.getReservations();
      const newReservation = {
        id: 'reservation-' + Date.now(),
        studentId: session.studentId,
        restaurantId: id,
        status: '예약중',
        reservedAt: new Date().toISOString()
      };
      
      reservations.push(newReservation);
      db.setReservations(reservations);

      showToast('예약이 성공적으로 완료되었습니다!', 'success');
      
      setTimeout(() => {
        window.location.hash = '#/home';
        setTimeout(() => {
          openMyReservationModal();
        }, 100);
      }, 500);
    }

    updateWidgets(); // 헤더 예약 버튼 동기화
  }

  // --- 6. 초기 구동 셋업 ---
  window.addEventListener('hashchange', router);
  
  router();

  startBackgroundCron();

})();
