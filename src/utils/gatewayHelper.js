/**
 * Cloudflare Worker Gateway Helper
 * Resolves Worker URL dynamically:
 * 1. Explicit client Worker URL (if provided)
 * 2. Super Admin Global Settings (platform/settings.workerGatewayUrl in Firestore)
 * 3. VITE_WORKER_GATEWAY_URL env or default worker URL
 */

import { getPlatformSettings } from './platformSettings';

export const FALLBACK_WORKER_URL = 'https://coursesalewebsite.mahintips.workers.dev';

export const getDefaultWorkerUrl = () =>
  (import.meta.env.VITE_WORKER_GATEWAY_URL || FALLBACK_WORKER_URL).replace(/\/+$/, '');

export async function resolveWorkerUrl(clientWorkerUrl = '') {
  if (clientWorkerUrl && clientWorkerUrl.trim()) {
    return clientWorkerUrl.trim().replace(/\/+$/, '');
  }
  try {
    const plat = await getPlatformSettings();
    if (plat?.workerGatewayUrl?.trim()) {
      return plat.workerGatewayUrl.trim().replace(/\/+$/, '');
    }
  } catch {
    // ignore
  }
  return getDefaultWorkerUrl();
}

export async function pingCloudflareWorker(workerUrl) {
  const base = await resolveWorkerUrl(workerUrl);
  if (!base) {
    return { ok: false, message: 'Cloudflare Worker URL দেওয়া হয়নি।' };
  }
  const start = performance.now();
  try {
    const res = await fetch(`${base}/api/health`);
    const data = await res.json();
    const latency = Math.round(performance.now() - start);
    if (res.ok && (data.status === 'online' || data.success)) {
      return {
        ok: true,
        latency,
        message: `✅ Cloudflare Worker সংযুক্ত! (${latency}ms) — Endpoints: ${(data.endpoints || []).length}`
      };
    }
    return { ok: false, message: 'Worker রেসপন্স পাওয়া গেছে তবে /api/health সক্রিয় নেই। নতুন worker.js কোড পেস্ট করুন।' };
  } catch (err) {
    return { ok: false, message: `❌ সংযোগ ব্যর্থ: ${err.message}` };
  }
}

export async function sendGatewaySms({ workerUrl, provider, apiKey, senderId, smsApiUrl, to, message }) {
  const base = await resolveWorkerUrl(workerUrl);
  if (!base) throw new Error('Cloudflare Worker URL কনফিগার করা নেই।');
  const res = await fetch(`${base}/api/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, apiKey, senderId, smsApiUrl, to, message })
  });
  return await res.json();
}

export async function checkGatewaySmsBalance({ workerUrl, provider, apiKey }) {
  const base = await resolveWorkerUrl(workerUrl);
  if (!base) throw new Error('Cloudflare Worker URL কনফিগার করা নেই।');
  const res = await fetch(`${base}/api/sms/balance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, apiKey })
  });
  return await res.json();
}
