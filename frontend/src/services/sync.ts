const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface SyncStatus {
  isRunning: boolean;
  lastSync: string | null;
  progress: number;
  itemsProcessed: number;
  totalItems: number;
  error: string | null;
}

export interface SyncResult {
  success: boolean;
  itemsProcessed: number;
  duration: number;
  timestamp: string;
  error?: string;
}

class SyncService {
  private token: string | null = null;

  setAuthToken(token: string) {
    this.token = token;
  }

  private getAuthHeaders() {
    return {
      'Content-Type': 'application/json',
      ...(this.token && { Authorization: `Bearer ${this.token}` }),
    };
  }

  async triggerSync(): Promise<SyncResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/sync/trigger`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error triggering sync:', error);
      throw error;
    }
  }

  async getStatus(): Promise<SyncStatus> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/sync/status`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting sync status:', error);
      throw error;
    }
  }

  async getLastSync(): Promise<{ lastSync: string | null }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/sync/last-sync`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting last sync time:', error);
      throw error;
    }
  }

  async triggerExternalSync(): Promise<SyncResult> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/sync/external`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error triggering external sync:', error);
      throw error;
    }
  }

  async getSyncLogs(): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/sync/logs`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting sync logs:', error);
      throw error;
    }
  }

  // Poll sync status while sync is running
  async pollSyncStatus(
    onProgress: (status: SyncStatus) => void,
    onComplete: (result: SyncStatus) => void,
    onError: (error: Error) => void
  ): Promise<void> {
    const pollInterval = 1000; // 1 second
    const maxDuration = 300000; // 5 minutes max
    const startTime = Date.now();

    const poll = async () => {
      try {
        if (Date.now() - startTime > maxDuration) {
          onError(new Error('Sync timeout - maximum duration exceeded'));
          return;
        }

        const status = await this.getStatus();
        onProgress(status);

        if (!status.isRunning) {
          onComplete(status);
        } else {
          setTimeout(poll, pollInterval);
        }
      } catch (error) {
        onError(error instanceof Error ? error : new Error('Unknown error'));
      }
    };

    poll();
  }
}

export const syncService = new SyncService();