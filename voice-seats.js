// إدارة المقاعد الصوتية
class VoiceSeatsManager {
    constructor() {
        this.seats = [];
        this.currentUserSeat = null;
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.isTalking = false;
        this.voiceLevels = {};
        this.init();
    }

    init() {
        this.createSeats();
        this.setupEventListeners();
        this.setupAudioAnalysis();
        this.listenToUserChanges();
    }

    createSeats() {
        const container = document.getElementById('voiceSeatsContainer');
        if (!container) {
            console.error('لم يتم العثور على حاوية المقاعد الصوتية');
            return;
        }

        // تنظيف الحاوية أولاً
        container.innerHTML = '';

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
                    <button class="voice-control-btn mute" onclick="window.voiceManager.toggleMute('seat${i}')">
                        <i class="fas fa-volume-mute"></i>
                    </button>
                    <button class="voice-control-btn kick" onclick="window.voiceManager.kickUser('seat${i}')">
                        <i class="fas fa-user-slash"></i>
                    </button>
                </div>
            `;
            container.appendChild(seat);
            
            this.seats.push({
                id: `seat${i}`,
                element: seat,
                occupied: false,
                userId: null,
                username: null,
                avatar: null,
                muted: false,
                talking: false
            });
        }
    }

    setupEventListeners() {
        // حدث الانضمام للمقعد
        const joinBtn = document.getElementById('joinVoiceBtn');
        if (joinBtn) {
            joinBtn.addEventListener('click', () => {
                this.toggleJoinVoice();
            });
        } else {
            console.error('لم يتم العثور على زر الانضمام للصوت');
        }

        // تحديث حالة الصوت بانتظام
        setInterval(() => {
            this.updateVoiceLevels();
        }, 100);
    }

    setupAudioAnalysis() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = 256;
        } catch (error) {
            console.log('لا يمكن تهيئة تحليل الصوت:', error);
        }
    }

    async toggleJoinVoice() {
        const joinBtn = document.getElementById('joinVoiceBtn');
        if (!joinBtn) return;
        
        if (this.currentUserSeat) {
            // مغادرة المقعد
            await this.leaveSeat();
            joinBtn.classList.remove('joined');
            joinBtn.innerHTML = '<i class="fas fa-microphone"></i> انضم للصوت';
        } else {
            // الانضمام لمقعد
            const availableSeat = this.seats.find(seat => !seat.occupied);
            if (availableSeat) {
                await this.joinSeat(availableSeat.id);
                joinBtn.classList.add('joined');
                joinBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> مغادرة الصوت';
            } else {
                this.showNotification('لا توجد مقاعد صوتية متاحة', 'error');
            }
        }
    }

    async joinSeat(seatId) {
        try {
            const seat = this.seats.find(s => s.id === seatId);
            if (!seat) return;

            // طلب إذن الميكروفون
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                } 
            });

            if (this.audioContext && this.analyser) {
                this.microphone = this.audioContext.createMediaStreamSource(stream);
                this.microphone.connect(this.analyser);
            }

            // تحديث واجهة المقعد
            const currentUser = firebase.auth().currentUser;
            if (currentUser) {
                seat.occupied = true;
                seat.userId = currentUser.uid;
                seat.username = currentUser.displayName || 'مستخدم';
                seat.avatar = currentUser.photoURL;
                seat.muted = false;
                seat.talking = false;

                this.updateSeatUI(seat);
                this.currentUserSeat = seatId;

                // حفظ في قاعدة البيانات
                await this.saveSeatToDatabase(seat);

                this.showNotification('تم الانضمام للمقعد الصوتي', 'success');
            }

        } catch (error) {
            console.error('خطأ في الانضمام للمقعد:', error);
            this.showNotification('خطأ في الوصول للميكروفون', 'error');
        }
    }

    async leaveSeat() {
        if (!this.currentUserSeat) return;

        const seat = this.seats.find(s => s.id === this.currentUserSeat);
        if (seat) {
            // إيقاف الميكروفون
            if (this.microphone) {
                this.microphone.disconnect();
                this.microphone = null;
            }

            // تحديث واجهة المقعد
            seat.occupied = false;
            seat.userId = null;
            seat.username = null;
            seat.avatar = null;
            seat.muted = false;
            seat.talking = false;

            this.updateSeatUI(seat);
            this.currentUserSeat = null;

            // حذف من قاعدة البيانات
            await this.removeSeatFromDatabase(seat.id);

            this.showNotification('تم مغادرة المقعد الصوتي', 'info');
        }
    }

    updateSeatUI(seat) {
        const seatElement = seat.element;
        if (!seatElement) return;
        
        if (seat.occupied) {
            seatElement.innerHTML = `
                <img src="${seat.avatar || 'https://via.placeholder.com/40'}" 
                     class="voice-seat-avatar" 
                     onerror="this.src='https://via.placeholder.com/40'">
                <div class="voice-seat-username">${seat.username || 'مستخدم'}</div>
                <div class="voice-seat-status"></div>
                <div class="voice-level-indicator">
                    <div class="voice-level-bar" id="voiceLevel${seat.id.replace('seat', '')}"></div>
                </div>
                <div class="voice-seat-controls">
                    <button class="voice-control-btn mute" onclick="window.voiceManager.toggleMute('${seat.id}')">
                        <i class="fas fa-volume-mute"></i>
                    </button>
                    <button class="voice-control-btn kick" onclick="window.voiceManager.kickUser('${seat.id}')">
                        <i class="fas fa-user-slash"></i>
                    </button>
                </div>
            `;
        } else {
            seatElement.innerHTML = `
                <div class="voice-seat-empty">
                    <i class="fas fa-microphone-slash"></i>
                    <span>مقعد ${seat.id.replace('seat', '')}</span>
                </div>
                <div class="voice-seat-status"></div>
                <div class="voice-level-indicator">
                    <div class="voice-level-bar" id="voiceLevel${seat.id.replace('seat', '')}"></div>
                </div>
                <div class="voice-seat-controls">
                    <button class="voice-control-btn mute" onclick="window.voiceManager.toggleMute('${seat.id}')">
                        <i class="fas fa-volume-mute"></i>
                    </button>
                    <button class="voice-control-btn kick" onclick="window.voiceManager.kickUser('${seat.id}')">
                        <i class="fas fa-user-slash"></i>
                    </button>
                </div>
            `;
        }

        // تحديث حالة المقعد
        seatElement.classList.toggle('occupied', seat.occupied);
        seatElement.classList.toggle('muted', seat.muted);
        seatElement.classList.toggle('talking', seat.talking);
    }

    async toggleMute(seatId) {
        const seat = this.seats.find(s => s.id === seatId);
        if (seat && seat.occupied) {
            seat.muted = !seat.muted;
            this.updateSeatUI(seat);
            
            // تحديث في قاعدة البيانات
            await firebase.database().ref(`voiceSeats/${seatId}/muted`).set(seat.muted);
            
            this.showNotification(`تم ${seat.muted ? 'كتم' : 'إلغاء كتم'} الصوت`, 'info');
        }
    }

    async kickUser(seatId) {
        const seat = this.seats.find(s => s.id === seatId);
        if (seat && seat.occupied) {
            if (confirm(`هل تريد طرد ${seat.username} من المقعد الصوتي؟`)) {
                // إرسال طلب طرد للمستخدم
                await firebase.database().ref(`users/${seat.userId}/voiceKick`).set({
                    kickedBy: firebase.auth().currentUser.uid,
                    kickedAt: Date.now(),
                    seatId: seatId
                });
                this.showNotification(`تم طرد ${seat.username} من المقعد الصوتي`, 'warning');
            }
        }
    }

    updateVoiceLevels() {
        if (!this.analyser || !this.currentUserSeat) return;

        const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        this.analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        const voiceLevel = Math.min(average / 128, 1); // تطبيع المستوى

        // تحديث مؤشر الصوت للمستخدم الحالي
        const voiceBar = document.getElementById(`voiceLevel${this.currentUserSeat.replace('seat', '')}`);
        if (voiceBar) {
            voiceBar.style.width = `${voiceLevel * 100}%`;
        }

        // تحديث حالة التحدث
        const seat = this.seats.find(s => s.id === this.currentUserSeat);
        if (seat) {
            const wasTalking = seat.talking;
            seat.talking = voiceLevel > 0.1; // عتبة التحدث

            if (wasTalking !== seat.talking) {
                this.updateSeatUI(seat);
                this.updateTalkingStateInDatabase(seat);
            }
        }
    }

    async updateTalkingStateInDatabase(seat) {
        if (seat.userId) {
            await firebase.database().ref(`voiceSeats/${seat.id}/talking`).set(seat.talking);
        }
    }

    listenToUserChanges() {
        // الاستماع لتغيرات المقاعد الصوتية
        firebase.database().ref('voiceSeats').on('value', (snapshot) => {
            const seatsData = snapshot.val() || {};
            
            this.seats.forEach(seat => {
                const seatData = seatsData[seat.id];
                if (seatData) {
                    // تحديث بيانات المقعد من قاعدة البيانات
                    seat.occupied = !!seatData.userId;
                    seat.userId = seatData.userId;
                    seat.username = seatData.username;
                    seat.avatar = seatData.avatar;
                    seat.muted = seatData.muted || false;
                    seat.talking = seatData.talking || false;
                    
                    this.updateSeatUI(seat);
                } else {
                    // إعادة تعيين المقعد إذا لم توجد بيانات
                    if (seat.occupied) {
                        seat.occupied = false;
                        seat.userId = null;
                        seat.username = null;
                        seat.avatar = null;
                        seat.muted = false;
                        seat.talking = false;
                        this.updateSeatUI(seat);
                    }
                }
            });
        });

        // الاستماع لطلبات الطرد
        const currentUser = firebase.auth().currentUser;
        if (currentUser) {
            firebase.database().ref(`users/${currentUser.uid}/voiceKick`).on('value', (snapshot) => {
                if (snapshot.exists()) {
                    const kickData = snapshot.val();
                    if (kickData && kickData.seatId) {
                        this.leaveSeat();
                        this.showNotification('تم طردك من المقعد الصوتي', 'warning');
                        // حذف طلب الطرد
                        firebase.database().ref(`users/${currentUser.uid}/voiceKick`).remove();
                    }
                }
            });
        }

        // الاستماع لحالة اتصال المستخدم
        firebase.database().ref('.info/connected').on('value', (snapshot) => {
            if (snapshot.val() === false) {
                this.autoLeaveSeat();
            }
        });
    }

    async autoLeaveSeat() {
        if (this.currentUserSeat) {
            console.log('الخروج التلقائي من المقعد الصوتي...');
            
            // إيقاف الميكروفون
            if (this.microphone) {
                this.microphone.disconnect();
                this.microphone = null;
            }

            // تحديث قاعدة البيانات
            const seat = this.seats.find(s => s.id === this.currentUserSeat);
            if (seat) {
                await this.removeSeatFromDatabase(seat.id);
            }

            // إغلاق سياق الصوت
            if (this.audioContext) {
                await this.audioContext.close();
            }
        }
    }

    async saveSeatToDatabase(seat) {
        await firebase.database().ref(`voiceSeats/${seat.id}`).set({
            userId: seat.userId,
            username: seat.username,
            avatar: seat.avatar,
            muted: seat.muted,
            talking: seat.talking,
            joinedAt: Date.now()
        });
    }

    async removeSeatFromDatabase(seatId) {
        await firebase.database().ref(`voiceSeats/${seatId}`).remove();
    }

    showNotification(message, type = 'info') {
        // استخدام نظام الإشعارات الموجود
        if (window.showNotification) {
            window.showNotification(message, type);
        } else {
            // نظام إشعارات بديل
            const notification = document.createElement('div');
            notification.className = `voice-notification ${type}`;
            notification.innerHTML = `
                <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation-triangle' : type === 'warning' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            `;
            document.body.appendChild(notification);
            
            setTimeout(() => {
                notification.remove();
            }, 3000);
        }
    }

    // تنظيف الموارد
    cleanup() {
        if (this.currentUserSeat) {
            this.leaveSeat();
        }
        if (this.audioContext) {
            this.audioContext.close();
        }
    }
}

