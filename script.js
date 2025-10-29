// =======================
// Firebase SDK の読み込み
// =======================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";

// === Firebase設定 ===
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

// =======================
// DOM
// =======================
const form = document.getElementById("commentForm");
const container = document.getElementById("leaves-container");
let latestDocs = [];
const MAX_DISPLAY_CHARS = 59; //葉っぱに表示できる文字数
const MAX_COMMENT_LENGTH = 200; //DBに送信できるコメントの文字数。別に入力フォーム、FirebaseのDBルールでも文字数制限している

// --- グローバルまたはファイル先頭で一度だけ宣言しておく ---
// 5つの画像パス（実際のファイル名に合わせて書き換えてください）
const leafImagePaths = [
  "images/clover_green.png",
  "images/clover_red.png",
  "images/clover_blue.png",
  "images/clover_orange.png",
  "images/clover_pink.png"
];

// =======================
// コメント送信
// =======================
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const gender = document.getElementById("gender").value;
  const age = document.getElementById("age").value;
  const comment = document.getElementById("comment").value.trim();

  if (comment.length > MAX_COMMENT_LENGTH) {
    alert(`コメントは${MAX_COMMENT_LENGTH}文字以内にしてください`);
    return;
  }


  if (!gender || !age || !comment) {
    alert("すべての項目を入力してください。");
    return;
  }

  try {
    await addDoc(collection(db, "comments"), {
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

// =======================
// Firestore リアルタイム取得
// =======================
onSnapshot(collection(db, "comments"), (snapshot) => {
  latestDocs = snapshot.docs
    .map(doc => ({ id: doc.id, data: doc.data() }))
    .sort((a,b) => {
      const t1 = a.data.createdAt ? a.data.createdAt.seconds : 0;
      const t2 = b.data.createdAt ? b.data.createdAt.seconds : 0;
      return t2 - t1;
    })
    .slice(0, 20);

  renderLeaves(latestDocs);
});

// ========================
// 葉っぱ配置の前段階 追加
// ========================

// プリロード関数（Promiseを返す）
function preloadImages(paths) {
  return Promise.all(paths.map(p => new Promise((resolve) => {
    const img = new Image();
    img.src = p;
    img.onload = () => resolve();
    img.onerror = () => {
      console.warn("画像の読み込みに失敗:", p);
      resolve(); // エラーでも続行
    };
  })));
}

// プールを作ってシャッフルする（Fisher-Yates）
function makeShuffledPool(images, totalCount) {
  const pool = [];
  const repeat = Math.ceil(totalCount / images.length);
  for (let i = 0; i < repeat; i++) {
    for (let p of images) pool.push(p);
  }
  // trim to totalCount
  pool.length = totalCount;

  // shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

// ここでプリロードを一度行っておく（ページ読み込み時）
preloadImages(leafImagePaths).then(() => {
  console.log("葉っぱ画像プリロード完了");
});


// =======================
// 葉っぱ配置
// =======================
function renderLeaves(docs) {
  container.innerHTML = "";
  const positions = [];
  const leafWidth = 200;
  const leafHeight = 200;

  const containerWidth = container.clientWidth;
  const containerHeight = container.clientHeight;

  // 葉っぱ画像の配列
  const leafImages = leafImagePaths;

  docs.forEach((doc, index) => {
    const data = doc.data;
    const fullComment = data.comment || "";
    const shortComment = fullComment.length > MAX_DISPLAY_CHARS
      ? fullComment.substring(0, MAX_DISPLAY_CHARS) + "…"
      : fullComment;

    const leaf = document.createElement("div");
    leaf.className = "leaf";

    // 5枚の画像を順番にループ割り当て
    const imgIndex = index % leafImages.length;
    leaf.style.backgroundImage = `url(${leafImages[imgIndex]})`;

    const textWrapper = document.createElement("div");
    textWrapper.className = "leaf-text";
    textWrapper.textContent = shortComment;
    leaf.appendChild(textWrapper);

    // 座標決定（非干渉）
    let x, y, safe, attempts = 0;
    do {
      x = Math.random() * (containerWidth - leafWidth);
      y = Math.random() * (containerHeight - leafHeight);
      safe = true;

      for (let pos of positions) {
        const overlapX = Math.max(0, Math.min(x + leafWidth, pos.x + leafWidth) - Math.max(x, pos.x));
        const overlapY = Math.max(0, Math.min(y + leafHeight, pos.y + leafHeight) - Math.max(y, pos.y));
        if (overlapX > leafWidth * 0.3 && overlapY > leafHeight * 0.3) {
          safe = false;
          break;
        }
      }

      attempts++;
      if (attempts > 999) {
        console.warn("配置できない葉っぱをスキップ");
        return;
      }
    } while (!safe);

    leaf.style.left = `${x}px`;
    leaf.style.top = `${y}px`;
    leaf.style.zIndex = 100 + index;

    positions.push({ x, y });
    container.appendChild(leaf);

    // =======================
    // クリックで全文ポップアップ
    // =======================
    leaf.addEventListener("click", () => {
      // 既存オーバーレイ削除
      const existingOverlay = document.querySelector(".popup-overlay");
      if (existingOverlay) existingOverlay.remove();

      // オーバーレイ
      const overlay = document.createElement("div");
      overlay.className = "popup-overlay";
      overlay.style.position = "fixed";
      overlay.style.top = 0;
      overlay.style.left = 0;
      overlay.style.width = "100vw";
      overlay.style.height = "100vh";
      overlay.style.background = "rgba(0,0,0,0.5)";
      overlay.style.display = "flex";
      overlay.style.alignItems = "center";
      overlay.style.justifyContent = "center";
      overlay.style.zIndex = 10001;

      // ポップアップ
      const popup = document.createElement("div");
      popup.className = "comment-popup";
      popup.style.zIndex = 10003; // 最前面

      // 閉じるボタン
      const closeBtn = document.createElement("button");
      closeBtn.className = "popup-close";
      closeBtn.textContent = "×";
      closeBtn.addEventListener("click", () => overlay.remove());
      popup.appendChild(closeBtn);

      // コメント
      const commentText = document.createElement("div");
      commentText.textContent = fullComment;
      commentText.style.paddingTop = "20px";
      popup.appendChild(commentText);

      overlay.appendChild(popup);
      document.body.appendChild(overlay);

      // クリックした葉っぱを前面表示（ポップアップより後ろ、オーバーレイより前）
      //leaf.style.zIndex = 10002;
      leaf.style.transform = "scale(1.05)";
    });
  });
}



// =======================
// コンテナ高さ調整
// =======================
function adjustContainerHeight() {
  const baseWidth = 1440;
  const baseHeight = 900;
  const width = window.innerWidth;
  const scale = baseWidth / width;
  const newHeight = baseHeight * Math.max(scale, 1);
  container.style.height = `${newHeight}px`;

  if (latestDocs.length > 0) renderLeaves(latestDocs);
}

// 初期化＆リサイズ
window.addEventListener("load", adjustContainerHeight);
window.addEventListener("resize", () => {
  clearTimeout(window._resizeTimer);
  window._resizeTimer = setTimeout(adjustContainerHeight, 300);
});
