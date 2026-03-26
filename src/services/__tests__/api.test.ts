import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiService } from '../api';

describe('apiService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('generate sends correct request', async () => {
    const mockResponse = { image: 'base64img', text: 'A cat' };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const result = await apiService.generate({ prompt: 'A cat', aspectRatio: '1:1' });
    expect(fetch).toHaveBeenCalledWith('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'A cat', aspectRatio: '1:1' }),
    });
    expect(result).toEqual(mockResponse);
  });

  it('edit sends correct request with images', async () => {
    const mockResponse = { image: 'edited_base64' };
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    const result = await apiService.edit({
      annotatedImage: 'annotated_b64',
      originalImage: 'original_b64',
      referenceImages: ['ref1_b64'],
      prompt: 'Change background',
    });
    expect(fetch).toHaveBeenCalledWith('/api/edit', expect.objectContaining({
      method: 'POST',
    }));
    expect(result).toEqual(mockResponse);
  });

  it('throws on non-ok response', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ error: 'Server error' }),
    });

    await expect(apiService.generate({ prompt: 'test' }))
      .rejects.toThrow('Server error');
  });
});
