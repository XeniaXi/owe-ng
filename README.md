# 💰 Owe.ng — Debt & Credit Tracker for Nigerian Market Traders

> **Who owe you?** Track am here.

Owe.ng is a mobile-first web app that helps Nigerian market traders track debts, send payment reminders via WhatsApp and SMS, and manage customer credit history.

---

## 🚀 Features

| Feature | Status |
|---------|--------|
| Phone + OTP Authentication | ✅ |
| Dashboard with stats | ✅ |
| Add debt (new or existing customer) | ✅ |
| Debt list with status filters | ✅ |
| Mark as paid (full or partial) | ✅ |
| Send WhatsApp reminder | ✅ (stub) |
| Send SMS reminder (Termii) | ✅ (stub) |
| Customer profiles + debt history | ✅ |
| PWA (installable on phone) | ✅ |

---

## 🛠️ Tech Stack

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS (mobile-first, custom brand colors)
- **Database ORM:** Prisma (PostgreSQL)
- **Auth:** Phone + OTP → JWT (HTTP-only cookies)
- **SMS:** Termii API (Nigerian SMS gateway)
- **WhatsApp:** Meta WhatsApp Business Cloud API
- **Toast Notifications:** react-hot-toast

---

## 🎨 Design System

| Token | Value |
|-------|-------|
| Brand Green | `#1A5C2A` |
| Brand Gold | `#FFC107` |
| Primary Font | Inter |
| Border Radius | `rounded-xl` (12px), `rounded-2xl` (16px) |

**Nigerian Pidgin Micro-copy examples:**
- "Who owe you?" instead of "Add debtor"
- "Nobody owe you" instead of "No records found"
- "Abeg pay when you get chance" in reminder messages

---

## 📁 Project Structure

```
owe-ng/
├── app/
│   ├── (auth)/
│   │   └── login/              # Phone + OTP login flow
│   ├── (dashboard)/
│   │   ├── page.tsx            # Dashboard (stats + activity)
│   │   ├── debts/
│   │   │   ├── page.tsx        # Debt list with filters
│   │   │   ├── new/page.tsx    # Add new debt
│   │   │   └── [id]/page.tsx   # Debt detail + payment
│   │   ├── customers/
│   │   │   ├── page.tsx        # Customer list
│   │   │   └── [id]/page.tsx   # Customer profile + history
│   │   └── settings/page.tsx   # Account settings
│   └── api/
│       ├── auth/
│       │   ├── send-otp/       # POST: Send OTP
│       │   └── verify-otp/     # POST: Verify + issue JWT | DELETE: Logout
│       ├── dashboard/          # GET: Dashboard stats
│       ├── debts/
│       │   ├── route.ts        # GET: List | POST: Create
│       │   └── [id]/
│       │       ├── route.ts    # GET | PATCH | DELETE
│       │       └── payment/    # POST: Record payment
│       ├── customers/
│       │   ├── route.ts        # GET: List | POST: Create
│       │   └── [id]/route.ts   # GET | PATCH | DELETE
│       └── reminders/          # POST: Send reminder | GET: History
├── components/
│   └── BottomNav.tsx           # Mobile bottom navigation
├── lib/
│   ├── prisma.ts               # Prisma singleton
│   ├── auth.ts                 # JWT + OTP + phone utils
│   ├── utils.ts                # Formatting helpers
│   └── api.ts                  # API response builders
├── services/
│   ├── termii.ts               # Termii SMS service
│   └── whatsapp.ts             # WhatsApp Business API service
├── prisma/
│   ├── schema.prisma           # Full DB schema
│   └── seed.ts                 # Demo seed data
├── types/
│   └── index.ts                # Shared TypeScript types
└── public/
    └── manifest.json           # PWA manifest
```

---

## 🗄️ Database Schema

```
User          — Traders (phone + profile)
Customer      — People who owe money
Debt          — Core debt records (amount, status, due date)
Payment       — Payment installments against a debt
ReminderLog   — Audit log of every SMS/WhatsApp sent
OtpSession    — OTP codes for authentication
```