// تهيئة مدير المقاعد الصوتية
let voiceManager;

document.addEventListener('DOMContentLoaded', function() {
    voiceManager = new VoiceSeatsManager();
    window.voiceManager = voiceManager;
    console.log('Voice Seats Manager loaded successfully');
});

// تكامل النظام الصوتي الكامل
class VoiceIntegrationManager {
    constructor(voiceSeatsManager, voiceChatManager) {
        this.voiceSeatsManager = voiceSeatsManager;
        this.voiceChatManager = voiceChatManager;
        this.currentRoomId = null;
        this.isVoiceActive = false;
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupFirebaseListeners();
    }

    setupEventListeners() {
        // تحديث حالة التحدث
        setInterval(() => {
            this.updateTalkingStatus();
        }, 500);
    }

    setupFirebaseListeners() {
        // الاستماع لتغيرات حالة الصوت في الغرفة
        firebase.database().ref('currentRoom').on('value', (snapshot) => {
            const roomData = snapshot.val();
            if (roomData && roomData.id) {
                this.currentRoomId = roomData.id;
                if (this.voiceChatManager) {
                    this.voiceChatManager.listenForSignaling();
                }
            }
        });

        // الاستماع لتغيرات مستخدمي الصوت
        firebase.database().ref('voiceUsers').on('value', (snapshot) => {
            this.updateVoiceUsersUI(snapshot.val());
        });
    }

