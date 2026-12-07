
import { MercadoPagoConfig, Preference } from 'mercadopago';

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método não permitido' });
  }

  try {
    const { email } = req.body || {};
    const siteUrl = `https://${req.headers.host}`;
    const pedidoId = `PED_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    const preference = new Preference(client);
    const response = await preference.create({
      body: {
        items: [
          {
            id: 'pack-videos-virais',
            title: 'Pack +5.000 Vídeos Virais Editados (Acesso Vitalício)',
            quantity: 1,
            currency_id: 'BRL',
            unit_price: 9.99
          }
        ],
        payer: email ? { email } : undefined,
        external_reference: pedidoId,
        notification_url: `${siteUrl}/api/webhook`,
        back_urls: {
          success: `${siteUrl}/?pedido=${pedidoId}`,
          pending: `${siteUrl}/?pedido=${pedidoId}`,
          failure: `${siteUrl}/?erro=pagamento`
        },
        auto_return: 'approved'
      }
    });

    return res.status(200).json({
      init_point: response.init_point,
      pedidoId
    });
  } catch (error) {
    console.error('Erro ao criar preferência MP:', error);
    return res.status(500).json({ error: 'Falha ao gerar link de pagamento' });
  }
}
