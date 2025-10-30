// وظائف إدارة الدردشة والرسائل

// إرسال رسالة عادية
function sendMessage() {
  if (!userPermissions.canChat) {
    showNotification("ليس لديك الصلاحية لإرسال الرسائل في هذه الغرفة", "error");
    return;
  }

  const msg = messageInput.value.trim();
  if (msg === "") return;

  const processedContent = convertYouTubeLinks(msg);

  const messageData = {
    senderId: currentUser.uid,
    senderName: currentUsername,
    senderAvatar: currentUserAvatar,
    content: processedContent,
    isAdmin: isAdmin,
    isModerator: isModerator,
    isVIP: isVIP,
    timestamp: firebase.database.ServerValue.TIMESTAMP
  };

  if (isRoomOwner) {
    messageData.isOwner = true;
  }

  firebase.database().ref(`messages/${roomId}`).push().set(messageData);
  messageInput.value = "";
  
  // إيقاف مؤشر الكتابة
  if (typingRef) {
    typingRef.remove();
  }
  isTyping = false;
  
  if (!isScrolledUp) {
    setTimeout(scrollToBottom, 100);
  }
}

// إرسال رسالة مميزة
function sendImportantMessage() {
  if (!(isAdmin || isModerator)) {
    showNotification("فقط المديرون والمساعدون يمكنهم إرسال رسائل مميزة", "error");
    return;
  }

  const msg = messageInput.value.trim();
  if (msg === "") return;

  const processedContent = convertYouTubeLinks(msg);

  const messageData = {
    senderId: currentUser.uid,
    senderName: currentUsername,
    senderAvatar: currentUserAvatar,
    content: processedContent,
    isAdmin: isAdmin,
    isModerator: isModerator,
    isImportant: true,
    timestamp: firebase.database.ServerValue.TIMESTAMP
  };

  if (isRoomOwner) {
    messageData.isOwner = true;
  }

  firebase.database().ref(`messages/${roomId}`).push().set(messageData);
  messageInput.value = "";
  
  // إيقاف مؤشر الكتابة
  if (typingRef) {
    typingRef.remove();
  }
  isTyping = false;
  
  if (!isScrolledUp) {
    setTimeout(scrollToBottom, 100);
  }
}

