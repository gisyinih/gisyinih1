// التطبيق الرئيسي - تهيئة وتنسيق جميع المكونات

// العناصر الأساسية في الصفحة
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const userList = document.getElementById('userList');
const onlineCount = document.getElementById('onlineCount');
const onlineCountBadge = document.getElementById('onlineCountBadge');
const roomTitle = document.getElementById('roomTitle');
const roomStatus = document.getElementById('roomStatus');
const roomPermissions = document.getElementById('roomPermissions');
const chatPermission = document.getElementById('chatPermission');
const invitePermission = document.getElementById('invitePermission');
const usersSidebar = document.getElementById('usersSidebar');
const toggleUsersBtn = document.getElementById('toggleUsersBtn');
const scrollToBottomBtn = document.getElementById('scrollToBottomBtn');
const adminPanelBtn = document.getElementById('adminPanelBtn');
const adminPanel = document.getElementById('adminPanel');
const transferOwnerBtn = document.getElementById('transferOwnerBtn');
const userOptionsModal = document.getElementById('userOptionsModal');
const selectedUserName = document.getElementById('selectedUserName');
const selectedUserAvatar = document.getElementById('selectedUserAvatar');
const selectedUserRole = document.getElementById('selectedUserRole');
const selectedUserStatus = document.getElementById('selectedUserStatus');
const selectedUserBio = document.getElementById('selectedUserBio');
const selectedUserPoints = document.getElementById('selectedUserPoints');
const kickOption = document.getElementById('kickOption');
const adminOption = document.getElementById('adminOption');
const moderatorOption = document.getElementById('moderatorOption');
const vipOption = document.getElementById('vipOption');
const transferOwnerOption = document.getElementById('transferOwnerOption');
const adminToggleText = document.getElementById('adminToggleText');
const moderatorToggleText = document.getElementById('moderatorToggleText');
const vipToggleText = document.getElementById('vipToggleText');
const controlMessageModal = document.getElementById('controlMessageModal');
const controlMessageText = document.getElementById('controlMessageText');
const controlMessageTarget = document.getElementById('controlMessageTarget');
const controlMessageSpecificUser = document.getElementById('controlMessageSpecificUser');
const permissionDenied = document.getElementById('permissionDenied');
const permissionMessage = document.getElementById('permissionMessage');
const editMessageModal = document.getElementById('editMessageModal');
const editMessageText = document.getElementById('editMessageText');
const typingIndicator = document.getElementById('typingIndicator');
const notification = document.getElementById('notification');
const notificationMessage = document.getElementById('notificationMessage');
const importantMessageBtn = document.getElementById('importantMessageBtn');
const loadingMessages = document.getElementById('loadingMessages');
const userSearchInput = document.getElementById('userSearchInput');
const storeModal = document.getElementById('storeModal');
const storeItems = document.getElementById('storeItems');
const friendsModal = document.getElementById('friendsModal');
const friendsRequestsList = document.getElementById('friendsRequestsList');
const friendRequestsBadge = document.getElementById('friendRequestsBadge');
const messagesModal = document.getElementById('messagesModal');
const privateMessagesList = document.getElementById('privateMessagesList');
const unreadMessagesBadge = document.getElementById('unreadMessagesBadge');
const userPointsBadge = document.getElementById('userPointsBadge');

// الحصول على معرف الغرفة من الرابط
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('roomId');

// متغيرات الحالة
let currentUser = null;
let currentUsername = localStorage.getItem('username') || "مستخدم";
let currentUserAvatar = localStorage.getItem('avatar') || "https://via.placeholder.com/50";
let currentUserStatus = localStorage.getItem('status') || "online";
let currentUserPoints = parseInt(localStorage.getItem('points')) || 150; // نقاط ترحيبية 150
let selectedUserId = null;
let selectedUserData = null;
let isAdmin = false;
let isModerator = false;
let isVIP = false;
let isRoomOwner = false;
let roomAdmins = {};
let roomModerators = {};
let roomVIPs = {};
let roomData = {};
let bannedUsers = {};
let onlineUsers = {};
let isScrolledUp = false;
let userPermissions = {};
let typingTimeout = null;
let isTyping = false;
let messagesLimit = 50;
let oldestMessageTimestamp = null;
let editingMessageId = null;
let userPresenceRef = null;
let messagesRef = null;
let typingRef = null;
let friendRequestsRef = null;
let privateMessagesRef = null;
let userItemsRef = null;
let unreadMessagesCount = 0;
let friendRequestsCount = 0;

