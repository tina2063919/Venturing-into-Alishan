# 勇闖阿里山 12/24–12/26｜旅遊行程與分帳管理系統

八人阿里山三天兩夜旅行的行程總覽、每日記帳與分帳結算工具。純靜態網頁，無需建置，直接部署於 GitHub Pages。

🔗 線上版：https://tina2063919.github.io/Venturing-into-Alishan/

## 功能

- **行程與住宿總覽**：兩晚住宿房間分配、三日行程，並可一鍵將住宿／烤肉費用匯入記帳。
- **每日記帳明細**：全員可新增消費（日期、類別、付款人、付款方式、分攤對象）；編輯／刪除需管理員密碼。可依天數、類別、付款方式篩選並查看小計。
- **獨立分錢與結算**：彙總每人墊付與應攤金額、記錄個人間互墊並自動雙向對沖，最後以貪婪法產生最少轉帳次數的建議，並可一鍵複製到 LINE。

## 專案結構

```
├── index.html            # 頁面結構（三個分頁 + 兩個對話框）
├── database.rules.json   # Firebase Realtime Database 安全規則
├── css/style.css         # 全域樣式（字型、捲軸、分頁樣式）
└── js/
    ├── tailwind.config.js # Tailwind CDN 主題色設定
    ├── config.js          # 成員、密碼、雲端同步設定、選單選項、住宿項目、範例資料
    ├── store.js           # 應用程式狀態、本機快取與 Firebase 即時同步
    ├── utils.js           # 共用工具（格式化、徽章、Toast、剪貼簿…）
    ├── auth.js            # 密碼視窗與解鎖狀態
    ├── overview.js        # 行程與住宿總覽頁
    ├── expenses.js        # 每日記帳頁（新增／列表／編輯／刪除）
    ├── settlement.js      # 分錢結算頁（計算與渲染）
    └── main.js            # 進入點：初始化、分頁切換、事件綁定
```

- 按鈕以 `data-action` 屬性宣告行為，由 `main.js` 統一以事件委派處理。
- 下拉選單以 `data-options` 屬性宣告選項來源，選項定義於 `config.js`。
- 房間分配以 `data-members="id1,id2"` 宣告，自動渲染成員徽章。

## 多裝置／多人同步設定（Firebase）

未設定時為「本機模式」，資料只存在各自的瀏覽器。依下列步驟設定後，所有成員開啟同一個網址就會即時看到彼此的記帳（頁首會顯示 🟢 雲端即時同步中）。

1. 到 [Firebase Console](https://console.firebase.google.com/) 建立專案（可關閉 Google Analytics）。
2. 左側選單「建構 → Realtime Database」→「建立資料庫」，位置選 **Singapore (asia-southeast1)**，先選「以鎖定模式啟動」。
3. 進入資料庫的「規則」分頁，貼上 [database.rules.json](database.rules.json) 的內容並「發布」。
4. 專案設定（齒輪）→「一般」→「你的應用程式」→ 新增 **網頁應用程式 (</>)**，複製畫面上的 `firebaseConfig`。
5. 貼到 [js/config.js](js/config.js) 的 `FIREBASE_CONFIG`（取代 `null`），確認有 `databaseURL` 欄位後 commit 並推送到 GitHub Pages。

說明：

- 雲端資料庫為空時，第一位開啟網頁的人會以自己瀏覽器中的資料初始化雲端；之後所有人都以雲端為準。
- 每筆消費以 id 為單位寫入，多人同時新增或編輯不同項目不會互相覆蓋；同一筆被兩人同時編輯時以最後儲存者為準。
- 雲端資料也會快取在本機，開啟時先顯示快取再更新。短暫斷線時的修改會在恢復連線後送出，但若斷線期間重新整理頁面，未送出的修改會遺失。
- 安全規則只開放 `trips/alishan-2026` 路徑並檢查資料格式，且於 **2027/3/31** 後自動停止讀寫；要延長請修改規則中的時間戳記。

## 本機開發

因使用 ES Modules，需透過本機伺服器開啟（直接雙擊 `index.html` 無法載入模組）：

```bash
npx serve .
# 或
python -m http.server 8000
```

## 注意事項

- 未設定 Firebase 時，資料只儲存在各自瀏覽器的 **localStorage**，不會同步。
- 密碼驗證為純前端實作，僅用於避免誤改，並非安全機制（原始碼中可見）。啟用雲端同步後，任何知道網址的人都能讀寫這份帳本，請勿存放敏感資料。
