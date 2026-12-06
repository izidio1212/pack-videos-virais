import { MercadoPagoConfig, Payment } from 'mercadopago';

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).send('OK');
  }

  try {
    const paymentId = req.body?.data?.id || req.query?.['data.id'];
    const type = req.body?.type || req.query?.type;

    if (type === 'payment' && paymentId) {
      const payment = new Payment(client);
      const info = await payment.get({ id: paymentId });

      if (info.status === 'approved' && Number(info.transaction_amount) >= 9.99) {
        console.log(`Pagamento APROVADO | Pedido: ${info.external_reference} | ID MP: ${paymentId}`);
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error('Erro no webhook:', error);
    return res.status(500).json({ error: 'Erro interno no webhook' });
  }
}
