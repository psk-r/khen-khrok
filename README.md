# เข็นครกขึ้นภูเขา

เกม 3D เล่นบนเว็บ (three.js) อยู่ใน `public/khen-khrok/` ไม่มีขั้นตอน build

- ปรับความยาก: ค่า `LEVELS` ใน `game.js` (ระยะ ความชัน ความถี่หินร่วง เวลาดาว)
- รันในเครื่อง: `npm install` แล้ว `npm run dev` เปิด http://localhost:8787/khen-khrok/

## Deploy (Cloudflare Worker ชื่อ `pskpro-games`)

ที่อยู่: https://games.pskpro.com/khen-khrok/ (`/khen-khok` และหน้าแรกจะพาไปที่เดียวกัน)

1. คัดลอก `.env.example` เป็น `.env` แล้วใส่ค่า
2. `npm install` แล้ว `npm run deploy`

ครั้งแรก Cloudflare จะสร้าง DNS ของ `games.pskpro.com` ให้เอง การ push ขึ้น GitHub อย่างเดียวยังไม่ทำให้เว็บจริงเปลี่ยน

หน้ากลาง: เพิ่ม `public/index.html` แล้วลบบรรทัด `/` ใน `public/_redirects` เกมใหม่เพิ่มเป็นโฟลเดอร์ใน `public/`

## สิทธิ์ของคนอื่น

three.js r159 (MIT) และฟอนต์ Mitr, Chonburi (SIL Open Font License 1.1)
