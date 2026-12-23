export const handler = async (event) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;
  if (!accessToken) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "Missing MP_ACCESS_TOKEN" }) };
  }

  let payload = {};
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Invalid JSON body" }) };
  }

  const rawSiteUrl = String(process.env.SITE_URL || process.env.URL || "https://prueba-checkout.netlify.app").trim().replace(/\/+$/, "");
const siteUrl = rawSiteUrl.startsWith("https://") ? rawSiteUrl : "https://prueba-checkout.netlify.app";
  const buyerName = String(payload.name || "").trim();
  const buyerEmail = String(payload.email || "").trim();

  const preferenceBody = {
    items: [
      {
        title: "Pack PDF Prueba",
        quantity: 1,
        currency_id: "ARS",
        unit_price: 15000,
      },
    ],
    payer: {
      name: buyerName || undefined,
      email: buyerEmail || undefined,
    },
    back_urls: {
      success: `${siteUrl}/?status=approved`,
      failure: `${siteUrl}/?status=failure`,
      pending: `${siteUrl}/?status=pending`,
    },
   // auto_return: "approved",
  };

  try {
    const mpResponse = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(preferenceBody),
    });

    const data = await mpResponse.json();
    if (!mpResponse.ok) {
      return {
        statusCode: mpResponse.status,
        headers,
        body: JSON.stringify({ error: "Mercado Pago error", details: data }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        id: data.id,
        init_point: data.init_point,
        sandbox_init_point: data.sandbox_init_point,
      }),
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Network error", details: String(err) }),
    };
  }
};