### Debt Statuses
- `PENDING` — No payment made yet
- `PARTIAL` — Some payment received
- `PAID` — Fully settled ✅
- `OVERDUE` — Past due date, not paid ⚠️
- `CANCELLED` — Debt forgiven/cancelled

---

## ⚙️ Setup & Development

### 1. Clone and install

```bash
cd owe-ng
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
# Fill in your DATABASE_URL, JWT_SECRET, Termii and WhatsApp keys
```

### 3. Set up database

```bash
# Generate Prisma client
npm run db:generate

# Push schema to DB (development)
npm run db:push

# Or run migrations (production)
npm run db:migrate

# Seed with demo data
npm run db:seed
```

### 4. Run development server

```bash
npm run dev
# Open http://localhost:3000
```

### 5. Development mode (no real SMS)

Set `OTP_PROVIDER=mock` in `.env.local`. The app will:
- Always generate OTP `123456`
- Return the code in the API response for easy testing
- Log SMS/WhatsApp messages to console instead of sending

---

## 🌐 API Reference

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/send-otp` | Send OTP to phone |
| POST | `/api/auth/verify-otp` | Verify OTP, get token |
| DELETE | `/api/auth/verify-otp` | Logout |

### Debts
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/debts` | List debts (filters: status, search, page) |
| POST | `/api/debts` | Create new debt |
| GET | `/api/debts/:id` | Get debt details |
| PATCH | `/api/debts/:id` | Update debt |
| DELETE | `/api/debts/:id` | Cancel debt |
| POST | `/api/debts/:id/payment` | Record payment |

### Customers
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/customers` | List customers with stats |
| POST | `/api/customers` | Create customer |
| GET | `/api/customers/:id` | Customer profile + debt history |
| PATCH | `/api/customers/:id` | Update customer |
| DELETE | `/api/customers/:id` | Delete customer |

### Reminders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reminders` | Send reminder (SMS or WhatsApp) |
| GET | `/api/reminders?debtId=` | Get reminder history for debt |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Stats + recent activity |

---

## 📱 SMS / WhatsApp Integration

### Termii (SMS)
1. Sign up at [termii.com](https://termii.com)
2. Get API key and Sender ID
3. Set `TERMII_API_KEY` and `TERMII_SENDER_ID` in `.env.local`

### WhatsApp Business API
1. Create Meta Developer account
2. Set up WhatsApp Business product
3. Create message templates (`debt_reminder`, `authentication`)
4. Set `WHATSAPP_PHONE_NUMBER_ID` and `WHATSAPP_ACCESS_TOKEN`

> **Note:** WhatsApp requires pre-approved message templates for outbound messages. Submit your templates in the Meta Business Manager before going live.

---

## 🚀 Deployment

### Vercel (Recommended)
```bash
vercel deploy
# Set environment variables in Vercel dashboard
```

### Self-hosted (Ubuntu/DigitalOcean)
```bash
npm run build
npm run start
# Use Nginx as reverse proxy + PM2 for process management
```

---

## 🔒 Security Notes

- JWTs are stored in HTTP-only cookies (not localStorage)
- OTPs expire in 10 minutes and are single-use
- Max 5 OTP attempts before lockout
- Rate limiting: max 3 OTP requests per phone per 10 minutes
- All API routes require valid JWT
- Customers and debts are scoped to the authenticated trader

---

## 🇳🇬 Nigerian Market Context

This app is built specifically for:
- **Market traders** (Aba, Onitsha, Lagos Island, Kano markets)
- **Provisions sellers** with customers who buy on credit
- **Small business owners** extending credit to regular customers

Key design decisions:
- Phone number login (no email needed — most traders use phone)
- Termii for SMS (works on DND-registered Nigerian numbers)
- Nigerian Naira (₦) as default currency
- Pidgin English micro-copy for relatability
- Mobile-first (most traders use Android phones)

---

## 📝 License

Built by **Mpaukwu Trading Tech Team** for Nigerian traders.

---

*Nigerian traders deserve real tools. 🇳🇬*