// تحويل روابط يوتيوب إلى مشغلات مضمنة
function convertYouTubeLinks(text) {
  const youtubeRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  return text.replace(youtubeRegex, (match, videoId) => {
    return `<div class="youtube-embed"><div class="video-controls"><button class="video-control-btn" onclick="minimizeVideo(this)"><i class="fas fa-window-minimize"></i></button><button class="video-control-btn" onclick="closeVideo(this)"><i class="fas fa-times"></i></button></div><iframe src="https://www.youtube.com/embed/${videoId}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  });
}

// تصغير فيديو يوتيوب
function minimizeVideo(btn) {
  const embed = btn.closest('.youtube-embed');
  const iframe = embed.querySelector('iframe');
  iframe.style.height = '150px';
  iframe.style.width = '200px';
}

// إغلاق فيديو يوتيوب
function closeVideo(btn) {
  const embed = btn.closest('.youtube-embed');
  embed.style.display = 'none';
}

// التعامل مع ضغط المفاتيح
function handleKeyPress(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

// التعامل مع الكتابة
function handleTyping() {
  if (!isTyping) {
    isTyping = true;
    if (typingRef) {
      typingRef.set({
        username: currentUsername,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      });
    }
  }
  
  // إعادة تعيين المؤقت
  if (typingTimeout) {
    clearTimeout(typingTimeout);
  }
  
  typingTimeout = setTimeout(() => {
    isTyping = false;
    if (typingRef) {
      typingRef.remove();
    }
  }, 3000);
}

// الاستماع للرسائل الجديدة
function listenForMessages() {
  try {
    messagesContainer.innerHTML = "";
    loadingMessages.style.display = "block";
    
    messagesRef = firebase.database().ref(`messages/${roomId}`).orderByChild("timestamp").limitToLast(messagesLimit);
    
    messagesRef.on("value", snapshot => {
      messagesContainer.innerHTML = "";
      const messages = [];
      
      snapshot.forEach(childSnapshot => {
        const msg = childSnapshot.val();
        msg.id = childSnapshot.key;
        messages.push(msg);
      });
      
      if (messages.length > 0) {
        oldestMessageTimestamp = messages[0].timestamp;
      }
      
      displayMessages(messages);
      loadingMessages.style.display = "none";
      
      if (!isScrolledUp) {
        setTimeout(scrollToBottom, 100);
      }
    });
  } catch (error) {
    console.error("خطأ في تحميل الرسائل:", error);
    showNotification("خطأ في تحميل الرسائل", "error");
    loadingMessages.style.display = "none";
  }
}

// تحميل المزيد من الرسائل
function loadMoreMessages() {
  if (messagesContainer.scrollTop === 0 && oldestMessageTimestamp) {
    loadingMessages.style.display = "block";
    
    firebase.database().ref(`messages/${roomId}`)
      .orderByChild("timestamp")
      .endBefore(oldestMessageTimestamp)
      .limitToLast(messagesLimit)
      .once("value", snapshot => {
        const newMessages = [];
        let newOldestTimestamp = oldestMessageTimestamp;
        
        snapshot.forEach(childSnapshot => {
          const msg = childSnapshot.val();
          msg.id = childSnapshot.key;
          newMessages.push(msg);
        });
        
        if (newMessages.length > 0) {
          newOldestTimestamp = newMessages[0].timestamp;
          
          // حفظ موضع التمرير الحالي
          const oldScrollHeight = messagesContainer.scrollHeight;
          
          // عرض الرسائل الجديدة في الأعلى
          displayMessages(newMessages, true);
          
          // ضبط موضع التمرير بعد إضافة الرسائل الجديدة
          const newScrollHeight = messagesContainer.scrollHeight;
          messagesContainer.scrollTop = newScrollHeight - oldScrollHeight;
          
          oldestMessageTimestamp = newOldestTimestamp;
        }
        
        loadingMessages.style.display = "none";
      });
  }
}

// عرض الرسائل
function displayMessages(messages, prepend = false) {
  const fragment = document.createDocumentFragment();
  
  messages.forEach(msg => {
    const msgDiv = document.createElement("div");
    msgDiv.className = "message";
    msgDiv.id = `message-${msg.id}`;
    
    if (msg.isSystem) {
      msgDiv.classList.add("system-message");
      msgDiv.innerHTML = msg.content;
    } else {
      // تحديد فئة الرسالة حسب نوع المرسل
      if (msg.isAdmin) msgDiv.classList.add("admin-message");
      if (msg.isModerator) msgDiv.classList.add("moderator-message");
      if (msg.isVIP) msgDiv.classList.add("vip-message");
      if (msg.isImportant) msgDiv.classList.add("important-message");
      if (msg.isOwner) msgDiv.classList.add("owner-message");
      if (msg.isPrivate) msgDiv.classList.add("private-message");
      if (msg.content.match(/youtube\.com|youtu\.be/)) {
        msgDiv.classList.add("youtube-message");
      }
      
      // تنسيق الوقت
      const messageTime = msg.timestamp ? formatTime(msg.timestamp) : 'الآن';
      
      // تحديد رتبة المرسل
      let rankClass = '';
      let rankText = '';
      
      if (msg.isOwner) {
        rankClass = 'owner-name';
        rankText = 'مالك';
      } else if (msg.isAdmin) {
        rankClass = 'admin-name';
        rankText = 'مدير';
      } else if (msg.isModerator) {
        rankClass = 'moderator-name';
        rankText = 'مساعد';
      } else if (msg.isVIP) {
        rankClass = 'vip-name';
        rankText = 'VIP';
      } else {
        rankClass = '';
        rankText = 'عضو';
      }
      
      // بناء محتوى الرسالة
      let messageContent = `
        <div class="message-header">
          <img src="${msg.senderAvatar || 'https://via.placeholder.com/42'}" 
               class="sender-avatar"
               onerror="this.src='https://via.placeholder.com/42'"
               onclick="showUserOptions('${msg.senderId}', '${msg.senderName}')">
          <div class="sender-info">
            <div>
              <span class="sender-name ${rankClass}"
                    onclick="showUserOptions('${msg.senderId}', '${msg.senderName}')">
                ${msg.senderName}
              </span>
              <span class="message-time">${messageTime}</span>
            </div>
          </div>
        </div>
        <div class="message-content">${msg.content}</div>
      `;
      
      // إضافة علامة التعديل إذا كانت الرسالة معدلة
      if (msg.edited) {
        messageContent += `<div class="message-edited">تم التعديل</div>`;
      }
      
      msgDiv.innerHTML = messageContent;
      
      // إضافة خيارات الرسالة إذا كان المستخدم لديه الصلاحية
      if ((msg.senderId === currentUser.uid || isAdmin || isModerator) && !msg.isSystem) {
        const messageActions = document.createElement("div");
        messageActions.className = "message-actions";
        
        if (msg.senderId === currentUser.uid) {
          messageActions.innerHTML += `
            <span class="message-action edit" onclick="editMessage('${msg.id}')">تعديل</span>
          `;
        }
        
        if (msg.senderId === currentUser.uid || isAdmin || isModerator) {
          messageActions.innerHTML += `
            <span class="message-action delete" onclick="deleteMessage('${msg.id}')">حذف</span>
          `;
        }
        
        messageActions.innerHTML += `
          <span class="message-action report" onclick="reportMessage('${msg.id}')">إبلاغ</span>
        `;
        
        msgDiv.appendChild(messageActions);
      }
    }
    
    fragment.appendChild(msgDiv);
  });
  
  if (prepend) {
    messagesContainer.insertBefore(fragment, messagesContainer.firstChild);
  } else {
    messagesContainer.appendChild(fragment);
  }
}

// تنسيق الوقت
function formatTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  if (diff < 60000) { // أقل من دقيقة
    return 'الآن';
  } else if (diff < 3600000) { // أقل من ساعة
    const minutes = Math.floor(diff / 60000);
    return `منذ ${minutes} دقيقة`;
  } else if (diff < 86400000) { // أقل من يوم
    const hours = Math.floor(diff / 3600000);
    return `منذ ${hours} ساعة`;
  } else {
    const days = Math.floor(diff / 86400000);
    return `منذ ${days} يوم`;
  }
}

// تحرير رسالة
function editMessage(messageId) {
  const messageRef = firebase.database().ref(`messages/${roomId}/${messageId}`);
  messageRef.once('value').then(snapshot => {
    const message = snapshot.val();
    if (message) {
      editingMessageId = messageId;
      editMessageText.value = message.content.replace(/<[^>]*>/g, ''); // إزالة HTML tags للتحرير
      editMessageModal.style.display = "block";
    }
  });
}

// حفظ الرسالة المحررة
function saveEditedMessage() {
  if (!editingMessageId) return;
  
  const newContent = editMessageText.value.trim();
  if (newContent === "") {
    showNotification("الرسالة لا يمكن أن تكون فارغة", "error");
    return;
  }
  
  // تحويل روابط يوتيوب إذا وجدت
  const processedContent = convertYouTubeLinks(newContent);
  
  const updates = {
    content: processedContent,
    edited: true,
    editTimestamp: firebase.database.ServerValue.TIMESTAMP
  };
  
  firebase.database().ref(`messages/${roomId}/${editingMessageId}`).update(updates)
    .then(() => {
      closeEditModal();
      showNotification("تم تعديل الرسالة بنجاح", "success");
    })
    .catch(error => {
      console.error("خطأ في تعديل الرسالة:", error);
      showNotification("خطأ في تعديل الرسالة", "error");
    });
}

// إغلاق نافذة التحرير
function closeEditModal() {
  editMessageModal.style.display = "none";
  editMessageText.value = "";
  editingMessageId = null;
}

// حذف رسالة
function deleteMessage(messageId) {
  if (confirm("هل أنت متأكد من حذف هذه الرسالة؟")) {
    const updates = {
      content: "تم حذف هذه الرسالة",
      deleted: true,
      deletedBy: currentUser.uid,
      deleteTimestamp: firebase.database.ServerValue.TIMESTAMP
    };
    
    firebase.database().ref(`messages/${roomId}/${messageId}`).update(updates)
      .then(() => {
        showNotification("تم حذف الرسالة بنجاح", "success");
      })
      .catch(error => {
        console.error("حدث خطأ أثناء حذف الرسالة:", error);
        showNotification("حدث خطأ أثناء حذف الرسالة", "error");
      });
  }
}

// الإبلاغ عن رسالة
function reportMessage(messageId) {
  firebase.database().ref(`messages/${roomId}/${messageId}`).once('value').then(snapshot => {
    const message = snapshot.val();
    if (message) {
      const reportReason = prompt("الرجاء إدخال سبب الإبلاغ عن هذه الرسالة:");
      if (reportReason) {
        firebase.database().ref(`reports/${roomId}`).push().set({
          messageId: messageId,
          messageContent: message.content,
          reporterId: currentUser.uid,
          reporterName: currentUsername,
          reportedUserId: message.senderId,
          reportedUserName: message.senderName,
          reason: reportReason,
          timestamp: firebase.database.ServerValue.TIMESTAMP
        });
        
        showNotification("تم الإبلاغ عن الرسالة بنجاح", "success");
      }
    }
  });
}

// الاستماع لمؤشرات الكتابة
function listenForTyping() {
  firebase.database().ref(`typing/${roomId}`).on("child_added", snapshot => {
    const typingData = snapshot.val();
    if (typingData && typingData.username !== currentUsername) {
      typingIndicator.textContent = `${typingData.username} يكتب...`;
      typingIndicator.style.display = "block";
    }
  });
  
  firebase.database().ref(`typing/${roomId}`).on("child_removed", snapshot => {
    typingIndicator.style.display = "none";
  });
}

// إرسال رسالة نظام
function sendSystemMessage(content) {
  firebase.database().ref(`messages/${roomId}`).push().set({
    senderId: currentUser.uid,
    senderName: "النظام",
    content: content,
    isAdmin: true,
    isSystem: true,
    timestamp: firebase.database.ServerValue.TIMESTAMP
  });
}