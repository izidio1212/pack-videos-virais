export default async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, servico: 'webhook-mercadopago' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  const accessToken = process.env.MP_ACCESS_TOKEN;

  try {
    const query = req.query || {};
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});

    const tipo = query.type || query.topic || body.type || body.topic || '';
    const paymentId =
      query['data.id'] ||
      query.id ||
      (body.data && body.data.id) ||
      (tipo === 'payment' ? body.id : '') ||
      '';

    if (accessToken && paymentId && (tipo === 'payment' || !tipo)) {
      await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(String(paymentId))}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    return res.status(200).json({ received: true });
  }
}
