/**
 * Rerun SDK integration for Next.js
 * 
 * This module provides a TypeScript interface to interact with the Python Rerun service.
 * Since Rerun doesn't have a direct JavaScript SDK, we communicate with a Python service
 * that handles the actual Rerun logging.
 */

export interface RerunConfig {
  serviceUrl: string;
  viewerPort: number;
  dataDir: string;
  logLevel: string;
}

export interface LogImageRequest {
  entityPath: string;
  imageData: string; // base64 encoded
  width: number;
  height: number;
  channels: number;
  timeline?: {
    name: string;
    value: number;
  };
}

export interface LogPoints3DRequest {
  entityPath: string;
  positions: number[][]; // Array of [x, y, z] coordinates
  colors?: number[][]; // Array of [r, g, b] colors (0-255)
  radii?: number[];
  classIds?: number[];
  timeline?: {
    name: string;
    value: number;
  };
}

export interface LogTransform3DRequest {
  entityPath: string;
  translation: [number, number, number];
  rotation?: {
    quaternion?: [number, number, number, number]; // [x, y, z, w]
    axisAngle?: [number, number, number, number]; // [x, y, z, angle]
  };
  scale?: [number, number, number];
  timeline?: {
    name: string;
    value: number;
  };
}

export interface RecordingInfo {
  id: string;
  name: string;
  filePath: string;
  createdAt: string;
  sizeBytes: number;
}

export class RerunClient {
  private config: RerunConfig;

  constructor(config?: Partial<RerunConfig>) {
    this.config = {
      serviceUrl: config?.serviceUrl || process.env.RERUN_SERVICE_URL || 'http://localhost:8080',
      viewerPort: config?.viewerPort || parseInt(process.env.RERUN_VIEWER_PORT || '9876'),
      dataDir: config?.dataDir || process.env.RERUN_DATA_DIR || './data/recordings',
      logLevel: config?.logLevel || process.env.RERUN_LOG_LEVEL || 'INFO',
    };
  }

  private async makeRequest<T>(endpoint: string, data?: any): Promise<T> {
    try {
      const response = await fetch(`${this.config.serviceUrl}${endpoint}`, {
        method: data ? 'POST' : 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        body: data ? JSON.stringify(data) : undefined,
        signal: AbortSignal.timeout(30000), // 30 second timeout
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Rerun service error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Rerun service request timed out');
      }
      throw error;
    }
  }

  /**
   * Initialize a new recording session
   */
  async initRecording(appName: string, options?: {
    spawnViewer?: boolean;
    saveToFile?: boolean;
    fileName?: string;
  }): Promise<{ success: boolean; sessionId: string; viewerUrl?: string }> {
    return this.makeRequest('/api/init', {
      appName,
      spawnViewer: options?.spawnViewer ?? true,
      saveToFile: options?.saveToFile ?? true,
      fileName: options?.fileName,
      viewerPort: this.config.viewerPort,
    });
  }

  /**
   * Log an image to Rerun
   */
  async logImage(request: LogImageRequest): Promise<{ success: boolean; message?: string }> {
    return this.makeRequest('/api/log/image', request);
  }

  /**
   * Log 3D points to Rerun
   */
  async logPoints3D(request: LogPoints3DRequest): Promise<{ success: boolean; message?: string }> {
    return this.makeRequest('/api/log/points3d', request);
  }

  /**
   * Log a 3D transform to Rerun
   */
  async logTransform3D(request: LogTransform3DRequest): Promise<{ success: boolean; message?: string }> {
    return this.makeRequest('/api/log/transform3d', request);
  }

  /**
   * Set timeline for subsequent logs
   */
  async setTimeline(name: string, value: number): Promise<{ success: boolean }> {
    return this.makeRequest('/api/timeline', { name, value });
  }

  /**
   * Save current recording to file
   */
  async saveRecording(fileName?: string): Promise<{ success: boolean; filePath: string }> {
    return this.makeRequest('/api/save', { fileName });
  }

  /**
   * Get list of saved recordings
   */
  async listRecordings(): Promise<RecordingInfo[]> {
    return this.makeRequest('/api/recordings');
  }

  /**
   * Get viewer URL for current session
   */
  async getViewerUrl(): Promise<{ viewerUrl: string }> {
    return this.makeRequest('/api/viewer-url');
  }

  /**
   * Check if Rerun service is healthy
   */
  async healthCheck(): Promise<{ status: string; version?: string }> {
    return this.makeRequest('/api/health');
  }

  /**
   * Stop current recording session
   */
  async stopRecording(): Promise<{ success: boolean }> {
    return this.makeRequest('/api/stop', {});
  }
}

// Default client instance
export const rerunClient = new RerunClient();

// Utility functions
export function encodeImageToBase64(imageData: Uint8Array | ArrayBuffer): string {
  const uint8Array = imageData instanceof ArrayBuffer ? new Uint8Array(imageData) : imageData;
  const binary = Array.from(uint8Array, byte => String.fromCharCode(byte)).join('');
  return btoa(binary);
}

export function generateEntityPath(...segments: string[]): string {
  return segments.filter(s => s && s.length > 0).join('/');
}

// Error classes
export class RerunServiceError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'RerunServiceError';
  }
}

export class RerunTimeoutError extends Error {
  constructor(message: string = 'Rerun operation timed out') {
    super(message);
    this.name = 'RerunTimeoutError';
  }
}