// === متغيرات النظام الصوتي ===
let voiceUsersCount = 0;
let isInVoiceChat = false;

// استجابة لتغير حالة المصادقة
firebase.auth().onAuthStateChanged(async user => {
  if (user) {
    currentUser = user;
    
    // إذا كان المستخدم مسجلاً بجوجل، استخدم بياناته
    const isGoogleUser = user.providerData.some(provider => provider.providerId === 'google.com');
    
    if (isGoogleUser) {
      currentUsername = user.displayName || "مستخدم";
      currentUserAvatar = user.photoURL || "https://via.placeholder.com/50";
      
      // حفظ بيانات المستخدم
      localStorage.setItem('username', currentUsername);
      localStorage.setItem('avatar', currentUserAvatar);
      
      // حفظ في قاعدة البيانات
      await firebase.database().ref(`users/${user.uid}`).set({
        username: currentUsername,
        avatar: currentUserAvatar,
        email: user.email,
        status: currentUserStatus,
        points: currentUserPoints,
        lastLogin: firebase.database.ServerValue.TIMESTAMP
      });
    } else if (!localStorage.getItem('username')) {
      // إذا لم يكن هناك اسم مخزن ولم يكن مسجلاً بجوجل، اطلب من المستخدم إدخال اسم
      const username = prompt("الرجاء إدخال اسم المستخدم:");
      if (username) {
        currentUsername = username;
        localStorage.setItem('username', username);
        localStorage.setItem('avatar', currentUserAvatar);
        
        await firebase.database().ref(`users/${user.uid}`).set({
          username: currentUsername,
          avatar: currentUserAvatar,
          status: currentUserStatus,
          points: currentUserPoints,
          lastLogin: firebase.database.ServerValue.TIMESTAMP
        });
      } else {
        currentUsername = "مستخدم";
        localStorage.setItem('username', currentUsername);
        localStorage.setItem('avatar', currentUserAvatar);
        
        await firebase.database().ref(`users/${user.uid}`).set({
          username: currentUsername,
          avatar: currentUserAvatar,
          status: currentUserStatus,
          points: currentUserPoints,
          lastLogin: firebase.database.ServerValue.TIMESTAMP
        });
      }
    }
    
    // تحديث نقاط المستخدم في الواجهة
    userPointsBadge.textContent = currentUserPoints;
    
    // تحميل بيانات الغرفة والتحقق من الصلاحيات
    await loadRoomData();
    
    // تحميل صلاحيات المستخدم
    const permissionsSnapshot = await firebase.database().ref(`roomPermissions/${roomId}/${user.uid}`).once('value');
    userPermissions = permissionsSnapshot.val() || {
      allowed: true,
      canChat: true,
      canInvite: false,
      canManageMessages: false,
      canManageUsers: false,
      canManageRoom: false
    };
    
    // تحديث عرض الصلاحيات
    updatePermissionsDisplay();
    
    // إذا كان المستخدم غير مصرح له، لا نكمل تحميل الصفحة
    if (!userPermissions.allowed) {
      permissionDenied.style.display = "flex";
      permissionMessage.textContent = userPermissions.message || "ليس لديك الصلاحية للدخول إلى هذه الغرفة";
      return;
    }
    
    // تحديث حالة المستخدم في الغرفة
    updateUserPresence();
    
    // الاستماع لتحديثات المديرين
    firebase.database().ref(`rooms/${roomId}/admins`).on("value", snapshot => {
      roomAdmins = snapshot.val() || {};
      isAdmin = roomAdmins.hasOwnProperty(user.uid);
      isRoomOwner = roomData.owner === user.uid;
      updateUIForAdminStatus();
    });
    
    // الاستماع لتحديثات المساعدين
    firebase.database().ref(`rooms/${roomId}/moderators`).on("value", snapshot => {
      roomModerators = snapshot.val() || {};
      isModerator = roomModerators.hasOwnProperty(user.uid);
      updateUIForAdminStatus();
    });
    
    // الاستماع لتحديثات الأعضاء المميزين
    firebase.database().ref(`rooms/${roomId}/vips`).on("value", snapshot => {
      roomVIPs = snapshot.val() || {};
      isVIP = roomVIPs.hasOwnProperty(user.uid);
      updateUIForAdminStatus();
    });
    
    // الاستماع للأعضاء المتواجدين
    firebase.database().ref(`roomUsers/${roomId}`).on("value", snapshot => {
      onlineUsers = snapshot.val() || {};
      updateOnlineUsersList();
      const onlineCountValue = Object.keys(onlineUsers).length;
      onlineCount.textContent = onlineCountValue;
      onlineCountBadge.textContent = onlineCountValue;
      
      // تحديث قائمة المستخدمين لرسائل التحكم
      updateControlMessageUsers();
    });
    
    // الاستماع للرسائل
    listenForMessages();
    
    // الاستماع لمؤشرات الكتابة
    listenForTyping();
    
    // الاستماع لطلبات الصداقة
    listenForFriendRequests();
    
    // الاستماع للرسائل الخاصة
    listenForPrivateMessages();
    
    // تحميل العناصر المشتراة من المتجر
    loadUserItems();
    
    // الاستماع لتحديثات نقاط المستخدم
    listenForUserPoints();
    
    // التحقق من التمرير
    messagesContainer.addEventListener('scroll', checkScrollPosition);
    
    // تحميل المزيد من الرسائل عند التمرير لأعلى
    messagesContainer.addEventListener('scroll', loadMoreMessages);
    
    // === تهيئة النظام الصوتي ===
    initializeVoiceSystem();
    
  } else {
    // إذا لم يكن المستخدم مسجلاً دخولاً، عرض خيارات تسجيل الدخول
    const loginMethod = confirm("هل تريد تسجيل الدخول باستخدام جوجل؟ (موافق لجوجل، إلغاء للدخول كضيف)");
    
    if (loginMethod) {
      // تسجيل الدخول بجوجل
      firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider())
        .then((result) => {
          // تم تسجيل الدخول بنجاح
          const user = result.user;
          currentUsername = user.displayName;
          currentUserAvatar = user.photoURL;
          
          // حفظ بيانات المستخدم
          localStorage.setItem('username', currentUsername);
          localStorage.setItem('avatar', currentUserAvatar);
          localStorage.setItem('points', currentUserPoints);
          
          // حفظ في قاعدة البيانات
          return firebase.database().ref(`users/${user.uid}`).set({
            username: currentUsername,
            avatar: currentUserAvatar,
            email: user.email,
            status: currentUserStatus,
            points: currentUserPoints,
            lastLogin: firebase.database.ServerValue.TIMESTAMP
          });
        })
        .catch((error) => {
          console.error("خطأ في تسجيل الدخول بجوجل:", error);
          showNotification("خطأ في تسجيل الدخول بجوجل", "error");
          // إذا فشل تسجيل الدخول بجوجل، انتقل إلى تسجيل الدخول كضيف
          firebase.auth().signInAnonymously();
        });
    } else {
      // تسجيل الدخول كضيف
      firebase.auth().signInAnonymously()
        .then(() => {
          console.log("تم تسجيل الدخول كضيف");
        })
        .catch(error => {
          console.error("خطأ في تسجيل الدخول التلقائي:", error);
          showNotification("خطأ في تسجيل الدخول", "error");
          window.location.href = "login.html";
        });
    }
  }
});

