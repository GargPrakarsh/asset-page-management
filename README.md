# Asset Page Management (APM)

A role-based asset disposal management system built during a technical internship at HCL Technologies Ltd. It automates the complete asset approval and taxation workflow across five user roles with a full audit trail.

## Features

- 5-role approval pipeline: Requester → Approver (RM) → Fixed Asset → Taxation → Admin
- Deterministic workflow with 14 statuses tracked via a state machine
- Conditional GST engine — IGST and CGST/SGST across With/Without Tax modes
- Per-role document uploads with separate storage per workflow stage
- On-demand tax invoice PDF generation
- Disposal reports with charts and CSV/PDF export
- Dark/Light theme

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, React Router 7, Vite |
| HTTP Client | Axios |
| Charts | Recharts |
| PDF Export | jsPDF, @react-pdf/renderer |
| Backend | Python / Flask |
| Database | MySQL |

## Project Structure

```
asset-portal/
├── backend/
│   ├── app.py           # Flask REST API
│   ├── uploads/         # Uploaded documents (not tracked)
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── pages/       # Role dashboards (Requester, Approver, FA, Taxation, Admin)
    │   ├── components/  # AssetList, CreateAssetModal, etc.
    │   └── context/     # ThemeContext
    └── package.json
```

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- MySQL

### Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # Fill in your DB credentials
python app.py
```

The API runs on `http://localhost:5001`.

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173`.

### Database

Create a MySQL database named `asset_portal_db` and import your schema. The backend connects using the credentials in `backend/.env`.

## User Roles

| Role | Access |
|---|---|
| Requester | Create and track asset disposal requests |
| Approver (RM) | Approve, refer back, or reject requests |
| Fixed Asset (FA) | Physical verification and FA document upload |
| Taxation | GST details, tax invoice generation |
| Admin | User management |
