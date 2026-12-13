/**
 * Cloudflare Worker Gateway Helper
 * Connects Client Website & Admin Settings to Cloudflare Worker for:
 * 1. Worker Health Ping
 * 2. SMS Sending & Balance Check (BulkSMSBD, Greenweb, MimSMS, Generic)
 * 3. Payment Gateway Session Init (bKash, SSLCOMMERZ, ShurjoPay)
 */

export const getDefaultWorkerUrl = () =>
  (import.meta.env.VITE_WORKER_GATEWAY_URL || '').replace(/\/+$/, '');

export async function pingCloudflareWorker(workerUrl) {
  const base = (workerUrl || getDefaultWorkerUrl()).replace(/\/+$/, '');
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
    return { ok: false, message: 'Worker রেসপন্স পাওয়া গেছে তবে সঠিক হেলথ চেক আসেনি।' };
  } catch (err) {
    return { ok: false, message: `❌ সংযোগ ব্যর্থ: ${err.message}` };
  }
}

export async function sendGatewaySms({ workerUrl, provider, apiKey, senderId, smsApiUrl, to, message }) {
  const base = (workerUrl || getDefaultWorkerUrl()).replace(/\/+$/, '');
  if (!base) throw new Error('Cloudflare Worker URL কনফিগার করা নেই।');
  const res = await fetch(`${base}/api/sms/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, apiKey, senderId, smsApiUrl, to, message })
  });
  return await res.json();
}

export async function checkGatewaySmsBalance({ workerUrl, provider, apiKey }) {
  const base = (workerUrl || getDefaultWorkerUrl()).replace(/\/+$/, '');
  if (!base) throw new Error('Cloudflare Worker URL কনফিগার করা নেই।');
  const res = await fetch(`${base}/api/sms/balance`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ provider, apiKey })
  });
  return await res.json();
}