// === النظام الصوتي - الدوال الرئيسية ===

// تهيئة النظام الصوتي
function initializeVoiceSystem() {
    if (!roomId) return;
    
    console.log('تهيئة النظام الصوتي للغرفة:', roomId);
    
    // إضافة عناصر الصوت إذا لم تكن موجودة
    addVoiceElements();
    
    // إعداد الأحداث
    setupVoiceEvents();
    
    // الاستماع لمستخدمي الصوت
    listenToVoiceUsers();
    
    showNotification('النظام الصوتي جاهز للاستخدام', 'success');
}

// إضافة عناصر الصوت للصفحة
function addVoiceElements() {
    // إضافة المقاعد الصوتية إذا لم تكن موجودة
    if (!document.getElementById('voiceSeatsContainer')) {
        const voiceSeatsContainer = document.createElement('div');
        voiceSeatsContainer.id = 'voiceSeatsContainer';
        voiceSeatsContainer.className = 'voice-seats-container';
        document.body.insertBefore(voiceSeatsContainer, document.querySelector('.main-content'));
        
        // إنشاء المقاعد
        createVoiceSeats();
    }
    
    // إضافة زر الانضمام للصوت إذا لم يكن موجوداً
    if (!document.getElementById('joinVoiceBtn')) {
        const joinVoiceBtn = document.createElement('button');
        joinVoiceBtn.id = 'joinVoiceBtn';
        joinVoiceBtn.className = 'join-voice-btn';
        joinVoiceBtn.innerHTML = '<i class="fas fa-microphone"></i> انضم للصوت';
        document.body.appendChild(joinVoiceBtn);
    }
    
    // إضافة زر المتحدثين للشريط العلوي
    addVoiceUsersControl();
}

