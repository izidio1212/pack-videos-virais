import { MercadoPagoConfig, Payment } from 'mercadopago';

const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN
});

export default async function handler(req, res) {
  const { pedido, payment_id, collection_id } = req.query;
  const mpPaymentId = payment_id || collection_id;

  if (!pedido && !mpPaymentId) {
    return res.status(400).json({ aprovado: false, mensagem: 'Pedido não informado.' });
  }

  try {
    const payment = new Payment(client);

    if (mpPaymentId && mpPaymentId !== 'null') {
      const info = await payment.get({ id: mpPaymentId });

      if (info.status === 'approved' && Number(info.transaction_amount) >= 9.99) {
        return res.status(200).json({
          aprovado: true,
          driveUrl: process.env.GOOGLE_DRIVE_URL
        });
      }
    }

    if (pedido) {
      const search = await payment.search({
        options: {
          external_reference: pedido,
          sort: 'date_created',
          criteria: 'desc'
        }
      });

      const pagamentoAprovado = search.results?.find(
        (p) => p.status === 'approved' && Number(p.transaction_amount) >= 9.99
      );

      if (pagamentoAprovado) {
        return res.status(200).json({
          aprovado: true,
          driveUrl: process.env.GOOGLE_DRIVE_URL
        });
      }
    }

    return res.status(200).json({
      aprovado: false,
      mensagem: 'Aguardando confirmação do pagamento pelo Mercado Pago...'
    });
  } catch (error) {
    console.error('Erro ao verificar pagamento:', error);
    return res.status(500).json({ aprovado: false, mensagem: 'Erro ao consultar pagamento.' });
  }
}
