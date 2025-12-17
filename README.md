# PropManager 360 AI

Platform for Property Management with AI capabilities, Role-Based Access Control, and Modules for Maintenance, Finance, and Package Reception.

## Modules
- **Dashboard 360°**: General overview.
- **Properties & CRM**: Unit tracking.
- **Maintenance**: Ticket management.
- **Finance**: Income and expense tracking.
- **Package Reception**: Resident package tracking (New).
- **User Management**: Admin interface for users (New).

## Roles (RBAC)
- **Administrator**: Full access.
- **Owner**: View properties, finance, packages.
- **Tenant**: View amenities, packages.

## Run Locally

**Prerequisites:** Node.js

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment:**
   - Rename `.env.example` to `.env.local`
   - Add your Firebase API keys and Google Gemini API key.

3. **Run the app:**
   ```bash
   npm run dev
   ```
   Open the link shown in the terminal (e.g., `http://localhost:3000`).
