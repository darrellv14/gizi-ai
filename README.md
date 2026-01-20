# 🍽️ Gizi AI (Sadar Body)

WhatsApp chatbot untuk tracking kalori dan nutrisi makanan Indonesia dengan AI (Gemini). Kirim foto atau teks makanan, bot akan menghitung estimasi nutrisi dan menyimpannya ke Google Sheets.

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## ✨ Fitur

- 📸 Analisis foto makanan
- ✍️ Analisis teks makanan
- 📊 Tracking harian + progress bar
- 📈 Laporan mingguan otomatis
- 💰 Rekomendasi menu hemat
- 🧊 Virtual fridge (resep dari isi kulkas)
- 🏷️ Detektif label kemasan
- 💬 Konsultasi gizi

## 🚀 Quick Start

### Prasyarat

- Node.js 18+
- Google Cloud account (Sheets API & Gemini API)
- WhatsApp untuk login bot

### Instalasi

```bash
git clone https://github.com/darrellv14/gizi-ai.git
cd gizi-ai
npm install
cp .env.example .env
```

### Konfigurasi .env

```env
GEMINI_API_KEY=your_gemini_api_key_here

GOOGLE_SHEETS_ID=your_spreadsheet_id_here
GOOGLE_SERVICE_ACCOUNT_EMAIL=your_service_account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

NODE_ENV=production
LOG_LEVEL=info
TIMEZONE=Asia/Jakarta
```

### Google Sheets

1. Buat spreadsheet baru.
2. Buat sheet:
   - `Users`
   - `DailyLog`
   - `WeeklyReports`
3. Share ke service account email.
4. Masukkan Spreadsheet ID ke `.env`.

### Menjalankan

```bash
# Development
npm run dev

# Production
npm start
```

Scan QR code di terminal untuk login WhatsApp.

## 🧠 Model AI

Default memakai **Gemini 2.5 Flash** (`gemini-2.5-flash`) dengan output JSON terstruktur.

## 🧱 Struktur Folder

```
src/
├── agents/        # Agent logic
├── services/      # WhatsApp, Gemini, Sheets
├── prompts/       # Template prompt
├── utils/         # Logger, parser, formatter
└── scheduler/     # Cron jobs
```

## 🛠️ Troubleshooting

- Jika QR code muncul terus, hapus folder `.wwebjs_auth/` lalu login ulang.
- Jika parsing JSON gagal, pastikan quota Gemini cukup dan cek log raw response.

## 📄 Lisensi

MIT
| avgCalories | number | Average daily calories |
| insights | string | AI-generated insights |

## 🔧 API Reference

### Gemini API
- Model: `gemini-2.5-flash`
- Used for: Food analysis, consultation, insights

### Google Sheets API
- Scopes: `spreadsheets`
- Authentication: Service Account

### WhatsApp Web.js
- Authentication: Local Auth (QR Code)
- Features: Text, Image receiving & sending

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test
npm test -- --grep "FoodAnalysisAgent"
```

## 📦 Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| whatsapp-web.js | ^1.23.0 | WhatsApp client |
| @google/generative-ai | ^0.21.0 | Gemini AI |
| googleapis | ^144.0.0 | Google Sheets |
| sharp | ^0.33.5 | Image processing |
| node-cron | ^3.0.3 | Scheduled tasks |
| winston | ^3.14.2 | Logging |
| dotenv | ^16.4.5 | Environment config |

## 🚢 Deployment

### VPS (Recommended)
```bash
# Install PM2
npm install -g pm2

# Start with PM2
pm2 start src/index.js --name sadarbody

# Auto-restart on reboot
pm2 startup
pm2 save
```

### Docker
```bash
# Build image
docker build -t sadarbody .

# Run container
docker run -d --name sadarbody \
  -v $(pwd)/.wwebjs_auth:/app/.wwebjs_auth \
  sadarbody
```

## 🔐 Security

- Environment variables untuk semua credentials
- Service account dengan minimal permissions
- No logging of sensitive data
- Rate limiting untuk API calls

## 🤝 Contributing

1. Fork repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📝 License

Distributed under the MIT License. See `LICENSE` for more information.

## 📞 Contact

- Email: support@sadarbody.id
- Instagram: @sadarbody

---

Made with ❤️ in Indonesia
