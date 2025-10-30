// وظائف واجهة المستخدم والمكونات

// تبديل عرض قائمة المستخدمين
function toggleUsersSidebar() {
  usersSidebar.classList.toggle('active');
}

// التمرير إلى الأسفل
function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
  scrollToBottomBtn.classList.remove('visible');
  isScrolledUp = false;
}

// التحقق من موضع التمرير
function checkScrollPosition() {
  const scrollThreshold = 100;
  isScrolledUp = messagesContainer.scrollTop + messagesContainer.clientHeight < messagesContainer.scrollHeight - scrollThreshold;
  
  if (isScrolledUp) {
    scrollToBottomBtn.classList.add('visible');
  } else {
    scrollToBottomBtn.classList.remove('visible');
  }
}

// عرض إعلام
function showNotification(message, type = "info") {
  notification.className = "notification";
  notification.classList.add(type);
  notification.classList.add("show");
  notificationMessage.textContent = message;
  
  // تحديد الأيقونة حسب النوع
  let icon = "fa-info-circle";
  switch(type) {
    case "success":
      icon = "fa-check-circle";
      break;
    case "error":
      icon = "fa-exclamation-circle";
      break;
    case "warning":
      icon = "fa-exclamation-triangle";
      break;
  }
  
  notification.innerHTML = `<i class="fas ${icon}"></i><span id="notificationMessage">${message}</span>`;
  
  // إخفاء الإعلام بعد 5 ثواني
  setTimeout(() => {
    notification.classList.remove("show");
  }, 5000);
}

// فتح نافذة المتجر
function openStoreModal() {
  storeItems.innerHTML = "";
  
  // تحميل العناصر حسب الفئة المحددة (إطارات كبداية)
  loadStoreItems("frames");
  
  // إضافة مستمعين لأزرار الفئات
  document.querySelectorAll(".store-category").forEach(btn => {
    btn.onclick = function() {
      document.querySelector(".store-category.active").classList.remove("active");
      this.classList.add("active");
      loadStoreItems(this.dataset.category);
    };
  });
  
  storeModal.style.display = "flex";
}

// تحميل عناصر المتجر
function loadStoreItems(category) {
  storeItems.innerHTML = "<p style='text-align:center;'>جاري تحميل العناصر...</p>";
  
  // عناصر المتجر مع أسعار تبدأ من 500 نقطة
  const items = {
    frames: [
      { id: "frame1", name: "إطار ذهبي", price: 500, image: "https://via.placeholder.com/150?text=إطار+ذهبي" },
      { id: "frame2", name: "إطار فضي", price: 600, image: "https://via.placeholder.com/150?text=إطار+فضي" },
      { id: "frame3", name: "إطار ماسي", price: 800, image: "https://via.placeholder.com/150?text=إطار+ماسي" },
      { id: "frame4", name: "إطار نيون", price: 700, image: "https://via.placeholder.com/150?text=إطار+نيون" }
    ],
    badges: [
      { id: "badge1", name: "شارة مميز", price: 500, image: "https://via.placeholder.com/150?text=شارة+مميز" },
      { id: "badge2", name: "شارة محارب", price: 600, image: "https://via.placeholder.com/150?text=شارة+محارب" }
    ],
    colors: [
      { id: "color1", name: "لون ذهبي", price: 500, image: "https://via.placeholder.com/150?text=لون+ذهبي" },
      { id: "color2", name: "لون فضي", price: 500, image: "https://via.placeholder.com/150?text=لون+فضي" }
    ],
    titles: [
      { id: "title1", name: "لقب محارب", price: 500, image: "https://via.placeholder.com/150?text=لقب+محارب" },
      { id: "title2", name: "لقب ملك", price: 1000, image: "https://via.placeholder.com/150?text=لقب+ملك" }
    ]
  };
  
  setTimeout(() => {
    storeItems.innerHTML = "";
    
    items[category].forEach(item => {
      const itemElement = document.createElement("div");
      itemElement.className = "store-item";
      itemElement.onclick = () => buyItem(item.id, category, item.name, item.price);
      
      itemElement.innerHTML = `
        <img src="${item.image}" class="store-item-img">
        <div class="store-item-name">${item.name}</div>
        <div class="store-item-price">${item.price} نقطة</div>
        <div class="store-item-owned" style="display:none;">تملكه</div>
      `;
      
      // التحقق مما إذا كان المستخدم يملك العنصر بالفعل
      if (userItemsRef && userItemsRef[category] && userItemsRef[category][item.id]) {
        itemElement.querySelector(".store-item-owned").style.display = "block";
        itemElement.onclick = null;
        itemElement.style.opacity = "0.7";
      }
      
      storeItems.appendChild(itemElement);
    });
  }, 500);
}

// شراء عنصر من المتجر
function buyItem(itemId, category, itemName, itemPrice) {
  if (currentUserPoints < itemPrice) {
    showNotification("نقاطك غير كافية لشراء هذا العنصر", "error");
    return;
  }

  if (confirm(`هل تريد شراء ${itemName} مقابل ${itemPrice} نقطة؟`)) {
    const newPoints = currentUserPoints - itemPrice;
    
    const updates = {};
    updates[`userItems/${currentUser.uid}/${category}/${itemId}`] = {
      name: itemName,
      price: itemPrice,
      purchasedAt: firebase.database.ServerValue.TIMESTAMP
    };
    
    updates[`users/${currentUser.uid}/points`] = newPoints;
    
    firebase.database().ref().update(updates)
      .then(() => {
        showNotification(`تم شراء ${itemName} بنجاح`, "success");
        loadStoreItems(category);
        loadUserItems();
      })
      .catch(error => {
        console.error("خطأ في شراء العنصر:", error);
        showNotification("خطأ في شراء العنصر", "error");
      });
  }
}

// تحميل العناصر المشتراة من المتجر
function loadUserItems() {
  firebase.database().ref(`userItems/${currentUser.uid}`).once("value").then(snapshot => {
    userItemsRef = snapshot.val() || {};
    
    // يمكنك هنا تطبيق العناصر المشتراة على حساب المستخدم
    // مثل تغيير إطار الصورة أو لون الاسم حسب ما تم شراؤه
  });
}

// إغلاق نافذة المتجر
function closeStoreModal() {
  storeModal.style.display = "none";
}

// تسجيل الخروج
function logout() {
  firebase.auth().signOut().then(() => {
    localStorage.removeItem('username');
    localStorage.removeItem('avatar');
    localStorage.removeItem('status');
    localStorage.removeItem('points');
    window.location.href = 'login.html';
  }).catch(error => {
    console.error("خطأ في تسجيل الخروج:", error);
    showNotification("خطأ في تسجيل الخروج", "error");
  });
}