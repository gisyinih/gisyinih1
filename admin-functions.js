// وظائف الإدارة والصلاحيات

// طرد مستخدم من الغرفة
function kickUser() {
  if (!(isAdmin || isModerator)) {
    showNotification("فقط المديرون والمساعدون يمكنهم طرد الأعضاء", "error");
    return;
  }
  
  if (selectedUserId === currentUser.uid) {
    showNotification("لا يمكنك طرد نفسك", "error");
    return;
  }
  
  if (selectedUserData.isOwner) {
    showNotification("لا يمكنك طرد مالك الغرفة", "error");
    return;
  }
  
  if (selectedUserData.isAdmin && !isRoomOwner) {
    showNotification("فقط مالك الغرفة يمكنه طرد مدير آخر", "error");
    return;
  }
  
  if (confirm(`هل أنت متأكد من طرد ${selectedUserData.username} من الغرفة؟`)) {
    // إزالة المستخدم من غرفة الدردشة
    firebase.database().ref(`roomUsers/${roomId}/${selectedUserId}`).remove();
    
    // تحديث صلاحيات المستخدم
    firebase.database().ref(`roomPermissions/${roomId}/${selectedUserId}`).update({
      canChat: false,
      message: "تم طردك من هذه الغرفة من قبل المدير"
    });
    
    // إرسال رسالة إعلامية
    sendSystemMessage(`تم طرد ${selectedUserData.username} من الغرفة`);
    
    showNotification(`تم طرد ${selectedUserData.username} بنجاح`, "success");
    closeUserOptions();
  }
}

