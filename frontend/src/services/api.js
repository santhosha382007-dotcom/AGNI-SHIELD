const API_BASE = '/api';

export const api = {
  async getHealth() {
    const res = await fetch(`${API_BASE}/health`, { cache: 'no-store' });
    return res.json();
  },

  async getDevice(deviceId) {
    const url = deviceId ? `${API_BASE}/device?deviceId=${encodeURIComponent(deviceId)}` : `${API_BASE}/device`;
    const res = await fetch(url, { cache: 'no-store' });
    return res.json();
  },

  async getLatestReading(deviceId) {
    const url = deviceId ? `${API_BASE}/readings/latest?deviceId=${encodeURIComponent(deviceId)}` : `${API_BASE}/readings/latest`;
    const res = await fetch(url, { cache: 'no-store' });
    return res.json();
  },

  async getReadings({ page = 1, limit = 50, startDate, endDate, deviceId } = {}) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (deviceId) params.append('deviceId', deviceId);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const res = await fetch(`${API_BASE}/readings?${params.toString()}`, { cache: 'no-store' });
    return res.json();
  },

  async getEvents({ page = 1, limit = 50, eventType, startDate, endDate, deviceId } = {}) {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (deviceId) params.append('deviceId', deviceId);
    if (eventType) params.append('eventType', eventType);
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const res = await fetch(`${API_BASE}/events?${params.toString()}`, { cache: 'no-store' });
    return res.json();
  },

  async triggerIngestion(results = 30) {
    const res = await fetch(`${API_BASE}/ingestion/run`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ results }),
    });
    return res.json();
  },

  async seedDemoData(count = 20) {
    const res = await fetch(`${API_BASE}/demo/seed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count }),
    });
    return res.json();
  },

  async clearDemoData() {
    const res = await fetch(`${API_BASE}/demo/clear`, {
      method: 'POST',
    });
    return res.json();
  },

  async getConfigMappings() {
    const res = await fetch(`${API_BASE}/config/mappings`);
    return res.json();
  }
};