    async handleVoiceSeatJoin(roomId) {
        try {
            if (!roomId) {
                this.showNotification('يرجى الانضمام إلى غرفة أولاً', 'error');
                return;
            }

            if (!this.isVoiceActive) {
                // الانضمام للدردشة الصوتية
                if (this.voiceChatManager) {
                    await this.voiceChatManager.joinVoiceChat(roomId);
                }
                this.isVoiceActive = true;
                
                // تحديث المقعد
                const availableSeat = this.voiceSeatsManager.seats.find(seat => !seat.occupied);
                if (availableSeat) {
                    await this.voiceSeatsManager.joinSeat(availableSeat.id);
                    
                    // تحديث زر الانضمام
                    const joinBtn = document.getElementById('joinVoiceBtn');
                    if (joinBtn) {
                        joinBtn.classList.add('joined');
                        joinBtn.innerHTML = '<i class="fas fa-microphone-slash"></i> مغادرة الصوت';
                    }
                }
            } else {
                // مغادرة الدردشة الصوتية
                if (this.voiceChatManager) {
                    await this.voiceChatManager.leaveVoiceChat();
                }
                await this.voiceSeatsManager.leaveSeat();
                this.isVoiceActive = false;
                
                // تحديث زر الانضمام
                const joinBtn = document.getElementById('joinVoiceBtn');
                if (joinBtn) {
                    joinBtn.classList.remove('joined');
                    joinBtn.innerHTML = '<i class="fas fa-microphone"></i> انضم للصوت';
                }
            }

        } catch (error) {
            console.error('خطأ في إدارة الدردشة الصوتية:', error);
            this.showNotification('حدث خطأ في الاتصال الصوتي', 'error');
        }
    }