// تغيير حالة المدير للمستخدم
function toggleAdminStatus() {
  if (!isRoomOwner) {
    showNotification("فقط مالك الغرفة يمكنه تعديل صلاحيات المدير", "error");
    return;
  }
  
  if (selectedUserId === currentUser.uid) {
    showNotification("لا يمكنك تعديل صلاحياتك الخاصة", "error");
    return;
  }
  
  if (selectedUserData.isOwner) {
    showNotification("لا يمكنك تعديل صلاحيات مالك الغرفة", "error");
    return;
  }
  
  const newAdminStatus = !selectedUserData.isAdmin;
  const action = newAdminStatus ? "ترقية" : "تنزيل";
  
  if (confirm(`هل أنت متأكد من ${action} ${selectedUserData.username} ${newAdminStatus ? 'إلى مدير' : 'إلى عضو عادي'}؟`)) {
    const updates = {};
    if (newAdminStatus) {
      updates[`rooms/${roomId}/admins/${selectedUserId}`] = {
        role: "admin",
        assignedBy: currentUser.uid,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
      updates[`roomUsers/${roomId}/${selectedUserId}/isAdmin`] = true;
    } else {
      updates[`rooms/${roomId}/admins/${selectedUserId}`] = null;
      updates[`roomUsers/${roomId}/${selectedUserId}/isAdmin`] = false;
    }
    
    firebase.database().ref().update(updates)
      .then(() => {
        sendSystemMessage(`تم ${newAdminStatus ? 'ترقية' : 'تنزيل'} ${selectedUserData.username} ${newAdminStatus ? 'إلى مدير' : 'إلى عضو عادي'}`);
        showNotification(`تم ${action} المستخدم بنجاح`, "success");
        closeUserOptions();
      })
      .catch(error => {
        console.error("حدث خطأ أثناء تحديث الصلاحيات:", error);
        showNotification("حدث خطأ أثناء تحديث الصلاحيات", "error");
      });
  }
}

// تغيير حالة المساعد للمستخدم
function toggleModeratorStatus() {
  if (!isAdmin) {
    showNotification("فقط المديرون يمكنهم تعديل صلاحيات المساعدين", "error");
    return;
  }
  
  if (selectedUserId === currentUser.uid) {
    showNotification("لا يمكنك تعديل صلاحياتك الخاصة", "error");
    return;
  }
  
  if (selectedUserData.isOwner || selectedUserData.isAdmin) {
    showNotification("لا يمكنك تعديل صلاحيات المالك أو المديرين", "error");
    return;
  }
  
  const newModeratorStatus = !selectedUserData.isModerator;
  const action = newModeratorStatus ? "ترقية" : "تنزيل";
  
  if (confirm(`هل أنت متأكد من ${action} ${selectedUserData.username} ${newModeratorStatus ? 'إلى مساعد' : 'إلى عضو عادي'}؟`)) {
    const updates = {};
    if (newModeratorStatus) {
      updates[`rooms/${roomId}/moderators/${selectedUserId}`] = {
        role: "moderator",
        assignedBy: currentUser.uid,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
      updates[`roomUsers/${roomId}/${selectedUserId}/isModerator`] = true;
    } else {
      updates[`rooms/${roomId}/moderators/${selectedUserId}`] = null;
      updates[`roomUsers/${roomId}/${selectedUserId}/isModerator`] = false;
    }
    
    firebase.database().ref().update(updates)
      .then(() => {
        sendSystemMessage(`تم ${newModeratorStatus ? 'ترقية' : 'تنزيل'} ${selectedUserData.username} ${newModeratorStatus ? 'إلى مساعد' : 'إلى عضو عادي'}`);
        showNotification(`تم ${action} المستخدم بنجاح`, "success");
        closeUserOptions();
      })
      .catch(error => {
        console.error("حدث خطأ أثناء تحديث الصلاحيات:", error);
        showNotification("حدث خطأ أثناء تحديث الصلاحيات", "error");
      });
  }
}

// تغيير حالة VIP للمستخدم
function toggleVIPStatus() {
  if (!isAdmin) {
    showNotification("فقط المديرون يمكنهم تعديل صلاحيات الأعضاء المميزين", "error");
    return;
  }
  
  if (selectedUserId === currentUser.uid) {
    showNotification("لا يمكنك تعديل صلاحياتك الخاصة", "error");
    return;
  }
  
  const newVIPStatus = !selectedUserData.isVIP;
  const action = newVIPStatus ? "ترقية" : "تنزيل";
  
  if (confirm(`هل أنت متأكد من ${action} ${selectedUserData.username} ${newVIPStatus ? 'إلى عضو مميز' : 'إلى عضو عادي'}؟`)) {
    const updates = {};
    if (newVIPStatus) {
      updates[`rooms/${roomId}/vips/${selectedUserId}`] = {
        assignedBy: currentUser.uid,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
      updates[`roomUsers/${roomId}/${selectedUserId}/isVIP`] = true;
    } else {
      updates[`rooms/${roomId}/vips/${selectedUserId}`] = null;
      updates[`roomUsers/${roomId}/${selectedUserId}/isVIP`] = false;
    }
    
    firebase.database().ref().update(updates)
      .then(() => {
        sendSystemMessage(`تم ${newVIPStatus ? 'ترقية' : 'تنزيل'} ${selectedUserData.username} ${newVIPStatus ? 'إلى عضو مميز' : 'إلى عضو عادي'}`);
        showNotification(`تم ${action} المستخدم بنجاح`, "success");
        closeUserOptions();
      })
      .catch(error => {
        console.error("حدث خطأ أثناء تحديث الصلاحيات:", error);
        showNotification("حدث خطأ أثناء تحديث الصلاحيات", "error");
      });
  }
}

// نقل ملكية الغرفة
function transferOwnership() {
  if (!isRoomOwner) {
    showNotification("فقط مالك الغرفة يمكنه نقل الملكية", "error");
    return;
  }
  
  showNotification("انقر على اسم المستخدم الذي تريد نقل الملكية إليه من قائمة الأعضاء", "info");
}

// نقل ملكية الغرفة لمستخدم محدد
function transferOwnershipToUser() {
  if (!isRoomOwner) {
    showNotification("فقط مالك الغرفة يمكنه نقل الملكية", "error");
    return;
  }
  
  if (selectedUserId === currentUser.uid) {
    showNotification("أنت بالفعل مالك الغرفة", "error");
    return;
  }
  
  if (confirm(`هل أنت متأكد من نقل ملكية الغرفة إلى ${selectedUserData.username}؟ لن تكون قادراً على استعادة الملكية إلا إذا قام بنقلها لك مرة أخرى.`)) {
    const updates = {};
    updates[`rooms/${roomId}/owner`] = selectedUserId;
    
    if (!roomAdmins[selectedUserId]) {
      updates[`rooms/${roomId}/admins/${selectedUserId}`] = {
        role: "admin",
        assignedBy: currentUser.uid,
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
    }
    
    firebase.database().ref().update(updates)
      .then(() => {
        sendSystemMessage(`تم نقل ملكية الغرفة إلى ${selectedUserData.username}`);
        showNotification("تم نقل الملكية بنجاح", "success");
        closeUserOptions();
      })
      .catch(error => {
        console.error("حدث خطأ أثناء نقل الملكية:", error);
        showNotification("حدث خطأ أثناء نقل الملكية", "error");
      });
  }
}

// تنظيف جميع رسائل الغرفة
function clearRoomMessages() {
  if (!(isAdmin || isModerator)) {
    showNotification("فقط المديرون والمساعدون يمكنهم تنظيف الغرفة", "error");
    return;
  }
  
  if (confirm("هل أنت متأكد من حذف جميع رسائل الغرفة؟ لا يمكن التراجع عن هذا الإجراء.")) {
    firebase.database().ref(`messages/${roomId}`).remove()
      .then(() => {
        sendSystemMessage("تم تنظيف جميع رسائل الغرفة");
        showNotification("تم تنظيف الغرفة بنجاح", "success");
      })
      .catch(error => {
        console.error("حدث خطأ أثناء تنظيف الغرفة:", error);
        showNotification("حدث خطأ أثناء تنظيف الغرفة", "error");
      });
  }
}

// فتح إعدادات الغرفة
function openRoomSettings() {
  window.open('room-settings.html?roomId='+roomId, 'roomSettings', 'width=600,height=800');
}

// عرض لوحة التحكم الإدارية
function showAdminPanel() {
  adminPanel.style.display = adminPanel.style.display === "block" ? "none" : "block";
}

// عرض نافذة رسالة التحكم
function sendControlMessage() {
  controlMessageModal.style.display = "flex";
  adminPanel.style.display = "none";
}

// إغلاق نافذة رسالة التحكم
function closeControlMessageModal() {
  controlMessageModal.style.display = "none";
  controlMessageText.value = "";
}

// تحديث قائمة المستخدمين لرسائل التحكم
function updateControlMessageUsers() {
  controlMessageSpecificUser.innerHTML = Object.entries(onlineUsers).map(([userId, user]) => 
    `<option value="${userId}">${user.username}</option>`
  ).join('');
}

// إرسال رسالة تحكم
function submitControlMessage() {
  const message = controlMessageText.value.trim();
  if (message === "") {
    showNotification("الرجاء إدخال رسالة التحكم", "error");
    return;
  }

  const target = controlMessageTarget.value;
  let targetUsers = [];
  
  switch(target) {
    case 'all':
      targetUsers = Object.keys(onlineUsers);
      break;
    case 'admins':
      targetUsers = Object.keys(roomAdmins);
      break;
    case 'moderators':
      targetUsers = Object.keys(roomModerators);
      break;
    case 'vips':
      targetUsers = Object.keys(roomVIPs);
      break;
    case 'regular':
      targetUsers = Object.keys(onlineUsers).filter(uid => 
        !roomAdmins[uid] && !roomModerators[uid] && !roomVIPs[uid]
      );
      break;
    case 'specific':
      const specificUser = controlMessageSpecificUser.value;
      if (!specificUser) {
        showNotification("الرجاء اختيار مستخدم", "error");
        return;
      }
      targetUsers = [specificUser];
      break;
  }

  if (targetUsers.length === 0) {
    showNotification("لا يوجد مستخدمون مستهدفون", "error");
    return;
  }

  const controlMessageData = {
    content: message,
    senderId: currentUser.uid,
    senderName: currentUsername,
    target: target,
    targetUsers: targetUsers,
    timestamp: firebase.database.ServerValue.TIMESTAMP
  };

  firebase.database().ref(`controlMessages/${roomId}`).push().set(controlMessageData)
    .then(() => {
      showNotification("تم إرسال رسالة التحكم بنجاح", "success");
      closeControlMessageModal();
    })
    .catch(error => {
      console.error("حدث خطأ أثناء إرسال رسالة التحكم:", error);
      showNotification("حدث خطأ أثناء إرسال رسالة التحكم", "error");
    });
}

// تغيير نوع الهدف لرسالة التحكم
controlMessageTarget.addEventListener('change', function() {
  controlMessageSpecificUser.style.display = this.value === 'specific' ? 'block' : 'none';
});