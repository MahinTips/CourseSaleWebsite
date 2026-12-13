/**
 * ==============================================================================
 * WEBCMS MULTI-TENANT UNIFIED CLOUDFLARE WORKER
 * ==============================================================================
 * 1. Edge SEO (/robots.txt, /sitemap.xml) & Custom Domain Proxy (ORIGIN_URL)
 * 2. Multi-Tenant SMS Gateway Dispatcher (BulkSMSBD, Greenweb, MimSMS, Generic)
 * 3. Payment Gateway Dispatcher (bKash, SSLCOMMERZ, ShurjoPay)
 * ==============================================================================
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Tenant-Id',
  'Access-Control-Max-Age': '86400'
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json;charset=UTF-8'
    }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    const hostname = url.hostname.toLowerCase();

    try {
      // ── 1. API HEALTH CHECK ──
      if (pathname === '/api/health' || pathname === '/_worker_health') {
        return jsonResponse({
          success: true,
          status: 'online',
          service: 'WebCMS Multi-Tenant Cloudflare Worker',
          host: hostname,
          endpoints: [
            '/api/sms/send',
            '/api/sms/balance',
            '/api/payment/bkash/create',
            '/api/payment/bkash/execute',
            '/api/payment/sslcommerz/init',
            '/api/payment/sslcommerz/validate',
            '/api/payment/shurjopay/init',
            '/api/payment/shurjopay/verify'
          ]
        });
      }

      // ── 2. SMS GATEWAYS ──
      if (pathname === '/api/sms/send' && request.method === 'POST') {
        return await handleSmsSend(await request.json());
      }
      if (pathname === '/api/sms/balance' && request.method === 'POST') {
        return await handleSmsBalance(await request.json());
      }

      // ── 3. PAYMENT GATEWAYS ──
      if (pathname === '/api/payment/bkash/create' && request.method === 'POST') {
        return await handleBkashCreate(await request.json());
      }
      if (pathname === '/api/payment/bkash/execute' && request.method === 'POST') {
        return await handleBkashExecute(await request.json());
      }
      if (pathname === '/api/payment/sslcommerz/init' && request.method === 'POST') {
        return await handleSslcommerzInit(await request.json());
      }
      if (pathname === '/api/payment/sslcommerz/validate' && request.method === 'POST') {
        return await handleSslcommerzValidate(await request.json());
      }
      if (pathname === '/api/payment/shurjopay/init' && request.method === 'POST') {
        return await handleShurjopayInit(await request.json());
      }
      if (pathname === '/api/payment/shurjopay/verify' && request.method === 'POST') {
        return await handleShurjopayVerify(await request.json());
      }

      // ── 4. EDGE SEO: ROBOTS & SITEMAP ──
      if (pathname === '/robots.txt') {
        const body = [
          'User-agent: *',
          'Allow: /',
          'Disallow: /mahinerp',
          'Disallow: /weberp',
          'Disallow: /super-admin',
          'Disallow: /dashboard',
          `Sitemap: https://${hostname}/sitemap.xml`
        ].join('\n');
        return new Response(body, {
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }
        });
      }

      if (pathname === '/sitemap.xml') {
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://${hostname}/</loc>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
        return new Response(xml, {
          headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' }
        });
      }

      // ── 5. CUSTOM DOMAIN SPA PROXY ──
      const originBase = (env.ORIGIN_URL || '').replace(/\/+$/, '');
      if (!originBase) {
        return jsonResponse({
          status: 'online',
          service: 'WebCMS Multi-Tenant Cloudflare Worker',
          note: 'Set ORIGIN_URL in wrangler.toml if using this worker as a custom domain proxy.'
        });
      }

      const targetUrl = `${originBase}${url.pathname}${url.search}`;
      const proxyRequest = new Request(targetUrl, {
        method: request.method,
        headers: request.headers,
        body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined,
        redirect: 'follow'
      });

      const response = await fetch(proxyRequest);
      const newHeaders = new Headers(response.headers);
      newHeaders.set('X-Served-Tenant-Host', hostname);
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: newHeaders
      });
    } catch (err) {
      return jsonResponse({ success: false, error: err.message || 'Worker Internal Error' }, 500);
    }
  }
};

// ==============================================================================
// SMS GATEWAY HANDLERS (BulkSMSBD, Greenweb, MimSMS, Generic)
// ==============================================================================
async function handleSmsSend(body) {
  const { provider = 'bulksmsbd', apiKey, senderId, to, message, smsApiUrl } = body;
  if (!to || !message) {
    return jsonResponse({ success: false, error: 'Recipient phone (to) and message are required' }, 400);
  }

  let cleanNumber = String(to).replace(/[^0-9]/g, '');
  if (cleanNumber.startsWith('880')) cleanNumber = cleanNumber.substring(2);

  const p = provider.toLowerCase();

  if (p === 'bulksmsbd') {
    if (!apiKey) return jsonResponse({ success: false, error: 'BulkSMSBD api_key is required' }, 400);
    const targetUrl = new URL(smsApiUrl || 'https://bulksmsbd.net/api/smsapi');
    targetUrl.protocol = 'https:';
    targetUrl.searchParams.append('api_key', apiKey);
    targetUrl.searchParams.append('type', 'text');
    targetUrl.searchParams.append('number', cleanNumber);
    if (senderId) targetUrl.searchParams.append('senderid', senderId);
    targetUrl.searchParams.append('message', message);

    const res = await fetch(targetUrl.toString());
    const data = await res.json().catch(async () => ({ raw: await res.text() }));
    const isSuccess = data?.response_code === 202 || data?.response_code === '202' || data?.status === 'success';
    return jsonResponse({
      success: isSuccess,
      provider: 'BulkSMSBD',
      rawResponse: data,
      message: data?.success_message || data?.error_message || (isSuccess ? 'SMS Sent' : 'SMS Failed')
    });
  }

  if (p === 'greenweb') {
    if (!apiKey) return jsonResponse({ success: false, error: 'Greenweb token (apiKey) is required' }, 400);
    const formData = new URLSearchParams();
    formData.append('token', apiKey);
    formData.append('to', cleanNumber);
    formData.append('message', message);

    const res = await fetch('https://api.greenweb.com.bd/api.php', { method: 'POST', body: formData });
    const text = await res.text();
    const isSuccess =
      !text.toLowerCase().includes('error') &&
      !text.toLowerCase().includes('invalid') &&
      (text.startsWith('Ok:') || text.toLowerCase().includes('success'));
    return jsonResponse({ success: isSuccess, provider: 'Greenweb', rawResponse: text, message: text });
  }

  if (p === 'mimsms') {
    if (!apiKey) return jsonResponse({ success: false, error: 'MimSMS ApiKey is required' }, 400);
    const payload = {
      ApiKey: apiKey,
      SenderId: senderId || 'Non-Masking',
      MobileNumber: cleanNumber.startsWith('880') ? cleanNumber : `88${cleanNumber}`,
      Message: message
    };
    const res = await fetch('https://api.mimsms.com/api/SmsSending/Send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(async () => ({ raw: await res.text() }));
    const isSuccess = data?.StatusCode === '200' || data?.Status === 'Success' || data?.statusCode === 200;
    return jsonResponse({ success: isSuccess, provider: 'MimSMS', rawResponse: data, message: data?.Message || 'Dispatched' });
  }

  if (smsApiUrl) {
    const targetUrl = new URL(smsApiUrl);
    targetUrl.searchParams.append('apiKey', apiKey || '');
    if (senderId) targetUrl.searchParams.append('senderId', senderId);
    targetUrl.searchParams.append('mobile', cleanNumber);
    targetUrl.searchParams.append('message', message);
    const res = await fetch(targetUrl.toString());
    const text = await res.text();
    return jsonResponse({ success: res.ok, provider: 'Generic', rawResponse: text, message: res.ok ? 'SMS Sent' : 'Failed' });
  }

  return jsonResponse({ success: false, error: `Unknown SMS provider: ${provider}` }, 400);
}

async function handleSmsBalance(body) {
  const { provider = 'bulksmsbd', apiKey } = body;
  if (!apiKey) return jsonResponse({ success: false, error: 'API Key is required' }, 400);
  const p = provider.toLowerCase();

  if (p === 'bulksmsbd') {
    const res = await fetch(`https://bulksmsbd.net/api/getBalanceApi?api_key=${encodeURIComponent(apiKey)}`);
    const data = await res.json().catch(() => null);
    return jsonResponse({ success: true, provider: 'BulkSMSBD', balance: data?.balance ?? 'N/A', raw: data });
  }

  if (p === 'greenweb') {
    const res = await fetch(`https://api.greenweb.com.bd/grebSMS/service.php?balance=true&token=${encodeURIComponent(apiKey)}`);
    const text = await res.text();
    return jsonResponse({ success: true, provider: 'Greenweb', balance: text.trim() });
  }

  return jsonResponse({ success: false, error: 'Balance check not supported for this provider' }, 400);
}

// ==============================================================================
// PAYMENT GATEWAY HANDLERS (bKash, SSLCOMMERZ, ShurjoPay)
// ==============================================================================
async function handleBkashCreate(body) {
  const { appKey, appSecret, username, password, amount, invoiceNumber, callbackURL, isSandbox = false } = body;
  if (!appKey || !appSecret || !username || !password || !amount) {
    return jsonResponse({ success: false, error: 'Missing bKash merchant credentials or amount' }, 400);
  }
  const baseUrl = isSandbox
    ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout'
    : 'https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized/checkout';

  const tokenRes = await fetch(`${baseUrl}/token/grant`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', username, password },
    body: JSON.stringify({ app_key: appKey, app_secret: appSecret })
  });
  const tokenData = await tokenRes.json();
  if (!tokenData.id_token) {
    return jsonResponse({ success: false, error: 'Failed to authenticate with bKash', details: tokenData }, 401);
  }

  const createRes = await fetch(`${baseUrl}/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', authorization: tokenData.id_token, 'x-app-key': appKey },
    body: JSON.stringify({
      mode: '0011',
      payerReference: invoiceNumber || 'WEB-ORDER',
      callbackURL: callbackURL || 'https://example.com',
      amount: String(amount),
      currency: 'BDT',
      intent: 'sale',
      merchantInvoiceNumber: invoiceNumber || `INV-${Date.now()}`
    })
  });
  const createData = await createRes.json();
  if (createData.statusCode === '0000' && createData.bkashURL) {
    return jsonResponse({ success: true, paymentID: createData.paymentID, bkashURL: createData.bkashURL, idToken: tokenData.id_token });
  }
  return jsonResponse({ success: false, error: createData.statusMessage || 'bKash Create Failed', details: createData }, 400);
}

async function handleBkashExecute(body) {
  const { appKey, idToken, paymentID, isSandbox = false } = body;
  if (!appKey || !idToken || !paymentID) {
    return jsonResponse({ success: false, error: 'Missing appKey, idToken, or paymentID' }, 400);
  }
  const baseUrl = isSandbox
    ? 'https://tokenized.sandbox.bka.sh/v1.2.0-beta/tokenized/checkout'
    : 'https://tokenized.pay.bka.sh/v1.2.0-beta/tokenized/checkout';
  const res = await fetch(`${baseUrl}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', authorization: idToken, 'x-app-key': appKey },
    body: JSON.stringify({ paymentID })
  });
  const data = await res.json();
  const isSuccess = data.statusCode === '0000' && data.transactionStatus === 'Completed';
  return jsonResponse({ success: isSuccess, trxID: data.trxID, amount: data.amount, paymentID: data.paymentID, rawResponse: data });
}

async function handleSslcommerzInit(body) {
  const {
    storeId,
    storePassword,
    amount,
    tranId,
    successUrl,
    failUrl,
    cancelUrl,
    customerName = 'Customer',
    customerPhone = '01700000000',
    isSandbox = false
  } = body;
  if (!storeId || !storePassword || !amount || !tranId) {
    return jsonResponse({ success: false, error: 'Missing SSLCOMMERZ storeId, storePassword, amount, or tranId' }, 400);
  }
  const apiUrl = isSandbox
    ? 'https://sandbox.sslcommerz.com/gwprocess/v4/api.php'
    : 'https://securepay.sslcommerz.com/gwprocess/v4/api.php';

  const params = new URLSearchParams();
  params.append('store_id', storeId);
  params.append('store_passwd', storePassword);
  params.append('total_amount', String(amount));
  params.append('currency', 'BDT');
  params.append('tran_id', tranId);
  params.append('success_url', successUrl || 'https://example.com/success');
  params.append('fail_url', failUrl || 'https://example.com/fail');
  params.append('cancel_url', cancelUrl || 'https://example.com/cancel');
  params.append('ipn_url', successUrl || 'https://example.com/ipn');
  params.append('cus_name', customerName);
  params.append('cus_email', 'customer@example.com');
  params.append('cus_add1', 'Dhaka');
  params.append('cus_city', 'Dhaka');
  params.append('cus_country', 'Bangladesh');
  params.append('cus_phone', customerPhone);
  params.append('shipping_method', 'NO');
  params.append('product_name', 'Course / Admission Fee');
  params.append('product_category', 'Education');
  params.append('product_profile', 'non-physical-goods');

  const res = await fetch(apiUrl, { method: 'POST', body: params });
  const data = await res.json().catch(async () => ({ raw: await res.text() }));
  if (data.status === 'SUCCESS' && data.GatewayPageURL) {
    return jsonResponse({ success: true, gatewayUrl: data.GatewayPageURL, sessionKey: data.sessionkey });
  }
  return jsonResponse({ success: false, error: data.failedreason || 'SSLCOMMERZ Init Failed', details: data }, 400);
}

async function handleSslcommerzValidate(body) {
  const { storeId, storePassword, valId, isSandbox = false } = body;
  if (!storeId || !storePassword || !valId) {
    return jsonResponse({ success: false, error: 'Missing storeId, storePassword, or valId' }, 400);
  }
  const apiUrl = isSandbox
    ? 'https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php'
    : 'https://securepay.sslcommerz.com/validator/api/validationserverAPI.php';
  const res = await fetch(`${apiUrl}?val_id=${valId}&store_id=${storeId}&store_passwd=${storePassword}&v=1&format=json`);
  const data = await res.json();
  const isSuccess = data.status === 'VALID' || data.status === 'VALIDATED';
  return jsonResponse({ success: isSuccess, tranId: data.tran_id, valId: data.val_id, amount: data.amount, rawResponse: data });
}

async function handleShurjopayInit(body) {
  const { username, password, prefix = 'SP', amount, orderId, customerName = 'Customer', customerPhone = '01700000000', returnUrl, cancelUrl, isSandbox = false } = body;
  if (!username || !password || !amount || !orderId) {
    return jsonResponse({ success: false, error: 'Missing ShurjoPay credentials, amount, or orderId' }, 400);
  }
  const baseUrl = isSandbox ? 'https://sandbox.shurjopayment.com/api' : 'https://engine.shurjopayment.com/api';

  const tokenRes = await fetch(`${baseUrl}/get_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  const tokenData = await tokenRes.json();
  if (!tokenData.token) {
    return jsonResponse({ success: false, error: 'Failed to authenticate with ShurjoPay', details: tokenData }, 401);
  }

  const payRes = await fetch(`${baseUrl}/secret-pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenData.token}` },
    body: JSON.stringify({
      prefix,
      token: tokenData.token,
      return_url: returnUrl || 'https://example.com',
      cancel_url: cancelUrl || 'https://example.com',
      store_id: tokenData.store_id,
      amount: String(amount),
      order_id: orderId,
      currency: 'BDT',
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_address: 'Dhaka',
      customer_city: 'Dhaka',
      client_ip: '127.0.0.1'
    })
  });
  const payData = await payRes.json();
  if (payData.checkout_url) {
    return jsonResponse({ success: true, checkoutUrl: payData.checkout_url, spOrderId: payData.sp_order_id, token: tokenData.token });
  }
  return jsonResponse({ success: false, error: payData.message || 'ShurjoPay Init Failed', details: payData }, 400);
}

async function handleShurjopayVerify(body) {
  const { orderId, token, isSandbox = false } = body;
  if (!orderId || !token) return jsonResponse({ success: false, error: 'Missing orderId or token' }, 400);
  const baseUrl = isSandbox ? 'https://sandbox.shurjopayment.com/api' : 'https://engine.shurjopayment.com/api';
  const res = await fetch(`${baseUrl}/verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ order_id: orderId })
  });
  const data = await res.json();
  const item = Array.isArray(data) ? data[0] : data;
  const isSuccess = item?.sp_code === '1000' || item?.sp_massage === 'Success';
  return jsonResponse({ success: isSuccess, spCode: item?.sp_code, bankTrxId: item?.bank_trx_id, amount: item?.amount, rawResponse: data });
}