// إنشاء المقاعد الصوتية
function createVoiceSeats() {
    const container = document.getElementById('voiceSeatsContainer');
    if (!container) return;
    
    for (let i = 1; i <= 5; i++) {
        const seat = document.createElement('div');
        seat.className = 'voice-seat';
        seat.id = `voiceSeat${i}`;
        seat.innerHTML = `
            <div class="voice-seat-empty">
                <i class="fas fa-microphone-slash"></i>
                <span>مقعد ${i}</span>
            </div>
            <div class="voice-seat-status"></div>
            <div class="voice-level-indicator">
                <div class="voice-level-bar" id="voiceLevel${i}"></div>
            </div>
            <div class="voice-seat-controls">
                <button class="voice-control-btn mute" onclick="toggleVoiceSeatMute('seat${i}')">
                    <i class="fas fa-volume-mute"></i>
                </button>
                <button class="voice-control-btn kick" onclick="kickFromVoiceSeat('seat${i}')">
                    <i class="fas fa-user-slash"></i>
                </button>
            </div>
        `;
        container.appendChild(seat);
    }
}

// إضافة زر المتحدثين للشريط العلوي
function addVoiceUsersControl() {
    const controlIcons = document.querySelector('.control-icons');
    if (!controlIcons) return;
    
    // التحقق إذا كان العنصر موجوداً بالفعل
    if (document.getElementById('voiceUsersControl')) return;
    
    const voiceUsersControl = document.createElement('div');
    voiceUsersControl.id = 'voiceUsersControl';
    voiceUsersControl.className = 'control-icon voice-users';
    voiceUsersControl.innerHTML = `
        <i class="fas fa-microphone"></i>
        <span>المتحدثون</span>
        <span class="notification-badge" id="voiceUsersCount" style="display:none">0</span>
    `;
    voiceUsersControl.onclick = toggleVoiceUsersPanel;
    
    // إضافة في بداية الشريط
    controlIcons.insertBefore(voiceUsersControl, controlIcons.firstChild);
}

// إعداد أحداث النظام الصوتي
function setupVoiceEvents() {
    const joinVoiceBtn = document.getElementById('joinVoiceBtn');
    if (joinVoiceBtn) {
        joinVoiceBtn.addEventListener('click', handleVoiceJoin);
    }
}