    updateTalkingStatus() {
        if (!this.isVoiceActive || !this.voiceChatManager || !this.voiceChatManager.localStream) return;

        // تحليل مستوى الصوت من الميكروفون
        const audioContext = this.voiceSeatsManager.audioContext;
        const analyser = this.voiceSeatsManager.analyser;

        if (audioContext && analyser) {
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            analyser.getByteFrequencyData(dataArray);

            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
                sum += dataArray[i];
            }
            const average = sum / dataArray.length;
            const isTalking = average > 20; // عتبة التحدث

            // تحديث حالة التحدث
            if (this.voiceChatManager) {
                this.voiceChatManager.updateTalkingStatus(isTalking);
            }

            // تحديث واجهة المقعد
            if (this.voiceChatManager && this.voiceChatManager.currentUser) {
                const currentSeat = this.voiceSeatsManager.seats.find(seat => 
                    seat.userId === this.voiceChatManager.currentUser.uid
                );
                if (currentSeat) {
                    currentSeat.talking = isTalking;
                    this.voiceSeatsManager.updateSeatUI(currentSeat);
                }
            }
        }
    }

    updateVoiceUsersUI(voiceUsersData) {
        if (!voiceUsersData || !this.currentRoomId) return;

        const roomVoiceUsers = voiceUsersData[this.currentRoomId];
        if (!roomVoiceUsers) return;

        // تحديث واجهة جميع المستخدمين
        Object.keys(roomVoiceUsers).forEach(userId => {
            const userData = roomVoiceUsers[userId];
            const seat = this.voiceSeatsManager.seats.find(s => s.userId === userId);
            
            if (seat) {
                seat.talking = userData.isTalking || false;
                seat.muted = userData.isMuted || false;
                this.voiceSeatsManager.updateSeatUI(seat);
            }
        });
    }

    showNotification(message, type = 'info') {
        if (window.showNotification) {
            window.showNotification(message, type);
        }
    }
}

// دالة عالمية للانضمام للصوت
window.joinVoiceChat = function(roomId) {
    if (window.voiceManager && window.voiceChatManager) {
        if (!window.voiceIntegration) {
            window.voiceIntegration = new VoiceIntegrationManager(window.voiceManager, window.voiceChatManager);
        }
        window.voiceIntegration.handleVoiceSeatJoin(roomId);
    } else {
        console.error('أنظمة الصوت غير مهيأة');
    }
};

// دالة عالمية لمغادرة الصوت
window.leaveVoiceChat = function() {
    if (window.voiceManager && window.voiceChatManager) {
        if (window.voiceIntegration) {
            window.voiceIntegration.isVoiceActive = false;
        }
        window.voiceChatManager.leaveVoiceChat();
        window.voiceManager.leaveSeat();
        
        // تحديث زر الانضمام
        const joinBtn = document.getElementById('joinVoiceBtn');
        if (joinBtn) {
            joinBtn.classList.remove('joined');
            joinBtn.innerHTML = '<i class="fas fa-microphone"></i> انضم للصوت';
        }
    }
};

console.log('Voice Seats System loaded successfully');