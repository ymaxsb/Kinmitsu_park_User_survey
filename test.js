// Firebase SDKを読み込む
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// === あなたのFirebase設定に書き換える ===
const firebaseConfig = {
  //秘匿
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const form = document.getElementById("commentForm");
const container = document.getElementById("leaves-container");

// コメント送信
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const gender = document.getElementById("gender").value;
  const age = document.getElementById("age").value;
  const comment = document.getElementById("comment").value.trim();

  if (!gender || !age || !comment) {
    alert("すべての項目を入力してください。");
    return;
  }

  try {
    await addDoc(collection(db, "comments"), {
      //name,
      gender,
      age,
      comment,
      createdAt: serverTimestamp()
    });

    alert("コメントを送信しました！");
    form.reset();
  } catch (error) {
    console.error("送信エラー:", error);
    alert("送信に失敗しました。");
  }
});

// コメントリアルタイム表示
onSnapshot(collection(db, "comments"), (snapshot) => {
  container.innerHTML = "";
  const positions = [];

  // 最新20件だけ取得
  const docs = snapshot.docs
    .map(doc => ({ id: doc.id, data: doc.data() }))
    .sort((a,b) => {
      const t1 = a.data.createdAt ? a.data.createdAt.seconds : 0;
      const t2 = b.data.createdAt ? b.data.createdAt.seconds : 0;
      return t2 - t1; // 新しい順
    })
    .slice(0, 20);

  docs.forEach(doc => {
    const data = doc.data;
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    leaf.textContent = data.comment;

    const leafWidth = 240;
    const leafHeight = 200;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    let x, y;
    let attempts = 0;
    let safe = false;

    do {
      x = Math.random() * (containerWidth - leafWidth);
      y = Math.random() * (containerHeight - leafHeight);
      safe = true;

      for (let pos of positions) {
        // 四角形の干渉判定（ほんの少し重なってもOK）
        const overlapX = Math.max(0, Math.min(x + leafWidth, pos.x + leafWidth) - Math.max(x, pos.x));
        const overlapY = Math.max(0, Math.min(y + leafHeight, pos.y + leafHeight) - Math.max(y, pos.y));
        if (overlapX > leafWidth * 0.3 && overlapY > leafHeight * 0.3) {
          // 干渉が大きすぎる場合のみ再生成
          safe = false;
          break;
        }
      }

      attempts++;
      if (attempts > 999) { // 最大999回で強制決定
        safe = true;
      }

    } while (!safe);

    /*
    if (safe) { // 安全な位置が見つかった場合のみ追加
      leaf.style.left = x + "px";
      leaf.style.top = y + "px";
      positions.push({x, y});
      container.appendChild(leaf);
    }
    // safe=false の場合は葉っぱを追加しない（重なりすぎ）
    */
    
    leaf.style.left = x + "px";
    leaf.style.top = y + "px";
    positions.push({x, y});
    container.appendChild(leaf);
    
  });
});