// معالجة الانضمام/مغادرة الصوت
async function handleVoiceJoin() {
    try {
        if (!roomId) {
            showNotification('يرجى الانضمام إلى غرفة أولاً', 'error');
            return;
        }
        
        if (!isInVoiceChat) {
            // الانضمام للصوت
            await joinVoiceChat();
        } else {
            // مغادرة الصوت
            await leaveVoiceChat();
        }
    } catch (error) {
        console.error('خطأ في إدارة الصوت:', error);
        showNotification('حدث خطأ في الاتصال الصوتي', 'error');
    }
}

// الانضمام للدردشة الصوتية
async function joinVoiceChat() {
    try {
        // طلب إذن الميكروفون
        const stream = await navigator.mediaDevices.getUserMedia({ 
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            } 
        });
        
        // تحديث حالة المستخدم في قاعدة البيانات
        await firebase.database().ref(`voiceUsers/${roomId}/${currentUser.uid}`).set({
            userId: currentUser.uid,
            username: currentUsername,
            avatar: currentUserAvatar,
            joinedAt: Date.now(),
            isMuted: false,
            isTalking: false
        });
        
        // تحديث الواجهة
        isInVoiceChat = true;
        updateVoiceUI();
        
        // تحديث زر الانضمام
        const joinBtn = document.getElementById('joinVoiceBtn');
        if (joinBtn) {
            joinBtn.classList.add('joined');
            joinBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> مغادرة الصوت';
        }
        
        showNotification('تم الانضمام للدردشة الصوتية', 'success');
        
    } catch (error) {
        console.error('خطأ في الانضمام للصوت:', error);
        if (error.name === 'NotAllowedError') {
            showNotification('تم رفض إذن الميكروفون', 'error');
        } else {
            showNotification('خطأ في الوصول للميكروفون', 'error');
        }
    }
}

// مغادرة الدردشة الصوتية
async function leaveVoiceChat() {
    try {
        // إزالة المستخدم من قاعدة البيانات
        await firebase.database().ref(`voiceUsers/${roomId}/${currentUser.uid}`).remove();
        
        // تحديث الواجهة
        isInVoiceChat = false;
        updateVoiceUI();
        
        // تحديث زر الانضمام
        const joinBtn = document.getElementById('joinVoiceBtn');
        if (joinBtn) {
            joinBtn.classList.remove('joined');
            joinBtn.innerHTML = '<i class="fas fa-microphone"></i> انضم للصوت';
        }
        
        showNotification('تم مغادرة الدردشة الصوتية', 'info');
        
    } catch (error) {
        console.error('خطأ في مغادرة الصوت:', error);
        showNotification('حدث خطأ في مغادرة الصوت', 'error');
    }
}

// الاستماع لمستخدمي الصوت في الغرفة
function listenToVoiceUsers() {
    if (!roomId) return;
    
    firebase.database().ref(`voiceUsers/${roomId}`).on('value', (snapshot) => {
        const voiceUsers = snapshot.val() || {};
        voiceUsersCount = Object.keys(voiceUsers).length;
        
        // تحديث واجهة عدد المستخدمين في الصوت
        updateVoiceUsersCount(voiceUsersCount);
        
        // تحديث قائمة المستخدمين في الصوت
        updateVoiceUsersList(voiceUsers);
        
        // تحديث المقاعد الصوتية
        updateVoiceSeats(voiceUsers);
        
        console.log(`مستخدمين في الصوت: ${voiceUsersCount}`);
    });
}

// تحديث عدد المستخدمين في الصوت
function updateVoiceUsersCount(count) {
    const voiceUsersBadge = document.getElementById('voiceUsersCount');
    if (voiceUsersBadge) {
        voiceUsersBadge.textContent = count;
        voiceUsersBadge.style.display = count > 0 ? 'inline-block' : 'none';
    }
}

