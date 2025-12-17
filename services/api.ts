const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

export const api = {
    /**
     * Creates a new user via the backend API.
     * This handles both Firebase Auth creation and PostgreSQL DB insertion.
     */
    createUser: async (user: { email: string; name: string; role: string; phone?: string; unitId?: string }) => {
        // Generate a random temp password if one isn't handled by backend (but backend expects us to send one or it generates?)
        // Let's check backend... backend expects 'password' in body.
        // We should generate it here or let backend do it. 
        // For security, robust password generation is better.
        const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);

        const response = await fetch(`${API_URL}/users`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                ...user,
                password: tempPassword
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to create user');
        }

        return await response.json();
    },

    healthCheck: async () => {
        try {
            const res = await fetch(`${API_URL}/health`);
            return await res.json();
        } catch (e) {
            return { status: 'error' };
        }
    },

    getUsers: async () => {
        const response = await fetch(`${API_URL}/users`);
        return await response.json();
    },

    updateUser: async (id: string, data: any) => {
        const response = await fetch(`${API_URL}/users/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Failed to update user');
        return await response.json();
    },

    deleteUser: async (id: string) => {
        const response = await fetch(`${API_URL}/users/${id}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error('Failed to delete user');
        return await response.json();
    },

    getProperties: async () => { // Returns full hierarchy now
        const response = await fetch(`${API_URL}/properties`);
        if (!response.ok) throw new Error('Failed to fetch properties');
        return await response.json();
    },

    createBuilding: async (data: { name: string; address: string; totalUnits: number }) => {
        const response = await fetch(`${API_URL}/buildings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Failed to create building');
        return await response.json();
    },

    updateBuildingAssets: async (id: string, assets: { documents?: any[], equipment?: any[] }) => {
        const response = await fetch(`${API_URL}/buildings/${id}/assets`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(assets)
        });
        if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.error || 'Failed to update assets');
        }
        return await response.json();
    },

    // --- RESIDENT API ---
    getVisitors: async (unitId: string) => {
        const response = await fetch(`${API_URL}/units/${unitId}/visitors`);
        if (!response.ok) throw new Error('Failed to fetch visitors');
        return response.json();
    },

    createVisitor: async (data: { hostUnitId: string; visitorName: string; date: string }) => {
        const response = await fetch(`${API_URL}/visitors`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create visitor');
        return response.json();
    },

    async getClient360(userId: string) {
        const response = await fetch(`${API_URL}/users/${userId}/360`);
        if (!response.ok) throw new Error('Failed to fetch client 360 details');
        return response.json();
    },

    // --- FINANCIALS ---
    getFinancials: async () => {
        const response = await fetch(`${API_URL}/financials`);
        if (!response.ok) throw new Error('Failed to fetch financials');
        return response.json();
    },

    createFinancialRecord: async (data: any) => {
        const response = await fetch(`${API_URL}/financials`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Failed to create record');
        return response.json();
    },

    updateFinancialRecord: async (id: string, data: any) => {
        const response = await fetch(`${API_URL}/financials/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!response.ok) throw new Error('Failed to update record');
        return response.json();
    }
};
