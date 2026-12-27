# เพียงแมวตัวหนึ่งบนโลกใบนี้ · Just One Cat in This World

**Master 1.3 draft · Built by SR**

[ภาษาไทย](#ภาษาไทย) · [English](#english)

---

## ภาษาไทย

เกมจำลองชีวิตแมวหนึ่งตัว ตั้งแต่ลืมตาจนถึงวันสุดท้าย คุณเกิดเป็นแมวบ้านในเมืองที่สุ่มมาจากทั่วโลก ชีวิตของคุณและของทาสเปลี่ยนไปตามสภาพจริงของเมืองนั้น ทั้งเรื่องอบอุ่น เรื่องตลก และเรื่องที่หนักหน่วง พอจบชีวิตจะได้การ์ดรำลึกไว้แชร์

### มีอะไรในเกม
- เมืองบนโลก 235 เมือง แมว 65 สายพันธุ์ และเรื่องราว 202 เรื่อง
- ชีวิตของทาสมีผลต่อแมว เช่น ตกงาน มีแฟน มีลูก ป่วย ย้ายประเทศ หรือถูกเกณฑ์ทหาร และทาสแต่ละบ้านมีเส้นทางชีวิตของตัวเอง ไม่ใช่ทุกคนจะมีแฟนหรือมีลูก
- สิ่งที่ผู้เล่นทำปั้นนิสัยแมว (ขี้อ้อน ใจกล้า สายชิล สายกิน) นิสัยนั้นปลดเรื่องราวที่ชีวิตอื่นไม่มี และโตได้ถึง 3 ระดับ
- เกิดได้หลายแบบ เช่น แมวบ้าน แมวที่ถูกซื้อ แมวที่ถูกเก็บมาเลี้ยง แมวจร หรือแมวที่ถูกทิ้ง
- ภาพแบบพิกเซลแยกวัยลูกแมว แมวโต และแมวแก่ มีกลางวัน กลางคืน และสภาพอากาศ
- เพลงและเสียงสร้างจากโค้ดทั้งหมด ปิดเพลงและเสียงแยกกันได้
- ภาษาไทยและอังกฤษ แสดงปีเป็น พ.ศ. หรือ ค.ศ. ได้ (อยู่ในปุ่ม ⚙️ ตั้งค่า)
- ข้ามอัตโนมัติ และเหตุการณ์ที่ให้เวลาเลือกไม่เกิน 10 วินาที ถ้าไม่เลือกเกมจะสุ่มให้
- ความสำเร็จลับ 26 อัน และความลับอีกอย่างที่ต้องค้นหาเอง
- การ์ดรำลึกพร้อม QR พาเพื่อนมาเล่น

### เล่นยังไง
เปิด `index.html` ในเบราว์เซอร์ได้เลย ไม่ต้องติดตั้งอะไร ไม่ต้องสมัคร และไม่ต้องต่อเน็ต (ฟอนต์อยู่ในไฟล์แล้ว)

ปุ่มลัดบนคีย์บอร์ด: `1` `2` `3` เลือกทางเลือก, `Enter` หรือ `Space` ไปต่อ, `Space` หยุดชั่วคราว, `Esc` ปิดหน้าต่าง

### ขึ้น GitHub Pages
1. สร้าง repository ใหม่ แล้วอัปโหลดไฟล์ทั้งหมดในโฟลเดอร์นี้
2. ไปที่ **Settings → Pages** เลือก **Deploy from a branch** แล้วเลือก branch `main` โฟลเดอร์ `/ (root)`
3. รอสักครู่ เกมจะอยู่ที่ `https://<ชื่อผู้ใช้>.github.io/<ชื่อ repo>/`

เมื่อเกมรันบน GitHub Pages ลิงก์และ QR บนการ์ดแชร์จะชี้มาที่หน้านั้นเอง ไม่ต้องแก้โค้ด

### ติดตั้งเป็นแอป
เมื่อเปิดจาก GitHub Pages เกมติดตั้งลงหน้าจอหลักได้ แล้วจะเปิดเต็มจอโดยไม่มีแถบที่อยู่ และเล่นได้แม้ไม่มีเน็ต
- **Android (Chrome):** ⚙️ ตั้งค่า → 📲 ติดตั้งเป็นแอป หรือเมนู ⋮ → ติดตั้งแอป
- **iPhone (Safari):** ปุ่มแชร์ → เพิ่มไปยังหน้าจอโฮม

ไฟล์ที่ทำให้ติดตั้งได้คือ `manifest.webmanifest`, `sw.js` และโฟลเดอร์ `icons/` ต้องอยู่ข้าง `index.html`

### โครงสร้างไฟล์
| ไฟล์ | คืออะไร |
|---|---|
| `index.html` | ตัวเกมที่ใช้เล่นจริง (สร้างจาก `src/index.html`) |
| `manifest.webmanifest`, `sw.js`, `icons/` | ทำให้ติดตั้งเป็นแอปและเล่นออฟไลน์ได้ |
| `src/index.html` | โค้ดต้นฉบับที่อ่านและแก้ได้ |
| `fonts/` | ฟอนต์ Anuphan (ภาษาไทย) และ Fredoka (หัวข้อภาษาอังกฤษ) พร้อมสัญญาอนุญาต |
| `build/` | สคริปต์สร้าง `index.html` |
| `test/` | ชุดทดสอบทั้งหมด |
| `SHA256SUMS` | ค่า checksum ของ Master 1.3 |

### แก้เกม
ต้องมี Python 3 และ Node.js 18 ขึ้นไป ไม่ต้องติดตั้งแพ็กเกจเพิ่ม

```sh
# 1) แก้ src/index.html
# 2) สร้างตัวเกม
python3 build/make_dist.py
# 3) รันชุดทดสอบทั้งหมด
sh test/run_all.sh
```

ทุกครั้งที่ push ขึ้น GitHub ระบบจะตรวจว่า `index.html` สร้างจาก `src/index.html` ล่าสุด และรันชุดทดสอบให้อัตโนมัติ

### ตรวจไฟล์
```sh
sha256sum -c SHA256SUMS
```

### ความเป็นส่วนตัว
ข้อมูลการเล่นทั้งหมด เช่น ชาติก่อน สมุดสะสม และสถิติ เก็บไว้ในเบราว์เซอร์ของผู้เล่นเท่านั้น ไม่ส่งไปที่ไหน ผู้เล่นสำรองเองได้ที่ ⚙️ ตั้งค่า → 💾 ส่งออกเซฟ แล้วนำกลับด้วย 📥 นำเข้าเซฟ (ใช้ย้ายเครื่องได้ด้วย)

### หมายเหตุ
เรื่องราวในเกมอิงสภาพจริงของแต่ละเมือง บางเรื่องเกี่ยวกับสงคราม ภัยพิบัติ ความยากจน และการสูญเสีย ทุกเรื่องเป็นเรื่องแต่ง

### สัญญาอนุญาต
- ฟอนต์ Anuphan และ Fredoka ใช้ SIL Open Font License 1.1 (ดู `fonts/OFL-*.txt`)
- ตัวเกมเผยแพร่เป็นสาธารณสมบัติตาม The Unlicense (ดู `LICENSE`)

---

## English

A life sim about one cat, from first blink to last breath. You are born as a house cat in a random city somewhere on Earth. Your life, and your human's, follows the real conditions of that city: warm moments, silly ones, and hard ones. When the life ends you get a memorial card to share.

### What's inside
- 235 cities on Earth, 65 breeds and 202 stories
- Your human's life changes yours: job loss, love, a baby, illness, moving abroad, being drafted. Each home follows its own path, so not every human finds a partner or has a baby
- What you do shapes your cat's nature (sweetheart, daredevil, easygoing, foodie). It opens stories other lives never see and grows through 3 levels
- Different starts in life: home-born, bought, rescued, stray or abandoned
- Pixel art for kitten, adult and senior cats, with day, night and weather
- All music and sound are made in code; music and sound effects can be muted separately
- Thai and English; years in the Buddhist Era or Common Era (under ⚙️ Options)
- Auto skip, and timed events: choose within 10 seconds or the game picks for you
- 26 secret achievements, plus one more secret you'll have to find
- A memorial card with a QR code that brings friends to the game

### How to play
Open `index.html` in a browser. Nothing to install, no account, and no internet needed (the fonts are inside the file).

Keyboard: `1` `2` `3` pick a choice, `Enter` or `Space` continue, `Space` pause, `Esc` close a window.

### Publish on GitHub Pages
1. Create a new repository and upload everything in this folder.
2. Open **Settings → Pages**, choose **Deploy from a branch**, then branch `main` and folder `/ (root)`.
3. After a minute the game is live at `https://<username>.github.io/<repo>/`.

When the game runs on GitHub Pages, the link and QR code on the share card point to that page by themselves. No code change needed.

### Install as an app
Opened from GitHub Pages, the game can be added to the home screen. It then opens full screen with no address bar and works offline.
- **Android (Chrome):** ⚙️ Options → 📲 Install as an app, or menu ⋮ → Install app
- **iPhone (Safari):** Share → Add to Home Screen

This needs `manifest.webmanifest`, `sw.js` and the `icons/` folder next to `index.html`.

### Files
| File | What it is |
|---|---|
| `index.html` | The playable game (built from `src/index.html`) |
| `manifest.webmanifest`, `sw.js`, `icons/` | Let the game install as an app and work offline |
| `src/index.html` | The readable source |
| `fonts/` | Anuphan (Thai) and Fredoka (English headings), with their licenses |
| `build/` | Scripts that build `index.html` |
| `test/` | All the checks |
| `SHA256SUMS` | Checksums for Master 1.3 |

### Changing the game
You need Python 3 and Node.js 18 or newer. No packages to install.

```sh
# 1) edit src/index.html
# 2) build the game
python3 build/make_dist.py
# 3) run every check
sh test/run_all.sh
```

On every push, GitHub checks that `index.html` was built from the latest `src/index.html` and runs all the checks.

### Verify the files
```sh
sha256sum -c SHA256SUMS
```

### Privacy
Everything the game remembers, such as past lives, the Catdex and play stats, stays in the player's browser and is never sent anywhere. Players can back it up themselves in ⚙️ Options → 💾 Export save, and bring it back with 📥 Import save (also how to move to a new phone).

### Content note
The stories follow real conditions in each city. Some deal with war, disasters, poverty and loss. All of them are fiction.

### License
- The Anuphan and Fredoka fonts use the SIL Open Font License 1.1 (see `fonts/OFL-*.txt`).
- The game itself is released into the public domain under The Unlicense (see `LICENSE`).