// تحديث قائمة المستخدمين في الصوت
function updateVoiceUsersList(voiceUsers) {
    const voiceUsersList = document.getElementById('voiceUsersList');
    if (!voiceUsersList) return;
    
    voiceUsersList.innerHTML = '';
    
    if (Object.keys(voiceUsers).length === 0) {
        voiceUsersList.innerHTML = '<div class="no-users">لا يوجد متحدثون حالياً</div>';
        return;
    }
    
    Object.values(voiceUsers).forEach(user => {
        const userElement = document.createElement('div');
        userElement.className = 'voice-user-item';
        userElement.setAttribute('data-user-id', user.userId);
        userElement.innerHTML = `
            <div class="voice-user-info">
                <img src="${user.avatar || 'https://via.placeholder.com/40'}" 
                     class="voice-user-avatar"
                     onerror="this.src='https://via.placeholder.com/40'">
                <div class="voice-user-details">
                    <div class="voice-user-name">${user.username}</div>
                    <div class="voice-user-status">
                        <span class="status-indicator ${user.isTalking ? 'talking' : user.isMuted ? 'muted' : 'connected'}"></span>
                        <span class="status-text">
                            ${user.isTalking ? 'يتحدث' : user.isMuted ? 'مكتوم' : 'متصل'}
                        </span>
                    </div>
                </div>
            </div>
            ${user.userId !== currentUser?.uid ? `
            <div class="voice-user-controls">
                <button class="voice-control-btn mute" onclick="toggleUserMute('${user.userId}')">
                    <i class="fas fa-volume-mute"></i>
                </button>
            </div>
            ` : ''}
        `;
        voiceUsersList.appendChild(userElement);
    });
}

// تحديث المقاعد الصوتية
function updateVoiceSeats(voiceUsers) {
    const seats = document.querySelectorAll('.voice-seat');
    const usersArray = Object.values(voiceUsers);
    
    seats.forEach((seat, index) => {
        const user = usersArray[index];
        
        if (user) {
            // مقعد مشغول
            seat.classList.add('occupied');
            seat.innerHTML = `
                <img src="${user.avatar || 'https://via.placeholder.com/40'}" 
                     class="voice-seat-avatar" 
                     onerror="this.src='https://via.placeholder.com/40'">
                <div class="voice-seat-username">${user.username}</div>
                <div class="voice-seat-status"></div>
                <div class="voice-level-indicator">
                    <div class="voice-level-bar" id="voiceLevel${index + 1}"></div>
                </div>
                <div class="voice-seat-controls">
                    <button class="voice-control-btn mute" onclick="toggleVoiceSeatMute('seat${index + 1}')">
                        <i class="fas fa-volume-mute"></i>
                    </button>
                    <button class="voice-control-btn kick" onclick="kickFromVoiceSeat('seat${index + 1}')">
                        <i class="fas fa-user-slash"></i>
                    </button>
                </div>
            `;
            
            // تحديث حالة الكتم والتحدث
            if (user.isMuted) {
                seat.classList.add('muted');
            }
            if (user.isTalking) {
                seat.classList.add('talking');
            }
        } else {
            // مقعد فارغ
            seat.classList.remove('occupied', 'muted', 'talking');
            seat.innerHTML = `
                <div class="voice-seat-empty">
                    <i class="fas fa-microphone-slash"></i>
                    <span>مقعد ${index + 1}</span>
                </div>
                <div class="voice-seat-status"></div>
                <div class="voice-level-indicator">
                    <div class="voice-level-bar" id="voiceLevel${index + 1}"></div>
                </div>
                <div class="voice-seat-controls">
                    <button class="voice-control-btn mute" onclick="toggleVoiceSeatMute('seat${index + 1}')">
                        <i class="fas fa-volume-mute"></i>
                    </button>
                    <button class="voice-control-btn kick" onclick="kickFromVoiceSeat('seat${index + 1}')">
                        <i class="fas fa-user-slash"></i>
                    </button>
                </div>
            `;
        }
    });
}

// كتم/إلغاء كتم مقعد
function toggleVoiceSeatMute(seatId) {
    // هذا يحتاج لتكامل مع نظام WebRTC الحقيقي
    showNotification('خاصية كتم الصوت قيد التطوير', 'info');
}

