# Web to PNG Converter

เว็บไซต์สำหรับ:
- จับภาพ Website URL เป็น PNG ด้วย Playwright (Chromium)
- แปลงไฟล์ WEBP เป็น PNG ในเบราว์เซอร์ โดยไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์

## Requirements
- Node.js 18 หรือใหม่กว่า
- อินเทอร์เน็ตสำหรับติดตั้ง dependencies และ Chromium

## Run locally

```bash
npm install
npx playwright install chromium
npm start
```

เปิด http://localhost:3000

## Run with Docker

```bash
docker build -t web-to-png-converter .
docker run --rm -p 3000:3000 web-to-png-converter
```

เปิด http://localhost:3000

## หมายเหตุ
- การจับภาพ Website URL ทำงานบน backend จึงต้องรัน Node.js server
- WEBP → PNG ทำงานใน browser
- เว็บไซต์บางแห่งอาจบล็อก automated browser หรือมีระบบ login/CAPTCHA จึงอาจจับภาพไม่ได้
- ก่อนเปิดให้สาธารณะใช้งาน ควรเพิ่ม rate limit, จำกัดโดเมนภายใน/ป้องกัน SSRF, จำกัดขนาดภาพและเวลาทำงาน และวางระบบคิว
