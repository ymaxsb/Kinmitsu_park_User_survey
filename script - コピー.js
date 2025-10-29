// Firebase SDKを読み込む
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getFirestore, collection, addDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// === あなたのFirebase設定に書き換える ===
const firebaseConfig = {
  apiKey: "AIzaSyBIEUl2-oripVGO87yuF-SAzN_2P6RTIGc",
  authDomain: "kinmitsuparkusersurvey.firebaseapp.com",
  projectId: "kinmitsuparkusersurvey",
  storageBucket: "kinmitsuparkusersurvey.firebasestorage.app",
  messagingSenderId: "121503800985",
  appId: "1:121503800985:web:85d428460c9614a6fca208",
  measurementId: "G-FY6ETK8XTM"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const form = document.getElementById("commentForm");
const container = document.getElementById("leaves-container");

// コメント送信
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  //const name = document.getElementById("name").value.trim();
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
  const positions = []; // 配置済み葉っぱの座標を保存

  // すべてのドキュメントを配列に変換し、作成日時でソート
  const docs = snapshot.docs
    .map(doc => ({ id: doc.id, data: doc.data() }))
    .sort((a, b) => {
      const t1 = a.data.createdAt ? a.data.createdAt.seconds : 0;
      const t2 = b.data.createdAt ? b.data.createdAt.seconds : 0;
      return t2 - t1; // 新しい順
    })
    .slice(0, 20); // 最新20件だけ

  docs.forEach((doc) => {
    const data = doc.data;
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    leaf.textContent = `${data.comment}`;

    const leafWidth = 240;  // CSSのwidthに合わせる
    const leafHeight = 200; // CSSのheightに合わせる
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;

    let x, y, safe;
    let attempts = 0;

    do {
      x = Math.random() * (containerWidth - leafWidth);
      y = Math.random() * (containerHeight - leafHeight);
      safe = true;

      for (let pos of positions) {
        if (
          x < pos.x + leafWidth &&
          x + leafWidth > pos.x &&
          y < pos.y + leafHeight &&
          y + leafHeight > pos.y
        ) {
          safe = false;
          break;
        }
      }

      attempts++;
      if (attempts > 100) {
        safe = true;
      }
    } while (!safe);

    leaf.style.left = x + "px";
    leaf.style.top = y + "px";

    positions.push({x, y});
    container.appendChild(leaf);
  });
});