// طرد من المقعد
function kickFromVoiceSeat(seatId) {
    if (isAdmin || isModerator) {
        // هذا يحتاج لتكامل مع نظام WebRTC الحقيقي
        showNotification('خاصية الطرد قيد التطوير', 'info');
    } else {
        showNotification('ليس لديك صلاحية الطرد', 'error');
    }
}

// كتم/إلغاء كتم مستخدم
function toggleUserMute(userId) {
    // هذا يحتاج لتكامل مع نظام WebRTC الحقيقي
    showNotification('خاصية كتم المستخدمين قيد التطوير', 'info');
}

// لوحة المشاركين في الصوت
function toggleVoiceUsersPanel() {
    const panel = document.getElementById('voiceUsersPanel');
    if (!panel) {
        createVoiceUsersPanel();
        return;
    }
    
    panel.classList.toggle('active');
}

// إنشاء لوحة المشاركين في الصوت
function createVoiceUsersPanel() {
    const panel = document.createElement('div');
    panel.id = 'voiceUsersPanel';
    panel.className = 'voice-users-panel';
    panel.innerHTML = `
        <div class="voice-panel-header">
            <h3>المتحدثون في الغرفة</h3>
            <button class="close-panel" onclick="toggleVoiceUsersPanel()">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <div class="voice-panel-body">
            <div id="voiceUsersList" class="voice-users-list">
                <div class="no-users">لا يوجد متحدثون حالياً</div>
            </div>
        </div>
        <div class="voice-panel-footer">
            <button class="voice-panel-btn join-btn" onclick="handleVoiceJoin()">
                <i class="fas fa-microphone"></i>
                ${isInVoiceChat ? 'مغادرة' : 'انضم للمحادثة'}
            </button>
        </div>
    `;
    
    document.body.appendChild(panel);
    panel.classList.add('active');
}

// تحديث واجهة الصوت
function updateVoiceUI() {
    const joinBtn = document.getElementById('joinVoiceBtn');
    if (joinBtn) {
        if (isInVoiceChat) {
            joinBtn.classList.add('joined');
            joinBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> مغادرة الصوت';
        } else {
            joinBtn.classList.remove('joined');
            joinBtn.innerHTML = '<i class="fas fa-microphone"></i> انضم للصوت';
        }
    }
}

// تنظيف النظام الصوتي
function cleanupVoiceSystem() {
    if (isInVoiceChat) {
        leaveVoiceChat();
    }
    
    // إزالة المستمعين
    if (roomId) {
        firebase.database().ref(`voiceUsers/${roomId}`).off();
    }
}

// === الدوال الأساسية الموجودة ===

// الاستماع لتحديثات نقاط المستخدم
function listenForUserPoints() {
  firebase.database().ref(`users/${currentUser.uid}/points`).on("value", snapshot => {
    const points = snapshot.val() || 0;
    currentUserPoints = points;
    localStorage.setItem('points', points);
    userPointsBadge.textContent = points;
  });
}

