import { config } from '../config/environment.js';

class ThingSpeakService {
  constructor() {
    this.lastSuccessfulFetch = null;
    this.lastFetchError = null;
    this.lastFetchedCount = 0;
    this.isFetching = false;
  }

  isConfigured() {
    return Boolean(config.thingspeak.channelId && config.thingspeak.channelId.trim());
  }

  getChannelInfo() {
    const configured = this.isConfigured();
    return {
      channelId: configured ? String(config.thingspeak.channelId) : null,
      hasReadKey: Boolean(config.thingspeak.readApiKey && config.thingspeak.readApiKey.trim()),
      pollIntervalSeconds: config.thingspeak.pollIntervalSeconds,
      configured,
      status: configured ? 'READY' : 'AWAITING_CREDENTIALS',
      lastSuccessfulFetch: this.lastSuccessfulFetch,
      lastFetchError: this.lastFetchError,
      lastFetchedCount: this.lastFetchedCount,
    };
  }

  /**
   * Fetches latest feeds from ThingSpeak channel API.
   * @param {number} results Number of recent entries to request (default 30)
   */
  async fetchFeeds(results = 30) {
    if (!this.isConfigured()) {
      return {
        success: false,
        awaitingConfig: true,
        error: 'Awaiting ThingSpeak Channel ID & Read API Key. Waiting for user credentials.',
        channel: null,
        feeds: []
      };
    }

    if (this.isFetching) {
      return {
        success: false,
        error: 'A fetch operation is already in progress.',
        channel: null,
        feeds: []
      };
    }

    this.isFetching = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), config.thingspeak.requestTimeoutMs);

    try {
      const channelId = config.thingspeak.channelId;
      const apiKey = config.thingspeak.readApiKey;
      let url = `https://api.thingspeak.com/channels/${encodeURIComponent(channelId)}/feeds.json?results=${results}`;
      if (apiKey) {
        url += `&api_key=${encodeURIComponent(apiKey)}`;
      }

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'FireSafe-360-Backend/1.0'
        }
      });

      clearTimeout(timeoutId);

      if (response.status === 429) {
        throw new Error('ThingSpeak rate limit exceeded. Please wait before next request.');
      }

      if (response.status === 404) {
        throw new Error(`ThingSpeak channel ID ${channelId} not found.`);
      }

      if (!response.ok) {
        throw new Error(`ThingSpeak returned HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (!data || !Array.isArray(data.feeds)) {
        throw new Error('Invalid JSON structure received from ThingSpeak API.');
      }

      this.lastSuccessfulFetch = new Date();
      this.lastFetchError = null;
      this.lastFetchedCount = data.feeds.length;

      return {
        success: true,
        channel: data.channel || {},
        feeds: data.feeds || [],
        error: null,
      };
    } catch (err) {
      const errorMsg = err.name === 'AbortError'
        ? `ThingSpeak request timed out after ${config.thingspeak.requestTimeoutMs}ms`
        : err.message || 'Unknown network error';

      this.lastFetchError = errorMsg;
      return {
        success: false,
        error: errorMsg,
        channel: null,
        feeds: []
      };
    } finally {
      clearTimeout(timeoutId);
      this.isFetching = false;
    }
  }
}

export const thingspeakService = new ThingSpeakService();
