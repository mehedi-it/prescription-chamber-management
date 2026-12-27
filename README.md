# Doctor Serial Rx — Digital Prescription & Chamber Queue ERP

> **5–10 Second Keyboard-First Clinical Prescription & Patient Serial Platform** — Engineered by **[Mehedi IT Solution](https://mehediit.com)** (`mehediit.com`) for physicians and consultation chambers in Bangladesh.

[![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=flat-square&logo=react&logoColor=0F172A)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?style=flat-square&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![Cloudflare D1](https://img.shields.io/badge/Database-D1%20SQLite-0051C3?style=flat-square&logo=sqlite&logoColor=white)](https://developers.cloudflare.com/d1/)
[![Offline-First PWA](https://img.shields.io/badge/PWA-100%25%20Offline--First-7C3AED?style=flat-square)](https://web.dev/progressive-web-apps/)
[![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub%20Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)](https://github.com/mehedi-it/prescription-chamber-management/actions)

### Live Production Demo & 1-Click HR Access

- **Live Production URL:** **[https://doctorserialrx.mehedi-it-solution.workers.dev/](https://doctorserialrx.mehedi-it-solution.workers.dev/)**
- **Public Source Repository:** **[https://github.com/mehedi-it/prescription-chamber-management](https://github.com/mehedi-it/prescription-chamber-management)**

The root entry (`/`) opens directly on the **Unified Royal Purple Login Gate** with **1-Click Demo Role Login** buttons:

| Role | Access Scope & Capabilities |
| :--- | :--- |
| **Doctor** | Chief Consultant Clinical Rx Desk, 28,500+ BD Medicine Autocomplete & A4 Print Calibrator |
| **Assistant / Compounder** | Chamber Serial Queue, Patient Registration & Vitals Entry (`BP`, `Pulse`, `Temp`, `SpO2`, `Weight`) |
| **Admin** | Multi-Chamber Configuration, Template Presets & Full System Access |
| **Smart TV** | 16:9 Waiting Room Live Queue Display (`/waiting-tv`) |

---

## Executive Summary & Target Audience

**Target Audience:** Specialist physicians, private consultation chambers, polyclinics, and outpatient departments in Bangladesh.

Physicians in busy chambers often see 50–120+ patients per evening and cannot afford sluggish web forms or internet dropouts. **Doctor Serial Rx** combines a **keyboard-first e-prescription builder** with a **household 11-digit mobile patient directory**, **120+ diagnostic test presets**, and **28,500+ Bangladeshi medicines**—all cached locally via **Workbox PWA + Dexie.js** so consultations never pause when chamber Wi-Fi drops.

---

## Core Modules & Feature Matrix

| Module | Key Capabilities |
| :--- | :--- |
| **Smart Serial & Queue** | Live token queue, Compounder vitals intake, Public Booking portal & 16:9 Waiting Room TV screen |
| **Family Mobile Directory** | Groups multiple family members under a single 11-digit Bangladeshi mobile number with birth-year age calculation |
| **Rapid Rx Builder** | Instant `<1ms` medicine & generic autocomplete, Bangla/English dosage regimens (`১+০+১`, `খাবার পর`), clinical advice templates |
| **Diagnostic Presets** | 120+ pathology & imaging presets (`CBC`, `HbA1c`, `USG`, `ECG`, `CXR`) with 1-click Rx attachment |
| **Pre-Printed Pad Calibrator** | Precision top/left/right millimeter margin calibration for pre-printed doctor Rx pads and clean A4 print CSS |
| **Offline Sync & Backup** | Header sync status pill, 5-minute batched outbox sync, and 1-click JSON backup & restore |

---

## Why Choose Doctor Serial Rx? (vs. Traditional Software)

| Capability | Traditional Chamber Software | Doctor Serial Rx Edge PWA |
| :--- | :--- | :--- |
| **Rx Writing Speed** | 2–3 minutes per patient with mouse clicks | **5–10 Second Keyboard-First Rx** with `<1ms` RAM search |
| **Family Phone Handling** | Rejects duplicate phone numbers across relatives | **Household Mobile Index** supports multiple family members per phone |
| **Offline Resilience** | Fails on clinic Wi-Fi/ISP disconnect | **100% Offline-First PWA** via Workbox + Dexie.js IndexedDB |
| **Hosting & Scaling Cost** | Paid server + per-seat desktop licensing | **`$0/mo` Cloudflare Free Tier** (`db.batch()` + edge CDN caching) |
| **Print Compatibility** | Fixed rigid layout | **Live Millimeter Pad Calibrator** for any pre-printed chamber pad |

---

## System & Offline-First Sync Architecture

```mermaid
flowchart LR
    UI["React 19 Clinical Rx UI"] <--> RAM["<1ms In-Memory RAM Medicine & Patient Index"]
    RAM <--> IDB["Dexie.js IndexedDB Mirror + sync_queue Outbox"]
    SW["Workbox Service Worker (App Shell + Seed JSON Cache)"] --> UI
    IDB -- "5-Min Batched Flush / Online Event / Sync Now" --> API["POST /api/sync (Hono Edge Worker)"]
    API --> D1["Single-Transaction env.DB.batch() -> Cloudflare D1 SQLite"]
```

---

## End-to-End CI/CD & Deployment Pipeline

```mermaid
flowchart LR
    DEV["Developer Commit"] --> GH["GitHub main Branch"]
    GH --> ACT["GitHub Actions (Node 22)"]
    ACT --> TC["npm run typecheck (tsc --noEmit)"]
    TC --> BUILD["npm run build (Vite + Workbox PWA)"]
    BUILD --> MIG["wrangler d1 migrations apply --remote"]
    MIG --> DEPLOY["wrangler deploy -> Cloudflare Edge Network"]
    DEPLOY --> PWA["Installable PWA Clients (Chamber PC / Tablet / TV)"]
```

---

## Complete Technical Stack & Folder Structure

- **Frontend:** React 19, TypeScript 7, Vite 8, Tailwind CSS v4, `vite-plugin-pwa` (Workbox)
- **Offline Storage & Sync:** Dexie.js 4 (IndexedDB), synchronous RAM search index, 5-minute deduplicated outbox sync, JSON backup/restore
- **Edge Backend:** Hono 4 on Cloudflare Workers, Cloudflare D1 (SQLite)

```text
prescription-chamber-management/
├── .github/workflows/deploy.yml   # Automated Node 22 CI/CD + D1 migrations
├── db/                            # Chamber D1 schema, upgrades & demo seed
├── public/data/                   # CDN-cached BD medicine & diagnostic datasets
├── server/worker.ts               # Hono API + /api/sync batched D1 endpoint
└── src/
    ├── db/                        # localDb.ts (Dexie) + searchIndex.ts
    ├── hooks/                     # usePwaInstall.ts + useSyncStatus.ts
    ├── lib/                       # syncEngine.ts (outbox + JSON backup/restore)
    └── pages/                     # Login, PrescriptionBuilder, CompounderDesk, PrintCalibrator, WaitingRoomTV
```

---

## Local Development & Deployment Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Typecheck & build production PWA bundle
npm run typecheck
npm run build

# 3. Deploy to Cloudflare Workers
npx wrangler deploy
```
---

<div align="center">

## Engineered by Mehedi IT Solution — Enterprise Cloud & Edge SaaS Studio

[![Mehedi IT Solution](https://img.shields.io/badge/Mehedi%20IT%20Solution-Enterprise%20Engineering-7C3AED?style=for-the-badge)](https://mehediit.com)
[![GitHub Portfolio](https://img.shields.io/badge/GitHub%20Portfolio-@mehedi--it-6D28D9?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mehedi-it)
[![Lead Architect](https://img.shields.io/badge/Lead%20Architect-@mdmehedisheikh-5B21B6?style=for-the-badge&logo=github&logoColor=white)](https://github.com/mdmehedisheikh)

**Looking to deploy this solution for your organization or build a custom enterprise platform?**  
We deliver production-grade Cloud SaaS, Next.js / React edge applications, and custom ERP/CRM systems tailored to your business workflow.

[![Call Now](https://img.shields.io/badge/Call-%2B8801788326333-7C3AED?style=flat-square&logo=phone&logoColor=white)](tel:+8801788326333)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-%2B8801788326333-6D28D9?style=flat-square&logo=whatsapp&logoColor=white)](https://wa.me/8801788326333)
[![Email Sales](https://img.shields.io/badge/Email-sales%40mehediit.com-7C3AED?style=flat-square&logo=gmail&logoColor=white)](mailto:sales@mehediit.com)
[![Visit Website](https://img.shields.io/badge/Website-mehediit.com-5B21B6?style=flat-square&logo=google-chrome&logoColor=white)](https://mehediit.com)

| Direct Contact Channel | Details |
| :--- | :--- |
| **Call / Hotline** | [`+8801788326333`](tel:+8801788326333) |
| **WhatsApp** | [`+8801788326333`](https://wa.me/8801788326333) |
| **Sales & Business Email** | [`sales@mehediit.com`](mailto:sales@mehediit.com) |
| **Official Website** | [`https://mehediit.com`](https://mehediit.com) |
| **GitHub Portfolio** | [`github.com/mehedi-it`](https://github.com/mehedi-it) · Lead Architect: [`@mdmehedisheikh`](https://github.com/mdmehedisheikh) |

</div>
