// backend/services/alertStore.js

// Simple in-memory store just for demo (no PostgreSQL)
const alerts = [];

// This replaces the old DB insert
async function addAlert(alert) {
    console.log('[alertStore] DB disabled, storing alert in memory for', alert.shipmentId);
    alerts.unshift({
        id: alerts.length + 1,
        ...alert,
        createdAt: new Date().toISOString(),
    });
}

// This replaces the old SELECT query
async function getRecentAlerts(limit = 100) {
    console.log('[alertStore] DB disabled, returning in-memory alerts');
    return alerts.slice(0, limit);
}

module.exports = { addAlert, getRecentAlerts };