// تحميل بيانات الغرفة
async function loadRoomData() {
  try {
    const snapshot = await firebase.database().ref(`rooms/${roomId}`).once('value');
    roomData = snapshot.val();
    
    if (!roomData) {
      // إذا لم تكن الغرفة موجودة، قم بإنشائها
      roomData = {
        name: "غرفة جديدة",
        isPrivate: false,
        owner: currentUser.uid,
        createdAt: firebase.database.ServerValue.TIMESTAMP,
        voiceEnabled: true // تفعيل الصوت افتراضياً
      };
      
      await firebase.database().ref(`rooms/${roomId}`).set(roomData);
      
      // جعل المستخدم مديراً ومشرفاً وVIP
      const updates = {};
      updates[`rooms/${roomId}/admins/${currentUser.uid}`] = {
        role: "admin",
        assignedBy: currentUser.uid,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
      
      updates[`rooms/${roomId}/moderators/${currentUser.uid}`] = {
        role: "moderator",
        assignedBy: currentUser.uid,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
      
      updates[`rooms/${roomId}/vips/${currentUser.uid}`] = {
        assignedBy: currentUser.uid,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
      
      await firebase.database().ref().update(updates);
    }
    
    roomTitle.textContent = roomData.name || "غرفة الدردشة";
    roomStatus.textContent = roomData.isPrivate ? "خاصة" : "عامة";
    roomStatus.style.backgroundColor = roomData.isPrivate ? "var(--owner-color)" : "var(--primary-color)";
    isRoomOwner = roomData.owner === currentUser?.uid;
    
    // تحميل أدوار المستخدمين
    const adminsSnapshot = await firebase.database().ref(`rooms/${roomId}/admins`).once('value');
    roomAdmins = adminsSnapshot.val() || {};
    isAdmin = roomAdmins.hasOwnProperty(currentUser?.uid);
    
    const moderatorsSnapshot = await firebase.database().ref(`rooms/${roomId}/moderators`).once('value');
    roomModerators = moderatorsSnapshot.val() || {};
    isModerator = roomModerators.hasOwnProperty(currentUser?.uid);
    
    const vipsSnapshot = await firebase.database().ref(`rooms/${roomId}/vips`).once('value');
    roomVIPs = vipsSnapshot.val() || {};
    isVIP = roomVIPs.hasOwnProperty(currentUser?.uid);
    
    updateUIForAdminStatus();
    
  } catch (error) {
    console.error("خطأ في تحميل بيانات الغرفة:", error);
    showNotification("خطأ في تحميل بيانات الغرفة", "error");
  }
}

// تحديث عرض الصلاحيات
function updatePermissionsDisplay() {
  chatPermission.style.display = userPermissions.canChat ? 'inline-block' : 'none';
  invitePermission.style.display = userPermissions.canInvite ? 'inline-block' : 'none';
}

// تحديث حالة المستخدم في الغرفة
function updateUserPresence() {
  try {
    userPresenceRef = firebase.database().ref(`roomUsers/${roomId}/${currentUser.uid}`);
    
    // تحديث حالة المستخدم في الغرفة
    userPresenceRef.set({
      username: currentUsername,
      avatar: currentUserAvatar,
      status: currentUserStatus,
      points: currentUserPoints,
      isAdmin: isAdmin,
      isModerator: isModerator,
      isVIP: isVIP,
      isOwner: isRoomOwner,
      lastActive: firebase.database.ServerValue.TIMESTAMP
    });
    
    // تحديث النشاط عند الخروج
    window.addEventListener('beforeunload', () => {
      if (userPresenceRef) {
        userPresenceRef.remove();
      }
      cleanupVoiceSystem();
    });
    
    // تحديث حالة الكتابة
    typingRef = firebase.database().ref(`typing/${roomId}/${currentUser.uid}`);
  } catch (error) {
    console.error("خطأ في تحديث حالة المستخدم:", error);
  }
}

// تحديث واجهة المستخدم بناءً على صلاحيات المدير
function updateUIForAdminStatus() {
  try {
    adminPanelBtn.style.display = (isAdmin || isModerator) ? "block" : "none";
    transferOwnerBtn.style.display = isRoomOwner ? "block" : "none";
    importantMessageBtn.style.display = (isAdmin || isModerator) ? "block" : "none";
    
    // تحديث خيارات الإدارة في نافذة خيارات المستخدم
    kickOption.style.display = (isAdmin || isModerator) ? 'flex' : 'none';
    adminOption.style.display = isRoomOwner ? 'flex' : 'none';
    moderatorOption.style.display = isAdmin ? 'flex' : 'none';
    vipOption.style.display = isAdmin ? 'flex' : 'none';
    transferOwnerOption.style.display = isRoomOwner ? 'flex' : 'none';
    
  } catch (error) {
    console.error("خطأ في تحديث واجهة المدير:", error);
  }
}

// === دوال تحتاج للاستكمال ===
// (يجب إضافة الدوال المتبقية مثل listenForMessages, updateOnlineUsersList, etc.)

console.log('Application loaded with Voice System Integration');