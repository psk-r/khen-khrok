# เข็นครกขึ้นภูเขา

เกม 3D เล่นบนเว็บ (three.js) ทั้งเกมอยู่ใน `public/khen-khrok/index.html` ไม่มีขั้นตอน build

- ปรับความยาก: ค่า `LEVELS` ในไฟล์เกม (ระยะ ความชัน ความถี่หินร่วง เวลาดาว)
- รันในเครื่อง: `npm install` แล้ว `npm run dev` เปิด http://localhost:8787/khen-khrok/

## Deploy (Cloudflare Workers)

ที่อยู่: https://games.pskpro.com/khen-khrok/ (`/khen-khok` จะพาไปที่เดียวกัน)

1. โดเมน `pskpro.com` ต้องอยู่ใน Cloudflare
2. DNS ของ `games` ต้องมี record ที่เปิด proxy (เมฆสีส้ม) ถ้ายังไม่มีปลายทางจริง ใช้ `AAAA games 100::`
3. `npm run deploy` หรือเชื่อม repo นี้ใน Workers Builds ให้ deploy เองทุกครั้งที่ push เข้า `main`

หน้ากลาง `games.pskpro.com` ทำเป็น Worker อีกตัวที่ route `games.pskpro.com/*` ได้ โดย route ของเกมเจาะจงกว่าจึงทำงานก่อน
