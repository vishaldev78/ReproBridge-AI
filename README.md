# 🚲 AR FixMate
### Your Hands-Free Inspection Assistant

An AR-powered inspection assistant designed to make equipment safety checks smarter, simpler, and more accessible.

AR FixMate transforms traditional manual inspection routines into an interactive, guided experience using spatially anchored component labels, contextual information, and step-by-step checklists.

Built as a Snap SPECS / smart-glasses concept, AR FixMate combines an interactive web simulation with integration-ready Snap Lens Studio scripts.

---

## ✨ Key Features

- **Universal Inspection Engine:** Supports bicycles, motorcycles, scooters, and custom objects.
- **AR-Inspired Interface:** Interactive component anchors and contextual inspection panels.
- **20 Inspection Steps:** Structured inspection workflow for bicycle components.
- **Custom Object Support:** Add up to 8 custom components with automatically generated checklists.
- **Bilingual Experience:** English and Hindi language support.
- **Live Camera Mode:** Optional device camera integration.
- **Voice Guidance:** Read-aloud inspection instructions.
- **Guided Demo Mode:** Automated walkthrough for demonstrations.
- **Inspection History:** Save and review previous inspection reports.
- **JSON Export:** Export inspection reports for further review.
- **Responsive Interface:** Designed for an intuitive, glanceable experience.

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| Framework | Next.js 16 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| UI Components | shadcn/ui |
| State Management | Zustand |
| Database | SQLite |
| ORM | Prisma |
| Animation | Framer Motion |
| Camera | Web Media API |
| Voice | Browser SpeechSynthesis |
| AR Integration | Snap Lens Studio |

## 🚀 Getting Started

### Prerequisites

- Node.js
- Bun
- Git

### Installation

```bash
git clone https://github.com/YOUR_USERNAME/AR-FixMate.git

cd AR-FixMate

bun install

bun run dev
```

Open your browser at:

```text
http://localhost:3000
```

### Optional Quality Check

```bash
bun run lint
```

## 🔍 Supported Inspection Types

| Object | Inspection |
|---|---|
| Bicycle | 7 components, 20 steps |
| Motorcycle | 7 components, 20 steps |
| Scooter | 7 components, 20 steps |
| Custom Objects | Up to 8 user-defined components |

## 🏗️ Project Architecture

```text
AR-FixMate/
├── src/
│   ├── app/
│   ├── components/
│   │   └── fixmate/
│   └── lib/
│       └── fixmate/
├── lens-studio/
│   └── Scripts/
├── prisma/
├── docs/
├── devpost/
├── demo/
└── public/
```

## 🥽 Snap Lens Studio Integration

The repository includes six JavaScript manager scripts:

- WelcomeManager
- InspectionManager
- ComponentManager
- ChecklistManager
- SafetyManager
- SummaryManager

These scripts are integration-ready source deliverables. They still require scene wiring and testing in Lens Studio.

## ⚠️ Project Status

**Experimental Prototype – v1.3**

The browser-based simulation is interactive and includes the documented inspection workflows.

The Lens Studio scripts have not yet been verified inside the Lens Studio runtime.

The application does not perform automatic object recognition or AI-based fault diagnosis. Safety concerns are user-reported, and the application does not certify equipment as safe.

## 🎯 Vision

Our vision is to make routine equipment inspections hands-free, accessible, and consistent through augmented reality.

Starting with bicycles, AR FixMate aims to make guided inspections available for a wider range of everyday equipment.

## 👨‍💻 Built With

Next.js · TypeScript · Tailwind CSS · Zustand · Prisma · SQLite · Snap Lens Studio

---

**AR FixMate — Inspect Smarter. Ride Safer.** 🚲
