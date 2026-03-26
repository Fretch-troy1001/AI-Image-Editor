import type { GenerateRequest, EditRequest, GenerateResponse } from '../types';

class ApiService {
  private async parseJsonSafe(res: Response): Promise<any> {
    const text = await res.text();
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      return { error: text };
    }
  }

  async generate(request: GenerateRequest): Promise<GenerateResponse> {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (!res.ok) {
      const err = await this.parseJsonSafe(res);
      throw new Error(err.error || `Request failed: ${res.status}`);
    }

    return res.json();
  }

  async edit(request: EditRequest): Promise<GenerateResponse> {
    const res = await fetch('/api/edit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    if (!res.ok) {
      const err = await this.parseJsonSafe(res);
      throw new Error(err.error || `Request failed: ${res.status}`);
    }

    return res.json();
  }
}

export const apiService = new ApiService();
